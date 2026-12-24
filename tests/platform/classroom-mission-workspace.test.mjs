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
    sql.exec(readFileSync(new URL("../../platform/integrations/cloudflare/auth-migrations/0016_google_assignment_last_opened.sql", import.meta.url), "utf8"));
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
    const repository = { teacherOwnsClass: async ({ teacherId, classId }) => teacherId === "owner" && classId === "one",
      listReleasedLessonSteps: async ({classId}) => sql.prepare("SELECT step_id AS id,status,resources_json AS resources FROM platform_lesson_steps WHERE class_id=? AND status='released'").all(classId).map(row=>({...row,resources:JSON.parse(row.resources)}))
    };
    const request = (session, query = {}, input = null, requestTime = now) => classroomMissionWorkspace({
      db, repository, session, method: input ? "POST" : "GET", query: new URLSearchParams(query), input, now: requestTime,
    });
    sql.exec(readFileSync(new URL("../../platform/integrations/cloudflare/auth-migrations/0015_whiteboard_assignments.sql", import.meta.url), "utf8"));
    const template = { title: "My Build", objects: [] };
    sql.exec(readFileSync(new URL("../../platform/integrations/cloudflare/auth-migrations/0017_whiteboard_assignment_status.sql", import.meta.url), "utf8"));
    const templates = [template, { title: "How It Works", objects: [] }, { title: "What I’d Improve", objects: [] }];
    const { assignment: board } = await request(owner, {}, {
      kind: "whiteboard-assignments", classId: "one", title: "Bridge", pages: templates,
    });
    const pageQuery = { kind: "whiteboard-page", assignmentId: board.id, pageIndex: 0 };
    const galleryQuery = { kind: "whiteboard-gallery", classId: "one", assignmentId: board.id };
    assert.deepEqual((await request(amy, pageQuery)).page, template);
    const templateQuery = { kind: "whiteboard-template", classId: "one", assignmentId: board.id };
    assert.deepEqual((await request(owner, templateQuery)).board, { title: "Bridge", pages: templates });
    await assert.rejects(request(amy, templateQuery), { status: 403 });
    await assert.rejects(request(other, templateQuery), { status: 403 });
    await assert.rejects(request(cy, pageQuery), { status: 404 });
    await assert.rejects(request(amy, galleryQuery), { status: 403 });
    await assert.rejects(request(other, galleryQuery), { status: 403 });
    const save = { ...pageQuery, revision: 0, page: { ...template, title: "My beam bridge" }, studentId: "bo" };
    assert.equal((await request(amy, {}, save)).revision, 1);
    await assert.rejects(request(amy, {}, save), { status: 409 });
    assert.deepEqual((await request({ role: "student", id: "bo", classId: "one" }, pageQuery)).page, template);
    const bo = { role: "student", id: "bo", classId: "one" };
    for (const student of [amy, bo]) {
      for (const [pageIndex, page] of templates.entries()) {
        if (student === amy && pageIndex === 0) continue;
        const work = { ...page, objects: [{ type: "text", text: `${student.id} page ${pageIndex + 1}` }] };
        assert.equal((await request(student, {}, { ...save, pageIndex, page: work })).revision, 1);
        assert.deepEqual((await request(student, { ...pageQuery, pageIndex })).page, work);
      }
    }
    const gallery = await request(owner, galleryQuery);
    assert.deepEqual(gallery.students.map(({ name, saves }) => [name, saves.length]), [["Amy", 3], ["Bo", 3]]);
    assert.equal((await request(owner, { ...pageQuery, classId: "one", studentId: "amy" })).page.title, "My beam bridge");

    const statusChange = { kind: "whiteboard-assignment-status", classId: "one", assignmentId: board.id, status: "paused" };
    const studentAssignments = { kind: "whiteboard-assignments" };
    assert.equal((await request(amy, studentAssignments)).assignments[0].status, "active");
    await assert.rejects(request(amy, {}, statusChange), { status: 403 });
    await assert.rejects(request(other, {}, statusChange), { status: 403 });
    assert.equal((await request(owner, {}, statusChange)).status, "paused");
    assert.deepEqual((await request(amy, studentAssignments)).assignments, []);
    await assert.rejects(request(amy, pageQuery), { status: 403, message: "whiteboard-assignment-paused" });
    await assert.rejects(request(amy, {}, { ...save, revision: 1 }), { status: 403 });
    assert.equal((await request(owner, { ...studentAssignments, classId: "one" })).assignments[0].status, "paused");
    assert.equal((await request(owner, {}, { ...statusChange, status: "active" })).status, "active");
    assert.equal((await request(amy, pageQuery)).page.title, "My beam bridge");
    assert.equal((await request(owner, {}, { ...statusChange, status: "archived" })).status, "archived");
    await assert.rejects(request(owner, {}, { ...statusChange, status: "active" }), { status: 409 });
    await assert.rejects(request(amy, pageQuery), { status: 403, message: "whiteboard-assignment-archived" });
    assert.equal((await request(owner, galleryQuery)).students[0].saves.length, 3);
    assert.equal((await request(owner, { ...pageQuery, classId: "one", studentId: "amy" })).page.title, "My beam bridge");

    const backgroundId = "a".repeat(64);
    const pdfInput = { kind: "whiteboard-assignments", classId: "one", title: "PDF",
      pages: [{ ...template, backgroundId, objects: [{ type: "image", mediaId: backgroundId }] }] };
    await assert.rejects(request(owner, {}, pdfInput), { status: 503 });
    const { assignment: pdfBoard } = await classroomMissionWorkspace({
      db, repository, session: owner, method: "POST", input: pdfInput, now,
      bucket: { head: async (key) => key === `whiteboards/one/${backgroundId}.jpg` ? {} : null },
    });
    const pdfPageQuery = { ...pageQuery, assignmentId: pdfBoard.id };
    const { backgroundSrc, objects: [image] } = (await request(amy, pdfPageQuery)).page;
    assert.equal(image.src, backgroundSrc);
    assert.equal(image.mediaId, undefined);
    assert.match(backgroundSrc, /kind=whiteboard-background&classId=one&/);
    await request(amy, {}, { ...pdfPageQuery, revision: 0, page: { ...template, backgroundSrc: "https://example.com" } });
    assert.equal((await request(amy, pdfPageQuery)).page.backgroundSrc, backgroundSrc);
    await assert.rejects(request(cy, pdfPageQuery), { status: 404 });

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
    assert.equal(studentView.classroomControlsVersion,1);
    assert.equal((await request(owner, {classId:"one"})).classroomControlsVersion,1);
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
    sql.exec(readFileSync(new URL("../../platform/integrations/cloudflare/auth-migrations/0005_classroom_lesson_steps.sql", import.meta.url), "utf8"));
    sql.exec(`INSERT INTO platform_lesson_steps (step_id,class_id,teacher_id,title,directions,status,created_at,updated_at)
      VALUES ('bridge','one','owner','Bridge','Build a bridge','released',1,1),
             ('draft','one','owner','Draft','Not released','draft',1,1),
             ('other-step','two','other','Other','Other class','released',1,1)`);
    const catchup = { kind: "catch-up-work", classId: "one", studentId: "amy", activityId: "bridge", status: "pending" };
    assert.equal((await request(owner, {}, { classId: "one", settings: { thinkeryPriority: { order: "teacher-order", catchUpMode: "day", catchUpDate: "2026-12-21" } } })).classroomControlsVersion,1);
    await request(owner, {}, catchup);
    await request(owner, {}, { ...catchup, studentId: "bo" });
    assert.deepEqual((await request(amy)).settings.catchUpAssignments, { bridge: "pending" });
    assert.equal(Object.hasOwn((await request(amy)).settings, "catchUpWork"), false);
    assert.deepEqual((await request(owner,{classId:"one"})).settings.catchUpWork, {amy:{bridge:"pending"},bo:{bridge:"pending"}});
    await assert.rejects(request(amy, {}, { ...catchup, status: "complete" }), { status: 403 });
    await assert.rejects(request(other, {}, catchup), { status: 403 });
    await assert.rejects(request(owner, {}, { ...catchup, studentId: "cy" }), { status: 403 });
    await assert.rejects(request(owner, {}, { ...catchup, activityId: "draft" }), { status: 409 });
    await assert.rejects(request(owner, {}, { ...catchup, activityId: "other-step" }), { status: 409 });
    assert.equal(Object.hasOwn((await request(cy)).settings, "catchUpAssignments"), false);
    await request(owner, {}, { ...catchup, status: "complete" });
    assert.deepEqual((await request(amy)).settings.catchUpAssignments, { bridge: "complete" });
    assert.deepEqual((await request(bo)).settings.catchUpAssignments, { bridge: "pending" });
    await request(owner, {}, { ...catchup, status: "remove" });
    assert.deepEqual((await request(amy)).settings.catchUpAssignments, {});
    await request(owner,{}, {classId:"one",settings:{tools:["dance","builder"],classroomTools:{defaults:{extras:true}},appRules:{dance:{mode:"locked"},builder:{mode:"confirmed"}},appAccessTimeZone:"America/New_York"}});
    const appQuery={kind:"app-access",app:"builder",classId:"two"};
    assert.equal((await request(amy,appQuery)).allowed,false);
    assert.equal((await request(amy,{kind:"app-access",app:"dance"})).allowed,false);
    const confirm={classId:"one",kind:"confirm-app-requirements",studentId:"amy"};
    await assert.rejects(request(amy,{},confirm),{status:403});
    await assert.rejects(request(other,{},confirm),{status:403});
    await assert.rejects(request(owner,{}, {...confirm,studentId:"cy"}),{status:403});
    await request(owner,{},confirm);
    assert.equal((await request(amy,appQuery)).allowed,true);
    assert.equal((await request(bo,appQuery)).allowed,false);
    assert.equal((await request(amy,appQuery,null,now+7200001)).allowed,false);
    const projection=(await request(amy)).settings;
    assert.equal(Object.hasOwn(projection,"appRequirementGrants"),false);
    assert.equal(projection.appRequirementConfirmedUntil,now+7200000);
    assert.equal(Object.hasOwn((await request(bo)).settings,"appRequirementConfirmedUntil"),false);
    await assert.rejects(request(amy,{kind:"app-access",app:"evil"}),{status:404});
    await request(owner,{}, {...confirm,revoke:true});
    assert.equal((await request(amy,appQuery)).allowed,false);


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
    const teacherView = async () => (await request(owner, { kind: "google-assignments", classId: "one" })).assignments;
    assert.equal((await teacherView())[0].lastOpenedAt, null);
    const openAssignment = { kind: "open-google-assignment", url: assigned.url, classId: "two", studentId: "bo" };
    await assert.rejects(() => request(cy, {}, openAssignment), { status: 404 });
    await assert.rejects(() => request(bo, {}, openAssignment), { status: 404 });
    await assert.rejects(() => request(amy, {}, { ...openAssignment, url: "https://example.com/file" }), { status: 400 });
    assert.equal((await teacherView())[0].lastOpenedAt, null);
    await request(amy, {}, openAssignment, now + 2000);
    await request(amy, {}, openAssignment, now + 1000);
    assert.equal((await teacherView())[0].lastOpenedAt, now + 2000);
    await request(amy, {}, openAssignment, now + 3000);
    assert.equal((await teacherView())[0].lastOpenedAt, now + 3000);
    assert.ok(!("lastOpenedAt" in (await request(amy, { kind: "google-assignments" })).assignments[0]));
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
