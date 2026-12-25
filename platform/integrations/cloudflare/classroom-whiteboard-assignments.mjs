import { whiteboardBackgroundId, whiteboardBackgroundKey } from "./whiteboard-background-media.mjs";
import { sanitizeOrganizerCoach } from "../../scripts/organizer-coach.mjs";

const PAGE_LIMIT = 20;
const PAYLOAD_LIMIT = 24_000;
const idPattern = /^[\w-]{1,150}$/;

function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}

function cleanTitle(value) {
  return typeof value === "string" ? value.trim().slice(0, 100) : "";
}

function validatePage(page) {
  if (!page || !cleanTitle(page.title) || !Array.isArray(page.objects)) fail(400, "invalid-whiteboard-page");
  return { title: cleanTitle(page.title), objects: page.objects };
}

function encode(value, limit = PAYLOAD_LIMIT) {
  const json = JSON.stringify(value);
  if (new TextEncoder().encode(json).length > limit) fail(413, "whiteboard-content-too-large");
  return json;
}

// The mission workspace verifies the teacher owns the class or the student is an active member.
export async function classroomWhiteboardAssignments({ db, bucket, session, classId, method, query, input, now }) {
  const teacher = session.role === "teacher";
  const kind = method === "GET" ? query.get("kind") : input?.kind;

  if (kind === "whiteboard-assignments" && method === "GET") {
    const { results } = await db.prepare(`SELECT assignment_id AS id, title, assigned_at AS assignedAt, status
      FROM platform_whiteboard_assignments WHERE class_id = ?1 AND (?2 = 1 OR status = 'active') ORDER BY assigned_at DESC, assignment_id LIMIT 40`)
      .bind(classId, teacher ? 1 : 0).all();
    return { assignments: results };
  }

  if (kind === "whiteboard-assignments" && method === "POST") {
    if (!teacher) fail(403, "teacher-required");
    const title = cleanTitle(input.title);
    if (!title || !Array.isArray(input.pages) || !input.pages.length || input.pages.length > PAGE_LIMIT) {
      fail(400, "invalid-whiteboard-assignment");
    }
    const refs = new Set();
    const pages = encode(input.pages.map((page) => {
      const cleaned = validatePage(page);
      const coach = sanitizeOrganizerCoach(page.organizerCoach);
      if (coach) cleaned.organizerCoach = coach;
      cleaned.objects = cleaned.objects.map((object) => {
        if (object?.type !== "image" || object.mediaId === undefined) return object;
        if (typeof object.mediaId !== "string" || !whiteboardBackgroundId.test(object.mediaId)) fail(400, "invalid-whiteboard-image");
        refs.add(object.mediaId);
        const { src, ...asset } = object;
        return asset;
      });
      if (page.backgroundId === undefined) return cleaned;
      if (typeof page.backgroundId !== "string" || !whiteboardBackgroundId.test(page.backgroundId)) {
        fail(400, "invalid-whiteboard-background");
      }
      refs.add(page.backgroundId);
      return { ...cleaned, backgroundId: page.backgroundId };
    }), 192_000);
    if (refs.size) {
      if (!bucket) fail(503, "whiteboard-background-storage-unavailable");
      for (const id of refs) {
        if (!await bucket.head(whiteboardBackgroundKey(classId, id))) fail(400, "whiteboard-background-not-uploaded");
      }
    }
    const id = crypto.randomUUID();
    await db.prepare("INSERT INTO platform_whiteboard_assignments (assignment_id, class_id, title, pages_json, assigned_at) VALUES (?1, ?2, ?3, ?4, ?5)")
      .bind(id, classId, title, pages, now).run();
    return { assignment: { id, title, assignedAt: now, status: "active" } };
  }

  const assignmentId = method === "GET" ? query.get("assignmentId") : input.assignmentId;
  if (typeof assignmentId !== "string" || !idPattern.test(assignmentId)) fail(400, "invalid-whiteboard-assignment-id");
  const assignment = await db.prepare(`SELECT title, pages_json, status FROM platform_whiteboard_assignments
    WHERE assignment_id = ?1 AND class_id = ?2`).bind(assignmentId, classId).first();
  if (!assignment) fail(404, "whiteboard-assignment-not-found");
  if (kind === "whiteboard-assignment-status" && method === "POST") {
    if (!teacher) fail(403, "teacher-required");
    const status = input.status;
    if (!["active", "paused", "archived"].includes(status)) fail(400, "invalid-whiteboard-assignment-status");
    const result = await db.prepare(`UPDATE platform_whiteboard_assignments SET status = ?3
      WHERE assignment_id = ?1 AND class_id = ?2 AND status <> 'archived'`).bind(assignmentId, classId, status).run();
    if (!result.meta.changes) fail(409, "whiteboard-assignment-archived");
    return { status };
  }
  if (!teacher && assignment.status !== "active") fail(403, `whiteboard-assignment-${assignment.status}`);
  const mediaUrl = (id) => "/api/classrooms/v1/evidence-media?" + new URLSearchParams({ kind: "whiteboard-background", classId, id });
  const pages = JSON.parse(assignment.pages_json).map(({ backgroundId, objects, ...page }) => ({
    ...page,
    ...(backgroundId ? { backgroundSrc: mediaUrl(backgroundId) } : {}),
    objects: objects.map((value) => {
      if (value?.type !== "image" || !whiteboardBackgroundId.test(value.mediaId ?? "")) return value;
      const { mediaId, ...object } = value;
      return { ...object, src: mediaUrl(mediaId) };
    }),
  }));

  if (kind === "whiteboard-template" && method === "GET") {
    if (!teacher) fail(403, "teacher-required");
    return { board: { title: assignment.title, pages } };
  }

  if (kind === "whiteboard-gallery" && method === "GET") {
    if (!teacher) fail(403, "teacher-required");
    const { results } = await db.prepare(`SELECT s.student_id AS id, s.display_label AS name, p.page_index AS pageIndex,
        p.revision, p.saved_at AS savedAt
      FROM platform_student_entries s LEFT JOIN platform_whiteboard_student_pages p
        ON p.student_id = s.student_id AND p.assignment_id = ?2
      WHERE s.class_id = ?1 AND s.status = 'active'
      ORDER BY s.display_label, s.student_id, p.page_index`).bind(classId, assignmentId).all();
    const students = new Map();
    for (const { id, name, pageIndex, revision, savedAt } of results) {
      if (!students.has(id)) students.set(id, { id, name, saves: [] });
      if (pageIndex !== null) students.get(id).saves.push({ pageIndex, revision, savedAt });
    }
    return { title: assignment.title, pages: pages.map(({ title }) => title), students: [...students.values()] };
  }

  if (kind !== "whiteboard-page") fail(405, "whiteboard-method-not-supported");
  const indexValue = method === "GET" ? query.get("pageIndex") : input.pageIndex;
  const index = Number(indexValue);
  if (indexValue === null || indexValue === "" || !Number.isInteger(index) || index < 0 || index >= pages.length) {
    fail(400, "invalid-whiteboard-page-index");
  }

  if (method === "GET") {
    const studentId = teacher ? query.get("studentId") : session.id;
    if (teacher) {
      const student = await db.prepare(`SELECT 1 FROM platform_student_entries
        WHERE class_id = ?1 AND student_id = ?2 AND status = 'active'`).bind(classId, studentId).first();
      if (!student) fail(404, "whiteboard-student-not-found");
    }
    const saved = await db.prepare(`SELECT page_json, revision, saved_at AS savedAt FROM platform_whiteboard_student_pages
      WHERE assignment_id = ?1 AND student_id = ?2 AND page_index = ?3`).bind(assignmentId, studentId, index).first();
    return { page: saved ? { ...pages[index], ...validatePage(JSON.parse(saved.page_json)) } : pages[index], pageCount: pages.length,
      revision: saved?.revision ?? 0, savedAt: saved?.savedAt ?? null };
  }

  if (teacher) fail(403, "student-required");
  const revision = input.revision;
  if (!Number.isSafeInteger(revision) || revision < 0) fail(400, "invalid-whiteboard-revision");
  const page = encode(validatePage(input.page));
  const update = revision === 0
    ? db.prepare(`INSERT INTO platform_whiteboard_student_pages
        SELECT ?1, ?2, ?3, ?4, 1, ?5 WHERE EXISTS (SELECT 1 FROM platform_whiteboard_assignments
          WHERE assignment_id = ?1 AND status = 'active')
        ON CONFLICT(assignment_id, student_id, page_index) DO NOTHING`).bind(assignmentId, session.id, index, page, now)
    : db.prepare(`UPDATE platform_whiteboard_student_pages SET page_json = ?4, revision = revision + 1, saved_at = ?5
        WHERE assignment_id = ?1 AND student_id = ?2 AND page_index = ?3 AND revision = ?6 AND EXISTS (SELECT 1 FROM platform_whiteboard_assignments
          WHERE assignment_id = ?1 AND status = 'active')`)
      .bind(assignmentId, session.id, index, page, now, revision);
  const result = await update.run();
  if (result.meta.changes !== 1) fail(409, "whiteboard-page-changed");
  return { revision: revision + 1, savedAt: now };
}
