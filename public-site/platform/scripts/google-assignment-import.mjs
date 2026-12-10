import { googleAssignmentUrl } from "./evidence-foundation.mjs";

export function matchGoogleAssignmentImport(value, roster) {
  let source;
  try { source = JSON.parse(value); } catch { return { error: "Paste the export text from Student Copies." }; }
  if (source?.version !== 1 || typeof source.title !== "string" || !source.title.trim() ||
      source.title.trim().length > 100 || !Array.isArray(source.rows) || !source.rows.length || source.rows.length > 250) {
    return { error: "This export is empty or has an invalid assignment title or roster size." };
  }
  const normalize = (name) => typeof name === "string" ? name.trim().replace(/\s+/g, " ").toLowerCase() : "";
  const urls = new Set();
  const students = new Set();
  const matches = [];
  const issues = [];
  for (const row of source.rows) {
    const name = typeof row?.name === "string" ? row.name.trim().slice(0, 120) : "";
    const candidates = roster.filter((student) => name && normalize(student.name) === normalize(name));
    if (candidates.length !== 1) {
      issues.push({ name, message: candidates.length ? "More than one roster match." : "No match in this class." });
      continue;
    }
    const student = candidates[0];
    const url = googleAssignmentUrl(row.url);
    const key = url.split("?")[0];
    if (!url || urls.has(key) || students.has(student.id)) {
      return { error: "The export contains an invalid link, a repeated file, or a repeated student in this class." };
    }
    urls.add(key);
    students.add(student.id);
    matches.push({ studentId: student.id, name: student.name, url });
  }
  return { title: source.title.trim(), matches, issues };
}
