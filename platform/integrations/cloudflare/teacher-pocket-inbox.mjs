// Reads the existing Bobiscool bob_notes/bob_replies tables. No writes,
// new inbox, student credentials, roster exports, or automatic messages.
export const INBOX_SCOPE = "classes:read inbox:read";
export const INBOX_LIMIT = 20;
const hour = 3_600_000;
const moods = new Set(["Excited","Happy","Okay","Worried","Sad","Angry"]);

export function studentShortLabel(value) {
  const parts = String(value || "").trim().split(/\s+/u).filter(Boolean);
  if (!parts.length || !/^[\p{L}][\p{L}\p{M}'’\-]*$/u.test(parts[0])) return "Student";
  const last = parts.length > 1 ? parts.at(-1).match(/^\p{L}/u)?.[0] : null;
  return parts[0].slice(0,40) + (last ? " " + last.toUpperCase() + "." : "");
}
const primary = db => typeof db.withSession === "function" ? db.withSession("first-primary") : db;
const bounded = value => String(value || "").slice(0,400);

export async function readPocketInbox({ notesDb, classId, authorizedStudents, now }) {
  const db = primary(notesDb);
  // Retrieve only the requested class's highest-priority recent threads,
  // up to 20, and their latest 3 teacher replies. Roster validation is
  // performed by the caller again, immediately before returning data.
  const { results = [] } = await db.prepare(`WITH selected AS (
    SELECT id, student, created, mood, note, priority, automatic, reviewed
      FROM bob_notes WHERE classroom=?1
      ORDER BY COALESCE(reviewed,0) ASC, priority DESC, created DESC, id ASC LIMIT 20
    ), replies AS (
      SELECT r.parent,r.answer,r.sent,r.id,
        ROW_NUMBER() OVER(PARTITION BY r.parent ORDER BY r.sent DESC,r.id DESC) AS rank,
        MIN(r.sent) OVER(PARTITION BY r.parent) AS first_sent
      FROM bob_replies r JOIN selected n ON n.id=r.parent
    )
    SELECT n.*, r.answer, r.sent, r.first_sent FROM selected n
    LEFT JOIN replies r ON n.id=r.parent AND r.rank<=3
    ORDER BY COALESCE(n.reviewed,0), n.priority DESC,n.created DESC,n.id,r.sent,r.id`).bind(classId).all();
  const notes = new Map();
  for (const row of results) {
    if (!authorizedStudents.has(row.student)) continue;
    if (!notes.has(row.id)) {
      const replies = [];
      if (row.automatic && now >= row.created + hour && (row.first_sent == null || row.first_sent > row.created + hour)) {
        replies.push({ source:"Bob (automatic)", text:bounded(row.automatic), at:row.created+hour });
      }
      notes.set(row.id, { studentId:row.student, id:row.id, at:row.created, mood:moods.has(row.mood)?row.mood:"", text:bounded(row.note),
        priority:[0,1,2].includes(row.priority)?row.priority:1, reviewed:!!row.reviewed, replies });
    }
    if (row.answer) notes.get(row.id).replies.push({source:"Teacher",text:bounded(row.answer),at:row.sent});
  }
  return [...notes.values()].map(note => ({...note,replies:note.replies.sort((a,b)=>a.at-b.at)}));
}
