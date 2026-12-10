import { requireStudentMembership } from "./classroom-mission-workspace.mjs";

const mediaTypes = new Map([
  ["image/jpeg", "Photo"], ["image/png", "Photo"], ["image/webp", "Photo"], ["image/gif", "Photo"],
  ["video/webm", "Video"], ["video/mp4", "Video"], ["video/quicktime", "Video"],
]);
const downloadableType = "More Evidence";
const maxBytes = 40 * 1024 * 1024;

export async function studentEvidenceMedia({ db, bucket, repository, session, request }) {
  const query = new URL(request.url).searchParams;
  const id = query.get("id") || "";
  if (!/^[\w-]{1,120}$/.test(id)) return new Response(null, { status: 400 });

  const teacher = session?.role === "teacher";
  const classId = teacher ? query.get("classId") : null;
  const studentId = teacher ? query.get("studentId") : session?.id;
  if (teacher) {
    if (request.method !== "GET") return new Response(null, { status: 405 });
    if (!classId || !studentId || !await repository.teacherOwnsClass({ teacherId: session.id, classId })) {
      return new Response(null, { status: 403 });
    }
  } else await requireStudentMembership(db, session);
  if (!bucket) return new Response(null, { status: 503 });

  const key = `students/${studentId}/${id}`;
  const readClassId = teacher ? classId : request.method === "PUT" ? session.classId : null;
  const row = await db.prepare(`SELECT class_id AS classId, json_extract(content_json, '$.type') AS type, json_extract(content_json, '$.fileName') AS fileName FROM platform_mission_work
    WHERE student_id = ?1 AND entry_id = ?2 AND kind = 'evidence'
      AND (?3 IS NULL OR class_id = ?3) LIMIT 1`).bind(studentId, id, readClassId).first();
  if (!row || !(teacher ? ["Video", downloadableType].includes(row.type) : ["Photo", "Screenshot", "Video", downloadableType].includes(row.type))) {
    return new Response(null, { status: 404 });
  }

  const download = row.type === downloadableType;
  const expectedType = row.type === "Screenshot" ? "Photo" : row.type;
  if (request.method === "PUT") {
    if (row.classId !== session.classId) return new Response(null, { status: 404 });
    const mime = download ? "application/octet-stream" : request.headers.get("content-type")?.split(";")[0].trim();
    const size = Number(request.headers.get("content-length"));
    if (!download && mediaTypes.get(mime) !== expectedType) return new Response(null, { status: 415 });
    if (!request.body || !Number.isSafeInteger(size) || size < 1) return new Response(null, { status: 400 });
    if (size > maxBytes) return new Response(null, { status: 413 });
    await bucket.put(key, request.body, { httpMetadata: { contentType: mime } });
    await db.prepare(`UPDATE platform_mission_work SET content_json = json_set(content_json, '$.mediaSaved', json('true'))
      WHERE student_id = ?1 AND entry_id = ?2 AND kind = 'evidence'`).bind(session.id, id).run();
    return new Response(null, { status: 204 });
  }

  const object = await bucket.get(key, { range: request.headers });
  if (!object) return new Response(null, { status: 404 });
  const mime = object.httpMetadata?.contentType;
  if (!download && mediaTypes.get(mime) !== expectedType) return new Response(null, { status: 404 });
  const headers = new Headers({
    "content-type": download ? "application/octet-stream" : mime, "cache-control": "private, no-store", "x-content-type-options": "nosniff",
    "content-security-policy": "default-src 'none'; sandbox", "cross-origin-resource-policy": "same-origin",
    "accept-ranges": "bytes",
  });
  if (download) {
    const filename = String(row.fileName || "evidence-file").replace(/[\/\\\u0000-\u001f\u007f]/g, "_").toWellFormed();
    const encoded = encodeURIComponent(filename).replace(/['()*]/g, (character) => "%" + character.charCodeAt(0).toString(16));
    headers.set("content-disposition", `attachment; filename="evidence-file"; filename*=UTF-8''${encoded}`);
  }
  const range = request.headers.has("range") ? object.range : null;
  if (range) {
    const offset = range.offset ?? Math.max(0, object.size - (range.suffix ?? object.size));
    const length = Math.min(range.length ?? object.size, object.size - offset);
    headers.set("content-range", `bytes ${offset}-${offset + length - 1}/${object.size}`);
    headers.set("content-length", String(length));
    return new Response(object.body, { status: 206, headers });
  }
  headers.set("content-length", String(object.size));
  return new Response(object.body, { headers });
}
