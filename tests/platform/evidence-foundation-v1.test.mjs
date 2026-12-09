import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createEvidenceFoundation, EVIDENCE_TYPES, PILOT_EVIDENCE } from "../../platform/scripts/evidence-foundation.mjs";

const app = readFileSync(new URL("../../platform/scripts/platform-app.mjs", import.meta.url), "utf8");

test("foundation exposes all pilot evidence choices and an evidence log", () => {
  for (const label of ["Photo", "Screenshot", "Video", "Reflection", "More Evidence", "Open Evidence Log"]) {
    assert.match(app, new RegExp(label));
  }
  assert.match(app, /Current activity/);
  assert.match(app, /data-evidence-preview/);
  assert.match(app, /Retake/);
  assert.match(app, /Evidence saved to your pilot timeline/);
});

test("fictional timeline and local-only boundary are explicit", () => {
  assert.ok(PILOT_EVIDENCE.length >= 3);
  assert.match(app, /Fictional pilot data/);
  assert.match(app, /Photo and Screenshot use the teacher-owned Drive when the local pilot service is running/);
  assert.match(app, /all other evidence remains in this browser session/);
  assert.match(app, /Launch Evidence to Students/);
});

test("store validates evidence and prepends session saves", () => {
  const store = createEvidenceFoundation();
  assert.equal(store.save({ type: EVIDENCE_TYPES.PHOTO, detail: "" }).ok, false);
  const result = store.save({ type: EVIDENCE_TYPES.REFLECTION, title: "Test", activity: "Bridge", detail: "I changed the base." });
  assert.equal(result.ok, true);
  assert.equal(store.timeline()[0].activity, "Bridge");
});

test("weekly evidence persists for its student and class, and resets on Monday", () => {
  const storage = () => {
    const items = new Map();
    return { getItem: (key) => items.get(key), setItem: (key, value) => items.set(key, value) };
  };
  const scope = { classId: "room-a", studentId: "student-a" };
  const weeklyStorage = storage();
  let time = new Date(2026, 11, 6, 23, 59).getTime();
  const options = {
    weeklyStorage,
    now: () => time,
    startOfWeek(value) {
      const date = new Date(value);
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
      return date.getTime();
    },
  };
  const store = createEvidenceFoundation({ ...options, storage: storage() });
  assert.deepEqual(store.currentWeek(scope), []);
  const thumbnail = "data:image/jpeg;base64,abcd";
  store.save({ type: EVIDENCE_TYPES.PHOTO, title: "Bridge", detail: "bridge.jpg", scope, thumbnail });
  assert.equal(store.currentWeek(scope)[0].thumbnail, thumbnail);
  assert.equal(store.timeline({ ...scope, studentId: "student-b" }).some((item) => item.title === "Bridge"), false);
  const reopened = createEvidenceFoundation({ ...options, storage: storage() });
  assert.equal(reopened.currentWeek(scope)[0].thumbnail, thumbnail);
  assert.deepEqual(reopened.currentWeek({ ...scope, classId: "room-b" }), []);
  assert.deepEqual(reopened.currentWeek({ ...scope, studentId: "student-b" }), []);
  time = new Date(2026, 11, 7).getTime();
  assert.deepEqual(store.currentWeek(scope), []);
  assert.deepEqual(reopened.currentWeek(scope), []);
});


test("evidence folders use Eastern Mondays and retain prior school years", async () => {
  const { evidenceWeekFolders } = await import("../../platform/scripts/evidence-foundation.mjs");
  const first = Date.UTC(2026, 11, 7, 13);
  const items = [
    { id: "new", savedAt: Date.UTC(2026, 11, 21, 16), yearFirstSavedAt: first },
    { id: "old", savedAt: Date.UTC(2026, 5, 12, 15) },
  ];
  const folders = evidenceWeekFolders(items, Date.UTC(2026, 11, 22));
  assert.equal(folders[0].weeks[0].label, "Week 3 of Dec. 21, 2026");
  assert.equal(folders[1].label, "2025-2026");
  assert.equal(folders[1].current, false);
  assert.equal(evidenceWeekFolders([{ savedAt: first }], first)[0].weeks[0].label, "Week 1 of Dec. 7, 2026");
  assert.match(evidenceWeekFolders([{ savedAt: Date.UTC(2026, 11, 7, 2) }], first)[0].weeks[0].label, /Nov\. 30/);
});
