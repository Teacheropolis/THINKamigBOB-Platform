import { INBOX_SCOPE, REPLY_SCOPE, INBOX_LIMIT, studentShortLabel, readPocketInbox, findPocketNote, writePocketReply } from "./teacher-pocket-inbox.mjs";
import { createHash, randomBytes } from "node:crypto";

export const POCKET_PUBLIC_PREFIX = "/api/auth/v1/pocket/";
export const POCKET_INTERNAL_PREFIX = "/internal/pocket/v1/";
const CALLBACK = "org.teacheropolis.thinkamigbob.pocket:/authorization";
const CODE_TTL = 2 * 60_000;
const SESSION_TTL = 15 * 60_000;
const CLASS_SCOPE = "classes:read";
const inboxReady = env => env.POCKET_INBOX_READ_ENABLED === "true" && typeof env.BOB_NOTES?.prepare === "function";
export const pocketReplyEnabled = env => env.POCKET_INBOX_REPLY_ENABLED === "true" && /^https:\/\/pocket-staging\./.test(env.PLATFORM_ORIGIN || "");
const replyReady = env => inboxReady(env) && pocketReplyEnabled(env) && typeof env.BOB_NOTES?.batch === "function";
const compact = /^[A-Za-z0-9_-]{43}$/;
const proofPattern = /^[A-Za-z0-9._~-]{43,128}$/;
const digest = value => createHash("sha256").update(value).digest("base64url");
const secret = () => randomBytes(32).toString("base64url");
const headers = {
  "cache-control": "no-store",
  "referrer-policy": "no-referrer",
  "x-content-type-options": "nosniff",
  "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
};
const json = (status, value) => new Response(JSON.stringify(value), { status, headers: { ...headers, "content-type": "application/json; charset=utf-8" } });
const html = (status, body) => new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Teacher Pocket</title><style>body{font:18px system-ui;background:#10283a;color:#fff4d8;margin:32px}main{max-width:600px;margin:auto}button,a{font:inherit}button{background:#e0b65e;color:#14222a;border:0;border-radius:12px;padding:16px;font-weight:bold}a{color:#ffdc97}</style><main><h1>Teacher Pocket</h1>${body}</main></html>`, { status, headers: { ...headers, "content-type": "text/html; charset=utf-8" } });
const reject = () => json(401, { error: "authorization-required" });
const tokenFrom = request => {
  const match = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(request.headers.get("authorization") || "");
  return match?.[1] || null;
};
const primary = db => typeof db.withSession === "function" ? db.withSession("first-primary") : db;

export function pocketAccessEnabled(env) {
  try {
    const origin = new URL(env.PLATFORM_ORIGIN);
    return env.POCKET_CLASS_LIST_ENABLED === "true" && origin.protocol === "https:" && origin.origin === env.PLATFORM_ORIGIN;
  } catch { return false; }
}

async function smallBody(request, format) {
  if (Number(request.headers.get("content-length") || 0) > 4096 || !request.body) return null;
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 4096) { await reader.cancel(); return null; }
      chunks.push(value);
    }
    const body = new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks));
    if (format === "form") return Object.fromEntries(new URLSearchParams(body));
    return JSON.parse(body);
  } catch { return null; }
}

// Narrow authorization service. Class-only grants cannot access the inbox.
// Never uses Pocket tokens as platform web sessions or returns a roster.
export async function handleTeacherPocketAccess(request, { env, session, platformToken, now = Date.now() }) {
  if (!pocketAccessEnabled(env)) return json(503, { status: "setup-required" });
  const url = new URL(request.url);
  const operation = url.pathname.slice(POCKET_INTERNAL_PREFIX.length);
  const db = primary(env.AUTH_DB);
  if (operation === "authorize") {
    if (!["GET", "POST"].includes(request.method)) return json(405, { error: "method-not-allowed" });
    if (request.method === "POST" && request.headers.get("origin") !== env.PLATFORM_ORIGIN) return json(403, { error: "same-origin-required" });
    if (session?.role !== "teacher" || !platformToken) return html(401, '<p>Sign in on the THINKamigBOB teacher website first, then return to the app and try again.</p><p><a href="/platform/index.html#/teacher/login">Open teacher sign-in</a></p>');
    const input = request.method === "GET" ? Object.fromEntries(url.searchParams) : await smallBody(request, "form");
    const { challenge, state } = input || {};
    const scope = input?.scope ?? CLASS_SCOPE;
    if (![CLASS_SCOPE, INBOX_SCOPE, REPLY_SCOPE].includes(scope)) return json(400, {error:"invalid-scope"});
    if (scope !== CLASS_SCOPE && !inboxReady(env)) return json(503, {status:"inbox-setup-required"});
    if (scope === REPLY_SCOPE && !replyReady(env)) return json(503,{status:"reply-setup-required"});
    if (typeof challenge !== "string" || typeof state !== "string" || !compact.test(challenge) || !compact.test(state)) return json(400, { error: "invalid-authorization-request" });
    if (request.method === "GET") {
      const description = scope === REPLY_SCOPE
        ? "Allow Teacher Pocket to read active classes and private messages and send only replies you explicitly approve for 15 minutes. This is a fictional classroom pilot. No automatic replies, watch access or roster export."
        : scope === INBOX_SCOPE
        ? "Allow Teacher Pocket to read active class names and private Bobiscool messages and check-ins for 15 minutes. The iPhone will show only the selected class, with first name and last initial. No messages will be sent or marked reviewed. Nothing is shared to the watch."
        : "Allow Teacher Pocket to read the names of your active classes for 15 minutes. Student names, messages and watch access are not included.";
      return html(200, `<p>${description}</p><form method="post"><input type="hidden" name="challenge" value="${challenge}"><input type="hidden" name="state" value="${state}"><input type="hidden" name="scope" value="${scope}"><button type="submit">Approve class connection</button></form>`);
    }
    const code = secret();
    const parentHash = digest(platformToken);
    const result = await db.prepare(`INSERT INTO teacher_pocket_access (code_hash, challenge, parent_hash, code_expires_at, scope, reply_allowed)
      SELECT ?1, ?2, session_hash, ?3, ?7, ?8 FROM platform_sessions
      WHERE session_hash=?4 AND role='teacher' AND user_id=?5 AND revoked_at IS NULL AND expires_at>?6`)
      .bind(digest(code), challenge, now + CODE_TTL, parentHash, session.id, now, scope === REPLY_SCOPE ? INBOX_SCOPE : scope, scope === REPLY_SCOPE ? 1 : 0).run();
    if (Number(result.meta?.changes) !== 1) return reject();
    return new Response(null, { status: 303, headers: { ...headers, location: `${CALLBACK}?code=${code}&state=${state}` } });
  }
  if (operation === "exchange" && request.method === "POST") {
    const input = await smallBody(request, "json");
    if (!input || typeof input.code !== "string" || typeof input.verifier !== "string" || !compact.test(input.code) || !proofPattern.test(input.verifier)) return json(400, { error: "invalid-exchange" });
    const accessToken = secret();
    // Single atomic statement: verify proof, consume code, and issue a scoped token.
    const row = await db.prepare(`UPDATE teacher_pocket_access
      SET access_hash=?1, access_expires_at=MIN(?2,(SELECT expires_at FROM platform_sessions WHERE session_hash=parent_hash)), consumed_at=?3
      WHERE code_hash=?4 AND challenge=?5 AND code_expires_at>?3 AND consumed_at IS NULL
      AND EXISTS (SELECT 1 FROM platform_sessions WHERE session_hash=parent_hash AND role='teacher' AND revoked_at IS NULL AND expires_at>?3)
      AND (scope='classes:read' OR (scope='classes:read inbox:read' AND ?6=1))
      AND (reply_allowed=0 OR ?7=1)
      RETURNING access_expires_at, scope, reply_allowed`)
      .bind(digest(accessToken), now + SESSION_TTL, now, digest(input.code), digest(input.verifier), inboxReady(env)?1:0,replyReady(env)?1:0).first();
    if (!row) return reject();
    return json(200, { accessToken, expiresAt: row.access_expires_at, scope: row.reply_allowed===1 ? REPLY_SCOPE : row.scope });
  }
  const token = tokenFrom(request);
  if (!token) return reject();
  if (operation === "signout" && request.method === "POST") {
    await db.prepare("DELETE FROM teacher_pocket_access WHERE access_hash=?1").bind(digest(token)).run();
    return json(200, { ok: true });
  }
  if (operation === "classes" && request.method === "GET") {
    const valid = await db.prepare(`SELECT 1 AS authorized FROM teacher_pocket_access a
      JOIN platform_sessions s ON s.session_hash=a.parent_hash
      WHERE a.access_hash=?1 AND a.access_expires_at>?2 AND s.role='teacher' AND s.revoked_at IS NULL AND s.expires_at>?2`).bind(digest(token), now).first();
    if (!valid) return reject();
    // Recheck session and membership in the query itself; never accept a teacher or class ID from the caller.
    const rows = await db.prepare(`SELECT c.class_id AS id, c.class_name AS name
      FROM teacher_pocket_access a JOIN platform_sessions s ON s.session_hash=a.parent_hash
      JOIN platform_class_teachers t ON t.teacher_id=s.user_id AND t.status='active'
      JOIN platform_class_entry c ON c.class_id=t.class_id AND c.status='active'
      WHERE a.access_hash=?1 AND a.access_expires_at>?2 AND s.role='teacher' AND s.revoked_at IS NULL AND s.expires_at>?2
      ORDER BY c.class_name, c.class_id LIMIT 50`).bind(digest(token), now).all();
    return json(200, { classes: rows.results.map(({id, name}) => ({id, name})) });
  }
  if (operation === "inbox" && request.method === "GET") {
    if (!inboxReady(env)) return json(503, {status:"inbox-setup-required"});
    const classId = url.searchParams.get("classId");
    if (!classId || !/^[A-Za-z0-9_-]{1,120}$/.test(classId) || url.searchParams.getAll("classId").length !== 1) return json(400,{error:"class-required"});
    const filter = url.searchParams.get("priorityOnly");
    if (url.searchParams.getAll("priorityOnly").length > 1 || (filter !== null && filter !== "1")) return json(400,{error:"invalid-filter"});
    const authHash = digest(token);
    const membership = () => db.prepare(`SELECT c.class_id FROM teacher_pocket_access a
      JOIN platform_sessions s ON s.session_hash=a.parent_hash
      JOIN platform_class_teachers t ON t.teacher_id=s.user_id AND t.status='active'
      JOIN platform_class_entry c ON c.class_id=t.class_id AND c.status='active'
      WHERE a.access_hash=?1 AND a.access_expires_at>?2 AND a.scope=?3
        AND s.role='teacher' AND s.revoked_at IS NULL AND s.expires_at>?2 AND c.class_id=?4`)
      .bind(authHash,now,INBOX_SCOPE,classId).first();
    const roster = async () => {
      const result = await db.prepare(`SELECT e.student_id, e.display_label, e.bob_name FROM teacher_pocket_access a
        JOIN platform_sessions s ON s.session_hash=a.parent_hash
        JOIN platform_class_teachers t ON t.teacher_id=s.user_id AND t.status='active'
        JOIN platform_class_entry c ON c.class_id=t.class_id AND c.status='active'
        JOIN platform_student_entries e ON e.class_id=c.class_id AND e.status='active'
        WHERE a.access_hash=?1 AND a.access_expires_at>?2 AND a.scope=?3 AND s.role='teacher'
        AND s.revoked_at IS NULL AND s.expires_at>?2 AND c.class_id=?4`)
        .bind(authHash,now,INBOX_SCOPE,classId).all();
      return new Map(result.results.map(s=>[s.student_id,{student:studentShortLabel(s.display_label),bobName:typeof s.bob_name === "string" && s.bob_name.trim() ? s.bob_name.trim() : null}]));
    };
    if (!await membership()) return reject();
    const students = await roster();
    const notes = await readPocketInbox({notesDb:env.BOB_NOTES,classId,authorizedStudents:students,now,priorityOnly:filter==="1"});
    // The two D1 databases cannot share a transaction. Re-read membership and
    // roster after reading messages, so newly revoked classes/students fail closed.
    const current = await roster();
    if (!await membership()) return reject();
    const items = notes.filter(n=>current.has(n.studentId)).map(({studentId,...note})=>({...note,...current.get(studentId)}));
    const grant = await db.prepare(`SELECT reply_allowed FROM teacher_pocket_access WHERE access_hash=?1 AND access_expires_at>?2`).bind(authHash,now).first();
    return json(200,{classId,items,limit:INBOX_LIMIT,readOnly:!(grant?.reply_allowed===1 && replyReady(env))});
  }
  if (operation === "reply" && request.method === "POST") {
    if (!replyReady(env)) return json(503,{status:"reply-setup-required"});
    if (request.headers.get("content-type")?.split(";")[0] !== "application/json") return json(400,{error:"invalid-reply"});
    const input=await smallBody(request,"json");
    const {classId,noteId,requestId,text:raw}=input||{};
    const text=typeof raw==="string"?raw.trim():"";
    const safeId=value=>typeof value==="string" && /^[A-Za-z0-9_-]{1,120}$/.test(value);
    if(!safeId(classId)||!safeId(noteId)||typeof requestId!=="string"||! /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestId)||!text||text.length>400)
      return json(400,{error:"invalid-reply"});
    // Authenticate the scoped grant and class before querying private notes.
    const owner=()=>db.prepare(`SELECT s.user_id AS teacherId FROM teacher_pocket_access a
      JOIN platform_sessions s ON s.session_hash=a.parent_hash
      JOIN platform_class_teachers t ON t.teacher_id=s.user_id AND t.status='active'
      JOIN platform_class_entry c ON c.class_id=t.class_id AND c.status='active'
      WHERE a.access_hash=?1 AND a.access_expires_at>?2 AND a.scope=?3 AND a.reply_allowed=1
        AND s.role='teacher' AND s.revoked_at IS NULL AND s.expires_at>?2 AND c.class_id=?4`)
      .bind(digest(token),now,INBOX_SCOPE,classId).first();
    const first=await owner();
    if(!first) return reject();
    const note=await findPocketNote(env.BOB_NOTES,classId,noteId);
    if(!note) return reject();
    const authorized=await db.prepare(`SELECT s.user_id AS teacherId FROM teacher_pocket_access a
      JOIN platform_sessions s ON s.session_hash=a.parent_hash
      JOIN platform_class_teachers t ON t.teacher_id=s.user_id AND t.status='active'
      JOIN platform_class_entry c ON c.class_id=t.class_id AND c.status='active'
      JOIN platform_student_entries e ON e.class_id=c.class_id AND e.status='active'
      WHERE a.access_hash=?1 AND a.access_expires_at>?2 AND a.scope=?3 AND a.reply_allowed=1
        AND s.role='teacher' AND s.revoked_at IS NULL AND s.expires_at>?2 AND c.class_id=?4 AND e.student_id=?5`)
      .bind(digest(token),now,INBOX_SCOPE,classId,note.student).first();
    if(!authorized || authorized.teacherId!==first.teacherId) return reject();
    const replyId="pocket-"+digest(JSON.stringify([authorized.teacherId,classId,noteId,requestId.toLowerCase()]));
    const saved=await writePocketReply({notesDb:env.BOB_NOTES,classId,noteId,studentId:note.student,teacherId:authorized.teacherId,replyId,text,now});
    return saved?json(200,{ok:true,noteId,requestId}):json(409,{error:"reply-conflict"});
  }
  return json(404, { error: "not-found" });
}

export async function cleanupTeacherPocketAccess(db, now=Date.now()) {
  const result=await db.prepare(`DELETE FROM teacher_pocket_access WHERE code_hash IN (
    SELECT code_hash FROM teacher_pocket_access WHERE
      (consumed_at IS NULL AND code_expires_at<=?1) OR
      (consumed_at IS NOT NULL AND access_expires_at<=?1)
    LIMIT 500)`).bind(now).run();
  return Number(result.meta?.changes || 0);
}
