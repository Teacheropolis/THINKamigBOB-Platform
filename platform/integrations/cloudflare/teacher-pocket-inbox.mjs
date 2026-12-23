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

export async function readPocketInbox({ notesDb, classId, authorizedStudents, now, priorityOnly = false }) {
  const db = primary(notesDb);
  // Keep the latest 20 student messages in sent-time order, including
  // reviewed messages. Priority-only mode separately retrieves unanswered
  // urgent messages even if they are older than the main feed. Roster validation is
  // performed by the caller again, immediately before returning data.
  const { results = [] } = await db.prepare(`WITH selected AS (
    SELECT id, student, created, mood, note, priority, automatic, reviewed
      FROM bob_notes WHERE classroom=?1
        AND (?2=0 OR (priority=2 AND COALESCE(reviewed,0)=0))
      ORDER BY created DESC, id ASC LIMIT 20
    ), replies AS (
      SELECT r.parent,r.answer,r.sent,r.id,
        ROW_NUMBER() OVER(PARTITION BY r.parent ORDER BY r.sent DESC,r.id DESC) AS rank,
        MIN(r.sent) OVER(PARTITION BY r.parent) AS first_sent
      FROM bob_replies r JOIN selected n ON n.id=r.parent
    )
    SELECT n.*, r.answer, r.sent, r.first_sent FROM selected n
    LEFT JOIN replies r ON n.id=r.parent AND r.rank<=3
    ORDER BY n.created DESC,n.id,r.sent,r.id`).bind(classId,priorityOnly?1:0).all();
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

export const REPLY_SCOPE = "classes:read inbox:read inbox:reply";
export async function findPocketNote(notesDb,classId,noteId) {
  return primary(notesDb).prepare("SELECT id, student FROM bob_notes WHERE classroom=?1 AND id=?2").bind(classId,noteId).first();
}

// Existing Bobiscool reply rows are the source of truth. Use an idempotent
// deterministic reply ID, scoped to teacher/class/note/client request.
// The authorization worker verifies current membership immediately before
// this batch. Cross-database revocation cannot be atomic; staging pilot only.
export async function writePocketReply({notesDb,classId,noteId,studentId,teacherId,replyId,text,now}) {
  const db=primary(notesDb);
  await db.batch([
    db.prepare(`INSERT INTO bob_replies(id,parent,sent,teacher,answer)
      SELECT ?1,id,?2,?3,?4 FROM bob_notes WHERE id=?5 AND classroom=?6 AND student=?7
      ON CONFLICT(id) DO NOTHING`).bind(replyId,now,teacherId,text,noteId,classId,studentId),
    db.prepare(`UPDATE bob_notes SET reviewed=1 WHERE id=?1 AND classroom=?2 AND student=?3
      AND EXISTS (SELECT 1 FROM bob_replies WHERE id=?4 AND parent=?1 AND teacher=?5 AND answer=?6)`)
      .bind(noteId,classId,studentId,replyId,teacherId,text)
  ]);
  const saved=await db.prepare(`SELECT r.parent,r.teacher,r.answer FROM bob_replies r
    JOIN bob_notes n ON n.id=r.parent WHERE r.id=?1 AND n.classroom=?2 AND n.student=?3`).bind(replyId,classId,studentId).first();
  if(!saved || saved.parent!==noteId || saved.teacher!==teacherId || saved.answer!==text) return false;
  return true;
}
