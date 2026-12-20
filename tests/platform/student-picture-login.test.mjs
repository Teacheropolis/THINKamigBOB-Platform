import { createHmac } from "node:crypto";
import { makeStudentCode } from "../../platform/integrations/cloudflare/classroom-code-words.mjs";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
import test from "node:test";
import { createPlatformAuthWorker } from "../../platform/integrations/cloudflare/platform-auth-worker.mjs";
import { createPlatformAuthD1Repository } from "../../platform/integrations/cloudflare/platform-auth-d1-repository.mjs";
import { createPlatformIdentityWorker } from "../../platform/integrations/cloudflare/platform-identity-worker.mjs";

const origin = "https://classroom.example.org";

function setup() {
  const sql = new DatabaseSync(":memory:");
  const migrations = new URL("../../platform/integrations/cloudflare/auth-migrations/", import.meta.url);
  for (const name of readdirSync(migrations).sort()) sql.exec(readFileSync(new URL(name, migrations), "utf8"));
  const db = {
    prepare(statement) {
      return {
        bind(...values) {
          const bindings = Object.fromEntries(values.map((value, index) => [String(index + 1), value]));
          const query = sql.prepare(statement);
          return {
            first: () => query.get(bindings),
            all: () => ({ results: query.all(bindings) }),
            run: () => ({ meta: { changes: Number(query.run(bindings).changes) } }),
          };
        },
      };
    },
    async batch(statements) {
      sql.exec("BEGIN");
      try {
        const result = statements.map((statement) => statement.run());
        sql.exec("COMMIT");
        return result;
      } catch (error) {
        sql.exec("ROLLBACK");
        throw error;
      }
    },
  };
  const key = Buffer.alloc(32, 4).toString("base64");
  const auth = createPlatformAuthWorker();
  const authEnv = {
    PRODUCTION_ENABLED: "true",
    AUTH_DB: db,
    CLASSROOM_CODE_HASH_KEY: key,
    AUDIT_POLICY_APPROVED: "true",
    AUDIT_PURPOSE: "authentication-and-classroom-security",
    AUDIT_AUTHORIZED_VIEWERS: "authorized-platform-security-operators",
    AUDIT_RETENTION_DAYS: "30",
    AUDIT_DELETION_ENFORCEMENT: "required",
  };
  const identity = createPlatformIdentityWorker();
  const identityEnv = {
    PRODUCTION_ENABLED: "true",
    STUDENT_ACCESS_ENABLED: "true",
    PLATFORM_ORIGIN: origin,
    GOOGLE_SIGNIN_CLIENT_ID: "example-client",
    ALLOWED_TEACHER_EMAILS: "teacher@example.org",
    STUDENT_ENTRY_RATE_LIMIT: { async limit() { return { success: true }; } },
    PLATFORM_AUTH: { fetch: (request) => auth.fetch(request, authEnv) },
  };
  function request(path, { method = "POST", body, cookie, requestOrigin = origin } = {}) {
    const headers = new Headers({ origin: requestOrigin, "content-type": "application/json" });
    if (cookie) headers.set("cookie", cookie);
    return identity.fetch(new Request(origin + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), identityEnv);
  }
  return { sql, request, repository: createPlatformAuthD1Repository({ database: db, classroomCodeKey: key }) };
}

test("picture login works across sessions with class opt-in, ownership, and a bounded retry count", async () => {
  const { sql, request, repository } = setup();
  try {
    const classroom = await repository.createClassroom({ teacherId: "teacher-one", name: "STEM", studentLabels: ["Avery Bob"] });
    const other = await repository.createSession({ role: "teacher", userId: "teacher-two" });
    const owner = await repository.createSession({ role: "teacher", userId: "teacher-one" });
    const cookie = (session) => `__Host-thinkamigbob_session=${session.token}`;
    const student = classroom.students[0];
    const classCode = classroom.classCode;
    const picture = [0, 2, 3];
    const setting = (session, enabled) => request("/api/classrooms/v1", { method: "PATCH", cookie: cookie(session), body: { classId: classroom.classId, enabled } });
    const enter = (body, requestOrigin) => request("/api/auth/v1/student-picture", { body: { classCode, studentId: student.studentId, ...body }, requestOrigin });
    const enroll = { mode: "setup", studentCode: student.studentCode, picture };
    const signin = { mode: "sign-in", studentLabel: "avery bob", picture };

    assert.equal((await enter(enroll)).status, 401);
    assert.equal((await setting(other, true)).status, 403);
    assert.deepEqual(await (await setting(owner, true)).json(), { pictureLoginEnabled: true });
    assert.equal((await enter(enroll, "https://other.example")).status, 403);
    assert.equal((await enter({ ...enroll, studentCode: "WRONG1" })).status, 401);
    assert.equal((await enter({ ...enroll, picture: [6, 2, 3] })).status, 401);
    assert.equal((await enter(enroll)).status, 201);
    const row = sql.prepare("SELECT picture_hash FROM platform_student_picture_credentials").get();
    assert.match(row.picture_hash, /^[A-Za-z0-9_-]{43}$/);

    const signedIn = await enter(signin);
    assert.equal(signedIn.status, 201);
    const studentCookie = signedIn.headers.get("set-cookie").split(";")[0];
    const session = await request("/api/auth/v1/session", { method: "GET", cookie: studentCookie });
    assert.deepEqual((await session.json()).student, { id: student.studentId, classId: classroom.classId });

    for (let attempt = 0; attempt < 5; attempt++) assert.equal((await enter({ ...signin, picture: [1, 2, 3] })).status, 401);
    assert.equal((await enter(signin)).status, 401);
    assert.equal((await request("/api/auth/v1/student", { body: { classCode, studentId: student.studentId, studentCode: student.studentCode } })).status, 201);
    assert.equal((await enter(enroll)).status, 201);
    assert.equal((await enter(signin)).status, 201);
    assert.equal((await setting(owner, false)).status, 200);
    assert.equal((await enter(signin)).status, 401);
  } finally {
    sql.close();
  }
});

test("teacher manages names, sign-in options, codes, and recoverable roster removal", async () => {
  const { sql, request, repository } = setup();
  try {
    const classroom = await repository.createClassroom({ teacherId: "owner", name: "STEM", studentLabels: ["Original Student"] });
    const owner = await repository.createSession({ role: "teacher", userId: "owner" });
    const other = await repository.createSession({ role: "teacher", userId: "other" });
    const cookie = (session) => `__Host-thinkamigbob_session=${session.token}`;
    const path = "/api/classrooms/v1/roster";
    const read = () => request(`${path}?classId=${classroom.classId}`, { method: "GET", cookie: cookie(owner) });
    const change = (change, by = owner) => request(path, { method: "PATCH", cookie: cookie(by), body: { classId: classroom.classId, change } });
    const initial = await (await read()).json();
    assert.equal(initial.roster.students[0].name, "Original Student");
    assert.equal(initial.roster.signInName, "roster");
    assert.equal(initial.roster.classCode, classroom.classCode);
    assert.equal(initial.roster.students[0].studentCode, classroom.students[0].studentCode);
    assert.equal((await change({ operation: "add", name: "Avery" }, other)).status, 403);
    assert.equal((await change({ operation: "add", name: "Original Student" })).status, 409);

    const created = await (await change({ operation: "add", name: "Avery", bobName: "Avery Bobcat" })).json();
    const { studentId, code } = created.issued;
    assert.equal(created.roster.students.find((student) => student.id === studentId).bobName, "Avery Bobcat");
    const settings = { operation: "settings", name: "STEM 2", signInName: "bob", pictureLoginEnabled: true };
    assert.equal((await change(settings)).status, 200);
    assert.equal(await repository.findStudentDisplayLabel({ studentId, classId: classroom.classId }), "Avery Bobcat");

    const enter = (body, endpoint = "student-picture") => request(`/api/auth/v1/${endpoint}`, { body: { classCode: classroom.classCode, studentId, ...body } });
    const picture = [0, 2, 3];
    assert.equal((await enter({ mode: "setup", studentCode: code, picture })).status, 201);
    assert.equal((await enter({ mode: "sign-in", studentLabel: "Avery", studentId: undefined, picture })).status, 401);
    const signedIn = await enter({ mode: "sign-in", studentLabel: "Avery Bobcat", picture });
    assert.equal(signedIn.status, 201);
    const studentCookie = signedIn.headers.get("set-cookie").split(";")[0];
    assert.equal((await request(`${path}?classId=${classroom.classId}`, { method: "GET", cookie: studentCookie })).status, 401);

    const edited = await change({ operation: "edit", studentId, name: "Avery R", bobName: "Avery Bobaroo" });
    assert.equal(edited.status, 200);
    assert.equal(await repository.findStudentDisplayLabel({ studentId, classId: classroom.classId }), "Avery Bobaroo");
    const reset = await (await change({ operation: "reset-code", studentId })).json();
    const updatedCode = reset.issued.code;
    assert.notEqual(updatedCode, code);
    assert.equal(reset.roster.students.find((student) => student.id === studentId).pictureIsSet, false);
    assert.equal((await enter({ studentCode: code }, "student")).status, 401);
    assert.equal((await enter({ mode: "sign-in", studentLabel: "Avery Bobaroo", picture })).status, 401);
    const session = await request("/api/auth/v1/session", { method: "GET", cookie: studentCookie });
    assert.equal((await session.json()).student, null);
    assert.equal((await enter({ studentCode: updatedCode }, "student")).status, 201);

    assert.equal((await change({ operation: "remove", studentId })).status, 200);
    assert.equal((await enter({ studentCode: updatedCode }, "student")).status, 401);
    const removed = await (await read()).json();
    assert.equal(removed.roster.students.find((student) => student.id === studentId).active, false);
    assert.equal((await change({ operation: "restore", studentId })).status, 200);
    assert.equal((await enter({ studentCode: updatedCode }, "student")).status, 201);
  } finally {
    sql.close();
  }
});

test("students choose only their own generated Bob Names and can return to their roster names", async () => {
  const { sql, request, repository } = setup();
  try {
    const classroom = await repository.createClassroom({ teacherId: "owner", name: "STEM", studentLabels: ["Avery S", "Jordan T"] });
    const [avery, jordan] = classroom.students;
    const owner = await repository.createSession({ role: "teacher", userId: "owner" });
    const averySession = await repository.createSession({ role: "student", userId: avery.studentId, classId: classroom.classId });
    const jordanSession = await repository.createSession({ role: "student", userId: jordan.studentId, classId: classroom.classId });
    const cookie = (session) => `__Host-thinkamigbob_session=${session.token}`;
    const path = "/api/classrooms/v1/student-bob-name";
    const read = (session) => request(path, { method: "GET", cookie: cookie(session) });
    const choose = (session, choice, requestOrigin) => request(path, {
      method: "PATCH", body: { choice }, cookie: cookie(session), requestOrigin,
    });
    assert.equal((await read(owner)).status, 401);
    const { profile } = await (await read(averySession)).json();
    assert.equal(profile.bobName, "");
    assert.equal(new Set(profile.choices.map((choice) => choice.bobName)).size, 3);
    assert.ok(profile.choices.every((choice) => /^Avery /.test(choice.bobName)));
    const choice = profile.choices[0];
    assert.equal((await choose(jordanSession, choice)).status, 400);
    assert.equal((await choose(averySession, { ...choice, bobName: "Custom text" })).status, 400);
    assert.equal((await choose(averySession, choice, "https://other.example")).status, 403);
    const saved = await (await choose(averySession, choice)).json();
    assert.equal(saved.profile.bobName, choice.bobName);
    assert.equal(saved.profile.signInName, "Avery S");
    assert.equal(await repository.findStudentDisplayLabel({ studentId: avery.studentId, classId: classroom.classId }), choice.bobName);
    await repository.updateClassRoster({ teacherId: "owner", classId: classroom.classId,
      change: { operation: "settings", name: "STEM", signInName: "bob", pictureLoginEnabled: true } });
    const current = await (await read(averySession)).json();
    assert.equal(current.profile.signInName, choice.bobName);
    assert.ok(current.profile.choices.every((option) => option.bobName !== choice.bobName));
    const requested = await (await choose(averySession, null)).json();
    assert.equal(requested.profile.bobName, choice.bobName);
    assert.deepEqual(requested.profile.request, { bobName: "" });
    assert.equal((await choose(averySession, current.profile.choices[0])).status, 409);
    const roster = await repository.readClassRoster({ teacherId: "owner", classId: classroom.classId });
    const pending = roster.students.find((student) => student.id === avery.studentId).bobNameRequest;
    const approved = await repository.updateClassRoster({ teacherId: "owner", classId: classroom.classId,
      change: { operation: "approve-bob-name", studentId: avery.studentId, requestId: pending.id } });
    assert.equal(approved.roster.students.find((student) => student.id === avery.studentId).bobNameRequest, null);
    assert.equal(await repository.findStudentDisplayLabel({ studentId: avery.studentId, classId: classroom.classId }), "Avery S");
    const after = await (await read(averySession)).json();
    assert.equal(after.profile.changesNeedApproval, true);
    const next = await (await choose(averySession, after.profile.choices[0])).json();
    assert.equal(next.profile.bobName, "");
    assert.equal(next.profile.request.bobName, after.profile.choices[0].bobName);
  } finally {
    sql.close();
  }
});

test("class code opens only that roster and three-digit codes are unique, name-bound, and limited", async () => {
  const { sql, request, repository } = setup();
  try {
    const room = await repository.createClassroom({ teacherId: "owner", name: "Science Lab", studentLabels: ["Avery S", "Jordan P"] });
    const otherRoom = await repository.createClassroom({ teacherId: "owner", name: "Workshop", studentLabels: ["Drew T"] });
    const [avery, jordan] = room.students;
    await repository.updateClassRoster({ teacherId: "owner", classId: room.classId,
      change: { operation: "edit", studentId: avery.studentId, name: "Avery S", bobName: "Avery Bobcraft" } });
    assert.match(room.classCode, /^[a-z]+\d{2}$/);
    assert.match(avery.studentCode, /^\d{3}$/);
    assert.notEqual(avery.studentCode, jordan.studentCode);
    const code = room.classCode;
    const oldFormat = code.toUpperCase().replace(/(\d{2})$/, "-$1");
    const lookup = (classCode, requestOrigin = origin) => request("/api/auth/v1/student-roster", { body: { classCode }, requestOrigin });
    const found = await (await lookup(code)).json();
    assert.deepEqual(found.roster.students, [
      { id: avery.studentId, name: "Avery S", bobName: "Avery Bobcraft" },
      { id: jordan.studentId, name: "Jordan P", bobName: "" },
    ]);
    assert.deepEqual((await (await lookup(oldFormat)).json()).roster, found.roster);
    assert.ok(found.roster.students.every((student) => !Object.hasOwn(student, "studentCode")));
    assert.equal((await lookup("WRONG")).status, 401);
    assert.equal((await lookup(code, "https://outside.example")).status, 403);
    const enter = (classCode, studentCode, studentId) => request("/api/auth/v1/student", { body: { classCode, studentCode, studentId } });
    assert.equal((await enter(code, avery.studentCode)).status, 401);
    assert.equal((await enter(otherRoom.classCode, avery.studentCode, avery.studentId)).status, 401);
    assert.equal((await enter(code, avery.studentCode, jordan.studentId)).status, 401);
    assert.equal((await enter(code, avery.studentCode, avery.studentId)).status, 201);
    for (let i = 0; i < 5; i++) assert.equal((await enter(code, jordan.studentCode, avery.studentId)).status, 401);
    assert.equal((await enter(code, avery.studentCode, avery.studentId)).status, 401);
    const reset = await repository.updateClassRoster({ teacherId: "owner", classId: room.classId, change: { operation: "reset-code", studentId: avery.studentId } });
    assert.notEqual(reset.issued.code, jordan.studentCode);
    assert.equal((await enter(code, reset.issued.code, avery.studentId)).status, 201);
    const replacement = await repository.updateClassRoster({ teacherId: "owner", classId: room.classId, change: { operation: "replace-class-code" } });
    assert.match(replacement.issued.classCode, /^[a-z]+\d{2}$/);
    assert.equal((await lookup(code)).status, 401);
    assert.equal((await enter(replacement.issued.classCode, reset.issued.code, avery.studentId)).status, 201);
  } finally {
    sql.close();
  }
});

test("leading zeroes are preserved and existing word codes still sign in", async () => {
  assert.equal(makeStudentCode(() => Buffer.alloc(4)), "000");
  const { sql, repository } = setup();
  try {
    const room = await repository.createClassroom({ teacherId: "owner", name: "STEM Lab", studentLabels: ["Avery S"] });
    const key = Buffer.alloc(32, 4);
    const classHash = createHmac("sha256", key).update("class-code:APPLE-BIRD-CAT-DOG").digest("base64url");
    const codeHash = "word:" + createHmac("sha256", key).update("student-word-code:KITE-0042").digest("base64url");
    sql.prepare("UPDATE platform_class_entry SET class_code_hash=? WHERE class_id=?").run(classHash, room.classId);
    sql.prepare("UPDATE platform_student_entries SET student_code_hash=? WHERE student_id=?").run(codeHash, room.students[0].studentId);
    assert.equal((await repository.findStudentEntry({ classCode: "APPLE BIRD CAT DOG", studentCode: "kite-0042", studentId: room.students[0].studentId }))?.classId, room.classId);
  } finally { sql.close(); }
});

test("official roster labels may repeat in different classes", async () => {
  const { sql, repository } = setup();
  try {
    const first = await repository.createClassroom({ teacherId: "owner", name: "STEM 1", studentLabels: ["Ava M"] });
    const second = await repository.createClassroom({ teacherId: "owner", name: "STEM 2", studentLabels: ["Ava M"] });
    assert.notEqual(first.students[0].studentId, second.students[0].studentId);
    assert.deepEqual((await repository.studentSignInRoster({ classCode: second.classCode })).students.map(({ id }) => id), [second.students[0].studentId]);
    await assert.rejects(repository.createClassroom({ teacherId: "owner", name: "STEM 3", studentLabels: ["Ava M", "ava m"] }), /unique-student-labels-required/);
  } finally { sql.close(); }
});

test("teachers can reopen and edit classroom credentials while student roster data stays scoped", async () => {
  const { sql, repository } = setup();
  try {
    const room = await repository.createClassroom({ teacherId: "owner", name: "STEM", studentLabels: ["Ava M", "Liam C"] });
    const [ava, liam] = room.students;
    const read = () => repository.readClassRoster({ teacherId: "owner", classId: room.classId });
    const update = (change) => repository.updateClassRoster({ teacherId: "owner", classId: room.classId, change });
    assert.equal((await repository.listTeacherClassrooms({ teacherId: "owner" }))[0].classCode, room.classCode);
    assert.notEqual(sql.prepare("SELECT teacher_code_encrypted AS encrypted FROM platform_student_entries WHERE student_id=?").get(ava.studentId).encrypted, ava.studentCode);
    await assert.rejects(repository.readClassRoster({ teacherId: "other", classId: room.classId }), { status: 403 });
    sql.prepare("UPDATE platform_class_entry SET teacher_code_encrypted=NULL WHERE class_id=?").run(room.classId);
    assert.equal((await read()).classCode, null);
    await update({ operation: "save-existing-class-code", classCode: room.classCode });
    assert.equal((await read()).classCode, room.classCode);
    await update({ operation: "settings", name: "STEM", signInName: "roster", pictureLoginEnabled: true });
    await update({ operation: "set-picture", studentId: ava.studentId, picture: [0, 2, 3] });
    await assert.rejects(update({ operation: "set-code", studentId: ava.studentId, studentCode: liam.studentCode }), /duplicate-private-code/);
    const replacement = ["073", "074", "075"].find((code) => !room.students.some((student) => student.studentCode === code));
    await update({ operation: "set-code", studentId: ava.studentId, studentCode: replacement });
    const record = (await read()).students.find(({ id }) => id === ava.studentId);
    assert.equal(record.studentCode, replacement);
    assert.deepEqual(record.picture, [0, 2, 3]);
    assert.equal((await repository.findStudentEntry({ classCode: room.classCode, studentId: ava.studentId, studentCode: replacement }))?.studentId, ava.studentId);
    assert.equal((await repository.findStudentPictureEntry({ classCode: room.classCode, studentId: ava.studentId, picture: [0, 2, 3] }))?.studentId, ava.studentId);
    const roster = await repository.studentSignInRoster({ classCode: room.classCode });
    assert.deepEqual(Object.keys(roster.students[0]).sort(), ["bobName", "id", "name"]);
  } finally { sql.close(); }
});

test("bulk Bob Name assignment fills only unnamed students and can be repeated safely", async () => {
  const { sql, repository } = setup();
  try {
    const room = await repository.createClassroom({
      teacherId: "owner", name: "STEM Lab", studentLabels: ["Avery M", "Avery L", "Avery T"],
    });
    const [avery] = room.students;
    const options = await repository.studentBobNameOptions({ studentId: avery.studentId, classId: room.classId });
    const choice = options.choices[0];
    await repository.setStudentBobName({ studentId: avery.studentId, classId: room.classId, choice });
    const change = { operation: "assign-class-bob-names" };
    const bulk = await repository.updateClassRoster({ teacherId: "owner", classId: room.classId, change });
    assert.equal(bulk.assignedBobNames, 2);
    assert.equal(bulk.roster.students.find((student) => student.id === avery.studentId).bobName, choice.bobName);
    const names = bulk.roster.students.map((student) => student.bobName);
    assert.ok(names.every(Boolean));
    assert.equal(new Set(names).size, 3);
    const retry = await repository.updateClassRoster({ teacherId: "owner", classId: room.classId, change });
    assert.equal(retry.assignedBobNames, 0);
    assert.deepEqual(retry.roster.students.map((student) => student.bobName), names);
    assert.deepEqual(
      (await repository.studentSignInRoster({ classCode: room.classCode })).students.map(({ name, bobName }) => [name, bobName]).sort(),
      bulk.roster.students.map(({ name, bobName }) => [name, bobName]).sort(),
    );
    await assert.rejects(repository.updateClassRoster({ teacherId: "another-teacher", classId: room.classId, change }), /teacher-class-authorization-required/);
  } finally {
    sql.close();
  }
});

test("class creation saves Bob Names separately and enforces the selected sign-in method", async () => {
  const { sql, request, repository } = setup();
  try {
    const owner = await repository.createSession({ role: "teacher", userId: "owner" });
    const cookie = `__Host-thinkamigbob_session=${owner.token}`;
    for (const signInMethod of ["code", "picture", "choice"]) {
      const created = await request("/api/classrooms/v1", {
        cookie, body: { name: "STEM Lab", studentLabels: ["Ava M"], bobNames: ["Ava Bobcraft"], signInMethod },
      });
      assert.equal(created.status, 201);
      const { classroom } = await created.json();
      const [student] = classroom.students;
      const credentials = { classCode: classroom.classCode, studentId: student.studentId, studentCode: student.studentCode };
      const { roster } = await (await request("/api/auth/v1/student-roster", { body: { classCode: classroom.classCode } })).json();
      assert.deepEqual(roster.students, [{ id: student.studentId, name: "Ava M", bobName: "Ava Bobcraft" }]);
      assert.equal(Boolean(roster.pictureRequired), signInMethod === "picture");
      assert.equal(roster.pictureLoginEnabled, signInMethod !== "code");
      assert.equal((await request("/api/auth/v1/student", { body: credentials })).status, signInMethod === "picture" ? 401 : 201);
      const enterPicture = (mode, picture) => request("/api/auth/v1/student-picture", { body: { ...credentials, mode, picture } });
      assert.equal((await enterPicture("setup", [0, 2, 3])).status, signInMethod === "code" ? 401 : 201);
      assert.equal((await enterPicture("sign-in", [0, 2, 3])).status, signInMethod === "code" ? 401 : 201);
      if (signInMethod === "picture") assert.equal((await enterPicture("setup", [1, 2, 3])).status, 401);
    }
  } finally {
    sql.close();
  }
});

test("moving a student carries current-year work, preserves older work, and revokes their old session", async () => {
  const { sql, repository } = setup();
  try {
    const owner = "owner";
    const source = await repository.createClassroom({ teacherId: owner, name: "Period 1", studentLabels: ["Ava M"], bobNames: ["Ava Bobcraft"], signInMethod: "choice" });
    const destination = await repository.createClassroom({ teacherId: owner, name: "Period 2", studentLabels: ["Liam C"], signInMethod: "choice" });
    const [{ studentId, studentCode }] = source.students;
    const oldSession = await repository.createSession({ role: "student", userId: studentId, classId: source.classId });
    assert.equal(await repository.setStudentPicture({ studentId, classId: source.classId, picture: [0, 2, 3] }), true);
    const now = new Date();
    const july = Date.UTC(now.getUTCFullYear() - (now.getUTCMonth() < 6 ? 1 : 0), 6, 1);
    const evidence = sql.prepare("INSERT INTO platform_mission_work VALUES (?, ?, ?, ?, ?, '{}')");
    evidence.run(source.classId, studentId, "old", "evidence", july - 1);
    evidence.run(source.classId, studentId, "photo", "evidence", july);
    evidence.run(source.classId, studentId, "log", "captains-log", july);
    const change = { operation: "move-student", studentId, destinationClassId: destination.classId, moveCurrentYearWork: true };
    await assert.rejects(repository.updateClassRoster({ teacherId: "other", classId: source.classId, change }), /teacher-class-authorization-required/);
    const moved = await repository.updateClassRoster({ teacherId: owner, classId: source.classId, change });
    assert.equal(moved.roster.students.length, 0);
    const target = await repository.readClassRoster({ teacherId: owner, classId: destination.classId });
    const record = target.students.find((student) => student.id === studentId);
    assert.equal(record.bobName, "Ava Bobcraft");
    assert.equal(record.studentCode, moved.issued?.code ?? studentCode);
    assert.deepEqual(record.picture, [0, 2, 3]);
    assert.equal(await repository.findSession(oldSession.token), null);
    const locations = Object.fromEntries(sql.prepare("SELECT entry_id, class_id FROM platform_mission_work").all().map((row) => [row.entry_id, row.class_id]));
    assert.deepEqual(locations, { old: source.classId, photo: destination.classId, log: destination.classId });
  } finally {
    sql.close();
  }
});

test("archiving blocks student sign-in and restoring preserves the same roster and code", async () => {
  const { sql, repository } = setup();
  try {
    const teacherId = "owner";
    const room = await repository.createClassroom({ teacherId, name: "STEM Lab", studentLabels: ["Ava M"] });
    const session = await repository.createSession({ role: "student", userId: room.students[0].studentId, classId: room.classId });
    const change = (operation) => ({ teacherId, classId: room.classId, change: { operation } });
    await assert.rejects(repository.updateClassRoster({ ...change("archive-class"), teacherId: "other" }), /roster-change-conflict/);
    const archived = await repository.updateClassRoster(change("archive-class"));
    assert.equal(archived.classrooms[0].status, "inactive");
    assert.equal(await repository.studentSignInRoster({ classCode: room.classCode }), null);
    assert.equal(await repository.findSession(session.token), null);
    const restored = await repository.updateClassRoster(change("restore-class"));
    assert.equal(restored.classrooms[0].status, "active");
    assert.equal((await repository.studentSignInRoster({ classCode: room.classCode })).students[0].name, "Ava M");
  } finally {
    sql.close();
  }
});

test("matching recovery answers only request a teacher reset and never issue a session", async () => {
  const { sql, request, repository } = setup();
  try {
    const teacherId = "owner";
    const classroom = await repository.createClassroom({ teacherId, name: "STEM Lab", studentLabels: ["Ava M"] });
    const [{ studentId }] = classroom.students;
    const session = await repository.createSession({ role: "student", userId: studentId, classId: classroom.classId });
    const answers = { color: "Blue", food: "Pizza", season: "Winter" };
    const recovery = "/api/classrooms/v1/student-recovery";
    const enroll = { method: "PATCH", body: { answers }, cookie: `__Host-thinkamigbob_session=${session.token}` };
    assert.equal((await request(recovery, { method: "PATCH", body: { answers } })).status, 401);
    assert.equal((await request(recovery, enroll)).status, 200);
    const body = { classCode: classroom.classCode, studentId, answers };
    const roster = () => repository.readClassRoster({ teacherId, classId: classroom.classId });
    const wrong = await request(recovery, { body: { ...body, answers: { ...answers, color: "Red" } } });
    assert.equal((await roster()).students[0].recoveryRequested, false);
    const correct = await request(recovery, { body });
    assert.deepEqual(await correct.json(), await wrong.json());
    assert.equal(correct.headers.get("set-cookie"), null);
    assert.equal((await roster()).students[0].recoveryRequested, true);
    await repository.updateClassRoster({ teacherId, classId: classroom.classId, change: { operation: "reset-code", studentId } });
    assert.equal((await roster()).students[0].recoveryRequested, false);
  } finally {
    sql.close();
  }
});

test("Switch Bob is opt-in, class-specific and controlled by the teacher", async () => {
  const { sql, repository, request } = setup();
  try {
    const room = await repository.createClassroom({ teacherId: "owner", name: "STEM", studentLabels: ["Ava M"], signInMethod: "choice" });
    const classId = room.classId;
    const session = await repository.createSession({ role: "student", userId: room.students[0].studentId, classId });
    const read = async () => (await (await request("/api/auth/v1/session", {
      method: "GET", cookie: `__Host-thinkamigbob_session=${session.token}`,
    })).json()).student;
    const set = (switchBobEnabled, teacherId = "owner") => repository.updateClassRoster({
      teacherId, classId, change: { operation: "settings", name: "STEM", signInName: "roster", pictureLoginEnabled: true, switchBobEnabled },
    });
    assert.equal((await repository.readClassRoster({ teacherId: "owner", classId })).switchBobEnabled, false);
    assert.equal((await read()).switchBobEnabled, undefined);
    await assert.rejects(set(true, "other"), { status: 403 });
    await assert.rejects(set("false"), /invalid-classroom-settings/);
    await set(true);
    assert.equal((await read()).switchBobEnabled, true);
    await set(false);
    assert.equal((await read()).switchBobEnabled, undefined);
  } finally { sql.close(); }
});

test("released lesson keeps an Activity Window preference in the authenticated repository", async () => {
  const { sql, repository } = setup();
  try {
    const room = await repository.createClassroom({teacherId:"owner",name:"STEM",studentLabels:["Ada"]});
    const step=await repository.saveLessonStep({teacherId:"owner",classId:room.classId,step:{title:"Website",directions:"Open the assigned activity.",status:"released",resources:[{type:"link",label:"Activity",url:"https://example.test/game",launchMode:"window"}]}});
    assert.equal(step.resources[0].launchMode,"window");
    const [released]=await repository.listReleasedLessonSteps({classId:room.classId});
    assert.equal(released.resources[0].launchMode,"window");
  } finally { sql.close(); }
});

test("only the owning teacher can delete the exact lesson step in the requested class", async () => {
  const { sql, request, repository } = setup();
  try {
    const room = await repository.createClassroom({ teacherId: "owner", name: "STEM", studentLabels: ["Ada"] });
    const second = await repository.createClassroom({ teacherId: "owner", name: "Math", studentLabels: ["Sam"] });
    const step = await repository.saveLessonStep({ teacherId: "owner", classId: room.classId,
      step: { title: "Build", directions: "Design a bridge", status: "released" } });
    const remove = async (userId, classId) => {
      const session = await repository.createSession({ role: "teacher", userId });
      return request("/api/classrooms/v1/lesson-steps", { cookie: `__Host-thinkamigbob_session=${session.token}`,
        body: { classId, step: { id: step.id, operation: "remove" } } });
    };
    assert.equal((await remove("other", room.classId)).status, 403);
    assert.equal((await (await remove("owner", second.classId)).json()).removed, false);
    assert.equal((await repository.listReleasedLessonSteps({ classId: room.classId })).length, 1);
    assert.equal((await (await remove("owner", room.classId)).json()).removed, true);
    assert.equal((await repository.listReleasedLessonSteps({ classId: room.classId })).length, 0);
  } finally { sql.close(); }
});
