export const EVIDENCE_TYPES = Object.freeze({
  PHOTO: "Photo",
  SCREENSHOT: "Screenshot",
  VIDEO: "Video",
  REFLECTION: "Reflection",
  MORE: "More Evidence",
  SLIDES: "Google Slides",
  LINK: "Project Link",
});

export function evidenceProjectUrl(value, type) {
  const url = String(value ?? "").trim();
  if (url.length > 2000 || /[\s\u0000-\u001f\u007f]/.test(url)) return "";
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password) return "";
    if (type === EVIDENCE_TYPES.SLIDES && (parsed.origin !== "https://docs.google.com" ||
        !/^\/presentation\/d\/[A-Za-z0-9_-]+(?:\/|$)/.test(parsed.pathname))) return "";
    return url;
  } catch { return ""; }
}

export function googleAssignmentUrl(value) {
  const url = evidenceProjectUrl(value);
  if (!url) return "";
  const parsed = new URL(url);
  if (parsed.origin !== "https://docs.google.com") return "";
  const match = parsed.pathname.match(/^\/(document|presentation|spreadsheets|drawings|videos)\/(?:u\/\d+\/)?d\/([\w-]{1,150})(?:\/(?:edit|view|preview))?\/?$/);
  if (!match) return "";
  const resourceKey = parsed.searchParams.get("resourcekey");
  const query = resourceKey && /^[\w-]{1,150}$/.test(resourceKey) ? "?resourcekey=" + encodeURIComponent(resourceKey) : "";
  return `https://docs.google.com/${match[1]}/d/${match[2]}/edit${query}`;
}

export const PILOT_ACTIVITY = "No activity set";

export const PILOT_EVIDENCE = Object.freeze([
  { id: "pilot-3", type: "Reflection", title: "What changed after testing", activity: PILOT_ACTIVITY, time: "Today, 10:42 AM", detail: "I added triangle braces because the middle bent during our first test." },
  { id: "pilot-2", type: "Photo", title: "Second bridge test", activity: PILOT_ACTIVITY, time: "Today, 10:31 AM", detail: "Fictional pilot photo · 1 image" },
  { id: "pilot-1", type: "Screenshot", title: "First bridge plan", activity: PILOT_ACTIVITY, time: "Yesterday, 2:18 PM", detail: "Fictional pilot screenshot · 1 image" },
]);

export const PILOT_TEACHER_EVIDENCE = Object.freeze([
  { id: "teacher-pilot-1", student: "Avery M.", type: "Photo", title: "Bridge load test", activity: PILOT_ACTIVITY, time: "Today, 10:48 AM", detail: "Fictional preview: the bridge is shown holding eight classroom weights." },
  { id: "teacher-pilot-2", student: "Jordan R.", type: "Reflection", title: "Why I changed the supports", activity: PILOT_ACTIVITY, time: "Today, 10:42 AM", detail: "I made the base wider after the first test tipped to one side." },
  { id: "teacher-pilot-3", student: "Mia S.", type: "Screenshot", title: "Revised bridge plan", activity: PILOT_ACTIVITY, time: "Today, 10:35 AM", detail: "Fictional preview: a labeled plan with two added triangle braces." },
  { id: "teacher-pilot-4", student: "Noah T.", type: "Video", title: "Second test", activity: PILOT_ACTIVITY, time: "Today, 10:29 AM", detail: "Fictional preview: a 12-second video placeholder describing the second test." },
]);

const schoolDate = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York", year: "numeric", month: "numeric", day: "numeric",
});
const weekDate = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" });
const weekMillis = 7 * 86400000;

function schoolCalendarDate(time) {
  const parts = Object.fromEntries(schoolDate.formatToParts(time).map(({ type, value }) => [type, Number(value)]));
  return new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
}

function evidenceMonday(date) {
  date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
  return date.getTime();
}

function schoolYearStart(date) {
  return date.getUTCFullYear() - Number(date.getUTCMonth() < 6);
}

export function evidenceWeekFolders(items, time = Date.now()) {
  const currentYear = schoolYearStart(schoolCalendarDate(time));
  const years = new Map();
  for (const item of [...items].sort((a, b) => b.savedAt - a.savedAt)) {
    if (!Number.isFinite(item.savedAt)) continue;
    const day = schoolCalendarDate(item.savedAt);
    const year = schoolYearStart(day);
    const monday = evidenceMonday(day);
    if (!years.has(year)) years.set(year, new Map());
    const weeks = years.get(year);
    if (!weeks.has(monday)) weeks.set(monday, []);
    weeks.get(monday).push(item);
  }
  return [...years].map(([year, weeks]) => {
    let firstMonday = [...weeks.keys()].at(-1);
    for (const items of weeks.values()) {
      for (const { yearFirstSavedAt } of items) {
        if (Number.isFinite(yearFirstSavedAt)) firstMonday = Math.min(firstMonday, evidenceMonday(schoolCalendarDate(yearFirstSavedAt)));
      }
    }
    return {
      label: `${year}-${year + 1}`, current: year === currentYear,
      weeks: [...weeks].map(([monday, items]) => ({
        monday, items,
        label: `Week ${(monday - firstMonday) / weekMillis + 1} of ${weekDate.format(monday).replace(/^([A-Za-z]{3})(?= )/, "$1.")}`,
      })),
    };
  });
}

export function createEvidenceFoundation({ storage, weeklyStorage, startOfWeek, now = Date.now } = {}) {
  const key = "thinkamigbob.evidence-foundation.v1";
  let sessionItems = [];
  const sessionThumbnails = new Map();

  function readSaved() {
    if (!storage) return sessionItems;
    try {
      const value = JSON.parse(storage.getItem(key) || "[]");
      return Array.isArray(value) ? value : [];
    } catch {
      return [];
    }
  }

  function writeSaved(items) {
    sessionItems = items;
    if (!storage) return true;
    try {
      storage.setItem(key, JSON.stringify(items));
      return true;
    } catch {
      return false;
    }
  }

  function studentKey({ classId, studentId } = {}) {
    return classId && studentId ? JSON.stringify([classId, studentId]) : null;
  }

  function currentWeek(scope, time = now()) {
    const owner = studentKey(scope);
    if (!owner || !startOfWeek) return [];
    const week = startOfWeek(time);
    let persisted = [];
    try {
      const saved = JSON.parse(weeklyStorage?.getItem(`${key}.week.${owner}`) || "null");
      if (saved?.week === week && Array.isArray(saved.items)) persisted = saved.items;
    } catch {}
    const items = new Map(persisted.map((item) => [item.id, item]));
    for (const item of readSaved()) {
      if (item.owner === owner && item.savedAt >= week && item.savedAt <= time) {
        items.set(item.id, items.get(item.id) || { ...item, thumbnail: sessionThumbnails.get(item.id) });
      }
    }
    return [...items.values()].sort((left, right) => right.savedAt - left.savedAt);
  }

  return Object.freeze({
    timeline(scope) {
      const owner = studentKey(scope);
      return [...readSaved().filter((item) => (item.owner ?? null) === owner), ...PILOT_EVIDENCE];
    },
    currentWeek,
    rename(scope, id, title) {
      const owner = studentKey(scope);
      const items = readSaved();
      const item = items.find((entry) => entry.owner === owner && entry.id === id);
      if (!item || ![EVIDENCE_TYPES.PHOTO, EVIDENCE_TYPES.VIDEO].includes(item.type)) return false;
      item.title = title;
      if (!writeSaved(items)) return false;
      if (owner && startOfWeek && weeklyStorage) {
        const keyName = `${key}.week.${owner}`;
        try {
          const week = JSON.parse(weeklyStorage.getItem(keyName) || "null");
          const cached = week?.items?.find((entry) => entry.id === id);
          if (cached) { cached.title = title; weeklyStorage.setItem(keyName, JSON.stringify(week)); }
        } catch {}
      }
      return true;
    },
    save({ type, title, activity, detail, scope, thumbnail }) {
      if (!Object.values(EVIDENCE_TYPES).includes(type) || !String(detail || "").trim()) {
        return { ok: false, reason: "missing-evidence" };
      }
      const savedAt = now();
      const owner = studentKey(scope);
      const item = {
        id: `session-${savedAt}-${Math.random().toString(36).slice(2)}`,
        savedAt,
        owner,
        type,
        title: String(title || type).trim(),
        activity: String(activity || PILOT_ACTIVITY).trim(),
        time: "Saved just now",
        detail: String(detail).trim(),
      };
      if (!writeSaved([item, ...readSaved()])) return { ok: false, reason: "storage-unavailable" };
      if (owner && thumbnail) sessionThumbnails.set(item.id, thumbnail);
      if (owner && startOfWeek && weeklyStorage) {
        const items = currentWeek(scope, savedAt).map((entry) => {
          if (entry.id !== item.id) return entry;
          return { id: item.id, type, title: item.title, activity: item.activity, savedAt, thumbnail,
            ...([EVIDENCE_TYPES.SLIDES, EVIDENCE_TYPES.LINK].includes(type) ? { projectUrl: evidenceProjectUrl(item.detail, type) } : {}),
          };
        });
        try {
          weeklyStorage.setItem(`${key}.week.${owner}`, JSON.stringify({ week: startOfWeek(savedAt), items }));
        } catch {
          // The session log still contains the evidence entry when local storage is full.
        }
      }
      return { ok: true, item };
    },
  });
}
