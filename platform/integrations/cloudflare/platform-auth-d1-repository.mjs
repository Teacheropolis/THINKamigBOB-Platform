import { STUDENT_RECOVERY_QUESTIONS, validRecoveryAnswers } from "../../scripts/student-recovery.mjs";
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

import { formatClassroomCode, makeClassroomCode, makeStudentCode, normalizeClassroomCode, normalizeEntryCode, validateCustomClassroomCode } from "./classroom-code-words.mjs";
import { randomNameBobChoices } from "../../scripts/namebob-generator.mjs";

const DEFAULT_SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const MIN_SESSION_TTL_MS = 15 * 60 * 1000;
const MAX_SESSION_TTL_MS = 24 * 60 * 60 * 1000;
export const PLATFORM_SESSION_COOKIE = "__Host-thinkamigbob_session";

function requireDatabase(database) {
  if (typeof database?.prepare !== "function") throw new Error("auth-d1-database-binding-required");
  return database;
}

function clean(value, name) {
  const result = String(value || "").trim();
  if (!result || result.length > 120) throw new Error(`valid-${name}-required`);
  return result;
}

function sessionHash(token) {
  return createHash("sha256").update(String(token || "")).digest("base64url");
}

function identityHash(value) {
  return createHash("sha256").update(String(value || "")).digest("base64url");
}

function codeKey(value) {
  const key = Buffer.isBuffer(value) ? value : Buffer.from(value || "", "base64");
  if (key.length !== 32) throw new Error("32-byte-classroom-code-key-required");
  return key;
}

function primary(database) {
  return typeof database.withSession === "function" ? database.withSession("first-primary") : database;
}

function displayLabel(value) {
  const label = String(value || "").trim().replace(/\s+/g, " ");
  if (label.length < 1 || label.length > 40) throw new Error("valid-student-display-label-required");
  return label;
}

const signInLabelSql = "CASE WHEN c.sign_in_name = 'bob' THEN COALESCE(s.bob_name, s.display_label) ELSE s.display_label END";

function normalizedRosterName(value) {
  return String(value || "").trim().replace(/\s+/g, " ").normalize("NFKC").toLowerCase();
}

function rosterError(message, status = 400) {
  return Object.assign(new Error(message), { status });
}

function lessonText(value, name, maxLength) {
  const result = String(value || "").trim().replace(/\s+/g, " ");
  if (!result || result.length > maxLength) throw new Error(`valid-${name}-required`);
  return result;
}

function lessonResources(value) {
  if (value == null) return [];
  if (!Array.isArray(value) || value.length > 8) throw new Error("bounded-lesson-resources-required");
  return value.map((item) => {
    const type = String(item?.type || "").trim().toLowerCase();
    if (!["image", "video", "link"].includes(type)) throw new Error("valid-lesson-resource-type-required");
    const label = lessonText(item?.label, "lesson-resource-label", 100);
    const url = String(item?.url || "").trim();
    if (url.length > 2000) throw new Error("valid-lesson-resource-url-required");
    let parsed;
    try { parsed = new URL(url); } catch { throw new Error("valid-lesson-resource-url-required"); }
    if (!["https:", "http:"].includes(parsed.protocol)) throw new Error("valid-lesson-resource-url-required");
    return Object.freeze({ type, label, url: parsed.toString(), ...(type === "link" && item.mediaType === "side-path" ? { mediaType: "side-path" } : {}) });
  });
}

function lessonProjection(row) {
  let resources = [];
  try { resources = lessonResources(JSON.parse(String(row.resources_json || "[]"))); } catch { resources = []; }
  return Object.freeze({
    id: String(row.step_id),
    classId: String(row.class_id),
    title: String(row.title),
    directions: String(row.directions),
    resources,
    status: row.status === "released" ? "released" : "draft",
    order: Number(row.sort_order) || 0,
    updatedAt: Number(row.updated_at) || 0,
    releasedAt: row.released_at == null ? null : Number(row.released_at),
  });
}

export function createPlatformAuthD1Repository({ database, classroomCodeKey, now = () => Date.now(), random = (length) => randomBytes(length) } = {}) {
  const db = requireDatabase(database);
  const lookupKey = codeKey(classroomCodeKey);

  // Keep recoverable classroom access codes separate from their sign-in verifiers.
  const teacherCredentialKey = createHmac("sha256", lookupKey).update("teacher-classroom-credentials:v1").digest();
  function sealCredential(kind, id, value) {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", teacherCredentialKey, iv);
    cipher.setAAD(Buffer.from(JSON.stringify([kind, id])));
    const ciphertext = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString("base64url");
  }

  function openCredential(kind, id, value) {
    if (!value) return null;
    try {
      const data = Buffer.from(value, "base64url");
      const decipher = createDecipheriv("aes-256-gcm", teacherCredentialKey, data.subarray(0, 12));
      decipher.setAAD(Buffer.from(JSON.stringify([kind, id])));
      decipher.setAuthTag(data.subarray(12, 28));
      return JSON.parse(Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString("utf8"));
    } catch { return null; }
  }

  function studentCodeFingerprint(code) {
    return createHmac("sha256", lookupKey).update(`student-three-digit-code:${code}`).digest("base64url");
  }

  function wordCodeHash(code) {
    return `word:${createHmac("sha256", lookupKey).update(`student-word-code:${code}`).digest("base64url")}`;
  }

  async function nextClassroomCode() {
    for (let attempt = 0; attempt < 100; attempt += 1) {
      const code = makeClassroomCode(random);
      const hash = createHmac("sha256", lookupKey).update(`class-code:${normalizeClassroomCode(code)}`).digest("base64url");
      const existing = await primary(db).prepare("SELECT class_id FROM platform_class_entry WHERE class_code_hash = ?1")
        .bind(hash).first();
      if (!existing) return { code, hash };
    }
    throw rosterError("class-code-issue-unavailable", 503);
  }

  function classroomHash(code) {
    return createHmac("sha256", lookupKey).update(`class-code:${normalizeClassroomCode(code)}`).digest("base64url");
  }

  async function customClassroomCode(value, currentClassId = null) {
    const code = validateCustomClassroomCode(value);
    if (!code) throw rosterError("invalid-custom-class-code");
    const hash = classroomHash(code);
    const existing = await primary(db).prepare("SELECT class_id FROM platform_class_entry WHERE class_code_hash = ?1").bind(hash).first();
    if (existing && existing.class_id !== currentClassId) throw rosterError("class-code-unavailable", 409);
    return { code, hash };
  }

  async function ownedArchivedClass(owner, classId) {
    const row = await primary(db).prepare(`SELECT c.class_id, c.class_code_hash, c.teacher_code_encrypted
      FROM platform_class_entry c JOIN platform_class_teachers t ON t.class_id = c.class_id
      WHERE c.class_id = ?1 AND t.teacher_id = ?2 AND t.status = 'active' AND c.status = 'inactive'
        AND (c.school_id IS NULL OR EXISTS (SELECT 1 FROM platform_school_teachers st WHERE st.school_id=c.school_id AND st.teacher_id=?2 AND st.status='active'))`).bind(classId, owner).first();
    if (!row) throw rosterError("archived-class-code-unavailable", 409);
    return row;
  }

  function releasedCodeMarker() { return `released:${random(18).toString("base64url")}`; }
  function codeConflict(error) {
    if (/UNIQUE constraint failed: platform_class_entry\.class_code_hash/i.test(String(error?.message))) {
      throw rosterError("class-code-unavailable", 409);
    }
    throw error;
  }

  function distinctStudentCode(used) {
    for (let attempt = 0; attempt < 100; attempt += 1) {
      const code = makeStudentCode(random);
      const hash = wordCodeHash(code);
      const wordHash = studentCodeFingerprint(code);
      if (used.has(wordHash)) continue;
      used.add(wordHash);
      return { code, hash, wordHash };
    }
    throw rosterError("student-code-issue-unavailable", 503);
  }

  async function nextClassStudentCode(classId) {
    const result = await primary(db).prepare("SELECT code_word_hash FROM platform_student_entries WHERE class_id = ?1 AND code_word_hash IS NOT NULL")
      .bind(classId).all();
    return distinctStudentCode(new Set((result.results || []).map((item) => item.code_word_hash)));
  }

  async function verifiedSchool(owner) {
    const row = await primary(db).prepare("SELECT school_id FROM platform_school_teachers WHERE teacher_id = ?1 AND status = 'active'").bind(owner).first();
    return row?.school_id || null;
  }

  function schoolCodeHash(schoolId, code) {
    return createHmac("sha256", lookupKey).update(JSON.stringify(["school-student-code-v1", schoolId, code])).digest("base64url");
  }

  async function schoolCodePool(schoolId) {
    const rows = await primary(db).prepare("SELECT code_hash FROM platform_school_students WHERE school_id = ?1").bind(schoolId).all();
    return new Set((rows.results || []).map(row => row.code_hash));
  }

  function nextSchoolCode(schoolId, used) {
    // Keep three-digit numbers until all are allocated, then use four digits.
    for (const [size, length] of [[1000, 3], [10000, 4]]) {
      const start = random(4).readUInt32BE() % size;
      for (let offset = 0; offset < size; offset++) {
        const code = String((start + offset) % size).padStart(length, "0");
        const hash = schoolCodeHash(schoolId, code);
        if (!used.has(hash)) { used.add(hash); return { code, hash }; }
      }
    }
    throw rosterError("school-student-code-pool-full", 409);
  }

  function schoolAccountRecord(schoolId, label, used, preservedCode = null, picture = null) {
    const id = `school-student-${random(18).toString("base64url")}`;
    let credential;
    if (preservedCode !== null) {
      if (!/^\d{3,4}$/.test(preservedCode)) throw rosterError("school-account-code-reset-required", 409);
      const hash = schoolCodeHash(schoolId, preservedCode);
      if (used.has(hash)) throw rosterError("duplicate-school-private-code", 409);
      used.add(hash);
      credential = { code: preservedCode, hash };
    } else credential = nextSchoolCode(schoolId, used);
    return { id, label, schoolId, ...credential, picture };
  }

  function insertSchoolAccount(account, timestamp, claimed = false) {
    return db.prepare(`INSERT INTO platform_school_students (school_student_id, school_id, display_label, code_hash, code_encrypted, picture_hash, picture_encrypted, claimed_at, created_at)
      VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)`)
      .bind(account.id, account.schoolId, account.label, account.hash, sealCredential("school-code", account.id, account.code),
        account.picture ? pictureDigest(account.id, account.picture) : null, account.picture ? sealCredential("school-picture", account.id, account.picture) : null, claimed ? timestamp : null, timestamp);
  }

  const schoolAccountJoin = `JOIN platform_school_students a ON a.school_student_id = s.school_student_id AND a.school_id = c.school_id`;
  async function schoolStudentMember(classHash, studentId) {
    if (!studentId) return null;
    return primary(db).prepare(`SELECT a.school_student_id, a.school_id, s.student_id, s.class_id
      FROM platform_student_entries s JOIN platform_class_entry c ON c.class_id = s.class_id
      ${schoolAccountJoin}
      WHERE c.class_code_hash = ?1 AND s.student_id = ?2 AND c.status = 'active' AND s.status = 'active'`).bind(classHash, String(studentId)).first();
  }

  async function checkSchoolCredential(member, kind, hash) {
    const column = kind === "picture" ? "picture_hash" : "code_hash";
    const attempts = kind === "picture" ? "picture_failed_attempts" : "code_failed_attempts";
    const check = await db.prepare(`UPDATE platform_school_students
      SET ${attempts} = CASE WHEN ${column} = ?4 THEN 0 ELSE ${attempts} + 1 END,
          claimed_at = CASE WHEN ${column} = ?4 THEN COALESCE(claimed_at, ?5) ELSE claimed_at END
      WHERE school_student_id = ?1 AND ${column} IS NOT NULL AND ${attempts} < 5
        AND EXISTS (SELECT 1 FROM platform_student_entries s JOIN platform_class_entry c ON c.class_id = s.class_id
          WHERE s.student_id = ?2 AND s.class_id = ?3 AND s.school_student_id = ?1 AND s.status = 'active' AND c.status = 'active')
      RETURNING ${attempts} AS failed_attempts`).bind(member.school_student_id, member.student_id, member.class_id, hash, now()).first();
    return check?.failed_attempts === 0 ? { studentId: member.student_id, classId: member.class_id } : null;
  }

  function transferHash(token) {
    return createHmac("sha256", lookupKey).update(`school-student-link-v1:${token}`).digest("base64url");
  }

  function schoolAccountConflict(error) {
    if (/UNIQUE constraint failed: platform_school_students\.school_id, platform_school_students\.code_hash/i.test(String(error?.message))) {
      throw rosterError("duplicate-school-private-code", 409);
    }
    if (/school-student-scope-conflict|UNIQUE constraint failed: platform_student_entries.class_id, platform_student_entries.school_student_id/i.test(String(error?.message))) {
      throw rosterError("school-student-link-unavailable", 409);
    }
    throw error;
  }

  function pictureDigest(studentId, picture) {
    const accepted = [new Set([0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14]), new Set(Array.from({ length: 16 }, (_, i) => i)), new Set(Array.from({ length: 16 }, (_, i) => i))];
    if (!Array.isArray(picture) || picture.length !== accepted.length || !picture.every((choice, index) => accepted[index].has(choice))) return null;
    return createHmac("sha256", lookupKey).update(JSON.stringify(["student-picture-v1", studentId, ...picture])).digest("base64url");
  }

  function bobChoiceSignature({ studentId, classId, name, bobName, expiresAt }) {
    return createHmac("sha256", lookupKey).update(JSON.stringify(["bob-name-choice-v1", studentId, classId, name, bobName, expiresAt])).digest("base64url");
  }

  async function readBobProfile({ studentId, classId }) {
    const student = clean(studentId, "student-id");
    const classroom = clean(classId, "class-id");
    const row = await primary(db).prepare(`SELECT s.display_label, s.bob_name, c.sign_in_name,
        r.student_id AS choice_started, r.request_id, r.requested_name
      FROM platform_student_entries s JOIN platform_class_entry c ON c.class_id = s.class_id
      LEFT JOIN platform_student_bob_name_requests r ON r.student_id = s.student_id
      WHERE s.student_id = ?1 AND s.class_id = ?2 AND s.status = 'active' AND c.status = 'active'`).bind(student, classroom).first();
    if (!row) throw rosterError("active-student-required", 403);
    const name = displayLabel(row.display_label);
    const bobName = row.bob_name || "";
    return { name, bobName, signInName: row.sign_in_name === "bob" && bobName ? bobName : name,
      changesNeedApproval: Boolean(bobName || row.choice_started),
      request: row.request_id ? { bobName: row.requested_name || "" } : null };
  }

  function auditStatement({ eventType, actorRole, actorId, classId = null, occurredAt }) {
    return db.prepare(`INSERT INTO platform_audit_events (event_id, event_type, actor_role, actor_id, class_id, outcome, occurred_at)
      VALUES (?1, ?2, ?3, ?4, ?5, 'success', ?6)`)
      .bind(`audit-${random(18).toString("base64url")}`, eventType, actorRole, clean(actorId, "audit-actor-id"), classId ? clean(classId, "audit-class-id") : null, occurredAt);
  }

  async function findSessionRecord(token) {
    const value = String(token || "");
    if (value.length < 32 || value.length > 200) return null;
    const row = await primary(db).prepare(`SELECT role, user_id, class_id, expires_at,
        (SELECT switch_bob_enabled FROM platform_class_entry WHERE class_id = platform_sessions.class_id) AS switch_bob_enabled
      FROM platform_sessions
      WHERE session_hash = ?1 AND revoked_at IS NULL AND expires_at > ?2
      LIMIT 1`).bind(sessionHash(value), now()).first();
    if (!row || !['teacher', 'student'].includes(row.role)) return null;
    try {
      const identity = { role: row.role, id: clean(row.user_id, "user-id") };
      if (row.role === "student") identity.classId = clean(row.class_id, "class-id");
      if (row.role === "student" && row.switch_bob_enabled === 1) identity.switchBobEnabled = true;
      return Object.freeze(identity);
    } catch { return null; }
  }

  function recoveryDigest(studentId, answers) {
    return createHmac("sha256", lookupKey).update(JSON.stringify([
      "student-recovery-v1", studentId, ...STUDENT_RECOVERY_QUESTIONS.map(([key]) => answers[key]),
    ])).digest("base64url");
  }

  return Object.freeze({
    async saveStudentRecovery({ studentId, classId, answers }) {
      if (!validRecoveryAnswers(answers)) throw rosterError("invalid-recovery-answers");
      const result = await db.prepare(`INSERT INTO platform_student_recovery (student_id, answer_digest)
        SELECT s.student_id, ?3 FROM platform_student_entries s JOIN platform_class_entry c ON c.class_id = s.class_id
        WHERE s.student_id = ?1 AND s.class_id = ?2 AND s.status = 'active' AND c.status = 'active'
        ON CONFLICT(student_id) DO UPDATE SET answer_digest = excluded.answer_digest, failed_attempts = 0, requested_at = NULL`)
        .bind(studentId, classId, recoveryDigest(studentId, answers)).run();
      if (!result.meta?.changes) throw rosterError("active-student-required", 403);
    },

    async requestStudentRecovery({ studentId, classCode, answers }) {
      const code = normalizeClassroomCode(classCode);
      if (!validRecoveryAnswers(answers) || !/^student-[A-Za-z0-9_-]{1,80}$/.test(studentId || "") || !/^[A-Z0-9-]{4,32}$/.test(code)) return;
      const classHash = createHmac("sha256", lookupKey).update(`class-code:${code}`).digest("base64url");
      await db.prepare(`UPDATE platform_student_recovery
        SET failed_attempts = CASE WHEN answer_digest = ?3 THEN 0 ELSE failed_attempts + 1 END,
            requested_at = CASE WHEN answer_digest = ?3 THEN ?4 ELSE NULL END
        WHERE student_id = ?1 AND failed_attempts < 5 AND requested_at IS NULL
          AND EXISTS (SELECT 1 FROM platform_student_entries s JOIN platform_class_entry c ON c.class_id = s.class_id
            WHERE s.student_id = ?1 AND s.status = 'active' AND c.status = 'active' AND c.class_code_hash = ?2)`)
        .bind(studentId, classHash, recoveryDigest(studentId, answers), now()).run();
    },

    async removeLessonStep({ teacherId, classId, id }) {
      const owner = clean(teacherId, "teacher-id");
      const classroom = clean(classId, "class-id");
      if (!await this.teacherOwnsClass({ teacherId: owner, classId: classroom })) throw rosterError("teacher-class-authorization-required", 403);
      const result = await db.prepare(`DELETE FROM platform_lesson_steps
        WHERE class_id = ?1 AND teacher_id = ?2 AND step_id = ?3`)
        .bind(classroom, owner, clean(id, "lesson-step-id")).run();
      return result.meta?.changes === 1;
    },

    async saveLessonStep({ teacherId, classId, step }) {
      const owner = clean(teacherId, "teacher-id");
      const classroom = clean(classId, "class-id");
      if (!(await this.teacherOwnsClass({ teacherId: owner, classId: classroom }))) throw Object.assign(new Error("teacher-class-authorization-required"), { status: 403 });
      const id = step?.id ? clean(step.id, "lesson-step-id") : `lesson-${random(18).toString("base64url")}`;
      const title = lessonText(step?.title, "lesson-title", 100);
      const directions = lessonText(step?.directions, "lesson-directions", 2000);
      const resources = lessonResources(step?.resources);
      const status = step?.status === "released" ? "released" : "draft";
      const order = Number.isSafeInteger(step?.order) && step.order >= 0 && step.order <= 999 ? step.order : 0;
      const updatedAt = now();
      const releasedAt = status === "released" ? updatedAt : null;
      const statement = db.prepare(`INSERT INTO platform_lesson_steps
        (step_id, class_id, teacher_id, title, directions, resources_json, status, sort_order, created_at, updated_at, released_at)
        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?9, ?10)
        ON CONFLICT(step_id) DO UPDATE SET title = excluded.title, directions = excluded.directions,
          resources_json = excluded.resources_json, status = excluded.status, sort_order = excluded.sort_order,
          updated_at = excluded.updated_at, released_at = excluded.released_at
        WHERE platform_lesson_steps.class_id = excluded.class_id AND platform_lesson_steps.teacher_id = excluded.teacher_id`)
        .bind(id, classroom, owner, title, directions, JSON.stringify(resources), status, order, updatedAt, releasedAt);
      if (status === "released" && typeof db.batch === "function") {
        await db.batch([statement, auditStatement({ eventType: "LESSON_STEP_RELEASED", actorRole: "teacher", actorId: owner, classId: classroom, occurredAt: updatedAt })]);
      } else {
        await statement.run();
      }
      return Object.freeze({ id, classId: classroom, title, directions, resources, status, order, updatedAt, releasedAt });
    },

    async listTeacherLessonSteps({ teacherId, classId }) {
      const owner = clean(teacherId, "teacher-id");
      const classroom = clean(classId, "class-id");
      if (!(await this.teacherOwnsClass({ teacherId: owner, classId: classroom }))) throw Object.assign(new Error("teacher-class-authorization-required"), { status: 403 });
      const result = await primary(db).prepare(`SELECT step_id, class_id, title, directions, resources_json, status, sort_order, updated_at, released_at
        FROM platform_lesson_steps WHERE class_id = ?1 AND teacher_id = ?2
        ORDER BY sort_order ASC, created_at ASC LIMIT 100`).bind(classroom, owner).all();
      return Object.freeze((result?.results || []).map(lessonProjection));
    },

    async listReleasedLessonSteps({ classId }) {
      const classroom = clean(classId, "class-id");
      const result = await primary(db).prepare(`SELECT step_id, class_id, title, directions, resources_json, status, sort_order, updated_at, released_at
        FROM platform_lesson_steps WHERE class_id = ?1 AND status = 'released'
        ORDER BY sort_order ASC, created_at ASC LIMIT 100`).bind(classroom).all();
      return Object.freeze((result?.results || []).map(lessonProjection));
    },

    async listActiveStudentLabels({ classId }) {
      const classroom = clean(classId, "class-id");
      const result = await primary(db).prepare(`SELECT ${signInLabelSql} AS display_label
        FROM platform_student_entries s JOIN platform_class_entry c ON c.class_id = s.class_id
        WHERE s.class_id = ?1 AND s.status = 'active'
        ORDER BY s.created_at ASC, s.student_id ASC LIMIT 40`).bind(classroom).all();
      return Object.freeze((result?.results || []).map((row) => displayLabel(row.display_label)));
    },

    async findStudentDisplayLabel({ studentId, classId }) {
      const row = await primary(db).prepare(`SELECT COALESCE(s.bob_name, s.display_label) AS display_label
        FROM platform_student_entries s JOIN platform_class_entry c ON c.class_id = s.class_id
        WHERE s.student_id = ?1 AND s.class_id = ?2 AND s.status = 'active'
        LIMIT 1`).bind(clean(studentId, "student-id"), clean(classId, "class-id")).first();
      return row?.display_label ? displayLabel(row.display_label) : null;
    },

    async createClassroom({ teacherId, name, studentLabels, bobNames, signInMethod = "code", classCode: requestedClassCode, reuseClassId }) {
      if (typeof db.batch !== "function") throw new Error("d1-batch-required");
      const owner = clean(teacherId, "teacher-id");
      const className = String(name || "").trim().replace(/\s+/g, " ");
      if (className.length < 2 || className.length > 80) throw new Error("valid-class-name-required");
      if (!Array.isArray(studentLabels) || studentLabels.length < 1 || studentLabels.length > 40) throw new Error("bounded-student-roster-required");
      const labels = studentLabels.map(displayLabel);
      if (new Set(labels.map((label) => label.toLowerCase())).size !== labels.length) throw new Error("unique-student-labels-required");
      if (!["code", "picture", "choice"].includes(signInMethod)) throw rosterError("invalid-classroom-settings");
      if (bobNames !== undefined && (!Array.isArray(bobNames) || bobNames.length !== labels.length)) throw rosterError("invalid-roster-name");
      const aliases = labels.map((_, index) => bobNames?.[index] ? displayLabel(bobNames[index]) : null);
      const allNames = [...labels, ...aliases.filter(Boolean)].map(normalizedRosterName);
      if (new Set(allNames).size !== allNames.length) throw rosterError("duplicate-roster-name", 409);
      const classId = `class-${random(18).toString("base64url")}`;
      if (requestedClassCode != null && reuseClassId != null) throw rosterError("invalid-custom-class-code");
      const archived = reuseClassId != null ? await ownedArchivedClass(owner, clean(reuseClassId, "class-id")) : null;
      const archivedCode = archived && openCredential("class-code", archived.class_id, archived.teacher_code_encrypted);
      if (archived && (!archivedCode || archived.class_code_hash !== classroomHash(archivedCode))) throw rosterError("archived-class-code-unavailable", 409);
      const { code: classCode, hash: classCodeHash } = archived
        ? { code: formatClassroomCode(archivedCode), hash: archived.class_code_hash }
        : requestedClassCode != null ? await customClassroomCode(requestedClassCode) : await nextClassroomCode();
      const marker = archived ? releasedCodeMarker() : null;
      const createdAt = now();
      const schoolId = await verifiedSchool(owner);
      const usedCodes = schoolId ? await schoolCodePool(schoolId) : new Set();
      const students = labels.map((label, index) => {
        const account = schoolId ? schoolAccountRecord(schoolId, label, usedCodes) : null;
        const next = account ? { code: account.code, hash: `school:${account.id}`, wordHash: null } : distinctStudentCode(usedCodes);
        return { studentId: `student-${random(18).toString("base64url")}`, displayLabel: label, bobName: aliases[index], studentCode: next.code, studentCodeHash: next.hash, codeWordHash: next.wordHash, account };
      });
      const statements = [
        ...(archived ? [db.prepare(`UPDATE platform_class_entry SET class_code_hash = ?4, teacher_code_encrypted = NULL, updated_at = ?5
          WHERE class_id = ?1 AND class_code_hash = ?3 AND status = 'inactive' AND EXISTS (SELECT 1 FROM platform_class_teachers
            WHERE class_id = ?1 AND teacher_id = ?2 AND status = 'active')`).bind(archived.class_id, owner, classCodeHash, marker, createdAt)] : []),
        db.prepare(`INSERT INTO platform_class_entry (class_id, class_name, class_code_hash, status, created_at, updated_at, teacher_code_encrypted, picture_required)
          VALUES (?1, ?2, ${archived ? "CASE WHEN EXISTS (SELECT 1 FROM platform_class_entry WHERE class_id = ?7 AND class_code_hash = ?8 AND status = 'inactive') THEN ?3 ELSE NULL END" : "?3"}, 'active', ?4, ?4, ?5, ?6)`)
          .bind(classId, className, classCodeHash, createdAt, sealCredential('class-code', classId, classCode), Number(!schoolId && signInMethod === "picture"), ...(archived ? [archived.class_id, marker] : [])),
        db.prepare(`INSERT INTO platform_class_teachers (teacher_id, class_id, status, created_at, updated_at) VALUES (?1, ?2, 'active', ?3, ?3)`).bind(owner, classId, createdAt),
        ...(schoolId ? [db.prepare(`UPDATE platform_class_entry SET school_id = ?2 WHERE class_id = ?1 AND EXISTS
          (SELECT 1 FROM platform_school_teachers WHERE school_id = ?2 AND teacher_id = ?3 AND status = 'active')`).bind(classId, schoolId, owner),
          ...students.map(student => insertSchoolAccount(student.account, createdAt))] : []),
        ...(schoolId || signInMethod !== "code" ? [db.prepare("INSERT INTO platform_class_picture_login (class_id, enabled) VALUES (?1, 1)").bind(classId)] : []),
        ...students.map((student) => db.prepare(`INSERT INTO platform_student_entries (student_id, class_id, display_label, student_code_hash, status, created_at, updated_at, code_word_hash, teacher_code_encrypted, bob_name, school_student_id) VALUES (?1, ?2, ?3, ?4, 'active', ?5, ?5, ?6, ?7, ?8, ?9)`).bind(student.studentId, classId, student.displayLabel, student.studentCodeHash, createdAt, student.codeWordHash, student.account ? null : sealCredential('student-code', student.studentId, student.studentCode), student.bobName, student.account?.id ?? null)),
        auditStatement({ eventType: "CLASSROOM_CREATED", actorRole: "teacher", actorId: owner, classId, occurredAt: createdAt }),
      ];
      try { await db.batch(statements); }
      catch (error) {
        if (archived && /NOT NULL constraint failed: platform_class_entry\.class_code_hash/i.test(String(error?.message))) throw rosterError("archived-class-code-unavailable", 409);
        try { codeConflict(error); } catch (conflict) { schoolAccountConflict(conflict); }
      }
      return Object.freeze({ classId, name: className, classCode, students: students.map(({ studentId, displayLabel: label, studentCode }) => Object.freeze({ studentId, displayLabel: label, studentCode })) });
    },

    async listTeacherClassrooms({ teacherId }) {
      const result = await primary(db).prepare(`SELECT c.class_id, c.class_name, c.status, c.school_id, c.class_code_hash, c.teacher_code_encrypted, COUNT(s.student_id) AS student_count, COALESCE(p.enabled, 0) AS picture_login_enabled,
          GROUP_CONCAT(CASE WHEN s.status = 'active' THEN ${signInLabelSql} END, CHAR(31)) AS student_labels
        FROM platform_class_entry c
        JOIN platform_class_teachers t ON t.class_id = c.class_id
        LEFT JOIN platform_student_entries s ON s.class_id = c.class_id AND s.status = 'active'
        LEFT JOIN platform_class_picture_login p ON p.class_id = c.class_id
        WHERE t.teacher_id = ?1 AND t.status = 'active'
          AND (c.school_id IS NULL OR EXISTS (SELECT 1 FROM platform_school_teachers st WHERE st.school_id=c.school_id AND st.teacher_id=?1 AND st.status='active'))
        GROUP BY c.class_id, c.class_name, c.status
        ORDER BY c.created_at DESC
        LIMIT 50`).bind(clean(teacherId, "teacher-id")).all();
      return Object.freeze((result?.results || []).map((row) => Object.freeze({ id: String(row.class_id), name: String(row.class_name), status: String(row.status), ...(row.school_id ? { schoolAccount: true } : {}), codeReleased: String(row.class_code_hash).startsWith("released:"), classCode: formatClassroomCode(openCredential("class-code", row.class_id, row.teacher_code_encrypted)), pictureLoginEnabled: row.picture_login_enabled === 1, studentCount: Number(row.student_count) || 0, studentLabels: String(row.student_labels || "").split(String.fromCharCode(31)).filter(Boolean) })));
    },

    async findOrCreateGoogleTeacher({ subject, hostedDomain = null }) {
      const subjectHash = identityHash(`google:${clean(subject, "google-subject")}`);
      const domain = hostedDomain ? String(hostedDomain).trim().toLowerCase().slice(0, 253) : null;
      const existing = await primary(db).prepare(`SELECT teacher_id FROM platform_teacher_identities WHERE google_subject_hash = ?1 LIMIT 1`).bind(subjectHash).first();
      if (existing?.teacher_id) return Object.freeze({ teacherId: clean(existing.teacher_id, "teacher-id"), created: false });
      const teacherId = `teacher-${random(18).toString("base64url")}`;
      const createdAt = now();
      await db.prepare(`INSERT INTO platform_teacher_identities (teacher_id, google_subject_hash, hosted_domain, created_at, updated_at)
        VALUES (?1, ?2, ?3, ?4, ?4)
        ON CONFLICT(google_subject_hash) DO NOTHING`).bind(teacherId, subjectHash, domain, createdAt).run();
      const saved = await primary(db).prepare(`SELECT teacher_id FROM platform_teacher_identities WHERE google_subject_hash = ?1 LIMIT 1`).bind(subjectHash).first();
      if (!saved?.teacher_id) throw new Error("teacher-identity-create-failed");
      return Object.freeze({ teacherId: clean(saved.teacher_id, "teacher-id"), created: saved.teacher_id === teacherId });
    },

    async findStudentEntry({ classCode, studentCode, studentId = null, pictureSetup = false }) {
      const classroom = normalizeClassroomCode(classCode);
      const student = normalizeEntryCode(studentCode);
      if (!/^[A-Z0-9-]{4,32}$/.test(classroom) || !/^(?:[A-Z0-9-]{4,32}|\d{3})$/.test(student)) return null;
      const classroomHash = createHmac("sha256", lookupKey).update(`class-code:${classroom}`).digest("base64url");
      if (studentId) {
        const member = await schoolStudentMember(classroomHash, studentId);
        if (member) return /^\d{3,4}$/.test(student) ? checkSchoolCredential(member, "code", schoolCodeHash(member.school_id, student)) : null;
      }
      const studentHash = createHmac("sha256", lookupKey).update(`student-code:${student}`).digest("base64url");
      const allowCodeSignIn = pictureSetup ? "" : "AND NOT (c.picture_required = 1 AND EXISTS (SELECT 1 FROM platform_class_picture_login p WHERE p.class_id = c.class_id AND p.enabled = 1))";
      const row = await primary(db).prepare(`SELECT s.student_id, s.class_id
        FROM platform_student_entries s
        JOIN platform_class_entry c ON c.class_id = s.class_id
        WHERE c.class_code_hash = ?1 AND s.student_code_hash = ?2
          AND c.status = 'active' AND s.status = 'active' AND s.school_student_id IS NULL ${allowCodeSignIn}
        ${studentId ? "AND s.student_id = ?3" : ""}
        LIMIT 1`).bind(...[classroomHash, studentHash, ...(studentId ? [String(studentId)] : [])]).first();
      if (row) return { studentId: row.student_id, classId: row.class_id };
      if (!studentId || !/^(?:[A-Z]+-\d{4}|\d{3})$/.test(student)) return null;
      const hash = wordCodeHash(student);
      const selected = await primary(db).prepare(`SELECT s.class_id FROM platform_student_entries s
        JOIN platform_class_entry c ON c.class_id = s.class_id
        WHERE c.class_code_hash = ?1 AND s.student_id = ?2 AND s.student_code_hash LIKE 'word:%'
          AND c.status = 'active' AND s.status = 'active' AND s.school_student_id IS NULL ${allowCodeSignIn}`).bind(classroomHash, String(studentId)).first();
      if (!selected) return null;
      const check = await db.prepare(`INSERT INTO platform_student_word_code_attempts (student_id, failed_attempts)
        SELECT s.student_id, CASE WHEN s.student_code_hash = ?3 THEN 0 ELSE 1 END FROM platform_student_entries s
        JOIN platform_class_entry c ON c.class_id = s.class_id
        WHERE s.student_id = ?1 AND s.class_id = ?2 AND s.status = 'active' AND c.status = 'active' AND s.student_code_hash LIKE 'word:%' AND s.school_student_id IS NULL ${allowCodeSignIn}
        ON CONFLICT(student_id) DO UPDATE SET failed_attempts = CASE WHEN excluded.failed_attempts = 0 THEN 0
          ELSE platform_student_word_code_attempts.failed_attempts + 1 END
        WHERE platform_student_word_code_attempts.failed_attempts < 5
        RETURNING failed_attempts`).bind(String(studentId), selected.class_id, hash).first();
      return check?.failed_attempts === 0 ? { studentId: String(studentId), classId: selected.class_id } : null;
    },

    async studentSignInRoster({ classCode }) {
      const code = normalizeClassroomCode(classCode);
      if (!/^[A-Z0-9-]{4,32}$/.test(code)) return null;
      const hash = createHmac("sha256", lookupKey).update(`class-code:${code}`).digest("base64url");
      const connection = primary(db);
      const classroom = await connection.prepare(`SELECT c.class_id, c.class_name, c.school_id, c.picture_required, COALESCE(p.enabled, 0) AS picture_enabled
        FROM platform_class_entry c LEFT JOIN platform_class_picture_login p ON p.class_id = c.class_id
        WHERE c.class_code_hash = ?1 AND c.status = 'active'`).bind(hash).first();
      if (!classroom) return null;
      const result = await connection.prepare(`SELECT student_id, display_label, bob_name FROM platform_student_entries
        WHERE class_id = ?1 AND status = 'active' ORDER BY display_label COLLATE NOCASE, student_id LIMIT 40`)
        .bind(classroom.class_id).all();
      return { name: classroom.class_name, pictureLoginEnabled: Boolean(classroom.school_id) || classroom.picture_enabled === 1,
        ...(classroom.school_id ? { schoolAccount: true } : classroom.picture_enabled === 1 && classroom.picture_required === 1 ? { pictureRequired: true } : {}),
        students: (result.results || []).map((row) => ({ id: row.student_id, name: row.display_label, bobName: row.bob_name || "" })) };
    },

    async studentBobNameOptions({ studentId, classId }) {
      const profile = await readBobProfile({ studentId, classId });
      const roster = await primary(db).prepare(`SELECT display_label, bob_name FROM platform_student_entries
        WHERE class_id = ?1 AND status = 'active' LIMIT 40`).bind(classId).all();
      const usedLabels = (roster.results || []).flatMap((item) => [item.display_label, item.bob_name].filter(Boolean));
      const expiresAt = now() + 10 * 60 * 1000;
      const names = randomNameBobChoices(profile.name, { usedLabels, random: () => random(4).readUInt32BE() / 2 ** 32 });
      return {
        ...profile,
        choices: names.map((bobName) => ({
          bobName,
          expiresAt,
          signature: bobChoiceSignature({ studentId, classId, name: profile.name, bobName, expiresAt }),
        })),
      };
    },

    async setStudentBobName({ studentId, classId, choice }) {
      const profile = await readBobProfile({ studentId, classId });
      let bobName = null;
      if (choice !== null) {
        if (!choice || typeof choice.bobName !== "string" || !Number.isSafeInteger(choice.expiresAt)
          || choice.expiresAt <= now() || !/^[A-Za-z0-9_-]{43}$/.test(choice.signature || "")) {
          throw rosterError("bob-name-choice-expired");
        }
        bobName = displayLabel(choice.bobName);
        const expected = bobChoiceSignature({ studentId, classId, name: profile.name, bobName, expiresAt: choice.expiresAt });
        if (!timingSafeEqual(Buffer.from(expected), Buffer.from(choice.signature))) throw rosterError("bob-name-choice-expired");
      }
      if ((bobName || "") === profile.bobName) return profile;
      if (profile.changesNeedApproval) {
        const requestId = random(18).toString("base64url");
        const result = await db.prepare(`INSERT INTO platform_student_bob_name_requests (student_id, request_id, requested_name, current_name)
          SELECT student_id, ?3, ?4, bob_name FROM platform_student_entries
          WHERE student_id = ?1 AND class_id = ?2 AND status = 'active' AND COALESCE(bob_name, '') = ?5
          ON CONFLICT(student_id) DO UPDATE SET request_id = excluded.request_id, requested_name = excluded.requested_name,
            current_name = excluded.current_name WHERE platform_student_bob_name_requests.request_id IS NULL`)
          .bind(studentId, classId, requestId, bobName, profile.bobName).run();
        if (!result.meta?.changes) throw rosterError("bob-name-request-pending", 409);
        return readBobProfile({ studentId, classId });
      }
      const firstChoice = random(18).toString("base64url");
      const reserve = db.prepare(`INSERT INTO platform_student_bob_name_requests (student_id, first_choice_id)
        SELECT student_id, ?3 FROM platform_student_entries
        WHERE student_id = ?1 AND class_id = ?2 AND status = 'active' AND bob_name IS NULL
          AND NOT EXISTS (SELECT 1 FROM platform_student_entries s WHERE s.class_id = ?2 AND s.student_id <> ?1 AND s.status = 'active'
            AND (LOWER(s.bob_name) = LOWER(?4) OR LOWER(s.display_label) = LOWER(?4)))
        ON CONFLICT(student_id) DO NOTHING`).bind(studentId, classId, firstChoice, bobName);
      const save = db.prepare(`UPDATE platform_student_entries SET bob_name = ?3, updated_at = ?4
        WHERE student_id = ?1 AND class_id = ?2 AND status = 'active' AND display_label = ?5 AND bob_name IS NULL
          AND EXISTS (SELECT 1 FROM platform_student_bob_name_requests WHERE student_id = ?1 AND first_choice_id = ?6)`)
        .bind(studentId, classId, bobName, now(), profile.name, firstChoice);
      const cleanup = db.prepare(`DELETE FROM platform_student_bob_name_requests WHERE student_id = ?1 AND first_choice_id = ?2
        AND EXISTS (SELECT 1 FROM platform_student_entries WHERE student_id = ?1 AND bob_name IS NULL)`).bind(studentId, firstChoice);
      const result = await db.batch([reserve, save, cleanup]);
      if (!result[1]?.meta?.changes) throw rosterError("bob-name-unavailable", 409);
      return readBobProfile({ studentId, classId });
    },

    async readClassRoster({ teacherId, classId }) {
      const owner = clean(teacherId, "teacher-id");
      const classroom = clean(classId, "class-id");
      const connection = primary(db);
      const state = await connection.prepare(`SELECT c.class_name, c.sign_in_name, c.teacher_code_encrypted, c.school_id, c.switch_bob_enabled, c.picture_required, COALESCE(p.enabled, 0) AS picture_enabled
        FROM platform_class_entry c JOIN platform_class_teachers t ON t.class_id = c.class_id
        LEFT JOIN platform_class_picture_login p ON p.class_id = c.class_id
        WHERE c.class_id = ?1 AND t.teacher_id = ?2 AND c.status = 'active' AND t.status = 'active'
          AND (c.school_id IS NULL OR EXISTS (SELECT 1 FROM platform_school_teachers st WHERE st.school_id=c.school_id AND st.teacher_id=?2 AND st.status='active'))`)
        .bind(classroom, owner).first();
      if (!state) throw rosterError("teacher-class-authorization-required", 403);
      const result = await connection.prepare(`SELECT s.student_id, s.display_label, s.bob_name, s.status, r.student_id AS bob_name_choice_started, r.request_id, r.requested_name, recovery.requested_at AS recovery_requested_at, s.teacher_code_encrypted, p.teacher_picture_encrypted, a.school_student_id, a.code_encrypted AS school_code_encrypted, a.picture_encrypted AS school_picture_encrypted, a.claimed_at,
          CASE WHEN a.picture_hash IS NOT NULL OR (s.school_student_id IS NULL AND p.student_id IS NOT NULL) THEN 1 ELSE 0 END AS picture_is_set
        FROM platform_student_entries s
        JOIN platform_class_teachers t ON t.class_id = s.class_id
        LEFT JOIN platform_student_picture_credentials p ON p.student_id = s.student_id
        LEFT JOIN platform_school_students a ON a.school_student_id = s.school_student_id
        LEFT JOIN platform_student_bob_name_requests r ON r.student_id = s.student_id
        LEFT JOIN platform_student_recovery recovery ON recovery.student_id = s.student_id
        WHERE s.class_id = ?1 AND t.teacher_id = ?2 AND t.status = 'active'
        ORDER BY s.status, s.created_at, s.student_id`).bind(classroom, owner).all();
      return {
        classId: classroom,
        name: state.class_name,
        classCode: formatClassroomCode(openCredential("class-code", classroom, state.teacher_code_encrypted)),
        signInName: state.sign_in_name,
        switchBobEnabled: state.switch_bob_enabled === 1,
        schoolAccount: Boolean(state.school_id),
        pictureLoginEnabled: Boolean(state.school_id) || state.picture_enabled === 1,
        pictureRequired: !state.school_id && state.picture_enabled === 1 && state.picture_required === 1,
        students: (result.results || []).map((student) => ({
          id: student.student_id,
          name: student.display_label,
          bobName: student.bob_name || "",
          active: student.status === "active",
          pictureIsSet: student.picture_is_set === 1,
          studentCode: student.status === "active" ? student.school_student_id ? openCredential("school-code", student.school_student_id, student.school_code_encrypted) : openCredential("student-code", student.student_id, student.teacher_code_encrypted) : null,
          picture: student.status === "active" ? student.school_student_id ? openCredential("school-picture", student.school_student_id, student.school_picture_encrypted) : openCredential("picture", student.student_id, student.teacher_picture_encrypted) : null,
          ...(student.school_student_id ? { schoolAccount: true, schoolAccountClaimed: Boolean(student.claimed_at || student.school_picture_encrypted) } : {}),
          recoveryRequested: Boolean(student.recovery_requested_at),
          bobNameChoiceStarted: Boolean(student.bob_name_choice_started),
          bobNameRequest: student.request_id ? { id: student.request_id, bobName: student.requested_name || "" } : null,
        })),
      };
    },

    async updateClassRoster({ teacherId, classId, change }) {
      if (["list-archived-school-students", "issue-archived-school-link"].includes(change?.operation)) {
        const owner = clean(teacherId, "teacher-id"), classroom = clean(classId, "class-id");
        const authorized = `EXISTS (SELECT 1 FROM platform_class_entry c JOIN platform_class_teachers t ON t.class_id=c.class_id
          JOIN platform_school_teachers st ON st.school_id=c.school_id AND st.teacher_id=t.teacher_id
          WHERE c.class_id=?1 AND c.status='inactive' AND t.teacher_id=?2 AND t.status='active' AND st.status='active')`;
        if (!(await primary(db).prepare(`SELECT 1 AS authorized WHERE ${authorized}`).bind(classroom,owner).first())) throw rosterError("teacher-class-authorization-required",403);
        if (change.operation === "list-archived-school-students") {
          const rows = await primary(db).prepare(`SELECT student_id,display_label FROM platform_student_entries WHERE class_id=?1
            AND school_student_id IS NOT NULL AND status='active' AND ${authorized} ORDER BY display_label COLLATE NOCASE LIMIT 40`).bind(classroom,owner).all();
          return { students:(rows.results || []).map(row=>({id:row.student_id,name:row.display_label})) };
        }
        const token=random(24).toString("base64url"), studentId=clean(change.studentId,"student-id"), expiresAt=now()+30*24*60*60*1000;
        const result=await db.prepare(`INSERT INTO platform_school_student_links(token_hash,school_student_id,expires_at)
          SELECT ?4,school_student_id,?5 FROM platform_student_entries WHERE student_id=?3 AND class_id=?1 AND status='active'
          AND school_student_id IS NOT NULL AND ${authorized}`).bind(classroom,owner,studentId,transferHash(token),expiresAt).run();
        if (!result.meta?.changes) throw rosterError("school-student-link-unavailable",409);
        return { issued:{linkToken:token} };
      }

      if (["archive-class", "restore-class", "release-archived-class-code"].includes(change?.operation)) {
        const owner = clean(teacherId, "teacher-id");
        const classroom = clean(classId, "class-id");
        const archive = change.operation === "archive-class";
        const release = change.operation === "release-archived-class-code";
        const timestamp = now();
        const archived = archive ? null : await ownedArchivedClass(owner, classroom);
        const released = archived && String(archived.class_code_hash).startsWith("released:");
        if (release && released) throw rosterError("archived-class-code-unavailable", 409);
        const replacement = !release && released ? await nextClassroomCode() : null;
        const eligible = `class_id = ?1 AND status = ?5 AND EXISTS (SELECT 1 FROM platform_class_teachers
          WHERE class_id = ?1 AND teacher_id = ?2 AND status = 'active')`;
        const update = (release || replacement)
          ? db.prepare(`UPDATE platform_class_entry SET status = ?3, updated_at = ?4, class_code_hash = ?6, teacher_code_encrypted = ?7
              WHERE ${eligible} AND class_code_hash = ?8`)
              .bind(classroom, owner, release ? "inactive" : "active", timestamp, "inactive",
                release ? releasedCodeMarker() : replacement.hash,
                release ? null : sealCredential("class-code", classroom, replacement.code), archived.class_code_hash)
          : db.prepare(`UPDATE platform_class_entry SET status = ?3, updated_at = ?4
              WHERE ${eligible}${archive ? "" : " AND class_code_hash = ?6"}`)
              .bind(classroom, owner, archive ? "inactive" : "active", timestamp, archive ? "active" : "inactive", ...(archive ? [] : [archived.class_code_hash]));
        const statements = [update];
        if (archive) statements.push(db.prepare(`UPDATE platform_sessions SET revoked_at = ?2
          WHERE class_id = ?1 AND role = 'student' AND revoked_at IS NULL AND changes() > 0`).bind(classroom, timestamp));
        let results;
        try { results = await db.batch(statements); } catch (error) { codeConflict(error); }
        if (!results[0]?.meta?.changes) throw rosterError("roster-change-conflict", 409);
        return { classrooms: await this.listTeacherClassrooms({ teacherId: owner }) };
      }

      const roster = await this.readClassRoster({ teacherId, classId });
      const classroom = roster.classId;
      const owner = clean(teacherId, "teacher-id");
      const active = roster.students.filter((student) => student.active);
      const operation = change?.operation;
      const nowMs = now();
      const ownedClass = `EXISTS (SELECT 1 FROM platform_class_teachers t JOIN platform_class_entry c ON c.class_id = t.class_id
        WHERE t.class_id = ?1 AND t.teacher_id = ?2 AND t.status = 'active' AND c.status = 'active'
          AND (c.school_id IS NULL OR EXISTS (SELECT 1 FROM platform_school_teachers st WHERE st.school_id=c.school_id AND st.teacher_id=?2 AND st.status='active')))`;
      let issued = null;

      if (operation === "enable-school-accounts") {
        if (roster.schoolAccount) return { roster, issued };
        const schoolId = await verifiedSchool(owner);
        if (!schoolId) throw rosterError("verified-school-membership-required", 403);
        // Explicit migration only. Preserve every class/student ID and existing numeric secret.
        // Duplicate codes or unavailable credentials abort the whole migration without changing any code.
        const legacy = await primary(db).prepare(`SELECT s.student_id, s.display_label, s.student_code_hash, s.teacher_code_encrypted,
            p.picture_hash, p.teacher_picture_encrypted
          FROM platform_student_entries s LEFT JOIN platform_student_picture_credentials p ON p.student_id=s.student_id WHERE s.class_id=?1`).bind(classroom).all();
        const used = await schoolCodePool(schoolId);
        const accounts = (legacy.results || []).map(row => {
          const code = openCredential("student-code", row.student_id, row.teacher_code_encrypted);
          if (!code || row.student_code_hash !== wordCodeHash(code)) throw rosterError("school-account-code-reset-required", 409);
          const picture = openCredential("picture", row.student_id, row.teacher_picture_encrypted);
          if (row.picture_hash && (!picture || pictureDigest(row.student_id, picture) !== row.picture_hash)) throw rosterError("school-account-picture-reset-required", 409);
          return { row, account: schoolAccountRecord(schoolId, row.display_label, used, code, picture) };
        });
        const updates = [
          db.prepare(`UPDATE platform_class_entry SET school_id=?3, picture_required=0 WHERE class_id=?1 AND school_id IS NULL AND ${ownedClass}
            AND EXISTS (SELECT 1 FROM platform_school_teachers WHERE teacher_id=?2 AND school_id=?3 AND status='active')`).bind(classroom, owner, schoolId),
          ...accounts.flatMap(({ row, account }) => [
            insertSchoolAccount(account, nowMs, true),
            db.prepare(`UPDATE platform_student_entries SET school_student_id=?4, student_code_hash=?5, code_word_hash=NULL, teacher_code_encrypted=NULL
              WHERE class_id=?1 AND student_id=?3 AND school_student_id IS NULL AND ${ownedClass}
                AND student_code_hash=?6
                AND COALESCE((SELECT picture_hash FROM platform_student_picture_credentials WHERE student_id=?3),'')=?7`)
               .bind(classroom, owner, row.student_id, account.id, `school:${account.id}`, row.student_code_hash, row.picture_hash || ""),
            db.prepare(`UPDATE platform_school_students SET display_label=CASE WHEN EXISTS
              (SELECT 1 FROM platform_student_entries WHERE student_id=?2 AND school_student_id=?1) THEN display_label ELSE NULL END WHERE school_student_id=?1`).bind(account.id, row.student_id),
          ]),
          // The NOT NULL constraint is a transaction-wide assertion that no roster row was skipped.
          db.prepare(`INSERT INTO platform_class_picture_login(class_id, enabled)
            VALUES (?1, CASE WHEN EXISTS (SELECT 1 FROM platform_class_entry WHERE class_id=?1 AND school_id=?3)
              AND NOT EXISTS (SELECT 1 FROM platform_student_entries WHERE class_id=?1 AND school_student_id IS NULL)
              AND ${ownedClass} THEN 1 ELSE NULL END)
            ON CONFLICT(class_id) DO UPDATE SET enabled=excluded.enabled`).bind(classroom, owner, schoolId),
          db.prepare(`UPDATE platform_sessions SET revoked_at=?2 WHERE class_id=?1 AND role='student' AND revoked_at IS NULL`).bind(classroom, nowMs),
        ];
        try { await db.batch(updates); } catch (error) {
          if (/NOT NULL constraint failed: (platform_class_picture_login.enabled|platform_school_students.display_label)/.test(String(error?.message))) throw rosterError("roster-change-conflict", 409);
          schoolAccountConflict(error);
        }
        return { roster: await this.readClassRoster({ teacherId: owner, classId: classroom }), issued };
      }

      if (["issue-school-link", "link-school-student"].includes(operation)) {
        if (!roster.schoolAccount) throw rosterError("school-student-link-required", 409);
        const student = active.find(item => item.id === change.studentId);
        if (!student?.schoolAccount) throw rosterError("roster-student-not-active", 409);
        const member = await primary(db).prepare(`SELECT a.school_student_id, a.school_id, a.claimed_at, a.picture_hash
          FROM platform_student_entries s JOIN platform_class_entry c ON c.class_id=s.class_id ${schoolAccountJoin}
          WHERE s.student_id=?3 AND s.class_id=?1 AND s.status='active' AND ${ownedClass}`).bind(classroom, owner, student.id).first();
        if (!member) throw rosterError("school-student-link-unavailable", 409);
        if (operation === "issue-school-link") {
          // Teachers can hand this one-use enrollment credential to another verified teacher.
          // It never grants sign-in or permission to read another class's work.
          const token = random(24).toString("base64url");
          const expiresAt = nowMs + 30 * 24 * 60 * 60 * 1000;
          const result = await db.prepare(`INSERT INTO platform_school_student_links(token_hash, school_student_id, expires_at)
            SELECT ?4, s.school_student_id, ?5 FROM platform_student_entries s
            WHERE s.class_id=?1 AND s.student_id=?3 AND s.status='active' AND ${ownedClass}`)
            .bind(classroom, owner, student.id, transferHash(token), expiresAt).run();
          if (!result.meta?.changes) throw rosterError("school-student-link-unavailable", 409);
          return { roster, issued: { studentId: student.id, studentName: student.name, linkToken: token } };
        }
        const linkToken = String(change.linkToken || "").trim();
        if (!/^[A-Za-z0-9_-]{32}$/.test(linkToken) || member.claimed_at || member.picture_hash) throw rosterError("school-student-link-unavailable", 409);
        const tokenHash = transferHash(linkToken);
        // Never match by name alone. Token must come from the same verified school, and the
        // target roster label must match; a claimed account cannot be silently replaced.
        const source = await primary(db).prepare(`SELECT a.school_student_id, a.display_label FROM platform_school_student_links l
          JOIN platform_school_students a ON a.school_student_id=l.school_student_id
          WHERE l.token_hash=?1 AND l.consumed_by IS NULL AND l.expires_at>?2 AND a.school_id=?3`).bind(tokenHash, nowMs, member.school_id).first();
        if (!source || source.school_student_id === member.school_student_id || normalizedRosterName(source.display_label) !== normalizedRosterName(student.name)) throw rosterError("school-student-link-unavailable", 409);
        const updates = [
          db.prepare(`UPDATE platform_student_entries SET school_student_id=?4, student_code_hash=?5, updated_at=?6
            WHERE class_id=?1 AND student_id=?3 AND status='active' AND school_student_id=?7 AND ${ownedClass}
              AND EXISTS (SELECT 1 FROM platform_school_students WHERE school_student_id=?7 AND claimed_at IS NULL AND picture_hash IS NULL)
              AND NOT EXISTS (SELECT 1 FROM platform_student_entries other WHERE other.school_student_id=?7 AND other.student_id<>?3)
              AND EXISTS (SELECT 1 FROM platform_school_student_links WHERE token_hash=?8 AND consumed_by IS NULL AND expires_at>?6 AND school_student_id=?4)`)
            .bind(classroom, owner, student.id, source.school_student_id, `school:${source.school_student_id}`, nowMs, member.school_student_id, tokenHash),
          db.prepare(`UPDATE platform_school_student_links SET consumed_by=?1 WHERE token_hash=?2 AND changes()>0 AND consumed_by IS NULL`).bind(student.id, tokenHash),
          db.prepare(`UPDATE platform_sessions SET revoked_at=?2 WHERE user_id=?1 AND role='student' AND revoked_at IS NULL AND changes()>0`).bind(student.id, nowMs),
          db.prepare(`DELETE FROM platform_school_students WHERE school_student_id=?1 AND claimed_at IS NULL AND picture_hash IS NULL
            AND NOT EXISTS (SELECT 1 FROM platform_student_entries WHERE school_student_id=?1)
            AND NOT EXISTS (SELECT 1 FROM platform_school_student_links WHERE school_student_id=?1)`).bind(member.school_student_id),
        ];
        let results;
        try { results = await db.batch(updates); } catch (error) { schoolAccountConflict(error); }
        if (!results[0]?.meta?.changes || !results[1]?.meta?.changes) throw rosterError("school-student-link-unavailable", 409);
        return { roster: await this.readClassRoster({ teacherId: owner, classId: classroom }), issued };
      }

      if (roster.schoolAccount && operation === "settings") {
        change = { ...change, pictureLoginEnabled: true, pictureRequired: false };
      }
      if (operation === "offer-sign-in-choice-in-all-classes") {
        const ownedActiveClasses = `SELECT c.class_id FROM platform_class_entry c JOIN platform_class_teachers t ON c.class_id = t.class_id
          WHERE t.teacher_id = ?1 AND t.status = 'active' AND c.status = 'active'`;
        await db.batch([
          db.prepare(`UPDATE platform_class_entry SET picture_required = 0, updated_at = ?2
            WHERE picture_required = 1 AND class_id IN (${ownedActiveClasses})`).bind(owner, nowMs),
          db.prepare(`INSERT INTO platform_class_picture_login (class_id, enabled)
            SELECT class_id, 1 FROM (${ownedActiveClasses}) WHERE 1
            ON CONFLICT(class_id) DO UPDATE SET enabled = 1`).bind(owner),
        ]);
        return { roster: await this.readClassRoster({ teacherId: owner, classId: classroom }), issued };
      }

      if (operation === "move-student") {
        const destination = clean(change.destinationClassId, "class-id");
        if (destination === classroom) throw rosterError("invalid-destination-class");
        const student = active.find(({ id }) => id === change.studentId);
        if (!student) throw rosterError("roster-student-not-active", 409);
        const targetRoster = await this.readClassRoster({ teacherId: owner, classId: destination });
        if (roster.schoolAccount || targetRoster.schoolAccount) throw rosterError("school-student-link-required", 409);
        const targetStudents = targetRoster.students.filter(({ active }) => active);
        if (targetStudents.length >= 40) throw rosterError("classroom-roster-full", 409);
        const names = new Set([student.name, student.bobName].filter(Boolean).map(normalizedRosterName));
        if (targetStudents.some(({ name, bobName }) => [name, bobName].some((value) => value && names.has(normalizedRosterName(value))))) {
          throw rosterError("duplicate-roster-name", 409);
        }
        const sourceCode = await primary(db).prepare(`SELECT student_code_hash, code_word_hash, teacher_code_encrypted
          FROM platform_student_entries WHERE student_id = ?1 AND class_id = ?2 AND status = 'active'`).bind(student.id, classroom).first();
        if (!sourceCode) throw rosterError("roster-change-conflict", 409);
        const collision = await primary(db).prepare(`SELECT 1 FROM platform_student_entries WHERE class_id = ?1
          AND (student_code_hash = ?2 OR code_word_hash = ?3)`).bind(destination, sourceCode.student_code_hash, sourceCode.code_word_hash).first();
        const replacement = collision ? await nextClassStudentCode(destination) : null;
        const move = db.prepare(`UPDATE platform_student_entries SET class_id = ?4, updated_at = ?5,
            student_code_hash = ?6, code_word_hash = ?7, teacher_code_encrypted = ?8
          WHERE class_id = ?1 AND student_id = ?3 AND status = 'active' AND ${ownedClass}
            AND student_code_hash = ?9 AND display_label = ?10 AND COALESCE(bob_name, '') = ?11
            AND EXISTS (SELECT 1 FROM platform_class_teachers t JOIN platform_class_entry c ON c.class_id = t.class_id
              WHERE t.class_id = ?4 AND t.teacher_id = ?2 AND t.status = 'active' AND c.status = 'active')
            AND (SELECT COUNT(*) FROM platform_student_entries WHERE class_id = ?4 AND status = 'active') < 40
            AND NOT EXISTS (SELECT 1 FROM platform_student_entries other WHERE other.class_id = ?4 AND (
              other.student_code_hash = ?6 OR other.code_word_hash = ?7 OR (other.status = 'active' AND
              (LOWER(other.display_label) IN (LOWER(?10), LOWER(NULLIF(?11, ''))) OR LOWER(other.bob_name) IN (LOWER(?10), LOWER(NULLIF(?11, '')))))))`)
          .bind(classroom, owner, student.id, destination, nowMs, replacement?.hash ?? sourceCode.student_code_hash,
            replacement?.wordHash ?? sourceCode.code_word_hash,
            replacement ? sealCredential("student-code", student.id, replacement.code) : sourceCode.teacher_code_encrypted,
            sourceCode.student_code_hash, student.name, student.bobName);
        const statements = [move];
        if (change.moveCurrentYearWork === true) {
          const current = new Date(nowMs);
          const schoolYear = current.getUTCFullYear() - (current.getUTCMonth() < 6 ? 1 : 0);
          statements.push(db.prepare(`UPDATE platform_mission_work SET class_id = ?3
            WHERE class_id = ?1 AND student_id = ?2 AND saved_at >= ?4 AND changes() > 0`)
            .bind(classroom, student.id, destination, Date.UTC(schoolYear, 6, 1)));
        }
        statements.push(db.prepare(`UPDATE platform_sessions SET revoked_at = ?4
          WHERE class_id = ?1 AND user_id = ?2 AND role = 'student' AND revoked_at IS NULL
            AND EXISTS (SELECT 1 FROM platform_student_entries WHERE student_id = ?2 AND class_id = ?3 AND updated_at = ?4)`)
          .bind(classroom, student.id, destination, nowMs));
        const results = await db.batch(statements);
        if (!results[0]?.meta?.changes) throw rosterError("roster-change-conflict", 409);
        if (replacement) issued = { studentId: student.id, studentName: student.name, code: replacement.code };
        return { roster: await this.readClassRoster({ teacherId: owner, classId: classroom }), issued };
      }

      if (operation === "assign-class-bob-names") {
        const usedLabels = active.flatMap(({ name, bobName }) => [name, bobName]);
        const assignments = active.filter((student) => !student.bobName && !student.bobNameChoiceStarted).map((student) => {
          const [bobName] = randomNameBobChoices(student.name, { usedLabels, random: () => random(4).readUInt32BE() / 2 ** 32 });
          usedLabels.push(bobName);
          return db.prepare(`UPDATE platform_student_entries SET bob_name = ?4, updated_at = ?5
            WHERE class_id = ?1 AND student_id = ?3 AND status = 'active' AND display_label = ?6
              AND COALESCE(bob_name, '') = '' AND ${ownedClass}
              AND NOT EXISTS (SELECT 1 FROM platform_student_bob_name_requests r WHERE r.student_id = ?3)
              AND NOT EXISTS (SELECT 1 FROM platform_student_entries other
                WHERE other.class_id = ?1 AND other.status = 'active' AND other.student_id <> ?3
                  AND (LOWER(other.display_label) = LOWER(?4) OR LOWER(other.bob_name) = LOWER(?4)))`)
            .bind(classroom, owner, student.id, bobName, nowMs, student.name);
        });
        const results = assignments.length ? await db.batch(assignments) : [];
        const assignedBobNames = results.reduce((total, result) => total + (result.meta?.changes || 0), 0);
        return { roster: await this.readClassRoster({ teacherId: owner, classId: classroom }), issued, assignedBobNames };
      }
      if (operation === "save-existing-class-code") {
        const code = normalizeClassroomCode(change.classCode);
        if (!/^[A-Z0-9-]{4,32}$/.test(code)) throw rosterError("class-code-not-recognized");
        const hash = createHmac("sha256", lookupKey).update(`class-code:${code}`).digest("base64url");
        const result = await db.prepare(`UPDATE platform_class_entry SET teacher_code_encrypted = ?4
          WHERE class_id = ?1 AND class_code_hash = ?3 AND ${ownedClass}`)
          .bind(classroom, owner, hash, sealCredential("class-code", classroom, formatClassroomCode(code))).run();
        if (!result.meta?.changes) throw rosterError("class-code-not-recognized", 409);
      } else if (operation === "replace-class-code" || operation === "set-custom-class-code") {
        const { code, hash } = operation === "set-custom-class-code" ? await customClassroomCode(change.classCode, classroom) : await nextClassroomCode();
        if (roster.classCode === code) return { roster, issued };
        let result;
        try { result = await db.prepare(`UPDATE platform_class_entry SET class_code_hash = ?3, updated_at = ?4, teacher_code_encrypted = ?5
          WHERE class_id = ?1 AND class_code_hash <> ?3 AND ${ownedClass}`).bind(classroom, owner, hash, nowMs, sealCredential("class-code", classroom, code)).run(); } catch (error) { codeConflict(error); }
        if (!result.meta?.changes) throw rosterError("roster-change-conflict", 409);
        issued = { className: roster.name, classCode: code };
      } else if (operation === "settings") {
        const name = String(change.name || "").trim().replace(/\s+/g, " ");
        const mode = change.signInName;
        const pictureRequired = change.pictureRequired ?? roster.pictureRequired;
        const switchBobEnabled = change.switchBobEnabled ?? roster.switchBobEnabled;
        if (typeof switchBobEnabled !== "boolean" || typeof pictureRequired !== "boolean") throw rosterError("invalid-classroom-settings");
        if (name.length < 2 || name.length > 80 || !["roster", "bob"].includes(mode) || typeof change.pictureLoginEnabled !== "boolean") {
          throw rosterError("invalid-classroom-settings");
        }
        const names = active.map((item) => normalizedRosterName(mode === "bob" ? item.bobName || item.name : item.name));
        if (new Set(names).size !== names.length) throw rosterError("duplicate-roster-name", 409);
        await db.batch([
          db.prepare(`UPDATE platform_class_entry SET class_name = ?3, sign_in_name = ?4, updated_at = ?5, picture_required = ?6, switch_bob_enabled = ?7
            WHERE class_id = ?1 AND ${ownedClass}`).bind(classroom, owner, name, mode, nowMs, Number(change.pictureLoginEnabled && pictureRequired), Number(switchBobEnabled)),
          db.prepare(`INSERT INTO platform_class_picture_login (class_id, enabled)
            SELECT ?1, ?3 WHERE ${ownedClass} ON CONFLICT(class_id) DO UPDATE SET enabled = excluded.enabled`)
            .bind(classroom, owner, Number(change.pictureLoginEnabled)),
        ]);
      } else {
        const student = roster.students.find((item) => item.id === change?.studentId);
        const adding = operation === "add";
        if (!adding && !student) throw rosterError("roster-student-not-found", 404);
        const editing = operation === "edit";
        const restoring = operation === "restore";
        if ((adding || restoring) && active.length >= 40) throw rosterError("classroom-roster-full", 409);
        if (operation === "approve-bob-name" || operation === "decline-bob-name") {
          const requestId = student.bobNameRequest?.id;
          if (!student.active || !requestId || requestId !== change.requestId) throw rosterError("bob-name-request-changed", 409);
          const requestedName = student.bobNameRequest.bobName;
          const approve = operation === "approve-bob-name";
          if (approve && requestedName && active.some((item) => item.id !== student.id
            && [item.name, item.bobName].some((value) => normalizedRosterName(value) === normalizedRosterName(requestedName)))) {
            throw rosterError("duplicate-roster-name", 409);
          }
          const clear = db.prepare(`UPDATE platform_student_bob_name_requests SET request_id = NULL, requested_name = NULL, current_name = NULL
            WHERE student_id = ?3 AND request_id = ?4 AND ${ownedClass}
              AND EXISTS (SELECT 1 FROM platform_student_entries WHERE student_id = ?3 AND class_id = ?1)
              ${approve ? "AND changes() > 0" : ""}`).bind(classroom, owner, student.id, requestId);
          if (!approve) {
            if (!(await clear.run()).meta?.changes) throw rosterError("bob-name-request-changed", 409);
          } else {
            const save = db.prepare(`UPDATE platform_student_entries SET bob_name = ?5, updated_at = ?6
              WHERE class_id = ?1 AND student_id = ?3 AND status = 'active' AND ${ownedClass}
                AND EXISTS (SELECT 1 FROM platform_student_bob_name_requests r WHERE r.student_id = ?3
                    AND r.request_id = ?4 AND COALESCE(r.current_name, '') = COALESCE(platform_student_entries.bob_name, ''))
                AND (?5 IS NULL OR NOT EXISTS (SELECT 1 FROM platform_student_entries other
                  WHERE other.class_id = ?1 AND other.status = 'active' AND other.student_id <> ?3
                    AND (LOWER(other.display_label) = LOWER(?5) OR LOWER(other.bob_name) = LOWER(?5))))`)
              .bind(classroom, owner, student.id, requestId, requestedName || null, nowMs);
            const result = await db.batch([save, clear]);
            if (!result[0]?.meta?.changes) throw rosterError("bob-name-request-changed", 409);
          }
        } else if (adding || editing || restoring) {
          let name, bobName;
          try {
            name = restoring ? student.name : displayLabel(change.name);
            bobName = restoring ? student.bobName : String(change.bobName || "").trim() ? displayLabel(change.bobName) : "";
          } catch {
            throw rosterError("invalid-roster-name");
          }
          const allNames = new Set([name, bobName].filter(Boolean).map(normalizedRosterName));
          if ((adding || restoring || student.active) && active.some((item) => item.id !== student?.id
            && [item.name, item.bobName].filter(Boolean).some((value) => allNames.has(normalizedRosterName(value))))) {
            throw rosterError("duplicate-roster-name", 409);
          }
          const unique = `NOT EXISTS (SELECT 1 FROM platform_student_entries other
            WHERE other.class_id = ?1 AND other.status = 'active' AND other.student_id <> ?3
              AND (LOWER(other.display_label) IN (LOWER(?4), LOWER(?5))
                OR LOWER(other.bob_name) IN (LOWER(?4), LOWER(?5))))`;
          const room = `(SELECT COUNT(*) FROM platform_student_entries WHERE class_id = ?1 AND status = 'active') < 40`;
          let result;
          if (adding) {
            const studentId = `student-${random(18).toString("base64url")}`;
            if (roster.schoolAccount) {
              const schoolId = await verifiedSchool(owner);
              if (!schoolId) throw rosterError("verified-school-membership-required", 403);
              const account = schoolAccountRecord(schoolId, name, await schoolCodePool(schoolId));
              const create = db.prepare(`INSERT INTO platform_student_entries
                (student_id, class_id, display_label, bob_name, student_code_hash, status, created_at, updated_at, school_student_id)
                SELECT ?3, ?1, ?4, ?5, ?6, 'active', ?7, ?7, ?8
                WHERE ${ownedClass} AND ${unique} AND ${room}`)
                .bind(classroom, owner, studentId, name, bobName || null, `school:${account.id}`, nowMs, account.id);
              // An assertion aborts the whole batch if the conditional roster insertion lost a race.
              const guard = db.prepare(`UPDATE platform_school_students SET display_label=CASE WHEN EXISTS
                (SELECT 1 FROM platform_student_entries WHERE student_id=?2 AND school_student_id=?1) THEN display_label ELSE NULL END WHERE school_student_id=?1`).bind(account.id, studentId);
              try { await db.batch([insertSchoolAccount(account, nowMs), create, guard]); } catch (error) {
                if (/NOT NULL constraint failed: platform_school_students.display_label/.test(String(error?.message))) throw rosterError("roster-change-conflict", 409);
                schoolAccountConflict(error);
              }
              issued = { studentId, studentName: name, code: account.code };
              return { roster: await this.readClassRoster({ teacherId: owner, classId: classroom }), issued };
            }
            const { code, hash, wordHash } = await nextClassStudentCode(classroom);
            result = await db.prepare(`INSERT INTO platform_student_entries
              (student_id, class_id, display_label, bob_name, student_code_hash, status, created_at, updated_at, code_word_hash, teacher_code_encrypted)
              SELECT ?3, ?1, ?4, ?5, ?6, 'active', ?7, ?7, ?8, ?9
              WHERE ${ownedClass} AND ${unique} AND ${room}`)
              .bind(classroom, owner, studentId, name, bobName || null, hash, nowMs, wordHash, sealCredential("student-code", studentId, code)).run();
            issued = { studentId, studentName: name, code };
          } else {
            result = await db.prepare(`UPDATE platform_student_entries SET display_label = ?4, bob_name = ?5, updated_at = ?6
              ${restoring ? ", status = 'active'" : ""}
              WHERE class_id = ?1 AND student_id = ?3 AND ${ownedClass}
              AND (status <> 'active' OR ${unique})
              ${restoring ? "AND status = 'inactive' AND " + unique + " AND " + room : ""}`)
              .bind(classroom, owner, student.id, name, bobName || null, nowMs).run();
          }
          if (!result.meta?.changes) throw rosterError("roster-change-conflict", 409);
        } else if (operation === "set-picture") {
          if (!student.active) throw rosterError("roster-student-not-active", 409);
          if (!await this.setStudentPicture({ studentId: student.id, classId: classroom, picture: change.picture, teacherId: owner })) {
            throw rosterError("picture-settings-invalid", 409);
          }
        } else if (operation === "remove" || operation === "reset-code" || operation === "set-code") {
          if (!student.active) throw rosterError("roster-student-not-active", 409);
          if (student.schoolAccount && operation !== "remove") {
            const member = await primary(db).prepare(`SELECT a.school_student_id,a.school_id FROM platform_student_entries s JOIN platform_class_entry c ON c.class_id=s.class_id
              ${schoolAccountJoin} WHERE s.student_id=?3 AND s.class_id=?1 AND s.status='active' AND ${ownedClass}`).bind(classroom,owner,student.id).first();
            if (!member) throw rosterError("school-student-link-unavailable", 409);
            let next;
            if (operation === "set-code") {
              const code = String(change.studentCode || "").trim();
              if (!/^\d{3,4}$/.test(code)) throw rosterError("invalid-private-code");
              next = { code, hash: schoolCodeHash(member.school_id, code) };
            } else next = nextSchoolCode(member.school_id, await schoolCodePool(member.school_id));
            const updates = [
              db.prepare(`UPDATE platform_school_students SET code_hash=?4,code_encrypted=?5,code_failed_attempts=0
                WHERE school_student_id=?6 AND EXISTS (SELECT 1 FROM platform_student_entries WHERE class_id=?1 AND student_id=?3 AND school_student_id=?6 AND status='active') AND ${ownedClass}`)
                .bind(classroom, owner, student.id, next.hash, sealCredential("school-code", member.school_student_id, next.code), member.school_student_id),
              db.prepare(`UPDATE platform_sessions SET revoked_at=?2 WHERE role='student' AND revoked_at IS NULL AND changes()>0
                AND user_id IN (SELECT student_id FROM platform_student_entries WHERE school_student_id=?1)`).bind(member.school_student_id,nowMs),
              db.prepare(`UPDATE platform_student_recovery SET failed_attempts=0,requested_at=NULL WHERE student_id IN
                (SELECT student_id FROM platform_student_entries WHERE school_student_id=?1)`).bind(member.school_student_id),
            ];
            let results;
            try { results=await db.batch(updates); } catch (error) { schoolAccountConflict(error); }
            if (!results[0]?.meta?.changes) throw rosterError("roster-change-conflict",409);
            // Resetting the number does not erase a student's independently usable Secret Pictures.
            issued={studentId:student.id,studentName:student.name,code:next.code};
            return { roster: await this.readClassRoster({teacherId:owner,classId:classroom}), issued };
          }
          let next = operation === "reset-code" ? await nextClassStudentCode(classroom) : null;
          if (operation === "set-code") {
            const code = typeof change.studentCode === "string" ? change.studentCode.trim() : "";
            if (!/^\d{3}$/.test(code)) throw rosterError("invalid-private-code");
            next = { code, hash: wordCodeHash(code), wordHash: studentCodeFingerprint(code) };
            const duplicate = await primary(db).prepare(`SELECT 1 FROM platform_student_entries
              WHERE class_id = ?1 AND code_word_hash = ?2 AND student_id <> ?3`).bind(classroom, next.wordHash, student.id).first();
            if (duplicate) throw rosterError("duplicate-private-code", 409);
          }
          const code = next?.code;
          const changeStudent = code
            ? db.prepare(`UPDATE platform_student_entries SET updated_at = ?4, student_code_hash = ?5, code_word_hash = ?6, teacher_code_encrypted = ?7
                WHERE class_id = ?1 AND student_id = ?3 AND status = 'active' AND ${ownedClass}`)
                .bind(classroom, owner, student.id, nowMs, next.hash, next.wordHash, sealCredential("student-code", student.id, code))
            : db.prepare(`UPDATE platform_student_entries SET updated_at = ?4, status = 'inactive'
                WHERE class_id = ?1 AND student_id = ?3 AND status = 'active' AND ${ownedClass}`)
                .bind(classroom, owner, student.id, nowMs);
          const revoke = db.prepare(`UPDATE platform_sessions SET revoked_at = ?4
            WHERE role = 'student' AND class_id = ?1 AND user_id = ?3 AND revoked_at IS NULL AND ${ownedClass}`)
            .bind(classroom, owner, student.id, nowMs);
          const updates = [changeStudent, revoke];
          if (operation === "reset-code") updates.push(db.prepare(`DELETE FROM platform_student_picture_credentials WHERE student_id = ?3
            AND EXISTS (SELECT 1 FROM platform_student_entries s WHERE s.student_id = ?3 AND s.class_id = ?1 AND s.status = 'active')
            AND ${ownedClass}`).bind(classroom, owner, student.id));
          if (code) updates.push(db.prepare(`DELETE FROM platform_student_word_code_attempts WHERE student_id = ?3
            AND EXISTS (SELECT 1 FROM platform_student_entries s WHERE s.student_id = ?3 AND s.class_id = ?1 AND s.status = 'active')
            AND ${ownedClass}`).bind(classroom, owner, student.id));
          if (code) updates.push(db.prepare(`UPDATE platform_student_recovery SET requested_at = NULL, failed_attempts = 0
            WHERE student_id = ?3 AND EXISTS (SELECT 1 FROM platform_student_entries WHERE student_id = ?3 AND class_id = ?1)
              AND ${ownedClass}`).bind(classroom, owner, student.id));
          const result = await db.batch(updates);
          if (!result[0]?.meta?.changes) throw rosterError("roster-change-conflict", 409);
          if (code) issued = { studentId: student.id, studentName: student.name, code };
        } else {
          throw rosterError("invalid-roster-operation");
        }
      }
      return { roster: await this.readClassRoster({ teacherId: owner, classId: classroom }), issued };
    },

    async setClassPictureLogin({ teacherId, classId, enabled }) {
      if (typeof enabled !== "boolean") throw Object.assign(new Error("picture-setting-required"), { status: 400 });
      const owner = clean(teacherId, "teacher-id");
      const classroom = clean(classId, "class-id");
      const result = await db.prepare(`INSERT INTO platform_class_picture_login (class_id, enabled)
        SELECT c.class_id, CASE WHEN c.school_id IS NOT NULL THEN 1 ELSE ?3 END FROM platform_class_entry c
        JOIN platform_class_teachers t ON t.class_id = c.class_id
        WHERE c.class_id = ?1 AND c.status = 'active' AND t.teacher_id = ?2 AND t.status = 'active'
        ON CONFLICT(class_id) DO UPDATE SET enabled = excluded.enabled`)
        .bind(classroom, owner, Number(enabled)).run();
      if (!result.meta?.changes) throw Object.assign(new Error("teacher-class-authorization-required"), { status: 403 });
      return enabled;
    },

    async studentPictureStatus({ studentId, classId }) {
      const row = await primary(db).prepare(`SELECT c.school_id, COALESCE(p.enabled,0) AS enabled,
        CASE WHEN s.school_student_id IS NOT NULL THEN a.picture_hash IS NOT NULL ELSE pc.student_id IS NOT NULL END AS configured
        FROM platform_student_entries s JOIN platform_class_entry c ON c.class_id=s.class_id
        LEFT JOIN platform_class_picture_login p ON p.class_id=c.class_id
        LEFT JOIN platform_student_picture_credentials pc ON pc.student_id=s.student_id
        LEFT JOIN platform_school_students a ON a.school_student_id=s.school_student_id AND a.school_id=c.school_id
        WHERE s.student_id=?1 AND s.class_id=?2 AND s.status='active' AND c.status='active'`).bind(studentId,classId).first();
      if (!row) throw rosterError("active-student-required",403);
      return { enabled: Boolean(row.school_id || row.enabled), configured: Boolean(row.configured) };
    },

    async setStudentPicture({ studentId, classId, picture, teacherId = null, initialOnly = false }) {
      const member = await primary(db).prepare(`SELECT a.school_student_id FROM platform_student_entries s JOIN platform_class_entry c ON c.class_id = s.class_id
        ${schoolAccountJoin} WHERE s.student_id = ?1 AND s.class_id = ?2 AND s.status = 'active' AND c.status = 'active'`).bind(studentId, classId).first();
      if (member) {
        const hash = pictureDigest(member.school_student_id, picture);
        if (!hash) return false;
        const result = await db.prepare(`UPDATE platform_school_students SET picture_hash = ?4, picture_encrypted = ?5, picture_failed_attempts = 0
          WHERE school_student_id = ?3 ${teacherId ? "" : "AND picture_hash IS NULL"}
            AND EXISTS (SELECT 1 FROM platform_student_entries s JOIN platform_class_entry c ON c.class_id=s.class_id
              WHERE s.student_id=?1 AND s.class_id=?2 AND s.school_student_id=?3 AND s.status='active' AND c.status='active'
              ${teacherId ? "AND EXISTS (SELECT 1 FROM platform_class_teachers WHERE class_id=?2 AND teacher_id=?6 AND status='active')" : ""})`)
          .bind(studentId, classId, member.school_student_id, hash, sealCredential("school-picture", member.school_student_id, picture), ...(teacherId ? [teacherId] : [])).run();
        return Boolean(result.meta?.changes);
      }
      const hash = pictureDigest(studentId, picture);
      if (!hash) return false;
      const statement = db.prepare(`INSERT INTO platform_student_picture_credentials (student_id, picture_hash, failed_attempts, teacher_picture_encrypted)
        SELECT s.student_id, ?3, 0, ?4 FROM platform_student_entries s
        JOIN platform_class_entry c ON c.class_id = s.class_id
        JOIN platform_class_picture_login p ON p.class_id = c.class_id
        WHERE s.student_id = ?1 AND s.class_id = ?2 AND s.status = 'active' AND c.status = 'active' AND p.enabled = 1 AND s.school_student_id IS NULL
        ${teacherId ? "AND EXISTS (SELECT 1 FROM platform_class_teachers WHERE class_id = ?2 AND teacher_id = ?5 AND status = 'active')" : ""}
        ON CONFLICT(student_id) DO UPDATE SET picture_hash = excluded.picture_hash, failed_attempts = 0,
          teacher_picture_encrypted = excluded.teacher_picture_encrypted
          ${initialOnly ? "WHERE 0" : teacherId ? "" : "WHERE NOT EXISTS (SELECT 1 FROM platform_class_entry WHERE class_id = ?2 AND picture_required = 1)"}`)
        .bind(studentId, classId, hash, sealCredential("picture", studentId, picture), ...(teacherId ? [teacherId] : []));
      const result = await statement.run();
      return Boolean(result.meta?.changes);
    },

    async findStudentPictureEntry({ classCode, studentLabel, studentId = null, picture }) {
      const code = normalizeClassroomCode(classCode);
      const name = normalizedRosterName(studentLabel);
      if (!/^[A-Z0-9-]{4,32}$/.test(code) || (!studentId && (!name || name.length > 80))) return null;
      const classroomHash = createHmac("sha256", lookupKey).update(`class-code:${code}`).digest("base64url");
      if (studentId) {
        const member = await schoolStudentMember(classroomHash, studentId);
        if (member) {
          const hash = pictureDigest(member.school_student_id, picture);
          return hash ? checkSchoolCredential(member, "picture", hash) : null;
        }
      }
      const result = await primary(db).prepare(`SELECT s.student_id, s.class_id, ${signInLabelSql} AS display_label
        FROM platform_class_entry c JOIN platform_class_picture_login p ON p.class_id = c.class_id
        JOIN platform_student_entries s ON s.class_id = c.class_id
        WHERE c.class_code_hash = ?1 AND c.status = 'active' AND p.enabled = 1 AND s.status = 'active' AND s.school_student_id IS NULL
        LIMIT 40`).bind(classroomHash).all();
      const matches = (result.results || []).filter((row) => studentId ? row.student_id === studentId : normalizedRosterName(row.display_label) === name);
      if (matches.length !== 1) return null;
      const student = matches[0];
      const hash = pictureDigest(student.student_id, picture);
      if (!hash) return null;
      const check = await db.prepare(`UPDATE platform_student_picture_credentials
        SET failed_attempts = CASE WHEN picture_hash = ?3 THEN 0 ELSE failed_attempts + 1 END
        WHERE student_id = ?1 AND failed_attempts < 5
          AND EXISTS (SELECT 1 FROM platform_student_entries s
            JOIN platform_class_entry c ON c.class_id = s.class_id
            JOIN platform_class_picture_login p ON p.class_id = c.class_id
            WHERE s.student_id = ?1 AND s.class_id = ?2 AND s.status = 'active' AND c.status = 'active' AND p.enabled = 1)
        RETURNING failed_attempts`).bind(student.student_id, student.class_id, hash).first();
      return check?.failed_attempts === 0 ? { studentId: student.student_id, classId: student.class_id } : null;
    },

    async createSession({ role, userId, classId = null, ttlMs = DEFAULT_SESSION_TTL_MS }) {
      const safeRole = String(role || "");
      if (!['teacher', 'student'].includes(safeRole)) throw new Error("valid-session-role-required");
      const owner = clean(userId, "user-id");
      const classroom = safeRole === "student" ? clean(classId, "class-id") : null;
      if (!Number.isSafeInteger(ttlMs) || ttlMs < MIN_SESSION_TTL_MS || ttlMs > MAX_SESSION_TTL_MS) throw new Error("valid-session-duration-required");
      const token = random(32).toString("base64url");
      const createdAt = now();
      const expiresAt = createdAt + ttlMs;
      if (typeof db.batch !== "function") throw new Error("d1-batch-required");
      const sessionStatement = db.prepare(`INSERT INTO platform_sessions (session_hash, role, user_id, class_id, created_at, expires_at, revoked_at)
        VALUES (?1, ?2, ?3, ?4, ?5, ?6, NULL)`)
        .bind(sessionHash(token), safeRole, owner, classroom, createdAt, expiresAt);
      await db.batch([sessionStatement, auditStatement({ eventType: safeRole === "teacher" ? "TEACHER_SESSION_ISSUED" : "STUDENT_SESSION_ISSUED", actorRole: safeRole, actorId: owner, classId: classroom, occurredAt: createdAt })]);
      return Object.freeze({ token, role: safeRole, expiresAt });
    },

    async findSession(token) {
      return findSessionRecord(token);
    },

    async revokeSession(token) {
      const value = String(token || "");
      if (value.length < 32 || value.length > 200) return false;
      const existing = await findSessionRecord(value);
      if (!existing || typeof db.batch !== "function") return false;
      const revokedAt = now();
      const update = db.prepare(`UPDATE platform_sessions SET revoked_at = ?1
        WHERE session_hash = ?2 AND revoked_at IS NULL`).bind(revokedAt, sessionHash(value));
      const results = await db.batch([update, auditStatement({ eventType: "SESSION_REVOKED", actorRole: existing.role, actorId: existing.id, classId: existing.classId || null, occurredAt: revokedAt })]);
      return Number(results?.[0]?.meta?.changes || 0) > 0;
    },

    async deleteExpiredAuditEvents({ retentionDays, limit = 500 }) {
      if (!Number.isSafeInteger(retentionDays) || retentionDays < 1 || retentionDays > 365) throw new Error("valid-audit-retention-required");
      if (!Number.isSafeInteger(limit) || limit < 1 || limit > 1000) throw new Error("valid-audit-deletion-limit-required");
      const completedAt = now();
      const cutoff = completedAt - (retentionDays * 24 * 60 * 60 * 1000);
      const result = await db.prepare(`DELETE FROM platform_audit_events
        WHERE event_id IN (
          SELECT event_id FROM platform_audit_events
          WHERE occurred_at < ?1
          ORDER BY occurred_at ASC
          LIMIT ?2
        )`).bind(cutoff, limit).run();
      return Object.freeze({ deleted: Number(result?.meta?.changes || 0), cutoff, completedAt });
    },

    async recordAuditRetentionSuccess({ completedAt, deleted, cutoff }) {
      if (!Number.isSafeInteger(completedAt) || completedAt < 0 || !Number.isSafeInteger(cutoff) || cutoff < 0 || cutoff > completedAt) throw new Error("valid-audit-maintenance-time-required");
      if (!Number.isSafeInteger(deleted) || deleted < 0 || deleted > 1000) throw new Error("valid-audit-deletion-count-required");
      await db.prepare(`INSERT INTO platform_maintenance_status (task_key, last_success_at, last_deleted_count, last_cutoff, updated_at)
        VALUES ('audit-retention', ?1, ?2, ?3, ?1)
        ON CONFLICT(task_key) DO UPDATE SET last_success_at = excluded.last_success_at,
          last_deleted_count = excluded.last_deleted_count, last_cutoff = excluded.last_cutoff, updated_at = excluded.updated_at`)
        .bind(completedAt, deleted, cutoff).run();
      return true;
    },

    async readAuditRetentionStatus() {
      const row = await primary(db).prepare(`SELECT last_success_at, last_deleted_count, last_cutoff
        FROM platform_maintenance_status WHERE task_key = 'audit-retention' LIMIT 1`).first();
      if (!row) return null;
      const status = { lastSuccessAt: Number(row.last_success_at), lastDeletedCount: Number(row.last_deleted_count), lastCutoff: Number(row.last_cutoff) };
      if (!Number.isSafeInteger(status.lastSuccessAt) || !Number.isSafeInteger(status.lastDeletedCount) || !Number.isSafeInteger(status.lastCutoff)) return null;
      return Object.freeze(status);
    },

    async teacherOwnsClass({ teacherId, classId }) {
      const row = await primary(db).prepare(`SELECT 1 AS authorized
        FROM platform_class_teachers
        WHERE teacher_id = ?1 AND class_id = ?2 AND status = 'active'
        LIMIT 1`).bind(clean(teacherId, "teacher-id"), clean(classId, "class-id")).first();
      return row?.authorized === 1;
    },
  });
}

export function platformSessionCookie(token, { maxAgeSeconds = DEFAULT_SESSION_TTL_MS / 1000 } = {}) {
  const value = String(token || "");
  if (value.length < 32 || value.length > 200) throw new Error("valid-session-token-required");
  if (!Number.isSafeInteger(maxAgeSeconds) || maxAgeSeconds < 1 || maxAgeSeconds > MAX_SESSION_TTL_MS / 1000) throw new Error("valid-cookie-duration-required");
  return `${PLATFORM_SESSION_COOKIE}=${value}; Path=/; Max-Age=${maxAgeSeconds}; HttpOnly; Secure; SameSite=Lax`;
}
