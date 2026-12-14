import assert from "node:assert/strict";
import test from "node:test";
import { changes, mergeChoices, copiedStepId } from "../../platform/scripts/class-changes.mjs";

test("copy keeps explicit removals but skips unchanged values", () => {
  const before = { enabled: true, muted: false, days: ["Friday"], name: "Intro", keep: [1] };
  assert.deepEqual(changes(before, { enabled: false, days: [], name: "", keep: [1] }), {
    enabled: false, days: [], name: "",
  });
});

test("changing activities leaves unrelated destination choices intact", () => {
  assert.deepEqual(mergeChoices(["a", "b"], ["b", "c"], ["a", "d"]), ["d", "c"]);
  assert.deepEqual(mergeChoices(["a", "b"], [], ["b", "d"]), ["d"]);
});

test("lesson copy IDs distinguish destinations and source steps and survive edits", async () => {
  const id = await copiedStepId("second", "bridge");
  assert.equal(id, await copiedStepId("second", "bridge"));
  assert.notEqual(id, await copiedStepId("third", "bridge"));
  assert.notEqual(id, await copiedStepId("second", "another-bridge"));
});

test("lesson release migration preserves earlier audit events and indexes", async () => {
  const { DatabaseSync } = await import("node:sqlite");
  const { readFileSync } = await import("node:fs");
  const db = new DatabaseSync(":memory:");
  const migrate = file => db.exec(readFileSync(new URL("../../platform/integrations/cloudflare/auth-migrations/" + file, import.meta.url), "utf8"));
  try {
    migrate("0003_platform_audit.sql");
    db.exec("INSERT INTO platform_audit_events VALUES ('a','CLASSROOM_CREATED','teacher','owner','room','success',123)");
    const before = db.prepare("SELECT * FROM platform_audit_events").all();
    const indexes = () => db.prepare("PRAGMA index_list(platform_audit_events)").all().map(row => row.name).sort();
    const names = indexes();
    migrate("0019_lesson_release_audit.sql");
    assert.deepEqual(db.prepare("SELECT * FROM platform_audit_events").all(), before);
    assert.deepEqual(indexes(), names);
    db.exec("INSERT INTO platform_audit_events VALUES ('b','LESSON_STEP_RELEASED','teacher','owner','room','success',124)");
  } finally { db.close(); }
});
