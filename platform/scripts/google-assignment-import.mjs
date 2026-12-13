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

// Drive's copy shortcut supplies link text and href in HTML. It may also
// arrive as Markdown when a teacher copies a list from another application.
export function driveAssignmentPasteText(plain, links) {
  if (!links.length || /\]\(https:\/\//.test(plain) || /^\s*\{/.test(plain)) return plain;
  return links.map(({ name, url }) => `[${name.replace(/[\r\n]/g, " ").replaceAll("]", "")}](${url})`).join("\n");
}

function copiedGoogleFileUrl(value, type) {
  const direct = googleAssignmentUrl(value);
  if (direct) return direct;
  if (!["document", "presentation"].includes(type)) return "";
  try {
    const link = new URL(value);
    if (link.origin !== "https://drive.google.com" || link.pathname !== "/open" || link.username || link.password) return "";
    const id = link.searchParams.get("id");
    if (!id || !/^[\w-]{1,150}$/.test(id)) return "";
    const resourceKey = link.searchParams.get("resourcekey");
    const query = resourceKey ? `?resourcekey=${encodeURIComponent(resourceKey)}` : "";
    return googleAssignmentUrl(`https://docs.google.com/${type}/d/${id}/edit${query}`);
  } catch { return ""; }
}

function driveRosterMatch(name, roster) {
  const exact = roster.filter((student) => student.name === name);
  if (exact.length) return exact.length === 1 ? exact[0].id : "";
  const fullName = /^(\S+) (?:.* )?(\p{L})[\p{L}\p{M}'’–-]+$/u.exec(name);
  if (!fullName) return "";
  const [, firstName, initial] = fullName;
  const candidates = roster.filter((student) => {
    const words = student.name.split(" ");
    return words.length > 1 && words[0] === firstName && words.at(-1).startsWith(initial);
  });
  const [candidate] = candidates;
  return candidates.length === 1 && /^\p{L}\.?$/u.test(candidate.name.split(" ").at(-1)) ? candidate.id : "";
}

export function matchDriveAssignmentPaste(input, roster, type) {
  if (input.length > 200000) return { error: "Paste up to 250 file links at a time." };
  const links = [...input.matchAll(/\[([^\]\r\n]+)\]\((https:\/\/[^\s)]+)\)/g)];
  if (links.length > 250) return { error: "Paste up to 250 file links at a time." };
  if (!links.length) return { error: "Copy the selected files in Drive using Ctrl+C or ⌘C so the filenames come with the links." };

  const normalize = (name) => name.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
  const normalizedRoster = roster.map(({ id, name }) => ({ id, name: normalize(name) }));
  const seen = new Set();
  const files = [];
  const issues = [];
  for (const [, name, rawUrl] of links) {
    const url = copiedGoogleFileUrl(rawUrl.replaceAll("\\&", "&"), type);
    const copy = /^copy of\s+/i.test(name);
    const base = name.replace(/^copy of\s+/i, "").replace(/^\d+\s*/, "");
    const [studentName, ...titleParts] = base.split(/\s+[-–—]\s+/);
    if (!url || /\.(?:png|jpe?g|gif|webp|pdf|pptx?|docx?|zip|mp4|heic)$/i.test(name)) {
      issues.push({ name, message: "Skipped. Select Google Docs or Slides assignment files." });
      continue;
    }
    const key = url.split("?")[0];
    if (seen.has(key)) continue;
    seen.add(key);
    const studentId = driveRosterMatch(normalize(studentName), normalizedRoster);
    files.push({ name, url, copy, studentId, title: titleParts.join(" - ") });
  }
  if (!files.length) return { error: "No Google assignment files found. Check the file type and your Drive selection." };

  const rows = roster.map((student) => {
    const candidates = files.filter((file) => file.studentId === student.id && !file.copy);
    return { ...student, file: candidates.length === 1 ? candidates[0] : null };
  });
  const titles = new Set(rows.map(({ file }) => file?.title).filter(Boolean));
  const title = titles.size === 1 ? [...titles][0].slice(0, 100) : "";
  return { rows, files, issues, title };
}
