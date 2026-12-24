import { CLASS_APPS, CONFIRMATION_DURATION, classroomDate, normalizeAppRules, studentAppDecisions, websiteAccessList, currentReleasedSteps } from "../../scripts/class-app-access.mjs";
import { normalizeThinkeryPriority } from "../../scripts/thinkery-priorities.mjs";
import { classroomWhiteboardAssignments } from "./classroom-whiteboard-assignments.mjs";
import { classroomToolsPatch } from "../../scripts/classroom-tools.mjs";
import { selectedSidePathActivities, sidePathActivityKey } from "../../scripts/side-path-catalog.mjs";
import {
  CAPTAINS_LOG_ASSIGNMENT_OPTIONS, CAPTAINS_LOG_WEEKDAYS, createWeeklyReflections,
} from "../../scripts/weekly-reflections.mjs";
import { EVIDENCE_TYPES, evidenceProjectUrl, googleAssignmentUrl } from "../../scripts/evidence-foundation.mjs";

const workshopTools = ["builder", "dance", "zap", "studio"];

function failure(message, status = 400) {
  throw Object.assign(new Error(message), { status });
}

function text(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function settingsPatch(input) {
  const patch = {};
  if (input?.appRules && typeof input.appRules === "object") {
    const rules=normalizeAppRules(input.appRules);
    if (Object.values(rules).some(r=>r.mode==="scheduled"&&(!(r.startsAt>0)||r.endsAt<=r.startsAt))) failure("invalid-app-schedule");
    patch.appRules=rules;
  }
  if (typeof input?.appAccessTimeZone==="string") {
    try { new Intl.DateTimeFormat("en",{timeZone:input.appAccessTimeZone}); patch.appAccessTimeZone=input.appAccessTimeZone; }
    catch { failure("invalid-class-time-zone"); }
  }
  if (input?.thinkeryPriority && typeof input.thinkeryPriority === "object") {
    const priority = normalizeThinkeryPriority(input.thinkeryPriority);
    if (priority.catchUpMode === "day" && !priority.catchUpDate) failure("catch-up-date-required");
    patch.thinkeryPriority = priority;
  }
  for (const key of ["lessonOrder", "starredLessonSteps"]) {
    if (Array.isArray(input?.[key])) {
      patch[key] = [...new Set(input[key].filter((id) => typeof id === "string" && /^[\w-]{1,100}$/.test(id)))].slice(0, 100);
    }
  }
  for (const key of ["machinesStart", "sidePathsStart"]) {
    if (["anytime", "after-starred", "after-thinkering", "after-evidence", "teacher-signal"].includes(input?.[key])) patch[key] = input[key];
  }
  const classroomTools = classroomToolsPatch(input?.classroomTools);
  if (Object.keys(classroomTools).length) patch.classroomTools = classroomTools;
  if (typeof input?.activity === "string") patch.activity = text(input.activity, 100);
  if (Array.isArray(input?.goals)) patch.goals = input.goals.slice(0, 6).map((goal) => text(goal, 90)).filter(Boolean);
  if (Array.isArray(input?.tools)) patch.tools = workshopTools.filter((tool) => input.tools.includes(tool));
  if (Array.isArray(input?.sidePaths)) patch.sidePaths = selectedSidePathActivities(input.sidePaths)
    .flatMap(({ id, activities }) => activities.map(([activityId]) => sidePathActivityKey(id, activityId)));
  if (input?.plan) {
    const days = Object.fromEntries(CAPTAINS_LOG_WEEKDAYS.map((day) => {
      const entry = input.plan.days?.[day];
      return [day, {
        enabled: entry?.enabled === true,
        promptId: text(entry?.promptId, 80),
        prompt: text(entry?.prompt, 240),
        assignment: CAPTAINS_LOG_ASSIGNMENT_OPTIONS.includes(entry?.assignment) ? entry.assignment : day,
      }];
    }));
    let storageValue;
    const reflections = createWeeklyReflections({ storage: { getItem: () => storageValue, setItem: (_, value) => { storageValue = value; } } });
    const result = reflections.saveCaptainLogWeekPlan("class", { week: input.plan.week, required: input.plan.required, days });
    if (!result.ok) failure("invalid-captains-log-plan");
    patch.plans = { [result.plan.week]: result.plan };
  }
  if (Number.isInteger(input?.activeWeek) && input.activeWeek >= 1 && input.activeWeek <= 7) patch.activeWeek = input.activeWeek;
  if (!Object.keys(patch).length) failure("invalid-mission-settings");
  return patch;
}

function workContent(input) {
  const activity = text(input.activity, 100);
  if (input.kind === "captains-log") {
    const response = input.response;
    const promptId = text(response?.promptId, 80);
    const explanation = text(response?.explanation, 1200);
    if (!promptId || explanation.length < 10) failure("invalid-captains-log");
    return {
      activity, promptId, explanation, prompt: text(input.prompt, 240),
      progress: text(response.progress, 80), improved: text(response.improved, 80),
      badge: text(response.badge, 120), help: text(response.help, 120),
      helpOther: text(response.helpOther, 240), rating: text(response.rating, 80),
      followUps: Array.isArray(response.followUps) ? response.followUps.slice(0, 4).map(({ dok, question, answer } = {}) => ({
        dok: Number(dok) || 0, question: text(question, 300), answer: text(answer, 300),
      })) : [],
    };
  }
  const type = input.type;
  const title = text(input.title, 150);
  if (input.kind !== "evidence" || !Object.values(EVIDENCE_TYPES).includes(type) || !title) failure("invalid-evidence");
  const detail = type === EVIDENCE_TYPES.REFLECTION ? text(input.detail, 600) : "";
  const thumbnail = typeof input.thumbnail === "string" && input.thumbnail.length <= 22000 &&
    /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(input.thumbnail) ? input.thumbnail : "";
  const isLinked = [EVIDENCE_TYPES.SLIDES, EVIDENCE_TYPES.LINK].includes(type);
  const projectUrl = isLinked ? evidenceProjectUrl(input.projectUrl || input.slidesUrl, type) : "";
  if (isLinked && !projectUrl) failure(type === EVIDENCE_TYPES.SLIDES ? "invalid-slides-link" : "invalid-project-link");
  return { title, activity, type, detail, thumbnail, ...(type === EVIDENCE_TYPES.MORE ? { fileName: text(input.fileName, 150) } : {}), ...(projectUrl ? { projectUrl } : {}) };
}

export async function requireStudentMembership(db, session) {
  if (session?.role !== "student" || !session.classId) failure("authenticated-student-required", 401);
  const member = await db.prepare(`SELECT 1 AS active FROM platform_student_entries s JOIN platform_class_entry c ON c.class_id = s.class_id
      WHERE s.student_id = ?1 AND s.class_id = ?2 AND s.status = 'active' AND c.status = 'active'`)
      .bind(session.id, session.classId).first();
  if (!member) failure("active-student-required", 403);
}

export async function classroomMissionWorkspace({ db, bucket, repository, session, method, query, input, now }) {
  if (!session || !["student", "teacher"].includes(session.role)) failure("authenticated-classroom-session-required", 401);
  const classId = session.role === "student" ? session.classId : (method === "GET" ? query.get("classId") : input?.classId);
  if (!classId) failure("class-not-selected");
  if (session.role === "teacher" && !await repository.teacherOwnsClass({ teacherId: session.id, classId })) {
    failure("teacher-class-authorization-required", 403);
  }

  if (session.role === "student") await requireStudentMembership(db, session);

  const workspaceKind = method === "GET" ? query.get("kind") : input?.kind;
  if (workspaceKind === "app-access" && method === "GET") {
    const reader=typeof db.withSession==="function"?db.withSession("first-primary"):db;
    const record=await reader.prepare("SELECT settings_json FROM platform_mission_settings WHERE class_id = ?1").bind(classId).first();
    const settings=JSON.parse(record?.settings_json||"{}");
    const steps=await repository.listReleasedLessonSteps({classId});
    if (session.role==="teacher") return { websites:websiteAccessList({settings,steps,now}) };
    const {results:evidence}=await reader.prepare("SELECT saved_at AS savedAt FROM platform_mission_work WHERE class_id=?1 AND student_id=?2 AND kind='evidence' AND saved_at>=?3 ORDER BY saved_at DESC LIMIT 1").bind(classId,session.id,now-86400000).all();
    const date=classroomDate(now,settings.appAccessTimeZone);
    const evidenceToday=evidence.some(row=>classroomDate(row.savedAt,settings.appAccessTimeZone)===date);
    const decisions=studentAppDecisions({settings,steps,studentId:session.id,now,evidenceToday});
    const app=query.get("app");
    if(app&&!Object.hasOwn(CLASS_APPS,app))failure("unknown-class-app",404);
    return app?{app,...decisions[app]}:{apps:decisions};
  }
  if (workspaceKind === "confirm-app-requirements" && method === "POST") {
    if(session.role!=="teacher")failure("teacher-required",403);
    const studentId=input.studentId;
    if(typeof studentId!=="string"||!/^[\w-]{1,120}$/.test(studentId)||["__proto__","constructor","prototype"].includes(studentId))failure("invalid-student-id");
    const member=await db.prepare("SELECT 1 AS active FROM platform_student_entries WHERE student_id=?1 AND class_id=?2 AND status='active'").bind(studentId,classId).first();
    if(!member)failure("active-student-required",403);
    // JSON merge patch updates a single student's grant atomically.
    const expiresAt=input.revoke===true?null:now+CONFIRMATION_DURATION;
    const patch={appRequirementGrants:{[studentId]:expiresAt}};
    await db.prepare(`INSERT INTO platform_mission_settings (class_id,settings_json) VALUES (?1,?2)
      ON CONFLICT(class_id) DO UPDATE SET settings_json=json_patch(settings_json,excluded.settings_json)`).bind(classId,JSON.stringify(patch)).run();
    return {saved:true,expiresAt};
  }
  if (["whiteboard-assignments", "whiteboard-gallery", "whiteboard-page", "whiteboard-template", "whiteboard-assignment-status"].includes(workspaceKind)) {
    return classroomWhiteboardAssignments({ db, bucket, session, classId, method, query, input, now });
  }

  if (method === "GET" && query.get("kind") === "google-assignments") {
    const reader = typeof db.withSession === "function" ? db.withSession("first-primary") : db;
    const statement = session.role === "student"
      ? reader.prepare(`SELECT title, project_url || resource_query AS url FROM platform_google_assignments
          WHERE class_id = ?1 AND student_id = ?2 ORDER BY assigned_at DESC, project_url LIMIT 20`).bind(classId, session.id)
      : reader.prepare(`SELECT a.title, a.project_url || a.resource_query AS url, s.display_label AS student, a.last_opened_at AS lastOpenedAt
          FROM platform_google_assignments a JOIN platform_student_entries s ON s.student_id = a.student_id AND s.class_id = a.class_id
          WHERE a.class_id = ?1 AND s.status = 'active' ORDER BY a.assigned_at DESC, a.project_url LIMIT 40`).bind(classId);
    const { results } = await statement.all();
    return { assignments: results };
  }

  if (method === "POST" && session.role === "student" && input?.kind === "open-google-assignment") {
    const project = googleAssignmentUrl(input.url).split("?")[0];
    if (!project) failure("invalid-google-assignment");
    const result = await db.prepare(`UPDATE platform_google_assignments
      SET last_opened_at = MAX(COALESCE(last_opened_at, 0), ?4)
      WHERE class_id = ?1 AND student_id = ?2 AND project_url = ?3`)
      .bind(classId, session.id, project, now).run();
    if (!result.meta?.changes) failure("google-assignment-not-found", 404);
    return { saved: true };
  }

  if (method === "POST" && session.role === "teacher" && input?.kind === "google-assignment-batch") {
    const title = text(input.title, 100);
    if (!title || !Array.isArray(input.rows) || !input.rows.length || input.rows.length > 40) failure("invalid-google-assignment");
    const rows = input.rows.map((row) => {
      const url = googleAssignmentUrl(row?.url);
      const studentId = text(row?.studentId, 120);
      if (!url || !studentId) failure("invalid-google-assignment");
      const project = url.split("?")[0];
      return { studentId, project, resourceQuery: url.slice(project.length) };
    });
    if (new Set(rows.map((row) => row.project)).size !== rows.length ||
        new Set(rows.map((row) => row.studentId)).size !== rows.length) failure("duplicate-google-assignment");
    const result = await db.prepare(`WITH incoming AS (
        SELECT json_extract(value, '$.studentId') AS student_id, json_extract(value, '$.project') AS project_url,
          json_extract(value, '$.resourceQuery') AS resource_query FROM json_each(?2)
      )
      INSERT INTO platform_google_assignments (class_id, student_id, project_url, title, assigned_at, resource_query)
      SELECT ?1, student_id, project_url, ?3, ?4, resource_query FROM incoming
      WHERE NOT EXISTS (
        SELECT 1 FROM incoming i LEFT JOIN platform_student_entries s
          ON s.student_id = i.student_id AND s.class_id = ?1 AND s.status = 'active'
        LEFT JOIN platform_google_assignments a ON a.project_url = i.project_url
        WHERE s.student_id IS NULL OR (a.project_url IS NOT NULL AND (a.class_id <> ?1 OR a.student_id <> i.student_id))
      )
      ON CONFLICT(class_id, student_id, project_url) DO UPDATE
        SET title = excluded.title, resource_query = excluded.resource_query`)
      .bind(classId, JSON.stringify(rows), title, now).run();
    if (result.meta?.changes !== rows.length) failure("assignment-batch-conflict", 409);
    return { saved: true, assigned: rows.length };
  }

  if (method === "POST" && session.role === "teacher" && input?.kind === "google-assignment") {
    const title = text(input.title, 100);
    const studentId = text(input.studentId, 120);
    const url = googleAssignmentUrl(input.url);
    if (!title || !studentId || !url) failure("invalid-google-assignment");
    // Ignore resource-key query strings for ownership uniqueness.
    const base = url.split("?")[0];
    let result;
    try {
      result = await db.prepare(`INSERT INTO platform_google_assignments (class_id, student_id, project_url, title, assigned_at, resource_query)
        SELECT ?1, student_id, ?3, ?4, ?5, ?6 FROM platform_student_entries
        WHERE class_id = ?1 AND student_id = ?2 AND status = 'active'
        AND NOT EXISTS (SELECT 1 FROM platform_google_assignments WHERE project_url = ?3
          AND (class_id <> ?1 OR student_id <> ?2))
        ON CONFLICT(class_id, student_id, project_url) DO UPDATE SET title = excluded.title, resource_query = excluded.resource_query`)
        .bind(classId, studentId, base, title, now, url.slice(base.length)).run();
    } catch (error) {
      if (!/UNIQUE constraint failed/.test(String(error))) throw error;
      failure("assignment-link-already-used", 409);
    }
    if (!result.meta?.changes) failure("assignment-link-unavailable", 409);
    return { saved: true };
  }

  if (method === "POST" && workspaceKind === "catch-up-work") {
    if (session.role !== "teacher") failure("teacher-required", 403);
    const studentId = input.studentId, activityId = input.activityId, status = input.status;
    const validId = id => typeof id === "string" && /^[\w-]{1,120}$/.test(id) && !["__proto__", "constructor", "prototype"].includes(id);
    if (!validId(studentId) || !validId(activityId) || !["pending", "complete", "remove"].includes(status)) failure("invalid-catch-up-work");
    const member = await db.prepare("SELECT 1 AS active FROM platform_student_entries WHERE student_id = ?1 AND class_id = ?2 AND status = 'active'").bind(studentId, classId).first();
    if (!member) failure("active-student-required", 403);
    if (status === "pending") {
      const step = await db.prepare("SELECT 1 AS active FROM platform_lesson_steps WHERE step_id = ?1 AND class_id = ?2 AND status = 'released'").bind(activityId, classId).first();
      if (!step || !currentReleasedSteps([{id:activityId,status:"released"}],now).length) failure("released-activity-required", 409);
    }
    const path = '$.catchUpWork."' + studentId + '"."' + activityId + '"';
    if (status !== "pending") {
      const result = await db.prepare("UPDATE platform_mission_settings SET settings_json = " +
        (status === "remove" ? "json_remove(settings_json, ?2)" : "json_set(settings_json, ?2, 'complete')") +
        " WHERE class_id = ?1 AND json_extract(settings_json, ?2) IN ('pending', 'complete')").bind(classId, path).run();
      if (!result.meta?.changes) failure("catch-up-assignment-not-found", 404);
    } else {
      const patch = { catchUpWork: { [studentId]: { [activityId]: status } } };
      await db.prepare(`INSERT INTO platform_mission_settings (class_id, settings_json) VALUES (?1, ?2)
        ON CONFLICT(class_id) DO UPDATE SET settings_json = json_patch(settings_json, excluded.settings_json)`).bind(classId, JSON.stringify(patch)).run();
    }
    return { saved: true };
  }

  if (method === "POST" && session.role === "teacher") {
    const patch = settingsPatch(input.settings);
    await db.prepare(`INSERT INTO platform_mission_settings (class_id, settings_json) VALUES (?1, ?2)
      ON CONFLICT(class_id) DO UPDATE SET settings_json = json_patch(settings_json, excluded.settings_json)`)
      .bind(classId, JSON.stringify(patch)).run();
    return { saved: true, classroomControlsVersion: 1 };
  }

  if (method === "POST" && session.role === "student") {
    const id = text(input?.id, 120);
    if (!/^[\w-]{1,120}$/.test(id)) failure("invalid-entry-id");
    if (input.kind === "rename-evidence") {
      const title = text(input.title, 150);
      if (!title) failure("evidence-label-required");
      const evidenceClassId = text(input.evidenceClassId, 120);
      if (!evidenceClassId) failure("invalid-evidence-class");
      const result = await db.prepare(`UPDATE platform_mission_work SET content_json = json_set(content_json, '$.title', ?1)
        WHERE student_id = ?2 AND class_id = ?3 AND entry_id = ?4 AND kind = 'evidence'
        AND json_extract(content_json, '$.type') IN ('Photo', 'Video')`)
        .bind(title, session.id, evidenceClassId, id).run();
      if (!result.meta?.changes) failure("entry-not-found", 404);
      return { saved: true, title };
    }
    const content = workContent(input);
    const savedAt = Number.isSafeInteger(input.savedAt) && input.savedAt <= now && input.savedAt >= now - 8 * 86400000 ? input.savedAt : now;
    const result = await db.prepare(`INSERT INTO platform_mission_work (class_id, student_id, entry_id, kind, saved_at, content_json)
      SELECT ?1, ?2, ?3, ?4, ?5, ?6 FROM platform_student_entries s JOIN platform_class_entry c ON c.class_id = s.class_id
      WHERE s.student_id = ?2 AND s.class_id = ?1 AND s.status = 'active' AND c.status = 'active'
      ON CONFLICT(class_id, student_id, entry_id) DO NOTHING`)
      .bind(classId, session.id, id, input.kind, savedAt, JSON.stringify(content)).run();
    if (!result.meta?.changes) {
      const entry = await db.prepare("SELECT 1 AS present FROM platform_mission_work WHERE class_id = ?1 AND student_id = ?2 AND entry_id = ?3")
        .bind(classId, session.id, id).first();
      if (!entry) failure("active-student-required", 403);
    }
    return { saved: true };
  }

  const reader = typeof db.withSession === "function" ? db.withSession("first-primary") : db;
  if (session.role === "student" && query.get("kind") === "evidence") {
    const before = Number(query.get("before")) || Number.MAX_SAFE_INTEGER;
    const beforeClass = query.get("beforeClass") || "";
    const beforeId = query.get("beforeId") || "";
    const { results } = await reader.prepare(`WITH evidence AS (
      SELECT class_id, entry_id, saved_at, content_json,
        MIN(saved_at) OVER (PARTITION BY strftime('%Y', saved_at / 1000 - 14400, 'unixepoch', '-6 months')) AS yearFirstSavedAt
      FROM platform_mission_work WHERE student_id = ?1 AND kind = 'evidence'
    )
    SELECT class_id AS classId, entry_id AS id, saved_at AS savedAt, content_json AS content, yearFirstSavedAt
    FROM evidence WHERE (saved_at, class_id, entry_id) < (?2, ?3, ?4)
    ORDER BY saved_at DESC, class_id DESC, entry_id DESC LIMIT 2`).bind(session.id, before, beforeClass, beforeId).all();
    const entries = results.map(({ content, ...entry }) => ({ ...JSON.parse(content), ...entry }));
    const last = entries.at(-1);
    return { entries, next: entries.length === 2 ? { before: last.savedAt, beforeClass: last.classId, beforeId: last.id } : null };
  }
  const record = await reader.prepare("SELECT settings_json FROM platform_mission_settings WHERE class_id = ?1").bind(classId).first();
  const settings = JSON.parse(record?.settings_json || "{}");
  const cutoff = Math.max(now - 8 * 86400000, Math.min(now, Number(query.get("since")) || now - 7 * 86400000));
  if (session.role === "student") {
    const grants=settings.appRequirementGrants;
    delete settings.appRequirementGrants;
    if(grants&&Object.hasOwn(grants,session.id))settings.appRequirementConfirmedUntil=grants[session.id];
    const work = settings.catchUpWork;
    delete settings.catchUpWork;
    if (work) settings.catchUpAssignments = Object.hasOwn(work, session.id) ? work[session.id] : {};
    const { results } = await reader.prepare(`SELECT saved_at, content_json FROM platform_mission_work
      WHERE class_id = ?1 AND student_id = ?2 AND kind = 'captains-log' AND saved_at >= ?3
      ORDER BY saved_at LIMIT 5`).bind(classId, session.id, cutoff).all();
    return { classroomControlsVersion: 1, settings, logs: results.map((row) => ({ ...JSON.parse(row.content_json), submittedAt: new Date(row.saved_at).toISOString() })) };
  }

  const entryId = query.get("entryId"), studentId = query.get("studentId");
  if (entryId && studentId) {
    const row = await reader.prepare(`SELECT kind, saved_at, content_json FROM platform_mission_work
      WHERE class_id = ?1 AND student_id = ?2 AND entry_id = ?3`).bind(classId, studentId, entryId).first();
    if (!row) failure("entry-not-found", 404);
    return { entry: { ...JSON.parse(row.content_json), kind: row.kind, savedAt: row.saved_at } };
  }

  const [work, progress] = await Promise.all([
    reader.prepare(`SELECT w.student_id AS studentId, w.entry_id AS id, w.saved_at AS savedAt, w.kind,
      s.display_label AS student, substr(json_extract(w.content_json, '$.activity'), 1, 100) AS activity,
      substr(COALESCE(json_extract(w.content_json, '$.title'), json_extract(w.content_json, '$.prompt')), 1, 100) AS title
      FROM platform_mission_work w JOIN platform_student_entries s ON s.student_id = w.student_id
      WHERE w.class_id = ?1 AND w.kind = ?2 ORDER BY w.saved_at DESC, w.entry_id DESC LIMIT 40 OFFSET ?3`)
      .bind(classId, query.get("kind") === "captains-log" ? "captains-log" : "evidence", Math.max(0, Math.min(10000, Number.parseInt(query.get("offset"), 10) || 0))).all(),
    reader.prepare(`SELECT s.student_id AS studentId, s.display_label AS student, COUNT(DISTINCT json_extract(w.content_json, '$.promptId')) AS completed
      FROM platform_student_entries s LEFT JOIN platform_mission_work w ON w.class_id = s.class_id
        AND w.student_id = s.student_id AND w.kind = 'captains-log' AND w.saved_at >= ?2
      WHERE s.class_id = ?1 AND s.status = 'active' GROUP BY s.student_id, s.display_label
      ORDER BY s.display_label`).bind(classId, cutoff).all(),
  ]);
  return { classroomControlsVersion: 1, settings, work: work.results, progress: progress.results };
}
