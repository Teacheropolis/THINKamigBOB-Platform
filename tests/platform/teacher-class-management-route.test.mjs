import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../../platform/scripts/platform-app.mjs", import.meta.url), "utf8");
const css = readFileSync(new URL("../../platform/styles/platform.css", import.meta.url), "utf8");

function between(start, end) {
  const from = app.indexOf(start);
  const to = app.indexOf(end, from + start.length);
  assert.ok(from >= 0 && to > from);
  return app.slice(from, to);
}

test("teacher Today view links to protected class management", () => {
  const today = between("function teacherDashboardView(state)", "function teacherClassesView(state)");
  assert.match(app, /TEACHER_CLASSES: "\/teacher\/classes"/);
  assert.match(app, /route === ROUTES\.TEACHER_CLASSES && state\.role !== PLATFORM_ROLES\.TEACHER/);
  assert.doesNotMatch(today, /class="platform-page-heading-actions"/);
  assert.match(app, /class="platform-teacher-menu"/);
  assert.match(app, /platform-teacher-menu-heading">Manage Classes<\/strong>/);
  assert.match(app, /platform-teacher-menu-heading">Teacher Command Center<\/strong>/);
  assert.match(app, /AMIG means Ask, Make, Improve, Grow/);
  assert.match(app, /href="#\$\{ROUTES\.TEACHER_DASHBOARD\}">Run Today’s Class<\/a>/);
  assert.doesNotMatch(today, /platform-manage-classes-card/);
  assert.doesNotMatch(today, /platform-teacher-nav/);
  assert.doesNotMatch(today, /\$\{classroomSetupMarkup\(\)\}/);
});

test("Create a Classroom lives on the dedicated Manage Classes screen", () => {
  const classes = between("function teacherClassesView(state)", "function studentDashboardView(");
  assert.match(classes, /id="class-management-title">Manage Classes/);
  assert.match(classes, /\$\{classroomSetupMarkup\(\)\}/);
  assert.match(classes, /\$\{teacherSetupMarkup\(\)\}/);
  assert.match(classes, /id="teacher-setup-tools"/);
  assert.match(classes, /Back to Today/);
  assert.match(app, /Create a New Class/);
  assert.doesNotMatch(classes, /platform-class-management-nav/);
  assert.doesNotMatch(classes, /aria-label="Classroom access shortcuts"/);
  assert.doesNotMatch(classes, /platform-class-management-footer-nav/);
  for (const target of ["teacher-existing-class", "teacher-create-classroom", "teacher-class-sharing", "teacher-class-schedule", "teacher-setup-tools"]) {
    assert.match(app, new RegExp(`data-action="open-manage-classes-section" data-scroll-target="${target}"`));
  }
  assert.match(app, /case ROUTES\.TEACHER_CLASSES: return teacherClassesView\(state\)/);
  assert.match(css, /\.platform-class-management \.platform-classroom-setup/);
  assert.match(css, /\.platform-page-heading-bottom \{[^}]*justify-content: space-between/);
  assert.match(classes, /platform-command-layout-no-sidebar/);
  assert.doesNotMatch(classes, /platform-teacher-nav/);
});

test("Manage Classes prioritizes existing settings and keeps new class setup collapsed", () => {
  const classes = between("function teacherClassesView(state)", "function studentDashboardView(");
  for (const label of ["Existing Class Settings", "Schedule", "Reuse Setup", "Connections"]) assert.match(classes, new RegExp(label));
  assert.ok(classes.indexOf("classRosterPanelMarkup") < classes.indexOf("classTimerScheduleMarkup"));
  assert.ok(classes.indexOf("classSetupSharingMarkup") < classes.indexOf("classroomSetupMarkup"));
  const setup = between("function classroomSetupMarkup()", "function studentRosterView(state)");
  assert.doesNotMatch(setup, /classRosterPanelMarkup/);
  assert.match(setup, /<details id="teacher-create-classroom"[^>]*data-classroom-setup/);
  assert.ok(classes.indexOf("classTimerScheduleMarkup") < classes.indexOf("classSetupSharingMarkup"));
  assert.match(setup, /Create Bob Names/);
  assert.doesNotMatch(setup, /Preview Official Roster/);
  assert.match(app, /Optional Timer &amp; Message Settings/);
  assert.match(classes, /<details class="platform-manage-advanced"/);
  assert.match(css, /\.platform-manage-class-flow \{ display: grid;/);
});

test("teacher preview uses the student dashboard renderer without a student session", () => {
  const preview = between("function showTodaysStudentPreview", "function teacherMissionWorkspaceMarkup");
  const student = between("function studentDashboardView(", "function viewForRoute");
  assert.match(preview, /currentTeacherClass\(session\.read\(\)\.teacherId\)/);
  assert.match(preview, /studentDashboardView\(state, \{ previewClass: classroom \}\)/);
  assert.match(preview, /student-today-preview/);
  assert.match(student, /if \(!previewClass\) weeklyReflections\.recordStudentVisit/);
  assert.match(app, /<iframe title="Student dashboard preview" sandbox>/);
  assert.match(app, /data-action="jump-to-teacher-mission-step" data-step-id=/);
  assert.match(app, /section\.hidden = false;\s+route\.querySelectorAll\("\[data-step-id\]"\)/);
});
