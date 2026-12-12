import { requireStudentMembership } from "./classroom-mission-workspace.mjs";

export const whiteboardBackgroundId = /^[a-f0-9]{64}$/;
export const whiteboardBackgroundKey = (classId, id) => `whiteboards/${classId}/${id}.jpg`;

export async function whiteboardBackgroundMedia({ db, bucket, repository, session, request }) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id") ?? "";
  const classId = searchParams.get("classId") ?? "";
  if (!whiteboardBackgroundId.test(id) || !/^[\w-]{1,150}$/.test(classId)) return new Response(null, { status: 400 });
  const teacher = session?.role === "teacher";
  if (teacher) {
    if (!await repository.teacherOwnsClass({ teacherId: session.id, classId })) return new Response(null, { status: 403 });
  } else {
    await requireStudentMembership(db, session);
    if (request.method !== "GET" || session.classId !== classId) return new Response(null, { status: 403 });
  }
  if (!bucket) return new Response(null, { status: 503 });
  const key = whiteboardBackgroundKey(classId, id);
  if (request.method === "PUT") {
    const size = Number(request.headers.get("content-length"));
    const limit = 3 * 1024 * 1024;
    if (!Number.isSafeInteger(size) || size < 4 || size > limit) return new Response(null, { status: 413 });
    const type = request.headers.get("content-type");
    if (!["image/jpeg", "image/png"].includes(type)) return new Response(null, { status: 415 });
    const bytes = new Uint8Array(await request.arrayBuffer());
    const signature = type === "image/png" ? [137, 80, 78, 71, 13, 10, 26, 10] : [255, 216, 255];
    if (bytes.length !== size || !signature.every((value, index) => value === bytes[index])) return new Response(null, { status: 400 });
    const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))]
      .map((value) => value.toString(16).padStart(2, "0")).join("");
    if (hash !== id) return new Response(null, { status: 400 });
    await bucket.put(key, bytes, { httpMetadata: { contentType: type } });
    return new Response(null, { status: 204 });
  }
  if (!teacher) {
    const assigned = await db.prepare(`SELECT 1 FROM platform_whiteboard_assignments a, json_each(a.pages_json) p
      WHERE a.class_id = ?1 AND (json_extract(p.value, '$.backgroundId') = ?2 OR EXISTS (
        SELECT 1 FROM json_each(p.value, '$.objects') object WHERE json_extract(object.value, '$.mediaId') = ?2
      )) LIMIT 1`).bind(classId, id).first();
    if (!assigned) return new Response(null, { status: 404 });
  }
  const object = await bucket.get(key);
  if (!object) return new Response(null, { status: 404 });
  return new Response(object.body, { headers: {
    "content-type": object.httpMetadata?.contentType === "image/png" ? "image/png" : "image/jpeg", "cache-control": "private, no-store", "x-content-type-options": "nosniff",
    "cross-origin-resource-policy": "same-origin",
  } });
}
