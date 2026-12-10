import { resolveClassroomTools } from "../../platform/scripts/classroom-tools.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { studentEvidenceMedia } from "../../platform/integrations/cloudflare/student-evidence-media.mjs";
import { classroomMissionWorkspace } from "../../platform/integrations/cloudflare/classroom-mission-workspace.mjs";
import { CAPTAINS_LOG_WEEKDAYS, CAPTAINS_LOG_PRESET_PROMPTS } from "../../platform/scripts/weekly-reflections.mjs";

test("mission settings, evidence, and Captain’s Log progress stay within verified classrooms", async () => {
  const sql = new DatabaseSync(":memory:");
  try {
    sql.exec(`CREATE TABLE platform_class_entry (class_id TEXT PRIMARY KEY, status TEXT);
      CREATE TABLE platform_student_entries (student_id TEXT PRIMARY KEY, class_id TEXT, display_label TEXT, status TEXT);
      INSERT INTO platform_class_entry VALUES ('one', 'active'), ('two', 'active');
      INSERT INTO platform_student_entries VALUES ('amy', 'one', 'Amy', 'active'), ('bo', 'one', 'Bo', 'active'), ('cy', 'two', 'Cy', 'active');`);
    sql.exec(readFileSync(new URL("../../platform/integrations/cloudflare/auth-migrations/0009_classroom_mission_workspace.sql", import.meta.url), "utf8"));
    sql.exec(readFileSync(new URL("../../platform/integrations/cloudflare/auth-migrations/0014_classroom_google_assignments.sql", import.meta.url), "utf8"));
    const db = {
      prepare(statement) {
        const prepared = sql.prepare(statement);
        return { bind(...values) {
          const args = Object.fromEntries(values.map((value, index) => [String(index + 1), value]));
          return {
            first: async () => prepared.get(args),
            all: async () => ({ results: prepared.all(args) }),
            run: async () => ({ meta: prepared.run(args) }),
          };
        } };
      },
    };
    const owner = { role: "teacher", id: "owner" }, other = { role: "teacher", id: "other" };
    const amy = { role: "student", id: "amy", classId: "one" }, cy = { role: "student", id: "cy", classId: "two" };
    const now = Date.UTC(2026, 11, 7, 13);
    const repository = { teacherOwnsClass: async ({ teacherId, classId }) => teacherId === "owner" && classId === "one" };
    const request = (session, query = {}, input = null) => classroomMissionWorkspace({
      db, repository, session, method: input ? "POST" : "GET", query: new URLSearchParams(query), input, now,
    });
    const days = Object.fromEntries(CAPTAINS_LOG_WEEKDAYS.map((day, index) => [day, {
      enabled: index === 0, assignment: day, promptId: CAPTAINS_LOG_PRESET_PROMPTS[index].id, prompt: CAPTAINS_LOG_PRESET_PROMPTS[index].prompt,
    }]));
    await request(owner, {}, { classId: "one", settings: { activity: "Paper tower", tools: ["dance"], plan: { week: 1, days, required: 1 }, activeWeek: 1 } });
    await request(owner, {}, { classId: "one", settings: { goals: ["I can test my design."], sidePaths: ["build/toy-theater", "unknown/item", "build/toy-theater"] } });
    await request(owner, {}, { classId: "one", settings: { classroomTools: { defaults: { timer: true, reflection: true } } } });
    await request(owner, {}, { classId: "one", settings: { classroomTools: { today: { date: "2026-12-07", tools: { extras: true } } } } });
    await request(owner, {}, { classId: "one", settings: {
      lessonOrder: ["direction-2", "direction-1", "direction-2", "bad id"],
      starredLessonSteps: ["direction-2"], machinesStart: "after-starred", sidePathsStart: "teacher-signal",
    } });
    await assert.rejects(() => request(owner, {}, { classId: "one", settings: { machinesStart: "invalid" } }), { status: 400 });
    const studentView = await request(amy, { classId: "two" });
    assert.deepEqual(studentView.settings.lessonOrder, ["direction-2", "direction-1"]);
    assert.deepEqual(studentView.settings.starredLessonSteps, ["direction-2"]);
    assert.equal(studentView.settings.machinesStart, "after-starred");
    assert.equal(studentView.settings.sidePathsStart, "teacher-signal");
    const todayTools = resolveClassroomTools(studentView.settings.classroomTools, "2026-12-07");
    const tomorrowTools = resolveClassroomTools(studentView.settings.classroomTools, "2026-12-08");
    assert.equal(todayTools.extras, true);
    assert.equal(todayTools.reflection, false);
    assert.equal(tomorrowTools.extras, false);
    assert.equal(tomorrowTools.reflection, true);
    assert.equal(tomorrowTools.timer, true);
    assert.equal(studentView.settings.activity, "Paper tower");
    assert.deepEqual(studentView.settings.tools, ["dance"]);
    assert.deepEqual(studentView.settings.goals, ["I can test my design."]);
    assert.deepEqual(studentView.settings.sidePaths, ["build/toy-theater"]);
    await request(owner, {}, { classId: "one", settings: { sidePaths: [] } });
    assert.deepEqual((await request(amy)).settings.sidePaths, []);
    assert.deepEqual((await request(cy, { classId: "one" })).settings, {});
    await assert.rejects(() => request(other, { classId: "one" }), { status: 403 });
    await assert.rejects(() => request(null, { classId: "one" }), { status: 401 });
    const evidence = { id: "capture-1", classId: "two", kind: "evidence", type: "Photo", title: "Tower photo", thumbnail: "data:image/jpeg;base64,YQ==" };
    await request(amy, {}, evidence);
    await request(amy, {}, evidence);
    await request(amy, {}, { id: "log-1", kind: "captains-log", prompt: days.Monday.prompt, response: { promptId: days.Monday.promptId, explanation: "I changed the base so it stands up." } });
    sql.exec(`INSERT INTO platform_mission_work VALUES ('two', 'amy', 'prior-photo', 'evidence',
      ${Date.UTC(2026, 5, 12, 18)}, '{"title":"Old label","type":"Photo"}')`);
    const archive = await request(amy, { kind: "evidence" });
    assert.deepEqual(archive.entries.map(({ id }) => id), ["capture-1", "prior-photo"]);
    assert.deepEqual((await request(amy, { kind: "evidence", ...archive.next })).entries, []);
    assert.deepEqual((await request(cy, { kind: "evidence" })).entries, []);
    const rename = { kind: "rename-evidence", id: "prior-photo", evidenceClassId: "two", title: "Tower model" };
    await assert.rejects(() => request(cy, {}, rename), { status: 404 });
    await request(amy, {}, rename);
    assert.equal((await request(amy, { kind: "evidence" })).entries[1].title, "Tower model");
    const objects = new Map();
    const bucket = {
      async put(key, body, { httpMetadata }) {
        const bytes = await new Response(body).arrayBuffer();
        objects.set(key, { bytes, httpMetadata });
      },
      async get(key) {
        const object = objects.get(key);
        return object && { body: object.bytes, size: object.bytes.byteLength, httpMetadata: object.httpMetadata };
      },
    };
    const mediaRequest = (session, id, init) => studentEvidenceMedia({
      db, bucket, session, request: new Request(`https://internal.test/evidence-media?id=${id}`, init),
    });
    assert.equal((await mediaRequest(amy, "capture-1", {
      method: "PUT", headers: { "content-type": "image/png", "content-length": "3" }, body: "abc",
    })).status, 204);
    assert.equal((await mediaRequest(cy, "capture-1")).status, 404);
    sql.exec("UPDATE platform_student_entries SET class_id = 'two' WHERE student_id = 'amy'");
    const movedAmy = { ...amy, classId: "two" };
    assert.equal(await (await mediaRequest(movedAmy, "capture-1")).text(), "abc");
    assert.equal((await request(movedAmy, { kind: "evidence" })).entries[0].mediaSaved, true);
    sql.exec("UPDATE platform_student_entries SET class_id = 'one' WHERE student_id = 'amy'");
    const inbox = await request(owner, { classId: "one", since: now - 1000 });
    assert.equal(inbox.work.length, 1);
    assert.equal(inbox.work[0].student, "Amy");
    assert.deepEqual(inbox.progress.map(({ completed }) => completed), [1, 0]);
    const detail = await request(owner, { classId: "one", studentId: "amy", entryId: "capture-1" });
    assert.equal(detail.entry.thumbnail, evidence.thumbnail);
    const logInbox = await request(owner, { classId: "one", kind: "captains-log" });
    assert.equal(logInbox.work.length, 1);
    assert.equal((await request(amy, { studentId: "amy", entryId: "capture-1" })).entry, undefined);
    assert.equal((await request(cy)).logs.length, 0);
    await assert.rejects(() => request(amy, {}, { id: "bad", kind: "evidence", type: "Google Slides", title: "Slides", slidesUrl: "https://example.com/" }), { status: 400 });
    const projectUrl = "https://docs.google.com/spreadsheets/d/design/edit";
    const link = { kind: "evidence", id: "project-1", type: "Project Link", title: "Design data", projectUrl };
    await assert.rejects(() => request(amy, {}, { ...link, projectUrl: "javascript:alert(1)" }), { status: 400 });
    await request(amy, {}, link);
    assert.equal((await request(owner, { studentId: "amy", entryId: "project-1", classId: "one" })).entry.projectUrl, projectUrl);
    assert.ok((await request(amy, { kind: "evidence" })).entries.some((entry) => entry.projectUrl === projectUrl));
    await request(amy, {}, { kind: "evidence", id: "clip-1", type: "Video", title: "Tower test" });
    assert.equal((await mediaRequest(amy, "clip-1", {
      method: "PUT", headers: { "content-type": "video/webm", "content-length": "3" }, body: "vid",
    })).status, 204);
    const teacherVideo = (session, classId, studentId, method = "GET") => studentEvidenceMedia({
      db, bucket, repository, session,
      request: new Request(`https://internal.test/evidence-media?id=clip-1&classId=${classId}&studentId=${studentId}`, { method }),
    });
    assert.equal(await (await teacherVideo(owner, "one", "amy")).text(), "vid");
    assert.equal((await teacherVideo(owner, "two", "amy")).status, 403);
    assert.equal((await teacherVideo(other, "one", "amy")).status, 403);
    assert.equal((await teacherVideo(owner, "one", "cy")).status, 404);
    assert.equal((await teacherVideo(owner, "one", "amy", "PUT")).status, 405);
    await request(amy, {}, { kind: "evidence", id: "file-1", type: "More Evidence", title: "Design file", fileName: "Tower design.pdf" });
    assert.equal((await mediaRequest(amy, "file-1", {
      method: "PUT", headers: { "content-type": "application/pdf", "content-length": "3" }, body: "PDF",
    })).status, 204);
    const attachment = await mediaRequest(amy, "file-1");
    assert.equal(attachment.headers.get("content-type"), "application/octet-stream");
    assert.match(attachment.headers.get("content-disposition"), /attachment;.*Tower%20design.pdf/);
    assert.equal(await attachment.text(), "PDF");
    assert.equal((await mediaRequest(cy, "file-1")).status, 404);
    const teacherAttachment = await studentEvidenceMedia({
      db, bucket, repository, session: owner,
      request: new Request("https://internal.test/evidence-media?id=file-1&classId=one&studentId=amy"),
    });
    assert.equal(await teacherAttachment.text(), "PDF");
    const assigned = {
      kind: "google-assignment", classId: "one", studentId: "amy", title: "Build plan",
      url: "https://docs.google.com/presentation/d/amy-copy/edit?resourcekey=keyA&usp=sharing",
    };
    await request(owner, {}, assigned);
    await request(owner, {}, assigned);
    await assert.rejects(() => request(owner, {}, { ...assigned, studentId: "bo" }), { status: 409 });
    await assert.rejects(() => request(owner, {}, { ...assigned, studentId: "cy" }), { status: 409 });
    await assert.rejects(() => request(other, {}, assigned), { status: 403 });
    assert.deepEqual((await request(cy, { kind: "google-assignments", classId: "one" })).assignments, []);
    const ownAssignments = await request(amy, { kind: "google-assignments" });
    assert.equal(ownAssignments.assignments.length, 1);
    assert.equal(ownAssignments.assignments[0].url, "https://docs.google.com/presentation/d/amy-copy/edit?resourcekey=keyA");
    assert.equal((await request(owner, { kind: "google-assignments", classId: "one" })).assignments[0].student, "Amy");
    const batch = { kind: "google-assignment-batch", classId: "one", title: "Engineering notes", rows: [
      { studentId: "amy", url: "https://docs.google.com/document/d/amy-notes/edit" },
      { studentId: "bo", url: "https://docs.google.com/document/d/bo-notes/edit" },
    ] };
    await assert.rejects(() => request(owner, {}, { ...batch, rows: [batch.rows[0], { ...batch.rows[1], studentId: "cy" }] }), { status: 409 });
    assert.equal((await request(amy, { kind: "google-assignments" })).assignments.length, 1);
    assert.equal((await request(owner, {}, batch)).assigned, 2);
    assert.equal((await request(owner, {}, batch)).assigned, 2);
    assert.equal((await request(amy, { kind: "google-assignments" })).assignments.length, 2);
    assert.equal((await request({ role: "student", classId: "one", id: "bo" }, { kind: "google-assignments" })).assignments.length, 1);
  } finally {
    sql.close();
  }
});
