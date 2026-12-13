import { importWhiteboardDocx } from "./whiteboard-docx-import.mjs";
import { createSkillPassport, radiusPassportQuestion } from "./skill-passport.mjs";
import { whiteboardSlidesGif, whiteboardSlidesPdf } from "./whiteboard-slide-export.mjs";
import { importWhiteboardPptx } from "./whiteboard-pptx-import.mjs";
import { importWhiteboardPdf } from "./whiteboard-pdf-import.mjs";
import { closeGoogleAssignmentPreview, openGoogleAssignmentPreview } from "./google-assignment-previews.mjs";
import { driveAssignmentPasteText, matchDriveAssignmentPaste, matchGoogleAssignmentImport } from "./google-assignment-import.mjs";
import { demoClassCode, demoStudentCode, demoStudentName, mountStudentSignInDemo } from "./student-signin-demo.mjs";
import { mountStudentEvidenceDemo } from "./student-evidence-demo.mjs";
import { STUDENT_RECOVERY_QUESTIONS, validRecoveryAnswers } from "./student-recovery.mjs";
import { CLASSROOM_TOOLS, PINNABLE_CLASSROOM_TOOLS, normalizeClassroomTools, resolveClassroomTools } from "./classroom-tools.mjs";
import {
  DEVELOPMENT_FIXTURE_ACCESS,
  DEVELOPMENT_FIXTURE_NOTICE,
  findClassByCode,
  getClassById,
  getClassesForTeacher,
  getDevelopmentIdentifier,
  getRosterForClass,
  getStudentById,
  getTeacherById,
  validateStudentIdentifier,
  validateTeacherCredentials,
} from "./platform-fixtures.mjs";
import { createSessionStore, PLATFORM_ROLES } from "./platform-session.mjs";
import { customLetters as CURSIVE_STROKE_LETTERS } from "./cursive-strokes.mjs";
import {
  createLessonTimer,
  formatLessonTime,
  LESSON_TIMER_STATES,
  MAX_LESSON_MINUTES,
  MIN_LESSON_MINUTES,
} from "./lesson-timer.mjs";
import { createBrowserClassTimerSchedule, evaluateTimerPhases, recommendedTimerPhases, TIMER_SOUND_OPTIONS, WEEKDAYS } from "./class-timer-schedule.mjs";
import {
  createTeacherMemoStore,
  TEACHER_MEMO_COLORS,
  TEACHER_MEMO_MAX_CHARACTERS,
  TEACHER_MEMO_SIZES,
  TEACHER_MEMO_STYLES,
} from "./teacher-memo.mjs";
import {
  createStudentDisplayModeStore,
  STUDENT_DISPLAY_MODES,
} from "./student-display-mode.mjs";
import {
  createTodaysMissionStore,
  TODAYS_MISSION_AVAILABILITY,
  TODAYS_MISSION_FOCUS_MAX_CHARACTERS,
  TODAYS_MISSION_TITLE_MAX_CHARACTERS,
} from "./todays-mission.mjs";
import { createPB002JClasswideClient } from "./pb-002j-classwide-client.mjs";
import { createPB002JClasswideController } from "./pb-002j-classwide-controller.mjs";
import { createEvidenceFoundation, evidenceProjectUrl, evidenceWeekFolders, googleAssignmentUrl, EVIDENCE_TYPES, PILOT_TEACHER_EVIDENCE } from "./evidence-foundation.mjs";
import { createEvidenceDriveSetup, DRIVE_SETUP_STATUS, PILOT_DRIVE_DESTINATION } from "./evidence-drive-setup.mjs";
import { createEvidenceUploadClient } from "./evidence-upload-client.mjs";
import { createEvidenceGovernanceDraft, EVIDENCE_GOVERNANCE_OPTIONS, EVIDENCE_GOVERNANCE_STATUS } from "./evidence-governance.mjs";
import { createEvidenceGovernanceSimulation, GOVERNANCE_SIMULATION_STATUS } from "./evidence-governance-simulation.mjs";
import { createGoogleConnectionPreview, GOOGLE_CONNECTION_PREVIEW_STATUS, GOOGLE_DRIVE_FILE_SCOPE } from "./evidence-google-connection-preview.mjs";
import { assessGoogleOAuthReadiness, GOOGLE_OAUTH_ENDPOINTS } from "./evidence-google-oauth-readiness.mjs";
import { createProductionIdentityClient, formatPastedRoster, parseStudentLabels, productionIdentityConfiguration } from "./platform-production-identity.mjs";
import { createClassroomLessonClient } from "./classroom-lesson-client.mjs";
import { generateClassNameBobLimerick, generateStudentNameBobLimerick, randomNameBobChoices } from "./namebob-generator.mjs";
import { createBrowserMessageLibrary } from "./message-library.mjs";
import { createBrowserClassSetupProfiles } from "./class-setup-profiles.mjs";
import { CLASS_RESOURCE_STORAGE_KEY, createClassResourceSharing, RESOURCE_RELEASES, RESOURCE_TYPES } from "./class-resource-sharing.mjs?v=preview-20261004-7";
import { ACTIVITY_DIRECTIONS_STORAGE_KEY, createActivityDirections } from "./activity-directions.mjs?v=preview-20261016-2";
import {
  CAPTAINS_LOG_PRESET_PROMPTS,
  CAPTAINS_LOG_ASSIGNMENT_OPTIONS,
  CAPTAINS_LOG_SCHEDULE_OPTIONS,
  CAPTAINS_LOG_WEEKDAYS,
  captainLogCoachingQuestions,
  createWeeklyReflections,
  REFLECTION_ACTIVITY_RATING_OPTIONS,
  REFLECTION_BADGE_OPTIONS,
  REFLECTION_HELP_OPTIONS,
  REFLECTION_HELP_OTHER_OPTIONS,
  REFLECTION_IMPROVEMENT_OPTIONS,
  REFLECTION_PROGRESS_OPTIONS,
  reflectionActivityWindowStart,
  WEEKLY_REFLECTION_STORAGE_KEY,
} from "./weekly-reflections.mjs";
import { SIDE_PATH_CATALOG, selectedSidePathActivities, sidePathActivityKey } from "./side-path-catalog.mjs";
import { studentPictureChoicesMarkup } from "./picture-login-preview.mjs";
import { matchAutomaticVisual } from "./automatic-visuals.mjs";
import { createVoiceMeterStore, rmsToVoiceLevel, voiceMeterState, VOICE_METER_LEVELS } from "./voice-meter.mjs?v=preview-20261004-1";
import { createWhiteboardObject, duplicateWhiteboardObject, hitTestObjects, moveWhiteboardObject, rotateWhiteboardPoint, objectBounds, resizeWhiteboardObject } from "./whiteboard-objects.mjs";

export const ROUTES = Object.freeze({
  WELCOME: "/welcome",
  PREVIEW_TEACHER: "/preview/teacher",
  PREVIEW_CLASSROOM_DEMO: "/preview/classroom-demo",
  PREVIEW_STUDENT: "/preview/student",
  TEACHER_LOGIN: "/teacher/login",
  TEACHER_CREATE: "/teacher/create",
  TEACHER_RECOVERY: "/teacher/recovery",
  TEACHER_DASHBOARD: "/teacher/dashboard",
  TEACHER_CLASSES: "/teacher/classes",
  STUDENT_ENTRY: "/student/entry",
  STUDENT_ROSTER: "/student/roster",
  STUDENT_IDENTIFIER: "/student/identifier",
  STUDENT_DASHBOARD: "/student/dashboard",
});

const root = document.querySelector("#platform-root");
const STUDENT_NAMEPLATE_STORAGE_KEY = "thinkamigbob.student-nameplate.v1";
const CAPTAINS_LOG_EDITOR_WEEK_KEY = "thinkamigbob.captains-log-editor-weeks.v1";
const STUDENT_NAMEPLATE_FONTS = Object.freeze(["slab", "classic", "cursive", "playful"]);
const STUDENT_NAMEPLATE_BACKGROUNDS = Object.freeze(["cream", "brass", "blue", "green", "parchment"]);
const BIRD_CHIRPING_SOUND_URL = new URL("./assets/sounds/bird-chirping-loswin23.mp3", window.location.href).href;
const GUITAR_LOOP_SOUND_URL = new URL("./assets/sounds/guitar-loop-time-ending-idoberg.mp3", window.location.href).href;
const CHOIR_TRANSITION_SOUND_URL = new URL("./assets/sounds/choir-heavenly-transition-floraphonic.mp3", window.location.href).href;
const DRUM_LOOP_SOUND_URL = new URL("./assets/sounds/drum-loop-kamhunt.mp3", window.location.href).href;
const TRAP_LOOP_DRUMS_SOUND_URL = new URL("./assets/sounds/trap-loop-drums-kamhunt.mp3", window.location.href).href;
const SOFT_PIANO_SOUND_URL = new URL("./assets/sounds/soft-piano-royalty-free-music.mp3", window.location.href).href;
const CARDINAL_SOUND_URL = new URL("./assets/sounds/cardinal-freesound-community.mp3", window.location.href).href;
const session = createSessionStore(window.sessionStorage);
const lessonTimer = createLessonTimer({ storage: window.sessionStorage });
const classTimerSchedule = createBrowserClassTimerSchedule(window);
const teacherMemo = createTeacherMemoStore({ storage: window.sessionStorage });
const messageLibrary = createBrowserMessageLibrary(window);
const pilotTeacherClasses = getClassesForTeacher("teacher-preview-1");
let classSetupProfiles = createBrowserClassSetupProfiles(window, pilotTeacherClasses.map((item) => item.id));
const classResourceSharing = createClassResourceSharing({ storage: window.localStorage });
const activityDirections = createActivityDirections({ storage: window.localStorage });
const weeklyReflections = createWeeklyReflections({ storage: window.localStorage });
const voiceMeter = createVoiceMeterStore({ storage: window.sessionStorage });
const todaysMission = createTodaysMissionStore({ storage: window.sessionStorage });
const studentDisplayMode = createStudentDisplayModeStore({ storage: window.sessionStorage });
const pb002jClasswide = createPB002JClasswideController({ client: createPB002JClasswideClient({ windowRef: window }) });
const evidenceFoundation = createEvidenceFoundation({ storage: window.sessionStorage, weeklyStorage: window.localStorage, startOfWeek: startOfLocalWeek });
const evidenceDriveSetup = createEvidenceDriveSetup({ storage: window.sessionStorage });
const evidenceUploadClient = createEvidenceUploadClient({ brokerOrigin: window.location.port === "8784" ? window.location.origin : "http://127.0.0.1:8784" });
const evidenceGovernance = createEvidenceGovernanceDraft({ storage: window.sessionStorage });
const evidenceGovernanceSimulation = createEvidenceGovernanceSimulation({ storage: window.sessionStorage });
const googleConnectionPreview = createGoogleConnectionPreview({ storage: window.sessionStorage });
const productionIdentityConfig = productionIdentityConfiguration();
const productionIdentity = createProductionIdentityClient({ enabled: productionIdentityConfig.enabled, origin: window.location.origin });
const classroomLesson = createClassroomLessonClient({ serviceOrigin: window.location.origin });
let classroomLessonServiceNotice = "";
let productionStudentClassLabels = [];
let productionStudentDisplayLabel = "";
const PRODUCTION_CURRENT_CLASS_KEY = "thinkamigbob.production.current-class.v1";
let productionTeacherClasses = [];

function productionClassRecord(classroom = {}) {
  const id = String(classroom.id || classroom.classId || "");
  const name = String(classroom.name || "Classroom");
  return { ...classroom, id, displayName: name, periodLabel: "", teacherId: session.read().teacherId };
}

let archivedTeacherClasses = [];

function setProductionTeacherClasses(classrooms = [], preferredClassId = "") {
  const records = classrooms.map(productionClassRecord).filter((item) => item.id);
  archivedTeacherClasses = records.filter((item) => item.status === "inactive");
  productionTeacherClasses = records.filter((item) => item.status !== "inactive");
  classSetupProfiles = createBrowserClassSetupProfiles(window, [...productionTeacherClasses, ...archivedTeacherClasses].map((item) => item.id));
  const saved = preferredClassId || window.sessionStorage.getItem(PRODUCTION_CURRENT_CLASS_KEY) || "";
  const selected = productionTeacherClasses.some((item) => item.id === saved) ? saved : productionTeacherClasses[0]?.id || "";
  if (selected) {
    window.sessionStorage.setItem(PRODUCTION_CURRENT_CLASS_KEY, selected);
    classSetupProfiles.select(selected);
  }
}

const backupAssignments = new Map();
const BACKUP_ASSIGNMENT_SESSION_KEY = "thinkamigbob.backup-assignment.active.v1";
const DEFAULT_BACKUP_ASSIGNMENT = Object.freeze({
  title: "Paper Bridge Challenge",
  directions: "Use one sheet of paper and two books. Set the books a handspan apart. Make a bridge that holds a pencil for 10 seconds. Test it, then change one thing and test again. When you finish, add a photo or video in the Evidence Vault.",
});

function backupAssignmentId(classId) {
  return `backup-assignment-${classId}`;
}

function backupSelectionKey(state) {
  return JSON.stringify([state.classId, state.studentId]);
}

function isUsingBackupAssignment(state) {
  return window.sessionStorage.getItem(BACKUP_ASSIGNMENT_SESSION_KEY) === backupSelectionKey(state);
}

function lessonResourceForService(resource = {}, fallbackTitle = "Lesson resource") {
  const mediaType = String(resource.mediaType || "webpage");
  const type = mediaType === "image" ? "image" : mediaType === "youtube" ? "video" : "link";
  let url = String(resource.url || "").trim();
  try { url = new URL(url, window.location.href).href; } catch {}
  return { type, label: String(resource.title || fallbackTitle).trim().slice(0, 100), url, ...(mediaType === "side-path" ? { mediaType } : {}) };
}

function lessonResourceFromService(resource = {}) {
  const url = String(resource.url || "");
  const mediaType = resource.mediaType === "side-path" ? "side-path" : resource.type === "image" ? "image" : resource.type === "video" && /(?:youtube\.com|youtu\.be)/i.test(url) ? "youtube" : "webpage";
  return { mediaType, title: String(resource.label || ""), url };
}

function lessonStepForService(card, order = 0) {
  return {
    id: card.id,
    title: card.title,
    directions: card.directions,
    resources: (card.resources || []).map((resource) => lessonResourceForService(resource, card.title)),
    status: card.status === "released" ? "released" : "draft",
    order,
  };
}

function lessonStepFromService(step = {}) {
  return {
    id: step.id,
    title: step.title,
    directions: step.directions,
    resources: (step.resources || []).map(lessonResourceFromService),
    status: step.status === "released" ? "released" : "draft",
    createdAt: Number(step.updatedAt) || Date.now(),
    updatedAt: Number(step.updatedAt) || Date.now(),
    releasedAt: Number(step.releasedAt) || null,
  };
}

async function saveLessonStepToService(classId, card) {
  if (!productionIdentityConfig.enabled || !classId || !card) return { ok: true, localPreview: true };
  const cards = activityDirections.read(classId).cards;
  const order = Math.max(0, cards.findIndex((item) => item.id === card.id));
  const result = await classroomLesson.saveStep({ classId, step: lessonStepForService(card, order) });
  classroomLessonServiceNotice = result.ok ? "Saved securely for this class." : "Saved in this browser, but the classroom service could not be reached.";
  return result;
}

const missionWorkspaceByClass = new Map();
const pendingMissionWorkKey = "thinkamigbob.pending-mission-work.v1";

function missionSettings(classId) {
  if (!classId) return {};
  if (missionWorkspaceByClass.has(classId)) return missionWorkspaceByClass.get(classId).settings ?? {};
  const state = session.read();
  if (productionIdentityConfig.enabled && !state.teacherId?.startsWith("teacher-preview") && !state.studentId?.startsWith("student-preview")) return {};
  try { return JSON.parse(window.localStorage.getItem(`thinkamigbob.mission-settings.${classId}`) || "{}"); }
  catch { return {}; }
}

async function saveMissionSettings(classId, patch) {
  if (!classId) return false;
  const state = session.read();
  const current = missionSettings(classId);
  const settings = {
    ...current, ...patch, plans: { ...current.plans, ...patch.plans },
    classroomTools: { ...current.classroomTools, ...patch.classroomTools },
  };
  if (!productionIdentityConfig.enabled || state.teacherId === "teacher-preview-1") {
    window.localStorage.setItem(`thinkamigbob.mission-settings.${classId}`, JSON.stringify(settings));
    updateCurrentClassPlanSummary(classId);
    return true;
  }
  const result = await classroomLesson.saveWorkspace({ classId, settings: {
    ...patch, ...(patch.plans ? { plan: Object.values(patch.plans)[0] } : {}),
  } });
  if (!result.ok) return false;
  missionWorkspaceByClass.set(classId, { ...missionWorkspaceByClass.get(classId), settings });
  updateCurrentClassPlanSummary(classId);
  return true;
}

function applyMissionSettings(classId, settings = {}) {
  if (settings.activeWeek) weeklyReflections.setActiveCaptainLogWeek(classId, settings.activeWeek);
  Object.values(settings.plans ?? {}).forEach((plan) => weeklyReflections.saveCaptainLogWeekPlan(classId, plan));
}

const studentGoogleAssignments = new Map();

async function loadStudentGoogleAssignments(state) {
  const result = await classroomLesson.workspace({ kind: "google-assignments" });
  const active = session.read();
  if (!result.ok || active.role !== PLATFORM_ROLES.STUDENT ||
      active.studentId !== state.studentId || active.classId !== state.classId) return;
  studentGoogleAssignments.set(JSON.stringify([state.classId, state.studentId]), result.assignments ?? []);
  const list = document.querySelector("[data-student-google-assignments]");
  if (list) list.outerHTML = studentGoogleAssignmentsMarkup(state);
}

function studentGoogleAssignmentsMarkup(state) {
  const assignments = studentGoogleAssignments.get(JSON.stringify([state.classId, state.studentId])) ?? [];
  return `<section class="platform-student-assigned-projects" data-student-google-assignments${assignments.length ? "" : " hidden"}>
    <h3>My Assigned Google Files</h3>
    <ul>${assignments.map(({ title, url }) =>
      `<li><strong>${escapeHtml(title)}</strong> <a href="${escapeHtml(googleAssignmentUrl(url))}" target="_blank" rel="noopener noreferrer" data-open-google-assignment>Open My Assignment</a></li>`).join("")}</ul>
  </section>`;
}

async function loadMissionWorkspace(classId, state) {
  if (!productionIdentityConfig.enabled || !classId || state.teacherId === "teacher-preview-1" || state.studentId === "student-preview-1") return;
  const query = { since: startOfLocalWeek(Date.now()) };
  if (state.role === PLATFORM_ROLES.TEACHER) query.classId = classId;
  const result = await classroomLesson.workspace(query);
  const active = session.read();
  if (active.role !== state.role || active.teacherId !== state.teacherId || active.studentId !== state.studentId ||
      (state.role === PLATFORM_ROLES.TEACHER ? currentTeacherClass(active.teacherId)?.id : active.classId) !== classId) return;
  if (!result.ok) {
    missionWorkspaceByClass.set(classId, { ...missionWorkspaceByClass.get(classId), unavailable: true });
    return;
  }
  missionWorkspaceByClass.set(classId, result);
  applyMissionSettings(classId, result.settings);
  if (state.role === PLATFORM_ROLES.STUDENT) {
    weeklyReflections.mergeStudentLogs(classId, state.studentId, result.logs ?? []);
    void loadStudentGoogleAssignments(state);
    if (!evidenceArchive.has(evidenceAccountKey(state))) void loadEvidenceArchive(state);
  }
}

function pendingMissionWork() {
  try { return JSON.parse(window.sessionStorage.getItem(pendingMissionWorkKey) || "[]"); }
  catch { return []; }
}

async function syncMissionWork(state, entry) {
  if (!productionIdentityConfig.enabled || state.studentId === "student-preview-1") return true;
  if (entry) {
    const row = { classId: state.classId, studentId: state.studentId, entry };
    const entries = pendingMissionWork();
    if (!entries.some((item) => item.classId === row.classId && item.studentId === row.studentId && item.entry.id === entry.id)) {
      try { window.sessionStorage.setItem(pendingMissionWorkKey, JSON.stringify([...entries, row])); }
      catch { return (await classroomLesson.saveWorkspace(entry)).ok; }
    }
  }
  const rows = pendingMissionWork().filter((item) => item.classId === state.classId && item.studentId === state.studentId);
  for (const row of rows) {
    const active = session.read();
    if (active.studentId !== state.studentId || active.classId !== state.classId) return false;
    const result = await classroomLesson.saveWorkspace(row.entry);
    if (!result.ok) return false;
    window.sessionStorage.setItem(pendingMissionWorkKey, JSON.stringify(pendingMissionWork().filter((item) =>
      item.classId !== row.classId || item.studentId !== row.studentId || item.entry.id !== row.entry.id)));
  }
  return true;
}

async function loadLessonStepsFromService(state = session.read()) {
  if (!productionIdentityConfig.enabled) return { ok: true, localPreview: true };
  const classId = state.role === PLATFORM_ROLES.STUDENT ? state.classId : currentTeacherClass(state.teacherId)?.id;
  if (!classId) return { ok: false, error: "class-not-selected" };
  const [result] = await Promise.all([
    state.role === PLATFORM_ROLES.STUDENT ? classroomLesson.studentSteps() : classroomLesson.teacherSteps(classId),
    loadMissionWorkspace(classId, state),
  ]);
  const active = session.read();
  if (state.role === PLATFORM_ROLES.TEACHER && (active.teacherId !== state.teacherId || currentTeacherClass(active.teacherId)?.id !== classId)) return result;
  if (!result.ok) { classroomLessonServiceNotice = "The secure classroom service is temporarily unavailable."; return result; }
  const steps = Array.isArray(result.steps) ? result.steps : [];
  if (state.role === PLATFORM_ROLES.STUDENT) productionStudentClassLabels = Array.isArray(result.studentLabels) ? result.studentLabels : [];
  if (state.role === PLATFORM_ROLES.STUDENT) productionStudentDisplayLabel = String(result.studentLabel || "").trim();
  const backupId = backupAssignmentId(classId);
  const backup = steps.find((step) => step.id === backupId);
  backupAssignments.set(classId, backup ? lessonStepFromService(backup) : null);
  activityDirections.replaceCards(classId, steps.filter((step) => step.id !== backupId).map(lessonStepFromService));
  if (state.role === PLATFORM_ROLES.TEACHER) updateCurrentClassPlanSummary(classId);
  classroomLessonServiceNotice = state.role === PLATFORM_ROLES.STUDENT ? "Teacher directions loaded." : "Lesson steps loaded securely.";
  return result;
}
let oneTimeClassroomCodes = null;
let evidenceDraft = null;
let evidenceCamera = null;
let evidenceSaving = false;
let evidenceNotice = "";
let evidenceLogOpen = false;
let teacherEvidenceFilter = "All";
let teacherEvidenceSelection = PILOT_TEACHER_EVIDENCE[0]?.id ?? "";
let evidenceTeacherRuntimeKey = "";
let teacherLiveEvidence = [];
let teacherLiveEvidenceSelection = "";
let teacherLiveEvidencePreviewUrl = "";
let teacherLiveEvidenceNotice = "No live fictional submissions loaded yet.";
let teacherLiveEvidenceFilters = { studentId: "All", activity: "All", evidenceType: "All" };
const MISSIONS_FIRST_REMINDER = "Missions First! Read your directions before opening Builder or Workshop.";
const MISSION_FOCUS_OPTIONS = Object.freeze([
  "Learn what today's mission is asking us to do.",
  "Build, test, and make one thoughtful improvement.",
  "Use evidence to explain what worked and what changed.",
  "Work together, solve problems, and share our thinking.",
  "Reflect on what we learned and what we would try next.",
]);
const CUSTOM_MISSION_FOCUS = "custom";
const LESSON_TIMER_DISPLAY_SESSION_KEY = "thinkamigbob.pb002b.lesson-timer-display.v1";
const CLASSROOM_DEMO_SESSION_KEY = "thinkamigbob.classroom-demo.v1";
const PRESENTATION_TIMER_VIEW_KEY = "thinkamigbob.presentation-timer-view.v1";
const STUDENT_DISPLAY_VOICE_METER_SESSION_KEY = "thinkamigbob.student-display.voice-meter.v1";
const WHITEBOARD_SESSION_KEY = "thinkamigbob.classroom-whiteboard.v1";
const WHITEBOARD_OBJECT_SESSION_KEY = "thinkamigbob.classroom-whiteboard-objects.v1";
const WHITEBOARD_PAGES_SESSION_KEY = "thinkamigbob.classroom-whiteboard-pages.v1";
const WHITEBOARD_VIEW_SESSION_KEY = "thinkamigbob.classroom-whiteboard-view.v1";
const WHITEBOARD_LIBRARY_KEY = "thinkamigbob.classroom-whiteboard-library.v1";
const WHITEBOARD_BOB_MEASUREMENT_COACH_KEY = "thinkamigbob.whiteboard-bob-measurement-coach.v1";
const TEACHER_ASSIGNED_RESEARCH_KEY = "thinkamigbob.teacher-assigned-research.v1";
const TEACHER_RESEARCH_LINK_BANK_KEY = "thinkamigbob.teacher-research-link-bank.v1";
const DO_NOW_POSTS_KEY = "thinkamigbob.do-now-posts.v1";
const DO_NOW_LIVE_KEY = "thinkamigbob.do-now-live.v1";
const CLASSROOM_BOB_DISPLAY_KEY = "thinkamigbob.classroom-bob-display.v1";
const CLASSROOM_BOB_DAILY_MENU_KEY = "thinkamigbob.classroom-bob-daily-menu.v1";
const CLASSROOM_BOB_UNLOCK_KEY = "thinkamigbob.classroom-bob-unlocks.v1";
const CLASSROOM_BOB_DAILY_KEY = "thinkamigbob.classroom-bob-daily.v1";
const BOB_POSE_COUNT = 200;
const VOICE_METER_HISTORY_KEY = "thinkamigbob.voice-meter-history.v1";
const VOICE_METER_ACTIVITY_KEY = "thinkamigbob.voice-meter-activity.v1";
const VOICE_METER_STAR_GOAL_KEY = "thinkamigbob.voice-meter-star-goal.v1";
const VOICE_METER_WEEKLY_STAR_GOAL_KEY = "thinkamigbob.voice-meter-weekly-star-goal.v1";
const VOICE_METER_DISPLAY_MODE_KEY = "thinkamigbob.voice-meter-display-mode.v1";
const VOICE_METER_ACTIVITIES = Object.freeze([
  { key: "teacher-led", label: "Teacher-led instruction", icon: "👩‍🏫", target: 58 },
  { key: "independent", label: "Independent seat work", icon: "🤫", target: 22 },
  { key: "collaborative", label: "Collaborative activity", icon: "👥", target: 68 },
]);
const WHITEBOARD_EMOJI_STAMPS = Object.freeze([
  { category: "Faces and feelings", emojis: [["😀", "Grinning"], ["😃", "Happy"], ["😊", "Smiling"], ["😂", "Laughing"], ["🤩", "Excited"], ["🥳", "Celebrating"], ["😍", "Love it"], ["🤔", "Thinking"], ["🧐", "Investigating"], ["😮", "Surprised"], ["😎", "Confident"], ["😅", "Phew"], ["😕", "Confused"], ["😢", "Sad"], ["😴", "Tired"], ["🤯", "Mind blown"]] },
  { category: "Hands and people", emojis: [["👍", "Thumbs up"], ["👎", "Thumbs down"], ["👏", "Applause"], ["🙌", "Celebrate"], ["✋", "Raised hand"], ["👋", "Wave"], ["🤝", "Teamwork"], ["💪", "Strong"], ["🙏", "Thank you"], ["👀", "Look"], ["🧠", "Brain"], ["🗣️", "Speaking"], ["👩‍🔬", "Scientist"], ["👨‍🔬", "Scientist"], ["👩‍🏭", "Builder"], ["👨‍🏭", "Builder"]] },
  { category: "STEM and school", emojis: [["🔬", "Microscope"], ["🔭", "Telescope"], ["🧪", "Test tube"], ["🧫", "Petri dish"], ["⚗️", "Lab flask"], ["🧬", "DNA"], ["🧲", "Magnet"], ["⚙️", "Gear"], ["🛠️", "Tools"], ["🔧", "Wrench"], ["🔩", "Bolt"], ["📐", "Triangle ruler"], ["📏", "Ruler"], ["✏️", "Pencil"], ["📚", "Books"], ["💡", "Idea"], ["🤖", "Robot"], ["🚀", "Rocket"], ["🛰️", "Satellite"], ["💻", "Computer"]] },
  { category: "Nature and weather", emojis: [["☀️", "Sun"], ["🌤️", "Partly cloudy"], ["🌧️", "Rain"], ["⛈️", "Storm"], ["❄️", "Snow"], ["🌈", "Rainbow"], ["🔥", "Fire"], ["💧", "Water"], ["🌊", "Wave"], ["🌱", "Seedling"], ["🌳", "Tree"], ["🌻", "Sunflower"], ["🌎", "Earth"], ["🌙", "Moon"], ["⭐", "Star"]] },
  { category: "Animals", emojis: [["🐶", "Dog"], ["🐱", "Cat"], ["🐭", "Mouse"], ["🐰", "Rabbit"], ["🦊", "Fox"], ["🐻", "Bear"], ["🐼", "Panda"], ["🦁", "Lion"], ["🐸", "Frog"], ["🐵", "Monkey"], ["🐔", "Chicken"], ["🐧", "Penguin"], ["🦉", "Owl"], ["🦋", "Butterfly"], ["🐝", "Bee"], ["🐢", "Turtle"], ["🐙", "Octopus"], ["🐠", "Fish"]] },
  { category: "Food and objects", emojis: [["🍎", "Apple"], ["🍕", "Pizza"], ["🍪", "Cookie"], ["🧁", "Cupcake"], ["🥤", "Drink"], ["⚽", "Soccer ball"], ["🏀", "Basketball"], ["🎨", "Art"], ["🎵", "Music"], ["🎲", "Game die"], ["🧩", "Puzzle"], ["🎯", "Target"], ["🏆", "Trophy"], ["🎁", "Gift"], ["⏰", "Clock"], ["🔔", "Bell"]] },
  { category: "Marks and symbols", emojis: [["✅", "Complete"], ["❌", "Incorrect"], ["⭐", "Star"], ["❤️", "Heart"], ["💛", "Yellow heart"], ["💚", "Green heart"], ["💙", "Blue heart"], ["💜", "Purple heart"], ["❗", "Important"], ["❓", "Question"], ["➡️", "Right arrow"], ["⬅️", "Left arrow"], ["⬆️", "Up arrow"], ["⬇️", "Down arrow"], ["➕", "Plus"], ["➖", "Minus"], ["💯", "One hundred"], ["✨", "Sparkles"]] },
]);
const knownRoutes = new Set(Object.values(ROUTES));
let lessonTimerPresentationInterval = null;
let lessonTimerDisplayTrigger = null;
let activitySideTimer = { durationSeconds: 300, remainingSeconds: 300, status: "ready", endsAt: 0 };
let stopwatchSeconds = 0;
let stopwatchInterval = null;
let namePickerRemovedStudentIds = new Set();
let namePickerRotation = 0;
let smartboardDrag = null;
let lastTimerPhaseKey = null;
let lastTimerStatus = null;
let studentTimerPopout = null;
let classroomPresentationWindow = null;
let classroomCompanionWindow = null;
let doNowDraft = null;
const smartboardToolPopouts = new Map();
let memoFormatRevision = Date.now();
let memoSelectionRange = null;
let memoTypingFormat = null;
let pendingScrollTarget = "";
let pendingOpenClassResourceEditor = false;
let reflectionRecognition = null;
let voiceMeterAudioContext = null;
let voiceMeterStream = null;
let voiceMeterAnimationFrame = null;
let voiceMeterDisplayTrigger = null;
let voiceMeterUsage = null;
let voiceBobState = "green";
let voiceBobStateChangedAt = 0;
let floatingBobCornerIndex = 0;
let floatingBobIdleSet = 1;
let floatingBobRoamingInterval = null;
let floatingBobGreenSince = Date.now();
let floatingBobPoseBag = [];
let floatingBobLastPose = -1;
let floatingBobUnlockMessageUntil = 0;
let floatingBobUnlockMessage = "";
let teacherComparisonClassId = "";
let whiteboardDisplayTrigger = null;
let studentWhiteboard;
window.addEventListener("beforeunload", (event) => {
  if (!studentWhiteboard?.pending.size) return;
  event.preventDefault();
  event.returnValue = "";
});
const whiteboardClassReviewObservers = new WeakMap();
let whiteboardUndoStack = [];
let whiteboardRedoStack = [];
let whiteboardDrawing = null;
let whiteboardObjects = [];
let currentSavedWhiteboardId = "";
let whiteboardPages = [];
let whiteboardCurrentPageIndex = 0;
let whiteboardPageDock = "left";
let whiteboardSelectedObjectId = "";
let whiteboardClipboard = null;
let whiteboardGridUnit = "plain";
let whiteboardBackground = { type: "white", color1: "#ffffff", color2: "#d8edf5", imageSrc: "", element: null };
let whiteboardLastRulerUnit = "metric";
let whiteboardRulerUnit = "none";
let whiteboardZoom = 100;
let whiteboardRuler = { x: 40, y: 420, length: 600, angle: 0, sides: "both" };
let whiteboardPendingDimension = null;
let whiteboardDrawingTitle = "Workshop Drawing";
let whiteboardControlsHidden = false;
let whiteboardLassoPoints = [];
let whiteboardLassoBounds = null;
let whiteboardSelectionDownload = "";
let whiteboardContextPoint = null;
let whiteboardDeleteNextObject = false;
let pixelStudio = { size: 16, bits: 4, frames: [], sourceFrames: [], frameIndex: 0, pixels: [], drawing: false, palette: [] };
let pixelStudioPreviewTimer = null;

function lessonTimerDisplayIsStoredOpen() {
  try {
    return window.sessionStorage.getItem(LESSON_TIMER_DISPLAY_SESSION_KEY) === "open";
  } catch {
    return false;
  }
}

function classroomDemoModeIsEnabled() {
  try { return window.sessionStorage.getItem(CLASSROOM_DEMO_SESSION_KEY) === "enabled"; }
  catch { return false; }
}

function setClassroomDemoMode(enabled) {
  try {
    if (enabled) window.sessionStorage.setItem(CLASSROOM_DEMO_SESSION_KEY, "enabled");
    else window.sessionStorage.removeItem(CLASSROOM_DEMO_SESSION_KEY);
  } catch {
    // Demo content can still render for the current navigation.
  }
}

function seedClassroomDemo() {
  const classId = "class-preview-1";
  const now = Date.now();
  classSetupProfiles.select(classId);
  todaysMission.save({
    title: "Build and Test a Weight-Bearing Bridge",
    focus: "Use evidence from testing to strengthen one part of your bridge design.",
    builder: TODAYS_MISSION_AVAILABILITY.AVAILABLE,
    workshop: TODAYS_MISSION_AVAILABILITY.AVAILABLE,
  });
  teacherMemo.save("Welcome engineers! Review your team plan, test carefully, and record one improvement before cleanup.", { color: "light-blue", size: "extra-large", style: "bold" });
  classResourceSharing.replaceActive(classId, [
    { id: "demo-mission-bridge", type: "Mission Activity", title: "Bridge Strength Challenge", url: "https://example.test/bridge-strength", release: "class-start" },
    { id: "demo-builder", type: "Builder", title: "Digital Bridge Builder", url: "https://example.test/bridge-builder", release: "green" },
    { id: "demo-side-path", type: "Side Path", title: "Why Triangles Make Structures Strong", url: "https://example.test/triangle-structures", release: "manual" },
    { id: "demo-reflection", type: "Webpage", title: "Bridge Test Reflection", url: "https://example.test/bridge-reflection", release: "red" },
  ]);
  const schedule = classTimerSchedule.read();
  classTimerSchedule.save({ ...schedule, enabled: false, durationMinutes: 52, pomodoroEnabled: true, phases: recommendedTimerPhases(52) });
  lessonTimer.startScheduled(52, 31 * 60 + 24);
  classSetupProfiles.save(classId, { schedule: classTimerSchedule.read(), memo: teacherMemo.read(), mission: todaysMission.read(), readiness: { mission: "new", timer: "saved", safeguards: "saved" } });
  const whiteboardSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540"><rect width="100%" height="100%" fill="#f9fcfd"/><path d="M0 54H960M0 108H960M0 162H960M0 216H960M0 270H960M0 324H960M0 378H960M0 432H960M0 486H960M96 0V540M192 0V540M288 0V540M384 0V540M480 0V540M576 0V540M672 0V540M768 0V540M864 0V540" stroke="#d8e7ec"/><text x="40" y="55" font-family="Arial" font-size="30" font-weight="700" fill="#123346">Bridge Test: Team Design Review</text><path d="M160 390L300 230L440 390L580 230L720 390M160 390H720" fill="none" stroke="#16698e" stroke-width="14" stroke-linejoin="round"/><path d="M135 410H745" stroke="#2d7d5b" stroke-width="12"/><text x="235" y="465" font-family="Arial" font-size="24" fill="#2d7d5b">Add triangle braces before the second test</text></svg>`;
  const boardImage = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(whiteboardSvg)}`;
  writeWhiteboardLibrary([{ id: "demo-whiteboard", title: "Bridge Test Review", classId, scheduleType: "none", day: "", date: "", studentDisplay: true, gridUnit: "cm", rulerUnit: "metric", image: boardImage, displayImage: boardImage, objects: [], savedAt: now - 18 * 60 * 1000 }, ...readWhiteboardLibrary().filter((board) => board.id !== "demo-whiteboard")]);
  const voiceHistory = [
    { classId, usedAt: now - 24 * 60 * 60 * 1000, activityMode: "collaborative", durationSeconds: 2380, detectedSeconds: { "teacher-led": 720, independent: 510, collaborative: 1150 }, goalSeconds: 2380, loudSeconds: 265, average: 43, peak: 76 },
    { classId, usedAt: now - 3 * 24 * 60 * 60 * 1000, activityMode: "teacher-led", durationSeconds: 2250, detectedSeconds: { "teacher-led": 1080, independent: 390, collaborative: 780 }, goalSeconds: 2250, loudSeconds: 510, average: 51, peak: 84 },
    { classId: "class-preview-2", usedAt: now - 24 * 60 * 60 * 1000, activityMode: "collaborative", durationSeconds: 2310, detectedSeconds: { "teacher-led": 600, independent: 330, collaborative: 1380 }, goalSeconds: 2310, loudSeconds: 620, average: 58, peak: 89 },
  ];
  try { window.localStorage.setItem(VOICE_METER_HISTORY_KEY, JSON.stringify(voiceHistory)); } catch {}
}

function storeLessonTimerDisplayOpen(isOpen) {
  try {
    if (isOpen) {
      window.sessionStorage.setItem(LESSON_TIMER_DISPLAY_SESSION_KEY, "open");
    } else {
      window.sessionStorage.removeItem(LESSON_TIMER_DISPLAY_SESSION_KEY);
    }
  } catch {
    // The current page can still open and close the display without persistence.
  }
}

function studentDisplayVoiceMeterIsEnabled() {
  try {
    return window.sessionStorage.getItem(STUDENT_DISPLAY_VOICE_METER_SESSION_KEY) === "enabled";
  } catch {
    return false;
  }
}

function storeStudentDisplayVoiceMeterEnabled(isEnabled) {
  try {
    if (isEnabled) window.sessionStorage.setItem(STUDENT_DISPLAY_VOICE_METER_SESSION_KEY, "enabled");
    else window.sessionStorage.removeItem(STUDENT_DISPLAY_VOICE_METER_SESSION_KEY);
  } catch {
    // The option still works for the current rendered page without persistence.
  }
}

function readWhiteboardLibrary() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(WHITEBOARD_LIBRARY_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((board) => board?.id && board?.title && board?.image).slice(0, 12) : [];
  } catch {
    return [];
  }
}

function writeWhiteboardLibrary(boards) {
  try { window.localStorage.setItem(WHITEBOARD_LIBRARY_KEY, JSON.stringify(boards.slice(0, 12))); return true; }
  catch { return false; }
}

function readVoiceMeterHistory() {
  try {
    const value = JSON.parse(window.localStorage.getItem(VOICE_METER_HISTORY_KEY) || "[]");
    return Array.isArray(value) ? value.slice(0, 100) : [];
  } catch { return []; }
}

function readVoiceMeterActivity() {
  try {
    const key = window.localStorage.getItem(VOICE_METER_ACTIVITY_KEY);
    return VOICE_METER_ACTIVITIES.find((item) => item.key === key) ?? VOICE_METER_ACTIVITIES[0];
  } catch { return VOICE_METER_ACTIVITIES[0]; }
}

function readVoiceMeterStarGoal() {
  try { return Math.max(50, Math.min(100, Number(window.localStorage.getItem(VOICE_METER_STAR_GOAL_KEY)) || 80)); }
  catch { return 80; }
}

function readVoiceMeterWeeklyStarGoal() {
  try { return Math.max(1, Math.min(5, Number(window.localStorage.getItem(VOICE_METER_WEEKLY_STAR_GOAL_KEY)) || 3)); }
  catch { return 3; }
}

function readVoiceMeterDisplayMode() {
  try { return window.localStorage.getItem(VOICE_METER_DISPLAY_MODE_KEY) === "prediction" ? "prediction" : "basic"; }
  catch { return "basic"; }
}

function predictedLearningType(level) {
  if (level <= 22) return { icon: "🤫", label: "Independent work pattern" };
  if (level <= 58) return { icon: "👩‍🏫", label: "Likely one-speaker instruction" };
  return { icon: "👥", label: "Collaborative sound pattern" };
}

function soundGoalPercentage(items) {
  const total = items.reduce((sum, item) => sum + (Number(item.goalSeconds) || Number(item.durationSeconds) || 0), 0);
  const loud = items.reduce((sum, item) => sum + (Number(item.loudSeconds) || 0), 0);
  return total ? Math.max(0, Math.min(100, Math.round((total - loud) / total * 100))) : null;
}

function startOfLocalWeek(value) {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return date.getTime();
}

function voiceActivityMinutes(history, classId) {
  const totals = { "teacher-led": 0, independent: 0, collaborative: 0 };
  history.filter((item) => item.classId === classId).forEach((item) => {
    const detected = item.detectedSeconds;
    if (detected && typeof detected === "object") Object.keys(totals).forEach((key) => { totals[key] += Number(detected[key]) || 0; });
    else if (item.activityMode && Object.hasOwn(totals, item.activityMode)) totals[item.activityMode] += Number(item.durationSeconds) || 0;
  });
  return totals;
}

function voiceActivitySummary(history, classId, { editable = true } = {}) {
  const classHistory = history.filter((item) => item.classId === classId);
  const totals = voiceActivityMinutes(history, classId);
  const latest = classHistory[0];
  const starGoal = readVoiceMeterStarGoal();
  const weeklyStarGoal = readVoiceMeterWeeklyStarGoal();
  const today = Date.now();
  const thisWeekStart = startOfLocalWeek(today);
  const lastWeekStart = thisWeekStart - 7 * 24 * 60 * 60 * 1000;
  const thisWeek = classHistory.filter((item) => Number(item.usedAt) >= thisWeekStart);
  const lastWeek = classHistory.filter((item) => Number(item.usedAt) >= lastWeekStart && Number(item.usedAt) < thisWeekStart);
  const latestDateKey = latest ? new Date(latest.usedAt).toLocaleDateString() : "";
  const latestDay = latest ? classHistory.filter((item) => new Date(item.usedAt).toLocaleDateString() === latestDateKey) : [];
  const lastUsedPercentage = soundGoalPercentage(latestDay);
  const thisWeekPercentage = soundGoalPercentage(thisWeek);
  const lastWeekPercentage = soundGoalPercentage(lastWeek);
  const weeklyDifference = thisWeekPercentage != null && lastWeekPercentage != null ? thisWeekPercentage - lastWeekPercentage : null;
  const days = new Map();
  thisWeek.forEach((item) => { const key = new Date(item.usedAt).toLocaleDateString(); days.set(key, [...(days.get(key) || []), item]); });
  const earnedWeekdays = new Set([...days.values()].filter((items) => (soundGoalPercentage(items) ?? 0) >= starGoal).map((items) => (new Date(items[0].usedAt).getDay() + 6) % 7).filter((index) => index < 5));
  const stars = earnedWeekdays.size;
  const goalAchieved = lastUsedPercentage != null && lastUsedPercentage >= starGoal;
  const minutes = (seconds) => seconds ? `${Math.max(1, Math.round(seconds / 60))} min` : "0 min";
  const resultLabel = lastUsedPercentage >= 90 ? "Excellent sound balance" : goalAchieved ? "Sound goal achieved" : lastUsedPercentage >= 65 ? "Almost there" : "Try adjusting the goal or microphone sensitivity";
  const comparison = weeklyDifference == null ? "A comparison will appear after both weeks have data." : weeklyDifference >= 0 ? `This week is ${weeklyDifference}% higher than last week 🎉` : `This week is ${Math.abs(weeklyDifference)}% below last week. Let’s try for one more star tomorrow.`;
  const weekdayStars = ["Mon", "Tue", "Wed", "Thu", "Fri"].map((day, index) => `<span data-earned="${earnedWeekdays.has(index)}"><b>${earnedWeekdays.has(index) ? "★" : "☆"}</b><small>${day}</small></span>`).join("");
  const activityDetails = `<details class="platform-voice-activity-details"><summary>Activity minutes and sound patterns</summary><div class="platform-voice-history-summary"><div><span>👩‍🏫</span><strong>${minutes(totals["teacher-led"])}</strong><small>Likely teacher-led</small></div><div><span>🤫</span><strong>${minutes(totals.independent)}</strong><small>Independent</small></div><div><span>👥</span><strong>${minutes(totals.collaborative)}</strong><small>Collaborative</small></div></div><p>The meter estimates sound patterns; it does not identify individual speakers.</p></details>`;
  if (!latest) return `<p>No voice-meter sessions have been saved yet.</p>${activityDetails}`;
  return `<section class="platform-voice-motivation"><div class="platform-voice-today-result" data-result="${goalAchieved ? "achieved" : "progress"}"><small>Last monitored · ${escapeHtml(latestDateKey)}</small><strong>${lastUsedPercentage}%</strong><span>${goalAchieved ? "🙂" : "🌱"} ${resultLabel}</span></div><div class="platform-voice-weekly-progress"><div><strong>${stars} of ${weeklyStarGoal} goal days</strong><small>This week · ${thisWeekPercentage == null ? "No data" : `${thisWeekPercentage}% within goal`}</small></div><div class="platform-voice-weekday-stars" aria-label="${stars} daily sound-goal stars this week">${weekdayStars}</div><p>${comparison}</p></div></section>${activityDetails}${editable ? `<details class="platform-voice-goal-settings"><summary>Adjust Sound Goals</summary><label>Award a daily star at <input type="number" min="50" max="100" step="1" value="${starGoal}" data-voice-star-goal>% within goal</label><label>Weekly goal <input type="number" min="1" max="5" step="1" value="${weeklyStarGoal}" data-voice-weekly-star-goal> successful days</label><p>Activity thresholds are selected automatically. Microphone sensitivity remains available in the Voice Meter.</p></details>` : ""}`;
}

function recordVoiceMeterUse() {
  if (!voiceMeterUsage?.count) { voiceMeterUsage = null; return; }
  const state = session.read();
  const classId = currentTeacherClass(state.teacherId)?.id;
  if (!classId) { voiceMeterUsage = null; return; }
  const history = readVoiceMeterHistory();
  history.unshift({ classId, usedAt: Date.now(), activityMode: voiceMeterUsage.activityMode, durationSeconds: Math.max(1, Math.round((Date.now() - voiceMeterUsage.startedAt) / 1000)), detectedSeconds: voiceMeterUsage.detectedSeconds, goalSeconds: Math.round(voiceMeterUsage.goalMilliseconds / 1000), loudSeconds: Math.round(voiceMeterUsage.loudMilliseconds / 1000), average: Math.round(voiceMeterUsage.total / voiceMeterUsage.count), peak: voiceMeterUsage.peak });
  try { window.localStorage.setItem(VOICE_METER_HISTORY_KEY, JSON.stringify(history.slice(0, 100))); } catch {}
  voiceMeterUsage = null;
}

function beginVoiceMeterUsage(activity = readVoiceMeterActivity()) {
  const now = Date.now();
  voiceMeterUsage = { startedAt: now, lastSampleAt: now, previousLevel: 0, activityMode: activity.key, target: activity.target, total: 0, count: 0, peak: 0, goalMilliseconds: 0, loudMilliseconds: 0, detectedSeconds: { "teacher-led": 0, independent: 0, collaborative: 0 } };
}

function segmentActiveVoiceMeter(activity) {
  if (!voiceMeterStream) return;
  recordVoiceMeterUse();
  beginVoiceMeterUsage(activity);
}

function readClassroomBobDisplay() {
  try {
    const setting = { placement: "move", earnMinutes: 5, dailyUnlockLimit: 6, ...JSON.parse(window.localStorage.getItem(CLASSROOM_BOB_DISPLAY_KEY) || "{}"), enabled: readClassroomBobDailyMenu().enabled };
    setting.earnMinutes = Math.min(30, Math.max(1, Number(setting.earnMinutes) || 5));
    setting.dailyUnlockLimit = Math.min(10, Math.max(1, Number(setting.dailyUnlockLimit) || 6));
    return setting;
  } catch { return { enabled: false, placement: "move", earnMinutes: 5, dailyUnlockLimit: 6 }; }
}

function readClassroomBobDailyMenu() {
  const classId = currentDoNowClassId(), today = localBobRewardDate();
  try {
    const all = JSON.parse(window.localStorage.getItem(CLASSROOM_BOB_DAILY_MENU_KEY) || "{}");
    const saved = all[classId];
    return saved?.date === today ? { enabled: Boolean(saved.enabled), menuHidden: Boolean(saved.menuHidden), screens: saved.screens ?? {} } : { enabled: false, menuHidden: true, screens: {} };
  } catch { return { enabled: false, menuHidden: true, screens: {} }; }
}

function writeClassroomBobDailyMenu(state) {
  const classId = currentDoNowClassId();
  let all = {}; try { all = JSON.parse(window.localStorage.getItem(CLASSROOM_BOB_DAILY_MENU_KEY) || "{}"); } catch {}
  all[classId] = { date: localBobRewardDate(), enabled: Boolean(state.enabled), menuHidden: Boolean(state.menuHidden), screens: state.screens ?? {} };
  window.localStorage.setItem(CLASSROOM_BOB_DAILY_MENU_KEY, JSON.stringify(all));
}

function readClassroomBobUnlocks() {
  const classId = currentDoNowClassId();
  try { const all = JSON.parse(window.localStorage.getItem(CLASSROOM_BOB_UNLOCK_KEY) || "{}"); return Math.min(BOB_POSE_COUNT, Math.max(2, Number(all[classId]) || 2)); } catch { return 2; }
}

function writeClassroomBobUnlocks(count) {
  const classId = currentDoNowClassId();
  let all = {}; try { all = JSON.parse(window.localStorage.getItem(CLASSROOM_BOB_UNLOCK_KEY) || "{}"); } catch {}
  all[classId] = Math.min(BOB_POSE_COUNT, Math.max(2, count)); window.localStorage.setItem(CLASSROOM_BOB_UNLOCK_KEY, JSON.stringify(all));
}

function localBobRewardDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function readClassroomBobDailyProgress() {
  const classId = currentDoNowClassId(), today = localBobRewardDate();
  try {
    const all = JSON.parse(window.localStorage.getItem(CLASSROOM_BOB_DAILY_KEY) || "{}");
    const saved = all[classId];
    return saved?.date === today ? { date: today, earned: Math.max(0, Number(saved.earned) || 0) } : { date: today, earned: 0 };
  } catch { return { date: today, earned: 0 }; }
}

function writeClassroomBobDailyProgress(progress) {
  const classId = currentDoNowClassId();
  let all = {}; try { all = JSON.parse(window.localStorage.getItem(CLASSROOM_BOB_DAILY_KEY) || "{}"); } catch {}
  all[classId] = { date: localBobRewardDate(), earned: Math.max(0, Number(progress.earned) || 0) };
  window.localStorage.setItem(CLASSROOM_BOB_DAILY_KEY, JSON.stringify(all));
}

function updateBobRewardOutputs() {
  const setting = readClassroomBobDisplay(), progress = readClassroomBobDailyProgress();
  document.querySelectorAll("[data-bob-unlock-count]").forEach((output) => { output.textContent = String(readClassroomBobUnlocks()); });
  document.querySelectorAll("[data-bob-daily-earned]").forEach((output) => { output.textContent = String(Math.min(progress.earned, setting.dailyUnlockLimit)); });
  document.querySelectorAll("[data-bob-daily-limit-output]").forEach((output) => { output.textContent = String(setting.dailyUnlockLimit); });
}

function shuffledBobPoses(count) {
  const values = Array.from({ length: count }, (_, index) => index);
  for (let index = values.length - 1; index > 0; index -= 1) { const target = Math.floor(Math.random() * (index + 1)); [values[index], values[target]] = [values[target], values[index]]; }
  if (values.length > 1 && values[0] === floatingBobLastPose) [values[0], values[1]] = [values[1], values[0]];
  return values;
}

function nextUnlockedBobPose() {
  const unlocked = readClassroomBobUnlocks();
  floatingBobPoseBag = floatingBobPoseBag.filter((pose) => pose < unlocked && pose !== floatingBobLastPose);
  if (!floatingBobPoseBag.length) floatingBobPoseBag = shuffledBobPoses(unlocked);
  const pose = floatingBobPoseBag.shift() ?? 0; floatingBobLastPose = pose; return pose;
}

function applyUnlockedBobPose(bobs, requestedPose = null) {
  const pose = requestedPose ?? nextUnlockedBobPose(), sheet = Math.floor(pose / 25) + 1, cell = pose % 25;
  const column = cell % 5, row = Math.floor(cell / 5);
  const imageUrl = new URL(`../../assets/images/characters/bob-unlocks-${String(sheet).padStart(2, "0")}.webp?v=232`, import.meta.url).href;
  bobs.forEach((bob) => {
    bob.classList.add("is-unlocked-pose");
    bob.style.setProperty("--bob-pose-sheet", `url("${imageUrl}")`);
    bob.style.setProperty("--bob-pose-x", `${column * 25}%`);
    bob.style.setProperty("--bob-pose-y", `${row * 25}%`);
  });
}

function updateBobUnlockProgress(meterState) {
  const now = Date.now();
  if (meterState !== "green") { floatingBobGreenSince = now; return; }
  const setting = readClassroomBobDisplay(), current = readClassroomBobUnlocks(), progress = readClassroomBobDailyProgress(), dailyLimit = Math.min(10, Math.max(1, Number(setting.dailyUnlockLimit) || 6)), required = Math.max(1, Number(setting.earnMinutes) || 5) * 60000;
  if (progress.earned >= dailyLimit) { floatingBobGreenSince = now; return; }
  if (current >= BOB_POSE_COUNT || now - floatingBobGreenSince < required) return;
  writeClassroomBobUnlocks(current + 1); writeClassroomBobDailyProgress({ earned: progress.earned + 1 }); floatingBobGreenSince = now; floatingBobPoseBag.push(current);
  floatingBobUnlockMessage = progress.earned + 1 >= dailyLimit ? `New Bob pose unlocked! Today’s goal is complete: ${dailyLimit} of ${dailyLimit}.` : `New Bob pose unlocked! ${current + 1} of ${BOB_POSE_COUNT}.`;
  floatingBobUnlockMessageUntil = now + 6000; updateBobRewardOutputs();
}

function scheduleNextBobMove() {
  if (floatingBobRoamingInterval !== null) window.clearTimeout(floatingBobRoamingInterval);
  const delay = Math.max(6000, 28000 - readClassroomBobUnlocks() * 110);
  floatingBobRoamingInterval = window.setTimeout(() => { relocateFloatingBob(); scheduleNextBobMove(); }, delay);
}

function classroomBobCorners(placement = readClassroomBobDisplay().placement) {
  if (placement === "top") return ["top-left", "top-right"];
  if (placement === "bottom") return ["bottom-left", "bottom-right"];
  return ["bottom-right", "top-left"];
}

function classroomBobVisibleOn(screen, state = readClassroomBobDailyMenu()) {
  return state.screens?.[screen] ?? state.enabled;
}

function classroomBobScreenToggle(screen) {
  const label = classroomBobVisibleOn(screen) ? "Hide Bob" : "Show Bob";
  return `<button type="button" data-action="toggle-bob-on-screen" data-bob-screen="${screen}">${label}</button>`;
}

function applyClassroomBobDisplay() {
  const setting = readClassroomBobDisplay();
  const corners = classroomBobCorners(setting.placement);
  floatingBobCornerIndex %= corners.length;
  const activeBobs = [];
  const daily = readClassroomBobDailyMenu();
  for (const documentRef of [document, classroomPresentationWindow?.document].filter(Boolean)) {
    const screen = documentRef === document && !standaloneClassroomDisplayRequested() ? "teacher" : "classroom";
    const visible = classroomBobVisibleOn(screen, daily);
    documentRef.querySelectorAll(".platform-floating-voice-bob").forEach((bob) => {
      bob.hidden = !visible;
      bob.dataset.corner = corners[floatingBobCornerIndex];
      if (visible && bob.dataset.meterState === "green") activeBobs.push(bob);
    });
    documentRef.querySelectorAll("[data-bob-screen]").forEach((button) => {
      button.textContent = classroomBobVisibleOn(button.dataset.bobScreen, daily) ? "Hide Bob" : "Show Bob";
    });
  }
  if (activeBobs.length) applyUnlockedBobPose(activeBobs);
}

function installClassroomDisplayChoices() {
  const tools = document.querySelector(".platform-live-lesson-tools");
  if (!tools) return;
  const thisScreen = tools.querySelector('[data-action="open-timer-display"]');
  const separateScreen = tools.querySelector('[data-action="open-classroom-presentation-window"]');
  if (thisScreen) thisScreen.textContent = "Present on This Screen";
  if (separateScreen) separateScreen.textContent = "Open Separate Classroom Screen";
  if (!tools.querySelector(".platform-classroom-bob-controls")) {
    const setting = readClassroomBobDisplay();
    const dailyMenu = readClassroomBobDailyMenu();
    const daily = readClassroomBobDailyProgress();
    tools.querySelector("#classroom-display-help")?.insertAdjacentHTML("beforebegin", `<fieldset class="platform-classroom-bob-controls" data-menu-hidden="${dailyMenu.menuHidden}"><legend>Bob on the classroom display</legend><label class="platform-classroom-bob-toggle"><input type="checkbox" data-classroom-bob-enabled${setting.enabled ? " checked" : ""}> Show Bob</label><label class="platform-classroom-bob-hide-menu"><input type="checkbox" data-classroom-bob-menu-hidden> <span data-classroom-bob-menu-label>${dailyMenu.menuHidden ? "Show menu" : "Hide menu"}</span></label><div class="platform-classroom-bob-settings"><label>Movement<select data-classroom-bob-placement><option value="move"${setting.placement === "move" ? " selected" : ""}>Bottom to top corner</option><option value="top"${setting.placement === "top" ? " selected" : ""}>Top corners only</option><option value="bottom"${setting.placement === "bottom" ? " selected" : ""}>Bottom corners only</option></select></label><label>Earn pose every <input type="number" min="1" max="30" value="${Number(setting.earnMinutes) || 5}" data-classroom-bob-earn-minutes> min</label><label>Daily limit <input type="number" min="1" max="10" value="${Math.min(10, Math.max(1, Number(setting.dailyUnlockLimit) || 6))}" data-classroom-bob-daily-limit></label><p><strong>Today: <output data-bob-daily-earned>${Math.min(daily.earned, setting.dailyUnlockLimit)}</output>/<output data-bob-daily-limit-output>${setting.dailyUnlockLimit}</output></strong></p><p><strong><output data-bob-unlock-count>${readClassroomBobUnlocks()}</output>/${BOB_POSE_COUNT}</strong> unlocked</p></div></fieldset>`);
  }
}

function readDoNowPosts() {
  try { return JSON.parse(window.localStorage.getItem(DO_NOW_POSTS_KEY) || "[]"); } catch { return []; }
}

function writeDoNowPosts(posts) {
  window.localStorage.setItem(DO_NOW_POSTS_KEY, JSON.stringify(posts.slice(0, 40)));
}

function blankDoNowPost(classId = "") {
  return {
    id: `do-now-${Date.now()}`, classId, classIds: classId ? [classId] : [], title: "Today’s Do Now", schedule: "class-start", weekday: new Date().getDay(), date: "", animation: "top-left",
    backgroundType: "gradient", background1: "#fff4cf", background2: "#dceff4", image: "",
    boxes: [
      { id: "box-1", text: "Welcome! Read the prompt and get started.", color: "#12384d", size: 42, font: "Arial", bold: true, italic: false, underline: false, backgroundType: "gradient", background1: "#ffffff", background2: "#fff4cf" },
      { id: "box-2", text: "Write or sketch your first idea.", color: "#176b55", size: 30, font: "Verdana", bold: false, italic: false, underline: false, backgroundType: "solid", background1: "#ffffff", background2: "#ffffff" },
    ], savedAt: Date.now(), live: false,
  };
}

function currentDoNowClassId() {
  const state = session.read();
  return currentTeacherClass(state.teacherId)?.id || state.classId || "class-preview-1";
}

function doNowCardMarkup(box, index, animation = "top-left") {
  const background = box.backgroundType === "gradient" ? `linear-gradient(135deg, ${box.background1}, ${box.background2})` : box.background1;
  return `<article class="platform-do-now-card" data-do-now-animation="${escapeHtml(animation)}" style="--do-now-index:${index};--do-now-card-background:${escapeHtml(background)};--do-now-text:${escapeHtml(box.color)};--do-now-size:${Number(box.size)}px;--do-now-font:${escapeHtml(box.font)};--do-now-weight:${box.bold ? "700" : "400"};--do-now-style:${box.italic ? "italic" : "normal"};--do-now-decoration:${box.underline ? "underline" : "none"}">${escapeHtml(box.text).replaceAll("\n", "<br>")}</article>`;
}

function doNowPresentationMarkup(post, { controls = true } = {}) {
  const background = post.backgroundType === "gradient" ? `linear-gradient(135deg, ${post.background1}, ${post.background2})` : post.background1;
  return `<section class="platform-do-now-presentation" data-do-now-presentation style="--do-now-background:${escapeHtml(background)}" role="dialog" aria-label="Do Now Post"><header><p>DO NOW</p><h2>${escapeHtml(post.title)}</h2>${controls ? `<div><button type="button" data-action="edit-do-now">Edit</button><button type="button" data-action="hide-do-now">Hide</button></div>` : ""}</header><div class="platform-do-now-stage">${post.boxes.map((box, index) => doNowCardMarkup(box, index, post.animation || "top-left")).join("")}${post.image ? `<img src="${escapeHtml(post.image)}" alt="Do Now visual">` : ""}</div></section>`;
}

function readLiveDoNow() {
  try { return JSON.parse(window.sessionStorage.getItem(DO_NOW_LIVE_KEY) || "null"); } catch { return null; }
}

function syncDoNowPresentation(post = readLiveDoNow()) {
  for (const documentRef of [document, classroomPresentationWindow?.document].filter(Boolean)) {
    documentRef.querySelectorAll("#platform-student-timer-display > [data-do-now-presentation], #platform-second-window-display > [data-do-now-presentation], body > [data-do-now-presentation]").forEach((node) => node.remove());
    if (!post) continue;
    const host = documentRef.querySelector("#platform-student-timer-display") || documentRef.body;
    host.insertAdjacentHTML("beforeend", doNowPresentationMarkup(post, { controls: documentRef === document }));
    if (host.hidden) host.hidden = false;
  }
}

function showDoNow(post) {
  const live = { ...post, live: true };
  window.sessionStorage.setItem(DO_NOW_LIVE_KEY, JSON.stringify(live));
  syncDoNowPresentation(live);
}

function scheduledDoNowForClass(classId) {
  const now = new Date();
  return readDoNowPosts().filter((post) => (post.classIds || [post.classId]).includes(classId) && post.schedule !== "manual").find((post) => post.schedule === "class-start" || (post.schedule === "weekday" && Number(post.weekday) === now.getDay()) || (post.schedule === "date" && post.date === now.toISOString().slice(0, 10))) || null;
}

function doNowEditorMarkup(post) {
  post.classIds = post.classIds?.length ? post.classIds : [post.classId || currentDoNowClassId()];
  const state = session.read();
  const teacherClasses = getClassesForTeacher(state.teacherId);
  const classes = teacherClasses.length ? teacherClasses : [{ id: currentDoNowClassId(), periodLabel: "Current class", displayName: "Current class" }];
  const posts = readDoNowPosts().filter((item) => (item.classIds || [item.classId]).includes(currentDoNowClassId()));
  const classChoices = classes.map((item) => `<label><input type="checkbox" data-do-now-class value="${escapeHtml(item.id)}"${post.classIds.includes(item.id) ? " checked" : ""}> ${escapeHtml(item.periodLabel)} — ${escapeHtml(item.displayName)}</label>`).join("");
  const boxEditors = post.boxes.map((box, index) => `<fieldset class="platform-do-now-box-editor" data-do-now-box="${index}"><legend>Text box ${index + 1}</legend><textarea rows="3" data-do-now-field="text">${escapeHtml(box.text)}</textarea><div class="platform-do-now-format-row"><label>Text color<input type="color" data-do-now-field="color" value="${escapeHtml(box.color)}"></label><label>Size<input type="range" min="18" max="72" data-do-now-field="size" value="${Number(box.size)}"><output>${Number(box.size)} px</output></label><label>Font<select data-do-now-field="font">${["Arial", "Verdana", "Courier New", "Comic Sans MS"].map((font) => `<option${font === box.font ? " selected" : ""}>${font}</option>`).join("")}</select></label><button type="button" data-action="do-now-toggle-format" data-format="bold" aria-pressed="${box.bold}"><b>B</b></button><button type="button" data-action="do-now-toggle-format" data-format="italic" aria-pressed="${box.italic}"><i>I</i></button><button type="button" data-action="do-now-toggle-format" data-format="underline" aria-pressed="${box.underline}"><u>U</u></button></div><div class="platform-do-now-format-row"><label>Text box background<select data-do-now-field="backgroundType"><option value="solid"${box.backgroundType === "solid" ? " selected" : ""}>Solid color</option><option value="gradient"${box.backgroundType === "gradient" ? " selected" : ""}>Gradient</option></select></label><label>Color 1<input type="color" data-do-now-field="background1" value="${box.background1}"></label><label>Color 2<input type="color" data-do-now-field="background2" value="${box.background2}"></label><button type="button" data-action="remove-do-now-box"${post.boxes.length < 2 ? " disabled" : ""}>Remove</button></div></fieldset>`).join("");
  return `<div class="platform-do-now-editor" data-do-now-editor role="dialog" aria-modal="true" aria-labelledby="do-now-editor-title"><div class="platform-do-now-editor-panel"><header><div><p class="platform-command-label">Start-of-class display</p><h2 id="do-now-editor-title">Do Now Post</h2></div><button type="button" data-action="close-do-now-editor">×</button></header><div class="platform-do-now-editor-grid"><section class="platform-do-now-controls"><label>Post title<input data-do-now-root-field="title" value="${escapeHtml(post.title)}"></label><fieldset class="platform-do-now-class-list"><legend>Use this post in</legend>${classChoices}</fieldset><label>Animation<select data-do-now-root-field="animation"><option value="top-left"${(post.animation || "top-left") === "top-left" ? " selected" : ""}>Top to bottom and left to right</option><option value="bottom-right"${post.animation === "bottom-right" ? " selected" : ""}>Bottom to top and right to left</option><option value="fade"${post.animation === "fade" ? " selected" : ""}>Fade only</option><option value="none"${post.animation === "none" ? " selected" : ""}>No animation</option></select></label><div class="platform-do-now-format-row"><label>Post background<select data-do-now-root-field="backgroundType"><option value="solid"${post.backgroundType === "solid" ? " selected" : ""}>Solid color</option><option value="gradient"${post.backgroundType === "gradient" ? " selected" : ""}>Gradient</option></select></label><label>Color 1<input type="color" data-do-now-root-field="background1" value="${post.background1}"></label><label>Color 2<input type="color" data-do-now-root-field="background2" value="${post.background2}"></label></div>${boxEditors}<button type="button" data-action="add-do-now-box">+ Add Text Box</button><div class="platform-do-now-image-drop" tabindex="0">Paste an image here (Ctrl/Command + V), or <label>choose an image<input type="file" accept="image/*" data-do-now-image hidden></label>${post.image ? `<img src="${escapeHtml(post.image)}" alt="Pasted Do Now visual"><button type="button" data-action="remove-do-now-image">Remove image</button>` : ""}</div><fieldset><legend>When should it appear?</legend><label><input type="radio" name="doNowSchedule" value="class-start"${post.schedule === "class-start" ? " checked" : ""}> At the beginning of every class</label><label><input type="radio" name="doNowSchedule" value="weekday"${post.schedule === "weekday" ? " checked" : ""}> On weekday <select data-do-now-root-field="weekday">${["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"].map((day, index) => `<option value="${index}"${Number(post.weekday) === index ? " selected" : ""}>${day}</option>`).join("")}</select></label><label><input type="radio" name="doNowSchedule" value="date"${post.schedule === "date" ? " checked" : ""}> On date <input type="date" data-do-now-root-field="date" value="${post.date || ""}"></label><label><input type="radio" name="doNowSchedule" value="manual"${post.schedule === "manual" ? " checked" : ""}> Show only when I choose</label></fieldset><div class="platform-do-now-actions"><button type="button" data-action="save-do-now">Save Post</button><button type="button" data-action="show-do-now">Save & Show Now</button><button type="button" data-action="copy-do-now">Copy Post</button><button type="button" data-action="hide-do-now">Hide from Class</button></div><label>Saved posts<select data-do-now-saved><option value="">Choose a saved post</option>${posts.map((item) => `<option value="${item.id}"${item.id === post.id ? " selected" : ""}>${escapeHtml(item.title)}</option>`).join("")}</select></label><button type="button" data-action="load-do-now">Open Saved Post</button><button type="button" data-action="delete-do-now">Delete Saved Post</button><p data-do-now-status role="status">Changes appear in the preview immediately.</p></section><section class="platform-do-now-preview"><h3>Live preview</h3>${doNowPresentationMarkup(post, { controls: false })}</section></div></div></div>`;
}

function openDoNowEditor(post = null) {
  doNowDraft = structuredClone(post || blankDoNowPost(currentDoNowClassId()));
  if (doNowDraft.animation === "bottom-right") doNowDraft.animation = "top-left";
  document.querySelector("[data-do-now-editor]")?.remove();
  root.insertAdjacentHTML("beforeend", doNowEditorMarkup(doNowDraft));
  document.querySelector('[data-do-now-root-field="animation"] option[value="bottom-right"]')?.remove();
}

function updateDoNowDraftFromEditor(editor) {
  if (!doNowDraft || !editor) return;
  editor.querySelectorAll("[data-do-now-root-field]").forEach((field) => { doNowDraft[field.dataset.doNowRootField] = field.type === "range" ? Number(field.value) : field.value; });
  doNowDraft.schedule = editor.querySelector('[name="doNowSchedule"]:checked')?.value || "manual";
  doNowDraft.classIds = [...editor.querySelectorAll("[data-do-now-class]:checked")].map((input) => input.value);
  editor.querySelectorAll("[data-do-now-box]").forEach((fieldset) => {
    const box = doNowDraft.boxes[Number(fieldset.dataset.doNowBox)];
    fieldset.querySelectorAll("[data-do-now-field]").forEach((field) => { box[field.dataset.doNowField] = field.type === "range" ? Number(field.value) : field.value; });
  });
  const preview = editor.querySelector(".platform-do-now-preview");
  if (preview) preview.innerHTML = `<h3>Live preview</h3>${doNowPresentationMarkup(doNowDraft, { controls: false })}`;
  if (readLiveDoNow()) showDoNow(doNowDraft);
}

function saveDoNowDraft(show = false) {
  const editor = document.querySelector("[data-do-now-editor]");
  updateDoNowDraftFromEditor(editor);
  if (!doNowDraft.classIds?.length) { const status = editor?.querySelector("[data-do-now-status]"); if (status) status.textContent = "Choose at least one class for this post."; return; }
  doNowDraft.classId = doNowDraft.classIds[0]; doNowDraft.savedAt = Date.now();
  const posts = readDoNowPosts().filter((item) => item.id !== doNowDraft.id); posts.unshift(structuredClone(doNowDraft)); writeDoNowPosts(posts);
  if (show) showDoNow(doNowDraft);
  const status = editor?.querySelector("[data-do-now-status]"); if (status) status.textContent = show ? "Saved and showing on the classroom display now." : "Do Now Post saved for this class.";
}

const classroomPlanAssignments = new Map();

function currentClassPlanSummary(classId) {
  const resources = classResourceSharing.read(classId).audienceRows.flatMap((row) => row.resources).filter(Boolean);
  const settings = missionSettings(classId);
  const tools = activeClassroomTools(classId);
  const selectedTools = settings.tools ?? STUDENT_WORKSHOP_TOOLS.map(({ theme }) => theme);
  const steps = tools.directions ? lessonCardsInPlanOrder(classId, activityDirections.releasedForStudents(classId)) : [];
  const backup = backupAssignments.get(classId);
  const assignments = classroomPlanAssignments.get(classId);
  const google = assignments?.google ?? [];
  const whiteboards = (assignments?.whiteboards ?? []).filter(({ status }) => !status || status === "active");
  const localBoards = readWhiteboardLibrary().filter((board) => board.classId === classId || board.classId === "all");
  const latestBoard = [...localBoards, ...whiteboards].sort((a, b) => (b.savedAt ?? b.assignedAt ?? 0) - (a.savedAt ?? a.assignedAt ?? 0))[0];
  const access = [
    ...resources.map(({ type }) => type),
    ...(steps.length ? ["Lesson steps"] : []),
    ...(tools.extras ? STUDENT_WORKSHOP_TOOLS.filter(({ theme }) => selectedTools.includes(theme)).map(({ name }) => name) : []),
    ...(tools.extras && settings.sidePaths?.length ? ["Side Paths"] : []),
    ...(tools.backup && backup?.status === "released" ? ["Backup Activity"] : []),
    ...(tools.reflection ? ["Captain’s Log"] : []),
    ...(google.length ? ["Google Assignments"] : []),
    ...(whiteboards.length ? ["Whiteboard Assignments"] : []),
  ];
  const activities = [...steps.map(({ title }) => title), ...resources.map(({ title }) => title),
    ...google.map(({ title }) => title), ...whiteboards.map(({ title }) => title),
    ...(tools.backup && backup?.status === "released" ? [backup.title] : [])];
  const memo = teacherMemo.read();
  return {
    activities: [...new Set(activities.filter(Boolean))].join(" • "),
    access: [...new Set(access.filter(Boolean))].join(" • "),
    message: memo.text || (memo.image ? "Classroom image" : ""),
    whiteboard: latestBoard?.title || "",
  };
}

function updateCurrentClassPlanSummary(classId = currentTeacherClass(session.read().teacherId)?.id) {
  const dashboard = document.getElementById("teacher-live-lesson-dashboard");
  if (!classId || dashboard?.dataset.classId !== classId) return;
  for (const [key, value] of Object.entries(currentClassPlanSummary(classId))) {
    const tile = dashboard.querySelector(`[data-plan-card="${key}"]`);
    tile.querySelector(".platform-current-plan-status").textContent = value || "Not set";
  }
}

async function loadClassroomPlanAssignments(classId, state, { refresh = false } = {}) {
  if (!classId || !productionIdentityConfig.enabled || state.teacherId === "teacher-preview-1") return;
  const previous = classroomPlanAssignments.get(classId);
  if (!refresh && (previous?.loading || previous?.loaded)) return;
  const entry = { ...previous, loading: true };
  classroomPlanAssignments.set(classId, entry);
  const [google, whiteboards] = await Promise.all([
    classroomLesson.workspace({ classId, kind: "google-assignments" }),
    classroomLesson.workspace({ classId, kind: "whiteboard-assignments" }),
  ]);
  if (classroomPlanAssignments.get(classId) !== entry) return;
  const active = session.read();
  if (active.role !== PLATFORM_ROLES.TEACHER || active.teacherId !== state.teacherId) {
    classroomPlanAssignments.delete(classId);
    return;
  }
  entry.loading = false;
  entry.loaded = google.ok && whiteboards.ok;
  if (google.ok && entry.google === previous?.google) entry.google = google.assignments;
  if (whiteboards.ok) entry.whiteboards = whiteboards.assignments;
  updateCurrentClassPlanSummary(classId);
}

function currentClassPlanMarkup(classId, teacherId, { detailsOpen = true } = {}) {
  const summary = currentClassPlanSummary(classId);
  const effectiveTimerSchedule = classTimerSchedule.readEffective();
  const timer = currentScheduledLessonTimerState();
  const voiceActivity = readVoiceMeterActivity();
  const voiceDisplayMode = readVoiceMeterDisplayMode();
  const voiceIsOn = Boolean(voiceMeterStream);
  const liveVoiceBody = `<div class="platform-current-plan-live-voice" data-voice-display-mode="${voiceDisplayMode}"><div class="platform-live-voice-heading"><strong data-voice-prediction>${predictedLearningType(0).icon} ${predictedLearningType(0).label}</strong><small>Goal: ${escapeHtml(voiceActivity.label)}</small></div><p class="platform-live-voice-status" data-live-voice-status data-state="${voiceIsOn ? "on" : "off"}"><span aria-hidden="true"></span> Voice Meter is ${voiceIsOn ? "on and listening" : "off"}</p><div class="platform-voice-meter" data-voice-meter data-meter-state="green" style="--voice-meter-level: 0%; --voice-threshold: ${voiceActivity.target}%"><div class="platform-voice-meter-scale" aria-hidden="true"><span>Ready</span><span>Close</span><span>Too loud</span></div><div class="platform-voice-meter-track"><span class="platform-voice-meter-fill"></span><i class="platform-voice-threshold-marker" title="Expected threshold"></i></div><p><strong data-voice-meter-output>0</strong><span aria-hidden="true"> / 100</span></p></div><label>Meter view<select data-voice-meter-display-mode><option value="basic"${voiceDisplayMode === "basic" ? " selected" : ""}>Basic volume</option><option value="prediction"${voiceDisplayMode === "prediction" ? " selected" : ""}>Predicted learning type + threshold</option></select></label><div class="platform-live-voice-actions"><button type="button" data-action="voice-meter-start"${voiceIsOn ? " disabled" : ""}>Turn Voice Meter On</button><button type="button" data-action="voice-meter-stop"${voiceIsOn ? "" : " disabled"}>Turn Off</button><button type="button" data-action="open-voice-meter-display">Open Class View</button></div></div>`;
  const presentationToolControls = `<details class="platform-more-classroom-tools platform-more-classroom-tools-standalone"><summary>More Classroom Tools</summary><div class="platform-live-lesson-tools" aria-labelledby="live-lesson-tools-title"><p class="platform-command-label" id="live-lesson-tools-title">Additional tools</p><div class="platform-live-lesson-tool-buttons"><button type="button" data-action="open-timer-display">Present on This Screen</button><button type="button" data-action="open-amig-anchor-chart">AMIG Anchor Chart</button><button type="button" data-action="open-do-now-editor">Do Now Post</button><button type="button" data-action="open-name-picker-display">Name Picker</button><button type="button" data-action="open-timer-popout">Floating Timer</button></div><p id="classroom-display-help" class="platform-live-lesson-tool-help">Classroom Display opens a separate student-facing window for a projector or smartboard.</p><p data-classroom-window-status role="status"></p></div></details>`;
  const timerVisual = effectiveTimerSchedule.pomodoroEnabled ? presentationTimerVisualState(timer) : currentTimerVisualState(timer);
  const timerPhase = timerVisual.active ? timerVisual.phase : null;
  const timerBody = `<div class="platform-current-plan-timer-widget" data-class-timer-kind="${effectiveTimerSchedule.pomodoroEnabled ? "pomodoro" : "standard"}"><div class="platform-current-plan-timer-wheel" data-timer-ring data-active-phases="${timerPhase ? "true" : "false"}" style="${timerRingStyle(timerVisual)}"><output data-timer-remaining data-timer-phase-color="${timerPhase?.color ?? "default"}">${formatLessonTime(timer.remainingSeconds)}</output></div><div class="platform-current-plan-timer-details"><strong data-timer-phase-name>${escapeHtml(timerPhase?.name ?? "Class Timer")}</strong><span data-current-plan-timer>${escapeHtml(timer.status)} · ${formatLessonTime(timer.remainingSeconds)}</span><small data-current-plan-timer-mode>${effectiveTimerSchedule.pomodoroEnabled ? "Class Pomodoro Timer · phases are active." : "Standard class timer."}</small></div><div class="platform-current-plan-timer-controls" aria-label="Live timer controls"><button type="button" data-action="timer-subtract-minute">− 1 min</button><button type="button" data-action="timer-add-minute">+ 1 min</button><button type="button" data-action="timer-start-or-resume">Start</button><button type="button" data-action="timer-pause">Pause</button><button type="button" data-action="timer-end">End</button><button type="button" data-action="timer-reset">Reset</button></div></div>`;
  const card = (key, title, body, className = "", actionLabel = "Edit", live = false, editAction = "open-current-plan-editor") => `<article class="${className}" data-plan-card="${key}"${live ? ` data-live="true"` : ""}><button type="button" class="platform-current-plan-card-title" data-action="${editAction}" data-current-plan-editor="${key}">${title}<span aria-hidden="true">${actionLabel} ›</span></button>${body}</article>`;
  const lessonDetails = `<details class="platform-current-plan-details"${detailsOpen ? " open" : ""}><summary>Lesson Details and Live Status</summary><div class="platform-current-plan-grid">
    ${[["activities", "Assigned activities"], ["access", "Students can work in"], ["message", "Current message"], ["whiteboard", "Latest whiteboard"]].map(([key, title]) =>
      card(key, title, `<p class="platform-current-plan-status">${escapeHtml(summary[key] || "Not set")}</p>`, "platform-current-plan-textured")).join("")}
  </div></details>`;
  return `<div id="teacher-live-lesson-dashboard" data-class-id="${escapeHtml(classId)}" class="platform-current-class-plan-stack"><section class="platform-current-class-plan platform-current-class-plan-compact" aria-label="Run today’s class controls">${lessonDetails}${presentationToolControls}<div class="platform-current-plan-featured platform-current-plan-grid">${card("timer", "Today’s Class Timer", timerBody, "platform-current-plan-timer-card", "Edit Schedule", timer.status === LESSON_TIMER_STATES.RUNNING || timer.status === LESSON_TIMER_STATES.PAUSED, "open-class-schedule-quick")}${card("voice", "Live Voice Meter", liveVoiceBody, "platform-current-plan-live-voice-card", "History", voiceIsOn)}</div><div class="platform-current-plan-modal" data-current-plan-modal data-current-class-id="${escapeHtml(classId)}" data-current-teacher-id="${escapeHtml(teacherId)}" hidden><div class="platform-current-plan-modal-backdrop" data-action="close-current-plan-editor"></div><section role="dialog" aria-modal="true" aria-labelledby="current-plan-editor-title"><header><h3 id="current-plan-editor-title">Quick edit</h3><button type="button" data-action="close-current-plan-editor" aria-label="Close quick editor">×</button></header><div data-current-plan-editor-content></div><button class="platform-return-current-plan" type="button" data-action="return-current-plan">Return to Today’s Class Plan</button></section></div></section></div>`;
}

function currentClassPlanEditorMarkup(category, classId, teacherId) {
  const resourceState = classResourceSharing.read(classId);
  const resourceEntries = resourceState.audienceRows.flatMap((row) => row.resources.map((resource, index) => resource ? { resource, row, index } : null).filter(Boolean));
  const memo = teacherMemo.read();
  const timer = lessonTimer.read();
  const boards = readWhiteboardLibrary().filter((board) => board.classId === classId || board.classId === "all").sort((a, b) => Number(b.savedAt || 0) - Number(a.savedAt || 0));
  const history = readVoiceMeterHistory();
  const classes = getClassesForTeacher(teacherId);
  if (category === "activities") return `<p><strong>${escapeHtml(currentClassPlanSummary(classId).activities || "No released or assigned activities yet.")}</strong></p><p>Uncheck an activity to remove it from the live student tray.</p><div class="platform-current-plan-editor-list">${resourceEntries.length ? resourceEntries.map(({ resource, row, index }) => `<label><input type="checkbox" data-current-plan-resource-toggle data-resource-row-id="${escapeHtml(row.id)}" data-resource-index="${index}" checked><span><strong>${escapeHtml(resource.title)}</strong><small>${escapeHtml(resource.type)} · ${escapeHtml(row.audienceType === "whole-class" ? "Whole class" : row.audienceLabel || "Selected students")}</small></span></label>`).join("") : `<p>No activities are currently assigned.</p>`}</div><button type="button" data-action="current-plan-open-resources">Add or reorganize activities</button><a href="#${ROUTES.TEACHER_DASHBOARD}" data-action="open-teacher-dashboard-section" data-scroll-target="teacher-mission-workshop">Edit Lesson Steps</a>`;
  if (category === "access") return `<p><strong>${escapeHtml(currentClassPlanSummary(classId).access || "No student work areas configured yet.")}</strong></p><div class="platform-current-plan-editor-list">${resourceEntries.length ? resourceEntries.map(({ resource, row }) => `<p><strong>${escapeHtml(resource.type)}</strong><br>${escapeHtml(resource.title)} · ${escapeHtml(row.audienceType === "whole-class" ? "Whole class" : row.audienceLabel || "Selected students")}</p>`).join("") : `<p>No student resources are live.</p>`}</div><button type="button" data-action="current-plan-open-resources">Change resource access</button><a href="#${ROUTES.TEACHER_DASHBOARD}" data-action="open-teacher-dashboard-section" data-scroll-target="teacher-classroom-tool-choices">Choose Classroom Tools</a>`;
  if (category === "message") return `<label class="platform-current-plan-message">Message shown to students<textarea maxlength="${TEACHER_MEMO_MAX_CHARACTERS}" data-current-plan-message>${escapeHtml(memo.text)}</textarea></label><div class="platform-current-plan-editor-actions"><button type="button" data-action="save-current-plan-message">Save Message</button><button type="button" data-action="clear-current-plan-message">Clear Message</button><button type="button" data-action="open-message-board-quick">Formatting and saved messages</button></div><p data-current-plan-editor-status role="status"></p>`;
  if (category === "timer") return `<p class="platform-current-plan-timer-large" data-current-plan-timer>${escapeHtml(timer.status)} · ${formatLessonTime(timer.remainingSeconds)}</p><div class="platform-current-plan-editor-actions"><button type="button" data-action="timer-start">Start</button><button type="button" data-action="timer-pause">Pause</button><button type="button" data-action="timer-resume">Resume</button><button type="button" data-action="timer-subtract-minute">− 1 minute</button><button type="button" data-action="timer-add-minute">+ 1 minute</button><button type="button" data-action="timer-reset">Reset</button></div><button type="button" data-action="open-today-timer-tools">Open full timer settings</button>`;
  if (category === "whiteboard") return `<p><strong>Latest whiteboard:</strong> ${escapeHtml(currentClassPlanSummary(classId).whiteboard || "No whiteboard yet.")}</p>${boards[0] ? `<img class="platform-current-plan-editor-board" src="${escapeHtml(boards[0].displayImage || boards[0].image)}" alt="Latest saved whiteboard"><p><strong>${escapeHtml(boards[0].title)}</strong> · saved ${new Date(boards[0].savedAt).toLocaleString()}</p>` : `<p>No saved whiteboard is available yet.</p>`}<button type="button" data-action="open-whiteboard">Open Whiteboard</button>`;
  const classHistory = history.filter((item) => item.classId === classId).slice(0, 5);
  return `<p>The meter estimates classroom sound patterns only. It cannot identify a speaker and never records audio.</p>${voiceActivitySummary(history, classId)}<div class="platform-current-plan-editor-list">${classHistory.length ? classHistory.map((item) => `<p><strong>${new Date(item.usedAt).toLocaleDateString()}</strong><br>${escapeHtml(VOICE_METER_ACTIVITIES.find((activity) => activity.key === item.activityMode)?.label || "Classroom sound session")} · ${Math.ceil(item.durationSeconds / 60)} min · ${(soundGoalPercentage([item]) ?? 0) >= readVoiceMeterStarGoal() ? "🙂 Goal achieved" : "Louder than expected"}</p>`).join("") : `<p>No voice-meter sessions have been saved yet.</p>`}</div><label>Compare with another class<select data-class-plan-comparison><option value="">Choose a class</option>${classes.filter((item) => item.id !== classId).map((item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.periodLabel)} — ${escapeHtml(item.displayName)}</option>`).join("")}</select></label>`;
}

function refreshCurrentClassPlan() {
  const current = document.querySelector(".platform-current-class-plan-stack");
  const state = session.read();
  const classId = currentTeacherClass(state.teacherId)?.id;
  if (current && classId) current.outerHTML = currentClassPlanMarkup(classId, state.teacherId, {
    detailsOpen: current.querySelector(".platform-current-plan-details").open,
  });
}

function closeCurrentClassPlanEditor() {
  const modal = document.querySelector("[data-current-plan-modal]");
  if (modal) modal.hidden = true;
}

function whiteboardScheduleLabel(board) {
  if (board.scheduleType === "date" && board.date) {
    const [year, month, day] = board.date.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    return Number.isNaN(date.getTime()) ? board.date : date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  }
  if (board.scheduleType === "weekly" && board.day && board.day !== "any") return `Every ${board.day}`;
  return "No schedule";
}

function scheduledWhiteboardFor(classId, occurrence, now = new Date()) {
  const localDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return readWhiteboardLibrary().find((board) => board.studentDisplay === true
    && (board.classId === "all" || board.classId === classId)
    && ((board.scheduleType === "weekly" && board.day === occurrence.weekday)
      || (board.scheduleType === "date" && board.date === localDate))) ?? null;
}

function currentRoute() {
  return window.location.hash.replace(/^#/, "").replace(/\/$/, "") || ROUTES.WELCOME;
}

function navigate(route, { replace = false } = {}) {
  const nextHash = `#${route}`;
  if (replace) {
    window.location.replace(nextHash);
  } else if (window.location.hash === nextHash) {
    render();
  } else {
    window.location.hash = route;
  }
}

function guardRoute(route, state) {
  const isTeacherRoute = route.startsWith("/teacher/");
  const isStudentRoute = route.startsWith("/student/");

  if (state.role === PLATFORM_ROLES.TEACHER && isStudentRoute) return ROUTES.TEACHER_DASHBOARD;
  if (state.role === PLATFORM_ROLES.STUDENT && isTeacherRoute) return ROUTES.STUDENT_DASHBOARD;
  if (route === ROUTES.TEACHER_DASHBOARD && state.role !== PLATFORM_ROLES.TEACHER) return ROUTES.TEACHER_LOGIN;
  if (route === ROUTES.TEACHER_CLASSES && state.role !== PLATFORM_ROLES.TEACHER) return ROUTES.TEACHER_LOGIN;
  if (route === ROUTES.STUDENT_DASHBOARD && state.role !== PLATFORM_ROLES.STUDENT) return ROUTES.STUDENT_ENTRY;
  if (route === ROUTES.STUDENT_ROSTER && !state.pendingClassId) return ROUTES.STUDENT_ENTRY;
  if (route === ROUTES.STUDENT_IDENTIFIER && (!state.pendingClassId || !state.pendingStudentId)) {
    return state.pendingClassId ? ROUTES.STUDENT_ROSTER : ROUTES.STUDENT_ENTRY;
  }
  return route;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function readTeacherAssignedResearch(classId) {
  try { const all = JSON.parse(window.localStorage.getItem(TEACHER_ASSIGNED_RESEARCH_KEY) || "{}"); const saved = all[classId] || {}; return { topic: String(saved.topic || ""), links: Array.isArray(saved.links) ? saved.links.slice(0, 6) : [] }; }
  catch { return { topic: "", links: [] }; }
}

function writeTeacherAssignedResearch(classId, research) {
  const all = (() => { try { return JSON.parse(window.localStorage.getItem(TEACHER_ASSIGNED_RESEARCH_KEY) || "{}"); } catch { return {}; } })();
  all[classId] = research;
  window.localStorage.setItem(TEACHER_ASSIGNED_RESEARCH_KEY, JSON.stringify(all));
}

function teacherAssignedResearchLinksText(research) { return research.links.map((link) => `${link.title} | ${link.url}`).join("\n"); }
function parseTeacherAssignedResearchLinks(value) {
  const links = [];
  for (const line of String(value || "").split(/\r?\n/).map((item) => item.trim()).filter(Boolean).slice(0, 6)) {
    const separator = line.indexOf("|"), title = separator >= 0 ? line.slice(0, separator).trim() : "Approved research resource", rawUrl = (separator >= 0 ? line.slice(separator + 1) : line).trim();
    try { const url = new URL(rawUrl); if (url.protocol !== "https:") throw new Error(); links.push({ title: title.slice(0, 80) || "Approved research resource", url: url.href }); } catch { return { ok: false, reason: `Check this link: ${rawUrl}` }; }
  }
  return { ok: true, links };
}

function readTeacherResearchLinkBank() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(TEACHER_RESEARCH_LINK_BANK_KEY) || "[]");
    return Array.isArray(saved) ? saved.filter((group) => group?.id && group?.title && Array.isArray(group.links)).slice(0, 24) : [];
  } catch { return []; }
}

function writeTeacherResearchLinkBank(groups) {
  window.localStorage.setItem(TEACHER_RESEARCH_LINK_BANK_KEY, JSON.stringify(groups.slice(0, 24)));
}

function teacherResearchLinkBankMarkup(groups, assignedResearch) {
  if (!groups.length) return `<p class="platform-research-bank-empty">No saved link groups yet. Create one below for a topic you expect to use again.</p>`;
  return groups.map((group) => {
    const isAssigned = group.title === assignedResearch.topic && group.links.length === assignedResearch.links.length && group.links.every((link, index) => link.url === assignedResearch.links[index]?.url);
    return `<article class="platform-research-bank-card">
      <div><h4>${escapeHtml(group.title)}</h4>${group.topic ? `<p>${escapeHtml(group.topic)}</p>` : ""}<small>${group.links.length} approved link${group.links.length === 1 ? "" : "s"}</small></div>
      <ul>${group.links.map((link) => `<li><a href="${escapeHtml(link.url)}" target="_blank" rel="noopener">${escapeHtml(link.title)}</a></li>`).join("")}</ul>
      <div class="platform-actions"><button type="button" data-action="assign-research-bank-group" data-research-group-id="${escapeHtml(group.id)}"${isAssigned ? " disabled" : ""}>${isAssigned ? "Assigned to This Class" : "Assign to This Class"}</button><button type="button" data-action="delete-research-bank-group" data-research-group-id="${escapeHtml(group.id)}">Delete Group</button></div>
    </article>`;
  }).join("");
}

function memoSegmentsMarkup(state) {
  const segments = state.segments?.length ? state.segments : [{ text: state.text, color: state.color, size: state.size, style: state.style }];
  return segments.map((segment) => `<span data-memo-color="${segment.color}" data-memo-size="${segment.size}" data-memo-style="${segment.style}">${escapeHtml(segment.text)}</span>`).join("");
}

function currentEvidenceActivity() {
  const state = session.read();
  const classId = state.role === PLATFORM_ROLES.STUDENT ? state.classId : currentTeacherClass(state.teacherId)?.id;
  if (state.role === PLATFORM_ROLES.STUDENT && activeClassroomTools(classId).backup && isUsingBackupAssignment(state)) {
    const assignment = backupAssignments.get(state.classId);
    if (assignment?.status === "released") return assignment.title;
  }
  const configured = missionSettings(classId).activity;
  if (configured !== undefined) return configured;
  if (productionIdentityConfig.enabled && state.role === PLATFORM_ROLES.STUDENT && state.studentId !== "student-preview-1") return "";
  return todaysMission.read().title || "";
}

function teacherClassOptions(teacherId) {
  return productionIdentityConfig.enabled && teacherId !== "teacher-preview-1"
    ? productionTeacherClasses
    : getClassesForTeacher(teacherId);
}

function teacherClassLabel(classroom) {
  return classroom.periodLabel ? `${classroom.periodLabel} — ${classroom.displayName}` : classroom.displayName;
}

function classSharingPreference(teacherId) {
  return `thinkamigbob.share-with-all-classes.${teacherId}`;
}

function offerActivitySharing(classId, activity, saveForClass, { linkedAssignments = false } = {}) {
  const state = session.read();
  if (state.role !== PLATFORM_ROLES.TEACHER || !state.teacherId || !classId) return;
  const classes = teacherClassOptions(state.teacherId).filter((item) => item.id !== classId);
  if (!classes.length) return;
  const preference = classSharingPreference(state.teacherId);
  const dialog = document.createElement("dialog");
  dialog.className = "platform-class-sharing";
  dialog.setAttribute("aria-labelledby", "class-sharing-title");
  dialog.innerHTML = `<form>
    <h2 id="class-sharing-title">Use this in other classes?</h2>
    <p>${escapeHtml(activity)}</p>
    ${linkedAssignments ? "<p>Linked assignments use an active assignment with the same title in each selected class.</p>" : ""}
    <fieldset>
      <legend>Choose other classes</legend>
      <label><input type="checkbox" data-share-all> All other classes</label>
      ${classes.map((item) => `<label><input type="checkbox" name="classId" value="${escapeHtml(item.id)}"> ${escapeHtml(teacherClassLabel(item))}</label>`).join("")}
    </fieldset>
    <p role="status"></p>
    <div class="platform-actions">
      <button type="submit" disabled>Share with selected classes</button>
      <button type="button" data-share-close>Done</button>
    </div>
  </form>`;
  const form = dialog.querySelector("form");
  const all = form.querySelector("[data-share-all]");
  const choices = [...form.querySelectorAll('[name="classId"]')];
  const submit = form.querySelector('[type="submit"]');
  const close = form.querySelector("[data-share-close]");
  const status = form.querySelector('[role="status"]');
  const completed = new Set();
  let saving = false;
  const sync = () => {
    const available = choices.filter((choice) => !choice.disabled);
    const selected = available.filter((choice) => choice.checked);
    all.checked = available.length > 0 && selected.length === available.length;
    all.indeterminate = selected.length > 0 && !all.checked;
    all.disabled = saving || !available.length;
    submit.disabled = saving || !selected.length;
  };
  choices.forEach((choice) => { choice.checked = window.localStorage.getItem(preference) === "true"; });
  form.addEventListener("change", (event) => {
    if (event.target === all) choices.filter((choice) => !choice.disabled).forEach((choice) => { choice.checked = all.checked; });
    sync();
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (saving || submit.disabled || session.read().teacherId !== state.teacherId) return;
    const selected = choices.filter((choice) => choice.checked && !choice.disabled);
    saving = true;
    sync();
    close.disabled = true;
    choices.forEach((choice) => { choice.disabled = true; });
    status.textContent = "Sharing…";
    const failures = [];
    for (const choice of selected) {
      try {
        if (!await saveForClass(choice.value)) throw new Error("Couldn’t save.");
        completed.add(choice.value);
      } catch (error) {
        const name = teacherClassLabel(classes.find((item) => item.id === choice.value));
        failures.push(`${name} (${error.message || "Couldn’t save."})`);
      }
    }
    choices.forEach((choice) => { choice.disabled = completed.has(choice.value); });
    status.textContent = [
      completed.size ? `Shared with ${completed.size} other ${completed.size === 1 ? "class" : "classes"}.` : "",
      failures.length ? `Couldn’t share with ${failures.join("; ")} You can retry those classes.` : "",
    ].filter(Boolean).join(" ");
    saving = false;
    close.disabled = false;
    sync();
    (submit.disabled ? close : status).focus();
  });
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("cancel", (event) => { if (saving) event.preventDefault(); });
  dialog.addEventListener("close", () => dialog.remove(), { once: true });
  status.tabIndex = -1;
  document.body.append(dialog);
  sync();
  dialog.showModal();
}

function offerLessonStepSharing(classId, card) {
  offerActivitySharing(classId, card.title, (target) => shareLessonStep(target, card), {
    linkedAssignments: card.resources?.some(({ url }) => lessonAssignmentReference(url)),
  });
}

async function shareLessonStep(classId, card) {
  const resources = [];
  for (const resource of card.resources || []) {
    const reference = lessonAssignmentReference(resource.url);
    if (!reference) {
      resources.push(resource);
      continue;
    }
    const result = await classroomLesson.workspace({ classId, kind: `${reference.type}-assignments` });
    if (!result.ok) throw new Error("Couldn’t load this class’s assigned activities.");
    const matches = result.assignments.filter(({ title, status }) =>
      title === resource.title && (!status || status === "active"));
    if (reference.type === "whiteboard" ? matches.length !== 1 : !matches.length) {
      throw new Error(`Assign “${resource.title}” in this class first, or attach the activity there manually.`);
    }
    const key = reference.type === "whiteboard" ? matches[0].id : matches[0].title;
    resources.push({ ...resource, url: `./?lesson-${reference.type}=${encodeURIComponent(key)}` });
  }
  const stableKey = new TextEncoder().encode(JSON.stringify([classId, card.id]));
  const digest = await crypto.subtle.digest("SHA-256", stableKey);
  const id = "shared-" + Array.from(new Uint8Array(digest).slice(0, 16), (byte) => byte.toString(16).padStart(2, "0")).join("");
  const sharedCard = { ...card, id, resources };
  if (productionIdentityConfig.enabled && session.read().teacherId !== "teacher-preview-1") {
    const target = await classroomLesson.teacherSteps(classId);
    if (!target.ok) return false;
    const existing = target.steps.find((step) => step.id === id);
    const order = existing?.order ?? target.steps.reduce((next, step) =>
      step.id === backupAssignmentId(classId) ? next : Math.max(next, Number(step.order || 0) + 1), 0);
    const result = await classroomLesson.saveStep({ classId, step: lessonStepForService(sharedCard, order) });
    if (!result.ok) return false;
  }
  const local = activityDirections.saveCard(classId, sharedCard);
  if (local.ok && card.status === "released") activityDirections.release(classId, local.card.id);
  else if (local.ok) activityDirections.withdraw(classId, local.card.id);
  return true;
}

function teacherClassSelectMarkup(teacherId) {
  const selected = currentTeacherClass(teacherId);
  const classes = teacherClassOptions(teacherId);
  return `<select data-current-teacher-class${classes.length ? "" : " disabled"}>${classes.length ? classes.map((item) => `<option value="${escapeHtml(item.id)}"${item.id === selected?.id ? " selected" : ""}>${escapeHtml(teacherClassLabel(item))}</option>`).join("") : '<option>No classes available</option>'}</select>`;
}

function currentTeacherClass(teacherId) {
  const classes = teacherClassOptions(teacherId);
  const selected = productionIdentityConfig.enabled && teacherId !== "teacher-preview-1"
    ? window.sessionStorage.getItem(PRODUCTION_CURRENT_CLASS_KEY)
    : classSetupProfiles.read().currentClassId;
  return classes.find((item) => item.id === selected) ?? classes[0];
}

function preserveCurrentClassSetup(classId) {
  if (!classId) return;
  const current = classSetupProfiles.profile(classId) ?? {};
  classSetupProfiles.save(classId, { ...current, schedule: classTimerSchedule.read(), memo: teacherMemo.read(), mission: todaysMission.read() });
}

function classReadiness(classId) {
  return { mission: "previous", timer: "saved", safeguards: "saved", ...(classSetupProfiles.profile(classId)?.readiness ?? {}) };
}

function currentRotationWeek(classId) {
  const saved = Number(missionSettings(classId).activeWeek ?? classSetupProfiles.profile(classId)?.rotationWeek);
  if (Number.isInteger(saved) && saved >= 1 && saved <= 7) return saved;
  return weeklyReflections.activeCaptainLogWeek(classId);
}

function saveCurrentRotationWeek(classId, requestedWeek) {
  const week = Math.max(1, Math.min(7, Number(requestedWeek) || 1));
  const profile = classSetupProfiles.profile(classId) ?? {};
  classSetupProfiles.save(classId, { ...profile, rotationWeek: week });
  weeklyReflections.setActiveCaptainLogWeek(classId, week);
  void saveMissionSettings(classId, { activeWeek: week });
  return week;
}

function automaticGoalsForClass(classId) {
  const classRecord = getClassById(classId);
  const resources = classResourceSharing.read(classId).audienceRows.flatMap((row) => row.resources);
  const goals = [];
  if (resources.some((item) => /design a space bedroom/i.test(item?.title))) goals.push("Build a Shelter");
  resources.forEach((item) => {
    if (item?.title && !/design a space bedroom/i.test(item.title)) goals.push(`Complete and reflect on ${item.title}`);
  });
  if (!goals.length && Number(classRecord?.grade || 5) === 5) goals.push("Build a Shelter");
  return [...new Set(goals)].slice(0, 6);
}

function iCanGoal(goal) {
  const text = String(goal || "").trim().replace(/[.]+$/, "");
  if (!text) return "";
  if (/^I can\b/i.test(text)) return `${text}.`;
  return `I can ${text.charAt(0).toLowerCase()}${text.slice(1)}.`;
}

function suggestedClassTimeline(classId) {
  const profile = classSetupProfiles.profile(classId) ?? {};
  const classMinutes = Number(profile.schedule?.durationMinutes || classTimerSchedule.read().durationMinutes) || 45;
  const duration = Math.max(15, classMinutes);
  const launch = Math.max(3, Math.round(duration * 0.15));
  const reflect = Math.max(5, Math.round(duration * 0.2));
  const work = Math.max(5, duration - launch - reflect);
  return { classMinutes, duration, summary: `${launch} min launch · ${work} min work time · ${reflect} min reflection` };
}

function todaysGoalInputsMarkup(classId) {
  const profile = classSetupProfiles.profile(classId) ?? {};
  const timeline = suggestedClassTimeline(classId);
  const automatic = automaticGoalsForClass(classId);
  const savedGoals = missionSettings(classId).goals;
  const goals = (savedGoals ?? (profile.todayGoalsMode === "custom" ? profile.todayGoals ?? [] : automatic)).map(iCanGoal).filter(Boolean);
  return `<div class="platform-quick-goals" data-quick-goals data-goals-mode="${profile.todayGoalsMode === "custom" ? "custom" : "automatic"}"><div><h4>Today’s “I Can” Goals</h4><p>${profile.todayGoalsMode === "custom" ? "Teacher-edited student goals" : "Suggested automatically from the class grade, mission goal, and selected activities"}</p><p class="platform-quick-goals-timeline"><strong>Suggested timeline:</strong> ${escapeHtml(timeline.summary)}<br><small>${timeline.duration === timeline.classMinutes ? `Based on the selected ${timeline.classMinutes}-minute class duration.` : `Your class duration is ${timeline.classMinutes} minutes. The suggested timeline uses a minimum of ${timeline.duration} minutes.`} To change it, go to <a href="#${ROUTES.TEACHER_CLASSES}" data-action="open-manage-classes-section" data-scroll-target="teacher-class-schedule">Manage Classes → Class Schedule</a> and edit <strong>Class duration in minutes</strong>.</small></p></div><div data-quick-goal-list>${goals.length ? goals.map((goal, index) => `<label>I Can Goal ${index + 1}<span><input name="todayGoal" maxlength="90" value="${escapeHtml(goal)}"><button type="button" data-action="delete-quick-goal" aria-label="Delete I Can goal ${index + 1}">Delete</button></span></label>`).join("") : `<p data-no-quick-goals>No goal is currently assigned.</p>`}</div><button type="button" data-action="add-quick-goal">+ Add an I Can Goal</button></div>`;
}

function blankClassSchedule() {
  return { enabled: false, weekdays: [...WEEKDAYS], startTime: "08:00", durationMinutes: 45, timeZone: "America/New_York", yellowSound: "Bird Chirping", redSound: "Cardinal", endSound: "Choir — Heavenly Transition", pomodoroEnabled: false, phases: recommendedTimerPhases(45) };
}

function activateClassSetup(classId) {
  const profile = classSetupProfiles.profile(classId);
  classTimerSchedule.save(profile?.schedule ?? blankClassSchedule());
  if (profile?.memo?.text) teacherMemo.save(profile.memo.text, profile.memo); else teacherMemo.clear();
  if (profile?.mission?.title) todaysMission.save(profile.mission); else todaysMission.clear();
  if (!profile) preserveCurrentClassSetup(classId);
}

function ensureClassSetupProfile(classId) {
  if (classId && !classSetupProfiles.profile(classId)) preserveCurrentClassSetup(classId);
}

const TEACHER_WEBPAGE_CATALOG = Object.freeze([
  { category: "Missions", title: "STEM Missions Home", detail: "Main starting page for the STEM Missions website.", url: "https://sites.google.com/ravennaschools.us/steminbobwarts/home-start" },
  { category: "Grade Hubs", title: "Grade 3/4 Mission Hub", detail: "Activity library page for Grade 3 and Grade 4 classes.", url: "https://sites.google.com/ravennaschools.us/steminbobwarts/grade-34" },
  { category: "Grade Hubs", title: "Grade 5/6 Mission Hub", detail: "Activity library page for Grade 5 and Grade 6 classes.", url: "https://sites.google.com/ravennaschools.us/steminbobwarts/grade-5" },
  { category: "Tools", title: "STEM Builder", detail: "Open the THINKamigBOB design-and-build workspace.", url: "../index.html" },
]);

function classSetupSharingMarkup(teacherId, location) {
  const classes = teacherClassOptions(teacherId);
  const current = currentTeacherClass(teacherId);
  return `<section class="platform-class-setup-sharing${location === "manage" ? " platform-manage-step" : ""}" data-class-sharing-location="${location}"${location === "manage" ? ' data-manage-step="3"' : ""} aria-labelledby="class-sharing-${location}">
    ${location === "manage" ? `<div class="platform-manage-step-heading"><span aria-hidden="true">3</span><div>` : ""}<p class="platform-command-label">Reuse classroom settings</p>
    <h3 id="class-sharing-${location}">Share Classroom Setup</h3>
    ${location === "manage" ? `<p>Save time by copying only the settings you choose.</p></div></div>` : ""}
    ${location === "manage" ? `<label><input type="checkbox" data-class-sharing-default${window.localStorage.getItem(classSharingPreference(teacherId)) === "true" ? " checked" : ""}> Preselect all other classes when sharing activities on this browser</label>` : ""}
    <label>Current class${teacherClassSelectMarkup(teacherId)}</label>
    <fieldset><legend>Apply to</legend>${classes.filter((item) => item.id !== current?.id).map((item) => `<label><input type="checkbox" data-class-setup-target value="${escapeHtml(item.id)}"> ${escapeHtml(teacherClassLabel(item))}</label>`).join("")}<label><input type="checkbox" data-class-setup-all> All other classes</label></fieldset>
    <fieldset><legend>Copy only</legend><label><input type="checkbox" data-class-setup-component="timer" checked> Timer schedule, Pomodoro phases, and sounds</label><label><input type="checkbox" data-class-setup-component="memo" checked> Teacher Memo and presentation formatting</label><label><input type="checkbox" data-class-setup-component="resources" checked> Today’s resource slots and audiences</label><label><input type="checkbox" data-class-setup-component="reflection" checked> What I Learned Today Requirement</label></fieldset>
    <button type="button" data-action="apply-class-setup">Apply Selected Setup</button>
    <p data-class-setup-status role="status" aria-live="polite">Nothing is copied until you confirm.</p>
    ${location === "manage" ? `<a class="platform-button platform-button-secondary platform-back-to-today" href="#${ROUTES.TEACHER_DASHBOARD}">← Back to Today</a>` : ""}
  </section>`;
}

function classResourceTeacherMarkup(classId) {
  const state = classResourceSharing.read(classId);
  const roster = getRosterForClass(classId);
  const prepared = state.prepared ?? { title: "", type: "Mission Activity", url: "", release: "manual" };
  const pickerOpen = ["Mission Activity", "Side Path", "Webpage"].includes(prepared.type);
  const releaseLabels = { manual: "Push manually", "class-start": "At class start", purple: "Blue starter phase", green: "Green main activity", yellow: "Gold five-minute warning", red: "Red cleanup or exit" };
  const groupRows = state.audienceRows.filter((row) => ["teacher-group", "random-group"].includes(row.audienceType));
  const groupedStudentIds = new Set(groupRows.flatMap((row) => row.audienceIds));
  const groupStudentList = (row, assignedOnly = false) => roster.filter((student) => !assignedOnly || row.audienceIds.includes(student.id)).map((student) => `<label class="platform-group-student${row.audienceIds.includes(student.id) ? " is-assigned" : ""}" draggable="true" data-group-student-id="${escapeHtml(student.id)}"><input type="checkbox" data-resource-audience-student data-resource-row-id="${escapeHtml(row.id)}" value="${escapeHtml(student.id)}"${row.audienceIds.includes(student.id) ? " checked" : ""}> ${escapeHtml(student.displayName)}</label>`).join("");
  const audienceRows = state.audienceRows.map((row, rowIndex) => {
    const selectedNames = roster.filter((student) => row.audienceIds.includes(student.id)).map((student) => student.displayName);
    const audienceSummary = row.audienceType === "whole-class" ? "Whole class" : selectedNames.length ? selectedNames.join(", ") : "Choose students";
    const slots = `<div class="platform-class-resource-tray" aria-label="Activity slots for ${escapeHtml(audienceSummary)}">${Array.from({ length: row.slotCount }, (_, index) => { const item = row.resources[index]; const lastEmpty = !item && index === row.slotCount - 1; return `<article><button class="platform-resource-slot-button" type="button" data-action="edit-resource-slot" data-resource-row-id="${escapeHtml(row.id)}" data-resource-slot-index="${index}"><span class="platform-command-label">Slot ${index + 1}</span>${item ? `<strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.type)}</small>` : `<strong>Choose a resource</strong><small>Click this slot to add one</small>`}</button>${item ? `<label class="platform-active-resource-choice"><input type="checkbox" data-active-resource-toggle data-resource-row-id="${escapeHtml(row.id)}" data-resource-index="${index}" checked> Show to ${escapeHtml(audienceSummary)}</label>` : ""}${lastEmpty && row.slotCount > 4 ? `<button type="button" data-action="remove-resource-slot" data-resource-row-id="${escapeHtml(row.id)}">Delete Empty Slot</button>` : ""}</article>`; }).join("")}</div>`;
    const groupName = ["teacher-group", "random-group"].includes(row.audienceType) ? `<label class="platform-group-name">Group name<input data-resource-group-name data-resource-row-id="${escapeHtml(row.id)}" value="${escapeHtml(row.audienceLabel)}" placeholder="Example: Blue Team"></label>` : "";
    const picker = row.audienceType === "whole-class" ? "" : row.audienceType === "students"
      ? `<fieldset class="platform-resource-student-picker"><legend>Choose individual students</legend>${groupStudentList(row)}</fieldset>`
      : `<fieldset class="platform-resource-student-picker platform-group-dropzone${row.audienceType === "random-group" ? " is-random-group" : ""}" data-group-drop-row-id="${escapeHtml(row.id)}"><legend>${row.audienceType === "random-group" ? `Students randomly assigned to ${escapeHtml(row.audienceLabel)}` : `Choose students for ${escapeHtml(row.audienceLabel)}`}</legend><p>${row.audienceType === "random-group" ? "Only this group’s assigned students appear here. Drag students between group rows to adjust the random result." : "The full class roster appears here. Click names to add them, or drag a student here from another group."}</p>${groupStudentList(row, row.audienceType === "random-group")}</fieldset>`;
    const assignmentControl = rowIndex === 0 ? `<p class="platform-primary-assignment-label"><strong>Main assignment:</strong> ${escapeHtml(row.audienceType === "whole-class" ? "Whole class" : row.audienceType === "students" ? "Individual students" : row.audienceType === "teacher-group" ? "Teacher-chosen groups" : "Random groups")}</p>` : `<label>Exception assignment method<select data-resource-audience-type data-resource-row-id="${escapeHtml(row.id)}"><option value="whole-class"${row.audienceType === "whole-class" ? " selected" : ""}>Whole class</option><option value="students"${row.audienceType === "students" ? " selected" : ""}>Individual students</option><option value="teacher-group"${row.audienceType === "teacher-group" ? " selected" : ""}>Teacher-chosen group</option><option value="random-group"${row.audienceType === "random-group" ? " selected" : ""}>Random group</option></select></label>`;
    return `<section class="platform-resource-audience-row${row.audienceType === "random-group" ? " platform-random-group-row" : ""}" data-resource-audience-row="${escapeHtml(row.id)}"><div class="platform-resource-audience-heading"><div><p class="platform-command-label">${rowIndex === 0 ? "Main resource assignment" : row.audienceType === "random-group" ? "Randomly created exception group" : `Different assignment ${rowIndex}`}</p><h4>${escapeHtml(row.audienceType === "whole-class" ? "Whole class" : row.audienceLabel || audienceSummary)}</h4>${row.audienceType !== "whole-class" ? `<p>${escapeHtml(selectedNames.length ? selectedNames.join(", ") : "No students selected yet")}</p>` : ""}</div>${rowIndex ? `<button type="button" data-action="remove-resource-audience" data-resource-row-id="${escapeHtml(row.id)}">Remove This Assignment</button>` : ""}</div>${assignmentControl}${groupName}${picker}${slots}<button class="platform-add-resource-slot" type="button" data-action="add-resource-slot" data-resource-row-id="${escapeHtml(row.id)}">+ Add an Additional Slot</button></section>`;
  }).join("");
  const usesGroups = ["teacher-group", "random-group"].includes(state.assignmentMode) || groupRows.length > 0;
  const groupTools = usesGroups ? `<section class="platform-resource-group-builder"><p class="platform-command-label">Group setup</p><h4>Create or Reuse Groups</h4><p>This area creates group rows. Student membership and resources are managed in the rows below.</p><div class="platform-random-group-controls"><label>Students per random group<input type="number" min="1" max="${Math.max(1, roster.length)}" value="3" data-random-group-size></label><button type="button" data-action="build-random-groups">Create Random Groups</button><button type="button" data-action="add-teacher-group">+ Create a Teacher-Chosen Group</button></div>${groupRows.length ? `<div class="platform-unassigned-students" data-group-drop-row-id="unassigned"><strong>Not assigned to a group</strong>${roster.filter((student) => !groupedStudentIds.has(student.id)).map((student) => `<span draggable="true" data-group-student-id="${escapeHtml(student.id)}">${escapeHtml(student.displayName)}</span>`).join("") || `<span>Everyone is assigned.</span>`}</div>` : ""}<div class="platform-group-preset-controls"><label>Name these group settings<input data-group-set-name maxlength="60" placeholder="Example: Workshop Teams"></label><button type="button" data-action="save-group-set">Save Group Settings</button>${state.savedGroupSets.length ? `<label>Reuse past group settings<select data-saved-group-set><option value="">Choose saved groups</option>${state.savedGroupSets.map((set) => `<option value="${escapeHtml(set.id)}">${escapeHtml(set.name)}</option>`).join("")}</select></label><button type="button" data-action="apply-group-set">Use Saved Groups</button>` : ""}</div></section>` : "";
  const assignmentChooser = `<section class="platform-resource-assignment-chooser"><h4>How do you want today’s resources assigned?</h4><label>Main assignment method<select data-resource-plan-mode><option value="whole-class"${state.assignmentMode === "whole-class" ? " selected" : ""}>Whole class</option><option value="students"${state.assignmentMode === "students" ? " selected" : ""}>Individual students</option><option value="teacher-group"${state.assignmentMode === "teacher-group" ? " selected" : ""}>Teacher-chosen groups</option><option value="random-group"${state.assignmentMode === "random-group" ? " selected" : ""}>Random groups</option></select></label><label>Will any students need resources assigned a different way?<select data-resource-exceptions-enabled><option value="no"${state.exceptionsEnabled ? "" : " selected"}>No</option><option value="yes"${state.exceptionsEnabled ? " selected" : ""}>Yes</option></select></label>${state.exceptionsEnabled ? `<div class="platform-resource-exception-controls"><label>Different assignment method<select data-resource-exception-type>${[["whole-class", "Whole class"], ["students", "Individual students"], ["teacher-group", "Teacher-chosen group"], ["random-group", "Random group"]].filter(([value]) => value !== state.assignmentMode).map(([value, label]) => `<option value="${value}">${label}</option>`).join("")}</select></label><button type="button" data-action="add-resource-exception">+ Add Different Assignment</button></div>` : ""}</section>`;
  return `<section id="teacher-todays-resources" class="platform-command-card platform-class-resource-sharing platform-visual-zone platform-zone-create" data-class-resource-teacher aria-labelledby="class-resource-title">
    <p class="platform-command-label">Prepare and assign</p>
    <h2 id="class-resource-title">Today’s Resources</h2>
    ${assignmentChooser}
    ${groupTools}
    ${audienceRows}
    <a class="platform-button platform-button-secondary" href="#${ROUTES.TEACHER_CLASSES}" data-action="open-manage-classes-section" data-scroll-target="teacher-class-sharing">Share Resource Settings With Other Classes</a>
    <details class="platform-class-resource-editor">
      <summary hidden>Choose a resource</summary>
      <h4>Choose a Resource for the Selected Slot</h4>
      <p>Select a catalog activity or add another resource. Saving updates the slot you clicked.</p>
    <form data-form="class-resource" novalidate>
      <input type="hidden" name="rowId" value="whole-class"><input type="hidden" name="slot" value="0">
      <label>Resource type<select name="type" data-class-resource-type>${RESOURCE_TYPES.map((type) => `<option${prepared.type === type ? " selected" : ""}>${type}</option>`).join("")}</select></label>
      <section class="platform-resource-picker" data-resource-picker data-picker-mode="${prepared.type === "Side Path" ? "side-path" : "mission"}"${pickerOpen ? "" : " hidden"} aria-label="Activity library">
        <div data-resource-picker-mission${prepared.type === "Mission Activity" ? "" : " hidden"}>
          <p class="platform-command-label">Mission Activity library</p><h4>Choose a grade and weekly goal</h4>
          <div class="platform-resource-grade-row" aria-label="Grade level"><button type="button" disabled>Grade 3 · catalog pending</button><button type="button" disabled>Grade 4 · catalog pending</button><button type="button" aria-pressed="true">Grade 5</button></div>
          <div class="platform-resource-browser-list" aria-label="Grade 5 weekly goals">
            <article class="platform-resource-browser-item" tabindex="0"><strong>Weekly Goal: Build a Shelter</strong><span>Hover or focus to see activities</span>
              <div class="platform-resource-browser-children"><button type="button" data-action="select-catalog-resource" data-resource-type="Mission Activity" data-resource-title="Design a Space Bedroom" data-resource-url="https://docs.google.com/presentation/d/1GzkVODaIdAweiSCuFxJC3NOAQEE8GmwdMO7z05Inx64/edit?usp=drivesdk"><strong>Design a Space Bedroom</strong><span>Hover for the quick preparation view</span><span class="platform-resource-activity-detail"><b>Goal:</b> Design a usable shelter space.<br><b>Materials:</b> basic design supplies; paper planning or a teacher-approved model.</span></button></div>
            </article>
          </div>
        </div>
        <div data-resource-picker-side-path${prepared.type === "Side Path" ? "" : " hidden"}>
          <p class="platform-command-label">Side Path library</p><h4>Choose a Side Path</h4><p>Hover or keyboard-focus a path to preview its verified activities.</p>
          <div class="platform-resource-browser-list">${["Create", "Design", "Build", "Think", "Code"].map((topic) => `<article class="platform-resource-browser-item" tabindex="0"><strong>${topic}</strong><span>Hover or focus to view activities</span><div class="platform-resource-browser-children"><p>No verified ${topic} activities have been imported yet.</p></div></article>`).join("")}</div>
        </div>
        <div data-resource-picker-webpage${prepared.type === "Webpage" ? "" : " hidden"}>
          <p class="platform-command-label">Teacher webpage library</p><h4>Choose the pages students may use</h4><p>Search or filter this private teacher list. Students see only the pages you select.</p>
          <div class="platform-resource-webpage-tools">
            <label>Find a page<input type="search" data-webpage-search placeholder="Search page names"></label>
            <label>Page group<select data-webpage-category><option value="all">All page groups</option>${[...new Set(TEACHER_WEBPAGE_CATALOG.map((page) => page.category))].map((category) => `<option value="${escapeHtml(category.toLowerCase())}">${escapeHtml(category)}</option>`).join("")}</select></label>
          </div>
          <div class="platform-resource-webpage-list">
            ${TEACHER_WEBPAGE_CATALOG.map((page, index) => `<article data-webpage-catalog-item data-webpage-category-value="${escapeHtml(page.category.toLowerCase())}" data-webpage-search-value="${escapeHtml(`${page.title} ${page.category} ${page.detail}`.toLowerCase())}"><label><input type="checkbox" data-webpage-selection value="${index}"${state.activeResources.some((resource) => resource.type === "Webpage" && resource.url === page.url) ? " checked" : ""}><span><small>${escapeHtml(page.category)}</small><strong>${escapeHtml(page.title)}</strong><span>${escapeHtml(page.detail)}</span></span></label></article>`).join("")}
          </div>
          <p data-webpage-empty hidden>No pages match that search. You can add the page address below.</p>
          <div class="platform-resource-webpage-actions"><button type="button" data-action="show-selected-webpages">Show Selected Pages to Students</button><button type="button" data-action="use-custom-webpage">Add Another Webpage</button></div>
          <p class="platform-resource-webpage-note">For another page from your website, choose <b>Add Another Webpage</b>, then enter its name and address in the fields below.</p>
        </div>
      </section>
      <details class="platform-custom-resource-fields" data-custom-resource-fields><summary>Add a resource that is not listed</summary>
        <label>Student-facing title<input name="title" maxlength="80" value="${escapeHtml(prepared.title)}" placeholder="Example: Bridge Design Builder"></label>
        <label>Resource address<input name="url" type="url" value="${escapeHtml(prepared.url)}" placeholder="https://… or platform path"></label>
        <p>The address is needed only for a custom page. Catalog pages already have their addresses saved.</p>
      </details>
      <label>Release<select name="release">${RESOURCE_RELEASES.map((release) => `<option value="${release}"${prepared.release === release ? " selected" : ""}>${releaseLabels[release]}</option>`).join("")}</select></label>
      <div class="platform-class-resource-actions"><button type="button" data-action="prepare-class-resource">Save for Later</button><button type="button" data-action="push-class-resource">Show on Student Page</button></div>
      <p data-class-resource-status role="status">${state.audienceRows.some((row) => row.resources.length) ? "Resource assignments are ready. Click any slot to add or change its resource." : state.prepared ? `Ready: ${escapeHtml(prepared.title)} · ${escapeHtml(releaseLabels[prepared.release])}` : "Click a slot above to begin."}</p>
    </form>
    <details class="platform-class-resource-saved"><summary>Saved for Later (${state.saved.length})</summary><div>${state.saved.length ? state.saved.map((item) => `<article><span><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.type)}</small></span><button type="button" data-action="push-saved-resource" data-resource-id="${escapeHtml(item.id)}">Show Next</button><button type="button" data-action="remove-saved-resource" data-resource-id="${escapeHtml(item.id)}">Remove</button></article>`).join("") : `<p>No saved activities yet.</p>`}</div></details>
    </details>
    <button class="platform-return-current-plan" type="button" data-action="return-to-current-class-plan">Return to Today’s Class Plan</button>
  </section>`;
}

function classResourceStudentMarkup(classId, studentId) {
  const activeResources = classResourceSharing.resourcesForStudent(classId, studentId);
  return `<section id="student-lesson-resources" class="platform-student-shared-resource" aria-labelledby="student-shared-resource-title" data-class-resource-student>
    <p class="platform-student-section-label">Activities and resources</p>
    <h3 id="student-shared-resource-title">Lesson Resources</h3>
    ${activeResources.length ? `<div class="platform-student-activity-tray">${activeResources.map((active) => { const automaticVisual = matchAutomaticVisual({ title: active.title, type: active.type }); return `<article><img class="platform-automatic-resource-visual" src="${escapeHtml(automaticVisual.src)}" alt="${escapeHtml(automaticVisual.alt)}"><p><strong>${escapeHtml(active.title)}</strong><small>${escapeHtml(active.type)}</small></p><a class="platform-button platform-button-primary" href="${escapeHtml(active.url)}" target="_blank" rel="noopener noreferrer"><span class="platform-rainbow-button-text">Open ${escapeHtml(active.title)}</span></a></article>`; }).join("")}</div><p>Choose the activity your teacher directed you to open.</p>` : `<p class="platform-student-empty-state">Your teacher has not shared an activity yet.</p><p>Keep Student Home open; activities pushed from a teacher tab on this same platform address will appear automatically.</p>`}
  </section>`;
}

function lessonAssignmentReference(value) {
  try {
    const url = new URL(value, window.location.href);
    if (url.origin !== window.location.origin || url.pathname.replace(/index\.html$/, "") !== window.location.pathname.replace(/index\.html$/, "")) return null;
    for (const type of ["whiteboard", "google"]) {
      const key = url.searchParams.get(`lesson-${type}`);
      if (key) return { type, key };
    }
  } catch {}
  return null;
}

function lessonAssignmentControls(card, type) {
  const isGoogle = type === "google";
  const label = isGoogle ? "Google Classroom Assignment" : "Whiteboard Activity";
  const linked = card.resources.find(({ url }) => lessonAssignmentReference(url)?.type === type ||
    (isGoogle && url.startsWith("https://classroom.google.com/")));
  const classroomUrl = linked?.url.startsWith("https://classroom.google.com/") ? linked.url : "";
  return `<details class="platform-lesson-assignment-control" data-lesson-assignment-type="${type}">
    <summary>${linked ? "Edit" : "Add"} ${label}</summary>
    <form data-form="attach-lesson-assignment">
      <label>Assigned activity<select name="assignment"><option value="">Choose an assigned activity</option></select></label>
      <button type="button" data-action="load-lesson-assignment-options">Load Assigned Activities</button>
      ${isGoogle ? `<label>Or paste a Google Classroom assignment link<input name="classroomUrl" type="url" value="${escapeHtml(classroomUrl)}"></label>
        <a href="${escapeHtml(classroomUrl || "https://classroom.google.com/")}" target="_blank" rel="noopener noreferrer">${classroomUrl ? "Open assignment in Google Classroom" : "Create or edit in Google Classroom"}</a>`
        : '<button type="button" data-action="open-whiteboard" data-show-whiteboard-assignments>Open Whiteboard to Create or Edit a Copy</button>'}
      <div class="platform-actions"><button type="submit">Save Activity Link</button>
        ${linked ? '<button type="submit" name="operation" value="remove">Remove Activity Link</button>' : ""}</div>
      <p data-lesson-assignment-status role="status"></p>
    </form>
  </details>`;
}

function directionResourceMarkup(resource, title, student = false) {
  const reference = lessonAssignmentReference(resource.url);
  if (reference) {
    if (!student) return `<p><strong>${escapeHtml(resource.title)}</strong></p>`;
    const action = reference.type === "whiteboard" ? "student-open-whiteboard" : "student-open-lesson-google";
    return `<div data-lesson-assignment-launch>
      <button class="platform-button platform-button-secondary" type="button" data-action="${action}" data-assignment-id="${escapeHtml(reference.key)}" data-assignment-title="${escapeHtml(resource.title)}">Open ${escapeHtml(resource.title)}</button>
      <p data-lesson-assignment-status role="status"></p></div>`;
  }
  if (resource.mediaType === "image") return `<img class="platform-direction-image" src="${escapeHtml(resource.url)}" alt="Visual for ${escapeHtml(title)}">`;
  if (resource.mediaType === "google-slides") {
    const previewUrl = resource.url.replace(/\/edit(?:\?.*)?$/i, "/preview").replace(/\/view(?:\?.*)?$/i, "/preview");
    return `<iframe class="platform-direction-embed" src="${escapeHtml(previewUrl)}" title="${escapeHtml(title)} slides" loading="lazy" allowfullscreen></iframe>`;
  }
  if (resource.mediaType === "youtube") {
    const match = resource.url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/))([A-Za-z0-9_-]{6,})/i);
    if (match) return `<iframe class="platform-direction-embed" src="https://www.youtube-nocookie.com/embed/${escapeHtml(match[1])}" title="${escapeHtml(title)} video" loading="lazy" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
  }
  const fallbackLabels = { pdf: "PDF", youtube: "video", builder: "Builder", "mission-activity": "mission activity", "side-path": "Side Path", webpage: "webpage" };
  return `<a class="platform-button platform-button-secondary" href="${escapeHtml(resource.url)}" target="_blank" rel="noopener noreferrer">Open ${escapeHtml(resource.title || fallbackLabels[resource.mediaType] || "resource")}</a>`;
}
function directionMediaMarkup(card, student = false) {
  const resources = card.resources?.length ? card.resources : card.url && card.mediaType !== "none" ? [{ mediaType: card.mediaType, url: card.url }] : [];
  return resources.length ? `<div class="platform-direction-resources">${resources.map((resource) => directionResourceMarkup(resource, card.title, student)).join("")}</div>` : "";
}
const BLANK_GOOGLE_PROJECTS = {
  slides: { title: "Blank Google Slides", url: "https://slides.new/" },
  sheets: { title: "Blank Google Sheets", url: "https://sheets.new/" },
  docs: { title: "Blank Google Docs", url: "https://docs.new/" },
  drawings: { title: "Blank Google Drawings", url: "https://docs.google.com/drawings/create" },
  vids: { title: "Blank Google Vids", url: "https://vids.new/" },
};

function directionResourceEditorRow(resource = { mediaType: "image", url: "" }) {
  const labels = { image: "Image", "google-slides": "Google Slides", youtube: "YouTube video", pdf: "PDF", webpage: "Webpage", builder: "STEM Builder", "mission-activity": "Mission Activity", "side-path": "Side Path" };
  return `<div class="platform-direction-resource-row"><label>Type<select name="resourceType">${Object.entries(labels).map(([value, label]) => `<option value="${value}"${resource.mediaType === value ? " selected" : ""}>${label}</option>`).join("")}</select></label><label>Student-facing title<input name="resourceTitle" maxlength="100" placeholder="Example: Bridge design slides" value="${escapeHtml(resource.title || "")}"></label><label>Link or platform address<input name="resourceUrl" type="text" placeholder="https://… or ../index.html" value="${escapeHtml(resource.url || "")}"></label><div class="platform-direction-actions"><button type="button" data-action="move-direction-resource" data-offset="-1" aria-label="Move resource up">↑</button><button type="button" data-action="move-direction-resource" data-offset="1" aria-label="Move resource down">↓</button><button type="button" data-action="remove-direction-resource">Remove</button></div></div>`;
}

const WORKSHOP_START_OPTIONS = {
  anytime: "Start anytime",
  "after-starred": "Start after you finish the starred activities",
  "teacher-signal": "Start when your teacher says to start",
};

function workshopStartSelect(classId, group) {
  const selected = missionSettings(classId)[group] ?? "anytime";
  return `<label>When students may start<select name="startRule">${Object.entries(WORKSHOP_START_OPTIONS).map(([value, label]) =>
    `<option value="${value}"${value === selected ? " selected" : ""}>${label}</option>`).join("")}</select></label>`;
}

function lessonCardsInPlanOrder(classId, cards) {
  const positions = new Map((missionSettings(classId).lessonOrder ?? []).map((id, index) => [id, index]));
  return [...cards].sort((a, b) => (positions.get(a.id) ?? Infinity) - (positions.get(b.id) ?? Infinity));
}

async function saveLessonPriorities(region, classId, patch, id) {
  if (!region || region.dataset.savingPriorities) return;
  region.dataset.savingPriorities = "true";
  const status = region.querySelector("[data-lesson-priority-status]");
  status.textContent = "Saving lesson priorities…";
  const saved = await saveMissionSettings(classId, patch);
  delete region.dataset.savingPriorities;
  if (!region.isConnected) return;
  if (saved) {
    const updated = new DOMParser().parseFromString(activityDirectionsTeacherMarkup(classId), "text/html");
    region.querySelector(".platform-direction-list").innerHTML = updated.querySelector(".platform-direction-list").innerHTML;
    region.querySelector(`[data-direction-card-id="${CSS.escape(id)}"] [data-action="star-direction-card"]`)?.focus();
    region.querySelector("[data-lesson-priority-status]").textContent = "Lesson priorities saved.";
  } else status.textContent = "Couldn’t save lesson priorities. Try again.";
}

async function moveLessonCard(region, classId, source, target) {
  const order = lessonCardsInPlanOrder(classId, activityDirections.read(classId).cards).map(({ id }) => id);
  const from = order.indexOf(source);
  const to = order.indexOf(target);
  if (from < 0 || to < 0 || from === to) return;
  order.splice(from, 1);
  order.splice(to, 0, source);
  await saveLessonPriorities(region, classId, { lessonOrder: order }, source);
}

let draggedLessonCard = null;
document.addEventListener("dragstart", (event) => {
  const card = event.target.closest?.("[data-lesson-drag]")?.closest("[data-direction-card-id]");
  if (!card || !event.dataTransfer) return;
  draggedLessonCard = card;
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData("text/plain", card.dataset.directionCardId);
});
document.addEventListener("dragend", () => { draggedLessonCard = null; });
document.addEventListener("dragover", (event) => {
  const target = event.target.closest?.("[data-direction-card-id]");
  if (draggedLessonCard && target && target.parentElement === draggedLessonCard.parentElement) event.preventDefault();
});
document.addEventListener("drop", (event) => {
  const target = event.target.closest?.("[data-direction-card-id]");
  if (!draggedLessonCard || !target || target.parentElement !== draggedLessonCard.parentElement) return;
  event.preventDefault();
  const classId = currentTeacherClass(session.read().teacherId)?.id;
  if (classId) void moveLessonCard(target.closest("[data-activity-directions-teacher]"), classId,
    draggedLessonCard.dataset.directionCardId, target.dataset.directionCardId);
  draggedLessonCard = null;
});

function activityDirectionsTeacherMarkup(classId) {
  const state = activityDirections.read(classId);
  const ordered = lessonCardsInPlanOrder(classId, state.cards);
  const starred = new Set(missionSettings(classId).starredLessonSteps);
  const cards = ordered.map((card, index) => `<article class="platform-direction-card" data-direction-card-id="${escapeHtml(card.id)}" data-status="${card.status}">
    <span class="platform-lesson-drag" draggable="true" data-lesson-drag role="img" aria-label="Drag to reorder. For keyboard reordering, use Move Up or Move Down in More." title="Drag to reorder"></span>
    <div><span class="platform-direction-number">${index + 1}</span><span class="platform-direction-status">${card.status === "released" ? "Visible to students" : "Draft — teacher only"}</span></div>
    <h4>${escapeHtml(card.title)} ${starred.has(card.id) ? '<span class="platform-lesson-priority">★ Must Do</span>' : ""}</h4><p>${escapeHtml(card.directions)}</p>${directionMediaMarkup(card)}
    <div class="platform-direction-actions"><button type="button" data-action="star-direction-card" data-direction-id="${escapeHtml(card.id)}" aria-pressed="${starred.has(card.id)}">★ Must Do</button><button type="button" data-action="edit-direction-card" data-direction-id="${escapeHtml(card.id)}"><strong>Edit</strong></button>${card.status === "released" ? `<button type="button" data-action="withdraw-direction-card" title="Hide from students and keep as a draft" data-direction-id="${escapeHtml(card.id)}">Withdraw from student view</button>` : `<button type="button" data-action="release-direction-card" data-direction-id="${escapeHtml(card.id)}">Release</button>`}<details class="platform-direction-more"><summary>More</summary><div><button type="button" data-action="duplicate-direction-card" data-direction-id="${escapeHtml(card.id)}">Duplicate</button><button type="button" data-action="move-direction-card" data-direction-id="${escapeHtml(card.id)}" data-direction-offset="-1"${index === 0 ? " disabled" : ""}>Move Up</button><button type="button" data-action="move-direction-card" data-direction-id="${escapeHtml(card.id)}" data-direction-offset="1"${index === state.cards.length - 1 ? " disabled" : ""}>Move Down</button><button type="button" data-action="remove-direction-card" title="Remove this lesson card from the list" data-direction-id="${escapeHtml(card.id)}">Delete</button></div></details></div>
    <div class="platform-direction-actions">${lessonAssignmentControls(card, "google")}${lessonAssignmentControls(card, "whiteboard")}</div>
  </article>`).join("");
  return `<section class="platform-command-card platform-activity-directions platform-visual-zone platform-zone-create" data-activity-directions-teacher aria-labelledby="activity-directions-title">
    <p class="platform-command-label">Directions, activities, and resources together</p><h2 id="activity-directions-title">Lesson Steps</h2>
    <p>Add each step as the lesson develops, then attach everything students need directly to that step. Draft steps stay private until you release them.</p>
    <label class="platform-activity-title">Activity title<input data-activity-directions-title maxlength="100" value="${escapeHtml(state.title)}"></label>
    <p data-lesson-priority-status role="status"></p>
    <div class="platform-direction-list">${cards || `<p class="platform-student-empty-state">No direction cards yet. Add the first card below.</p>`}</div>
    <details class="platform-direction-editor"><summary>Add or Edit a Lesson Step</summary>
      <form data-form="activity-direction" novalidate><input type="hidden" name="id">
        <label>Card title<input name="title" maxlength="100" placeholder="Example: Step 1 — Investigate" required></label>
        <label>Directions<textarea name="directions" maxlength="2000" rows="4" placeholder="Tell students exactly what to do next." required></textarea></label>
        <fieldset class="platform-direction-resource-editor"><legend>Activities and resources for this step</legend><p>Attach slides, images, video, webpages, Builder, a mission activity, or a Side Path. Students will find each item directly under these directions.</p><div data-direction-resource-list></div><button type="button" data-action="add-direction-resource">+ Add an Activity or Resource</button>
          <div class="platform-actions" aria-label="Add a blank Google file">
            ${Object.entries(BLANK_GOOGLE_PROJECTS).map(([key, { title }]) => `<button type="button" data-action="add-blank-google-project" data-google-project="${key}">${title}</button>`).join("")}
          </div>
          <p>Students can create their own file when you release this step. Ask them to save its project link in the Evidence Vault.</p></fieldset>
        <label>Student visibility<select name="visibility"><option value="draft">Keep private draft</option><option value="released">Show to students</option></select></label>
        <div class="platform-direction-actions"><button type="button" data-action="save-direction-card">Save Lesson Step</button><button type="reset" data-action="cancel-direction-edit">Clear</button></div>
        <p data-activity-direction-status role="status">${escapeHtml(classroomLessonServiceNotice || "Choose whether students can see this step, then save it.")}</p>
      </form>
    </details>
  </section>`;
}

function activityDirectionsStudentMarkup(classId) {
  const state = activityDirections.read(classId);
  const settings = missionSettings(classId);
  const cards = lessonCardsInPlanOrder(classId, activityDirections.releasedForStudents(classId));
  const starred = new Set(settings.starredLessonSteps);
  return `<section class="platform-activity-directions platform-activity-directions-student platform-student-zone platform-student-zone-now" aria-labelledby="student-directions-title">
    <p class="platform-student-section-label">Teacher directions</p><h2 id="student-directions-title">${escapeHtml(state.title)}</h2>
    ${settings.goals?.length ? `<h3>Today’s “I Can” Goals</h3>${missionGoalsMarkup(settings.goals)}` : ""}
    ${cards.some((card) => starred.has(card.id)) ? "<p><strong>Do starred activities first.</strong></p>" : ""}
    ${cards.length ? `<ol class="platform-student-direction-list">${cards.map((card) => `<li><h3>${escapeHtml(card.title)} ${starred.has(card.id) ? '<span class="platform-lesson-priority">★ Must Do</span>' : ""}</h3><p>${escapeHtml(card.directions)}</p>${directionMediaMarkup({ ...card, mediaType: card.mediaType === "side-path" ? "none" : card.mediaType, resources: card.resources.filter((resource) => resource.mediaType !== "side-path") }, true)}</li>`).join("")}</ol>` : `<p class="platform-student-empty-state">Your teacher has not released any directions yet.</p>`}
  </section>`;
}

function assignedResearchTeacherMarkup(assignedResearch, researchLinkBank, className) {
  return `<section class="platform-assigned-research platform-assigned-research-teacher" aria-labelledby="assigned-research-teacher-title">
    <div><p class="platform-command-label">Approved research step</p><h3 id="assigned-research-teacher-title">Approved Research</h3><p>Add a topic and trusted links to today’s lesson. Students never receive an open Google search box.</p></div>
    <form data-form="teacher-assigned-research" novalidate>
      <label>Research topic<input name="topic" maxlength="140" value="${escapeHtml(assignedResearch.topic)}" placeholder="Example: how bridges support weight for kids"></label>
      <button type="button" data-action="preview-assigned-google-search">Preview This Topic in Google</button>
      <label>Approved links—one per line<textarea name="links" rows="5" placeholder="Bridge article | https://example.org/bridge-article">${escapeHtml(teacherAssignedResearchLinksText(assignedResearch))}</textarea><small>Use: Resource title | https://website-address</small></label>
      <div class="platform-actions"><button type="submit">Add to Today’s Lesson</button><button type="button" data-action="clear-assigned-research">Remove from Lesson</button></div>
      <p data-assigned-research-status role="status">${assignedResearch.links.length ? `${assignedResearch.links.length} approved link${assignedResearch.links.length === 1 ? "" : "s"} included for ${escapeHtml(className)}.` : "No approved research links are included in today’s lesson."}</p>
    </form>
    <details class="platform-research-link-bank"><summary>Open Approved Link Bank</summary><div><p class="platform-command-label">Reusable teacher library</p><h4 id="research-link-bank-title">Approved Link Bank</h4><p>Reuse a trusted group of links in this lesson.</p></div><div class="platform-research-bank-grid">${teacherResearchLinkBankMarkup(researchLinkBank, assignedResearch)}</div><details class="platform-research-bank-create"><summary>Create a New Link Group</summary><form data-form="teacher-research-link-bank" novalidate><label>Group title<input name="title" maxlength="80" placeholder="Example: Bridges and Structures" required></label><label>Topic or description<input name="topic" maxlength="140" placeholder="Example: How bridges support weight"></label><label>Approved links—one per line<textarea name="links" rows="5" placeholder="Bridge article | https://example.org/bridge-article" required></textarea><small>Use: Resource title | https://website-address</small></label><div class="platform-actions"><button type="submit">Save Group to Link Bank</button></div><p data-research-bank-status role="status">You can save up to 24 groups in this browser.</p></form></details></details>
  </section>`;
}

function backupAssignmentTeacherMarkup(classId) {
  if (!productionIdentityConfig.enabled || !classId) return "";
  const assignment = backupAssignments.get(classId);
  const values = assignment ?? DEFAULT_BACKUP_ASSIGNMENT;
  const loaded = backupAssignments.has(classId);
  return `<details data-lesson-builder="backup">
    <summary>Backup Assignment</summary>
    <form data-form="backup-assignment" novalidate>
      <p>Give students something to start when they haven’t received directions for today. Students who start it can go straight to the Evidence Vault.</p>
      <fieldset${loaded ? "" : " disabled"}>
        <label>Activity name<input name="title" required maxlength="100" value="${escapeHtml(values.title)}"></label>
        <label>Directions<textarea name="directions" rows="5" required maxlength="2000">${escapeHtml(values.directions)}</textarea></label>
        <label>Activity link (optional)<input type="url" name="url" maxlength="2000" value="${escapeHtml(assignment?.resources?.[0]?.url ?? "")}"></label>
        <label><input type="checkbox" name="available"${assignment?.status === "released" ? " checked" : ""}> Show this option on Student Home</label>
        <button type="submit">Save Backup Assignment</button>
      </fieldset>
      <p data-backup-status role="status">${loaded ? (assignment?.status === "released" ? "Available to this class." : "Hidden from students.") : "The assignment hasn’t loaded. Reopen this class or refresh to try again."}</p>
    </form>
  </details>`;
}

function backupAssignmentStudentMarkup(state) {
  const assignment = backupAssignments.get(state.classId);
  if (assignment?.status !== "released") return "";
  const active = isUsingBackupAssignment(state);
  const resource = assignment.resources[0];
  return `<details class="platform-student-backup" data-student-backup${active ? " open" : ""}>
    <summary>Need something to start? Open the Backup Assignment</summary>
    <h2>${escapeHtml(assignment.title)}</h2>
    <p class="platform-backup-directions">${escapeHtml(assignment.directions)}</p>
    ${resource ? `<p><a href="${escapeHtml(resource.url)}" target="_blank" rel="noopener noreferrer">Open activity resource</a></p>` : ""}
    <button type="button" data-action="toggle-backup-assignment" aria-pressed="${active}">${active ? "Stop Using Backup Assignment" : "Start Backup Assignment"}</button>
    <a data-backup-vault-link href="#evidence-connections-title"${active ? "" : " hidden"}>Go to Evidence Vault</a>
    <p data-backup-student-status role="status">${active ? "The Evidence Vault will use this activity name." : ""}</p>
  </details>`;
}

function todaysLessonTeacherMarkup(classId, assignedResearch, researchLinkBank, className) {
  const readiness = classReadiness(classId);
  const planningRange = classSetupProfiles.profile(classId)?.planningWindow?.scope ?? "today";
  const missionState = todaysMission.read();
  const state = activityDirections.read(classId), resources = state.cards.flatMap((card) => card.resources || []).length;
  return `<section class="platform-todays-lesson platform-visual-zone platform-zone-create" aria-labelledby="todays-lesson-title"><header class="platform-todays-lesson-heading"><p class="platform-command-label">Build and release as students learn</p><h2 id="todays-lesson-title" tabindex="-1">Today’s Lesson</h2><p>${state.cards.length} lesson step${state.cards.length === 1 ? "" : "s"} · ${resources} attached activit${resources === 1 ? "y or resource" : "ies and resources"} · ${assignedResearch.links.length} approved research link${assignedResearch.links.length === 1 ? "" : "s"}</p><div class="platform-todays-lesson-actions"><button type="button" data-action="add-lesson-step">+ Add Lesson Step</button><button type="button" data-action="open-teacher-side-paths">Side Paths</button><button type="button" data-action="open-todays-student-preview">Preview Student View</button></div></header><div class="platform-todays-lesson-sections"><details data-lesson-builder="steps" open><summary>Lesson Steps, Activities, and Resources</summary>${activityDirectionsTeacherMarkup(classId)}</details><form class="platform-class-readiness-panel" data-form="class-readiness">
            <div class="platform-class-readiness-heading"><div><h3>Goals and Plan Duration</h3></div></div>
            ${todaysGoalInputsMarkup(classId)}
            <label>Today’s plan<select name="mission" data-readiness-setting="mission"><option value="previous"${readiness.mission === "previous" ? " selected" : ""}>Continue current settings</option><option value="new"${readiness.mission === "new" ? " selected" : ""}>Start a new mission</option><option value="none"${readiness.mission === "none" ? " selected" : ""}>No mission needed today</option></select></label>
            <fieldset class="platform-planning-range"><legend>How long should this plan be used?</legend><label><input type="radio" name="planningRange" value="today"${planningRange === "today" ? " checked" : ""}> Today only</label><label><input type="radio" name="planningRange" value="week"${planningRange === "week" ? " checked" : ""}> This school week (5 days)</label><label><input type="radio" name="planningRange" value="seven-weeks"${planningRange === "seven-weeks" ? " checked" : ""}> Seven school weeks (35 days)</label><p>You can change any day later. Activities and directions may still be added as students learn.</p></fieldset>
            <div class="platform-actions"><button type="button" data-action="save-class-readiness" aria-label="Save Today’s Plan Setting">Save Plan</button></div>
            <div class="platform-todays-mission-confirmation" data-readiness-no-mission-confirmation hidden role="dialog" aria-modal="true" aria-labelledby="readiness-no-mission-title"><div class="platform-todays-mission-confirmation-panel"><h4 id="readiness-no-mission-title">Remove today’s mission?</h4><p>The selected mission is <strong data-readiness-current-mission>${escapeHtml(missionState.title || "No mission selected")}</strong>. Are you sure you want no mission for this class today?</p><div class="platform-todays-mission-confirmation-actions"><button type="button" data-action="keep-readiness-mission">Keep Selected Mission</button><button type="button" data-action="confirm-readiness-no-mission">Use No Mission Today</button></div></div></div>
          </form><section class="platform-workshop-start-settings" aria-labelledby="workshop-start-title">
      <h3 id="workshop-start-title">When Extra Activities May Start</h3>
      ${teacherAuxiliaryMachinesMarkup(classId)}
      ${teacherSidePathsMarkup(classId)}
    </section><details data-lesson-builder="research"><summary>Approved Research</summary>${assignedResearchTeacherMarkup(assignedResearch, researchLinkBank, className)}</details>${backupAssignmentTeacherMarkup(classId)}</div></section>`;
}

function readStudentNameplate(studentId) {
  const fallback = { font: "slab", background: "cream", color: "#173247" };
  try {
    const all = JSON.parse(window.localStorage.getItem(STUDENT_NAMEPLATE_STORAGE_KEY) || "{}");
    const saved = all[studentId] || {};
    return {
      font: STUDENT_NAMEPLATE_FONTS.includes(saved.font) ? saved.font : fallback.font,
      background: STUDENT_NAMEPLATE_BACKGROUNDS.includes(saved.background) ? saved.background : fallback.background,
      color: /^#[0-9a-f]{6}$/i.test(saved.color) ? saved.color : fallback.color,
    };
  } catch { return fallback; }
}

function writeStudentNameplate(studentId, preferences) {
  try {
    const all = JSON.parse(window.localStorage.getItem(STUDENT_NAMEPLATE_STORAGE_KEY) || "{}");
    all[studentId] = preferences;
    window.localStorage.setItem(STUDENT_NAMEPLATE_STORAGE_KEY, JSON.stringify(all));
  } catch {}
}

function studentNameplateMarkup(studentId, studentName, className, rawStudentName) {
  const preferences = readStudentNameplate(studentId);
  const selected = (value, current) => value === current ? " selected" : "";
  const classLabels = productionStudentClassLabels.length ? productionStudentClassLabels : [];
  const rosterIndex = classLabels.findIndex((label) => label === rawStudentName);
  const limerick = generateStudentNameBobLimerick(rawStudentName, rosterIndex >= 0 ? rosterIndex : null);
  const limerickMarkup = limerick.ok ? `<p class="platform-student-nameplate-limerick">${escapeHtml(limerick.limerick).replaceAll("\n", "<br>")}</p>` : "";
  return `<section class="platform-student-orientation platform-student-nameplate-bg-${preferences.background} platform-student-nameplate-font-${preferences.font}" style="--student-name-color:${preferences.color}" data-student-nameplate data-student-id="${escapeHtml(studentId)}" aria-labelledby="student-orientation-title"><h2 id="student-orientation-title">${studentName}</h2><p class="platform-student-class">${className}</p>${limerickMarkup}<details class="platform-student-nameplate-customizer"><summary>Customize my nameplate</summary><div><label>Fancy text<select data-student-nameplate-control="font"><option value="slab" style="font-family:'Roboto Slab',Rockwell,Georgia,serif"${selected("slab", preferences.font)}>Inventor</option><option value="classic" style="font-family:Georgia,'Times New Roman',serif;font-style:italic"${selected("classic", preferences.font)}>Classic</option><option value="cursive" style="font-family:'School Cursive',cursive"${selected("cursive", preferences.font)}>Cursive</option><option value="playful" style="font-family:'Comic Sans MS','Comic Sans',cursive"${selected("playful", preferences.font)}>Playful</option></select></label><label>Background<select data-student-nameplate-control="background"><option value="cream"${selected("cream", preferences.background)}>Cream</option><option value="brass"${selected("brass", preferences.background)}>Brass</option><option value="blue"${selected("blue", preferences.background)}>Blue Steel</option><option value="green"${selected("green", preferences.background)}>Workshop Green</option><option value="parchment"${selected("parchment", preferences.background)}>Old Map</option></select></label><label>Name color<input type="color" value="${preferences.color}" data-student-nameplate-control="color"></label></div><p>Changes save automatically.</p></details></section>`;
}

function studentClassLimerickMarkup(classId) {
  const fixtureLabels = getRosterForClass(classId).map((student) => student.displayName);
  const labels = productionStudentClassLabels.length ? productionStudentClassLabels : fixtureLabels;
  const result = generateClassNameBobLimerick(labels);
  if (!result.ok) return "";
  return `<details class="platform-student-class-limerick"><summary>🎩 Our Class Limerick</summary><div><p>${escapeHtml(result.limerick).replaceAll("\n", "<br>")}</p><button class="platform-student-listen-button" type="button" data-action="read-student-section" aria-pressed="false">Listen</button></div></details>`;
}

const STUDENT_WORKSHOP_TOOLS = [
  { name: "THINKamigBOB STEM Builder", theme: "builder", url: "https://builder.thinkamigbob.com/", description: "Build and test your STEM ideas with Bob." },
  { name: "Bob’s Dance Lab", theme: "dance", artwork: "dance-superhero", url: "https://dance.thinkamigbob.com/", description: "Turn a video you own into a guided dance lesson with Bob." },
  { name: "Zap the Back", theme: "zap", url: "https://zap.thinkamigbob.com/", description: "Remove an image background in the browser." },
  { name: "THINKamigBOB Challenge Creator Studio", theme: "studio", url: "https://thinkamigbob-classroom-test.pages.dev/", description: "Build and test levels in Level-Up Studio or Full Studio." },
];

function sidePathActivityPreview(path, activity) {
  const [, title, slide, directions, tool] = activity;
  const deckUrl = `https://drive.google.com/file/d/${path.deck}/view`;
  return `<div class="platform-side-path-activity-preview">
    <div class="platform-side-path-slide-card">
      <small>Directions preview · Slide ${slide}</small>
      <strong>${escapeHtml(title)}</strong>
      <p>${escapeHtml(directions)}</p>
    </div>
    <div class="platform-actions">
      <a class="platform-button platform-button-secondary" href="${deckUrl}" target="_blank" rel="noopener noreferrer">Open slides · Slide ${slide}</a>
      ${tool ? `<a class="platform-button platform-button-secondary" href="${escapeHtml(tool)}" target="_blank" rel="noopener noreferrer">Open activity tool</a>` : ""}
    </div>
  </div>`;
}

function studentCatalogSidePathsMarkup(classId) {
  return selectedSidePathActivities(missionSettings(classId).sidePaths).map((path) =>
    `<details class="platform-side-path-group"><summary class="platform-panel-summary"><strong>${escapeHtml(path.name)} Side Path</strong> <span class="platform-panel-summary-context">· ${path.activities.length} available</span></summary>
      <div data-side-path-navigation>${path.activities.map((activity) =>
        `<details class="platform-side-path-student-activity" data-side-path-activity><summary class="platform-panel-summary-subtitle">${escapeHtml(activity[1])}</summary>
          ${sidePathActivityPreview(path, activity)}</details>`).join("")}</div>
    </details>`).join("");
}

function installSidePathNavigation(page) {
  const summaryFor = (node) => node.closest?.("[data-side-path-activity] > summary");
  const open = (summary) => {
    const activity = summary.parentElement;
    for (const candidate of activity.parentElement.children) candidate.open = candidate === activity;
  };
  page.addEventListener("focusin", (event) => {
    const summary = summaryFor(event.target);
    if (summary) open(summary);
  });
  page.addEventListener("click", (event) => {
    const summary = summaryFor(event.target);
    if (!summary) return;
    event.preventDefault();
    open(summary);
  });
  page.addEventListener("keydown", (event) => {
    const summary = summaryFor(event.target);
    if (!summary || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
      !["ArrowDown", "ArrowUp"].includes(event.key)) return;
    event.preventDefault();
    const activity = summary.parentElement;
    const next = event.key === "ArrowDown" ? activity.nextElementSibling : activity.previousElementSibling;
    next?.querySelector("summary")?.focus();
  });
}

function teacherSidePathsMarkup(classId) {
  const released = new Set(missionSettings(classId).sidePaths ?? []);
  return `<section id="teacher-side-paths" class="platform-teacher-side-paths" aria-labelledby="teacher-side-paths-title">
    <h3 id="teacher-side-paths-title" tabindex="-1">Side Paths</h3>
    <p>Choose an activity to preview its directions. Check an entire path or individual activities, then release your selection to this class.</p>
    <form data-form="teacher-side-paths">
      ${workshopStartSelect(classId, "sidePathsStart")}
      ${SIDE_PATH_CATALOG.map(({ id, name, activities }) =>
        `<details class="platform-side-path-group" data-side-path-group="${id}">
          <summary class="platform-panel-summary"><strong>${escapeHtml(name)} Side Path</strong> <small class="platform-panel-summary-context" data-side-path-count>${activities.filter(([key]) => released.has(sidePathActivityKey(id, key))).length} / ${activities.length} selected</small></summary>
          <div class="platform-side-path-options">
            <label>Preview an activity<select data-side-path-preview-select><option value="">Choose an activity</option>${activities.map(([activityId, title]) =>
              `<option value="${activityId}">${escapeHtml(title)}</option>`).join("")}</select></label>
            <div class="platform-side-path-preview" data-side-path-preview aria-live="polite" hidden></div>
            <fieldset><legend>Release activities</legend>
              <label><input type="checkbox" data-side-path-all${activities.every(([key]) => released.has(sidePathActivityKey(id, key))) ? " checked" : ""}> Select all ${escapeHtml(name)} activities</label>
              ${activities.map(([key, title]) => {
                const value = sidePathActivityKey(id, key);
                return `<label><input name="sidePathActivity" type="checkbox" value="${value}"${released.has(value) ? " checked" : ""}> ${escapeHtml(title)}</label>`;
              }).join("")}
            </fieldset>
          </div>
        </details>`).join("")}
      <button type="submit">Release Selected Side Paths</button>
      <p data-mission-settings-status role="status">${released.size} activities released to this class.</p>
    </form>
  </section>`;
}

function openTeacherSidePaths() {
  const section = document.getElementById("teacher-side-paths");
  if (!section) return;
  section.closest("[data-mission-step]").hidden = false;
  section.scrollIntoView({ behavior: "smooth", block: "start" });
  section.querySelector("h3")?.focus({ preventScroll: true });
}

function todaysLessonStudentMarkup(classId, studentId, assignedResearch, locked, tools, stepNumber) {
  const releasedSidePaths = activityDirections.releasedForStudents(classId)
    .flatMap((card) => card.resources ?? []).filter((resource) => resource.mediaType === "side-path" && resource.url);
  const assignedSidePaths = classResourceSharing.resourcesForStudent(classId, studentId)
    .filter((resource) => resource.type === "Side Path" && resource.url);
  const sidePathsByUrl = new Map();
  for (const resource of [...releasedSidePaths, ...assignedSidePaths]) {
    if (!sidePathsByUrl.has(resource.url)) sidePathsByUrl.set(resource.url, resource);
  }
  const catalogSidePaths = studentCatalogSidePathsMarkup(classId);
  const sidePathLaunches = [...sidePathsByUrl.values()].map(({ url, title }) =>
    `<a class="platform-school-start-launch-link platform-school-start-launch-link-side-path" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer"><strong>${escapeHtml(title || "Side Path")}</strong></a>`).join("");
  const selectedTools = missionSettings(classId).tools ?? STUDENT_WORKSHOP_TOOLS.map(({ theme }) => theme);
  const toolLaunches = STUDENT_WORKSHOP_TOOLS.filter(({ theme }) => selectedTools.includes(theme)).map(({ name, url, description, theme, artwork = `${theme}-art` }) =>
    `<a class="platform-school-start-launch-link platform-workshop-program platform-workshop-program-${theme}" href="${url}" target="_blank" rel="noopener noreferrer">
      <img class="platform-workshop-program-title" src="./assets/images/workshop-launcher/${theme}-title.webp" alt="${name}" loading="lazy">
      ${theme === "builder" ? '<span class="platform-builder-card-stage">' : ""}
      <img class="platform-workshop-program-art" src="./assets/images/workshop-launcher/${artwork}.webp" alt="" loading="lazy">
      ${theme === "builder" ? "</span>" : ""}
      <small>${description}</small>
    </a>`).join("");
  const researchMarkup = assignedResearch.topic || assignedResearch.links.length ? `<section class="platform-assigned-research platform-assigned-research-student" aria-labelledby="assigned-research-student-title"><p class="platform-student-section-label">Teacher links</p><h3 id="assigned-research-student-title">Research</h3>${assignedResearch.topic ? `<p>${escapeHtml(assignedResearch.topic)}</p>` : ""}${assignedResearch.links.length ? `<div class="platform-assigned-research-links">${assignedResearch.links.map((link) => `<button type="button" data-action="open-assigned-research" data-research-url="${escapeHtml(link.url)}">${escapeHtml(link.title)}</button>`).join("")}</div>` : ""}</section>` : "";
  return `<section class="platform-todays-lesson-student platform-student-zone platform-student-zone-now platform-student-trail-stop platform-student-trail-stop-right${locked ? " is-captains-log-locked" : ""}" id="student-todays-activities" aria-labelledby="student-todays-lesson-title"${locked ? " aria-disabled=\"true\"" : ""}>${locked ? `<p class="platform-student-prompt-gate">🔒 Finish the Captain’s Log that is due before continuing. Listen and accessibility tools are still available.</p>` : ""}<div class="platform-student-step-heading"><img src="./assets/images/student-path/inventors-workshop-brass-badge.png" alt=""><div class="platform-student-step-title"><p class="platform-student-section-label">Step ${stepNumber}</p><h2 id="student-todays-lesson-title">Inventor’s Workshop</h2></div></div>${tools.directions ? activityDirectionsStudentMarkup(classId) : ""}<section${tools.extras || sidePathLaunches ? "" : " hidden"} class="platform-school-start-launcher platform-school-start-launcher-inline" aria-label="Extra activities"><div${tools.extras ? "" : " hidden"}><h3 id="school-start-launcher-title">Auxiliary Machines</h3><p class="platform-workshop-start-rule">${WORKSHOP_START_OPTIONS[missionSettings(classId).machinesStart] ?? WORKSHOP_START_OPTIONS.anytime}.</p>${toolLaunches ? `<div class="platform-school-start-launch-grid platform-workshop-program-grid">${toolLaunches}</div>` : "<p>Your teacher hasn’t opened any machines.</p>"}</div>
    <section aria-labelledby="student-side-paths-title">
      <h4 id="student-side-paths-title">Side Paths</h4>
      <p class="platform-workshop-start-rule">${WORKSHOP_START_OPTIONS[missionSettings(classId).sidePathsStart] ?? WORKSHOP_START_OPTIONS.anytime}.</p>
      ${tools.extras && catalogSidePaths ? `<div data-student-side-paths>${catalogSidePaths}</div>` : ""}
      ${sidePathLaunches ? `<div class="platform-school-start-launch-grid" data-student-side-paths>${sidePathLaunches}</div>` : ""}
      ${(tools.extras && catalogSidePaths) || sidePathLaunches ? "" : "<p>No Side Paths assigned yet.</p>"}
    </section>
    <button class="platform-student-listen-button" type="button" data-action="read-student-launches" aria-pressed="false">Listen</button></section>${researchMarkup}</section>`;
}

function captainsLogStudentWeekMarkup(classId, studentId) {
  const plan = weeklyReflections.captainLogWeekPlan(classId);
  const completed = weeklyReflections.responses(classId, studentId);
  const completedIds = new Set(completed.map((item) => item.promptId).filter(Boolean));
  const entries = CAPTAINS_LOG_WEEKDAYS.map((slot) => ({ slot, ...plan.days[slot] })).filter((item) => item.enabled);
  const required = Number(plan.required ?? weeklyReflections.requirement(classId));
  const done = Math.min(required, completed.length);
  const remaining = Math.max(0, required - done);
  const today = new Date().toLocaleDateString("en-US", { weekday: "long" });
  const todayIndex = CAPTAINS_LOG_WEEKDAYS.indexOf(today);
  const unfinishedAssigned = entries.filter((item) => (item.assignment ?? item.slot) !== "Daily student choice" && !completedIds.has(item.promptId));
  const choiceNeeded = Math.max(0, remaining - unfinishedAssigned.length);
  const todayAssigned = unfinishedAssigned.filter((item) => (item.assignment ?? item.slot) === today);
  const futureAssigned = unfinishedAssigned.filter((item) => CAPTAINS_LOG_WEEKDAYS.indexOf(item.assignment ?? item.slot) > todayIndex);
  const timeline = [];
  if (!remaining) timeline.push("All done for this week!");
  else {
    if (todayAssigned.length) timeline.push(`Today: complete ${todayAssigned.length === 1 ? "the assigned prompt" : `${todayAssigned.length} assigned prompts`}.`);
    else if (choiceNeeded > 0) timeline.push("Today: complete one choice prompt.");
    futureAssigned.forEach((item) => timeline.push(`${item.assignment ?? item.slot}: complete the assigned prompt.`));
    const plannedToday = todayAssigned.length ? 0 : Math.min(1, choiceNeeded);
    const reservedDays = new Set(futureAssigned.map((item) => item.assignment ?? item.slot));
    CAPTAINS_LOG_WEEKDAYS.slice(Math.max(0, todayIndex + 1)).filter((day) => !reservedDays.has(day)).slice(0, Math.max(0, choiceNeeded - plannedToday)).forEach((day) => timeline.push(`${day}: complete one different choice prompt.`));
  }
  const assignedEntries = entries.filter((item) => (item.assignment ?? item.slot) !== "Daily student choice");
  const choiceEntries = entries.filter((item) => (item.assignment ?? item.slot) === "Daily student choice");
  const assignedPrompts = assignedEntries.map((item) => {
    const assignment = item.assignment ?? item.slot;
    const isDone = completedIds.has(item.promptId);
    const number = CAPTAINS_LOG_WEEKDAYS.indexOf(item.slot) + 1;
    const label = isDone ? "✓ Done" : assignment === today ? `Today · ${assignment}` : assignment;
    return `<li class="${isDone ? "is-complete" : ""}"><span aria-hidden="true">${isDone ? "✓" : "●"}</span><div><strong>Prompt ${number} · ${escapeHtml(label)}</strong><p>${escapeHtml(item.prompt)}</p></div></li>`;
  }).join("");
  const choiceRequired = Math.max(0, required - assignedEntries.length);
  const choiceCompleted = choiceEntries.filter((item) => completedIds.has(item.promptId)).length;
  const choiceRemaining = Math.max(0, choiceRequired - choiceCompleted);
  const choiceTaskNumbers = Array.from({ length: choiceRequired }, (_, index) => assignedEntries.length + index + 1);
  const choiceTaskLabel = choiceTaskNumbers.length === 1 ? `Prompt ${choiceTaskNumbers[0]}` : `Prompts ${choiceTaskNumbers.slice(0, -1).join(", ")}${choiceTaskNumbers.length > 2 ? "," : ""} and ${choiceTaskNumbers.at(-1)}`;
  const choiceGroup = choiceEntries.length && choiceRequired ? `<li class="platform-captains-log-choice-task${choiceRemaining === 0 ? " is-complete" : ""}"><span aria-hidden="true">${choiceRemaining === 0 ? "✓" : "◇"}</span><div><strong>${choiceTaskLabel} - choose ${choiceRequired} from these choices</strong>${choiceRemaining === 0 ? `<small>✓ Choice complete</small>` : choiceCompleted ? `<small>${choiceCompleted} chosen · ${choiceRemaining} left</small>` : ""}<ul>${choiceEntries.map((item, index) => { const isDone = completedIds.has(item.promptId); return `<li class="${isDone ? "is-complete" : ""}"><strong>Choice ${String.fromCharCode(65 + index)}${isDone ? " · Used" : ""}</strong><p>${escapeHtml(item.prompt)}</p></li>`; }).join("")}</ul></div></li>` : "";
  return `<section class="platform-captains-log-week-map" aria-labelledby="captains-log-week-map-title"><div><h3 id="captains-log-week-map-title">Your Week</h3><p><strong>${done} of ${required} done</strong> · ${remaining} left</p></div><p class="platform-captains-log-week-instruction">Complete the assigned prompts and ${choiceRequired ? `choose ${choiceRequired} more` : "follow the assigned days"}.</p><ol>${assignedPrompts}${choiceGroup}</ol><div class="platform-captains-log-student-timeline"><strong>Suggested plan</strong>${timeline.map((item) => `<p>${escapeHtml(item)}</p>`).join("")}</div></section>`;
}

function studentReflectionMarkup(reflectionStatus, teacherActivities, reflectionOptions, classId, studentId, stepNumber) {
  if (!reflectionStatus.required) return "";
  const due = new Date(reflectionActivityWindowStart(new Date()) + (6 * 24 * 60 * 60 * 1000));
  const dueLabel = due.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
  const plan = weeklyReflections.captainLogPlan(classId);
  const choices = weeklyReflections.captainLogChoices(classId, studentId);
  const weekMap = captainsLogStudentWeekMarkup(classId, studentId);
  const promptChoice = choices.length > 1
    ? `<label class="platform-student-prompt-choice">Choose a prompt<select name="promptId" required><option value="">Choose one</option>${choices.map((item) => `<option value="${escapeHtml(item.promptId)}">${escapeHtml(item.prompt)}</option>`).join("")}</select></label>`
    : `<input type="hidden" name="promptId" value="${escapeHtml(choices[0]?.promptId ?? plan.promptId)}"><p class="platform-captains-log-prompt"><strong>${escapeHtml(choices[0]?.prompt ?? plan.prompt)}</strong></p>`;
  const availableToday = weeklyReflections.captainLogAvailableToday(classId) && choices.length;
  return `<section class="platform-student-reflection platform-student-reflection-inline platform-student-zone platform-student-zone-review platform-student-trail-stop platform-student-trail-stop-right" data-reflection-state="${reflectionStatus.state}" aria-labelledby="reflection-check-title"><p class="platform-student-section-label">Step ${stepNumber}</p><div class="platform-student-step-heading"><img src="./assets/images/student-path/captains-log-brass-badge.png" alt=""><h2 id="reflection-check-title">Captain’s Log</h2></div><p class="platform-student-status" data-weekly-reflection-status>${reflectionStatus.remaining === 0 ? `Done! ${reflectionStatus.completed} finished this week.` : `Exit ticket · ${reflectionStatus.remaining} left this week · Due ${escapeHtml(dueLabel)}.`}</p>${weekMap}${reflectionStatus.remaining === 0 ? "" : availableToday ? `<details class="platform-student-reflection-form"><summary>Open Captain’s Log</summary><form data-form="weekly-reflection" data-coaching-started-at="${Date.now()}" novalidate>${promptChoice}<label for="weekly-reflection-activity">Activity Worked On Today</label><select id="weekly-reflection-activity" name="activityChoice" required><option value="">Choose an activity</option>${teacherActivities.map((activity) => `<option value="${escapeHtml(activity)}">${escapeHtml(activity)}</option>`).join("")}<option value="__other__">Other activity — type my own</option></select><label data-reflection-other-activity hidden>Type the activity name<input name="activityOther" maxlength="120"></label><label for="weekly-reflection-progress">Mission Progress</label><select id="weekly-reflection-progress" name="progress" required>${reflectionOptions(REFLECTION_PROGRESS_OPTIONS)}</select><label for="weekly-reflection-response">Your answer</label><textarea id="weekly-reflection-response" name="explanation" minlength="10" maxlength="500" required></textarea><button class="platform-reflection-speech-button" type="button" data-action="reflection-dictate" aria-pressed="false">Speak Answer</button><button class="platform-reflection-speech-stop" type="button" data-action="reflection-dictate-stop" hidden>Stop Speaking</button><p class="platform-reflection-speech-status" data-reflection-speech-status role="status">Type or speak.</p><label>Did you improve your idea?<select name="improved" required>${reflectionOptions(REFLECTION_IMPROVEMENT_OPTIONS)}</select></label><label>Badge<select name="badge" required>${reflectionOptions(REFLECTION_BADGE_OPTIONS)}</select></label><label>Need help next class?<select name="help" required>${reflectionOptions(REFLECTION_HELP_OPTIONS)}</select></label><label>Could you help someone?<select name="helpOther" required>${reflectionOptions(REFLECTION_HELP_OTHER_OPTIONS)}</select></label><label>How did it go?<select name="rating" required>${reflectionOptions(REFLECTION_ACTIVITY_RATING_OPTIONS)}</select></label><section class="platform-bob-coaching" data-bob-coaching hidden aria-labelledby="bob-coaching-title"><h3 id="bob-coaching-title">Bob’s Next Questions</h3><p>Show a little more of your thinking.</p><div data-bob-coaching-questions></div></section><button type="submit" data-weekly-reflection-submit>Continue with Bob</button><p class="platform-error" data-weekly-reflection-error role="alert" hidden></p></form></details>` : `<p class="platform-student-status">No Captain’s Log is due today. Check the plan above for your next prompt.</p>`}</section>`;
}

function captainsLogPlannerMarkup(classId) {
  const editorWeek = captainLogEditorWeek(classId), activeWeek = currentRotationWeek(classId);
  const plan = weeklyReflections.captainLogWeekPlan(classId, editorWeek), library = weeklyReflections.captainLogLibrary();
  const required = Number(plan.required ?? weeklyReflections.requirement(classId));
  const choices = [...CAPTAINS_LOG_PRESET_PROMPTS, ...library.map((item) => ({ ...item, label: "Saved" }))];
  const state = session.read();
  const classes = productionIdentityConfig.enabled && productionTeacherClasses.length ? productionTeacherClasses : getClassesForTeacher(state.teacherId);
  const otherClasses = classes.filter((item) => item.id !== classId);
  const dayRows = CAPTAINS_LOG_WEEKDAYS.map((day, index) => {
    const entry = plan.days[day], selectedId = choices.some((item) => item.id === entry.promptId) ? entry.promptId : "custom";
    const custom = selectedId === "custom";
    const assignment = CAPTAINS_LOG_ASSIGNMENT_OPTIONS.includes(entry.assignment) ? entry.assignment : day;
    return `<div class="platform-captains-log-day" data-captains-log-day="${day}"><label class="platform-captains-log-day-toggle"><input type="checkbox" name="enabled-${day}"${entry.enabled ? " checked" : ""}> <strong>Prompt ${index + 1}</strong></label><label class="platform-captains-log-choice">Choose prompt<select name="promptId-${day}" data-captains-log-prompt-choice><option value="custom"${custom ? " selected" : ""}>Create a new prompt</option>${choices.map((item) => `<option value="${escapeHtml(item.id)}"${selectedId === item.id ? " selected" : ""}>${item.week ? "" : "Library · "}${escapeHtml(item.label)} — ${escapeHtml(item.prompt)}</option>`).join("")}</select></label><label class="platform-captains-log-assignment">Offer this prompt<select name="assignment-${day}">${CAPTAINS_LOG_ASSIGNMENT_OPTIONS.map((option) => `<option value="${option}"${assignment === option ? " selected" : ""}>${option}</option>`).join("")}</select></label><div class="platform-captains-log-custom-row" data-captains-log-custom-row${custom ? "" : " hidden"}><label>Prompt text<input name="prompt-${day}" value="${escapeHtml(entry.prompt)}" minlength="5" maxlength="240"></label><label class="platform-captains-log-library-choice"><input type="checkbox" name="save-${day}"> Save to library</label></div></div>`;
  }).join("");
  const enabledCount = CAPTAINS_LOG_WEEKDAYS.filter((day) => plan.days[day].enabled).length;
  const assignedCount = CAPTAINS_LOG_WEEKDAYS.filter((day) => plan.days[day].enabled && (plan.days[day].assignment ?? day) !== "Daily student choice").length;
  return `<section class="platform-command-card platform-captains-log-planner" aria-labelledby="captains-log-planner-title" data-captains-log-editor-week="${editorWeek}"><p class="platform-command-label">Exit tickets</p><h3 id="captains-log-planner-title">Plan the Captain’s Log</h3><p>Each class keeps seven separate five-day plans. Editing a future week does not change what students see.</p><div class="platform-captains-log-week-controls"><label>Edit plan for<select data-captains-log-editor-week>${CAPTAINS_LOG_PRESET_PROMPTS.map((item) => `<option value="${item.week}"${editorWeek === item.week ? " selected" : ""}>Week ${item.week}</option>`).join("")}</select></label><p><strong>Students are on Week ${activeWeek}.</strong> Change the Current Rotation Week in Class Setup.</p></div><form data-form="captains-log-week-plan" novalidate><input type="hidden" name="week" value="${editorWeek}"><div class="platform-captains-log-weekly-goal"><label>Weekly Goal<strong>Students complete</strong><span><select name="required" data-captains-log-required>${[0,1,2,3,4,5].map((count) => `<option value="${count}"${required === count ? " selected" : ""}>${count}</option>`).join("")}</select> different Captain’s Logs this week.</span></label><p data-captains-log-summary><strong>${required} required · ${enabledCount} prompts available</strong><span>${assignedCount} assigned to specific days · ${enabledCount - assignedCount} student choices</span></p></div><div class="platform-captains-log-days">${dayRows}</div><button type="submit">Save Week ${editorWeek} Plan</button><p data-captains-log-status role="status">Week ${editorWeek}: ${enabledCount} Captain’s Log${enabledCount === 1 ? "" : "s"} planned.${editorWeek === activeWeek ? " This is the class’s current rotation week." : ` Students are currently on Week ${activeWeek}.`}</p></form>${otherClasses.length ? `<details class="platform-captains-log-copy"><summary>Copy Week ${editorWeek} to other classes</summary><fieldset><legend>Copy to</legend>${otherClasses.map((item) => `<label><input type="checkbox" data-captains-log-copy-target value="${escapeHtml(item.id)}"> ${escapeHtml(item.periodLabel || item.displayName)}${item.periodLabel ? ` — ${escapeHtml(item.displayName)}` : ""}</label>`).join("")}</fieldset><button type="button" data-action="copy-captains-log-week">Copy Week ${editorWeek} Plan</button><p data-captains-log-copy-status role="status">Choose one or more classes.</p></details>` : ""}${library.length ? `<details class="platform-captains-log-library"><summary>My Prompt Library (${library.length})</summary>${library.map((item) => `<div><span>${escapeHtml(item.prompt)}</span><button type="button" data-action="delete-captains-log-prompt" data-prompt-id="${escapeHtml(item.id)}">Delete</button></div>`).join("")}</details>` : ""}</section>`;
}

function weeklyReflectionTeacherMarkup(classId) {
  const required = weeklyReflections.requirement(classId);
  return `<section class="platform-classroom-setup platform-weekly-reflection-setup" aria-labelledby="weekly-reflection-setup-title">
    <p class="platform-command-label">Weekly reflection</p>
    <h3 id="weekly-reflection-setup-title">What I Learned Today Requirement</h3>
    <p>Choose how many reflections each student should complete during the current Monday–Sunday week.</p>
    <form data-form="weekly-reflection-requirement" novalidate>
      <label>Responses required this week<select name="required">${[0, 1, 2, 3, 4, 5].map((count) => `<option value="${count}"${required === count ? " selected" : ""}>${count}</option>`).join("")}</select></label>
      <button type="submit">Save Weekly Requirement</button>
      <p data-weekly-reflection-teacher-status role="status">Current requirement: ${required} response${required === 1 ? "" : "s"} per student this week.</p>
    </form>
  </section>`;
}

const evidenceArchive = new Map();

function currentSkillPassport(state = session.read()) {
  return state.role === PLATFORM_ROLES.STUDENT && state.studentId && state.classId
    ? createSkillPassport(window.localStorage, [state.classId, state.studentId]) : null;
}

function skillPassportMarkup(state) {
  const stamps = currentSkillPassport(state)?.read() ?? [];
  return `<section class="platform-skill-passport" data-skill-passport aria-label="Skill Passport">
    <h3>Skill Passport</h3>
    <p>${stamps.length ? `${stamps.length} skill stamp${stamps.length === 1 ? "" : "s"} earned.` : "Earn your first skill stamp by answering an Ask BOB question in Whiteboard."}</p>
    ${stamps.length ? `<ul>${stamps.map(({ title, program, question, answer, earnedAt, snapshot }) =>
      `<li><strong>${escapeHtml(title)}</strong> · ${escapeHtml(program)} · ${escapeHtml(new Date(earnedAt).toLocaleDateString())}
        <p>${escapeHtml(question)} <strong>${escapeHtml(answer)} units</strong></p>
        ${/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(snapshot) ? `<img src="${escapeHtml(snapshot)}" alt="The annotated shape used in the question">` : ""}</li>`).join("")}</ul>` : ""}
  </section>`;
}

function evidenceAccountKey(state) {
  return JSON.stringify([state.classId, state.studentId]);
}

function archiveItems(state) {
  const local = evidenceFoundation.timeline(state).filter((item) => item.savedAt);
  const synced = evidenceArchive.get(evidenceAccountKey(state))?.entries ?? [];
  const sharedIds = new Set(synced.map(({ id }) => id));
  return [...synced, ...local.filter(({ id }) => !sharedIds.has(id))];
}

async function loadEvidenceArchive(state, next = null) {
  const key = evidenceAccountKey(state);
  const previous = evidenceArchive.get(key);
  if (previous?.loading) return;
  evidenceArchive.set(key, { ...previous, loading: true });
  renderEvidenceLogEntries(state);
  const result = await classroomLesson.workspace({ kind: "evidence", ...next });
  if (key !== evidenceAccountKey(session.read()) || session.read().role !== PLATFORM_ROLES.STUDENT) {
    evidenceArchive.delete(key);
    return;
  }
  if (!result.ok || !Array.isArray(result.entries)) {
    evidenceArchive.set(key, { ...previous, loading: false, error: true });
  } else {
    const entries = next ? [...previous.entries, ...result.entries] : result.entries;
    evidenceArchive.set(key, { entries, next: result.next });
  }
  renderEvidenceLogEntries(state);
}

function renderEvidenceLogEntries(state) {
  const gallery = document.querySelector("[data-weekly-evidence]");
  if (gallery) gallery.outerHTML = weeklyEvidenceMarkup(state);
  const region = document.querySelector("[data-evidence-log-entries]");
  if (!region) return;
  const expanded = new Set([...region.querySelectorAll("details[open][data-evidence-folder]")].map((node) => node.dataset.evidenceFolder));
  region.innerHTML = evidenceLogEntries(state, false, expanded);
}

function evidenceProjectLinkMarkup(item, label = "Open Project") {
  if (![EVIDENCE_TYPES.SLIDES, EVIDENCE_TYPES.LINK].includes(item.type)) return "";
  const url = evidenceProjectUrl(item.projectUrl || item.slidesUrl || item.detail, item.type);
  return url ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>` : "";
}

function evidenceLogEntries(state, preview, expanded, demoItems) {
  const items = demoItems ?? (preview ? [] : archiveItems(state));
  const archive = preview ? null : evidenceArchive.get(evidenceAccountKey(state));
  const groups = evidenceWeekFolders(items);
  const open = (key, fallback = false) => (expanded ? expanded.has(key) : fallback) ? " open" : "";
  const weeksMarkup = (weeks, current) => weeks.map(({ monday, label, items }, index) => `
    <details class="platform-evidence-folder" data-evidence-folder="${monday}"${open(String(monday), current && index === 0)}>
      <summary class="platform-panel-summary-subtitle">${escapeHtml(label)}</summary>
      <ol>${items.map((item) => {
        const title = escapeHtml(item.title);
        const editable = isCameraEvidence(item.type);
        const url = item.mediaSaved ? escapeHtml(classroomLesson.evidenceMediaUrl(item.id)) : "";
        const thumb = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(item.thumbnail || "") ? item.thumbnail : "";
        return `<li><span class="platform-evidence-type">${escapeHtml(item.type)}</span><div>
          <strong data-evidence-label>${title}</strong><p>${escapeHtml(item.activity)}</p>
          ${url ? `<a href="${url}" target="_blank" rel="noopener">${item.type === EVIDENCE_TYPES.MORE ? "Open File" : `Open ${escapeHtml(item.type.toLowerCase())}`}</a>` : ""}
          ${item.demoFileUrl ? `<a href="${escapeHtml(item.demoFileUrl)}" download="${escapeHtml(item.fileName)}">Open File</a>` : ""}
          ${item.demoMediaUrl ? item.type === EVIDENCE_TYPES.VIDEO
            ? `<video class="platform-evidence-log-thumbnail" src="${escapeHtml(item.demoMediaUrl)}" controls playsinline></video>`
            : `<img class="platform-evidence-log-thumbnail" src="${escapeHtml(item.demoMediaUrl)}" alt="Demo evidence">` : ""}
          ${thumb ? `<img class="platform-evidence-log-thumbnail" src="${thumb}" loading="lazy" alt="">` : ""}
          ${evidenceProjectLinkMarkup(item) || `<small>${escapeHtml(item.detail || "")}</small>`}
          ${editable ? `<details><summary>Edit label</summary>
            <form data-form="rename-evidence" data-evidence-id="${escapeHtml(item.id)}" data-evidence-class="${escapeHtml(item.classId || "")}">
              <label>Label<input name="label" maxlength="150" required value="${title}"></label>
              <button type="submit">Save Label</button><p role="status"></p>
            </form></details>` : ""}
        </div></li>`;
      }).join("")}</ol>
    </details>`).join("");
  return `${groups.map((group) => group.current ? weeksMarkup(group.weeks, true)
    : `<details class="platform-evidence-folder" data-evidence-folder="${group.label}"${open(group.label)}>
        <summary class="platform-panel-summary"><strong>${escapeHtml(group.label)}</strong></summary>${weeksMarkup(group.weeks, false)}</details>`).join("")}
    ${!items.length && !archive?.loading ? "<p>No evidence saved yet.</p>" : ""}
    ${archive?.loading ? '<p role="status">Loading evidence…</p>' : ""}
    ${archive?.error ? '<p role="status">Evidence history couldn’t load.</p>' : ""}
    ${!archive?.loading && (archive?.next || archive?.error) ? '<button type="button" data-action="evidence-load-older">Load Older Evidence</button>' : ""}`;
}

function weeklyEvidenceMarkup(state, preview = false) {
  const local = preview ? [] : evidenceFoundation.currentWeek(state);
  const now = Date.now();
  const synced = preview ? [] : archiveItems(state).filter((item) => item.classId && item.savedAt >= startOfLocalWeek(now) && item.savedAt <= now);
  const items = [...new Map([...local, ...synced].map((item) => [item.id, item])).values()].sort((a, b) => b.savedAt - a.savedAt);
  const dateLabel = new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric" });
  return `<section class="platform-weekly-evidence" data-weekly-evidence aria-labelledby="weekly-evidence-title">
    <h3 id="weekly-evidence-title">My Evidence This Week</h3>
    ${items.length ? `<ul>${items.map((item) => {
      const thumbnail = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(item.thumbnail || "")
        ? `<img src="${item.thumbnail}" loading="lazy" alt="">`
        : `<span class="platform-weekly-evidence-placeholder" aria-hidden="true">${escapeHtml(item.type)}</span>`;
      return `<li>${thumbnail}${evidenceProjectLinkMarkup(item, item.title) || `<strong>${escapeHtml(item.title)}</strong>`}<small>${escapeHtml(item.type)} · ${escapeHtml(dateLabel.format(item.savedAt))}</small><small>${escapeHtml(item.activity)}</small></li>`;
    }).join("")}</ul>` : '<p>Photos, videos, and other evidence you save this week will appear here.</p>'}
  </section>`;
}

function evidenceCaptureMarkup(state = session.read(), preview = false, demo) {
  const activity = escapeHtml((preview ? missionSettings(state.classId).activity : currentEvidenceActivity()) || "No activity set");
  const draft = demo ? demo.draft : preview ? null : evidenceDraft;
  const logOpen = demo ? demo.logOpen : !preview && evidenceLogOpen;
  const inputAccept = draft?.type === EVIDENCE_TYPES.VIDEO ? "video/*" : draft?.type === EVIDENCE_TYPES.MORE ? "*/*" : "image/*";
  const needsFile = draft && ![EVIDENCE_TYPES.REFLECTION, EVIDENCE_TYPES.SLIDES, EVIDENCE_TYPES.LINK].includes(draft.type);
  return `
    <div class="platform-evidence-workspace">
      <div class="platform-evidence-context"><span>Current activity</span><strong>${activity}</strong><small>Added automatically to new evidence</small></div>
      <div class="platform-evidence-actions" aria-label="Add evidence">
        ${["Photo", "Screenshot", "Video", "Reflection", "More Evidence"].map((type) => `<button type="button" data-action="evidence-start" data-evidence-type="${type}">${type}</button>`).join("")}
        <button type="button" data-action="evidence-start" data-evidence-type="Google Slides">Google Slides</button>
        <button type="button" data-action="evidence-start" data-evidence-type="Project Link">Project Link</button>
        <button type="button" data-action="evidence-start" data-evidence-type="Project Link" data-google-project="vids">Google Vids</button>
        <button class="platform-button platform-button-secondary" type="button" data-action="evidence-open-log" aria-controls="student-evidence-log" aria-expanded="${logOpen}">${logOpen ? "Close Evidence Log" : "Open Evidence Log"}</button>
      </div>
      <div class="platform-evidence-drop" tabindex="0">
        Drag a file here from Files, or press Ctrl+V to paste an image.
        <label>Browse files<input data-evidence-file type="file"></label>
      </div>
      ${draft ? `<section class="platform-evidence-capture" aria-labelledby="evidence-capture-title">
        <p class="platform-stem-work-label">Capture</p><h4 id="evidence-capture-title" tabindex="-1">Add ${escapeHtml(draft.type)}</h4>
        ${needsFile ? `<label class="platform-evidence-file">Choose ${draft.type.toLowerCase()}<input data-evidence-file type="file" accept="${inputAccept}"></label>` : [EVIDENCE_TYPES.SLIDES, EVIDENCE_TYPES.LINK].includes(draft.type) ? `<div>
          ${(draft.type === EVIDENCE_TYPES.SLIDES || draft.googleProject === "vids") ? `<a href="${BLANK_GOOGLE_PROJECTS[draft.googleProject || "slides"].url}" target="_blank" rel="noopener noreferrer">Open ${BLANK_GOOGLE_PROJECTS[draft.googleProject || "slides"].title}</a>` : ""}
          <label>Project name<input data-evidence-project-title maxlength="150" placeholder="Example: My robot design" value="${draft.googleProject === "vids" ? "Google Vids project" : ""}"></label>
          <label>Link to your saved project<input data-evidence-project-url type="url" maxlength="2000" placeholder="https://…"></label>
          <p>${draft.type === EVIDENCE_TYPES.LINK ? "Use the link to your saved Docs, Sheets, Drawings, Canva, Pixilart, Piskel, or other project. " : ""}${demo ? "Files created in Google stay in Google Drive." : "Give your teacher access in the project’s sharing settings before saving the link."}</p>
        </div>` : `<label for="evidence-reflection">What did you try, notice, or change?</label><textarea id="evidence-reflection" data-evidence-reflection maxlength="600" rows="4">${escapeHtml(draft.detail || "")}</textarea>`}
        ${isCameraEvidence(draft.type) && !draft.hasSelection ? `<div data-evidence-camera>
          <video data-evidence-camera-preview autoplay muted playsinline hidden aria-label="Live camera preview"></video>
          <p data-evidence-camera-status role="status"></p>
          <button type="button" data-action="evidence-camera-capture" hidden>${draft.type === EVIDENCE_TYPES.PHOTO ? "Take Photo" : "Start Recording"}</button>
          <button type="button" data-action="evidence-camera-open">Open Camera</button>
        </div>` : ""}
        <div class="platform-evidence-preview" data-evidence-preview>
          ${draft.previewUrl ? (draft.type === EVIDENCE_TYPES.VIDEO ? `<video src="${draft.previewUrl}" controls></video>` : draft.type === EVIDENCE_TYPES.MORE ? `<p><strong>${escapeHtml(draft.fileName)}</strong><br>${escapeHtml(draft.detail)}</p>` : `<img src="${draft.previewUrl}" alt="Preview of evidence ready to save">`) : `<p>${draft.detail ? escapeHtml(draft.detail) : "Your preview will appear here before anything is saved."}</p>`}
        </div>
        ${isCameraEvidence(draft.type) && draft.hasSelection ? `<label>Label for this ${draft.type.toLowerCase()}<input data-evidence-label-input maxlength="150" value="${escapeHtml(draft.label || "")}" placeholder="Example: My tower test"></label>` : ""}
        <div class="platform-actions"><button class="platform-button platform-button-primary" type="button" data-action="evidence-save">Save Evidence</button>${draft.hasSelection ? `<button class="platform-button platform-button-secondary" type="button" data-action="evidence-retake">Retake</button>` : ""}<button class="platform-button platform-button-secondary" type="button" data-action="evidence-cancel">Cancel</button></div>
        <p class="platform-error" data-evidence-error role="alert" hidden></p>
      </section>` : ""}
      <p class="platform-evidence-notice" role="status" aria-live="polite">${escapeHtml(demo?.notice ?? (preview ? "" : evidenceNotice))}</p>
      <section class="platform-evidence-log" id="student-evidence-log" aria-labelledby="evidence-log-title"${logOpen ? "" : " hidden"}>
        <div>${productionIdentityConfig.enabled ? "" : '<p class="platform-stem-work-label">Fictional pilot data</p>'}<h4 id="evidence-log-title" tabindex="-1">Evidence Timeline</h4></div>
        <div data-evidence-log-entries>${evidenceLogEntries(state, preview, undefined, demo?.items)}</div>
      </section>
      <p class="platform-evidence-boundary">${demo ? "Practice evidence clears when you close the demo or after 15 minutes. Links open outside the demo." : productionIdentityConfig.enabled ? "Your teacher can see evidence details and available previews. Project links are sent to your teacher. Access is managed in the project’s sharing settings." : "Fictional pilot only. Photo and Screenshot use the teacher-owned Drive when the local pilot service is running; all other evidence remains in this browser session."}</p>
    </div>`;
}

function teacherEvidenceReviewMarkup() {
  const visible = teacherEvidenceFilter === "All"
    ? PILOT_TEACHER_EVIDENCE
    : PILOT_TEACHER_EVIDENCE.filter((item) => item.type === teacherEvidenceFilter);
  const selected = PILOT_TEACHER_EVIDENCE.find((item) => item.id === teacherEvidenceSelection);
  return `
    <div class="platform-teacher-evidence-review" data-teacher-evidence-review>
      <div class="platform-teacher-evidence-heading">
        <div><p class="platform-command-label">Fictional classroom preview</p><h3 id="teacher-evidence-review-title">Student Evidence</h3></div>
        <label>Show evidence type
          <select data-teacher-evidence-filter>
            ${["All", ...Object.values(EVIDENCE_TYPES)].map((type) => `<option value="${type}"${teacherEvidenceFilter === type ? " selected" : ""}>${type}</option>`).join("")}
          </select>
        </label>
      </div>
      <p>Browse sample evidence without assigning grades, leaving comments, or recording whether a teacher viewed it.</p>
      <div class="platform-teacher-evidence-layout">
        <ul class="platform-teacher-evidence-list" aria-label="Fictional student evidence">
          ${visible.length ? visible.map((item) => `<li><button type="button" data-action="teacher-evidence-open" data-evidence-id="${item.id}" aria-pressed="${item.id === teacherEvidenceSelection}"><span>${escapeHtml(item.student)} · ${escapeHtml(item.type)}</span><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.time)}</small></button></li>`).join("") : "<li><p>No fictional evidence matches this filter.</p></li>"}
        </ul>
        <section class="platform-teacher-evidence-detail" aria-labelledby="teacher-evidence-detail-title" tabindex="-1">
          ${selected ? `<p class="platform-evidence-type">${escapeHtml(selected.type)}</p><h4 id="teacher-evidence-detail-title">${escapeHtml(selected.title)}</h4><p><strong>${escapeHtml(selected.student)}</strong> · ${escapeHtml(selected.activity)}</p><div class="platform-teacher-evidence-artifact" aria-label="Fictional evidence preview">${escapeHtml(selected.detail)}</div><small>${escapeHtml(selected.time)}</small>` : `<h4 id="teacher-evidence-detail-title">Choose fictional evidence</h4><p>Select an item to preview it.</p>`}
        </section>
      </div>
      <p class="platform-evidence-boundary">Preview only. No real student accounts, files, Google Drive, grades, comments, automated messages, or teacher-review history are connected.</p>
    </div>`;
}

function teacherLiveEvidenceMarkup() {
  const choices = (field) => ["All", ...new Set(teacherLiveEvidence.map((item) => item[field]).filter(Boolean))];
  const visible = teacherLiveEvidence.filter((item) => Object.entries(teacherLiveEvidenceFilters).every(([field, value]) => value === "All" || item[field] === value));
  const selected = visible.find((item) => item.id === teacherLiveEvidenceSelection);
  const displayType = (item) => item.evidenceType || "Photo";
  const savedLabel = (item) => item.savedAt ? new Date(item.savedAt).toLocaleString() : "Saved in pilot Drive";
  return `<div class="platform-live-evidence" data-live-evidence-inbox>
    <div class="platform-actions"><button class="platform-button platform-button-secondary" type="button" data-action="evidence-teacher-refresh">Refresh Live Evidence</button></div>
    <p role="status" aria-live="polite">${escapeHtml(teacherLiveEvidenceNotice)}</p>
    ${teacherLiveEvidence.length ? `<div class="platform-live-evidence-filters" aria-label="Filter persistent fictional evidence">
      ${[["studentId", "Student"], ["activity", "Activity"], ["evidenceType", "Evidence type"]].map(([field, label]) => `<label>${label}<select data-live-evidence-filter="${field}">${choices(field).map((value) => `<option value="${escapeHtml(value)}"${teacherLiveEvidenceFilters[field] === value ? " selected" : ""}>${escapeHtml(value)}</option>`).join("")}</select></label>`).join("")}
    </div><div class="platform-teacher-evidence-layout"><ul class="platform-teacher-evidence-list" aria-label="Persistent fictional evidence">
      ${visible.length ? visible.map((item) => `<li><button type="button" data-action="evidence-teacher-live-open" data-evidence-id="${escapeHtml(item.id)}" aria-pressed="${item.id === teacherLiveEvidenceSelection}"><span>${escapeHtml(item.studentId)} · ${escapeHtml(displayType(item))}</span><strong>${escapeHtml(displayType(item))} evidence</strong><small>${escapeHtml(item.activity)} · ${escapeHtml(savedLabel(item))}</small></button></li>`).join("") : "<li>No evidence matches these filters.</li>"}
    </ul><section class="platform-teacher-evidence-detail" aria-label="Live fictional evidence preview">
      ${selected ? `<p class="platform-evidence-type">Live Drive pilot</p><h4>${escapeHtml(displayType(selected))} evidence</h4><p>${escapeHtml(selected.studentId)} · ${escapeHtml(selected.activity)} · ${escapeHtml(savedLabel(selected))}</p><small class="platform-live-evidence-filename">Drive file: ${escapeHtml(selected.name)}</small>${teacherLiveEvidencePreviewUrl ? `<img class="platform-live-evidence-preview" src="${teacherLiveEvidencePreviewUrl}" alt="Fictional student visual evidence preview" tabindex="-1">` : `<p>Choose this item to load its protected visual preview.</p>`}` : `<p>Select a live submission to preview it.</p>`}
    </section></div>` : ""}
  </div>`;
}

function governanceSimulationMarkup({ policyReady }) {
  const state = evidenceGovernanceSimulation.read();
  const selected = teacherLiveEvidence.find((item) => item.id === teacherLiveEvidenceSelection) || PILOT_TEACHER_EVIDENCE.find((item) => item.id === teacherEvidenceSelection) || PILOT_TEACHER_EVIDENCE[0];
  const evidenceId = selected?.id || "fictional-evidence-preview";
  const evidenceLabel = selected?.name || selected?.title || "Fictional visual evidence";
  const pending = state.status === GOVERNANCE_SIMULATION_STATUS.PENDING_ADMIN;
  const finished = [GOVERNANCE_SIMULATION_STATUS.APPROVED_FOR_TRASH, GOVERNANCE_SIMULATION_STATUS.REJECTED, GOVERNANCE_SIMULATION_STATUS.CANCELED].includes(state.status);
  const statusMessages = {
    [GOVERNANCE_SIMULATION_STATUS.EMPTY]: policyReady ? "Ready to simulate a teacher request. No Drive file will change." : "Save the governance draft before starting a simulation.",
    [GOVERNANCE_SIMULATION_STATUS.PENDING_ADMIN]: "Pending fictional administrator review. The evidence remains unchanged.",
    [GOVERNANCE_SIMULATION_STATUS.APPROVED_FOR_TRASH]: "Approved for recoverable-trash simulation. No Drive file was moved or deleted.",
    [GOVERNANCE_SIMULATION_STATUS.REJECTED]: "Request rejected. The evidence remains unchanged.",
    [GOVERNANCE_SIMULATION_STATUS.CANCELED]: "Request canceled. The evidence remains unchanged.",
  };
  return `<div data-governance-simulation>
    <p class="platform-command-label">Fictional approval workflow · no Drive changes</p>
    <h3 id="governance-simulation-title">Governance Enforcement Simulation</h3>
    <p>Practice the lowest-support approval path before production: teacher request, administrator decision, recoverable trash, and an audit history.</p>
    <p class="platform-governance-selected"><strong>Selected fictional evidence:</strong> ${escapeHtml(evidenceLabel)}</p>
    ${state.status === GOVERNANCE_SIMULATION_STATUS.EMPTY ? `<form data-form="governance-simulation-request" novalidate>
      <input type="hidden" name="evidenceId" value="${escapeHtml(evidenceId)}"><input type="hidden" name="evidenceLabel" value="${escapeHtml(evidenceLabel)}">
      <label>Reason for the request<textarea name="reason" maxlength="240" required placeholder="Example: Course ended and the approved retention period has passed"></textarea></label>
      <label class="platform-evidence-drive-confirmation"><input type="checkbox" name="exportOffered" value="yes" required><span>Confirm that a teacher export was offered before this request.</span></label>
      <button type="submit"${policyReady ? "" : " disabled"}>Submit Fictional Request</button>
    </form>` : ""}
    ${pending ? `<form data-form="governance-simulation-decision" novalidate>
      <label>Fictional reviewer label<input name="reviewer" maxlength="80" placeholder="Example: District administrator" required></label>
      <label>Decision note<textarea name="note" maxlength="240" required></textarea></label>
      <div class="platform-actions"><button type="submit" name="decision" value="approve">Approve Recoverable Trash</button><button type="submit" name="decision" value="reject">Reject Request</button><button type="button" data-action="governance-simulation-cancel">Cancel Request</button></div>
    </form>` : ""}
    ${finished ? `<button type="button" data-action="governance-simulation-reset">Start Another Simulation</button>` : ""}
    <p class="platform-error" data-governance-simulation-error role="alert" hidden></p>
    <p class="platform-evidence-governance-status" data-state="${pending ? "pending" : finished ? "saved" : "draft-required"}" data-governance-simulation-status role="status" aria-live="polite">${statusMessages[state.status]}</p>
    <h4>Simulation audit history</h4>
    ${state.audit.length ? `<ol class="platform-governance-audit">${state.audit.map((item) => `<li><strong>${escapeHtml(item.action.replaceAll("_", " "))}</strong><span>${escapeHtml(item.detail)}</span><small>${escapeHtml(new Date(item.at).toLocaleString())}</small></li>`).join("")}</ol>` : "<p>No simulated governance events yet.</p>"}
    <p class="platform-evidence-boundary"><strong>Production boundary:</strong> this workflow never deletes, trashes, moves, or exports a real Google Drive file.</p>
  </div>`;
}

function googleConnectionPreviewMarkup() {
  const state = googleConnectionPreview.read();
  const productionReadiness = assessGoogleOAuthReadiness();
  const consentOpen = state.status === GOOGLE_CONNECTION_PREVIEW_STATUS.CONSENT_PREVIEW;
  const connected = state.status === GOOGLE_CONNECTION_PREVIEW_STATUS.CONNECTED_PREVIEW;
  return `<div data-google-connection-preview>
    <p class="platform-command-label">Production experience preview · teacher only</p>
    <h3 id="google-connection-preview-title">Connect Teacher Google Drive</h3>
    <p>This is the intended low-support subscription flow. It demonstrates what teachers will see after production OAuth is configured.</p>
    <div class="platform-google-connection-summary">
      <p><strong>Teacher:</strong> Signs in and approves once</p>
      <p><strong>Students:</strong> No Google sign-in or Drive permission</p>
      <p><strong>Access:</strong> Only files created or selected through THINKamigBOB</p>
    </div>
    ${!consentOpen && !connected ? `<button type="button" data-action="google-connection-preview-begin">Preview Connect Google Drive</button>` : ""}
    ${consentOpen ? `<form data-form="google-connection-preview" novalidate>
      <div class="platform-google-consent-preview" role="group" aria-labelledby="google-consent-preview-title">
        <h4 id="google-consent-preview-title">Permission preview</h4>
        <p>THINKamigBOB would request permission to create and manage only its own evidence files—not view the teacher’s entire Drive.</p>
        <code>${GOOGLE_DRIVE_FILE_SCOPE}</code>
      </div>
      <label class="platform-evidence-drive-confirmation"><input type="checkbox" name="teacherConfirmed" value="yes"> I understand that the teacher—not students—authorizes this connection.</label>
      <label class="platform-evidence-drive-confirmation"><input type="checkbox" name="studentBoundaryConfirmed" value="yes"> Students will join THINKamigBOB without Google accounts or Drive permissions.</label>
      <div class="platform-actions"><button type="submit">Simulate Teacher Approval</button><button type="button" data-action="google-connection-preview-cancel">Cancel</button></div>
    </form>` : ""}
    ${connected ? `<div class="platform-google-connected-preview"><strong>Connection preview complete</strong><p>Future folder: ${escapeHtml(state.folderName)}</p><p>Narrow permission: <code>drive.file</code></p><button type="button" data-action="google-connection-preview-disconnect">Disconnect Preview</button></div>` : ""}
    <p class="platform-error" data-google-connection-preview-error role="alert" hidden></p>
    <p class="platform-evidence-drive-status" data-state="${connected ? "prepared" : "not-configured"}" role="status" aria-live="polite">${connected ? "Preview connected for this browser session. No Google account or Drive data was accessed." : consentOpen ? "Review the narrow teacher permission and student boundary." : "Not connected. Production Google OAuth credentials have not been configured."}</p>
    <details class="platform-google-oauth-readiness">
      <summary>Production connection readiness: ${productionReadiness.readyCount}/${productionReadiness.totalCount} gates complete</summary>
      <ul>${productionReadiness.gates.map((gate) => `<li data-state="${gate.ready ? "ready" : "pending"}"><span aria-hidden="true">${gate.ready ? "✓" : "○"}</span>${escapeHtml(gate.label)}</li>`).join("")}</ul>
      <p>The production service will use server endpoints for status, connection, callback, and disconnect. OAuth secrets and teacher refresh tokens must never enter browser code.</p>
      <small>Connection start: <code>${GOOGLE_OAUTH_ENDPOINTS.start}</code></small>
    </details>
    <p class="platform-evidence-boundary">Preview only. No OAuth token, Google identity, school account, or Drive file is created or stored.</p>
  </div>`;
}

function currentClassCodeMarkup(classroom) {
  return classroom?.classCode ? `<strong data-current-class-code>${escapeHtml(classroom.classCode)}</strong>`
    : '<span data-current-class-code>Open Roster to set up</span>';
}

function shell(content, { title, eyebrow = "Platform Foundation", subtitle = "", headingAction = "", signedIn = false, teacherContext = null, preview = false } = {}) {
  if (!preview) document.title = `${title} | THINKamigBOB`;
  const activeTeacherRoute = currentRoute();
  return `
    <header class="platform-header">
      <a class="platform-brand" href="#${ROUTES.WELCOME}" aria-label="THINKamigBOB Platform home">
        <span class="platform-brand-mark" aria-hidden="true">BOB</span>
        <span class="platform-brand-copy">
          <strong>THINKamigBOB</strong>
          <small>STEM Learning Platform</small>
          ${teacherContext ? `<span class="platform-amig-meaning" aria-label="AMIG means Ask, Make, Improve, Grow"><b>AMIG</b><span>Ask <i aria-hidden="true">•</i> Make <i aria-hidden="true">•</i> Improve <i aria-hidden="true">•</i> Grow</span></span>` : ""}
        </span>
      </a>
      ${teacherContext ? `
        <nav class="platform-teacher-menu" aria-label="Teacher tools">
          <details class="platform-teacher-menu-category${activeTeacherRoute === ROUTES.TEACHER_DASHBOARD ? " is-active" : ""}"><summary>Today</summary><div class="platform-teacher-menu-panel"><strong class="platform-teacher-menu-heading">Teacher Command Center</strong><a href="#${ROUTES.TEACHER_DASHBOARD}">Run Today’s Class</a><a href="#${ROUTES.TEACHER_DASHBOARD}" data-action="open-teacher-dashboard-section" data-scroll-target="teacher-mission-workshop">Inventor’s Workshop</a><a href="#${ROUTES.TEACHER_DASHBOARD}" data-action="open-teacher-dashboard-section" data-scroll-target="teacher-live-lesson-dashboard">Live Lesson Dashboard</a></div></details>
          <details class="platform-teacher-menu-category${activeTeacherRoute === ROUTES.TEACHER_CLASSES ? " is-active" : ""}"><summary>Classes</summary><div class="platform-teacher-menu-panel"><strong class="platform-teacher-menu-heading">Manage Classes</strong><a href="#${ROUTES.TEACHER_CLASSES}" data-action="open-manage-classes-section" data-scroll-target="teacher-existing-class">Edit Existing Class</a><a href="#${ROUTES.TEACHER_CLASSES}" data-action="open-manage-classes-section" data-scroll-target="teacher-class-schedule">Class Schedule</a><a href="#${ROUTES.TEACHER_CLASSES}" data-action="open-manage-classes-section" data-scroll-target="teacher-class-sharing">Share Setup &amp; Messages</a><a href="#${ROUTES.TEACHER_CLASSES}" data-action="open-manage-classes-section" data-scroll-target="teacher-create-classroom">Create a New Class</a><a href="#${ROUTES.TEACHER_CLASSES}" data-action="open-manage-classes-section" data-scroll-target="teacher-setup-tools">Connections &amp; Safeguards</a></div></details>
          <details class="platform-teacher-menu-category"><summary>Evidence</summary><div class="platform-teacher-menu-panel"><a href="#${ROUTES.TEACHER_DASHBOARD}" data-action="open-teacher-dashboard-section" data-scroll-target="teacher-mission-data">Student Evidence</a></div></details>
          <details class="platform-teacher-menu-category"><summary>Account</summary><div class="platform-teacher-menu-panel"><button type="button" data-action="reserved-nav" data-label="Settings">Settings</button><button type="button" data-action="sign-out">Sign Out</button></div></details>
        </nav>
      ` : signedIn ? '<button class="platform-button platform-button-quiet" type="button" data-action="sign-out">Sign out</button>' : ""}
    </header>
    ${teacherContext ? `<aside class="platform-teacher-context" aria-label="Current teacher and class"><span><small>Teacher</small><strong>${escapeHtml(teacherContext.teacherName)}</strong></span><label class="platform-teacher-class-picker"><small>Current class</small>${teacherClassSelectMarkup(session.read().teacherId)}</label><span><small>Class code</small>${currentClassCodeMarkup(currentTeacherClass(session.read().teacherId))}</span><span><small>Current period</small><strong>${escapeHtml(teacherContext.periodLabel)}</strong></span></aside>` : ""}
    <main id="platform-main" class="platform-main" tabindex="-1">
      <div class="platform-page-heading">
        <p class="platform-eyebrow">${escapeHtml(eyebrow)}</p>
        <h1>${escapeHtml(title)}</h1>
        ${subtitle || headingAction ? `<div class="platform-page-heading-bottom">
          ${subtitle ? `<p class="platform-page-subtitle">${escapeHtml(subtitle)}</p>` : ""}
          ${headingAction}
        </div>` : ""}
      </div>
      ${content}
    </main>
    <footer class="platform-footer">PB-001 development preview • Production accounts and persistent identity are not yet connected.</footer>
  `;
}

function fixtureNotice(details = "") {
  return `
    <aside class="platform-dev-notice" aria-label="Development fixture notice">
      <strong>Development preview</strong>
      <p>${escapeHtml(DEVELOPMENT_FIXTURE_NOTICE)}</p>
      ${details}
    </aside>
  `;
}

function welcomeView() {
  return shell(`
    <section class="platform-hero">
      <p class="platform-lead">A clear starting point for teachers and students.</p>
      <div class="platform-entry-grid">
        <article class="platform-entry-card">
          <span class="platform-card-icon" aria-hidden="true">T</span>
          <h2>Teachers</h2>
          <p>Open the development login or review the future account-creation path.</p>
          <div class="platform-actions">
            <a class="platform-button platform-button-primary" href="#${ROUTES.PREVIEW_TEACHER}">Open Teacher Preview — No Sign-In</a>
            <a class="platform-button platform-button-primary" href="#${ROUTES.TEACHER_LOGIN}">Teacher Login</a>
            <a class="platform-button platform-button-secondary" href="#${ROUTES.TEACHER_CREATE}">Create Teacher Account</a>
          </div>
        </article>
        <article class="platform-entry-card">
          <span class="platform-card-icon" aria-hidden="true">S</span>
          <h2>Students</h2>
          <p>Enter with a class code, select your roster name, and use your private identifier.</p>
          <div class="platform-actions"><a class="platform-button platform-button-primary" href="#${ROUTES.PREVIEW_STUDENT}">Open Student Preview — No Codes</a><a class="platform-button platform-button-secondary" href="#${ROUTES.STUDENT_ENTRY}">Student Entry</a></div>
        </article>
      </div>
    </section>
  `, { title: "Welcome" });
}

function teacherLoginView() {
  const access = `<details><summary>Show development test access</summary><dl><dt>Email</dt><dd><code>${escapeHtml(DEVELOPMENT_FIXTURE_ACCESS.teacherEmail)}</code></dd><dt>Password</dt><dd><code>${escapeHtml(DEVELOPMENT_FIXTURE_ACCESS.teacherPassword)}</code></dd></dl></details>`;
  return shell(`
    <div class="platform-form-layout">
      <section class="platform-panel platform-production-entry" aria-labelledby="teacher-production-entry-title">
        <p class="platform-context-label">Production sign-in foundation</p>
        <h2 id="teacher-production-entry-title">Continue with Google</h2>
        <p>Teachers will sign in with Google. Drive access is requested separately only when a teacher chooses to connect Evidence.</p>
        <div data-production-google-signin></div>
        ${productionIdentityConfig.googleEnabled ? "" : '<button class="platform-button platform-button-primary" type="button" disabled aria-describedby="teacher-production-entry-status">Continue with Google</button>'}
        <p id="teacher-production-entry-status" class="platform-entry-status">${productionIdentityConfig.googleEnabled ? "Ready for secure Google sign-in." : "Setup required. No Google sign-in request will run in this local pilot."}</p>
      </section>
      <form class="platform-panel platform-form" data-form="teacher-login" novalidate>
        <p class="platform-context-label">Local fictional pilot</p>
        <a class="platform-button platform-button-primary platform-preview-entry-button" href="#${ROUTES.PREVIEW_TEACHER}">Open Teacher Preview — No Sign-In</a>
        <p class="platform-entry-status">Uses fictional local preview data only. No Google account or password is needed.</p>
        <hr>
        <div class="platform-field">
          <label for="teacher-email">Email</label>
          <input id="teacher-email" name="email" type="email" autocomplete="username" required>
        </div>
        <div class="platform-field">
          <label for="teacher-password">Password</label>
          <input id="teacher-password" name="password" type="password" autocomplete="current-password" required>
        </div>
        <p class="platform-error" data-error role="alert" hidden></p>
        <button class="platform-button platform-button-primary" type="submit">Continue to Teacher Dashboard</button>
        <div class="platform-text-links">
          <a href="#${ROUTES.TEACHER_RECOVERY}">Forgot password?</a>
          <a href="#${ROUTES.WELCOME}">Back to Welcome</a>
        </div>
      </form>
      ${fixtureNotice(access)}
    </div>
  `, { title: "Teacher Login", eyebrow: "Teacher entry" });
}

function teacherCreateView() {
  return shell(`
    <section class="platform-panel platform-shell-message">
      <h2>Teacher account creation is reserved</h2>
      <p>Production registration requires an approved authentication service. No account will be created in PB-001.</p>
      <div class="platform-actions">
        <a class="platform-button platform-button-primary" href="#${ROUTES.TEACHER_LOGIN}">Go to Teacher Login</a>
        <a class="platform-button platform-button-secondary" href="#${ROUTES.WELCOME}">Back to Welcome</a>
      </div>
    </section>
  `, { title: "Create Teacher Account", eyebrow: "Future account service" });
}

function teacherRecoveryView() {
  return shell(`
    <section class="platform-panel platform-shell-message">
      <h2>Password recovery is reserved</h2>
      <p>Email verification and password recovery require an approved authentication service. No recovery message will be sent in PB-001.</p>
      <div class="platform-actions">
        <a class="platform-button platform-button-primary" href="#${ROUTES.TEACHER_LOGIN}">Return to Teacher Login</a>
        <a class="platform-button platform-button-secondary" href="#${ROUTES.WELCOME}">Back to Welcome</a>
      </div>
    </section>
  `, { title: "Password Recovery", eyebrow: "Future account service" });
}

function studentRecoveryQuestionsMarkup() {
  return STUDENT_RECOVERY_QUESTIONS.map(([key, prompt, choices]) => `<label>${prompt}
    <select name="recovery-${key}"><option value="">Choose an answer</option>
      ${choices.map((choice) => `<option>${choice}</option>`).join("")}
    </select></label>`).join("");
}

function studentRecoverySavedOnThisBrowser(studentId) {
  try { return window.localStorage.getItem(`thinkamigbob.recovery-ready.${studentId}`) === "yes"; }
  catch { return false; }
}

function recoveryAnswers(data) {
  return Object.fromEntries(STUDENT_RECOVERY_QUESTIONS.map(([key]) => [key, data.get(`recovery-${key}`)]));
}

function studentSignInRosterMarkup(roster, classCode) {
  return `<form class="platform-panel platform-class-entry-roster" data-form="production-student-entry" novalidate>
    <h2>${escapeHtml(roster.name)}</h2>
    <input type="hidden" name="classCode" value="${escapeHtml(classCode)}">
    ${roster.students.length ? `<label>Choose your roster name and Bob Name
      <select name="studentId" data-entry-student-picker required>
        <option value="">Select your name</option>
        ${roster.students.map(({ id, name, bobName }) =>
          `<option value="${escapeHtml(id)}">${escapeHtml(name)}${bobName ? ` · ${escapeHtml(bobName)}` : ""}</option>`).join("")}
      </select>
    </label>` : "<p>No students are listed. Ask your teacher for help.</p>"}
    <div class="platform-entry-credentials" data-entry-credentials hidden>
      ${roster.pictureLoginEnabled ? `<label>How will you sign in?<select name="mode" data-picture-entry-mode>
        ${roster.pictureRequired ? "" : '<option value="code">Use my private code</option>'}
        <option value="sign-in">Sign in with my Secret Picture</option>
        <option value="setup">${roster.pictureRequired ? "Set up my first Secret Picture" : "Set or reset my Secret Picture"}</option>
      </select></label>` : '<input type="hidden" name="mode" value="code">'}
      <label data-picture-private-code${roster.pictureRequired ? " hidden" : ""}>Private student code<input name="studentCode" type="password" autocomplete="off" maxlength="32"></label>
      ${roster.pictureLoginEnabled ? `<div data-entry-picture-choices${roster.pictureRequired ? "" : " hidden"}>${studentPictureChoicesMarkup()}</div>` : ""}
      <details class="platform-student-recovery">
        <summary>Forgot both sign-in methods?</summary>
        <p>Answer your three questions, then ask your teacher to reset your sign-in.</p>
        ${studentRecoveryQuestionsMarkup()}
        <button type="button" data-action="request-student-recovery">Ask My Teacher for Help</button>
        <p data-recovery-status role="status"></p>
      </details>
    </div>
    <p class="platform-error" data-error role="alert" tabindex="-1" hidden></p>
    <button class="platform-button platform-button-primary" type="submit" disabled>Open Student Dashboard</button>
    <button type="button" data-action="change-student-entry-class">Use a Different Class Code</button>
  </form>`;
}

function studentEntryView() {
  const access = `<details><summary>Show development class code</summary><p><code>${escapeHtml(DEVELOPMENT_FIXTURE_ACCESS.classCode)}</code></p></details>`;
  return shell(`
    <div class="platform-form-layout">
      <div data-production-student-signin>
      <form class="platform-panel platform-production-entry" data-form="find-production-class" aria-labelledby="student-production-entry-title" novalidate>
        <h2 id="student-production-entry-title">Enter your classroom</h2>
        <label for="production-class-code">Class Code</label>
        <input id="production-class-code" name="classCode" type="text" placeholder="Example: apple42"${productionIdentityConfig.studentEnabled ? "" : " disabled"} autocomplete="off" autocapitalize="none" maxlength="32" required>
        <p class="platform-error" data-error role="alert" tabindex="-1" hidden></p>
        <button class="platform-button platform-button-primary" type="submit"${productionIdentityConfig.studentEnabled ? "" : " disabled"}>Find My Class</button>
      </form>
      </div>
      ${productionIdentityConfig.studentEnabled ? "" : `
      <form class="platform-panel platform-form" data-form="student-entry" novalidate>
        <p class="platform-context-label">Local fictional pilot</p>
        <button class="platform-button platform-button-primary platform-preview-entry-button" type="button" data-action="open-student-preview">Open Student Preview — No Codes</button>
        <p class="platform-entry-status">Opens the fictional Ada Rivera preview in Preview STEM Class.</p>
        <hr>
        <p>Ask your teacher for your class code.</p>
        <div class="platform-field">
          <label for="class-code">Class Code</label>
          <input id="class-code" name="classCode" type="text" inputmode="text" autocomplete="off" autocapitalize="characters" maxlength="24" required>
        </div>
        <p class="platform-error" data-error role="alert" hidden></p>
        <button class="platform-button platform-button-primary" type="submit">Find My Class</button>
        <a class="platform-back-link" href="#${ROUTES.WELCOME}">Back to Welcome</a>
      </form>
      `}
      ${productionIdentityConfig.studentEnabled ? "" : fixtureNotice(access)}
    </div>
  `, { title: "Student Entry", eyebrow: "Step 1 of 3" });
}

function classRosterPanelMarkup(classroom) {
  if (!productionIdentityConfig.enabled || !classroom || !productionTeacherClasses.some((item) => item.id === classroom.id)) return "";
  return `<section class="platform-class-roster" data-class-roster data-class-id="${escapeHtml(classroom.id)}" aria-labelledby="class-roster-title">
    <h4 id="class-roster-title">Roster &amp; Sign-In</h4>
    <p>Class code ${currentClassCodeMarkup(classroom)}</p>
    <button class="platform-button platform-button-primary" type="button" data-action="load-class-roster">Open Roster &amp; Sign-In Settings</button>
    <div data-class-roster-content></div>
  </section>`;
}

function classRosterDetailsMarkup(roster, issued, message = "") {
  const active = roster.students.filter((student) => student.active);
  const removed = roster.students.filter((student) => !student.active);
  const pending = active.filter((student) => student.bobNameRequest).length;
  const destinations = productionTeacherClasses.filter(({ id }) => id !== roster.classId);
  const printRows = active.map((student) => `<tr><td>${escapeHtml(student.name)}</td><td>${escapeHtml(student.bobName || "—")}</td><td>${student.studentCode ? `<code>${escapeHtml(student.studentCode)}</code>` : "Reset code to print"}</td></tr>`).join("");
  const activeForm = (student) => `<form data-form="class-roster-change" data-student-id="${escapeHtml(student.id)}" aria-label="Settings for ${escapeHtml(student.name)}">
    <h5>${escapeHtml(student.name)}</h5>
    <div class="platform-roster-fields">
      <label>Roster name / username<input name="name" maxlength="40" value="${escapeHtml(student.name)}"></label>
      <label>Bob Name<input name="bobName" maxlength="40" value="${escapeHtml(student.bobName)}" placeholder="Optional"></label>
    </div>
    <div class="platform-actions" data-teacher-bob-choices></div>
    <p data-teacher-bob-status role="status" hidden></p>
    <div class="platform-actions">
      <button type="button" data-action="generate-roster-bob-names">Generate 3 Bob Names</button>
      <button type="submit" name="operation" value="edit">Save Names</button>
    </div>
    ${student.recoveryRequested ? '<p><strong>Sign-in reset requested</strong> · The student answered all three questions. Confirm their identity before selecting Reset Private Code.</p>' : ""}
    <details class="platform-student-roster-credentials">
      <summary>View or Edit Student Sign-In</summary>
      <p>Current private code: ${student.studentCode ? `<code>${escapeHtml(student.studentCode)}</code>` : "Replace the existing code to make it viewable."}</p>
      <label>New private code<input name="newStudentCode" type="text" inputmode="numeric" pattern="[0-9]{3}" maxlength="3" autocomplete="off"></label>
      <button type="submit" name="operation" value="set-code">Save Private Code</button>
      <h6>Secret Picture</h6>
      ${student.pictureIsSet && !student.picture ? "<p>This older sequence can be replaced with a new one.</p>" : ""}
      ${roster.pictureLoginEnabled || student.picture ? studentPictureChoicesMarkup(student.picture ?? []) : "<p>Enable Secret Picture for this class to edit a sequence.</p>"}
      ${roster.pictureLoginEnabled ? '<button type="submit" name="operation" value="set-picture">Save Secret Picture</button>' : ""}
    </details>
    ${student.bobNameRequest ? `<div class="platform-bob-name-request">
      <input type="hidden" name="requestId" value="${escapeHtml(student.bobNameRequest.id)}">
      <p>Bob Name request: <strong>${escapeHtml(student.bobNameRequest.bobName || "Use roster name")}</strong></p>
      <button type="submit" name="operation" value="approve-bob-name">Approve Name Change</button>
      <button type="submit" name="operation" value="decline-bob-name">Decline Name Change</button>
    </div>` : ""}
    ${destinations.length ? `<details><summary>Move to Another Class</summary>
      <label>Destination class<select name="destinationClassId"><option value="">Choose a class</option>${destinations.map((item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(teacherClassLabel(item))}</option>`).join("")}</select></label>
      <label><input type="checkbox" name="moveCurrentYearWork" checked> Move this school year’s Evidence Vault and Captain’s Log records</label>
      <small>For a new school year, clear this checkbox so the work stays in the original class.</small>
      <button type="submit" name="operation" value="move-student">Move Student</button>
    </details>` : ""}
    <div class="platform-actions">
      <button type="submit" name="operation" value="reset-code">Reset Private Code</button>
      <button type="submit" name="operation" value="remove">Remove Student</button>
    </div>
  </form>`;
  return `
    <button class="platform-button platform-button-secondary" type="button" data-action="print-current-roster">Print Class Roster &amp; Private Codes</button>
    <template data-print-class-roster><h1>${escapeHtml(roster.name)}</h1><p>Teacher copy · Private sign-in codes</p>
      <table><thead><tr><th>Student name</th><th>Bob Name</th><th>Private code</th></tr></thead><tbody>${printRows}</tbody></table></template>
    <form data-form="class-roster-change"><button class="platform-archive-class-button" type="submit" name="operation" value="archive-class">Archive This Class</button></form>
    <p data-roster-status role="status">${escapeHtml(message)}</p>
    ${pending ? `<p><strong>${pending} Bob Name ${pending === 1 ? "request" : "requests"} to review</strong></p>` : ""}
    ${issued ? `<div class="platform-roster-issued" data-roster-issued>
      <strong>${issued.classCode ? `Class code for ${escapeHtml(issued.className)}` : `Private code for ${escapeHtml(issued.studentName)}`}</strong>
      <code>${escapeHtml(issued.classCode || issued.code)}</code>
      <p>${issued.classCode ? "Share this new code with your class. The old class code no longer works." : "Give this code privately to the student."}</p>
      <button type="button" data-action="hide-roster-code">Hide Code</button>
    </div>` : ""}
    <form data-form="class-roster-change" aria-label="Classroom sign-in settings">
      <h5>Classroom Sign-In Settings</h5>
      <label>Class name<input name="name" required maxlength="80" value="${escapeHtml(roster.name)}"></label>
      <input type="hidden" name="signInName" value="${roster.signInName === "bob" ? "bob" : "roster"}">
      <p>Students select their roster name and Bob Name together, then use their Secret Picture or private code.</p>
      <label>Sign-in method<select name="pictureLogin">
        <option value="off"${roster.pictureLoginEnabled ? "" : " selected"}>Private code only</option>
        <option value="picture"${roster.pictureRequired ? " selected" : ""}>Secret Picture</option>
        <option value="on"${roster.pictureLoginEnabled && !roster.pictureRequired ? " selected" : ""}>Let students choose each time</option>
      </select></label>
      <button type="submit" name="operation" value="settings">Save Sign-In Settings</button>
      ${roster.classCode ? "" : `<label>Existing class code<input name="existingClassCode" maxlength="32" autocomplete="off"></label>
        <button type="submit" name="operation" value="save-existing-class-code">Show My Existing Class Code</button>`}
      <button type="submit" name="operation" value="replace-class-code">Generate a New Class Code</button>
    </form>
    <form data-form="class-roster-change"><button type="submit" name="operation" value="offer-sign-in-choice-in-all-classes">Offer Code or Picture in All My Active Classes</button></form>
    <form data-form="class-roster-change" aria-label="Add a student">
      <h5>Add a Student</h5>
      <div class="platform-roster-fields">
        <label>Roster name / username<input name="name" maxlength="40" required></label>
        <label>Bob Name<input name="bobName" maxlength="40" placeholder="Optional"></label>
      </div>
      <button type="submit" name="operation" value="add"${active.length >= 40 ? " disabled" : ""}>Add Student &amp; Create Code</button>
    </form>
    <h5>Active Students (${active.length}/40)</h5>
    <form data-form="class-roster-change" aria-label="Assign random Bob Names">
      <button type="submit" name="operation" value="assign-class-bob-names"${active.some((student) => !student.bobName && !student.bobNameChoiceStarted) ? "" : " disabled"}>Assign Random Bob Names</button>
      <small>Assigns a unique name to each student who hasn’t chosen or received one.</small>
    </form>
    <div class="platform-roster-list">${active.map(activeForm).join("") || "<p>No active students.</p>"}</div>
    ${removed.length ? `<details><summary>Removed students (${removed.length})</summary>
      <div class="platform-roster-list">${removed.map((student) => `<form data-form="class-roster-change" data-student-id="${escapeHtml(student.id)}">
        <strong>${escapeHtml(student.name)}</strong>
        <button type="submit" name="operation" value="restore"${active.length >= 40 ? " disabled" : ""}>Restore Student</button>
      </form>`).join("")}</div>
    </details>` : ""}`;
}

function classroomSetupMarkup() {
  const classroom = oneTimeClassroomCodes;
  return `<details id="teacher-create-classroom" class="platform-manage-advanced platform-manage-step" data-classroom-setup${classroom ? " open" : ""}>
    <summary><span><strong>Create a New Class</strong></span><small>Set up a new roster and student sign-in codes</small></summary>
    <div class="platform-classroom-setup">
    <form class="platform-create-class-flow" data-form="production-classroom-setup" novalidate>
      <label>Class name<input name="name" maxlength="80" required placeholder="STEM Lab — Period 2"></label>
      <label>Paste class list here <small>One student per line</small>
        <textarea name="rosterPaste" rows="5" required placeholder="Ava Martin&#10;Liam Chen"></textarea>
      </label>
      <label>Which name comes first?
        <select name="rosterOrder" required>
          <option value="">Select name order</option>
          <option value="first-last">First name first (Ava Martin)</option>
          <option value="last-first">Last name first (Martin, Ava)</option>
        </select>
      </label>
      <button class="platform-button platform-button-secondary" type="button" data-action="generate-new-class-bob-names"${productionIdentityConfig.enabled ? "" : " disabled"}>Create Bob Names</button>
      <p data-roster-paste-status role="status"></p>
      <div data-new-class-bob-names hidden></div>
      <fieldset class="platform-create-class-sign-in">
        <legend>How will students sign in?</legend>
        <label><input type="radio" name="signInMethod" value="code"> Student code</label>
        <label><input type="radio" name="signInMethod" value="picture"> Secret Picture</label>
        <label><input type="radio" name="signInMethod" value="choice" checked> Let students choose each time</label>
        <small>Students use their private code to set up their first Secret Picture.</small>
      </fieldset>
      <button class="platform-button platform-button-primary" type="submit"${productionIdentityConfig.enabled ? "" : " disabled"}>Create Class</button>
      <p class="platform-error" data-error role="alert" hidden></p>
      <p class="platform-entry-status" role="status" aria-live="polite">${productionIdentityConfig.enabled ? "Ready. Codes will be available in the class roster." : "Setup preview only. Production identity stays off on localhost and no classroom will be created."}</p>
    </form>
    ${classroom ? `<section class="platform-code-sheet" aria-labelledby="classroom-code-sheet-title">
      <p class="platform-code-warning">Print this sheet or reopen the roster to view student codes.</p>
      <h4 id="classroom-code-sheet-title" tabindex="-1">${escapeHtml(classroom.name)}</h4>
      <p class="platform-class-code"><span>Class code</span><strong>${escapeHtml(classroom.classCode)}</strong></p>
      <table><thead><tr><th>Student</th><th>Private student code</th></tr></thead><tbody>${classroom.students.map((student) => `<tr><td>${escapeHtml(student.displayLabel)}</td><td><code>${escapeHtml(student.studentCode)}</code></td></tr>`).join("")}</tbody></table>
      <div class="platform-actions platform-code-sheet-actions"><button type="button" data-action="print-classroom-codes">Print Code Sheet</button><button type="button" data-action="close-classroom-codes">Close &amp; Hide Codes</button></div>
    </section>` : ""}
    </div>
  </details>`;
}

function studentRosterView(state) {
  const classRecord = getClassById(state.pendingClassId);
  const roster = classRecord ? getRosterForClass(classRecord.id) : [];
  const rosterButtons = roster.map((student) => `
    <button class="platform-roster-button" type="button" data-action="select-student" data-student-id="${escapeHtml(student.id)}">
      ${escapeHtml(student.displayName)}
    </button>
  `).join("");
  return shell(`
    <section class="platform-panel">
      <p class="platform-context-label">${escapeHtml(classRecord?.displayName ?? "Preview class")}</p>
      <h2>Select your name</h2>
      <p>Choose only your own roster name.</p>
      <div class="platform-roster-grid">${rosterButtons}</div>
      <a class="platform-back-link" href="#${ROUTES.STUDENT_ENTRY}">Use a different class code</a>
    </section>
  `, { title: "Roster Selection", eyebrow: "Step 2 of 3" });
}

function studentIdentifierView(state) {
  const student = getStudentById(state.pendingStudentId);
  const identifier = getDevelopmentIdentifier(state.pendingStudentId);
  const access = `<details><summary>Show this fictional student’s test identifier</summary><p><code>${escapeHtml(identifier)}</code></p></details>`;
  return shell(`
    <div class="platform-form-layout">
      <form class="platform-panel platform-form" data-form="student-identifier" novalidate>
        <p class="platform-context-label">Selected student</p>
        <h2>${escapeHtml(student?.displayName ?? "Student")}</h2>
        <div class="platform-field">
          <label for="private-identifier">Private Identifier</label>
          <input id="private-identifier" name="identifier" type="password" inputmode="numeric" autocomplete="off" maxlength="20" required aria-describedby="identifier-help">
          <small id="identifier-help">Enter the private identifier provided by your teacher.</small>
        </div>
        <p class="platform-error" data-error role="alert" hidden></p>
        <button class="platform-button platform-button-primary" type="submit">Open Student Dashboard</button>
        <a class="platform-back-link" href="#${ROUTES.STUDENT_ROSTER}">Choose a different name</a>
      </form>
      ${fixtureNotice(access)}
    </div>
  `, { title: "Private Identifier", eyebrow: "Step 3 of 3" });
}

function teacherSetupMarkup() {
  const driveSetupState = evidenceDriveSetup.read();
  const driveSetupPrepared = driveSetupState.status === DRIVE_SETUP_STATUS.PREPARED;
  const governanceState = evidenceGovernance.read();
  const governanceSaved = governanceState.status === EVIDENCE_GOVERNANCE_STATUS.DRAFT_SAVED;
  const governanceOptions = (field, placeholder) => `<option value="">${placeholder}</option>${EVIDENCE_GOVERNANCE_OPTIONS[field].map((value) => `<option value="${escapeHtml(value)}"${governanceState[field] === value ? " selected" : ""}>${escapeHtml(value)}</option>`).join("")}`;
  return `
    <section class="platform-command-card platform-evidence-drive-setup" aria-labelledby="evidence-drive-setup-title">
      <p class="platform-command-label">Drive readiness · fictional pilot</p>
      <h3 id="evidence-drive-setup-title">Pilot Drive Connection</h3>
      <p>The fictional Apps Script pilot is connected. This form prepares a future production school connection; it does not authorize a real teacher account.</p>
      <dl class="platform-evidence-drive-destination">
        <div><dt>Pilot folder</dt><dd><a href="${PILOT_DRIVE_DESTINATION.folderUrl}" target="_blank" rel="noopener noreferrer">${escapeHtml(PILOT_DRIVE_DESTINATION.folderName)}</a></dd></div>
        <div><dt>Account</dt><dd>${escapeHtml(PILOT_DRIVE_DESTINATION.accountLabel)}</dd></div>
        <div><dt>Connection</dt><dd>Persistent fictional review validated</dd></div>
      </dl>
      <form data-form="evidence-drive-setup" novalidate>
        <label for="evidence-drive-folder-name">Teacher-owned destination folder name</label>
        <input id="evidence-drive-folder-name" name="folderName" maxlength="80" value="${escapeHtml(driveSetupState.folderName)}" required>
        <label class="platform-evidence-drive-confirmation"><input type="checkbox" name="privacyConfirmed" value="yes"${driveSetupPrepared ? " checked" : ""}> Keep student uploads private to authorized classroom staff; students must never browse other students’ files.</label>
        <button type="submit">Prepare Future School Connection</button>
        <p class="platform-error" data-evidence-drive-error role="alert" hidden></p>
        <p class="platform-evidence-drive-status" data-evidence-drive-status data-state="${driveSetupPrepared ? "prepared" : "not-configured"}" role="status" aria-live="polite">${driveSetupPrepared ? `Future setup prepared for “${escapeHtml(driveSetupState.folderName)}.” Production administrator OAuth is still required.` : "Fictional pilot connected. Production school Google OAuth is not configured."}</p>
      </form>
      <ul class="platform-evidence-drive-gates" aria-label="Requirements before real uploads">
        <li>Teacher-authorized Apps Script pilot endpoint is deployed</li>
        <li>Active upload secret remains outside student-facing source code</li>
        <li>Server-side upload broker so student devices receive no teacher credentials</li>
        <li>Retention, deletion, audit, and recovery rules</li>
      </ul>
    </section>
    <section class="platform-command-card platform-google-connection-preview" aria-labelledby="google-connection-preview-title">
      ${googleConnectionPreviewMarkup()}
    </section>
    <section class="platform-command-card platform-evidence-governance" aria-labelledby="evidence-governance-title">
      <p class="platform-command-label">Evidence governance · policy foundation</p>
      <h3 id="evidence-governance-title">Evidence Governance Draft</h3>
      <p>Document proposed safeguards before any real account connection. This draft does not delete, move, export, or change any Drive file.</p>
      <form data-form="evidence-governance" novalidate>
        <label>Retention rule<select name="retention" required>${governanceOptions("retention", "Choose a retention rule")}</select></label>
        <label>Deletion authority<select name="deletionAuthority" required>${governanceOptions("deletionAuthority", "Choose who may approve deletion")}</select></label>
        <label>Recovery safeguard<select name="recovery" required>${governanceOptions("recovery", "Choose a recovery safeguard")}</select></label>
        <label>Export safeguard<select name="exportRule" required>${governanceOptions("exportRule", "Choose an export safeguard")}</select></label>
        <button type="submit">Save Governance Draft</button>
        <p class="platform-error" data-evidence-governance-error role="alert" hidden></p>
        <p class="platform-evidence-governance-status" data-evidence-governance-status data-state="${governanceSaved ? "saved" : "draft-required"}" role="status" aria-live="polite">${governanceSaved ? "Governance draft saved for this browser session. It is not an enforced policy." : "Draft required. School and legal approval are still required before real evidence use."}</p>
      </form>
    </section>
    <section class="platform-command-card platform-governance-simulation" aria-labelledby="governance-simulation-title">
      ${governanceSimulationMarkup({ policyReady: governanceSaved })}
    </section>`;
}

function classTimerScheduleMarkup(classId = "class-preview-1", { showBackToToday = true } = {}) {
  const schedule = classTimerSchedule.read();
  const rotationWeek = currentRotationWeek(classId);
  const library = messageLibrary.read();
  const timeZones = ["America/New_York", "America/Chicago", "America/Denver", "America/Phoenix", "America/Los_Angeles", "America/Anchorage", "Pacific/Honolulu"];
  const soundOptions = (selected) => TIMER_SOUND_OPTIONS.map((sound) => `<option value="${sound}"${selected === sound ? " selected" : ""}>${sound}</option>`).join("");
  return `<section id="teacher-class-schedule" class="platform-classroom-setup platform-class-timer-schedule platform-manage-step" aria-labelledby="class-timer-schedule-title" data-manage-step="2">
    <div class="platform-manage-step-heading"><span aria-hidden="true">2</span><div><p class="platform-command-label">Set it once</p><h3 id="class-timer-schedule-title">Class Schedule</h3><p>Choose when this class meets. Detailed timer options are available below.</p></div></div>
    <form data-form="class-timer-schedule" novalidate>
      <label class="platform-current-rotation-week"><strong>Current Rotation Week</strong><select name="rotationWeek" data-current-rotation-week>${CAPTAINS_LOG_PRESET_PROMPTS.map((item) => `<option value="${item.week}"${rotationWeek === item.week ? " selected" : ""}>Week ${item.week}</option>`).join("")}</select><small>Captain’s Log and student activities follow this class week automatically.</small></label>
      <label class="platform-evidence-drive-confirmation"><input type="checkbox" name="enabled" value="yes"${schedule.enabled ? " checked" : ""}> Automatically run the timer on scheduled school days.</label>
      <fieldset><legend>Weekdays</legend>${WEEKDAYS.map((day) => `<label><input type="checkbox" name="weekdays" value="${day}"${schedule.weekdays.includes(day) ? " checked" : ""}> ${day}</label>`).join("")}</fieldset>
      <label>Class start time<input type="time" name="startTime" value="${schedule.startTime}" required></label>
      <label>Class duration in minutes<input type="number" name="durationMinutes" min="${MIN_LESSON_MINUTES}" max="${MAX_LESSON_MINUTES}" step="1" value="${schedule.durationMinutes}" required></label>
      <label>Time zone<select name="timeZone">${timeZones.map((zone) => `<option value="${zone}"${schedule.timeZone === zone ? " selected" : ""}>${zone.replaceAll("_", " ")}</option>`).join("")}</select></label>
      <details class="platform-optional-class-tools platform-schedule-options">
        <summary><span>Optional Timer &amp; Message Settings</span><small>Pomodoro stages, sounds, and scheduled messages</small></summary>
        <div>
      <div class="platform-pomodoro-choice">
        <label class="platform-evidence-drive-confirmation"><input type="checkbox" name="pomodoroEnabled" value="yes"${schedule.pomodoroEnabled ? " checked" : ""}> <strong>Use a color-coded Pomodoro class timer</strong></label>
        <p>Break the class into four visible stages: <strong>Blue</strong> for the opening, <strong>green</strong> for work time, <strong>gold</strong> for the warning, and <strong>red</strong> for wrap-up. The colors and stage names appear on the Teacher Command Center, floating timer, and Classroom Display.</p>
      </div>
      <fieldset class="platform-class-timer-phases"><legend>Pomodoro stages and start times</legend>
        ${schedule.phases.map((phase, index) => `<div data-phase-color="${phase.color}"><span>${phase.color === "purple" ? "blue" : phase.color === "yellow" ? "gold" : phase.color}</span><label>Phase name<input name="phaseName" maxlength="40" value="${escapeHtml(phase.name)}" required></label><label>Starts at minute<input type="number" name="phaseStart" data-phase-start="${phase.key}" min="0" max="${Math.max(0, schedule.durationMinutes - 1)}" step="1" value="${phase.startMinute}"${index === 0 ? " readonly" : ""} required></label></div>`).join("")}
      </fieldset>
      <button class="platform-button platform-button-secondary" type="button" data-action="timer-recommend-phases">Use Recommended Phase Times</button>
      <fieldset class="platform-timer-sound-settings"><legend>Timer sounds</legend>
        <div><label>When yellow begins<select name="yellowSound">${soundOptions(schedule.yellowSound)}</select><input type="file" name="yellowSoundFile" accept="audio/*" aria-label="Upload a custom yellow phase sound"><small>${schedule.yellowCustomAudio ? "Custom sound saved in this browser." : "Optional custom audio, 750 KB maximum."}</small></label><button type="button" data-action="timer-test-sound" data-sound-field="yellowSound">Test</button></div>
        <div><label>When red begins<select name="redSound">${soundOptions(schedule.redSound)}</select><input type="file" name="redSoundFile" accept="audio/*" aria-label="Upload a custom red phase sound"><small>${schedule.redCustomAudio ? "Custom sound saved in this browser." : "Optional custom audio, 750 KB maximum."}</small></label><button type="button" data-action="timer-test-sound" data-sound-field="redSound">Test</button></div>
        <div><label>When the timer ends<select name="endSound">${soundOptions(schedule.endSound)}</select><input type="file" name="endSoundFile" accept="audio/*" aria-label="Upload a custom timer completion sound"><small>${schedule.endCustomAudio ? "Custom sound saved in this browser." : "Optional custom audio, 750 KB maximum."}</small></label><button type="button" data-action="timer-test-sound" data-sound-field="endSound">Test</button></div>
      </fieldset>
      <fieldset id="teacher-shared-message-library" class="platform-message-schedule"><legend>Shared Message Library</legend>
        <p>Create reusable messages, then choose which message starts with this class timer on each weekday.</p>
        <section class="platform-class-message-creator" aria-labelledby="class-message-creator-title">
          <h4 id="class-message-creator-title">Create and Save a Message</h4>
          <p>Messages saved here also appear in the Today-page Saved Message Library.</p>
          <label>Message title<input type="text" maxlength="60" data-class-message-title placeholder="Example: Monday warm-up"></label>
          <label>Message text<textarea maxlength="240" data-class-message-text placeholder="Type the message students should see."></textarea></label>
          <div class="platform-class-message-formatting">
            <label>Text color<select data-class-message-color>${TEACHER_MEMO_COLORS.map((value) => `<option value="${value}">${value.replaceAll("-", " ")}</option>`).join("")}</select></label>
            <label>Text size<select data-class-message-size>${TEACHER_MEMO_SIZES.map((value) => `<option value="${value}"${value === "extra-large" ? " selected" : ""}>${value.replaceAll("-", " ")}</option>`).join("")}</select></label>
            <label>Text style<select data-class-message-style>${TEACHER_MEMO_STYLES.map((value) => `<option value="${value}"${value === "bold" ? " selected" : ""}>${value.replaceAll("-", " + ")}</option>`).join("")}</select></label>
          </div>
          <button type="button" data-action="save-class-message">Save Message to Shared Library</button>
          <p data-class-message-status role="status" aria-live="polite">${library.messages.length} shared message${library.messages.length === 1 ? "" : "s"} available.</p>
        </section>
        <details class="platform-class-message-library"><summary>View Shared Message Library (${library.messages.length})</summary><div>${library.messages.length ? library.messages.map((message) => `<article><span><strong>${escapeHtml(message.title)}</strong><small>${escapeHtml(message.text)}</small></span><button type="button" data-action="delete-saved-message" data-message-id="${message.id}">Delete</button></article>`).join("") : `<p>No saved messages yet. Create one above or on the Today page.</p>`}</div></details>
        ${WEEKDAYS.map((day) => `<label>${day}<select data-message-assignment="${day}"><option value="">No automatic message</option>${library.messages.map((message) => `<option value="${message.id}"${library.assignments[`${classId}|${day}`] === message.id ? " selected" : ""}>${escapeHtml(message.title)}</option>`).join("")}</select></label>`).join("")}
        <button type="button" data-action="save-message-assignments" data-class-id="${escapeHtml(classId)}">Save Message Schedule</button>
      </fieldset>
        </div>
      </details>
      <button type="submit">Save Class Schedule</button>
      ${showBackToToday ? `<a class="platform-button platform-button-secondary platform-back-to-today" href="#${ROUTES.TEACHER_DASHBOARD}">← Back to Today</a>` : ""}
      <p class="platform-error" data-class-timer-schedule-error role="alert" hidden></p>
      <p class="platform-evidence-drive-status" data-class-timer-schedule-status role="status" aria-live="polite">${schedule.enabled ? `Scheduled for ${schedule.weekdays.join(", ")} at ${schedule.startTime} for ${schedule.durationMinutes} minutes.` : "Automatic timer is off. Manual timer controls remain available."}</p>
    </form>
  </section>`;
}

function saveQuickClassTimerSchedule(form) {
  if (!form) return { ok: false };
  const data = new FormData(form);
  const existing = classTimerSchedule.read();
  const phaseNames = data.getAll("phaseName");
  const phaseStarts = data.getAll("phaseStart");
  const result = classTimerSchedule.save({
    ...existing,
    enabled: data.get("enabled") === "yes",
    weekdays: data.getAll("weekdays"),
    startTime: String(data.get("startTime") ?? existing.startTime),
    durationMinutes: Number(data.get("durationMinutes")),
    timeZone: String(data.get("timeZone") ?? existing.timeZone),
    yellowSound: String(data.get("yellowSound") ?? existing.yellowSound),
    redSound: String(data.get("redSound") ?? existing.redSound),
    endSound: String(data.get("endSound") ?? existing.endSound),
    pomodoroEnabled: data.get("pomodoroEnabled") === "yes",
    phases: existing.phases.map((phase, index) => ({ ...phase, name: String(phaseNames[index] ?? phase.name), startMinute: Number(phaseStarts[index] ?? phase.startMinute) })),
  });
  const status = form.querySelector("[data-class-timer-schedule-status]");
  const error = form.querySelector("[data-class-timer-schedule-error]");
  if (result.ok) {
    preserveCurrentClassSetup(currentTeacherClass(session.read().teacherId)?.id);
    if (status) status.textContent = `${result.schedule.pomodoroEnabled ? "Pomodoro timer" : "Standard timer"} saved automatically at ${result.schedule.durationMinutes} minutes.`;
    if (error) { error.textContent = ""; error.hidden = true; }
  } else if (error) {
    error.textContent = result.reason === "invalid-phases" ? "Choose increasing Pomodoro phase times that occur before the class ends." : "Finish this schedule setting to save it.";
    error.hidden = false;
  }
  return result;
}

function applyScheduledClassTimer(classId = "class-preview-1") {
  const occurrence = classTimerSchedule.activeOccurrence();
  if (!occurrence.active || classTimerSchedule.wasApplied(occurrence.occurrence)) return occurrence;
  const current = lessonTimer.read();
  if (current.status === LESSON_TIMER_STATES.RUNNING || current.status === LESSON_TIMER_STATES.PAUSED) {
    classTimerSchedule.markApplied(occurrence.occurrence);
    return { ...occurrence, active: false, reason: "manual-timer-active" };
  }
  const result = lessonTimer.startScheduled(occurrence.durationMinutes, occurrence.remainingSeconds);
  if (result.ok) {
    const assigned = messageLibrary.assigned(classId, occurrence.weekday);
    if (assigned) teacherMemo.save(assigned.text, assigned);
    const board = scheduledWhiteboardFor(classId, occurrence);
    if (board?.displayImage || board?.image) {
      const memo = teacherMemo.read();
      teacherMemo.save(memo.text || board.title, { ...memo, image: board.displayImage || board.image });
    }
    classTimerSchedule.markApplied(occurrence.occurrence);
  }
  return occurrence;
}

function currentScheduledLessonTimerState() {
  const schedule = classTimerSchedule.readEffective();
  let state = lessonTimer.read();
  if (state.status === LESSON_TIMER_STATES.READY && state.durationSeconds !== schedule.durationMinutes * 60) {
    lessonTimer.setDuration(schedule.durationMinutes);
    state = lessonTimer.read();
  }
  return state;
}

function timerRingStyle(scheduleState) {
  if (!scheduleState?.active || !scheduleState.phase) return "--timer-elapsed:0%;--timer-main-start:20%;--timer-warning-start:70%;--timer-red-start:80%;";
  return `--timer-elapsed:${scheduleState.elapsedPercent}%;--timer-main-start:${scheduleState.mainStartPercent}%;--timer-warning-start:${scheduleState.warningStartPercent}%;--timer-red-start:${scheduleState.redStartPercent}%;`;
}

function presentationTimerViewMode() {
  if (classTimerSchedule.readEffective().pomodoroEnabled) return "pomodoro";
  const today = new Date().toISOString().slice(0, 10);
  try {
    const stored = JSON.parse(window.localStorage.getItem(PRESENTATION_TIMER_VIEW_KEY) ?? "null");
    if (stored?.date === today && ["regular", "pomodoro"].includes(stored.mode)) return stored.mode;
  } catch {
    // Fall back to the saved class setting when temporary display preferences are unavailable.
  }
  return classTimerSchedule.readEffective().pomodoroEnabled ? "pomodoro" : "regular";
}

function setPresentationTimerViewMode(mode) {
  if (!["regular", "pomodoro"].includes(mode)) return;
  if (classTimerSchedule.readEffective().pomodoroEnabled && mode !== "pomodoro") return;
  try {
    window.localStorage.setItem(PRESENTATION_TIMER_VIEW_KEY, JSON.stringify({ date: new Date().toISOString().slice(0, 10), mode }));
  } catch {
    // The view still changes for this render even when browser storage is unavailable.
  }
  syncLessonTimerPresentation();
}

function presentationTimerVisualState(timerState) {
  if (presentationTimerViewMode() === "regular") return { active: false, phase: null, fiveMinuteWarning: false, elapsedPercent: 0, mainStartPercent: 20, warningStartPercent: 70, redStartPercent: 80 };
  const schedule = { ...classTimerSchedule.readEffective(), pomodoroEnabled: true };
  const phaseState = evaluateTimerPhases(schedule, Math.max(0, timerState.durationSeconds - timerState.remainingSeconds));
  return { ...phaseState, active: true, manual: true };
}

function syncPresentationTimerViewControls(documentRef = document) {
  const mode = presentationTimerViewMode();
  const visual = presentationTimerVisualState(lessonTimer.read());
  documentRef.querySelectorAll("[data-timer-view-mode]").forEach((button) => {
    const selected = button.dataset.timerViewMode === mode;
    button.setAttribute("aria-pressed", String(selected));
  });
  documentRef.querySelectorAll('[data-smartboard-tool="timer"]').forEach((tool) => {
    tool.dataset.timerView = mode;
    tool.style.setProperty("--timer-elapsed", `${visual.elapsedPercent ?? 0}%`);
    tool.style.setProperty("--timer-main-start", `${visual.mainStartPercent ?? 20}%`);
    tool.style.setProperty("--timer-warning-start", `${visual.warningStartPercent ?? 70}%`);
    tool.style.setProperty("--timer-red-start", `${visual.redStartPercent ?? 80}%`);
  });
  documentRef.querySelectorAll("[data-timer-view-status]").forEach((status) => {
    status.textContent = mode === "pomodoro" ? "Showing today’s Pomodoro wheel." : "Showing today’s solid-color timer.";
  });
}

function currentTimerVisualState(timerState, scheduledState = classTimerSchedule.activeOccurrence()) {
  if (scheduledState.active) return scheduledState;
  if (timerState.status !== LESSON_TIMER_STATES.RUNNING && timerState.status !== LESSON_TIMER_STATES.PAUSED) return scheduledState;
  const phaseState = evaluateTimerPhases(classTimerSchedule.readEffective(), timerState.durationSeconds - timerState.remainingSeconds);
  return phaseState.phase ? { ...phaseState, active: true, manual: true } : scheduledState;
}

function smartboardToolSwitcherMarkup() {
  return "";
}

function currentActivitySideTimer() {
  if (activitySideTimer.status === "running") {
    activitySideTimer.remainingSeconds = Math.max(0, Math.ceil((activitySideTimer.endsAt - Date.now()) / 1000));
    if (activitySideTimer.remainingSeconds === 0) activitySideTimer.status = "complete";
  }
  return activitySideTimer;
}

function syncActivitySideTimerPresentation() {
  const timer = currentActivitySideTimer();
  for (const documentRef of [document, classroomPresentationWindow?.document].filter(Boolean)) {
    documentRef.querySelectorAll("[data-activity-side-timer-output]").forEach((output) => { output.textContent = formatLessonTime(timer.remainingSeconds); });
    documentRef.querySelectorAll("[data-activity-side-timer-status]").forEach((status) => { status.textContent = timer.status === "complete" ? "Time is up" : timer.status === "running" ? "Activity timer running" : timer.status === "paused" ? "Activity timer paused" : "Ready for a class activity"; });
    documentRef.querySelectorAll('[data-action="activity-side-timer-start"]').forEach((button) => { button.disabled = timer.status === "running"; });
    documentRef.querySelectorAll('[data-action="activity-side-timer-pause"]').forEach((button) => { button.disabled = timer.status !== "running"; });
  }
}

function handleActivitySideTimerAction(action) {
  const name = action.dataset.action;
  if (!name?.startsWith("activity-side-timer-")) return false;
  const timer = currentActivitySideTimer();
  if (name === "activity-side-timer-set") {
    const minutes = Math.max(1, Math.min(60, Number(action.dataset.activityMinutes || action.closest("[data-smartboard-tool]")?.querySelector("[data-activity-side-timer-minutes]")?.value || 5)));
    activitySideTimer = { durationSeconds: minutes * 60, remainingSeconds: minutes * 60, status: "ready", endsAt: 0 };
  }
  if (name === "activity-side-timer-start") { activitySideTimer.status = "running"; activitySideTimer.endsAt = Date.now() + Math.max(1, timer.remainingSeconds) * 1000; }
  if (name === "activity-side-timer-pause" && timer.status === "running") { currentActivitySideTimer(); activitySideTimer.status = "paused"; activitySideTimer.endsAt = 0; }
  if (name === "activity-side-timer-reset") activitySideTimer = { ...activitySideTimer, remainingSeconds: activitySideTimer.durationSeconds, status: "ready", endsAt: 0 };
  syncActivitySideTimerPresentation();
  return true;
}

function namePickerMarkup(roster) {
  const students = roster.map((student) => `<li data-name-picker-student="${escapeHtml(student.id)}"><span>${escapeHtml(student.displayName)}</span><button type="button" data-action="name-picker-toggle-student" data-student-id="${escapeHtml(student.id)}">Remove</button></li>`).join("");
  return `<aside class="platform-smartboard-tool platform-name-picker-tool" data-smartboard-tool="names" hidden style="left: 24%; top: 8%; width: min(28rem, 82vw);"><header data-smartboard-drag-handle><strong>Name Picker</strong><button type="button" data-action="close-smartboard-tool" aria-label="Close Name Picker">×</button></header><div class="platform-name-picker-wheel-wrap"><div class="platform-name-picker-pointer" aria-hidden="true"></div><div class="platform-name-picker-wheel" data-name-picker-wheel style="--name-picker-rotation: 0deg"><output data-name-picker-result>Ready</output></div></div><p data-name-picker-count>${roster.length} students on the wheel</p><div class="platform-name-picker-actions"><button type="button" data-action="name-picker-spin">Spin the Wheel</button><button type="button" data-action="name-picker-readd-all">Re-add Everyone</button></div><label class="platform-name-picker-auto-remove"><input type="checkbox" data-name-picker-auto-remove> Remove the selected student after each spin</label><details><summary>Remove or re-add students</summary><ul class="platform-name-picker-roster">${students}</ul></details><p data-name-picker-status role="status">All students are available.</p>${smartboardToolSwitcherMarkup()}<span class="platform-smartboard-resize-handle" data-smartboard-resize-handle aria-label="Resize Name Picker"></span></aside>`;
}

function updateNamePickerView(documentRef = document) {
  documentRef.querySelectorAll('[data-smartboard-tool="names"]').forEach((tool) => {
    const rows = [...tool.querySelectorAll("[data-name-picker-student]")];
    const available = rows.filter((row) => !namePickerRemovedStudentIds.has(row.dataset.namePickerStudent));
    rows.forEach((row) => {
      const removed = namePickerRemovedStudentIds.has(row.dataset.namePickerStudent);
      row.dataset.removed = String(removed);
      const button = row.querySelector('[data-action="name-picker-toggle-student"]');
      if (button) button.textContent = removed ? "Re-add" : "Remove";
    });
    const count = tool.querySelector("[data-name-picker-count]");
    if (count) count.textContent = `${available.length} ${available.length === 1 ? "student" : "students"} on the wheel`;
    const spin = tool.querySelector('[data-action="name-picker-spin"]');
    if (spin) spin.disabled = available.length === 0;
    const wheel = tool.querySelector("[data-name-picker-wheel]");
    if (wheel) wheel.dataset.availableCount = String(available.length);
  });
}

function syncNamePickerViews() {
  updateNamePickerView(document);
  if (classroomPresentationWindow && !classroomPresentationWindow.closed) updateNamePickerView(classroomPresentationWindow.document);
}

function handleNamePickerAction(action, documentRef = document) {
  if (!action?.dataset.action?.startsWith("name-picker-")) return false;
  const tool = action.closest('[data-smartboard-tool="names"]');
  if (!tool) return true;
  if (action.dataset.action === "name-picker-toggle-student") {
    const id = action.dataset.studentId;
    if (namePickerRemovedStudentIds.has(id)) namePickerRemovedStudentIds.delete(id);
    else namePickerRemovedStudentIds.add(id);
    tool.querySelector("[data-name-picker-status]").textContent = namePickerRemovedStudentIds.has(id) ? "Student removed from the wheel." : "Student re-added to the wheel.";
    syncNamePickerViews();
  }
  if (action.dataset.action === "name-picker-readd-all") {
    namePickerRemovedStudentIds.clear();
    tool.querySelector("[data-name-picker-status]").textContent = "Everyone has been re-added.";
    syncNamePickerViews();
  }
  if (action.dataset.action === "name-picker-spin") {
    const available = [...tool.querySelectorAll("[data-name-picker-student]")].filter((row) => !namePickerRemovedStudentIds.has(row.dataset.namePickerStudent));
    if (!available.length) return true;
    const selected = available[Math.floor(Math.random() * available.length)];
    const name = selected.querySelector("span")?.textContent || "Selected student";
    const wheel = tool.querySelector("[data-name-picker-wheel]");
    namePickerRotation += 1440 + Math.floor(Math.random() * 360);
    if (wheel) { wheel.style.setProperty("--name-picker-rotation", `${namePickerRotation}deg`); wheel.dataset.spinning = "true"; }
    action.disabled = true;
    tool.querySelector("[data-name-picker-status]").textContent = "The wheel is spinning…";
    documentRef.defaultView?.setTimeout(() => {
      if (wheel) wheel.dataset.spinning = "false";
      const output = tool.querySelector("[data-name-picker-result]");
      if (output) output.textContent = name;
      tool.querySelector("[data-name-picker-status]").textContent = `${name} was selected.`;
      if (tool.querySelector("[data-name-picker-auto-remove]")?.checked) namePickerRemovedStudentIds.add(selected.dataset.namePickerStudent);
      syncNamePickerViews();
    }, 1050);
  }
  return true;
}

function missionGoalsMarkup(goals) {
  return goals.length ? `<ul>${goals.map((goal) => `<li>${escapeHtml(goal)}</li>`).join("")}</ul>` : "<p>No goals set for this class.</p>";
}

const MISSION_STEPS = [
  { id: "teacher-mission-briefing", icon: "mission-briefing", title: "Mission Briefing" },
  { id: "teacher-mission-workshop", icon: "inventors-workshop", title: "Inventor’s Workshop" },
  { id: "teacher-mission-evidence", icon: "evidence-vault", title: "Evidence Vault" },
  { id: "teacher-mission-captains-log", icon: "captains-log", title: "Captain’s Log" },
];

let selectedTeacherMissionStep = MISSION_STEPS[0].id;

function teacherMissionStepHeading(index) {
  const { id, icon, title } = MISSION_STEPS[index];
  return `<div class="platform-student-step-heading platform-teacher-step-heading">
    <img src="./assets/images/student-path/${icon}-brass-badge.png" alt="">
    <div><p class="platform-student-section-label">Step ${index + 1}</p><h2 id="${id}-title">${title}</h2></div>
  </div>`;
}

function teacherMissionRouteMarkup(classId) {
  const settings = missionSettings(classId);
  const selected = settings.tools ?? STUDENT_WORKSHOP_TOOLS.map(({ theme }) => theme);
  const steps = activityDirections.releasedForStudents(classId);
  const required = weeklyReflections.requirement(classId);
  const progress = missionWorkspaceByClass.get(classId)?.progress;
  const activity = currentEvidenceActivity();
  const pathCount = settings.sidePaths?.length ?? 0;
  const summaries = [
    settings.goals?.[0] || "No goal set",
    `${selected.length} machines open · ${pathCount} Side Path activities · ${steps.length} lesson steps released`,
    activity || "No activity set",
    progress ? `${progress.filter((student) => student.completed < required).length} students still due · ${required} per student` : `${required} per student this week`,
  ];
  return `<section class="platform-teacher-mission-route" aria-labelledby="teacher-mission-route-title">
    <div class="platform-student-quest-map-heading"><h2 id="teacher-mission-route-title">Mission Route</h2></div>
    <nav class="platform-student-quest-path" aria-label="Mission steps in order">
      ${MISSION_STEPS.map(({ id, icon, title }, index) => {
        const current = id === selectedTeacherMissionStep;
        return `<button type="button" class="platform-student-quest-stop${current ? " is-current" : ""}" data-mission-stop="${icon}" data-action="jump-to-teacher-mission-step" data-step-id="${id}"${current ? ' aria-current="step"' : ""}>
          <span class="platform-student-quest-number">${index + 1}</span>
          <img class="platform-student-quest-icon" src="./assets/images/student-path/${icon}-brass-badge.png" alt="">
          <strong>${title}</strong><small>${escapeHtml(summaries[index])}</small>
        </button>`;
      }).join("")}
    </nav>
  </section>`;
}

function teacherAuxiliaryMachinesMarkup(classId) {
  const selected = missionSettings(classId).tools ?? STUDENT_WORKSHOP_TOOLS.map(({ theme }) => theme);
  return `<section aria-labelledby="teacher-auxiliary-machines-title">
    <h3 id="teacher-auxiliary-machines-title">Auxiliary Machines</h3>
    <p>Check which machines students can open from Inventor’s Workshop.</p>
    <form data-form="teacher-mission-tools">
      ${workshopStartSelect(classId, "machinesStart")}
      <div class="platform-teacher-machine-grid">${STUDENT_WORKSHOP_TOOLS.map(({ name, theme }) =>
        `<label><input type="checkbox" name="tool" value="${theme}"${selected.includes(theme) ? " checked" : ""}>
          <img src="./assets/images/workshop-launcher/${theme}-title.webp" alt="${escapeHtml(name)}"></label>`).join("")}</div>
      <button type="submit">Save Auxiliary Machines</button>
      <p data-mission-settings-status role="status"></p>
    </form>
  </section>`;
}

const googleAssignmentImports = new WeakMap();

function teacherGoogleAssignmentsMarkup(classId, className) {
  return `<details class="platform-teacher-google-assignments" id="teacher-google-assignments" data-teacher-google-assignments data-class-id="${escapeHtml(classId)}">
    <summary class="platform-panel-summary"><strong>Google Assignments</strong> <span class="platform-panel-summary-context">· ${escapeHtml(className)}</span></summary>
    <details class="platform-drive-copy-guide" open>
      <summary class="platform-panel-summary-subtitle">How to copy student file links</summary>
      <ol>
        <li><strong>Find the assignment folder.</strong>
          <div class="platform-drive-copy-example" aria-hidden="true">Google Classroom → Your class → Classwork → Assignment → View assignment</div>
          <p>In Google Classroom, open your class and click <strong>Classwork</strong>. Click the assignment title, then <strong>View assignment</strong>. If you see a <strong>Drive folder</strong> link on the student work page, open it.</p>
          <p>If you don’t see that link, open <strong>Google Drive → My Drive → Classroom</strong>. Open the folder named for your class, then the folder named for the assignment.</p></li>
        <li><strong>Open the assignment and copy the student links.</strong>
          <div class="platform-drive-copy-example">Example assignment link<br><u>Bridge Design</u> → View assignment → 📁 Drive folder
            <div class="platform-drive-file-example"><span class="platform-drive-document-icon" aria-hidden="true"></span><span><strong>28Avery Rivera</strong> - Bridge Design</span></div>
          </div>
          <p>In the assignment folder, click a student file in Chrome, then press <kbd>Ctrl+A</kbd> to select all files and <kbd>Ctrl+C</kbd> to copy their names and links. On a Mac, use <kbd>⌘A</kbd> and <kbd>⌘C</kbd>.</p></li>
        <li><strong>Paste the links and review matches.</strong>
          <div class="platform-drive-copy-example" aria-hidden="true">Paste from Drive → Review Matches</div>
          <p>Return here and click <strong>Paste from Drive</strong>. Press <kbd>Ctrl+V</kbd> or <kbd>⌘V</kbd>. Choose Google Docs or Google Slides, then click <strong>Review Matches</strong>.</p></li>
      </ol>
    </details>
    <details><summary class="platform-panel-summary-subtitle">Google Drive connection for previews</summary>
    <form method="post" action="/api/evidence/google/v1/connect/start">
      <p>Connect your school Google account to preview teacher-owned Docs and Slides.</p>
      <button type="submit">Connect Teacher Google Drive</button>
    </form>
    </details>
    <button type="button" data-action="load-google-assignments">Load Class Roster</button>
    <form data-form="import-google-assignments" hidden>
      <label class="platform-drive-paste-field">Paste from Drive
        <textarea name="assignmentExport" rows="4" required placeholder="Paste student file links here."></textarea>
      </label>
      <label>File type in Drive (for links copied from Drive)<select name="driveType"><option value="">Choose a file type</option><option value="document">Google Docs</option><option value="presentation">Google Slides</option></select></label>
      <button type="submit">Review Matches</button>
      <div data-google-assignment-matches></div>
      <button type="button" data-action="send-google-assignment-batch" hidden>Send Class Links</button>
    </form>
    <details><summary class="platform-panel-summary-subtitle">Assign one file or fix an unmatched student</summary>
    <form data-form="assign-google-file" hidden>
      <label>Student<select name="studentId" required></select></label>
      <label>Assignment title<input name="title" maxlength="100" required></label>
      <label>Student’s Google file link<input name="url" type="url" maxlength="2000" required></label>
      <button type="submit">Send to Student Dashboard</button>
    </form>
    </details>
    <p data-google-assignment-status role="status"></p>
    <button type="button" data-action="refresh-google-assignment-activity" hidden>Refresh Assignment Activity</button>
    <div data-teacher-google-assignment-list></div>
  </details>`;
}

function syncDriveAssignmentReview(form, parsed) {
  const matches = [];
  for (const select of form.querySelectorAll("[data-drive-match]")) {
    const file = select.value === "" ? null : parsed.files[Number(select.value)];
    const link = select.closest("li").querySelector("[data-drive-match-link]");
    link.hidden = !file;
    if (!file) continue;
    link.href = file.url;
    matches.push({ studentId: parsed.rows[Number(select.dataset.driveMatch)].id, url: file.url });
  }
  const repeated = new Set(matches.map(({ url }) => url)).size !== matches.length;
  const count = form.querySelector("[data-drive-match-count]");
  count.textContent = repeated ? "Choose a different file for each student." : matches.length > 40
    ? "Send up to 40 students at a time." : `${matches.length} ready to send · ${parsed.rows.length - matches.length} without a file`;
  const send = form.querySelector('[data-action="send-google-assignment-batch"]');
  send.hidden = false;
  send.disabled = repeated || !matches.length || matches.length > 40;
  return matches;
}

async function loadTeacherGoogleAssignments(panel) {
  const result = await classroomLesson.workspace({ classId: panel.dataset.classId, kind: "google-assignments" });
  if (!panel.isConnected || !result.ok) return false;
  const classId = panel.dataset.classId;
  const snapshot = classroomPlanAssignments.get(classId);
  if (snapshot) snapshot.google = result.assignments;
  else classroomPlanAssignments.set(classId, { google: result.assignments });
  updateCurrentClassPlanSummary(classId);
  const list = panel.querySelector("[data-teacher-google-assignment-list]");
  list.innerHTML = result.assignments.length ? `<ul>${result.assignments.map(({ title, url, student, lastOpenedAt }) => {
    const file = googleAssignmentUrl(url);
    if (!file) return "";
    const fileId = new URL(file).pathname.split("/")[3];
    const canPreviewPages = /^https:\/\/docs\.google\.com\/(document|presentation)\//.test(file);
    const opened = new Date(lastOpenedAt);
    const hasRecordedOpen = Number.isFinite(lastOpenedAt) && Number.isFinite(opened.getTime());
    const activity = hasRecordedOpen
      ? `Last opened from THINKamigBOB <time datetime="${opened.toISOString()}">${escapeHtml(opened.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }))}</time>`
      : lastOpenedAt === null ? "No opens from THINKamigBOB recorded" : "Open activity unavailable";
    return `<li><strong>${escapeHtml(student)}</strong> · ${escapeHtml(title)}
      <div${hasRecordedOpen ? ' class="platform-google-assignment-opened"' : ""}>${activity}</div>
      <a href="${escapeHtml(file)}" target="_blank" rel="noopener noreferrer">Open in Google</a>
      ${canPreviewPages ? `<button type="button" data-action="preview-google-assignment" data-file-id="${escapeHtml(fileId)}">Load or Refresh Pages</button>` : ""}
      <div data-google-assignment-preview></div></li>`;
  }).join("")}</ul>` : "<p>No Google files assigned yet.</p>";
  return true;
}

function missionWorkReviewMarkup(classId) {
  const state = missionWorkspaceByClass.get(classId);
  const progress = state?.progress;
  const required = weeklyReflections.requirement(classId);
  const remaining = progress?.filter((student) => student.completed < required) ?? [];
  const kind = state?.filter === "captains-log" ? "captains-log" : "evidence";
  return `<section data-mission-work-review data-class-id="${escapeHtml(classId)}" aria-labelledby="teacher-mission-data-title">
    <h3 id="teacher-mission-data-title" tabindex="-1">Student Evidence &amp; Captain’s Log Data</h3>
    <div class="platform-actions">
      <button type="button" data-action="load-mission-data" data-kind="evidence" aria-pressed="${kind === "evidence"}">Evidence</button>
      <button type="button" data-action="load-mission-data" data-kind="captains-log" aria-pressed="${kind === "captains-log"}">Captain’s Log Data</button>
      <button type="button" data-action="load-mission-data" data-kind="${kind}" data-offset="${state?.offset ?? 0}">Refresh</button>
    </div>
    ${kind === "captains-log" && progress ? `<p><strong>${remaining.length} of ${progress.length} students still need to finish this week.</strong></p>
      ${remaining.length ? `<ul>${remaining.map((student) => `<li>${escapeHtml(student.student)} · ${student.completed} of ${required} complete</li>`).join("")}</ul>` : ""}` : ""}
    <p data-mission-work-status role="status">${state?.unavailable ? "The classroom service could not be reached." : !state?.work ? "Choose a view to load class data." : state.work.length ? "" : "No student entries in this view yet."}</p>
    ${kind === "evidence" && state?.work?.length ? "<p>Use ↑ and ↓ to review entries, or Tab to move through the list and its links.</p>" : ""}
    ${state?.work?.length ? `<ul class="platform-mission-work-list" aria-label="${kind === "evidence" ? "Student evidence entries" : "Captain’s Log entries"}">${state.work.map((row) =>
      `<li><button type="button" data-action="open-mission-work"${kind === "evidence" ? ' data-mission-evidence-row aria-expanded="false"' : ""} data-entry-id="${escapeHtml(row.id)}" data-student-id="${escapeHtml(row.studentId)}">
        ${kind === "evidence" ? '<span class="platform-mission-work-thumbnail" data-mission-inline-preview></span>' : ""}
        <span><strong>${escapeHtml(row.student)}</strong> · ${escapeHtml(row.title || row.activity || "Captain’s Log")}
        <small>${escapeHtml(new Date(row.savedAt).toLocaleString())}</small></span>
      </button>${kind === "evidence" ? '<div data-mission-inline-link></div><div data-mission-video hidden></div><div class="platform-mission-inline-detail" data-mission-inline-detail tabindex="-1" hidden></div>' : ""}</li>`).join("")}</ul>` : ""}
    <div class="platform-actions">
      ${state?.offset ? `<button type="button" data-action="load-mission-data" data-kind="${kind}" data-offset="${state.offset - 40}">Previous entries</button>` : ""}
      ${state?.work?.length === 40 ? `<button type="button" data-action="load-mission-data" data-kind="${kind}" data-offset="${(state.offset ?? 0) + 40}">More entries</button>` : ""}
    </div>
    <div data-mission-work-detail tabindex="-1"></div>
  </section>`;
}

function pauseOtherMissionVideos(item) {
  document.querySelectorAll("[data-mission-video] video").forEach((video) => {
    if (!item.contains(video)) video.pause();
  });
}

let missionPreviewObserver;

function loadVisibleMissionPreviews() {
  missionPreviewObserver?.disconnect();
  const review = document.querySelector("[data-mission-work-review]");
  if (!review || !productionIdentityConfig.enabled || session.read().teacherId === "teacher-preview-1") return;

  async function load(preview) {
    const button = preview.closest("button");
    const response = await classroomLesson.workspace({
      classId: review.dataset.classId, entryId: button.dataset.entryId, studentId: button.dataset.studentId,
    });
    if (!preview.isConnected || !response.ok || !response.entry) return;
    const thumbnail = missionWorkThumbnailMarkup(response.entry);
    if (thumbnail) preview.innerHTML = thumbnail;
    const link = evidenceProjectLinkMarkup(response.entry);
    const play = response.entry.type === EVIDENCE_TYPES.VIDEO && response.entry.mediaSaved
      ? '<button type="button" data-action="play-mission-video">▶ Play Video</button>' : "";
    const file = response.entry.type === EVIDENCE_TYPES.MORE && response.entry.mediaSaved
      ? `<a href="${escapeHtml(classroomLesson.evidenceMediaUrl(button.dataset.entryId, {
          classId: review.dataset.classId, studentId: button.dataset.studentId,
        }))}" target="_blank" rel="noopener noreferrer">Open File</a>` : "";
    if (link || play || file) button.closest("li").querySelector("[data-mission-inline-link]").innerHTML = link || play || file;
  }

  const previews = review.querySelectorAll("[data-mission-inline-preview]");
  if (typeof IntersectionObserver !== "function") {
    previews.forEach((preview) => void load(preview));
    return;
  }
  missionPreviewObserver = new IntersectionObserver((entries, observer) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (target.isConnected) void load(target.querySelector("[data-mission-inline-preview]"));
    }
  }, { rootMargin: "150px" });
  previews.forEach((preview) => missionPreviewObserver.observe(preview.closest("button")));
}

function missionWorkThumbnailMarkup(entry) {
  return /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(entry.thumbnail || "")
    ? `<img src="${entry.thumbnail}" alt="Student evidence preview">` : "";
}

function missionWorkDetailMarkup(entry) {
  const preview = missionWorkThumbnailMarkup(entry);
  const projectLink = evidenceProjectLinkMarkup(entry);
  return `<h4>${escapeHtml(entry.title || entry.prompt || "Captain’s Log")}</h4>
    <p>${escapeHtml(entry.activity || "No activity set")} · ${escapeHtml(new Date(entry.savedAt).toLocaleString())}</p>
    ${preview}${projectLink}
    ${entry.type && !preview && !projectLink && !entry.detail ? `<p>${escapeHtml(entry.type)} · no preview available</p>` : ""}
    ${entry.detail || entry.explanation ? `<p>${escapeHtml(entry.detail || entry.explanation)}</p>` : ""}
    ${entry.followUps?.length ? `<dl>${entry.followUps.map(({ question, answer }) => `<dt>${escapeHtml(question)}</dt><dd>${escapeHtml(answer)}</dd>`).join("")}</dl>` : ""}`;
}

function classroomToolsDate() {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

function activeClassroomTools(classId) {
  const settings = missionSettings(classId);
  const backup = backupAssignments.get(classId);
  return resolveClassroomTools(settings.classroomTools, classroomToolsDate(), {
    directions: Boolean(settings.goals?.length || activityDirections.releasedForStudents(classId).length),
    message: Boolean(teacherMemo.read().text),
    timer: classTimerSchedule.readEffective().enabled,
    reflection: Boolean(Object.keys(settings.plans ?? {}).length),
    extras: Boolean(settings.tools?.length || settings.sidePaths?.length),
    backup: backup?.status === "released",
  });
}

function classroomToolsChooserMarkup(classId, teacherId, tools) {
  if (!classId) return "";
  const otherClasses = teacherClassOptions(teacherId).filter((item) => item.id !== classId);
  return `<details class="platform-classroom-tools-chooser" id="teacher-classroom-tool-choices">
    <summary>Choose Classroom Tools</summary>
    <form data-form="classroom-tools">
      <fieldset><legend>Choose what to use with this class</legend>
        ${CLASSROOM_TOOLS.map(([key, label, audience, detail]) => `<label><input type="checkbox" name="tool" value="${key}"${tools[key] ? " checked" : ""}><span><strong>${label}</strong><small>${audience} · ${detail}</small></span></label>`).join("")}
      </fieldset>
      <details><summary class="platform-panel-summary-subtitle">Pin favorite tools to Today</summary>
        <fieldset><legend>Teacher-only shortcuts</legend>${PINNABLE_CLASSROOM_TOOLS.map(([key, label]) =>
          `<label><input type="checkbox" name="tool" value="${key}"${tools[key] ? " checked" : ""}> ${label}</label>`).join("")}</fieldset>
      </details>
      ${otherClasses.length ? `<details><summary class="platform-panel-summary-subtitle">Copy these choices to other classes</summary><fieldset><legend>Other classes</legend>${otherClasses.map((item) => `<label><input type="checkbox" name="targetClass" value="${escapeHtml(item.id)}"> ${escapeHtml(teacherClassLabel(item))}</label>`).join("")}</fieldset></details>` : ""}
      <div class="platform-actions"><button type="submit" value="today">Use Today</button><button type="submit" value="defaults">Use as Class Default</button></div>
      <p data-classroom-tools-status role="status"></p>
    </form>
  </details>`;
}

function classroomStudentPreviewMarkup() {
  return `<button class="platform-button platform-button-secondary" type="button" data-action="open-todays-student-preview">Preview Student View</button>
    <dialog class="platform-todays-student-preview" aria-labelledby="todays-student-preview-title">
      <header><div><h2 id="todays-student-preview-title">Today’s Student View</h2><p>Practice the steps as a sample student. Demo work clears when you close this view or after 15 minutes.</p></div>
        <form method="dialog"><button class="platform-button platform-button-secondary" type="submit">Close Preview</button></form>
      </header>
      <iframe title="Interactive student dashboard demo" sandbox="allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads"></iframe>
    </dialog>`;
}

let clearStudentDashboardDemo;

function showTodaysStudentPreview() {
  const classroom = currentTeacherClass(session.read().teacherId);
  const dialog = document.querySelector(".platform-todays-student-preview");
  if (!classroom || !dialog) return;
  const preview = document.createElement("template");
  const state = { role: PLATFORM_ROLES.STUDENT, classId: classroom.id, studentId: "student-today-preview" };
  preview.innerHTML = studentDashboardView(state, { previewClass: classroom });
  const demoResourceUrl = (href) => {
    if (!href || href.startsWith("#")) return "";
    try {
      const url = new URL(href, window.location.href);
      return evidenceProjectUrl(url.href);
    } catch { return ""; }
  };
  const activities = "#student-todays-activities, [data-student-backup], #student-lesson-resources";
  preview.content.querySelectorAll("a[href]").forEach((link) => {
    const href = link.getAttribute("href");
    if (href.startsWith("#") && !href.startsWith("#/")) link.href = `about:srcdoc${href}`;
    else {
      const destination = link.closest(activities) && demoResourceUrl(href);
      if (destination) {
        link.href = destination;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      } else { link.removeAttribute("href"); link.setAttribute("aria-disabled", "true"); }
    }
  });
  preview.content.querySelectorAll("#student-todays-activities .platform-direction-embed, #student-todays-activities .platform-direction-image").forEach((resource) => {
    const url = demoResourceUrl(resource.getAttribute("src"));
    if (!url) return;
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Open activity file";
    resource.after(link);
  });
  preview.content.querySelectorAll("button").forEach((button) => {
    const supported = button.closest("[data-evidence-foundation], [data-student-bob-name]") ||
      button.matches('[data-action="start-due-captains-log"], [data-action="toggle-backup-assignment"], [data-action="open-assigned-research"]') ||
      (button.type === "submit" && button.closest('[data-form="weekly-reflection"], [data-form="save-student-recovery"]'));
    if (!supported) button.disabled = true;
  });
  const sampleRoster = studentSignInRosterMarkup({
    name: classroom.displayName, pictureLoginEnabled: true, pictureRequired: false,
    students: [{ id: state.studentId, name: demoStudentName }],
  }, demoClassCode);
  const roster = document.createElement("template");
  roster.innerHTML = sampleRoster;
  roster.content.firstElementChild.hidden = true;
  const demoEntry = `<div class="platform-form-layout" data-demo-student-entry hidden>
    <div data-production-student-signin>
      <form class="platform-panel platform-production-entry" data-form="find-production-class">
        <h2>Enter your classroom</h2>
        <p>Demo class code <strong>${demoClassCode}</strong> · Demo private code <strong>${demoStudentCode}</strong></p>
        <label>Class Code<input name="classCode" autocomplete="off" autocapitalize="none" maxlength="32" required></label>
        <p class="platform-error" data-error role="alert" hidden></p>
        <button class="platform-button platform-button-primary" type="submit">Find My Class</button>
      </form>
      ${roster.innerHTML}
    </div>
  </div>`;
  const styles = [...document.querySelectorAll('link[rel="stylesheet"]')]
    .map((link) => `<link rel="stylesheet" href="${escapeHtml(link.href)}">`).join("");
  const frame = dialog.querySelector("iframe");
  clearStudentDashboardDemo?.();
  let unmount;
  const abort = new AbortController();
  const clear = () => {
    abort.abort();
    unmount?.();
    frame.removeAttribute("srcdoc");
    if (clearStudentDashboardDemo === clear) clearStudentDashboardDemo = null;
  };
  clearStudentDashboardDemo = clear;
  dialog.addEventListener("close", clear, { once: true, signal: abort.signal });
  frame.addEventListener("load", () => {
    const page = frame.contentDocument;
    if (!page?.querySelector("[data-evidence-foundation]")) return;
    unmount = mountStudentEvidenceDemo({
      document: page, types: EVIDENCE_TYPES, projectUrl: evidenceProjectUrl,
      renderMarkup: (demo) => evidenceCaptureMarkup(state, true, demo),
      onExpire() {
        frame.srcdoc = '<!doctype html><html lang="en"><meta charset="utf-8"><p role="status">Demo expired. Close Preview and open it again to start a new demo.</p></html>';
      },
    });
    mountStudentSignInDemo(page, { recoveryAnswers, validRecoveryAnswers, randomNameBobChoices });
    installSidePathNavigation(page);
    // The demo demonstrates form interactions without submitting to the platform.
    page.addEventListener("submit", (event) => {
      event.preventDefault();
      if (event.target.matches('[data-form="weekly-reflection"]')) {
        const response = event.target.elements.explanation;
        if (!response.reportValidity()) return;
        const status = page.createElement("p");
        status.setAttribute("role", "status");
        status.textContent = "Captain’s Log saved in this demo.";
        const written = page.createElement("p");
        written.textContent = response.value.trim();
        event.target.replaceWith(status, written);
      }
    });
    page.addEventListener("click", (event) => {
      const action = event.target.closest("button[data-action]");
      if (action?.dataset.action === "open-assigned-research") {
        const url = demoResourceUrl(action.dataset.researchUrl);
        if (url) window.open(url, "_blank", "noopener,noreferrer");
      }
      if (action?.dataset.action === "start-due-captains-log") {
        const heading = page.querySelector("#reflection-check-title");
        const form = page.querySelector(".platform-student-reflection-form");
        if (form) form.open = true;
        heading?.scrollIntoView();
      }
      if (action?.dataset.action === "toggle-backup-assignment") {
        const active = action.getAttribute("aria-pressed") !== "true";
        action.setAttribute("aria-pressed", String(active));
        action.textContent = active ? "Stop Using Backup Assignment" : "Start Backup Assignment";
        const activity = page.querySelector(".platform-evidence-context strong");
        activity.textContent = active ? action.closest("[data-student-backup]").querySelector("h2").textContent
          : missionSettings(state.classId).activity || "No activity set";
      }
    });
  }, { signal: abort.signal });
  frame.srcdoc = `<!doctype html><html lang="en"><head><meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="script-src 'none'; form-action 'none'">
    <meta name="viewport" content="width=device-width,initial-scale=1"><title>Student dashboard preview</title>${styles}</head>
    <body class="platform-app"><div class="platform-root">
      <div class="platform-actions platform-student-demo-navigation">
        <button type="button" data-action="demo-first-sign-in">Practice First Sign-In</button>
        <button type="button" data-action="demo-return-dashboard">Show Student Dashboard</button>
      </div>
      ${demoEntry}<div data-demo-student-dashboard>${preview.innerHTML}</div>
    </div></body></html>`;
  dialog.showModal();
}

function setTeacherStudentWorkView(view) {
  const section = document.getElementById("teacher-mission-data");
  if (!section) return;
  section.querySelectorAll("[data-work-view]").forEach((button) =>
    button.setAttribute("aria-expanded", String(button.dataset.workView === view)));
  section.querySelectorAll("[data-work-panel]").forEach((panel) => {
    panel.hidden = panel.dataset.workPanel !== view;
  });
  const whiteboards = section.querySelector("[data-whiteboard-assignments]");
  if (view === "whiteboards") {
    if (!whiteboards.dataset.assignmentsLoaded) whiteboards.querySelector('[data-action="whiteboard-list-assignments"]').click();
  } else {
    whiteboards.querySelector("[data-whiteboard-review]:not([hidden]) [data-close-whiteboard-review]")?.click();
  }
  if (view === "google") {
    const panel = section.querySelector("[data-teacher-google-assignments]");
    if (panel.open) panel.querySelector('[data-action="refresh-google-assignment-activity"]').click();
    else panel.open = true;
  } else closeGoogleAssignmentPreview();
}

function whiteboardAssignmentLifecycleButtons() {
  return `<button type="button" data-action="whiteboard-assignment-visibility" disabled>Pause and Hide</button>
    <button type="button" data-action="whiteboard-assignment-archive" disabled>Archive</button>`;
}

function syncWhiteboardAssignmentLifecycle(panel) {
  const status = panel.querySelector("[data-whiteboard-assignment-picker]")?.selectedOptions[0]?.dataset.assignmentStatus;
  const visibility = panel.querySelector('[data-action="whiteboard-assignment-visibility"]');
  visibility.textContent = status === "paused" ? "Resume Assignment" : "Pause and Hide";
  visibility.disabled = !status || status === "archived";
  panel.querySelector('[data-action="whiteboard-assignment-archive"]').disabled = visibility.disabled;
}

function whiteboardAssignmentOption({ title, id, status = "active" }) {
  const option = new Option(status === "active" ? title : `${title} · ${status === "paused" ? "Paused" : "Archived"}`, id);
  option.dataset.assignmentStatus = status;
  option.dataset.assignmentTitle = title;
  return option;
}

function teacherStudentWorkMarkup(classId, className) {
  if (!classId) return "";
  const activity = currentEvidenceActivity();
  return `<section id="teacher-mission-data" aria-labelledby="teacher-student-work-title">
        <h3 id="teacher-student-work-title" tabindex="-1">Review Student Work</h3>
        <div class="platform-actions platform-student-work-views" role="group" aria-label="Student work views">
          ${[["evidence", "Student Evidence"], ["whiteboards", "Whiteboard Assignments"], ["google", "Google Assignments"]].map(([view, title]) =>
            `<button type="button" data-action="select-student-work-view" data-work-view="${view}" aria-controls="teacher-work-view-${view}" aria-expanded="false">${title}</button>`).join("")}
        </div>
        <div id="teacher-work-view-evidence" data-work-panel="evidence" hidden>
          <form data-form="teacher-evidence-activity">
        <label>Activity label for new evidence<input name="activity" maxlength="100" value="${escapeHtml(activity)}" placeholder="Example: Ecosystem Evolution" aria-describedby="teacher-evidence-activity-help"></label>
        <p id="teacher-evidence-activity-help">New evidence from this class will use this label.</p>
        <button type="submit">Save Label</button>
        <p data-mission-settings-status role="status"></p>
          </form>
          ${missionWorkReviewMarkup(classId)}
        </div>
        <div id="teacher-work-view-whiteboards" data-work-panel="whiteboards" hidden>
          <section data-whiteboard-assignments data-class-id="${escapeHtml(classId)}" aria-label="Whiteboard assignments">
            <div class="platform-whiteboard-assignment-actions">
              <label>Assignment<select data-whiteboard-assignment-picker disabled><option value="">Choose an assignment</option></select></label>
              <button type="button" data-action="open-whiteboard" data-show-whiteboard-assignments>Assign a Whiteboard</button>
              <button type="button" data-action="whiteboard-review-assignment" disabled>Review Class Work</button>
              ${whiteboardAssignmentLifecycleButtons()}
              <button type="button" data-action="whiteboard-list-assignments">Refresh Whiteboard Assignments</button>
            </div>
            <p data-whiteboard-assignment-status role="status"></p>
            <section data-whiteboard-review hidden aria-label="Whiteboard class work"></section>
          </section>
        </div>
        <div id="teacher-work-view-google" data-work-panel="google" hidden>${teacherGoogleAssignmentsMarkup(classId, className)}</div>
      </section>`;
}

function teacherMissionWorkspaceMarkup(classId, assignedResearch, researchLinkBank, className, tools) {
  if (!classId) return "<p>Select a class to plan its mission.</p>";
  const steps = activityDirections.releasedForStudents(classId);
  const progress = missionWorkspaceByClass.get(classId)?.progress;
  const required = weeklyReflections.requirement(classId);
  const remaining = progress?.filter((student) => student.completed < required).length;
  return `<div class="platform-teacher-mission-workspace">
    <section class="platform-teacher-mission-step" id="teacher-mission-briefing" data-optional-dashboard-section${tools.directions ? "" : " hidden"} data-mission-step="1" aria-labelledby="teacher-mission-briefing-title">
      ${teacherMissionStepHeading(0)}
      ${missionGoalsMarkup(missionSettings(classId).goals ?? [])}
      <button type="button" data-action="open-class-readiness" data-readiness-focus="mission">Edit Today’s Plan</button>
    </section>
    <section class="platform-teacher-mission-step" id="teacher-mission-workshop" data-optional-dashboard-section${tools.extras || tools.directions || tools.backup ? "" : " hidden"} data-mission-step="2" aria-labelledby="teacher-mission-workshop-title">
      ${teacherMissionStepHeading(1)}
      ${todaysLessonTeacherMarkup(classId, assignedResearch, researchLinkBank, className)}
    </section>
    <section class="platform-teacher-mission-step" id="teacher-mission-evidence" data-mission-step="3" aria-labelledby="teacher-mission-evidence-title">
      ${teacherMissionStepHeading(2)}
      <button type="button" data-action="open-teacher-dashboard-section" data-scroll-target="teacher-mission-data">View Student Evidence</button>
    </section>
    <section class="platform-teacher-mission-step" id="teacher-mission-captains-log" data-optional-dashboard-section${tools.reflection ? "" : " hidden"} data-mission-step="4" aria-labelledby="teacher-mission-captains-log-title">
      ${teacherMissionStepHeading(3)}
      ${remaining === undefined ? "" : `<p data-captains-progress>${remaining} of ${progress.length} students still need to finish this week.</p>`}
      <button type="button" data-action="load-mission-data" data-kind="captains-log" data-jump-to-data>Teacher Data</button>
      ${captainsLogPlannerMarkup(classId)}
    </section>
  </div>`;
}

function teacherDashboardView(state) {
  const teacher = getTeacherById(state.teacherId);
  const classRecord = currentTeacherClass(state.teacherId);
  const classRoster = classRecord ? getRosterForClass(classRecord.id) : [];
  ensureClassSetupProfile(classRecord?.id);
  const teacherName = teacher?.displayName ?? (productionIdentityConfig.enabled ? "Signed-in Teacher" : "Preview Teacher");
  const className = classRecord?.displayName ?? "Class not selected";
  const periodLabel = classRecord?.periodLabel ?? "Period not selected";
  const classroomTools = activeClassroomTools(classRecord?.id);
  const previewIgnoresScheduleClock = state.teacherId === "teacher-preview-1" && !classroomDemoModeIsEnabled();
  const scheduledTimer = !classroomTools.timer && !classroomTools.message ? { active: false } : previewIgnoresScheduleClock ? { active: false, reason: "teacher-preview" } : applyScheduledClassTimer(classRecord?.id);
  const effectiveTimerSchedule = classTimerSchedule.readEffective();
  const storedTimerState = lessonTimer.read();
  if (previewIgnoresScheduleClock && storedTimerState.status !== LESSON_TIMER_STATES.RUNNING && storedTimerState.status !== LESSON_TIMER_STATES.PAUSED && storedTimerState.durationSeconds !== effectiveTimerSchedule.durationMinutes * 60) lessonTimer.setDuration(effectiveTimerSchedule.durationMinutes);
  const timerState = lessonTimer.read();
  const timerVisualState = effectiveTimerSchedule.pomodoroEnabled ? presentationTimerVisualState(timerState) : currentTimerVisualState(timerState, scheduledTimer);
  const timerMinutes = Math.max(1, Math.round(timerState.durationSeconds / 60));
  const memoState = teacherMemo.read();
  const savedMessages = messageLibrary.read().messages;
  const memoText = escapeHtml(memoState.text);
  const hasMemo = Boolean(memoState.text);
  const missionState = todaysMission.read();
  const hasMission = Boolean(missionState.title);
  const missionVisual = matchAutomaticVisual({ title: missionState.title, detail: missionState.focus, type: "Mission" });
  const hasMessageContent = hasMemo || hasMission;
  const selectedDisplayMode = studentDisplayMode.read({ hasMemo: hasMessageContent });
  const showStudentTimer = selectedDisplayMode !== STUDENT_DISPLAY_MODES.MESSAGE;
  const showStudentMemo = hasMemo && selectedDisplayMode !== STUDENT_DISPLAY_MODES.TIMER;
  const showStudentMission = hasMission && selectedDisplayMode !== STUDENT_DISPLAY_MODES.TIMER;
  const showStudentMessage = showStudentMission || showStudentMemo;
  const studentDisplayClass = showStudentTimer && showStudentMessage
    ? "platform-student-display-combined"
    : showStudentMessage ? "platform-student-display-message-only" : "platform-student-display-timer-only";
  const builderAvailable = missionState.builder === TODAYS_MISSION_AVAILABILITY.AVAILABLE;
  const workshopAvailable = missionState.workshop === TODAYS_MISSION_AVAILABILITY.AVAILABLE;
  const readiness = classReadiness(classRecord?.id);
  const planReady = hasMission || readiness.mission === "none";
  const timerReady = readiness.timer !== "off";
  const selectedVoiceLevel = voiceMeter.read();
  const selectedVoiceActivity = readVoiceMeterActivity();
  const selectedVoiceSensitivity = voiceMeter.readSensitivity();
  const savedWhiteboards = readWhiteboardLibrary();
  const floatingWhiteboard = savedWhiteboards[0];
  const assignedResearch = readTeacherAssignedResearch(classRecord?.id);
  const researchLinkBank = readTeacherResearchLinkBank();
  return shell(`
    <div class="platform-command-layout platform-command-layout-no-sidebar platform-teacher-mission-layout">
      ${classroomDemoModeIsEnabled() ? `<aside class="platform-classroom-demo-banner"><div><p class="platform-command-label">Populated mock view</p><strong>Fictional classroom-use data is active</strong><span>Explore the dashboard as if this class has been using the platform.</span></div><a class="platform-button platform-button-secondary" href="#${ROUTES.PREVIEW_TEACHER}">Return to Regular Preview</a></aside>` : ""}
      <section class="platform-today-board" aria-label="Today">

        <section class="platform-teacher-overview platform-visual-zone platform-zone-today" aria-labelledby="teacher-overview-title">
          <div>
            <p class="platform-command-label">Teacher workspace</p>
            <h2 id="teacher-overview-title">Run today’s class</h2>
            <p class="platform-today-class-name">${escapeHtml(className)}</p>
            <p class="platform-today-evidence-status">Evidence Vault open</p>
            <p>${escapeHtml(currentEvidenceActivity() || missionState.title || "Introduce today’s activity to the class.")}</p>
          </div>
          <div class="platform-teacher-overview-status platform-run-class-actions" aria-label="Run class actions">
            <div class="platform-lesson-readiness-items">
              <button class="platform-set-todays-plan" type="button" data-action="open-class-readiness" data-readiness-focus="mission"><i aria-hidden="true">${planReady ? "✓" : "!"}</i> ${planReady ? `Review Today’s Plan${classSetupProfiles.profile(classRecord?.id)?.planningWindow?.label ? ` · ${escapeHtml(classSetupProfiles.profile(classRecord?.id).planningWindow.label)}` : ""}` : "Set Today’s Plan"}</button>
            </div>
            <button class="platform-button" type="button" data-action="open-whiteboard">Open Whiteboard</button>
            ${classroomBobScreenToggle("teacher")}

          ${classRecord ? classroomStudentPreviewMarkup() : ""}
            ${PINNABLE_CLASSROOM_TOOLS.filter(([key]) => key !== "whiteboard" && classroomTools[key] && (key !== "savedMessages" || !classroomTools.message))
              .map(([, label, action]) => `<button type="button" data-action="${action}">${label}</button>`).join("")}
            ${classroomTools.timer || classroomTools.message ? '<button class="platform-start-classroom-display" type="button" data-action="open-classroom-presentation-window">Start Classroom Display</button>' : ""}
          </div>
          <section class="platform-live-lesson-hub" aria-label="Live Lesson Dashboard">
            ${currentClassPlanMarkup(classRecord?.id, state.teacherId)}
            ${teacherStudentWorkMarkup(classRecord?.id, className)}
          </section>
          ${classroomTools.message ? `<details class="platform-classroom-tools-chooser">
            <summary>Classroom Display Messages</summary>
            <p>These messages appear on your smartboard or projector.</p>
            <p>${!effectiveTimerSchedule.enabled ? "Automatic timer is off." : "Scheduled messages appear when the class timer starts."}</p>
            ${WEEKDAYS.map((day) => {
              const message = messageLibrary.assigned(classRecord?.id, day);
              return message ? `<p>${day} · ${escapeHtml(effectiveTimerSchedule.startTime)} · ${escapeHtml(message.title)}</p>` : "";
            }).join("")}
            <details><summary class="platform-panel-summary-subtitle">Preview Current Message</summary><p>${memoText || "No message is ready yet."}</p></details>
            <div class="platform-actions">
              <button type="button" data-action="open-message-board-quick">Write or Choose a Message</button>
              <button type="button" data-action="show-classroom-message"${hasMemo ? "" : " disabled"}>Show Now</button>
              <a class="platform-button platform-button-secondary" href="#${ROUTES.TEACHER_CLASSES}" data-action="open-manage-classes-section" data-scroll-target="teacher-shared-message-library">Schedule for Class Start</a>
            </div>
            <p data-classroom-window-status role="status"></p>
          </details>` : ""}
          ${classroomToolsChooserMarkup(classRecord?.id, state.teacherId, classroomTools)}
          <section class="platform-message-board-quick-panel" data-message-board-quick-panel hidden>
            <div class="platform-message-board-quick-heading"><div><p class="platform-command-label">Quick class communication</p><h3>Message Board for ${escapeHtml(className)}</h3></div><button type="button" data-action="close-message-board-quick">Close Message Board</button></div>
            <div data-message-board-quick-host></div>
            <button class="platform-return-current-plan" type="button" data-action="return-to-current-class-plan">Return to Today’s Class Plan</button>
          </section>
          <section class="platform-message-board-quick-panel" data-class-schedule-quick-panel hidden>
            <div class="platform-message-board-quick-heading"><div><h3>Schedule for ${escapeHtml(className)}</h3></div><button type="button" data-action="close-class-schedule-quick">Close Class Schedule</button></div>
            <div data-class-schedule-quick-host></div>
            <a class="platform-button platform-button-secondary" href="#${ROUTES.TEACHER_CLASSES}" data-action="open-manage-classes-section" data-scroll-target="teacher-class-sharing">Choose What to Share With Other Classes</a>
            <button class="platform-return-current-plan" type="button" data-action="return-to-current-class-plan">Return to Today’s Class Plan</button>
          </section>
          <a class="platform-button platform-button-secondary" href="#${ROUTES.PREVIEW_STUDENT}" target="_blank" rel="noopener">Preview Student View — No Code</a>
        </section>
        <div data-class-schedule-storage hidden>${classTimerScheduleMarkup(classRecord?.id, { showBackToToday: false })}</div>
        <div class="platform-today-primary-grid" id="teacher-today-tools">
          <div class="platform-workspace-heading" id="teacher-classroom-tools" hidden>
            <p class="platform-command-label">Today’s classroom</p>
            <h2>Presentation Tools</h2>
            <div class="platform-workspace-heading-action-row">
              <p>These are the controls you are most likely to use during class.</p>
              <div class="platform-workspace-heading-actions">
                <button type="button" data-action="open-message-board-quick">Quick Message Board</button>
                <button type="button" data-action="open-whiteboard">Open Whiteboard</button>
                <button type="button" data-action="open-classroom-presentation-window">Open Separate Classroom Screen</button>
              </div>
              <p data-classroom-window-status role="status"></p>
            </div>
          </div>
          ${teacherMissionWorkspaceMarkup(classRecord?.id, assignedResearch, researchLinkBank, className, classroomTools)}
          <details class="platform-teacher-advanced-tools">
            <summary>More Planning &amp; Classroom Tools</summary>
            ${classRecord ? teacherMissionRouteMarkup(classRecord.id) : ""}
            <div class="platform-today-primary-grid">
          <section id="teacher-timer-card" class="platform-command-card platform-command-card-timer" hidden>
            <p class="platform-command-label">Class timing</p>
            <h3>Today’s Class Timer</h3>
            <p class="platform-current-timer-phase">Current phase: <strong data-timer-phase-name>${escapeHtml(timerVisualState.phase?.name ?? "Today's Engineering Time")}</strong></p>
            <p class="platform-class-timer-auto-status">${scheduledTimer.active ? "Running from today’s saved class schedule." : "Manual controls are ready; an active saved schedule will start automatically."}</p>
            <p class="platform-timer-warning" data-timer-warning role="status" aria-live="polite"${timerVisualState.fiveMinuteWarning ? "" : " hidden"}>Five minutes until cleanup or the ending activity.</p>
            <div class="platform-lesson-timer" aria-label="Lesson Timer">
              <output class="platform-timer-remaining" data-timer-remaining data-timer-phase-color="${timerVisualState.phase?.color ?? "default"}" aria-live="off">${formatLessonTime(timerState.remainingSeconds)}</output>
              <p class="platform-timer-state">Timer state: <strong data-timer-state>${escapeHtml(timerState.status)}</strong></p>
              <div class="platform-timer-controls" aria-label="Teacher Lesson Timer controls">
                <button type="button" data-action="timer-start">Start</button>
                <button type="button" data-action="timer-pause">Pause</button>
                <button type="button" data-action="timer-resume">Resume</button>
                <button type="button" data-action="timer-reset">Reset</button>
                <button type="button" data-action="timer-end">End</button>
              </div>
              <div class="platform-timer-adjustments" aria-label="Teacher Timer Adjustment controls">
                <button type="button" data-action="timer-subtract-minute">Subtract 1 minute</button>
                <button type="button" data-action="timer-add-minute">Add 1 minute</button>
              </div>
              <details class="platform-alternate-timers">
                <summary>Start a Different Timer</summary>
                <p>Open one choice below. Starting it will replace the current class countdown.</p>
                <details name="teacher-quick-timer"><summary>Instant Timer</summary><div>${[1, 3, 5, 10, 15].map((minutes) => `<button type="button" data-action="instant-timer" data-instant-minutes="${minutes}">${minutes} min</button>`).join("")}</div></details>
                <details name="teacher-quick-timer"><summary>Stopwatch</summary><output data-stopwatch-output>${formatLessonTime(stopwatchSeconds)}</output><div><button type="button" data-action="stopwatch-start">Start</button><button type="button" data-action="stopwatch-pause">Pause</button><button type="button" data-action="stopwatch-reset">Reset</button></div></details>
                <details name="teacher-quick-timer"><summary>Custom Countdown</summary><form class="platform-timer-duration" data-form="lesson-timer-duration" novalidate><label for="lesson-duration">Minutes</label><div><input id="lesson-duration" name="duration" type="number" inputmode="numeric" min="${MIN_LESSON_MINUTES}" max="${MAX_LESSON_MINUTES}" step="1" value="${timerMinutes}" data-timer-duration><button type="submit" data-timer-set>Set Countdown</button></div><p class="platform-error platform-timer-error" data-timer-error role="alert" hidden></p></form><button type="button" data-action="timer-start">Start Countdown</button></details>
              </details>
              <details class="platform-timer-display-settings">
                <summary>Display and Settings</summary>
              <div class="platform-timer-schedule-links">
                <a class="platform-button platform-button-secondary" href="#${ROUTES.TEACHER_CLASSES}" data-action="open-manage-classes-section" data-scroll-target="teacher-class-schedule">Change Schedule — Pomodoro intervals and timer sounds</a>
                <details>
                  <summary>Change for Today</summary>
                  <form data-form="timer-today-override" novalidate>
                    <label>Today’s duration<input type="number" name="durationMinutes" min="16" max="${MAX_LESSON_MINUTES}" value="${effectiveTimerSchedule.durationMinutes}" required></label>
                    ${effectiveTimerSchedule.phases.slice(1).map((phase) => `<label>${escapeHtml(phase.name)} starts at minute<input type="number" name="phaseStart" min="1" max="${effectiveTimerSchedule.durationMinutes - 1}" value="${phase.startMinute}" required></label>`).join("")}
                    <button type="submit">Apply for Today Only</button>
                    <p class="platform-error" data-timer-today-error role="alert" hidden></p>
                  </form>
                </details>
              </div>
              <div class="platform-timer-display-actions" aria-labelledby="timer-display-actions-title">
                <h4 id="timer-display-actions-title">Show students the timer</h4>
                <p>Open a compact timer window to place beside lesson materials or on a second display.</p>
                <button type="button" data-action="open-timer-popout">Open Separate Student Timer Window</button>
                <details>
                  <summary>Full-screen Presentation</summary>
                  <p class="platform-student-display-guidance">Show the timer, message, or both. Add the Voice Meter when needed. Each tool can also be opened as a movable window from the vertical tool rail.</p>
                  <div class="platform-student-display-mode-controls" role="group" aria-label="Student Display content">
                    <button type="button" data-action="select-presentation-mode" data-presentation-mode="${STUDENT_DISPLAY_MODES.COMBINED}" aria-pressed="${selectedDisplayMode === STUDENT_DISPLAY_MODES.COMBINED}">Timer + Message</button>
                    <button type="button" data-action="select-presentation-mode" data-presentation-mode="${STUDENT_DISPLAY_MODES.MESSAGE}" aria-pressed="${selectedDisplayMode === STUDENT_DISPLAY_MODES.MESSAGE}"${hasMessageContent ? "" : " disabled"}>Message only</button>
                    <button type="button" data-action="select-presentation-mode" data-presentation-mode="${STUDENT_DISPLAY_MODES.TIMER}" aria-pressed="${selectedDisplayMode === STUDENT_DISPLAY_MODES.TIMER}">Timer only</button>
                  </div>
                  <label class="platform-student-display-addon"><input type="checkbox" data-student-display-voice-meter${studentDisplayVoiceMeterIsEnabled() ? " checked" : ""}> Add the live Voice Meter to this display</label>
                  <p class="platform-student-display-addon-note">The browser will request microphone access when the display opens. Audio is analyzed live and is never recorded.</p>
                  <button class="platform-student-display-button" type="button" data-action="open-timer-display">Open Full-Screen Student Display</button>
                  <button type="button" data-action="open-voice-meter-display">Voice Meter Only — Full Screen</button>
                </details>
              </div>
              </details>
              <button class="platform-return-current-plan" type="button" data-action="return-to-current-class-plan">Return to Today’s Class Plan</button>
            </div>
          </section>
          <section class="platform-command-card platform-command-card-voice-meter" aria-labelledby="voice-meter-title" hidden>
            <p class="platform-command-label">Classroom sound</p>
            <h3 id="voice-meter-title">Classroom Voice Meter</h3>
            <label for="voice-meter-activity">Classroom activity</label>
            <select id="voice-meter-activity" data-voice-meter-activity>
              ${VOICE_METER_ACTIVITIES.map((activity) => `<option value="${activity.key}"${selectedVoiceActivity.key === activity.key ? " selected" : ""}>${activity.icon} ${activity.label}</option>`).join("")}
            </select>
            <p class="platform-voice-meter-guidance">Teacher-led mode estimates one sustained dominant voice. It cannot identify the teacher or save anyone’s voice.</p>
            <label for="voice-meter-target">Expected voice level</label>
            <select id="voice-meter-target" data-voice-meter-target>
              ${VOICE_METER_LEVELS.map((level) => `<option value="${level.key}"${selectedVoiceLevel.key === level.key ? " selected" : ""}>${level.icon} ${level.label}</option>`).join("")}
            </select>
            <label class="platform-voice-sensitivity" for="voice-meter-sensitivity">Microphone sensitivity <output data-voice-sensitivity-value>${selectedVoiceSensitivity}%</output><input id="voice-meter-sensitivity" type="range" min="50" max="150" step="5" value="${selectedVoiceSensitivity}" data-voice-sensitivity><span><small>Less reactive</small><small>More reactive</small></span></label>
            <div class="platform-voice-meter" data-voice-meter data-meter-state="green" style="--voice-meter-level: 0%">
              <div class="platform-voice-meter-scale" aria-hidden="true"><span>Ready</span><span>Close</span><span>Too loud</span></div>
              <div class="platform-voice-meter-track"><span class="platform-voice-meter-fill"></span></div>
              <p><strong data-voice-meter-output>0</strong><span aria-hidden="true"> / 100</span></p>
            </div>
            <div class="platform-voice-meter-actions">
              <button type="button" data-action="voice-meter-start">Start Voice Meter</button>
              <button type="button" data-action="voice-meter-stop" disabled>Stop Voice Meter</button>
              <button type="button" data-action="open-voice-meter-display">Open Large Class Voice Meter</button>
            </div>
            <p data-voice-meter-status role="status">Choose the expected level, then start the meter.</p>
            <p class="platform-voice-meter-privacy">Audio is analyzed live in this browser and is never recorded or saved.</p>
            <button class="platform-return-current-plan" type="button" data-action="return-to-current-class-plan">Return to Today’s Class Plan</button>
          </section>
          <div data-message-board-home hidden>
          <section id="teacher-message-board" class="platform-command-card platform-command-card-memo">
            <p class="platform-command-label">Class communication</p>
            <h3>Teacher Memo</h3>
            <form class="platform-teacher-memo-form" data-form="teacher-memo" novalidate>
              <label for="teacher-memo-editor">Class-wide message or agenda</label>
              <div class="platform-teacher-memo-toolbar" role="toolbar" aria-label="Format selected memo text">
                <select data-memo-format="color" aria-label="Selected text color">${TEACHER_MEMO_COLORS.map((value) => `<option value="${value}"${memoState.color === value ? " selected" : ""}>${value.replaceAll("-", " ")}</option>`).join("")}</select>
                <select data-memo-format="size" aria-label="Selected text size">${TEACHER_MEMO_SIZES.map((value) => `<option value="${value}"${memoState.size === value ? " selected" : ""}>${value.replaceAll("-", " ")}</option>`).join("")}</select>
                <select data-memo-format="style" aria-label="Selected text style">${TEACHER_MEMO_STYLES.map((value) => `<option value="${value}"${memoState.style === value ? " selected" : ""}>${value.replaceAll("-", " + ")}</option>`).join("")}</select>
                <button type="button" data-action="apply-memo-format">Apply to Selected Text</button>
              </div>
              <div id="teacher-memo-editor" class="platform-teacher-memo-editor" contenteditable="true" role="textbox" aria-multiline="true" aria-describedby="teacher-memo-guidance teacher-memo-count" data-teacher-memo-editor>${memoSegmentsMarkup(memoState)}</div>
              <textarea name="memo" data-teacher-memo hidden>${memoText}</textarea>
              <div class="platform-teacher-memo-meta">
                <small id="teacher-memo-guidance">Plain text for the whole class.</small>
                <small id="teacher-memo-count"><span data-teacher-memo-count>${memoState.text.length}</span>/${TEACHER_MEMO_MAX_CHARACTERS}</small>
              </div>
              <label>Optional image<input type="file" accept="image/*" data-memo-image-file></label>
              <input type="hidden" name="memoImage" value="${escapeHtml(memoState.image)}">
              <div class="platform-teacher-memo-actions">
                <button type="submit">Save Memo</button>
                <button type="button" data-action="clear-teacher-memo"${memoState.text ? "" : " disabled"}>Clear Memo</button>
              </div>
              <p class="platform-error platform-teacher-memo-error" data-teacher-memo-error role="alert" hidden></p>
              <p class="platform-teacher-memo-status" data-teacher-memo-status data-state="${memoState.text ? "saved" : "empty"}" role="status" aria-live="polite">${memoState.text ? "Saved for refresh and Student Display." : "No memo saved yet."}</p>
            </form>
            <div class="platform-teacher-memo-saved">
              <p class="platform-command-label">Current class message</p>
              <p data-teacher-memo-saved>${memoState.text ? memoSegmentsMarkup(memoState) : "No class message saved."}</p>
              ${memoState.image ? `<img class="platform-memo-image-preview" src="${escapeHtml(memoState.image)}" alt="Teacher-added memo visual">` : ""}
            </div>
            <div class="platform-message-library" aria-labelledby="message-library-title">
              <h4 id="message-library-title">Saved Message Library</h4>
              <label>Message title<input type="text" maxlength="60" data-message-library-title placeholder="Example: Monday warm-up"></label>
              <button type="button" data-action="save-message-to-library"${hasMemo ? "" : " disabled"}>Save Current Message for Later</button>
              <p data-message-library-status role="status" aria-live="polite">${savedMessages.length} of 20 messages saved in this browser.</p>
              <div class="platform-message-library-list">${savedMessages.length ? savedMessages.map((message) => `<article><strong>${escapeHtml(message.title)}</strong><p>${escapeHtml(message.text)}</p><div><button type="button" data-action="use-saved-message" data-message-id="${message.id}">Use Today</button><button type="button" data-action="delete-saved-message" data-message-id="${message.id}">Delete</button></div></article>`).join("") : "<p>No saved messages yet.</p>"}</div>
            </div>
            <button class="platform-return-current-plan" type="button" data-action="return-to-current-class-plan">Return to Today’s Class Plan</button>
          </section>
          </div>
          <section id="teacher-evidence-tools" class="platform-optional-dashboard-section platform-visual-zone platform-zone-review" data-optional-dashboard-section hidden>
          <div class="platform-workspace-heading">
            <p class="platform-command-label">Student work</p>
            <h2>Launch and review evidence</h2>
            <p>Start an evidence activity, then review protected visual submissions.</p>
            <button type="button" data-action="close-optional-dashboard-section">Close Evidence Tools</button>
            <button class="platform-return-current-plan" type="button" data-action="return-to-current-class-plan">Return to Today’s Class Plan</button>
          </div>
          <section id="teacher-evidence-launch" class="platform-command-card platform-evidence-launch-card" aria-labelledby="evidence-launch-title">
            <p class="platform-command-label">Evidence 2.0 pilot foundation</p>
            <h3 id="evidence-launch-title">Launch Evidence to Students</h3>
            <p>Publish <strong>${escapeHtml(currentEvidenceActivity())}</strong> to the local fictional pilot. The runtime key authorizes this launch but is never saved by the browser.</p>
            <label for="evidence-teacher-runtime-key">Local pilot teacher key</label>
            <input id="evidence-teacher-runtime-key" type="password" autocomplete="off" data-evidence-teacher-key placeholder="Paste the memory-only key">
            <button type="button" data-action="evidence-teacher-launch">Launch Fictional Evidence Pilot</button>
            <p data-evidence-launch-status role="status" aria-live="polite">Start the local evidence pilot service, then launch. No real student accounts are connected.</p>
            <h4>Live Evidence Inbox</h4>
    <p>Refresh to retrieve protected fictional visual evidence from the configured teacher-owned Drive folder.</p>
            ${teacherLiveEvidenceMarkup()}
          </section>
          <section class="platform-command-card platform-teacher-evidence-card" aria-labelledby="teacher-evidence-review-title">
            ${teacherEvidenceReviewMarkup()}
          </section>
          </section>
            </div>
          </details>
        </div>
      </section>
    </div>
    <section id="platform-student-timer-display" class="platform-student-timer-display ${studentDisplayClass}" role="dialog" aria-modal="true" aria-labelledby="${showStudentTimer ? "student-timer-title" : "student-message-title"}" tabindex="-1" hidden>
      <p class="platform-student-display-brand">THINKamigBOB</p>
      <div class="platform-student-engineering-time" data-student-engineering-time${showStudentTimer ? "" : " hidden"}>
        <h2 id="student-timer-title" data-timer-phase-name>${escapeHtml(timerVisualState.phase?.name ?? "Today's Engineering Time")}</h2>
        <div class="platform-student-round-timer" data-timer-ring data-active-phases="${timerVisualState.phase ? "true" : "false"}" style="${timerRingStyle(timerVisualState)}">
          <output data-timer-remaining data-timer-phase-color="${timerVisualState.phase?.color ?? "default"}">${formatLessonTime(timerState.remainingSeconds)}</output>
        </div>
        <p class="platform-timer-warning" data-timer-warning role="status" aria-live="polite"${timerVisualState.fiveMinuteWarning ? "" : " hidden"}>Five minutes until cleanup or the ending activity.</p>
      </div>
      <aside class="platform-student-voice-meter" data-student-voice-meter data-voice-meter data-meter-state="green" style="--voice-meter-level: 0%" aria-label="Classroom voice level" hidden>
        <p>${selectedVoiceLevel.icon} ${escapeHtml(selectedVoiceLevel.label)}</p>
        <div class="platform-voice-meter-track"><span class="platform-voice-meter-fill"></span></div>
        <output data-voice-meter-output>0</output>
      </aside>
      <div class="platform-student-display-image-slot" data-student-image-slot hidden></div>
      <div class="platform-student-memo" data-student-memo data-memo-color="${memoState.color}" data-memo-size="${memoState.size}" data-memo-style="${memoState.style}"${showStudentMemo ? "" : " hidden"}>
        <h3 id="student-message-title">Class Message</h3>
        <p data-student-memo-text>${memoSegmentsMarkup(memoState)}</p>
        ${memoState.image ? `<img class="platform-student-memo-image" src="${escapeHtml(memoState.image)}" alt="Teacher-added class message visual">` : ""}
      </div>
      <div class="platform-student-mission" data-student-mission${showStudentMission ? "" : " hidden"}>
        <h3 id="student-mission-title">Today's Mission</h3>
        <img class="platform-automatic-mission-visual" src="${escapeHtml(missionVisual.src)}" alt="${escapeHtml(missionVisual.alt)}">
        <h4 data-student-mission-title>${escapeHtml(missionState.title)}</h4>
        <p data-student-mission-focus${missionState.focus === missionState.title ? " hidden" : ""}>${escapeHtml(missionState.focus)}</p>
        <p data-student-mission-builder>Builder: ${builderAvailable ? "Available today" : "Not part of today's mission"}</p>
        <p data-student-mission-workshop>Workshop: ${workshopAvailable ? "Available today" : "Not part of today's mission"}</p>
        <p class="platform-missions-first-reminder">${MISSIONS_FIRST_REMINDER}</p>
      </div>
      <aside class="platform-smartboard-tool platform-amig-anchor-chart" data-smartboard-tool="amig" hidden style="left: 8%; top: 7%; width: min(58rem, 80vw);">
        <header data-smartboard-drag-handle><strong>AMIG — How We Learn in STEM</strong><button type="button" data-action="close-smartboard-tool" aria-label="Close AMIG Anchor Chart">×</button></header>
        <div class="platform-amig-anchor-intro"><b>AMIG</b><span>Ask <i aria-hidden="true">•</i> Make <i aria-hidden="true">•</i> Improve <i aria-hidden="true">•</i> Grow</span></div>
        <div class="platform-amig-cycle" aria-label="AMIG learning cycle moves clockwise from Ask to Make to Improve to Grow">
          <span class="platform-amig-cycle-ring" aria-hidden="true"></span>
          <p class="platform-amig-cycle-center"><strong>STEM</strong><span>Learning Cycle</span></p>
          <ol class="platform-amig-anchor-steps">
            <li data-amig-step="ask"><b>A</b><div><h3>Ask</h3><p>Notice and wonder.</p></div></li>
            <li data-amig-step="make"><b>M</b><div><h3>Make</h3><p>Build and try.</p></div></li>
            <li data-amig-step="improve"><b>I</b><div><h3>Improve</h3><p>Test and make it better.</p></div></li>
            <li data-amig-step="grow"><b>G</b><div><h3>Grow</h3><p>Share and try again.</p></div></li>
          </ol>
        </div>
        <p class="platform-amig-anchor-reminder">Every try helps your ideas grow.</p>
        ${smartboardToolSwitcherMarkup()}<span class="platform-smartboard-resize-handle" data-smartboard-resize-handle aria-label="Resize AMIG Anchor Chart"></span>
      </aside>
      <aside class="platform-smartboard-tool" data-smartboard-tool="timer" data-timer-view="${presentationTimerViewMode()}" hidden style="left: 3%; top: 12%;"><header data-smartboard-drag-handle><strong>Timer</strong><button type="button" data-action="close-smartboard-tool" aria-label="Close Timer tool">×</button></header><div class="platform-timer-view-choice" role="group" aria-label="Timer face for today"><button type="button" data-action="timer-view-mode" data-timer-view-mode="regular" aria-pressed="${presentationTimerViewMode() === "regular"}">Solid Color</button><button type="button" data-action="timer-view-mode" data-timer-view-mode="pomodoro" aria-pressed="${presentationTimerViewMode() === "pomodoro"}">Pomodoro Wheel</button></div><small data-timer-view-status>${presentationTimerViewMode() === "pomodoro" ? "Showing today’s Pomodoro wheel." : "Showing today’s solid-color timer."}</small><div class="platform-floating-timer-face"><output class="platform-smartboard-timer" data-timer-remaining>${formatLessonTime(timerState.remainingSeconds)}</output></div><div class="platform-floating-timer-controls"><button type="button" data-action="timer-subtract-minute">− 1 min</button><button type="button" data-action="timer-add-minute">+ 1 min</button><button type="button" data-action="timer-pause">Pause</button><button type="button" data-action="timer-end">Stop</button><button type="button" data-action="timer-start-or-resume">Start</button><button type="button" data-action="timer-reset">Reset</button></div>${smartboardToolSwitcherMarkup()}<span class="platform-smartboard-resize-handle" data-smartboard-resize-handle aria-label="Resize Timer window"></span></aside>
      <aside class="platform-smartboard-tool platform-activity-side-timer" data-smartboard-tool="activity-timer" hidden style="right: 4%; top: 14%;"><header data-smartboard-drag-handle><strong>Activity Side Timer</strong><button type="button" data-action="close-smartboard-tool" aria-label="Close Activity Side Timer">×</button></header><p class="platform-activity-side-timer-note">Independent timer — the class timer keeps running.</p><output data-activity-side-timer-output>${formatLessonTime(currentActivitySideTimer().remainingSeconds)}</output><p data-activity-side-timer-status>Ready for a class activity</p><div class="platform-activity-side-timer-presets"><button type="button" data-action="activity-side-timer-set" data-activity-minutes="1">1 min</button><button type="button" data-action="activity-side-timer-set" data-activity-minutes="3">3 min</button><button type="button" data-action="activity-side-timer-set" data-activity-minutes="5">5 min</button><button type="button" data-action="activity-side-timer-set" data-activity-minutes="10">10 min</button></div><label>Custom minutes<input type="number" min="1" max="60" value="5" data-activity-side-timer-minutes></label><button type="button" data-action="activity-side-timer-set">Set Custom Time</button><div class="platform-activity-side-timer-controls"><button type="button" data-action="activity-side-timer-start">Start</button><button type="button" data-action="activity-side-timer-pause" disabled>Pause</button><button type="button" data-action="activity-side-timer-reset">Reset</button></div>${smartboardToolSwitcherMarkup()}<span class="platform-smartboard-resize-handle" data-smartboard-resize-handle aria-label="Resize Activity Side Timer"></span></aside>
      <aside class="platform-smartboard-tool" data-smartboard-tool="message" hidden style="right: 3%; top: 12%;"><header data-smartboard-drag-handle><strong>Quick Message</strong><button type="button" data-action="close-smartboard-tool" aria-label="Close Message tool">×</button></header><div class="platform-smartboard-message" data-student-memo-text>${memoState.text ? memoSegmentsMarkup(memoState) : "No message is ready yet."}</div>${smartboardToolSwitcherMarkup()}<span class="platform-smartboard-resize-handle" data-smartboard-resize-handle aria-label="Resize Message window"></span></aside>
      <aside class="platform-smartboard-tool" data-smartboard-tool="stopwatch" hidden style="left: 35%; top: 18%;"><header data-smartboard-drag-handle><strong>Stopwatch</strong><button type="button" data-action="close-smartboard-tool" aria-label="Close Stopwatch tool">×</button></header><output class="platform-smartboard-timer" data-stopwatch-output>${formatLessonTime(stopwatchSeconds)}</output><div><button type="button" data-action="stopwatch-start">Start</button><button type="button" data-action="stopwatch-pause">Pause</button><button type="button" data-action="stopwatch-reset">Reset</button></div>${smartboardToolSwitcherMarkup()}<span class="platform-smartboard-resize-handle" data-smartboard-resize-handle aria-label="Resize Stopwatch window"></span></aside>
      <aside class="platform-smartboard-tool platform-smartboard-voice-tool" data-smartboard-tool="voice" hidden style="right: 16%; top: 18%;"><header data-smartboard-drag-handle><strong>Voice Meter</strong><button type="button" data-action="close-smartboard-tool" aria-label="Close Voice Meter tool">×</button></header><label class="platform-smartboard-voice-choice">Choose the voice level<select data-voice-meter-target aria-label="Expected voice level on the classroom Voice Meter">${VOICE_METER_LEVELS.map((level) => `<option value="${level.key}"${selectedVoiceLevel.key === level.key ? " selected" : ""}>${level.icon} ${level.label}</option>`).join("")}</select></label><p data-large-voice-level-label>${selectedVoiceLevel.icon} ${escapeHtml(selectedVoiceLevel.label)}</p><div class="platform-voice-meter" data-voice-meter data-meter-state="green" style="--voice-meter-level: 0%"><div class="platform-voice-meter-track"><span class="platform-voice-meter-fill"></span></div><output data-voice-meter-output>0</output></div><div><button type="button" data-action="voice-meter-start">Start</button><button type="button" data-action="voice-meter-stop" disabled>Pause</button><button type="button" data-action="open-voice-meter-display">Full Screen</button></div>${smartboardToolSwitcherMarkup()}<span class="platform-smartboard-resize-handle" data-smartboard-resize-handle aria-label="Resize Voice Meter window"></span></aside>
      ${namePickerMarkup(classRoster)}
      <aside class="platform-smartboard-tool platform-floating-whiteboard" data-smartboard-tool="whiteboard" hidden style="left: 8%; top: 8%; width: min(46rem, 82vw); height: min(34rem, 72vh);"><header data-smartboard-drag-handle><strong>Whiteboard</strong><button type="button" data-action="close-smartboard-tool" aria-label="Close Whiteboard window">×</button></header><div class="platform-floating-whiteboard-board">${floatingWhiteboard ? `<img src="${escapeHtml(floatingWhiteboard.displayImage || floatingWhiteboard.image)}" alt="Latest whiteboard: ${escapeHtml(floatingWhiteboard.title)}">` : `<p>Your whiteboard will appear here. Open the full board to draw.</p>`}</div><div class="platform-floating-whiteboard-functions"><button type="button" data-action="open-whiteboard">Open Full Whiteboard and Tools</button></div>${smartboardToolSwitcherMarkup()}<span class="platform-smartboard-resize-handle" data-smartboard-resize-handle aria-label="Resize Whiteboard window"></span></aside>
      <details class="platform-smartboard-tool-tray" aria-label="Smartboard presentation tools"><summary>Tools</summary><div class="platform-smartboard-tool-options"><button type="button" data-action="toggle-smartboard-tool" data-smartboard-tool-name="amig">AMIG Chart</button><button type="button" data-action="toggle-smartboard-tool" data-smartboard-tool-name="timer">Class Timer</button><button type="button" data-action="toggle-smartboard-tool" data-smartboard-tool-name="activity-timer">Activity Side Timer</button><button type="button" data-action="toggle-smartboard-tool" data-smartboard-tool-name="stopwatch">Stopwatch</button><button type="button" data-action="toggle-smartboard-tool" data-smartboard-tool-name="message">Message</button><button type="button" data-action="toggle-smartboard-tool" data-smartboard-tool-name="voice">Voice Meter</button><button type="button" data-action="toggle-smartboard-tool" data-smartboard-tool-name="names">Name Picker</button><button type="button" data-action="toggle-smartboard-tool" data-smartboard-tool-name="whiteboard">Whiteboard</button><button type="button" class="platform-smartboard-reset-tools" data-action="reset-smartboard-tools">Reset Positions</button></div></details>
    </section>
    <aside class="platform-floating-voice-bob" data-voice-bob data-meter-state="green" data-corner="${classroomBobCorners()[floatingBobCornerIndex % classroomBobCorners().length]}" data-idle-set="${floatingBobIdleSet}" role="img" aria-label="Bob is calm and happy."${classroomBobVisibleOn(standaloneClassroomDisplayRequested() ? "classroom" : "teacher") ? "" : " hidden"}><span data-voice-bob-message>Bob is calm and happy.</span></aside>
    <section id="platform-large-voice-meter-display" class="platform-large-voice-meter-display" data-voice-display-mode="${readVoiceMeterDisplayMode()}" role="dialog" aria-modal="true" aria-labelledby="large-voice-meter-title" tabindex="-1" hidden>
      <p class="platform-student-display-brand">THINKamigBOB</p>
      <h2 id="large-voice-meter-title">Classroom Voice Meter</h2>
      <p class="platform-large-voice-target" data-large-voice-level-label>${selectedVoiceLevel.icon} ${escapeHtml(selectedVoiceLevel.label)}</p>
      <p class="platform-large-voice-prediction" data-voice-prediction>🤫 Independent work pattern</p>
      <label class="platform-large-voice-selector">Meter view<select data-voice-meter-display-mode><option value="basic"${readVoiceMeterDisplayMode() === "basic" ? " selected" : ""}>Basic volume</option><option value="prediction"${readVoiceMeterDisplayMode() === "prediction" ? " selected" : ""}>Predicted learning type + threshold</option></select></label>
      <label class="platform-large-voice-selector">Change expected voice level
        <select data-voice-meter-target aria-label="Expected voice level on large display">
          ${VOICE_METER_LEVELS.map((level) => `<option value="${level.key}"${selectedVoiceLevel.key === level.key ? " selected" : ""}>${level.icon} ${level.label}</option>`).join("")}
        </select>
      </label>
      <label class="platform-large-voice-selector platform-voice-sensitivity">Microphone sensitivity <output data-voice-sensitivity-value>${selectedVoiceSensitivity}%</output><input type="range" min="50" max="150" step="5" value="${selectedVoiceSensitivity}" data-voice-sensitivity><span><small>Less reactive</small><small>More reactive</small></span></label>
      <div class="platform-large-voice-meter" data-voice-meter data-meter-state="green" style="--voice-meter-level: 0%; --voice-threshold: ${selectedVoiceActivity.target}%">
        <div class="platform-large-voice-bob-panel"><div class="platform-large-voice-bob" data-voice-bob data-meter-state="green" role="img" aria-label="Bob is calm and happy."></div><strong data-voice-bob-message>Bob is calm and happy.</strong></div>
        <div class="platform-large-voice-reading"><div class="platform-large-voice-scale" aria-hidden="true"><span>Ready</span><span>Getting loud</span><span>Too loud</span></div><div class="platform-voice-meter-track"><span class="platform-voice-meter-fill"></span><i class="platform-voice-threshold-marker" title="Expected threshold"></i></div><output data-voice-meter-output aria-label="Current classroom voice level">0</output></div>
      </div>
      <div class="platform-large-voice-controls" aria-label="Large Voice Meter controls">
        <button type="button" data-action="voice-meter-start">Start Voice Meter</button>
        <button type="button" data-action="voice-meter-stop" data-meter-stop-message="Voice Meter paused. Press Start Voice Meter to resume." disabled>Pause Voice Meter</button>
        <button type="button" data-action="close-voice-meter-display">Close Class Voice Meter</button>
      </div>
    </section>
    ${classroomWhiteboardMarkup({ classRecord, className, teacherClasses: teacherClassOptions(state.teacherId), savedWhiteboards })}
  `, {
    title: "Teacher Command Center",
    eyebrow: "TODAY view",
    subtitle: "Class focus, organization, and readiness at a glance.",
    headingAction: '<button class="platform-button" type="button" data-action="open-whiteboard">Open Whiteboard</button>',
    signedIn: true,
    teacherContext: { teacherName, className, periodLabel },
  });
}

function classroomWhiteboardMarkup({ classRecord, className, teacherClasses = [], savedWhiteboards = [], student = false } = {}) {
  return `
    <section id="platform-classroom-whiteboard" class="platform-classroom-whiteboard" data-page-dock="left"${student ? " data-student-whiteboard" : ""} role="dialog" aria-modal="true" aria-labelledby="classroom-whiteboard-title" tabindex="-1" hidden>
      <header class="platform-whiteboard-header">
        <h2 id="classroom-whiteboard-title">Whiteboard</h2>
        <div class="platform-whiteboard-header-actions"><button type="button" data-action="whiteboard-toggle-controls" aria-expanded="true">Hide Menus</button><button type="button" data-action="close-whiteboard">Close Whiteboard</button></div>
      </header>
      <button class="platform-whiteboard-exit-presentation" type="button" data-action="whiteboard-exit-presentation" hidden>Exit Presentation</button>
      ${student ? "" : '<section class="platform-whiteboard-review-overlay" data-whiteboard-review hidden aria-label="Whiteboard class work"></section>'}
      <label class="platform-whiteboard-page-dock-control">Pages<select data-whiteboard-page-dock aria-label="Page thumbnails position"><option value="left">Show left</option><option value="right">Show right</option><option value="hidden">Hide</option></select></label>
      <nav class="platform-whiteboard-quick-actions" aria-label="Whiteboard menus">
        <button type="button" data-action="whiteboard-undo" title="Undo"><span aria-hidden="true">↶</span><small>Undo</small></button>
        <button type="button" data-action="whiteboard-redo" title="Redo"><span aria-hidden="true">↷</span><small>Redo</small></button>
        <details class="platform-whiteboard-quick-menu" data-whiteboard-primary-tool="select"><summary><span aria-hidden="true">➤</span><small>Select</small></summary><div data-whiteboard-select-panel>
          <button type="button" data-action="whiteboard-tool-select" data-whiteboard-quick-tool="select" aria-pressed="true">Select and move</button>
          <button type="button" data-action="whiteboard-quick-tool" data-whiteboard-quick-tool="lasso-select">Lasso parts to keep or remove</button>
        </div></details>
        <details class="platform-whiteboard-quick-menu" data-whiteboard-primary-tool="text"><summary data-action="whiteboard-activate-text"><span aria-hidden="true">T</span><small>Text Box</small></summary><div data-whiteboard-text-panel><label>Font<select data-whiteboard-text-font><option value="Arial">Arial</option><option value="Verdana">Verdana</option><option value="Courier New">Courier</option><option value="Comic Sans MS">Comic Sans</option><option value="School Cursive">School Cursive</option></select></label><div class="platform-whiteboard-font-examples" aria-label="Font examples"><button type="button" data-action="whiteboard-choose-text-font" data-text-font="Arial" style="font-family:Arial">Arial — Aa Bb Cc</button><button type="button" data-action="whiteboard-choose-text-font" data-text-font="Verdana" style="font-family:Verdana">Verdana — Aa Bb Cc</button><button type="button" data-action="whiteboard-choose-text-font" data-text-font="Courier New" style="font-family:'Courier New'">Courier — Aa Bb Cc</button><button type="button" data-action="whiteboard-choose-text-font" data-text-font="Comic Sans MS" style="font-family:'Comic Sans MS'">Comic Sans — Aa Bb Cc</button><button type="button" data-action="whiteboard-choose-text-font" data-text-font="School Cursive" style="font-family:'School Cursive'">School Cursive — Aa Bb Cc</button></div><label>Font color<input type="color" data-whiteboard-text-color value="#12384d"></label><button type="button" data-action="whiteboard-format-text" data-text-command="bold" aria-pressed="false"><b>Bold</b> (Ctrl+B)</button><button type="button" data-action="whiteboard-format-text" data-text-command="italic" aria-pressed="false"><i>Italic</i> (Ctrl+I)</button><button type="button" data-action="whiteboard-format-text" data-text-command="underline" aria-pressed="false"><u>Underline</u> (Ctrl+U)</button></div></details>
        <details class="platform-whiteboard-quick-menu"><summary><span aria-hidden="true">▧</span><small>Image</small></summary><div data-whiteboard-image-panel></div></details>
        <details class="platform-whiteboard-quick-menu"><summary><span aria-hidden="true">□○△</span><small>Shapes</small></summary><div data-whiteboard-shapes-panel>
          <button type="button" data-action="whiteboard-quick-tool" data-whiteboard-quick-tool="rectangle">Rectangle</button>
          <button type="button" data-action="whiteboard-quick-tool" data-whiteboard-quick-tool="ellipse">Circle or oval</button>
          <button type="button" data-action="whiteboard-quick-tool" data-whiteboard-quick-tool="triangle">Triangle</button>
          <button type="button" data-action="whiteboard-quick-tool" data-whiteboard-quick-tool="diamond">Diamond</button>
          <button type="button" data-action="whiteboard-quick-tool" data-whiteboard-quick-tool="pentagon">Pentagon</button>
          <button type="button" data-action="whiteboard-quick-tool" data-whiteboard-quick-tool="hexagon">Hexagon</button>
          <button type="button" data-action="whiteboard-quick-tool" data-whiteboard-quick-tool="star">Star</button>
        </div></details>
        <details class="platform-whiteboard-quick-menu"><summary><span aria-hidden="true">╱</span><small>Line</small></summary><div data-whiteboard-line-panel>
          <button type="button" data-action="whiteboard-quick-tool" data-whiteboard-quick-tool="line">Line</button>
          <button type="button" data-action="whiteboard-quick-tool" data-whiteboard-quick-tool="arrow">Arrow</button>
          <label>Line thickness<input type="range" data-whiteboard-line-size min="2" max="32" value="6"><output data-whiteboard-line-size-output>6</output></label>
        </div></details>
        <details class="platform-whiteboard-quick-menu"><summary><span class="platform-whiteboard-color-chip" data-whiteboard-color-chip style="--whiteboard-selected-color:#12384d" aria-hidden="true"></span><small>Color</small></summary><div data-whiteboard-color-panel><button type="button" data-action="whiteboard-eyedropper">◉ Eyedropper — match a screen color</button></div></details>
        <button type="button" data-action="whiteboard-quick-tool" data-whiteboard-quick-tool="fill" title="Fill a closed shape with the selected color"><span class="platform-whiteboard-paint-can-icon" data-whiteboard-paint-can-icon style="--whiteboard-selected-color:#12384d" aria-hidden="true"><svg viewBox="0 0 28 24"><path class="platform-whiteboard-paint-can-body" d="M5 8h15l-2 12H7L5 8Z"/><path d="M4 7h17M7 8c0-7 11-7 11 0M20 12l4 4 2-2-4-4"/></svg></span><small>Paint Can</small></button>
        <details class="platform-whiteboard-quick-menu"><summary><span aria-hidden="true">▤</span><small>Background</small></summary><div class="platform-whiteboard-background-panel"><label>Background type<select data-whiteboard-background-type><option value="white">Plain white</option><option value="solid">Solid color</option><option value="gradient">Gradient</option><option value="image">Image</option></select></label><label>First color<input type="color" data-whiteboard-background-color-1 value="#ffffff"></label><label>Second gradient color<input type="color" data-whiteboard-background-color-2 value="#d8edf5"></label><label>Background image<input type="file" data-whiteboard-background-image accept="image/*"></label><button type="button" data-action="whiteboard-apply-background">Apply Background</button></div></details>
        <details class="platform-whiteboard-quick-menu" data-whiteboard-primary-tool="pen"><summary><span aria-hidden="true">✎</span><small>Pen</small></summary><div data-whiteboard-pen-panel>
          <button type="button" data-action="whiteboard-quick-tool" data-whiteboard-quick-tool="pen">Pen</button>
          <button type="button" data-action="whiteboard-quick-tool" data-whiteboard-quick-tool="calligraphy">Calligraphy pen</button>
          <button type="button" data-action="whiteboard-quick-tool" data-whiteboard-quick-tool="brush">Brush strokes</button>
          <button type="button" data-action="whiteboard-quick-tool" data-whiteboard-quick-tool="highlighter">Highlighter</button>
        </div></details>
        <details class="platform-whiteboard-quick-menu"><summary><span aria-hidden="true">⌫</span><small>Erase</small></summary><div>
          <button type="button" data-action="whiteboard-quick-tool" data-whiteboard-quick-tool="eraser">Eraser</button>
          <label>Eraser thickness<input type="range" data-whiteboard-eraser-size min="12" max="140" value="40"><output data-whiteboard-eraser-size-output>40</output></label>
          <button type="button" data-action="whiteboard-quick-tool" data-whiteboard-quick-tool="erase-object">Erase object</button>
        </div></details>
        <details class="platform-whiteboard-quick-menu"><summary>3D Workshop</summary><div data-whiteboard-3d-workshop>
          <section class="platform-whiteboard-3d-section" aria-label="Turn a flat shape into 3D">
            <strong>Turn a flat shape into 3D</strong>
            <p>Select a flat shape on the board, then click <b>Make 3D</b>. Adjust <b>Depth</b> to see how far it extends.</p>
            <button type="button" data-action="whiteboard-quick-tool" data-whiteboard-quick-tool="pull-3d" disabled>Make 3D</button>
            <label>Depth<input type="range" data-whiteboard-3d-depth min="10" max="120" value="24"><output data-whiteboard-3d-depth-output>24</output></label>
          </section>
          <section class="platform-whiteboard-3d-section" aria-label="Add a 3D solid">
            <strong>Add a 3D solid</strong>
            <p>Choose a solid below, then drag on the board to draw it.</p>
            <div class="platform-whiteboard-solid-grid">
          <button type="button" data-action="whiteboard-quick-tool" data-whiteboard-quick-tool="cube">Cube</button>
          <button type="button" data-action="whiteboard-quick-tool" data-whiteboard-quick-tool="rectangular-prism">Rectangular prism</button>
          <button type="button" data-action="whiteboard-quick-tool" data-whiteboard-quick-tool="triangular-prism">Triangular prism</button>
          <button type="button" data-action="whiteboard-quick-tool" data-whiteboard-quick-tool="hexagonal-prism">Hexagonal prism</button>
          <button type="button" data-action="whiteboard-quick-tool" data-whiteboard-quick-tool="cylinder">Cylinder</button>
          <button type="button" data-action="whiteboard-quick-tool" data-whiteboard-quick-tool="cone">Cone</button>
          <button type="button" data-action="whiteboard-quick-tool" data-whiteboard-quick-tool="pyramid">Pyramid</button>
          <button type="button" data-action="whiteboard-quick-tool" data-whiteboard-quick-tool="sphere">Sphere</button>
          <button type="button" data-action="whiteboard-quick-tool" data-whiteboard-quick-tool="hemisphere">Hemisphere</button>
            </div>
          </section>
          <details class="platform-whiteboard-face-settings"><summary>Face Colors</summary>
          <fieldset class="platform-whiteboard-face-colors"><legend>3D face colors</legend><label>Front<input type="color" data-whiteboard-3d-front-color value="#287da0"></label><label>Side<input type="color" data-whiteboard-3d-side-color value="#f0a52b"></label><label>Top or back<input type="color" data-whiteboard-3d-top-color value="#55a875"></label></fieldset>
          <button type="button" data-action="whiteboard-apply-all-3d-face-colors">Apply all face colors</button>
          </details>
        </div></details>
        <details class="platform-whiteboard-quick-menu" data-whiteboard-measure-menu><summary><span aria-hidden="true">↔</span><small>Measure</small></summary><div data-whiteboard-measure-panel>
          <button type="button" data-action="whiteboard-quick-tool" data-whiteboard-quick-tool="laser-dimension">Laser measure — select 2 points</button>
        </div></details>
        <details class="platform-whiteboard-quick-menu"><summary><span aria-hidden="true">☺</span><small>Emoji</small></summary><div data-whiteboard-emoji-panel></div></details>
        <details class="platform-whiteboard-quick-menu" data-whiteboard-more-menu><summary><span aria-hidden="true">•••</span><small>More</small></summary><div class="platform-whiteboard-more-panel" data-whiteboard-more-panel><button type="button" data-action="whiteboard-open-pixel-studio">▦ Pixel Studio</button><button type="button" data-action="whiteboard-remove-selection-background" title="Remove the background from the selected image">Remove Background</button></div></details>
        <button type="button" data-action="whiteboard-keyboard-help" title="Show keyboard and Chromebook shortcuts"><span aria-hidden="true">?</span><small>Help</small></button>
      </nav>
      <aside class="platform-whiteboard-tool-rail" aria-label="Whiteboard drawing tools"></aside>
      <div class="platform-whiteboard-controls" data-whiteboard-controls>
      <div class="platform-whiteboard-library" aria-label="Saved whiteboards">
        <label class="platform-whiteboard-library-primary">Board name<input type="text" data-whiteboard-title maxlength="60" placeholder="Example: Monday warm-up"></label>
        <label class="platform-whiteboard-library-primary">Save board for<select data-whiteboard-class><option value="all">All classes</option>${teacherClasses.map((item) => `<option value="${escapeHtml(item.id)}"${item.id === classRecord?.id ? " selected" : ""}>${escapeHtml(item.displayName)}</option>`).join("")}</select></label>
        <label class="platform-whiteboard-library-primary">Schedule<select data-whiteboard-schedule-type><option value="none">No schedule</option><option value="weekly">Repeats weekly</option><option value="date">Specific date</option></select></label>
        <label data-whiteboard-weekday-label hidden>Day<select data-whiteboard-day>${WEEKDAYS.map((day) => `<option value="${day}">${day}</option>`).join("")}</select></label>
        <label data-whiteboard-date-label hidden>Date<input type="date" data-whiteboard-date></label>
        <label class="platform-whiteboard-display-option"><input type="checkbox" data-whiteboard-student-display> Automatically show this board on the Student Display when its schedule begins</label>
        <button type="button" data-action="whiteboard-save-named">Save Board</button>
        ${student ? "" : '<label class="platform-whiteboard-library-primary">Import PDF<input type="file" accept=".pdf,application/pdf" data-whiteboard-pdf></label><label class="platform-whiteboard-library-primary">Import PowerPoint<input type="file" accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation" data-whiteboard-pptx></label><label class="platform-whiteboard-library-primary">Import Word (.docx)<input type="file" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" data-whiteboard-docx></label>'}
        <label class="platform-whiteboard-saved-list">Saved boards and templates<select data-whiteboard-saved><option value="">Choose a saved board</option>${savedWhiteboards.map((board) => `<option value="${escapeHtml(board.id)}">${escapeHtml(board.title)} · ${escapeHtml(whiteboardScheduleLabel(board))}${board.studentDisplay ? " · Student Display" : ""}</option>`).join("")}</select></label>
        <button type="button" data-action="whiteboard-load">Open Saved Board</button>
        <button type="button" data-action="whiteboard-delete">Delete Current Whiteboard</button>
      </div>
      ${classRecord ? `<details class="platform-whiteboard-assignments" data-whiteboard-assignments data-class-id="${escapeHtml(classRecord.id)}">
        <summary class="platform-panel-summary"><strong>Assign or open a whiteboard</strong> <span class="platform-panel-summary-context">· ${escapeHtml(className)}</span></summary>
        <div class="platform-whiteboard-assignment-actions">
          <button type="button" data-action="whiteboard-save-assignment">Assign</button>
          <button type="button" data-action="whiteboard-list-assignments">Load existing assignments</button>
          <label>Existing assignment<select data-whiteboard-assignment-picker disabled><option value="">Choose an assignment</option></select></label>
          <button type="button" data-action="whiteboard-open-assignment" disabled>Open Assigned Whiteboard</button>
          <button type="button" data-action="whiteboard-review-assignment" disabled>Review Class Work</button>
          ${whiteboardAssignmentLifecycleButtons()}
        </div>
        <p data-whiteboard-assignment-status role="status"></p>
      </details>` : ""}
      <div class="platform-whiteboard-toolbar" role="toolbar" aria-label="Whiteboard drawing tools">
        <label>Graph paper<select data-whiteboard-grid><option value="plain">Plain white</option><option value="inch">Inches</option><option value="cm">Centimeters</option><option value="mm">Millimeters</option></select></label>
        <label>Ruler<select data-whiteboard-ruler><option value="none">No ruler</option><option value="english">English ruler — inches</option><option value="metric">Metric ruler — centimeters</option></select></label>
        <button type="button" data-action="whiteboard-quick-tool" data-whiteboard-quick-tool="ruler-adjust">Adjust Ruler — Move, rotate, or extend ruler</button>
        <label>Ruler markings<select data-whiteboard-ruler-sides><option value="both">Both sides</option><option value="top">One side</option></select></label>
        <label class="platform-whiteboard-compare-unit" data-whiteboard-compare-unit><span>“This is the same as…” unit</span><select data-whiteboard-dimension-compare disabled aria-label="Choose another unit for the selected measurement"><option value="mm">Millimeters</option><option value="cm">Centimeters</option><option value="m">Meters</option><option value="in">Inches</option><option value="ft">Feet</option><option value="yd">Yards</option></select></label>
        <label>Zoom<input type="range" data-whiteboard-zoom min="50" max="300" step="25" value="100"><output data-whiteboard-zoom-output>100%</output></label>
        <select data-whiteboard-tool hidden aria-hidden="true" tabindex="-1">
          ${["select", "lasso-select", "eraser", "erase-object", "fill", "pen", "calligraphy", "brush", "highlighter", "line", "arrow", "rectangle", "ellipse", "triangle", "diamond", "pentagon", "hexagon", "star", "cube", "rectangular-prism", "triangular-prism", "hexagonal-prism", "cylinder", "cone", "pyramid", "sphere", "hemisphere", "pull-3d", "text", "emoji-stamp", "laser-dimension", "ruler-adjust"].map((tool) => `<option value="${tool}"${tool === "select" ? " selected" : ""}>${tool}</option>`).join("")}
        </select>
        <span class="platform-whiteboard-lasso-actions" data-whiteboard-lasso-actions hidden><strong>Selected image actions</strong><button type="button" data-action="whiteboard-download-selection">Download Selection PNG</button></span>
        <label>Color<input type="color" data-whiteboard-color value="#12384d"></label>
        <label data-whiteboard-emoji-label>Choose an emoji<select data-whiteboard-emoji aria-label="Choose an emoji stamp">${WHITEBOARD_EMOJI_STAMPS.map((group) => `<optgroup label="${escapeHtml(group.category)}">${group.emojis.map(([emoji, name]) => `<option value="${emoji}">${emoji} ${escapeHtml(name)}</option>`).join("")}</optgroup>`).join("")}</select></label>
        <label>Line size<input type="range" data-whiteboard-size min="2" max="32" value="6"><output data-whiteboard-size-output>6</output></label>
        <label>Text background<select data-whiteboard-text-background><option value="transparent">Transparent</option><option value="white">White</option><option value="black">Black</option><option value="highlight-yellow">Yellow highlighter</option><option value="highlight-green">Green highlighter</option><option value="highlight-pink">Pink highlighter</option><option value="highlight-blue">Blue highlighter</option></select></label>
        <label>Cursive writing lines<select data-whiteboard-cursive-lines><option value="none">No lines</option><option value="wide">Wide ruled</option><option value="practice">Handwriting practice — 3 lines</option></select></label>
        <label>Cursive Coach<select data-whiteboard-cursive-coach><option value="off">Off</option><option value="letter">Model strokes after typing</option></select></label>
        <label class="platform-whiteboard-touch-practice-choice"><input type="checkbox" data-whiteboard-touch-practice> Let the student write this word by touch after typing</label>
        <label>Image<input type="file" data-whiteboard-image accept="image/*"></label>
        <span class="platform-whiteboard-youtube-control"><p>Find a video on YouTube, copy its link, then paste it here.</p><label>YouTube video link<input type="url" data-whiteboard-youtube-url placeholder="Paste a youtube.com or youtu.be link"></label><button type="button" data-action="whiteboard-paste-youtube">Paste Copied Link</button><button type="button" data-action="whiteboard-add-youtube">Add Video</button></span>
        <span class="platform-whiteboard-object-actions" role="group" aria-label="Selected object actions">
          <button type="button" data-action="whiteboard-copy">Copy</button><button type="button" data-action="whiteboard-paste">Paste</button><button type="button" data-action="whiteboard-duplicate">Duplicate</button><span class="platform-whiteboard-push-help-wrap" hidden><button type="button" data-action="whiteboard-push-2d">Back to 2D</button><span class="platform-whiteboard-push-help" data-whiteboard-push-help role="status" hidden>Select the 3D shape, then use this button to return it to its original 2D shape.</span></span><button type="button" data-action="whiteboard-rotate-left">Rotate left</button><button type="button" data-action="whiteboard-rotate-right">Rotate right</button>
        </span>
        <button type="button" data-action="whiteboard-export">Export PNG</button>
        <button type="button" data-action="whiteboard-clear">Clear</button>
      </div>
      </div>
      <aside class="platform-whiteboard-pages" data-whiteboard-pages aria-label="Whiteboard pages"><div class="platform-whiteboard-page-heading"><button type="button" data-action="whiteboard-page-previous" title="Previous page">‹</button><span data-whiteboard-page-count>1 / 1</span><button type="button" data-action="whiteboard-page-next" title="Next page">›</button><button type="button" class="platform-whiteboard-add-page" data-action="whiteboard-page-add" aria-label="Add blank page" title="Add blank page">+</button></div><button type="button" data-action="whiteboard-slide-actions" title="Shift + arrow selects slides. Alt + arrow moves selected slides.">Slide actions</button><div data-whiteboard-page-tabs></div><button type="button" data-action="whiteboard-page-add">+ Add Page</button><button type="button" data-action="whiteboard-page-rename">Rename</button><span class="platform-whiteboard-page-rename" data-whiteboard-page-rename hidden><label>Page name<input type="text" data-whiteboard-page-name maxlength="40"></label><button type="button" data-action="whiteboard-page-rename-save">Save</button><button type="button" data-action="whiteboard-page-rename-cancel">Cancel</button></span><span class="platform-whiteboard-page-order"><button type="button" data-action="whiteboard-page-left" title="Move page left">← Move</button><button type="button" data-action="whiteboard-page-right" title="Move page right">Move →</button></span><button type="button" data-action="whiteboard-page-delete">Delete Page</button></aside><div class="platform-whiteboard-surface"><canvas data-whiteboard-canvas data-whiteboard-pointer="select" tabindex="0" aria-label="Teacher classroom whiteboard drawing surface"></canvas></div>
      ${student ? `<div class="platform-whiteboard-save-state"><span data-student-whiteboard-save role="status"></span> <button type="button" data-action="student-save-whiteboard">Save Now</button></div>` : ""}
      <div class="platform-whiteboard-slide-menu" data-whiteboard-slide-menu role="group" aria-label="Slide actions" hidden>
        <button type="button" data-action="whiteboard-slide-operation" data-slide-operation="copy" data-teacher-slide-action>Copy slides</button>
        <button type="button" data-action="whiteboard-slide-operation" data-slide-operation="paste" data-teacher-slide-action>Paste slides here</button>
        <button type="button" data-action="whiteboard-slide-operation" data-slide-operation="duplicate" data-teacher-slide-action>Duplicate slides</button>
        <button type="button" data-action="whiteboard-slide-operation" data-slide-operation="blank" data-teacher-slide-action>Copy to a blank whiteboard</button>
        <button type="button" data-action="whiteboard-slide-operation" data-slide-operation="pdf">Download PDF</button>
        <button type="button" data-action="whiteboard-slide-operation" data-slide-operation="png">Download PNG</button>
        <button type="button" data-action="whiteboard-slide-operation" data-slide-operation="gif">Download GIF</button>
        <details><summary>Print</summary>
          <button type="button" data-action="whiteboard-slide-operation" data-slide-operation="print-1">1 slide per page</button>
          <button type="button" data-action="whiteboard-slide-operation" data-slide-operation="print-2">2 slides per page</button>
          <button type="button" data-action="whiteboard-slide-operation" data-slide-operation="print-4">4 slides per page</button>
        </details>
      </div>
      <p class="platform-whiteboard-status" data-whiteboard-status role="status" aria-live="polite">Drawings are saved in this browser session.</p>
      <div class="platform-whiteboard-context-menu" data-whiteboard-context-menu role="menu" hidden><button type="button" role="menuitem" data-action="whiteboard-copy-image">Copy Image</button><button type="button" role="menuitem" data-action="whiteboard-cut-image">Cut Image</button><button type="button" role="menuitem" data-action="whiteboard-paste-image">Paste Image</button><button type="button" role="menuitem" data-action="whiteboard-close-context-menu">Cancel</button></div>
      <aside class="platform-whiteboard-keyboard-help" data-whiteboard-keyboard-help role="dialog" aria-modal="true" aria-labelledby="whiteboard-keyboard-help-title" hidden>
        <div>
          <h3 id="whiteboard-keyboard-help-title">Whiteboard keyboard help</h3>
          <p>First click an object so its blue selection box and corner handles appear. Then use one of these commands.</p>
          <p><strong>Students:</strong> use the Chromebook <kbd>Ctrl</kbd> commands. <strong>Teachers:</strong> use <kbd>Ctrl</kbd> on Chromebook or Windows, or <kbd>Command</kbd> on Mac.</p>
          <dl>
            <div><dt>Copy</dt><dd><kbd>Ctrl</kbd> + <kbd>C</kbd> on student Chromebooks, teacher Chromebooks, or Windows<br><kbd>Command</kbd> + <kbd>C</kbd> on Mac</dd></div>
            <div><dt>Paste</dt><dd><kbd>Ctrl</kbd> + <kbd>V</kbd> or <kbd>Command</kbd> + <kbd>V</kbd></dd></div>
            <div><dt>Cut</dt><dd><kbd>Ctrl</kbd> + <kbd>X</kbd> or <kbd>Command</kbd> + <kbd>X</kbd></dd></div>
            <div><dt>Duplicate</dt><dd><kbd>Ctrl</kbd> + <kbd>D</kbd> or <kbd>Command</kbd> + <kbd>D</kbd></dd></div>
            <div><dt>Delete</dt><dd><kbd>Backspace</kbd> or <kbd>Delete</kbd></dd></div>
          </dl>
          <p>Use Edit for common editing commands. Right-click an image for image-specific commands.</p>
          <button type="button" data-action="whiteboard-close-keyboard-help">Close Help</button>
        </div>
      </aside>
      ${student ? `<aside class="platform-bob-skill-prompt" data-bob-skill-prompt hidden>
        <button type="button" data-action="bob-skill-open" aria-expanded="false">Ask BOB · Radius</button>
        <div data-bob-skill-content hidden>
          <p data-bob-skill-explanation></p>
          <button type="button" data-action="bob-skill-try">Try a question</button>
          <form data-form="bob-skill-question" hidden>
            <label><span data-bob-skill-question></span><input name="answer" type="number" min="0" required></label>
            <button type="submit">Check Answer</button>
            <button type="button" data-action="bob-skill-hint">Hint</button>
            <label><input type="checkbox" name="snapshot"> Save a picture of this shape to my passport</label>
            <p data-bob-skill-feedback role="status"></p>
          </form>
        </div>
      </aside>` : ""}
      <aside class="platform-whiteboard-bob-coach" data-whiteboard-bob-coach data-state="intro" aria-live="polite" hidden>
        <img src="./assets/images/whiteboard-bob.webp" alt="Bob">
        <div class="platform-whiteboard-bob-coach-copy" data-whiteboard-bob-intro>
          <strong>Bob asks:</strong>
          <p>Do you want to compare this measurement to other measurements in the real world?</p>
          <div><button type="button" data-action="whiteboard-bob-directions">Yes—show me how</button><button type="button" data-action="whiteboard-bob-collapse">Not right now</button></div>
        </div>
        <div class="platform-whiteboard-bob-coach-copy" data-whiteboard-bob-directions hidden>
          <strong>Compare measurements with Bob</strong>
          <ol><li>Select the red measurement line or its label.</li><li>Open <strong>Laser measure</strong> on the right and find the <strong class="platform-whiteboard-compare-name">“This is the same as…” unit</strong> menu.</li><li>Choose millimeters, centimeters, meters, inches, feet, or yards.</li><li>The comparison beneath the measurement updates automatically.</li></ol>
          <button type="button" data-action="whiteboard-bob-collapse">Got it</button>
        </div>
        <button class="platform-whiteboard-bob-mini" type="button" data-action="whiteboard-bob-open" aria-label="Open Bob's measurement comparison directions"><img src="./assets/images/whiteboard-bob.webp" alt=""><span>Compare measurements</span></button>
      </aside>
      <div class="platform-whiteboard-clear-confirmation" data-whiteboard-clear-confirmation role="alertdialog" aria-modal="true" aria-labelledby="whiteboard-clear-title" hidden>
        <div><h3 id="whiteboard-clear-title">Clear the current slide?</h3><p>This removes the objects on this slide. Its background and the other slides stay in place.</p><button type="button" data-action="whiteboard-keep">Keep slide</button><button type="button" data-action="whiteboard-confirm-clear">Clear slide</button></div>
      </div>
      <div class="platform-whiteboard-lasso-confirmation" data-whiteboard-lasso-confirmation role="dialog" aria-modal="true" aria-labelledby="whiteboard-lasso-title" hidden>
        <div><h3 id="whiteboard-lasso-title">What would you like to do with this cutout?</h3><p>Use the cutout as a separate image, delete it, or replace it with a surrounding color sampled by the eyedropper.</p><button type="button" data-action="whiteboard-lasso-cancel">Cancel</button><button type="button" data-action="whiteboard-lasso-delete">Delete Cutout</button><button type="button" data-action="whiteboard-lasso-fill">Replace Cutout with Matched Color</button><button type="button" data-action="whiteboard-lasso-use">Use Cutout Image</button></div>
      </div>
      <div class="platform-pixel-studio" data-pixel-studio role="dialog" aria-modal="true" aria-labelledby="pixel-studio-title" hidden>
        <div class="platform-pixel-studio-panel"><header><div><p class="platform-command-label">Whiteboard creative tool</p><h3 id="pixel-studio-title">Pixel Studio</h3><p>Draw a sprite, turn a selected image into pixels, practice color-bit coding, or animate frames.</p><p><strong>GIF from a website:</strong> copy the GIF or its image address, then press Ctrl+V or Command+V here. If the website blocks copying, download it and use Upload GIF.</p></div><button type="button" data-action="pixel-close" aria-label="Close Pixel Studio">×</button></header>
          <nav class="platform-pixel-project-actions" aria-label="Pixel project file actions"><button type="button" data-action="pixel-new-project">New Pixel Project</button><button type="button" data-action="pixel-save-project">Save Project</button><label>Open Project<input type="file" data-pixel-project-file accept="application/json,.json"></label></nav>
          <div class="platform-pixel-status" role="status" aria-live="polite"><span data-pixel-status>Pixel Studio is ready.</span><a data-pixel-gif-fallback href="#" target="_blank" rel="noopener" hidden>Open the GIF address to download it</a></div>
          <div class="platform-pixel-levels" role="group" aria-label="Pixel Studio learning level"><button type="button" data-action="pixel-level" data-pixel-level="starter"><strong>Starter</strong><span>1-bit · 8×8</span></button><button type="button" data-action="pixel-level" data-pixel-level="creator" aria-pressed="true"><strong>Creator</strong><span>4-bit · 16×16</span></button><button type="button" data-action="pixel-level" data-pixel-level="advanced"><strong>Advanced</strong><span>8-bit · 64×64</span></button><button type="button" data-action="pixel-level" data-pixel-level="full-color"><strong>Full Color</strong><span>24-bit · 64×64</span></button></div>
          <div class="platform-pixel-studio-controls"><label>Exact grid size<select data-pixel-size><option value="8">8 × 8</option><option value="16" selected>16 × 16</option><option value="24">24 × 24</option><option value="32">32 × 32</option><option value="64">64 × 64</option></select></label><label>Exact color mode<select data-pixel-bits><option value="1">1-bit · 2 colors</option><option value="2">2-bit · 4 colors</option><option value="4" selected>4-bit · 16 colors</option><option value="8">8-bit · 256 colors</option><option value="24">Full Color · millions of colors</option></select></label><label>Pixel color<input type="color" data-pixel-color value="#12384d"></label><output data-pixel-code>Color code: 0000</output><button type="button" data-action="pixel-eyedropper">Eyedropper</button><button type="button" data-action="pixel-random-palette">Random Color Palette</button><div class="platform-pixel-image-convert"><button type="button" data-action="pixel-from-image">Pixelate Selected Whiteboard Image</button><small>First close Pixel Studio, click a pasted or uploaded image on the whiteboard, then reopen Pixel Studio and choose this button.</small></div><label class="platform-pixel-gif-upload">Upload a GIF file<input type="file" data-pixel-gif accept="image/gif"></label><div class="platform-pixel-gif-address"><label>GIF web address<input type="url" data-pixel-gif-url placeholder="Paste the GIF image address here"></label><button type="button" data-action="pixel-load-gif-url">Open GIF Address</button></div><button type="button" data-action="pixel-paste-gif">Read GIF from Clipboard</button><label class="platform-pixel-advanced-import"><input type="checkbox" data-pixel-import-more> Import up to 48 GIF frames instead of the recommended 12 (may run more slowly)</label><button type="button" data-action="pixel-clear">Clear Current Frame</button></div><section class="platform-pixel-palette" aria-labelledby="pixel-palette-title"><div><h4 id="pixel-palette-title">Color-bit palette</h4><p data-pixel-palette-help>Select any color code to draw. Use its color box to change that color everywhere in the animation.</p></div><div data-pixel-palette></div></section>
          <div class="platform-pixel-photo-option"><button type="button" data-action="pixel-photo-open" aria-expanded="false">Create a Still Image from One GIF Frame</button><small>Optional—the imported GIF remains a bit-based editable animation unless you choose this.</small></div><div class="platform-pixel-photo-tools" data-pixel-photo-tools hidden><div><h4>Optional still image</h4><p>Choose one frame under Animation frames, then select how that single frame should look.</p></div><label>Image treatment<select data-pixel-photo-treatment><option value="natural">Natural</option><option value="smooth">Smooth</option><option value="vivid">Vivid</option></select></label><button type="button" data-action="pixel-photo-board">Add This Frame as an Image</button><button type="button" data-action="pixel-photo-download">Download This Frame as PNG</button></div>
          <div class="platform-pixel-studio-workspace"><canvas data-pixel-canvas width="512" height="512" aria-label="Pixel drawing grid"></canvas><aside><h4>Animation frames</h4><div data-pixel-frames></div><button type="button" data-action="pixel-add-frame">+ Add Frame</button><button type="button" data-action="pixel-duplicate-frame">Duplicate Frame</button><button type="button" data-action="pixel-move-frame-left">Move Frame Earlier</button><button type="button" data-action="pixel-move-frame-right">Move Frame Later</button><button type="button" data-action="pixel-delete-frame">Delete Frame</button><label>Frame speed<input type="range" data-pixel-speed min="100" max="1200" step="100" value="400"><output data-pixel-speed-output>0.4 sec</output></label><canvas data-pixel-preview width="192" height="192" aria-label="Animated pixel preview"></canvas></aside></div>
          <footer><p data-pixel-export-note>PNG keeps all project colors. GIF supports no more than 256 colors per frame.</p><button type="button" data-action="pixel-add-board">Add Sprite to Whiteboard</button><button type="button" data-action="pixel-download-png">Download Full-Color PNG</button><button type="button" data-action="pixel-download-gif">Download Animated GIF</button><button type="button" data-action="pixel-close">Done</button></footer>
        </div>
      </div>
      <div class="platform-whiteboard-question" data-whiteboard-dimension-question role="dialog" aria-modal="true" aria-labelledby="whiteboard-dimension-question-title" hidden>
        <div><h3 id="whiteboard-dimension-question-title">Label this CAD measurement</h3><p>The two points are ready. Add the information students need.</p><p class="platform-whiteboard-measurement-tip" data-whiteboard-measurement-tip role="status" hidden></p>
          <label>What are you measuring?<select data-whiteboard-dimension-label><option value="Length">Length</option><option value="Width">Width</option><option value="Height">Height</option><option value="Diameter">Diameter</option><option value="Radius">Radius</option><option value="Spacing">Spacing</option><option value="custom">Add my own answer</option></select></label>
          <label data-whiteboard-dimension-custom-label hidden>Your label<input type="text" data-whiteboard-dimension-custom maxlength="50" placeholder="Example: Bridge span"></label>
          <label>Measurement unit<select data-whiteboard-dimension-unit><option value="in">Inches</option><option value="cm">Centimeters</option><option value="mm">Millimeters</option></select></label>
          <div><button type="button" data-action="whiteboard-dimension-cancel">Cancel</button><button type="button" data-action="whiteboard-dimension-save">Add CAD Dimension</button></div>
        </div>
      </div>
    </section>
  `;
}

function teacherClassesView(state) {
  const teacher = getTeacherById(state.teacherId);
  const classRecord = currentTeacherClass(state.teacherId);
  ensureClassSetupProfile(classRecord?.id);
  const teacherName = teacher?.displayName ?? (productionIdentityConfig.enabled ? "Signed-in Teacher" : "Preview Teacher");
  const className = classRecord?.displayName ?? "Class not selected";
  const periodLabel = classRecord?.periodLabel ?? "Period not selected";
  return shell(`
    <div class="platform-command-layout platform-command-layout-no-sidebar platform-class-management-layout">
      <main class="platform-class-management" aria-labelledby="class-management-title">
        <section class="platform-teacher-overview platform-class-management-intro platform-visual-zone platform-zone-settings">
          <div>
            <p class="platform-command-label">Teacher workspace</p>
            <h2 id="class-management-title">Manage Classes</h2>
            <p>Choose a class to edit its roster, sign-in, schedule, or reflection settings.</p>
          </div>
        </section>
        <nav class="platform-manage-class-flow" aria-label="Class settings sections">
          <a href="#${ROUTES.TEACHER_CLASSES}" data-action="open-manage-classes-section" data-scroll-target="teacher-existing-class"><span>1</span><strong>Existing Class Settings</strong><small>Manage roster and sign-in</small></a>
          <a href="#${ROUTES.TEACHER_CLASSES}" data-action="open-manage-classes-section" data-scroll-target="teacher-class-schedule"><span>2</span><strong>Schedule &amp; Reflection</strong><small>Set times and weekly logs</small></a>
          <a href="#${ROUTES.TEACHER_CLASSES}" data-action="open-manage-classes-section" data-scroll-target="teacher-class-sharing"><span>3</span><strong>Reuse Setup</strong><small>Copy to other classes</small></a>
          <a href="#${ROUTES.TEACHER_CLASSES}" data-action="open-manage-classes-section" data-scroll-target="teacher-setup-tools"><span>4</span><strong>Connections</strong><small>Optional safeguards</small></a>
        </nav>
        <section id="teacher-existing-class" class="platform-command-card platform-classroom-setup platform-manage-step" aria-labelledby="teacher-existing-class-title">
          <div class="platform-manage-step-heading"><span aria-hidden="true">1</span><div><h3 id="teacher-existing-class-title" tabindex="-1">Existing Class Settings</h3></div></div>
          <label class="platform-existing-class-picker">Class to edit${teacherClassSelectMarkup(state.teacherId)}</label>
          ${classRosterPanelMarkup(classRecord) || (classRecord ? "" : "<p>No classes yet. Open Create a New Class below to get started.</p>")}
          <a class="platform-button platform-button-secondary" href="./picture-login-preview.html" target="_blank" rel="noopener">Preview Bob’s Secret Picture</a>
        </section>
        ${classTimerScheduleMarkup(classRecord?.id)}
        <div class="platform-manage-reflection">${weeklyReflectionTeacherMarkup(classRecord?.id)}<a class="platform-button platform-button-secondary platform-back-to-today" href="#${ROUTES.TEACHER_DASHBOARD}">← Back to Today</a></div>
        <div id="teacher-class-sharing" tabindex="-1">${classSetupSharingMarkup(state.teacherId, "manage")}</div>
        <details class="platform-manage-advanced" id="teacher-setup-tools">
          <summary><span><b>4</b><strong>Connections &amp; Safeguards</strong></span><small>Optional school setup for Drive and evidence policies</small></summary>
          <div class="platform-today-primary-grid platform-class-management-setup">${teacherSetupMarkup()}</div>
          <a class="platform-button platform-button-secondary platform-back-to-today" href="#${ROUTES.TEACHER_DASHBOARD}">← Back to Today</a>
        </details>
        ${productionIdentityConfig.enabled && archivedTeacherClasses.length ? `<details class="platform-manage-advanced">
          <summary><strong>Archived Classes</strong></summary>
          ${archivedTeacherClasses.map((item) => `<form data-form="restore-archived-class" data-class-id="${escapeHtml(item.id)}"><strong>${escapeHtml(item.displayName)}</strong> <button type="submit">Restore Class</button><p role="status"></p></form>`).join("")}
        </details>` : ""}
        ${classroomSetupMarkup()}
      </main>
    </div>
  `, {
    title: "Manage Classes",
    eyebrow: "Teacher workspace",
    subtitle: "Classroom setup and student access.",
    signedIn: true,
    teacherContext: { teacherName, className, periodLabel },
  });
}

function studentTwoWeekCalendarMarkup(state, preview = false) {
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const thisWeekStart = new Date(today);
  thisWeekStart.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  const pastWeekStart = new Date(thisWeekStart);
  pastWeekStart.setDate(thisWeekStart.getDate() - 7);
  const evidence = preview ? [] : evidenceFoundation.timeline(state);
  const todayWork = evidence.filter((item) => /^(?:Today|Saved just now)/i.test(item.time));
  const yesterdayWork = evidence.filter((item) => /^Yesterday/i.test(item.time));
  const sameDay = (left, right) => left.toDateString() === right.toDateString();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const calendarDays = [];
  const weekMarkup = (label, start) => `<div class="platform-student-calendar-week"><h3>${label}</h3><div class="platform-student-calendar-days">${Array.from({ length: 5 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    const isToday = sameDay(date, today);
    const dayWork = isToday ? todayWork : sameDay(date, yesterday) ? yesterdayWork : [];
    const activities = [...new Set(dayWork.map((item) => item.activity).filter(Boolean))];
    const hasWork = activities.length > 0;
    const symbol = isToday ? "TODAY" : hasWork ? "SAVED" : "—";
    const meaning = isToday ? (hasWork ? "Today, work saved" : "Today") : hasWork ? "Work saved" : "No saved work";
    const dateLabel = date.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
    const activityLabel = hasWork ? activities.join(", ") : "No saved work";
    calendarDays.push(`${dateLabel}. ${hasWork ? `Main activity: ${activityLabel}` : activityLabel}.`);
    return `<button class="platform-student-calendar-day${isToday ? " is-today" : ""}" type="button" data-action="open-student-calendar-day" data-calendar-date="${escapeHtml(dateLabel)}" data-calendar-activity="${escapeHtml(activityLabel)}" data-calendar-work="${hasWork}" data-calendar-today="${isToday}" data-calendar-url="#student-todays-activities" aria-label="${escapeHtml(dateLabel)}: ${meaning}${hasWork ? `. Main activity: ${activityLabel}. Select to open activity choices.` : ""}"><strong>${escapeHtml(date.toLocaleDateString(undefined, { weekday: "short" }))}</strong><span>${date.getDate()}</span><b aria-hidden="true">${symbol}</b></button>`;
  }).join("")}</div></div>`;
  const weeks = `${weekMarkup("Past Week", pastWeekStart)}${weekMarkup("This Week", thisWeekStart)}`;
  const defaultDate = new Date(today);
  if (today.getDay() === 0 || today.getDay() === 6) { defaultDate.setTime(thisWeekStart.getTime()); defaultDate.setDate(thisWeekStart.getDate() + 4); }
  const defaultWork = sameDay(defaultDate, today) ? todayWork : sameDay(defaultDate, yesterday) ? yesterdayWork : [];
  const defaultActivity = defaultWork.map((item) => item.activity).find(Boolean) || "No saved work";
  const defaultSymbol = sameDay(defaultDate, today) ? "TODAY" : defaultWork.length ? "SAVED" : "—";
  const defaultDateLabel = defaultDate.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  return `<section class="platform-student-calendar platform-student-zone platform-student-zone-history" aria-labelledby="student-calendar-title"><h2 id="student-calendar-title">Mission Ledger</h2><p class="platform-student-calendar-key"><span>Today</span><span>Saved</span><span>None</span></p><p class="platform-sr-only">${escapeHtml(calendarDays.join(" "))}</p><div class="platform-student-calendar-weeks">${weeks}</div><div class="platform-student-calendar-detail" data-student-calendar-detail role="status"><strong>${defaultSymbol} ${escapeHtml(defaultDateLabel)}</strong><span>${escapeHtml(defaultActivity)}</span><a href="#student-todays-activities" data-student-calendar-activity-link${defaultActivity === "No saved work" ? " hidden" : ""}>Reopen Mission</a></div></section>`;
}

function studentBobNameMarkup(state) {
  if ((!productionIdentityConfig.enabled && state.studentId !== "student-today-preview") || state.studentId === "student-preview-1") return "";
  return `<details class="platform-student-bob-name" data-student-bob-name>
    <summary>Choose or change my Bob Name</summary>
    <p>Choose from three random Bob Names or use your roster name. Your teacher approves changes after you have a Bob Name.</p>
    <div class="platform-actions">
      <button type="button" data-action="generate-student-bob-name">Show Me Three Bob Names</button>
      <button type="button" data-action="save-student-bob-name">Use My Roster Name</button>
    </div>
    <div class="platform-actions" data-student-bob-choices></div>
    <p data-student-bob-status role="status"></p>
  </details>`;
}

function studentMissionRouteMarkup(stops) {
  return `<section class="platform-student-quest-map" aria-labelledby="student-quest-map-title">
    <div class="platform-student-quest-map-heading">
      <h2 id="student-quest-map-title">Mission Route</h2>
    </div>
    <nav class="platform-student-quest-path" data-stop-count="${stops.length}" aria-label="Mission steps in order">
      ${stops.map(({ icon, title, target, description, locked }, index) => `
        <a class="platform-student-quest-stop${locked ? " is-prompt-locked" : ""}"
          data-mission-stop="${icon}" href="#${locked ? "reflection-check-title" : target}"
          data-action="open-student-quest-step"${locked ? ' data-prompt-locked="true"' : ""}>
          ${stops.length > 1 ? `<span class="platform-student-quest-number">${index + 1}</span>` : ""}
          <img class="platform-student-quest-icon" src="./assets/images/student-path/${icon}-brass-badge.png" alt="">
          <strong>${title}</strong><small>${locked ? "🔒 Finish Captain’s Log first" : description}</small>
        </a>`).join("")}
    </nav>
  </section>`;
}

function studentDashboardView(state, { previewClass } = {}) {
  if (!previewClass) weeklyReflections.recordStudentVisit(state.classId, state.studentId);
  const student = getStudentById(state.studentId);
  const classRecord = previewClass ?? getClassById(state.classId);
  const classResourceState = classResourceSharing.read(state.classId);
  const activeClassResources = classResourceState.activeResources;
  const assignedResearch = readTeacherAssignedResearch(state.classId);
  const reflectionStatus = weeklyReflections.status(state.classId, state.studentId);
  const captainLogObligations = weeklyReflections.captainLogObligations(state.classId, state.studentId);
  const classroomTools = activeClassroomTools(state.classId);
  const showWorkshop = classroomTools.directions || classroomTools.extras;
  const promptGate = !previewClass && classroomTools.reflection && captainLogObligations.due;
  const backupActive = classroomTools.backup && isUsingBackupAssignment(state) && backupAssignments.get(state.classId)?.status === "released";
  const evidencePromptGate = promptGate && !backupActive;
  const routeStops = [
    { visible: classroomTools.directions, target: "current-goal-title", description: "See today’s directions" },
    { visible: showWorkshop, target: "student-todays-activities", description: "Open activities and tools", locked: promptGate },
    { visible: true, target: "evidence-connections-title", description: "Add photos, videos, and other evidence", locked: evidencePromptGate },
    { visible: classroomTools.reflection, target: "reflection-check-title", description: "Answer your reflection prompt" },
  ].map((stop, index) => ({ ...MISSION_STEPS[index], ...stop })).filter(({ visible }) => visible);
  const stepNumber = (target) => routeStops.findIndex((stop) => stop.target === target) + 1;
  const logStepNumber = stepNumber("reflection-check-title");
  const timerState = currentScheduledLessonTimerState();
  const timerVisual = presentationTimerVisualState(timerState);
  const timerPhase = timerVisual.active ? timerVisual.phase : null;
  const activityWindowStart = reflectionActivityWindowStart(new Date());
  const sharedResourceActivities = (classResourceState.history ?? [])
    .filter((entry) => Number(entry.sharedAt) >= activityWindowStart && Number(entry.sharedAt) <= Date.now())
    .map((entry) => entry.title);
  const teacherActivities = [...new Set([
    ...weeklyReflections.activities(state.classId).map((entry) => entry.title),
    ...sharedResourceActivities,
    ...activeClassResources.map((resource) => resource.title),
    todaysMission.read().title,
  ].filter(Boolean))];
  const reflectionOptions = (options) => `<option value="">Choose one</option>${options.map((option) => `<option value="${escapeHtml(option)}">${escapeHtml(option)}</option>`).join("")}`;
  const assignedReflection = studentReflectionMarkup(reflectionStatus, teacherActivities, reflectionOptions, state.classId, state.studentId, logStepNumber);
  const finishMarkup = assignedReflection || `<section class="platform-student-finish platform-student-zone platform-student-zone-review platform-student-trail-stop platform-student-trail-stop-right" aria-labelledby="reflection-check-title"><p class="platform-student-section-label">Step ${logStepNumber}</p><div class="platform-student-step-heading"><img src="./assets/images/student-path/captains-log-brass-badge.png" alt=""><h2 id="reflection-check-title">Captain’s Log</h2></div><p>Mission complete for today!</p></section>`;
  const rawStudentName = previewClass ? "Sample Student" : productionStudentDisplayLabel || student?.displayName || "Student";
  const studentName = escapeHtml(rawStudentName);
  const className = escapeHtml(classRecord?.displayName ?? "STEM Class");
  return shell(`
    <div class="platform-student-home">
      ${state.studentId === "student-preview-1" ? `<aside class="platform-student-preview-banner"><div><strong>Student Preview — No Sign-In Code</strong><p>You are viewing fictional student Ada Rivera in Preview STEM Class. Work completed here is only preview data in this browser.</p></div><a class="platform-button platform-button-secondary" href="#${ROUTES.WELCOME}">Exit Student Preview</a></aside>` : ""}
      ${studentNameplateMarkup(state.studentId, studentName, className, rawStudentName)}
      ${studentMissionRouteMarkup(routeStops)}
      ${!previewClass && state.studentId !== "student-preview-1" ? `<section class="platform-student-whiteboard-callout" data-student-whiteboard-launch hidden>
        <div><h3>Assigned Whiteboard</h3><p>The teacher has assigned you a whiteboard. Open it and follow the teacher's directions.</p></div>
        <button type="button" data-action="student-load-whiteboards">Open My Whiteboard</button>
        <div class="platform-actions" data-student-whiteboard-list></div>
        <p data-student-whiteboard-launch-status role="status"></p>
      </section>
      <dialog data-student-whiteboard-permission aria-labelledby="whiteboard-permission-title">
        <h3 id="whiteboard-permission-title">Did the teacher tell you to open this?</h3>
        <form method="dialog" class="platform-actions">
          <button value="no" autofocus>No</button><button value="yes">Yes</button>
        </form>
      </dialog>
      ${classroomWhiteboardMarkup({ student: true })}` : ""}
      ${studentBobNameMarkup(state)}
      ${(previewClass || productionIdentityConfig.enabled) && state.studentId !== "student-preview-1" ? `<details class="platform-student-recovery" data-student-recovery-setup${studentRecoverySavedOnThisBrowser(state.studentId) ? "" : " open"}>
        <summary>Set Up Sign-In Recovery</summary>
        <form data-form="save-student-recovery">
          <p>Choose an answer for each question. Your teacher can help you reset your sign-in if you forget both methods.</p>
          ${studentRecoveryQuestionsMarkup()}
          <button type="submit">Save My Answers</button>
          <p data-recovery-status role="status"></p>
        </form>
      </details>` : ""}
      <div class="platform-student-header-tools">
        ${previewClass ? "" : studentClassLimerickMarkup(state.classId)}
        <aside${classroomTools.timer ? "" : " hidden"} class="platform-student-pomodoro-status" data-student-pomodoro-status aria-live="polite">
          <span class="platform-student-pomodoro-dot" data-student-pomodoro-color="${timerPhase?.color ?? "default"}" aria-hidden="true"></span>
          <div><strong data-student-pomodoro-phase>${escapeHtml(timerPhase?.name ?? "Today’s Engineering Time")}</strong><small>Current class phase</small></div>
          <b data-student-pomodoro-time>${formatLessonTime(timerState.remainingSeconds)}</b>
        </aside>
      </div>

      ${classroomTools.backup ? backupAssignmentStudentMarkup(state) : ""}

      ${skillPassportMarkup(state)}

      <section${classroomTools.directions ? "" : " hidden"} class="platform-student-goal platform-student-zone platform-student-zone-now platform-student-trail-stop platform-student-trail-stop-left" aria-labelledby="current-goal-title">
        <p class="platform-student-section-label">Step 1</p>
        <div class="platform-student-step-heading"><img src="./assets/images/student-path/mission-briefing-brass-badge.png" alt=""><h2 id="current-goal-title">Mission Briefing</h2></div>
        ${missionSettings(state.classId).goals
          ? missionGoalsMarkup(missionSettings(state.classId).goals)
          : previewClass ? "<p>No mission goal has been shared yet.</p>" : '<div data-pb002j-current-goal><p class="platform-student-empty-state">Checking your goal…</p></div>'}
        ${classroomTools.directions ? weeklyEvidenceMarkup(state, Boolean(previewClass)) : ""}
        <div${classroomTools.reflection ? "" : " hidden"} class="platform-student-captains-log-brief" data-captains-log-obligation="${promptGate ? "due" : "clear"}">
          <strong>Captain’s Log: ${reflectionStatus.remaining} prompt${reflectionStatus.remaining === 1 ? "" : "s"} left this week</strong>
          <p>${promptGate ? captainLogObligations.choiceDue ? `Choose and finish ${captainLogObligations.choiceDue} prompt${captainLogObligations.choiceDue === 1 ? "" : "s"} today.` : "A prompt from a day you attended still needs to be finished." : reflectionStatus.remaining ? "Watch the class phase. Complete a prompt during the yellow phase or final 10 minutes." : "Your Captain’s Log is complete for this week."}</p>
          ${reflectionStatus.remaining ? `<button type="button" data-action="start-due-captains-log">Start Captain’s Log</button>` : ""}
        </div>
      </section>

      <a${showWorkshop && classroomTools.directions ? "" : " hidden"} class="platform-student-trail-arrow platform-student-trail-arrow-right" href="#student-todays-activities" aria-label="Go to Inventor’s Workshop"><span>Next: Workshop</span><b aria-hidden="true">↘</b></a>

      ${showWorkshop ? todaysLessonStudentMarkup(state.classId, state.studentId, assignedResearch, promptGate, classroomTools, stepNumber("student-todays-activities")) : ""}

      <a${showWorkshop ? "" : " hidden"} class="platform-student-trail-arrow platform-student-trail-arrow-left" href="#evidence-connections-title" aria-label="Go to Evidence Vault"><span>Next: Evidence Vault</span><b aria-hidden="true">↙</b></a>

      <section class="platform-student-show platform-student-zone platform-student-zone-tools platform-student-trail-stop platform-student-trail-stop-left${evidencePromptGate ? " is-captains-log-locked" : ""}" aria-labelledby="evidence-connections-title" data-evidence-foundation${evidencePromptGate ? " aria-disabled=\"true\"" : ""}>
        ${evidencePromptGate ? `<p class="platform-student-prompt-gate">🔒 Finish the Captain’s Log that is due before adding evidence.</p>` : ""}
        ${routeStops.length > 1 ? `<p class="platform-student-section-label">Step ${stepNumber("evidence-connections-title")}</p>` : ""}
        <div class="platform-student-step-heading"><img src="./assets/images/student-path/evidence-vault-brass-badge.png" alt=""><h2 id="evidence-connections-title">Evidence Vault</h2></div>
        <p>Add evidence.</p>
        ${previewClass ? "" : studentGoogleAssignmentsMarkup(state)}
        ${evidenceCaptureMarkup(state, Boolean(previewClass))}
        ${classroomTools.directions ? "" : weeklyEvidenceMarkup(state, Boolean(previewClass))}
      </section>

      <a${classroomTools.reflection ? "" : " hidden"} class="platform-student-trail-arrow platform-student-trail-arrow-right" href="#reflection-check-title" aria-label="Go to Captain’s Log"><span>Next: Captain’s Log</span><b aria-hidden="true">↘</b></a>

      ${classroomTools.reflection ? finishMarkup : ""}

      <aside class="platform-student-captains-log-reminder" data-student-captains-log-reminder data-captains-log-due="${promptGate ? "true" : "false"}" role="dialog" aria-labelledby="captains-log-reminder-title" hidden>
        <h2 id="captains-log-reminder-title">Captain’s Log time</h2>
        <p>${classroomTools.reflection ? reflectionStatus.remaining : 0} prompt${reflectionStatus.remaining === 1 ? " is" : "s are"} still needed this week. Start the prompt that is due.</p>
        <div><button type="button" data-action="start-due-captains-log">Start Captain’s Log</button><button type="button" data-action="dismiss-captains-log-reminder">Not yet</button></div>
      </aside>
      <aside class="platform-student-captains-log-wrap-warning" data-student-captains-log-wrap-warning role="status" hidden><strong>About 6 minutes left</strong><span>Finish your answer and Bob’s questions.</span></aside>

      <details class="platform-student-later">
        <summary>Archive Room</summary>
        <p>Calendar and saved work</p>
        ${studentTwoWeekCalendarMarkup(state, Boolean(previewClass))}
      <section class="platform-stem-work platform-student-zone platform-student-zone-work" aria-labelledby="stem-work-title">
        <div class="platform-student-section-heading">
          <p class="platform-student-section-label">Saved work</p>
          <h2 id="stem-work-title">My STEM Work</h2>
          <p>Open current or past work.</p>
        </div>
        <div class="platform-stem-work-layout">
          <section class="platform-stem-work-section platform-stem-work-current" aria-labelledby="current-work-title">
            <p class="platform-stem-work-label">Continue Current Work</p>
            <h3 id="current-work-title">Current Work</h3>
            <div class="platform-project-card-container" aria-labelledby="current-work-title">
              <p class="platform-student-empty-state">You do not have current work to continue yet.</p>
              <p>When a project is ready, you can return to it here.</p>
            </div>
          </section>
          <section class="platform-stem-work-history" aria-labelledby="work-history-title">
            <div class="platform-stem-work-history-heading">
              <p class="platform-stem-work-label">Your engineering journey</p>
              <h3 id="work-history-title">Look Back at Your Work</h3>
            </div>
            <div class="platform-stem-work-history-layout">
              <section class="platform-stem-work-section platform-stem-work-recent" aria-labelledby="recent-work-title">
                <p class="platform-stem-work-label">Recently active</p>
                <h4 id="recent-work-title">Recent Work</h4>
                <div class="platform-project-card-container" aria-labelledby="recent-work-title">
                  <p class="platform-student-empty-state">Your recent engineering work will appear here when it is available.</p>
                </div>
              </section>
              <section class="platform-stem-work-section platform-stem-work-previous" aria-labelledby="previous-work-title">
                <p class="platform-stem-work-label">Earlier projects</p>
                <h4 id="previous-work-title">Previous Work</h4>
                <div class="platform-project-card-container" aria-labelledby="previous-work-title">
                  <p class="platform-student-empty-state">Your earlier engineering work will appear here when it is available.</p>
                </div>
              </section>
            </div>
          </section>
        </div>
      </section>
      </details>
    </div>
  `, { title: "Student Home", eyebrow: "Student Dashboard", signedIn: !previewClass, preview: Boolean(previewClass) });
}

function viewForRoute(route, state) {
  switch (route) {
    case ROUTES.TEACHER_LOGIN: return teacherLoginView();
    case ROUTES.TEACHER_CREATE: return teacherCreateView();
    case ROUTES.TEACHER_RECOVERY: return teacherRecoveryView();
    case ROUTES.TEACHER_DASHBOARD: return teacherDashboardView(state);
    case ROUTES.TEACHER_CLASSES: return teacherClassesView(state);
    case ROUTES.STUDENT_ENTRY: return studentEntryView();
    case ROUTES.STUDENT_ROSTER: return studentRosterView(state);
    case ROUTES.STUDENT_IDENTIFIER: return studentIdentifierView(state);
    case ROUTES.STUDENT_DASHBOARD: return studentDashboardView(state);
    default: return welcomeView();
  }
}

function showFormError(form, message) {
  const error = form.querySelector("[data-error]");
  if (!error) return;
  error.textContent = message;
  error.hidden = false;
  error.focus?.();
}

function playTimerSound(sound, customAudio = "") {
  if (!sound || sound === "None") return;
  if (sound === "Bird Chirping") {
    try {
      const player = new Audio(BIRD_CHIRPING_SOUND_URL);
      player.volume = 0.75;
      void player.play();
    } catch { /* Visual transitions remain available without browser audio. */ }
    return;
  }
  if (sound === "Cardinal") {
    try {
      const player = new Audio(CARDINAL_SOUND_URL);
      player.volume = 0.75;
      void player.play();
    } catch { /* Visual transitions remain available without browser audio. */ }
    return;
  }
  if (sound === "Guitar Loop — Time Ending") {
    try {
      const player = new Audio(GUITAR_LOOP_SOUND_URL);
      player.volume = 0.75;
      void player.play();
    } catch { /* Visual transitions remain available without browser audio. */ }
    return;
  }
  if (sound === "Choir — Heavenly Transition") {
    try {
      const player = new Audio(CHOIR_TRANSITION_SOUND_URL);
      player.volume = 0.75;
      void player.play();
    } catch { /* Visual transitions remain available without browser audio. */ }
    return;
  }
  if (sound === "Drum Loop") {
    try {
      const player = new Audio(DRUM_LOOP_SOUND_URL);
      player.volume = 0.75;
      void player.play();
    } catch { /* Visual transitions remain available without browser audio. */ }
    return;
  }
  if (sound === "Trap Loop Drums") {
    try {
      const player = new Audio(TRAP_LOOP_DRUMS_SOUND_URL);
      player.volume = 0.75;
      void player.play();
    } catch { /* Visual transitions remain available without browser audio. */ }
    return;
  }
  if (sound === "Soft Piano") {
    try {
      const player = new Audio(SOFT_PIANO_SOUND_URL);
      player.volume = 0.75;
      void player.play();
    } catch { /* Visual transitions remain available without browser audio. */ }
    return;
  }
  if (sound === "Custom Upload" && customAudio) {
    try {
      const player = new Audio(customAudio);
      player.volume = 0.85;
      void player.play();
    } catch { /* Visual transitions remain available without browser audio. */ }
    return;
  }
}

function openStudentTimerPopout() {
  if (studentTimerPopout && !studentTimerPopout.closed) {
    studentTimerPopout.focus();
    syncStudentTimerPopout();
    return;
  }
  studentTimerPopout = window.open("", "thinkamigbob-student-timer", "popup=yes,width=460,height=540,resizable=yes");
  if (!studentTimerPopout) return;
  studentTimerPopout.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Student Timer · THINKamigBOB</title><style>
    *{box-sizing:border-box}html{color-scheme:dark;background:#142936}body{min-height:100vh;margin:0;display:grid;place-items:center;padding:clamp(8px,2.5vmin,18px);color:#fff;background:radial-gradient(circle at 50% 40%,#1f5268 0,#142936 68%);font-family:Arial,sans-serif;text-align:center;overflow:hidden}
    main{display:grid;justify-items:center;gap:clamp(5px,2vmin,14px);width:100%}p,h1{margin:0}.brand{color:#b9dce8;font-size:clamp(.72rem,2vmin,.9rem);font-weight:800;letter-spacing:.08em}.phase{font-size:clamp(1rem,4.5vmin,2.2rem)}
    .ring{position:relative;display:grid;width:min(84vw,66vh);aspect-ratio:1;place-items:center;border-radius:50%;background:#24779a;box-shadow:0 1rem 3rem #0008}
    .ring[data-active-phases="true"]{background:conic-gradient(from -90deg,#454f55 0 var(--timer-elapsed),transparent var(--timer-elapsed) 100%),conic-gradient(from -90deg,#17698e 0 var(--timer-main-start),#2d7d5b var(--timer-main-start) var(--timer-warning-start),#d4a017 var(--timer-warning-start) var(--timer-red-start),#b94a45 var(--timer-red-start) 100%)}
    .ring:before{position:absolute;inset:12%;border:2px solid #ffffff40;border-radius:50%;background:#142936;content:""}.time{position:relative;z-index:1;color:#fff;font-size:clamp(3rem,14vmin,8rem);font-weight:800;font-variant-numeric:tabular-nums}.warning{padding:.5rem .7rem;border:2px solid #c28b12;border-radius:.55rem;background:#704500d1;font-size:clamp(.75rem,2.5vmin,1rem);font-weight:800}.warning[hidden]{display:none}.resize-hint{color:#b9dce8;font-size:clamp(.65rem,1.8vmin,.8rem);font-weight:700}
  </style></head><body><main><p class="brand">THINKamigBOB</p><h1 class="phase">Today's Engineering Time</h1><div class="ring" data-active-phases="false"><output class="time">00:00</output></div><p class="warning" hidden>Five minutes until cleanup or the ending activity.</p><p class="resize-hint">Drag any corner of this window to resize the timer.</p></main></body></html>`);
  studentTimerPopout.document.close();
  syncStudentTimerPopout();
}

function syncStudentTimerPopout() {
  if (!studentTimerPopout || studentTimerPopout.closed) return;
  const state = currentScheduledLessonTimerState();
  const scheduled = classTimerSchedule.readEffective().pomodoroEnabled ? presentationTimerVisualState(state) : currentTimerVisualState(state);
  const phase = scheduled.active ? scheduled.phase : null;
  const documentRef = studentTimerPopout.document;
  const phaseName = documentRef.querySelector(".phase");
  const time = documentRef.querySelector(".time");
  const warning = documentRef.querySelector(".warning");
  const ring = documentRef.querySelector(".ring");
  if (phaseName) phaseName.textContent = phase?.name ?? "Today's Engineering Time";
  if (time) time.textContent = formatLessonTime(state.remainingSeconds);
  if (warning) warning.hidden = !scheduled.fiveMinuteWarning;
  if (ring) {
    ring.dataset.activePhases = phase ? "true" : "false";
    ring.style.setProperty("--timer-elapsed", `${scheduled.elapsedPercent ?? 0}%`);
    ring.style.setProperty("--timer-main-start", `${scheduled.mainStartPercent ?? 20}%`);
    ring.style.setProperty("--timer-warning-start", `${scheduled.warningStartPercent ?? 70}%`);
    ring.style.setProperty("--timer-red-start", `${scheduled.redStartPercent ?? 80}%`);
  }
}

function syncClassroomPresentationWindow() {
  if (!classroomPresentationWindow || classroomPresentationWindow.closed) return;
  const documentRef = classroomPresentationWindow.document;
  const timer = currentScheduledLessonTimerState();
  const visual = presentationTimerVisualState(timer);
  documentRef.querySelectorAll("[data-timer-remaining]").forEach((output) => { output.textContent = formatLessonTime(timer.remainingSeconds); });
  documentRef.querySelectorAll("[data-timer-phase-name]").forEach((label) => { label.textContent = visual.phase?.name ?? "Today's Engineering Time"; });
  documentRef.querySelectorAll("[data-timer-state]").forEach((label) => { label.textContent = timer.status; });
  documentRef.querySelectorAll("[data-timer-ring]").forEach((ring) => {
    ring.dataset.activePhases = visual.phase ? "true" : "false";
    ring.style.setProperty("--timer-elapsed", `${visual.elapsedPercent ?? 0}%`);
    ring.style.setProperty("--timer-main-start", `${visual.mainStartPercent ?? 20}%`);
    ring.style.setProperty("--timer-warning-start", `${visual.warningStartPercent ?? 70}%`);
    ring.style.setProperty("--timer-red-start", `${visual.redStartPercent ?? 80}%`);
  });
  documentRef.querySelectorAll("[data-timer-warning]").forEach((warning) => { warning.hidden = !visual.fiveMinuteWarning; });
  documentRef.querySelectorAll("[data-student-memo-text]").forEach((element) => { element.innerHTML = teacherMemo.read().text ? memoSegmentsMarkup(teacherMemo.read()) : "No message is ready yet."; });
  const memoState = teacherMemo.read();
  const selectedMode = studentDisplayMode.read({ hasMemo: Boolean(memoState.text || todaysMission.read().title) });
  const showTimer = selectedMode !== STUDENT_DISPLAY_MODES.MESSAGE;
  const showMemo = Boolean(memoState.text) && selectedMode !== STUDENT_DISPLAY_MODES.TIMER;
  const studentDisplay = documentRef.querySelector("#platform-second-window-display");
  const studentTimer = documentRef.querySelector("[data-student-engineering-time]");
  const studentMemo = documentRef.querySelector("[data-student-memo]");
  const imageSlot = documentRef.querySelector("[data-student-image-slot]");
  let studentImage = documentRef.querySelector(".platform-student-memo-image");
  if (memoState.image && !studentImage && studentMemo) {
    studentImage = documentRef.createElement("img");
    studentImage.className = "platform-student-memo-image";
    studentImage.alt = "Teacher whiteboard shared with students";
  }
  if (studentImage && memoState.image) studentImage.src = memoState.image;
  if (studentImage && !memoState.image) studentImage.remove();
  if (studentTimer) studentTimer.hidden = !showTimer;
  if (studentMemo) studentMemo.hidden = !showMemo;
  if (studentDisplay) {
    studentDisplay.classList.toggle("platform-student-display-combined", showTimer && showMemo);
    studentDisplay.classList.toggle("platform-student-display-message-only", !showTimer && showMemo);
    studentDisplay.classList.toggle("platform-student-display-timer-only", showTimer && !showMemo);
  }
  if (studentImage && studentMemo) {
    (showTimer && imageSlot ? imageSlot : studentMemo).append(studentImage);
    if (imageSlot) imageSlot.hidden = !showTimer;
  }
  const mission = todaysMission.read();
  documentRef.querySelectorAll("[data-student-mission-title]").forEach((element) => { element.textContent = mission.title; });
  documentRef.querySelectorAll("[data-student-mission-focus]").forEach((element) => { element.textContent = mission.focus; });
  const liveVoice = Number(document.querySelector("[data-voice-meter-output]")?.textContent ?? 0);
  const activity = readVoiceMeterActivity();
  const prediction = predictedLearningType(liveVoice);
  documentRef.querySelectorAll("[data-voice-meter]").forEach((meter) => { meter.style.setProperty("--voice-meter-level", `${liveVoice}%`); meter.style.setProperty("--voice-threshold", `${activity.target}%`); meter.dataset.meterState = voiceMeterState(liveVoice, activity.target); meter.querySelector("[data-voice-meter-output]")?.replaceChildren(String(liveVoice)); });
  documentRef.querySelectorAll("[data-voice-prediction]").forEach((label) => { label.textContent = `${prediction.icon} ${prediction.label}`; });
  documentRef.querySelectorAll("[data-voice-display-mode]").forEach((element) => { element.dataset.voiceDisplayMode = readVoiceMeterDisplayMode(); });
  syncPresentationTimerViewControls(documentRef);
}

function openClassroomPresentationWindow() {
  if (classroomPresentationWindow && !classroomPresentationWindow.closed) {
    classroomPresentationWindow.focus();
    syncClassroomPresentationWindow();
    return;
  }
  syncStudentDisplayPresentation();
  const source = document.querySelector("#platform-student-timer-display");
  if (!source) return;
  const classroomUrl = new URL(window.location.href);
  classroomUrl.searchParams.set("classroomDisplay", "1");
  classroomPresentationWindow = window.open(classroomUrl.href, "thinkamigbob-classroom-view");
  const status = document.querySelector("[data-classroom-window-status]");
  if (!classroomPresentationWindow) {
    if (status) status.textContent = "The Classroom Display was blocked. Allow new tabs for this platform, then try again.";
    return;
  }
  classroomPresentationWindow.addEventListener("load", () => syncClassroomPresentationWindow(), { once: true });
  if (status) status.textContent = "Classroom Display opened in a separate browser tab or window.";
  return;
  const clone = source.cloneNode(true);
  clone.hidden = false;
  clone.id = "platform-second-window-display";
  const stylesheetLinks = [...document.querySelectorAll('link[rel="stylesheet"]')]
    .map((link) => link.href)
    .filter(Boolean)
    .map((href) => `<link rel="stylesheet" href="${escapeHtml(href)}">`)
    .join("");
  classroomPresentationWindow = window.open("", "thinkamigbob-classroom-view");

  if (!classroomPresentationWindow) { if (status) status.textContent = "The Classroom Display was blocked. Allow new tabs for this platform, then try again."; return; }
  classroomPresentationWindow.document.write(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Classroom View · THINKamigBOB</title>${stylesheetLinks}<style>html,body{margin:0;min-height:100%;overflow:hidden}#platform-second-window-display{display:grid!important}</style></head><body class="platform-app"><details class="platform-classroom-window-controls" aria-label="Classroom Display window controls"><summary>Display</summary><div class="platform-classroom-window-options"><button type="button" data-action="fullscreen-classroom-display">Full Screen</button><details class="platform-classroom-split-control"><summary>Split Screen</summary><div><label>Webpage address<input type="url" data-classroom-companion-url inputmode="url" placeholder="Paste a webpage link"></label><button type="button" data-action="split-screen-classroom-display">Show Side by Side</button></div></details><span data-classroom-display-layout-status role="status"></span></div></details>${clone.outerHTML}</body></html>`);
  classroomPresentationWindow.document.close();
  const screenOptionsSummary = classroomPresentationWindow.document.querySelector(".platform-classroom-window-controls > summary");
  if (screenOptionsSummary) screenOptionsSummary.textContent = "Screen Options";
  const exitPresentationButton = classroomPresentationWindow.document.createElement("button");
  exitPresentationButton.type = "button";
  exitPresentationButton.className = "platform-classroom-exit-presentation";
  exitPresentationButton.dataset.action = "exit-classroom-fullscreen";
  exitPresentationButton.textContent = "Exit Full Screen";
  exitPresentationButton.hidden = true;
  classroomPresentationWindow.document.body.append(exitPresentationButton);
  installSmartboardToolGestures(classroomPresentationWindow.document);
  classroomPresentationWindow.document.addEventListener("change", (event) => {
    const voiceTarget = event.target.closest("[data-voice-meter-target]");
    if (!voiceTarget) return;
    const mainVoiceTarget = document.querySelector("[data-voice-meter-target]");
    if (!mainVoiceTarget) return;
    mainVoiceTarget.value = voiceTarget.value;
    mainVoiceTarget.dispatchEvent(new Event("change", { bubbles: true }));
    syncClassroomPresentationWindow();
  });
  classroomPresentationWindow.document.addEventListener("click", (event) => {
    const action = event.target.closest("[data-action]");
    if (!action) return;
    if (handleNamePickerAction(action, classroomPresentationWindow.document)) return;
    if (handleActivitySideTimerAction(action)) return;
    if (action.dataset.action === "toggle-smartboard-tool") {
      const tool = classroomPresentationWindow.document.querySelector(`[data-smartboard-tool="${action.dataset.smartboardToolName}"]`);
      if (tool) {
        tool.hidden = !tool.hidden;
        if (!tool.hidden) {
          bringSmartboardToolForward(tool);
          keepSmartboardToolsOnScreen(classroomPresentationWindow.document);
        }
      }
    }
    if (action.dataset.action === "reset-smartboard-tools") resetSmartboardToolPositions(classroomPresentationWindow.document);
    if (action.dataset.action === "fullscreen-classroom-display") void toggleClassroomDisplayFullscreen(action);
    if (action.dataset.action === "exit-classroom-fullscreen") void exitClassroomDisplayFullscreen(action.ownerDocument);
    if (action.dataset.action === "split-screen-classroom-display") {
      if (classroomPresentationWindow.document.fullscreenElement) void classroomPresentationWindow.document.exitFullscreen();
      const layoutStatus = classroomPresentationWindow.document.querySelector("[data-classroom-display-layout-status]");
      const rawAddress = classroomPresentationWindow.document.querySelector("[data-classroom-companion-url]")?.value.trim() || "";
      let webpageUrl = "";
      try {
        const candidate = new URL(/^https?:\/\//i.test(rawAddress) ? rawAddress : `https://${rawAddress}`);
        if (!['http:', 'https:'].includes(candidate.protocol)) throw new Error("Unsupported webpage address");
        webpageUrl = candidate.href;
      } catch {
        if (layoutStatus) layoutStatus.textContent = "Paste a complete webpage address first.";
        return;
      }
      if (classroomCompanionWindow && !classroomCompanionWindow.closed) classroomCompanionWindow.location.href = webpageUrl;
      else classroomCompanionWindow = classroomPresentationWindow.open(webpageUrl, "thinkamigbob-classroom-companion", "popup=yes,width=900,height=760,resizable=yes");
      if (!classroomCompanionWindow) {
        if (layoutStatus) layoutStatus.textContent = "The webpage window was blocked. Allow pop-ups, then try again.";
        return;
      }
      const displayScreen = classroomPresentationWindow.screen;
      const screenLeft = Number(displayScreen.availLeft || 0);
      const screenTop = Number(displayScreen.availTop || 0);
      const screenWidth = Number(displayScreen.availWidth || displayScreen.width || 1200);
      const screenHeight = Number(displayScreen.availHeight || displayScreen.height || 760);
      const halfWidth = Math.floor(screenWidth / 2);
      try {
        classroomPresentationWindow.moveTo(screenLeft, screenTop);
        classroomPresentationWindow.resizeTo(halfWidth, screenHeight);
        classroomCompanionWindow.moveTo(screenLeft + halfWidth, screenTop);
        classroomCompanionWindow.resizeTo(screenWidth - halfWidth, screenHeight);
        classroomCompanionWindow.focus();
        classroomPresentationWindow.focus();
        if (layoutStatus) layoutStatus.textContent = "Classroom Display and webpage are side by side.";
      } catch {
        if (layoutStatus) layoutStatus.textContent = "The webpage is open. Use the smartboard window controls to place both windows side by side.";
      }
    }
    if (action.dataset.action === "popout-smartboard-tool") openSmartboardToolPopout(action.closest("[data-smartboard-tool]"));
    if (action.dataset.action === "fullscreen-smartboard-tool") {
      const tool = action.closest("[data-smartboard-tool]");
      toggleSmartboardToolMaximized(tool);
    }
    if (action.dataset.action === "close-smartboard-tool") action.closest("[data-smartboard-tool]").hidden = true;
    if (action.dataset.action === "timer-start") lessonTimer.start();
    if (action.dataset.action === "timer-start-or-resume") lessonTimer.read().status === LESSON_TIMER_STATES.PAUSED ? lessonTimer.resume() : lessonTimer.start();
    if (action.dataset.action === "timer-pause") lessonTimer.pause();
    if (action.dataset.action === "timer-resume") lessonTimer.resume();
    if (action.dataset.action === "timer-end") lessonTimer.end();
    if (action.dataset.action === "timer-reset") lessonTimer.reset();
    if (action.dataset.action === "timer-subtract-minute") lessonTimer.subtractMinute();
    if (action.dataset.action === "timer-add-minute") lessonTimer.addMinute();
    if (action.dataset.action === "timer-view-mode") setPresentationTimerViewMode(action.dataset.timerViewMode);
    if (action.dataset.action === "stopwatch-start" && stopwatchInterval === null) stopwatchInterval = window.setInterval(() => { stopwatchSeconds += 1; document.querySelectorAll("[data-stopwatch-output]").forEach((output) => { output.textContent = formatLessonTime(stopwatchSeconds); }); classroomPresentationWindow?.document.querySelectorAll("[data-stopwatch-output]").forEach((output) => { output.textContent = formatLessonTime(stopwatchSeconds); }); }, 1000);
    if (action.dataset.action === "stopwatch-pause" && stopwatchInterval !== null) { window.clearInterval(stopwatchInterval); stopwatchInterval = null; }
    if (action.dataset.action === "stopwatch-reset") { if (stopwatchInterval !== null) window.clearInterval(stopwatchInterval); stopwatchInterval = null; stopwatchSeconds = 0; classroomPresentationWindow.document.querySelectorAll("[data-stopwatch-output]").forEach((output) => { output.textContent = formatLessonTime(0); }); }
    if (action.dataset.action === "voice-meter-start") void startVoiceMeter();
    if (action.dataset.action === "voice-meter-stop") stopVoiceMeter("Voice Meter paused.");
    if (action.dataset.action === "open-whiteboard") document.querySelector('[data-action="open-whiteboard"]')?.click();
    syncLessonTimerPresentation();
  });
  classroomPresentationWindow.document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    classroomPresentationWindow.close();
    classroomPresentationWindow = null;
    if (status) status.textContent = "Classroom Display closed.";
  });
  syncClassroomPresentationWindow();
  applyClassroomBobDisplay();
  const scheduledPost = scheduledDoNowForClass(currentDoNowClassId());
  if (scheduledPost) showDoNow(scheduledPost);
  else if (readLiveDoNow()) syncDoNowPresentation();
  classroomPresentationWindow.focus();
  if (status) status.textContent = "Classroom Display opened in a separate browser tab or window.";
}

function standaloneClassroomDisplayRequested() {
  return new URLSearchParams(window.location.search).get("classroomDisplay") === "1";
}

function enterStandaloneClassroomDisplayMode() {
  if (!standaloneClassroomDisplayRequested()) return;
  const display = document.querySelector("#platform-student-timer-display");
  if (!display) return;
  display.hidden = false;
  document.body.classList.add("platform-standalone-classroom-display");
  if (!document.querySelector(".platform-classroom-window-controls")) {
    const controls = document.createElement("div");
    controls.className = "platform-classroom-window-controls";
    controls.setAttribute("aria-label", "Classroom Display screen options");
    controls.innerHTML = '<strong>Screen Options</strong><button type="button" data-action="fullscreen-classroom-display">Full Screen</button><span data-classroom-display-layout-status role="status"></span>';
    controls.querySelector('[data-action="fullscreen-classroom-display"]').addEventListener("click", (event) => {
      event.stopPropagation();
      void toggleClassroomDisplayFullscreen(event.currentTarget);
    });
    root.append(controls);
  }
  if (!document.querySelector(".platform-classroom-bob-screen-toggle")) {
    const toggle = document.createElement("div");
    toggle.className = "platform-classroom-bob-screen-toggle";
    toggle.innerHTML = classroomBobScreenToggle("classroom");
    root.append(toggle);
  }
  if (!document.querySelector(".platform-classroom-exit-presentation")) {
    const exit = document.createElement("button");
    exit.type = "button";
    exit.className = "platform-classroom-exit-presentation";
    exit.dataset.action = "exit-classroom-fullscreen";
    exit.textContent = "Exit Full Screen";
    exit.hidden = true;
    exit.addEventListener("click", (event) => {
      event.stopPropagation();
      void exitClassroomDisplayFullscreen(event.currentTarget.ownerDocument);
    });
    root.append(exit);
  }
  installSmartboardToolPopoutButtons(document);
  syncLessonTimerPresentation();
}

function syncLessonTimerPresentation() {
  const state = currentScheduledLessonTimerState();
  const scheduled = classTimerSchedule.readEffective().pomodoroEnabled ? presentationTimerVisualState(state) : currentTimerVisualState(state);
  const phase = scheduled.active ? scheduled.phase : null;
  const presentationScheduled = presentationTimerVisualState(state);
  const presentationPhase = presentationScheduled.active ? presentationScheduled.phase : null;
  const appState = session.read();
  if (appState.role === PLATFORM_ROLES.TEACHER && state.status === LESSON_TIMER_STATES.RUNNING) {
    const classId = currentTeacherClass(appState.teacherId)?.id;
    const released = classId && (classResourceSharing.release(classId, "class-start").ok || (phase?.color && classResourceSharing.release(classId, phase.color).ok));
    if (released) {
      const region = document.querySelector("[data-class-resource-teacher]");
      if (region) region.outerHTML = classResourceTeacherMarkup(classId);
    }
  }
  const sounds = classTimerSchedule.readEffective();
  const phaseKey = phase?.key ?? null;
  if (lastTimerPhaseKey !== null && phaseKey !== lastTimerPhaseKey) {
    if (phaseKey === "warning") playTimerSound(sounds.yellowSound, sounds.yellowCustomAudio);
    if (phaseKey === "ending") playTimerSound(sounds.redSound, sounds.redCustomAudio);
  }
  if (lastTimerStatus !== null && lastTimerStatus !== LESSON_TIMER_STATES.COMPLETE && state.status === LESSON_TIMER_STATES.COMPLETE) {
    playTimerSound(sounds.endSound, sounds.endCustomAudio);
  }
  lastTimerPhaseKey = phaseKey;
  lastTimerStatus = state.status;
  document.querySelectorAll("[data-timer-remaining]").forEach((element) => {
    element.textContent = formatLessonTime(state.remainingSeconds);
    element.dataset.timerPhaseColor = phase?.color ?? "default";
  });
  document.querySelectorAll("[data-timer-phase-name]").forEach((element) => {
    element.textContent = phase?.name ?? "Today's Engineering Time";
  });
  document.querySelectorAll("[data-timer-warning]").forEach((element) => {
    element.hidden = !scheduled.fiveMinuteWarning;
  });
  document.querySelectorAll("#platform-student-timer-display [data-timer-phase-name]").forEach((element) => {
    element.textContent = presentationPhase?.name ?? "Today's Engineering Time";
  });
  document.querySelectorAll("#platform-student-timer-display [data-timer-warning]").forEach((element) => {
    element.hidden = !presentationScheduled.fiveMinuteWarning;
  });
  document.querySelectorAll("#platform-student-timer-display [data-timer-remaining]").forEach((element) => {
    element.dataset.timerPhaseColor = presentationPhase?.color ?? "default";
  });
  document.querySelectorAll("[data-timer-ring]").forEach((element) => {
    element.dataset.activePhases = presentationPhase ? "true" : "false";
    element.style.setProperty("--timer-elapsed", `${presentationScheduled.elapsedPercent ?? 0}%`);
    element.style.setProperty("--timer-main-start", `${presentationScheduled.mainStartPercent ?? 20}%`);
    element.style.setProperty("--timer-warning-start", `${presentationScheduled.warningStartPercent ?? 70}%`);
    element.style.setProperty("--timer-red-start", `${presentationScheduled.redStartPercent ?? 80}%`);
  });
  document.querySelectorAll("[data-timer-state]").forEach((element) => {
    element.textContent = state.status;
  });
  document.querySelectorAll("[data-current-plan-timer]").forEach((element) => {
    element.textContent = `${state.status} · ${formatLessonTime(state.remainingSeconds)}`;
  });
  document.querySelectorAll("[data-student-pomodoro-status]").forEach((element) => {
    const studentPhase = presentationPhase ?? phase;
    const phaseName = element.querySelector("[data-student-pomodoro-phase]");
    const phaseTime = element.querySelector("[data-student-pomodoro-time]");
    const phaseDot = element.querySelector("[data-student-pomodoro-color]");
    if (phaseName) phaseName.textContent = studentPhase?.name ?? "Today’s Engineering Time";
    if (phaseTime) phaseTime.textContent = formatLessonTime(state.remainingSeconds);
    if (phaseDot) phaseDot.dataset.studentPomodoroColor = studentPhase?.color ?? "default";
  });
  if (appState.role === PLATFORM_ROLES.STUDENT) {
    const reminder = document.querySelector("[data-student-captains-log-reminder]");
    const yellowOrFinalTen = state.status === LESSON_TIMER_STATES.RUNNING && (presentationPhase?.key === "warning" || phase?.key === "warning" || state.remainingSeconds <= 600);
    if (reminder?.dataset.captainsLogDue === "true" && yellowOrFinalTen && reminder.dataset.dismissed !== "true") reminder.hidden = false;
    const wrapWarning = document.querySelector("[data-student-captains-log-wrap-warning]");
    const logOpen = Boolean(document.querySelector(".platform-student-reflection-form[open]"));
    if (wrapWarning) wrapWarning.hidden = !(logOpen && state.status === LESSON_TIMER_STATES.RUNNING && state.remainingSeconds <= 360 && state.remainingSeconds > 0);
  }

  const controlRules = {
    "timer-start": state.status === LESSON_TIMER_STATES.READY,
    "timer-start-or-resume": state.status === LESSON_TIMER_STATES.READY || state.status === LESSON_TIMER_STATES.PAUSED,
    "timer-pause": state.status === LESSON_TIMER_STATES.RUNNING,
    "timer-resume": state.status === LESSON_TIMER_STATES.PAUSED,
    "timer-reset": state.status !== LESSON_TIMER_STATES.READY,
    "timer-end": state.status === LESSON_TIMER_STATES.RUNNING || state.status === LESSON_TIMER_STATES.PAUSED,
    "timer-subtract-minute": state.status === LESSON_TIMER_STATES.RUNNING || state.status === LESSON_TIMER_STATES.PAUSED,
    "timer-add-minute": (state.status === LESSON_TIMER_STATES.RUNNING || state.status === LESSON_TIMER_STATES.PAUSED) &&
      state.remainingSeconds <= MAX_LESSON_MINUTES * 60 - 60,
  };
  Object.entries(controlRules).forEach(([action, enabled]) => {
    document.querySelectorAll(`[data-action="${action}"]`).forEach((button) => { button.disabled = !enabled; });
    if (classroomPresentationWindow && !classroomPresentationWindow.closed) {
      classroomPresentationWindow.document.querySelectorAll(`[data-action="${action}"]`).forEach((button) => { button.disabled = !enabled; });
    }
  });

  const durationInput = document.querySelector("[data-timer-duration]");
  const durationButton = document.querySelector("[data-timer-set]");
  const durationLocked = state.status === LESSON_TIMER_STATES.RUNNING || state.status === LESSON_TIMER_STATES.PAUSED;
  if (durationInput) durationInput.disabled = durationLocked;
  if (durationButton) durationButton.disabled = durationLocked;
  syncPresentationTimerViewControls();
  syncStudentTimerPopout();
  syncClassroomPresentationWindow();
  syncActivitySideTimerPresentation();
}

function syncTeacherMemoPresentation() {
  const state = teacherMemo.read();
  const field = document.querySelector("[data-teacher-memo]");
  const count = document.querySelector("[data-teacher-memo-count]");
  const clearButton = document.querySelector('[data-action="clear-teacher-memo"]');
  const saved = document.querySelector("[data-teacher-memo-saved]");
  const editor = document.querySelector("[data-teacher-memo-editor]");
  if (field) field.value = state.text;
  if (editor) editor.innerHTML = memoSegmentsMarkup(state);
  if (count) count.textContent = String(state.text.length);
  if (clearButton) clearButton.disabled = !state.text;
  if (saved) saved.innerHTML = state.text ? memoSegmentsMarkup(state) : "No class message saved.";
  document.querySelectorAll("[data-student-memo-text]").forEach((element) => { element.innerHTML = state.text ? memoSegmentsMarkup(state) : "No message is ready yet."; });
  const studentMemo = document.querySelector("[data-student-memo]");
  let studentImage = document.querySelector(".platform-student-memo-image");
  if (state.image && !studentImage && studentMemo) {
    studentImage = document.createElement("img");
    studentImage.className = "platform-student-memo-image";
    studentImage.alt = "Teacher-added class message visual";
    studentMemo.append(studentImage);
  }
  if (studentImage && state.image) studentImage.src = state.image;
  if (studentImage && !state.image) studentImage.remove();
  document.querySelectorAll("[data-student-memo]").forEach((element) => {
    element.dataset.memoColor = state.color;
    element.dataset.memoSize = state.size;
    element.dataset.memoStyle = state.style;
  });
  syncStudentDisplayPresentation();
  updateCurrentClassPlanSummary();
}

function memoEditorSegments(editor) {
  const defaults = teacherMemo.read();
  const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
  const segments = [];
  while (walker.nextNode()) {
    const text = walker.currentNode.textContent ?? "";
    if (!text) continue;
    const format = { color: defaults.color, size: defaults.size, style: defaults.style };
    let winningPriority = -1;
    let ancestor = walker.currentNode.parentElement;
    while (ancestor && ancestor !== editor) {
      const priority = Number(ancestor.dataset.memoPriority ?? 0);
      if (priority >= winningPriority && ancestor.dataset.memoColor) {
        format.color = ancestor.dataset.memoColor;
        format.size = ancestor.dataset.memoSize ?? format.size;
        format.style = ancestor.dataset.memoStyle ?? format.style;
        winningPriority = priority;
      }
      ancestor = ancestor.parentElement;
    }
    const previous = segments.at(-1);
    if (previous && previous.color === format.color && previous.size === format.size && previous.style === format.style) previous.text += text;
    else segments.push({ text, ...format });
  }
  return segments;
}

function applyMemoFormatToSelection() {
  const editor = document.querySelector("[data-teacher-memo-editor]");
  const selection = window.getSelection();
  if (!editor) return false;
  const liveRange = selection?.rangeCount ? selection.getRangeAt(0) : null;
  const range = liveRange && !selection.isCollapsed && editor.contains(liveRange.commonAncestorContainer)
    ? liveRange
    : memoSelectionRange?.cloneRange();
  if (!range || range.collapsed) return false;
  if (!editor.contains(range.commonAncestorContainer)) return false;
  const wrapper = document.createElement("span");
  wrapper.dataset.memoColor = document.querySelector('[data-memo-format="color"]')?.value ?? "white";
  wrapper.dataset.memoSize = document.querySelector('[data-memo-format="size"]')?.value ?? "extra-large";
  wrapper.dataset.memoStyle = document.querySelector('[data-memo-format="style"]')?.value ?? "bold";
  memoFormatRevision += 1;
  wrapper.dataset.memoPriority = String(memoFormatRevision);
  wrapper.append(range.extractContents());
  range.insertNode(wrapper);
  selection.removeAllRanges();
  memoSelectionRange = null;
  const hidden = document.querySelector("[data-teacher-memo]");
  if (hidden) hidden.value = editor.innerText.slice(0, TEACHER_MEMO_MAX_CHARACTERS);
  return true;
}

function missionAvailabilityText(value) {
  return value === TODAYS_MISSION_AVAILABILITY.AVAILABLE
    ? "Available today"
    : "Not part of today's mission";
}

function missionFocusValue(form) {
  const choice = form.elements.focusChoice?.value ?? "";
  return choice === CUSTOM_MISSION_FOCUS ? (form.elements.focus?.value ?? "") : choice;
}

function syncMissionFocusChoice(form) {
  const choice = form.elements.focusChoice?.value ?? "";
  const custom = form.querySelector("[data-mission-custom-focus]");
  if (custom) custom.hidden = choice !== CUSTOM_MISSION_FOCUS;
}

function syncTodaysMissionPresentation() {
  const state = todaysMission.read();
  const hasMission = Boolean(state.title);
  const clearButton = document.querySelector('[data-action="clear-todays-mission"]');
  const saved = document.querySelector("[data-todays-mission-saved]");
  const values = {
    "[data-todays-mission-saved-title]": state.title,
    "[data-todays-mission-saved-focus]": state.focus,
    "[data-todays-mission-saved-builder]": `Builder: ${missionAvailabilityText(state.builder)}`,
    "[data-todays-mission-saved-workshop]": `Workshop: ${missionAvailabilityText(state.workshop)}`,
    "[data-student-mission-title]": state.title,
    "[data-student-mission-focus]": state.focus,
    "[data-student-mission-builder]": `Builder: ${missionAvailabilityText(state.builder)}`,
    "[data-student-mission-workshop]": `Workshop: ${missionAvailabilityText(state.workshop)}`,
  };
  if (clearButton) clearButton.disabled = !hasMission;
  if (saved) saved.hidden = !hasMission;
  Object.entries(values).forEach(([selector, text]) => {
    const element = document.querySelector(selector);
    if (element) element.textContent = hasMission ? text : "";
  });
  const studentFocus = document.querySelector("[data-student-mission-focus]");
  if (studentFocus) studentFocus.hidden = !hasMission || state.focus === state.title;
  syncStudentDisplayPresentation();
}

function syncStudentDisplayPresentation() {
  const hasMemo = Boolean(teacherMemo.read().text);
  const hasMission = Boolean(todaysMission.read().title);
  const hasMessageContent = hasMemo || hasMission;
  const selectedMode = studentDisplayMode.read({ hasMemo: hasMessageContent });
  const showTimer = selectedMode !== STUDENT_DISPLAY_MODES.MESSAGE;
  const showMemo = hasMemo && selectedMode !== STUDENT_DISPLAY_MODES.TIMER;
  const showMission = hasMission && selectedMode !== STUDENT_DISPLAY_MODES.TIMER;
  const showMessage = showMemo || showMission;
  const display = document.querySelector("#platform-student-timer-display");
  const timer = document.querySelector("[data-student-engineering-time]");
  const memo = document.querySelector("[data-student-memo]");
  const mission = document.querySelector("[data-student-mission]");
  const imageSlot = document.querySelector("[data-student-image-slot]");
  const studentImage = display?.querySelector(".platform-student-memo-image");
  if (timer) timer.hidden = !showTimer;
  if (memo) memo.hidden = !showMemo;
  if (mission) mission.hidden = !showMission;
  if (display) {
    display.classList.toggle("platform-student-display-combined", showTimer && showMessage);
    display.classList.toggle("platform-student-display-message-only", !showTimer && showMessage);
    display.classList.toggle("platform-student-display-timer-only", showTimer && !showMessage);
    display.setAttribute("aria-labelledby", showTimer
      ? "student-timer-title"
      : showMission ? "student-mission-title" : "student-message-title");
    const combined = showTimer && showMessage;
    if (studentImage && imageSlot && memo) {
      (combined ? imageSlot : memo).append(studentImage);
      imageSlot.hidden = !combined;
    } else if (imageSlot) {
      imageSlot.hidden = true;
    }
  }
  document.querySelectorAll("[data-presentation-mode]").forEach((control) => {
    control.setAttribute("aria-pressed", String(control.dataset.presentationMode === selectedMode));
    if (control.dataset.presentationMode === STUDENT_DISPLAY_MODES.MESSAGE) {
      control.disabled = !hasMessageContent;
    }
  });
  window.requestAnimationFrame(fitStudentMemoPresentation);
}

function fitStudentMemoPresentation() {
  const display = document.querySelector("#platform-student-timer-display:not([hidden])");
  const memo = display?.querySelector("[data-student-memo]:not([hidden])");
  const text = memo?.querySelector("[data-student-memo-text]");
  const image = memo?.querySelector(".platform-student-memo-image");
  if (!display || !memo || !text) return;
  const combined = display.classList.contains("platform-student-display-combined");
  memo.style.maxHeight = combined ? "38vh" : "78vh";
  if (image) image.style.maxHeight = combined ? "16vh" : "38vh";
  const textLength = text.textContent?.length ?? 0;
  let fontSize = Math.min(combined ? window.innerHeight * 0.055 : window.innerHeight * 0.11, combined ? 48 : 112);
  if (textLength > 120) fontSize *= 0.62;
  else if (textLength > 70) fontSize *= 0.76;
  text.style.fontSize = `${Math.max(20, fontSize)}px`;
  for (let attempts = 0; attempts < 24 && memo.scrollHeight > memo.clientHeight; attempts += 1) {
    fontSize -= 2;
    text.style.fontSize = `${Math.max(18, fontSize)}px`;
  }
}

function manageLessonTimerPresentation(route) {
  if (lessonTimerPresentationInterval !== null) {
    window.clearInterval(lessonTimerPresentationInterval);
    lessonTimerPresentationInterval = null;
  }
  if (route !== ROUTES.TEACHER_DASHBOARD) return;
  syncLessonTimerPresentation();
  lessonTimerPresentationInterval = window.setInterval(syncLessonTimerPresentation, 250);
}

function restoreLessonTimerDisplay(route, state) {
  const isAuthorizedTeacherDashboard = route === ROUTES.TEACHER_DASHBOARD
    && state.role === PLATFORM_ROLES.TEACHER;
  if (!isAuthorizedTeacherDashboard) {
    if (state.role !== PLATFORM_ROLES.TEACHER) storeLessonTimerDisplayOpen(false);
    return false;
  }
  if (!lessonTimerDisplayIsStoredOpen()) return false;
  const display = document.querySelector("#platform-student-timer-display");
  if (!display) return false;
  display.hidden = false;
  return true;
}

function readTimerAudioFile(file) {
  if (!file || !file.size) return Promise.resolve("");
  if (!String(file.type).startsWith("audio/")) return Promise.reject(new Error("audio-type"));
  if (file.size > 750 * 1024) return Promise.reject(new Error("audio-size"));
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(String(reader.result ?? "")), { once: true });
    reader.addEventListener("error", () => reject(new Error("audio-read")), { once: true });
    reader.readAsDataURL(file);
  });
}

async function handleSubmit(event) {
  const form = event.target.closest("form[data-form]");
  if (!form) return;
  event.preventDefault();
  const data = new FormData(form);
  if (form.dataset.form === "teacher-research-link-bank") {
    const title = String(data.get("title") || "").trim(), topic = String(data.get("topic") || "").trim(), parsed = parseTeacherAssignedResearchLinks(data.get("links")), status = form.querySelector("[data-research-bank-status]");
    if (!title) { if (status) status.textContent = "Enter a title for this link group."; return; }
    if (!parsed.ok) { if (status) status.textContent = `${parsed.reason}. Use a complete secure address beginning with https://.`; return; }
    if (!parsed.links.length) { if (status) status.textContent = "Add at least one approved link to this group."; return; }
    const groups = readTeacherResearchLinkBank();
    if (groups.length >= 24) { if (status) status.textContent = "The link bank is full. Delete an older group before adding another."; return; }
    groups.unshift({ id: `research-${Date.now()}`, title: title.slice(0, 80), topic: topic.slice(0, 140), links: parsed.links });
    writeTeacherResearchLinkBank(groups);
    render();
    return;
  }
  if (form.dataset.form === "teacher-assigned-research") {
    const state = session.read(), classId = currentTeacherClass(state.teacherId)?.id, topic = String(data.get("topic") || "").trim(), parsed = parseTeacherAssignedResearchLinks(data.get("links")), status = form.querySelector("[data-assigned-research-status]");
    if (!classId || !topic) { if (status) status.textContent = "Enter a research topic before saving."; return; }
    if (!parsed.ok) { if (status) status.textContent = `${parsed.reason}. Use a complete secure address beginning with https://.`; return; }
    if (!parsed.links.length) { if (status) status.textContent = "Add at least one approved link before saving."; return; }
    writeTeacherAssignedResearch(classId, { topic: topic.slice(0, 140), links: parsed.links });
    if (status) status.textContent = `${parsed.links.length} approved link${parsed.links.length === 1 ? "" : "s"} saved in this browser for the current class.`;
    return;
  }
  if (form.dataset.form === "classroom-tools") {
    const state = session.read();
    const current = currentTeacherClass(state.teacherId);
    if (!current || form.dataset.saving) return;
    form.dataset.saving = "true";
    const status = form.querySelector("[data-classroom-tools-status]");
    const buttons = form.querySelectorAll('button[type="submit"]');
    buttons.forEach((button) => { button.disabled = true; });
    const tools = normalizeClassroomTools(Object.fromEntries(data.getAll("tool").map((key) => [key, true])));
    const date = classroomToolsDate();
    const useDefault = event.submitter?.value === "defaults";
    const classroomTools = useDefault ? { defaults: tools, today: { date, tools } } : { today: { date, tools } };
    const allowed = new Set(teacherClassOptions(state.teacherId).map(({ id }) => id));
    const targets = [...new Set([current.id, ...data.getAll("targetClass")])].filter((id) => allowed.has(id));
    const results = await Promise.all(targets.map((id) => saveMissionSettings(id, { classroomTools }).catch(() => false)));
    if (!form.isConnected) return;
    if (results[0]) {
      render();
      const chooser = document.querySelector("#teacher-classroom-tool-choices");
      chooser.open = true;
      chooser.querySelector("[data-classroom-tools-status]").textContent = results.every(Boolean)
        ? targets.length === 1 ? "Saved for this class." : `Saved for ${targets.length} classes.`
        : `Saved for ${results.filter(Boolean).length} of ${targets.length} classes. Try again to update the others.`;
      chooser.querySelector("summary")?.focus();
      if (targets.length === 1) {
        offerActivitySharing(current.id, "Classroom tool selections", (target) => saveMissionSettings(target, { classroomTools }));
      }
    } else {
      delete form.dataset.saving;
      buttons.forEach((button) => { button.disabled = false; });
      status.textContent = results.some(Boolean) ? "Some other classes were saved. This class could not be saved. Try again." : "Couldn’t save these choices. Try again.";
    }
    return;
  }
  if (form.dataset.form === "weekly-reflection-requirement") {
    const state = session.read();
    const classId = currentTeacherClass(state.teacherId)?.id;
    const result = weeklyReflections.setRequirement(classId, Number(data.get("required")));
    const status = form.querySelector("[data-weekly-reflection-teacher-status]");
    if (status) status.textContent = result.ok ? `Saved: ${result.required} response${result.required === 1 ? "" : "s"} required this week.` : "Choose a requirement from 0 to 5.";
    return;
  }
  if (["teacher-mission-tools", "teacher-evidence-activity", "teacher-side-paths"].includes(form.dataset.form)) {
    const classId = currentTeacherClass(session.read().teacherId)?.id;
    const button = form.querySelector('[type="submit"]');
    if (button.disabled) return;
    button.disabled = true;
    const pathsForm = form.dataset.form === "teacher-side-paths";
    const patch = pathsForm ? { sidePaths: data.getAll("sidePathActivity"), sidePathsStart: data.get("startRule") }
      : form.dataset.form === "teacher-mission-tools" ? { tools: data.getAll("tool"), machinesStart: data.get("startRule") }
        : { activity: String(data.get("activity") ?? "").trim() };
    const saved = await saveMissionSettings(classId, patch);
    if (!form.isConnected) return;
    button.disabled = false;
    const status = form.querySelector("[data-mission-settings-status]");
    status.textContent = saved
      ? pathsForm ? `${patch.sidePaths.length} activities released to this class.` : "Saved for this class."
      : "Couldn’t save for this class. Try again.";
    if (saved) document.querySelector(".platform-teacher-mission-route").outerHTML = teacherMissionRouteMarkup(classId);
    if (saved && form.dataset.form !== "teacher-evidence-activity") {
      offerActivitySharing(classId, pathsForm ? "Side path selections" : "Auxiliary machine selections",
        (target) => saveMissionSettings(target, patch));
    }
    return;
  }
  if (form.dataset.form === "bob-skill-question") {
    const passport = currentSkillPassport();
    const challenge = currentBobRadiusChallenge();
    const feedback = form.querySelector("[data-bob-skill-feedback]");
    if (!passport || !challenge) return;
    const answer = String(data.get("answer") ?? "").trim();
    if (!answer || Number(answer) !== challenge.question.answer) {
      feedback.textContent = "Try again. Use the hint if you need it.";
      return;
    }
    let snapshot = "";
    if (data.has("snapshot")) {
      try { snapshot = bobRadiusSnapshot(challenge); } catch {}
    }
    const result = passport.earn(challenge.question, answer, snapshot);
    feedback.textContent = result.ok ? "Correct! Radius & Diameter stamp saved to your Skill Passport."
      : "Correct! This browser couldn’t save the stamp.";
    if (result.ok && data.has("snapshot") && !snapshot) feedback.textContent += " The shape picture couldn’t be saved.";
    const passportPanel = document.querySelector("[data-skill-passport]");
    if (result.ok && passportPanel) passportPanel.outerHTML = skillPassportMarkup(session.read());
    return;
  }
  if (form.dataset.form === "attach-lesson-assignment") {
    const classId = currentTeacherClass(session.read().teacherId)?.id;
    const panel = form.closest("[data-lesson-assignment-type]");
    const type = panel.dataset.lessonAssignmentType;
    const cardElement = panel.closest("[data-direction-card-id]");
    const card = activityDirections.read(classId).cards.find(({ id }) => id === cardElement.dataset.directionCardId);
    if (!card || form.dataset.saving) return;
    const status = form.querySelector("[data-lesson-assignment-status]");
    const classroomUrl = form.elements.classroomUrl?.value.trim() ?? "";
    const picker = form.elements.assignment;
    const removing = event.submitter?.value === "remove";
    let resource;
    if (!removing && classroomUrl) {
      if (!/^https:\/\/classroom\.google\.com\/[^\s]+$/i.test(classroomUrl)) {
        status.textContent = "Paste a link from classroom.google.com.";
        return;
      }
      resource = { mediaType: "webpage", title: "Google Classroom Assignment", url: classroomUrl };
    } else if (!removing && picker.value) {
      resource = { mediaType: "webpage", title: picker.selectedOptions[0].textContent,
        url: `./?lesson-${type}=${encodeURIComponent(picker.value)}` };
    } else if (!removing) {
      status.textContent = "Choose an assigned activity first.";
      return;
    }
    const oldLink = card.resources.find(({ url }) => lessonAssignmentReference(url)?.type === type ||
      (type === "google" && url.startsWith("https://classroom.google.com/")));
    const resources = card.resources.filter((item) => item !== oldLink);
    if (resource) resources.push(resource);
    if (resources.length > 8) { status.textContent = "A lesson step can have up to eight resources."; return; }
    form.dataset.saving = "true";
    status.textContent = "Saving activity link…";
    let result;
    try { result = await saveLessonStepToService(classId, { ...card, resources }); }
    catch { result = { ok: false }; }
    delete form.dataset.saving;
    if (!result.ok) { status.textContent = "Couldn’t save the activity link. Try again."; return; }
    activityDirections.saveCard(classId, { ...card, resources });
    updateCurrentClassPlanSummary(classId);
    if (!form.isConnected) return;
    const region = form.closest("[data-activity-directions-teacher]");
    region.outerHTML = activityDirectionsTeacherMarkup(classId);
    document.querySelector("[data-lesson-priority-status]").textContent = removing ? "Activity link removed." : "Activity link saved.";
    document.querySelector(`[data-direction-card-id="${CSS.escape(card.id)}"] [data-lesson-assignment-type="${type}"] > summary`)?.focus();
    if (resource) offerLessonStepSharing(classId, { ...card, resources });
    return;
  }
  if (form.dataset.form === "import-google-assignments") {
    const panel = form.closest("[data-teacher-google-assignments]");
    const state = googleAssignmentImports.get(panel);
    const input = String(data.get("assignmentExport") || "");
    if (state?.sending) return;
    const driveType = String(data.get("driveType") || "");
    const sheetExport = /^\s*\{/.test(input);
    const parsed = sheetExport ? matchGoogleAssignmentImport(input, state?.roster ?? [])
      : !driveType && input.includes("https://drive.google.com/open?")
        ? { error: "Choose Google Docs or Google Slides so the Drive links open in the right editor." }
        : matchDriveAssignmentPaste(input, state?.roster ?? [], driveType);
    const review = form.querySelector("[data-google-assignment-matches]");
    const send = form.querySelector('[data-action="send-google-assignment-batch"]');
    googleAssignmentImports.set(panel, { ...state, parsed, input, driveType });
    if (parsed.error) {
      review.textContent = parsed.error;
      send.hidden = true;
      return;
    }
    if (parsed.rows) {
      const selected = new Set(parsed.rows.map(({ file }) => file));
      const setAside = [...parsed.issues, ...parsed.files.filter((file) => !selected.has(file)).map((file) => ({
        name: file.name, message: file.copy ? "Extra copy" : "No unique match",
      }))];
      review.innerHTML = `<label>Assignment title<input name="driveTitle" maxlength="100" value="${escapeHtml(parsed.title)}" required></label>
        <p role="status" data-drive-match-count></p>
        <ul class="platform-drive-match-list">${parsed.rows.map(({ name, file }, rowIndex) =>
          `<li><label><strong>${escapeHtml(name)}</strong>
            <select data-drive-match="${rowIndex}"><option value="">Choose a file</option>
              ${parsed.files.map((choice, index) => `<option value="${index}"${choice === file ? " selected" : ""}>${escapeHtml(choice.name)}</option>`).join("")}
            </select></label><a data-drive-match-link target="_blank" rel="noopener noreferrer" hidden>Check file</a></li>`).join("")}</ul>
        ${setAside.length ? `<details><summary>Files set aside in the suggested matches (${setAside.length})</summary>
          <ul>${setAside.map(({ name, message }) => `<li>${escapeHtml(name)} · ${escapeHtml(message)}</li>`).join("")}</ul></details>` : ""}`;
      syncDriveAssignmentReview(form, parsed);
      return;
    }
    review.innerHTML = `<p><strong>${escapeHtml(parsed.title)}</strong> · ${parsed.matches.length} matched in this class</p>
      ${parsed.matches.length ? `<ul>${parsed.matches.map(({ name, url }) => `<li>${escapeHtml(name)} · <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">Check copy</a></li>`).join("")}</ul>` : ""}
      ${parsed.issues.length ? `<details><summary>${parsed.issues.length} rows will be skipped</summary><ul>${parsed.issues.map(({ name, message }) =>
        `<li>${escapeHtml(name || "Unnamed row")} · ${escapeHtml(message)}</li>`).join("")}</ul></details>` : ""}`;
    send.disabled = false;
    send.hidden = !parsed.matches.length;
    return;
  }
  if (form.dataset.form === "assign-google-file") {
    const panel = form.closest("[data-teacher-google-assignments]");
    const status = panel.querySelector("[data-google-assignment-status]");
    const url = googleAssignmentUrl(data.get("url"));
    if (!url) { status.textContent = "Paste the link to the student’s individual Google file."; return; }
    const button = form.querySelector('[type="submit"]');
    if (button.disabled) return;
    button.disabled = true;
    const result = await classroomLesson.saveWorkspace({
      kind: "google-assignment", classId: panel.dataset.classId,
      studentId: data.get("studentId"), title: data.get("title"), url,
    });
    if (!panel.isConnected) return;
    button.disabled = false;
    status.textContent = result.ok ? "Assignment added to that student’s dashboard."
      : result.status === 409 ? "That link is already assigned or this student is no longer in the class."
        : "The assignment couldn’t be saved.";
    if (result.ok) {
      form.elements.url.value = "";
      await loadTeacherGoogleAssignments(panel);
    }
    return;
  }
  if (form.dataset.form === "rename-evidence") {
    const state = session.read();
    const title = String(data.get("label") || "").trim();
    const { evidenceId: id, evidenceClass: classId } = form.dataset;
    const status = form.querySelector('[role="status"]');
    if (!title) { status.textContent = "Enter a label first."; return; }
    const button = form.querySelector('button[type="submit"]');
    if (button.disabled) return;
    button.disabled = true;
    const saved = classId ? (await classroomLesson.saveWorkspace({ kind: "rename-evidence", id, evidenceClassId: classId, title })).ok
      : evidenceFoundation.rename(state, id, title);
    if (!form.isConnected || evidenceAccountKey(session.read()) !== evidenceAccountKey(state)) return;
    button.disabled = false;
    if (!saved) { status.textContent = "The label couldn’t save. Try again."; return; }
    const entry = evidenceArchive.get(evidenceAccountKey(state))?.entries.find((entry) => entry.id === id && entry.classId === classId);
    if (entry) entry.title = title;
    form.closest("li").querySelector("[data-evidence-label]").textContent = title;
    status.textContent = "Label saved.";
    const gallery = document.querySelector("[data-weekly-evidence]");
    if (gallery) gallery.outerHTML = weeklyEvidenceMarkup(state);
    return;
  }
  if (form.dataset.form === "captains-log-plan") {
    const state = session.read();
    const classId = currentTeacherClass(state.teacherId)?.id;
    const promptId = String(data.get("promptId") || "custom");
    const selected = [...CAPTAINS_LOG_PRESET_PROMPTS, ...weeklyReflections.captainLogLibrary()].find((item) => item.id === promptId);
    const prompt = promptId === "custom" ? String(data.get("prompt") || "").trim() : String(selected?.prompt || data.get("prompt") || "").trim();
    const result = weeklyReflections.saveCaptainLogPlan(classId, { promptId, prompt, week: Number(data.get("week")), schedule: data.get("schedule"), required: Number(data.get("required")) });
    if (result.ok && data.get("saveToLibrary") === "on") weeklyReflections.saveCaptainLogPrompt(prompt);
    const status = form.querySelector("[data-captains-log-status]");
    if (status) status.textContent = result.ok ? `Saved: Week ${result.plan.week} · ${result.plan.schedule} · ${result.plan.required} log${result.plan.required === 1 ? "" : "s"} this week.` : "Add a prompt and choose a week, day, and number of logs.";
    if (result.ok) render();
    return;
  }
  if (form.dataset.form === "captains-log-week-plan") {
    const state = session.read(), classId = currentTeacherClass(state.teacherId)?.id, days = {};
    CAPTAINS_LOG_WEEKDAYS.forEach((day) => {
      const promptId = String(data.get(`promptId-${day}`) || "custom");
      const selected = [...CAPTAINS_LOG_PRESET_PROMPTS, ...weeklyReflections.captainLogLibrary()].find((item) => item.id === promptId);
      const prompt = promptId === "custom" ? String(data.get(`prompt-${day}`) || "").trim() : String(selected?.prompt || data.get(`prompt-${day}`) || "").trim();
      days[day] = { enabled: data.get(`enabled-${day}`) === "on", promptId: promptId === "custom" ? `custom-${data.get("week")}-${day.toLowerCase()}` : promptId, prompt, assignment: String(data.get(`assignment-${day}`) || day) };
      if (data.get(`save-${day}`) === "on") weeklyReflections.saveCaptainLogPrompt(prompt);
    });
    const requestedGoal = Number(data.get("required"));
    const result = weeklyReflections.saveCaptainLogWeekPlan(classId, { week: Number(data.get("week")), days, required: requestedGoal });
    const status = form.querySelector("[data-captains-log-status]");
    if (status) status.textContent = result.ok ? `Saved: students complete ${result.plan.required} of ${CAPTAINS_LOG_WEEKDAYS.filter((day) => days[day].enabled).length} available Captain’s Logs in Week ${result.plan.week}.` : result.reason === "goal-exceeds-prompts" ? `Add more prompts or lower the weekly goal. Students cannot complete ${requestedGoal} different logs with fewer available prompts.` : result.reason === "goal-below-assigned" ? "Raise the weekly goal or change some assigned-day prompts to student choices." : "Every selected prompt needs text.";
    if (result.ok) {
      const shared = await saveMissionSettings(classId, { plans: { [result.plan.week]: result.plan }, activeWeek: currentRotationWeek(classId) });
      if (status && !shared) status.textContent = "Saved in this browser. Sharing with students failed. Try saving again.";
      if (shared && form.isConnected && classId) document.querySelector(".platform-teacher-mission-route").outerHTML = teacherMissionRouteMarkup(classId);
    }
    return;
  }
  if (form.dataset.form === "weekly-reflection") {
    const state = session.read();
    const activityChoice = String(data.get("activityChoice") ?? "");
    if (form.dataset.coachingReady !== "true") {
      if (!form.checkValidity()) { form.reportValidity(); return; }
      const questions = captainLogCoachingQuestions({ explanation: data.get("explanation"), progress: data.get("progress"), improved: data.get("improved") }, { elapsedSeconds: Math.max(0, (Date.now() - Number(form.dataset.coachingStartedAt || Date.now())) / 1000) });
      const region = form.querySelector("[data-bob-coaching]");
      const list = form.querySelector("[data-bob-coaching-questions]");
      if (list) list.innerHTML = questions.map((item, index) => `<label data-coaching-question data-dok="${item.dok}" data-question="${escapeHtml(item.question)}"><strong>${index + 1}. ${escapeHtml(item.question)}</strong><textarea name="followUp" minlength="5" maxlength="300" required></textarea></label>`).join("");
      if (region) region.hidden = false;
      form.dataset.coachingReady = "true";
      const submitButton = form.querySelector("[data-weekly-reflection-submit]");
      if (submitButton) submitButton.textContent = "Submit Captain’s Log";
      region?.scrollIntoView({ behavior: "smooth", block: "center" });
      region?.querySelector("textarea")?.focus({ preventScroll: true });
      return;
    }
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const followUps = [...form.querySelectorAll("[data-coaching-question]")].map((label) => ({ dok: Number(label.dataset.dok), question: label.dataset.question, answer: label.querySelector("textarea")?.value }));
    const submitButton = form.querySelector("[data-weekly-reflection-submit]");
    if (submitButton?.disabled) return;
    const result = weeklyReflections.submit(state.classId, state.studentId, {
      activity: activityChoice === "__other__" ? data.get("activityOther") : activityChoice,
      promptId: data.get("promptId"),
      progress: data.get("progress"),
      explanation: data.get("explanation"),
      improved: data.get("improved"),
      badge: data.get("badge"),
      help: data.get("help"),
      helpOther: data.get("helpOther"),
      rating: data.get("rating"),
      followUps,
    });
    if (!result.ok) {
      const error = form.querySelector("[data-weekly-reflection-error]");
      if (error) { error.hidden = false; error.textContent = "Choose an answer for every question and explain your learning with at least 10 characters."; }
      return;
    }
    if (submitButton) submitButton.disabled = true;
    const response = weeklyReflections.responses(state.classId, state.studentId).at(-1);
    const plan = weeklyReflections.captainLogWeekPlan(state.classId);
    const prompt = Object.values(plan.days).find((day) => day.promptId === response.promptId)?.prompt;
    const synced = await syncMissionWork(state, {
      id: `log-${startOfLocalWeek(Date.now())}-${String(response.promptId || "prompt").replace(/[^\w-]/g, "-")}`,
      kind: "captains-log", savedAt: Date.parse(response.submittedAt), response, activity: response.activity, prompt,
    });
    if (form.isConnected) {
      if (synced) render();
      else {
        const error = form.querySelector("[data-weekly-reflection-error]");
        if (error) { error.hidden = false; error.textContent = "Your log was saved here. It will be shared when the classroom service reconnects."; }
      }
    }
    return;
  }
  if (form.dataset.form === "find-production-class") {
    const classCode = String(data.get("classCode") ?? "").trim();
    if (!classCode) return showFormError(form, "Enter the class code your teacher gave you.");
    const button = form.querySelector('button[type="submit"]');
    if (button.disabled) return;
    button.disabled = true;
    const result = await productionIdentity.studentSignInRoster(classCode);
    button.disabled = false;
    if (!form.isConnected) return;
    if (!result.ok) return showFormError(form, result.status === 429
      ? "Too many requests. Wait a minute and try again."
      : "That class couldn’t be opened. Check your class code or ask your teacher.");
    form.outerHTML = studentSignInRosterMarkup(result.value.roster, classCode);
    document.querySelector("[data-entry-student-picker]")?.focus();
    return;
  }
  if (form.dataset.form === "save-student-recovery") {
    const status = form.querySelector("[data-recovery-status]");
    const answers = recoveryAnswers(data);
    const button = form.querySelector("button");
    if (button.disabled) return;
    if (!validRecoveryAnswers(answers)) { status.textContent = "Choose all three answers."; return; }
    button.disabled = true;
    const result = await productionIdentity.studentRecovery({ answers }, "PATCH");
    button.disabled = false;
    status.textContent = result.ok ? "Your recovery answers are saved." : "Couldn’t save your answers. Try again.";
    if (result.ok) {
      try { window.localStorage.setItem(`thinkamigbob.recovery-ready.${session.read().studentId}`, "yes"); } catch {}
      form.reset();
    }
    return;
  }
  if (form.dataset.form === "production-student-entry") {
    if (data.get("mode") === "code") void submitProductionStudentEntry(form, data);
    else void submitStudentPicture(form, data);
    return;
  }
  if (form.dataset.form === "backup-assignment") {
    const classId = currentTeacherClass(session.read().teacherId)?.id;
    if (!classId || !backupAssignments.has(classId)) return;
    const title = String(data.get("title") ?? "").trim();
    const directions = String(data.get("directions") ?? "").trim();
    const url = String(data.get("url") ?? "").trim();
    const status = form.querySelector("[data-backup-status]");
    if (!title || !directions || title.length > 100 || directions.length > 2000) {
      status.textContent = "Enter an activity name and directions.";
      return;
    }
    if (url && (!/^https?:$/i.test(URL.parse(url)?.protocol ?? "") || url.length > 2000)) {
      status.textContent = "Enter a complete https:// or http:// link, or leave it blank.";
      return;
    }
    const button = form.querySelector('button[type="submit"]');
    if (button.disabled) return;
    button.disabled = true;
    const step = {
      id: backupAssignmentId(classId),
      title,
      directions,
      status: data.has("available") ? "released" : "draft",
      resources: url ? [{ type: "link", title: "Activity resource", url }] : [],
      order: 0,
    };
    try {
      const result = await classroomLesson.saveStep({ classId, step });
      if (!result.ok) {
        status.textContent = "The assignment could not be saved. Try again.";
        return;
      }
      const saved = lessonStepFromService(result.step);
      backupAssignments.set(classId, saved);
      updateCurrentClassPlanSummary(classId);
      offerActivitySharing(classId, title, async (target) => {
        const copy = await classroomLesson.saveStep({ classId: target, step: { ...step, id: backupAssignmentId(target) } });
        if (copy.ok) backupAssignments.set(target, lessonStepFromService(copy.step));
        return copy.ok;
      });
      status.textContent = saved.status === "released" ? "Saved and available to this class." : "Saved and hidden from students.";
    } catch {
      status.textContent = "The assignment could not be saved. Check your connection and try again.";
    } finally {
      button.disabled = false;
    }
    return;
  }
  if (form.dataset.form === "restore-archived-class") {
    const button = form.querySelector("button");
    if (button.disabled) return;
    button.disabled = true;
    const result = await productionIdentity.updateClassRoster(form.dataset.classId, { operation: "restore-class" });
    if (result.ok) {
      preserveCurrentClassSetup(currentTeacherClass(session.read().teacherId)?.id);
      setProductionTeacherClasses(result.value.classrooms, form.dataset.classId);
      activateClassSetup(form.dataset.classId);
      render();
    } else {
      button.disabled = false;
      form.querySelector('[role="status"]').textContent = "The class could not be restored. Try refreshing.";
    }
    return;
  }
  if (form.dataset.form === "class-roster-change") {
    const panel = form.closest("[data-class-roster]");
    const operation = event.submitter?.value || (form.dataset.studentId ? "edit" : "");
    if (!panel || !operation || panel.dataset.busy) return;
    if (operation === "remove" && !window.confirm("Remove this student from the active class roster and sign them out? You can restore their roster entry later.")) return;
    if (operation === "replace-class-code" && !window.confirm("Replace this class code? Students will need the new code the next time they sign in.")) return;
    if (operation === "set-code" && !window.confirm("Change this student’s private code? They will be signed out.")) return;
    if (operation === "offer-sign-in-choice-in-all-classes" && !window.confirm("Let students in all your active classes choose a private code or Secret Picture each time?")) return;
    if (operation === "archive-class" && !window.confirm("Archive this class and sign its students out? You can restore it later.")) return;
    if (operation === "move-student" && !data.get("destinationClassId")) {
      form.elements.destinationClassId.focus();
      return;
    }
    if (operation === "move-student" && !window.confirm("Move this student to the selected class and sign them out of the original class?")) return;
    const picture = [0, 1, 2].map((index) => data.get(`picture-${index}`));
    if (operation === "set-picture" && picture.some((value) => value === null)) {
      panel.querySelector("[data-roster-status]").textContent = "Choose a costume, pet, and place before saving.";
      return;
    }
    if (operation === "reset-code" && !window.confirm("Replace this student's private code and clear their Secret Picture? They will be signed out.")) return;
    const button = event.submitter;
    if (button) button.disabled = true;
    panel.dataset.busy = "true";
    const result = await productionIdentity.updateClassRoster(panel.dataset.classId, {
      operation,
      studentId: form.dataset.studentId,
      requestId: data.get("requestId"),
      ...(operation === "move-student" ? { destinationClassId: data.get("destinationClassId"), moveCurrentYearWork: data.has("moveCurrentYearWork") } : {}),
      ...(operation === "save-existing-class-code" ? { classCode: data.get("existingClassCode") } : {}),
      ...(operation === "set-code" ? { studentCode: data.get("newStudentCode") } : {}),
      ...(operation === "set-picture" ? { picture: picture.map(Number) } : {}),
      name: data.get("name"),
      bobName: data.get("bobName"),
      signInName: data.get("signInName"),
      pictureLoginEnabled: ["on", "picture"].includes(data.get("pictureLogin")),
      ...(operation === "settings" ? { pictureRequired: data.get("pictureLogin") === "picture" } : {}),
    });
    delete panel.dataset.busy;
    if (button) button.disabled = false;
    if (!panel.isConnected) return;
    if (!result.ok) {
      const messages = {
        "duplicate-roster-name": "That roster name or Bob Name is already used by an active student in this class.",
        "classroom-roster-full": "This class has reached its 40-student limit.",
        "invalid-roster-name": "Enter a roster name of 1–40 characters. A Bob Name is optional.",
        "duplicate-private-code": "That code is already assigned in this class.",
        "invalid-private-code": "Enter exactly three digits, such as 073.",
        "class-code-not-recognized": "That code does not match the current class code.",
        "picture-settings-invalid": "Choose a costume, pet, and place and check that Secret Picture is enabled.",
        "invalid-classroom-settings": "Enter a class name of 2–80 characters.",
        "roster-change-conflict": "The roster changed while you were working. Reopen the roster and try again.",
        "bob-name-request-changed": "This request changed or was already reviewed. Reopen the roster before trying again.",
      };
      panel.querySelector("[data-roster-status]").textContent = messages[result.reason] || "The classroom change could not be saved. Try reopening the roster.";
      return;
    }
    if (operation === "archive-class") {
      preserveCurrentClassSetup(panel.dataset.classId);
      setProductionTeacherClasses(result.value.classrooms);
      activateClassSetup(currentTeacherClass(session.read().teacherId)?.id);
      render();
      return;
    }
    const { roster, issued, assignedBobNames } = result.value;
    const current = productionTeacherClasses.find((item) => item.id === roster.classId);
    if (current) {
      current.name = roster.name;
      current.displayName = roster.name;
      current.pictureLoginEnabled = roster.pictureLoginEnabled;
      current.classCode = roster.classCode;
      document.querySelectorAll("[data-current-class-code]").forEach((element) => {
        element.outerHTML = currentClassCodeMarkup(current);
      });
      current.studentLabels = roster.students.filter((student) => student.active).map((student) => roster.signInName === "bob" ? student.bobName || student.name : student.name);
      document.querySelectorAll("[data-current-teacher-class] option").forEach((option) => {
        if (option.value === roster.classId) option.textContent = teacherClassLabel(current);
      });
    }
    const message = operation === "assign-class-bob-names"
      ? assignedBobNames ? `Assigned ${assignedBobNames} Bob ${assignedBobNames === 1 ? "Name" : "Names"}.` : "No students needed a Bob Name."
      : operation === "move-student" ? "Student moved to the selected class."
        : operation === "offer-sign-in-choice-in-all-classes" ? "Students in all your active classes can now choose a code or picture." : "Classroom changes saved.";
    panel.querySelector("[data-class-roster-content]").innerHTML = classRosterDetailsMarkup(roster, issued, message);
    return;
  }
  if (form.dataset.form === "production-classroom-setup") {
    void submitProductionClassroom(form, data);
    return;
  }
  if (form.dataset.form === "evidence-governance") {
    const result = evidenceGovernance.save({ retention: data.get("retention"), deletionAuthority: data.get("deletionAuthority"), recovery: data.get("recovery"), exportRule: data.get("exportRule") });
    const error = form.querySelector("[data-evidence-governance-error]");
    const status = form.querySelector("[data-evidence-governance-status]");
    if (!result.ok) {
      if (status) status.textContent = "";
      if (error) { error.hidden = false; error.textContent = result.reason === "storage-unavailable" ? "The draft could not be saved in this browser." : "Choose every governance safeguard before saving the draft."; }
      return;
    }
    if (error) { error.hidden = true; error.textContent = ""; }
    if (status) { status.dataset.state = "saved"; status.textContent = "Governance draft saved for this browser session. It is not an enforced policy."; }
    renderGovernanceSimulation();
    return;
  }
  if (form.dataset.form === "governance-simulation-request") {
    const result = evidenceGovernanceSimulation.submit({ evidenceId: data.get("evidenceId"), evidenceLabel: data.get("evidenceLabel"), reason: data.get("reason"), exportOffered: data.get("exportOffered") === "yes" });
    if (!result.ok) {
      const error = document.querySelector("[data-governance-simulation-error]");
      if (error) { error.hidden = false; error.textContent = result.reason === "export-required" ? "Confirm that an export was offered before submitting." : result.reason === "reason-required" ? "Add a reason for the request." : "The fictional request could not be saved in this browser."; }
      return;
    }
    renderGovernanceSimulation();
    return;
  }
  if (form.dataset.form === "governance-simulation-decision") {
    const result = evidenceGovernanceSimulation.decide({ decision: data.get("decision"), reviewer: data.get("reviewer"), note: data.get("note") });
    if (!result.ok) {
      const error = document.querySelector("[data-governance-simulation-error]");
      if (error) { error.hidden = false; error.textContent = result.reason === "reviewer-required" ? "Add a fictional reviewer label." : result.reason === "note-required" ? "Add a decision note." : "Choose Approve or Reject to complete the simulation."; }
      return;
    }
    renderGovernanceSimulation();
    return;
  }
  if (form.dataset.form === "google-connection-preview") {
    const result = googleConnectionPreview.connect({ teacherConfirmed: data.get("teacherConfirmed") === "yes", studentBoundaryConfirmed: data.get("studentBoundaryConfirmed") === "yes" });
    if (!result.ok) {
      const error = document.querySelector("[data-google-connection-preview-error]");
      if (error) { error.hidden = false; error.textContent = result.reason === "teacher-confirmation-required" ? "Confirm that the teacher authorizes the connection." : "Confirm that students will not use Google accounts or Drive permissions."; }
      return;
    }
    renderGoogleConnectionPreview();
    return;
  }
  if (form.dataset.form === "evidence-drive-setup") {
    const result = evidenceDriveSetup.prepare({ folderName: data.get("folderName"), privacyConfirmed: data.get("privacyConfirmed") === "yes" });
    const error = form.querySelector("[data-evidence-drive-error]");
    const status = form.querySelector("[data-evidence-drive-status]");
    if (!result.ok) {
      if (error) {
        error.hidden = false;
        error.textContent = result.reason === "privacy-confirmation-required" ? "Confirm the classroom privacy boundary before preparing the connection." : result.reason === "storage-unavailable" ? "Setup could not be saved in this browser." : "Enter a folder name from 3 to 80 characters.";
      }
      return;
    }
    if (error) { error.hidden = true; error.textContent = ""; }
    if (status) {
      status.dataset.state = "prepared";
      status.textContent = `Future setup prepared for “${result.value.folderName}.” Production administrator OAuth is still required.`;
    }
    return;
  }

  if (form.dataset.form === "pb002j-teacher-connect" || form.dataset.form === "pb002j-configuration") {
    void pb002jClasswide.handleSubmit(form);
    return;
  }

  if (form.dataset.form === "teacher-login") {
    const teacher = validateTeacherCredentials(data.get("email"), data.get("password"));
    if (!teacher) return showFormError(form, "The email or password is not valid for this development preview.");
    session.signInTeacher(teacher.id);
    return navigate(ROUTES.TEACHER_DASHBOARD);
  }

  if (form.dataset.form === "student-entry") {
    const classCode = String(data.get("classCode") ?? "").trim();
    if (!classCode) return showFormError(form, "Enter your class code to continue.");
    const classRecord = findClassByCode(classCode);
    if (!classRecord) return showFormError(form, "That class code could not be found. Check the code and try again.");
    session.beginStudentEntry(classRecord.id);
    return navigate(ROUTES.STUDENT_ROSTER);
  }

  if (form.dataset.form === "student-identifier") {
    const state = session.read();
    const identifier = String(data.get("identifier") ?? "").trim();
    if (!identifier) return showFormError(form, "Enter your private identifier to continue.");
    const student = validateStudentIdentifier(state.pendingClassId, state.pendingStudentId, identifier);
    if (!student) return showFormError(form, "That private identifier is not valid. Check it and try again.");
    session.signInStudent(state.pendingClassId, student.id);
    return navigate(ROUTES.STUDENT_DASHBOARD);
  }

  if (form.dataset.form === "lesson-timer-duration") {
    const result = lessonTimer.setDuration(data.get("duration"));
    const error = form.querySelector("[data-timer-error]");
    if (!result.ok) {
      if (error) {
        error.textContent = `Enter a whole number from ${MIN_LESSON_MINUTES} to ${MAX_LESSON_MINUTES} minutes.`;
        error.hidden = false;
      }
      return;
    }
    if (error) {
      error.textContent = "";
      error.hidden = true;
    }
    syncLessonTimerPresentation();
  }

  if (form.dataset.form === "class-timer-schedule") {
    const phaseNames = data.getAll("phaseName");
    const phaseStarts = data.getAll("phaseStart");
    const existingSchedule = classTimerSchedule.read();
    let customAudio;
    try {
      customAudio = {
        yellowCustomAudio: await readTimerAudioFile(data.get("yellowSoundFile")) || existingSchedule.yellowCustomAudio,
        redCustomAudio: await readTimerAudioFile(data.get("redSoundFile")) || existingSchedule.redCustomAudio,
        endCustomAudio: await readTimerAudioFile(data.get("endSoundFile")) || existingSchedule.endCustomAudio,
      };
    } catch (error) {
      const message = error.message === "audio-size" ? "Keep each custom sound at 750 KB or smaller." : "Choose a valid audio file for each custom sound.";
      const output = form.querySelector("[data-class-timer-schedule-error]");
      if (output) { output.textContent = message; output.hidden = false; }
      return;
    }
    const selectedSounds = [String(data.get("yellowSound")), String(data.get("redSound")), String(data.get("endSound"))];
    if (selectedSounds.some((sound, index) => sound === "Custom Upload" && !Object.values(customAudio)[index])) {
      const output = form.querySelector("[data-class-timer-schedule-error]");
      if (output) { output.textContent = "Upload an audio file before choosing Custom Upload."; output.hidden = false; }
      return;
    }
    const result = classTimerSchedule.save({
      enabled: data.get("enabled") === "yes",
      weekdays: data.getAll("weekdays"),
      startTime: String(data.get("startTime") ?? ""),
      durationMinutes: Number(data.get("durationMinutes")),
      timeZone: String(data.get("timeZone") ?? ""),
      yellowSound: String(data.get("yellowSound") ?? "None"),
      redSound: String(data.get("redSound") ?? "None"),
      endSound: String(data.get("endSound") ?? "None"),
      ...customAudio,
      pomodoroEnabled: data.get("pomodoroEnabled") === "yes",
      phases: [
        { name: phaseNames[0], startMinute: Number(phaseStarts[0]) },
        { name: phaseNames[1], startMinute: Number(phaseStarts[1]) },
        { name: phaseNames[2], startMinute: Number(phaseStarts[2]) },
        { name: phaseNames[3], startMinute: Number(phaseStarts[3]) },
      ],
    });
    const error = form.querySelector("[data-class-timer-schedule-error]");
    if (!result.ok) {
      if (error) {
        error.textContent = result.reason === "weekdays-required"
          ? "Choose at least one weekday when automatic timing is on."
          : result.reason === "invalid-time-zone" ? "Choose a valid time zone."
            : result.reason === "invalid-phases" ? "Use minute 0 for blue, choose green before the final five-minute gold warning, and start red before class ends."
              : "The schedule could not be saved.";
        error.hidden = false;
      }
      return;
    }
    const activeSchedule = classTimerSchedule.activeOccurrence();
    const previewIgnoresScheduleClock = session.read().teacherId === "teacher-preview-1" && !classroomDemoModeIsEnabled();
    if (activeSchedule.active && !previewIgnoresScheduleClock) {
      const timerResult = lessonTimer.startScheduled(activeSchedule.durationMinutes, activeSchedule.remainingSeconds);
      if (timerResult.ok) classTimerSchedule.markApplied(activeSchedule.occurrence);
    } else {
      lessonTimer.setDuration(result.schedule.durationMinutes);
    }
    const classId = currentTeacherClass(session.read().teacherId)?.id;
    if (classId) saveCurrentRotationWeek(classId, data.get("rotationWeek"));
    preserveCurrentClassSetup(classId);
    syncLessonTimerPresentation();
    return render();
  }

  if (form.dataset.form === "timer-today-override") {
    const durationMinutes = Number(data.get("durationMinutes"));
    const starts = data.getAll("phaseStart").map(Number);
    const base = classTimerSchedule.readEffective();
    const phases = base.phases.map((phase, index) => ({ ...phase, startMinute: index === 0 ? 0 : starts[index - 1] }));
    const result = classTimerSchedule.saveTodayOverride({ durationMinutes, phases, pomodoroEnabled: true });
    const error = form.querySelector("[data-timer-today-error]");
    if (!result.ok) {
      if (error) { error.textContent = "Use increasing phase start minutes that occur before today’s timer ends."; error.hidden = false; }
      return;
    }
    const active = classTimerSchedule.activeOccurrence();
    const current = lessonTimer.read();
    if (active.active) lessonTimer.startScheduled(active.durationMinutes, active.remainingSeconds);
    else if (current.status === LESSON_TIMER_STATES.RUNNING || current.status === LESSON_TIMER_STATES.PAUSED) {
      const elapsed = current.durationSeconds - current.remainingSeconds;
      lessonTimer.startScheduled(durationMinutes, Math.max(1, durationMinutes * 60 - elapsed));
    } else lessonTimer.setDuration(durationMinutes);
    return render();
  }

  if (form.dataset.form === "teacher-memo") {
    const editor = form.querySelector("[data-teacher-memo-editor]");
    const text = editor?.innerText.slice(0, TEACHER_MEMO_MAX_CHARACTERS) ?? data.get("memo");
    const result = teacherMemo.save(text, {
      segments: editor ? memoEditorSegments(editor) : undefined,
      image: data.get("memoImage"),
    });
    const error = form.querySelector("[data-teacher-memo-error]");
    const status = form.querySelector("[data-teacher-memo-status]");
    if (!result.ok) {
      if (status) status.textContent = "";
      if (error) {
        error.textContent = result.reason === "too-long"
          ? `Keep the class message to ${TEACHER_MEMO_MAX_CHARACTERS} characters or fewer.`
          : "Enter a class message before saving.";
        error.hidden = false;
      }
      return;
    }
    if (error) {
      error.textContent = "";
      error.hidden = true;
    }
    syncTeacherMemoPresentation();
    if (status) {
      status.dataset.state = "saved";
      status.textContent = "Saved for refresh and Student Display.";
    }
  }

  if (form.dataset.form === "todays-mission") {
    const goal = String(data.get("title") ?? "").trim();
    const result = todaysMission.save({
      title: goal,
      focus: goal,
      builder: form.elements.builder.checked ? TODAYS_MISSION_AVAILABILITY.AVAILABLE : TODAYS_MISSION_AVAILABILITY.NOT_PART,
      workshop: form.elements.workshop.checked ? TODAYS_MISSION_AVAILABILITY.AVAILABLE : TODAYS_MISSION_AVAILABILITY.NOT_PART,
    });
    const error = form.querySelector("[data-todays-mission-error]");
    const status = form.querySelector("[data-todays-mission-status]");
    const messages = {
      "missing-title": "Enter a mission title before saving.",
      "title-too-long": "Keep the mission title to 80 characters or fewer.",
      "missing-focus": "Enter a short classroom focus before saving.",
      "focus-too-long": "Keep the classroom focus to 180 characters or fewer.",
      "missing-builder": "Choose whether Builder is part of today's mission.",
      "missing-workshop": "Choose whether Workshop is part of today's mission.",
    };
    if (!result.ok) {
      if (status) status.textContent = "";
      if (error) {
        error.textContent = messages[result.reason] ?? "Today's Mission could not be saved.";
        error.hidden = false;
      }
      return;
    }
    if (error) {
      error.textContent = "";
      error.hidden = true;
    }
    const state = session.read();
    const classId = currentTeacherClass(state.teacherId)?.id;
    if (classId) weeklyReflections.recordActivity(classId, result.state.title);
    syncTodaysMissionPresentation();
    if (status) {
      status.dataset.state = "saved";
      status.textContent = "Today’s Plan is saved for this class and Student Display.";
    }
  }
}

async function submitProductionStudentEntry(form, data) {
  const classCode = String(data.get("classCode") || "").trim();
  const studentCode = String(data.get("studentCode") || "").trim();
  const studentId = data.get("studentId");
  if (!studentId || !studentCode) return showFormError(form, "Choose your name and enter your private code.");
  const button = form.querySelector('button[type="submit"]');
  if (button.disabled) return;
  button.disabled = true;
  const result = await productionIdentity.studentEntry({ classCode, studentCode, studentId });
  button.disabled = !form.elements.studentId.value;
  if (!form.isConnected || form.elements.studentId.value !== studentId) return;
  if (!result.ok) return showFormError(form, result.status === 429 ? "Too many attempts. Wait a minute and try again."
    : "Sign-in didn’t work. Check your name and code. Ask your teacher if you need a new code.");
  window.location.assign(result.value.redirect);
}

async function submitStudentPicture(form, data) {
  const mode = data.get("mode");
  const classCode = String(data.get("classCode") || "").trim();
  const studentId = data.get("studentId");
  const studentCode = String(data.get("studentCode") || "").trim();
  const fields = [0, 1, 2].map((index) => data.get(`picture-${index}`));
  if (!studentId || (mode === "setup" && !studentCode) || fields.some((value) => value === null)) {
    return showFormError(form, "Choose your name and pick a costume, a pet, and a place. For setup, enter your private code too.");
  }
  const button = form.querySelector('button[type="submit"]');
  if (button.disabled) return;
  button.disabled = true;
  const result = await productionIdentity.studentPictureEntry({ mode, classCode, studentId, studentCode: mode === "setup" ? studentCode : "", picture: fields.map(Number) });
  button.disabled = !form.elements.studentId.value;
  if (!form.isConnected || form.elements.studentId.value !== studentId) return;
  if (result.ok) {
    window.location.assign(result.value.redirect);
    return;
  }
  const message = result.status === 429 ? "Too many attempts. Wait a minute and try again."
    : result.status === 401 ? (mode === "setup" ? "Picture setup did not work. Check your code and ask whether your teacher turned it on." : "Picture sign-in did not work. Check your choices or use your private code to reset the picture.")
    : "Picture sign-in is unavailable. You can still use your private code.";
  showFormError(form, message);
}

function rosterPasteError(result) {
  if (result.reason === "name-order") return "Choose which name comes first.";
  if (result.reason === "student-count") return "Paste 1–40 students, one per line.";
  return `Check line ${result.row}. Include the student’s first and last name.`;
}

function clearGeneratedClassBobNames(event) {
  if (!event.target.matches('.platform-create-class-flow [name="rosterPaste"], .platform-create-class-flow [name="rosterOrder"]')) return;
  const form = event.target.form;
  const preview = form.querySelector("[data-new-class-bob-names]");
  preview.replaceChildren();
  preview.hidden = true;
  form.querySelector("[data-roster-paste-status]").textContent = "";
}

root.addEventListener("input", clearGeneratedClassBobNames);
root.addEventListener("change", clearGeneratedClassBobNames);

async function submitProductionClassroom(form, data) {
  const name = String(data.get("name") || "").trim();
  const formatted = formatPastedRoster(data.get("rosterPaste"), data.get("rosterOrder"));
  if (!formatted.ok) return showFormError(form, rosterPasteError(formatted));
  const editedLabels = data.getAll("generatedRosterName");
  const bobNames = data.getAll("generatedBobName").map((value) => String(value).trim());
  const parsed = parseStudentLabels((editedLabels.length ? editedLabels : formatted.labels).join("\n"));
  if (name.length < 2) return showFormError(form, "Enter a class name.");
  if (!parsed.ok) {
    const messages = { "student-count": "Enter 1–40 student labels, one per line.", "student-label-too-long": "Keep each student label to 80 characters or fewer.", "duplicate-student-label": "Two students have the same roster name. Select Create Bob Names, then add a second last-name letter or middle initial to distinguish them." };
    return showFormError(form, messages[parsed.reason]);
  }
  const signInMethod = data.get("signInMethod");
  const button = form.querySelector('button[type="submit"]');
  if (button.disabled) return;
  button.disabled = true;
  const result = await productionIdentity.createClassroom({
    name, studentLabels: parsed.labels, bobNames: bobNames.length ? bobNames : undefined, signInMethod,
  });
  button.disabled = false;
  if (!result.ok) return showFormError(form, result.reason === "duplicate-roster-name"
    ? "Each roster name and Bob Name must be unique in this class."
    : "The classroom could not be created. Check your settings and try again.");
  preserveCurrentClassSetup(currentTeacherClass(session.read().teacherId)?.id);
  oneTimeClassroomCodes = result.value.classroom;
  const { classId, name: className, students } = oneTimeClassroomCodes;
  const newClass = { classId, name: className, classCode: oneTimeClassroomCodes.classCode, studentLabels: students.map((student) => student.displayLabel) };
  setProductionTeacherClasses([newClass, ...productionTeacherClasses, ...archivedTeacherClasses], classId);
  activateClassSetup(classId);
  backupAssignments.set(classId, null);
  render();
  document.querySelector("#classroom-code-sheet-title")?.focus();
}

async function launchEvidencePilot() {
  const status = document.querySelector("[data-evidence-launch-status]");
  const keyInput = document.querySelector("[data-evidence-teacher-key]");
  evidenceTeacherRuntimeKey = keyInput?.value.trim() || evidenceTeacherRuntimeKey;
  if (status) status.textContent = "Launching the fictional evidence activity…";
  const result = await evidenceUploadClient.publishLaunch({ teacherKey: evidenceTeacherRuntimeKey, activity: currentEvidenceActivity() });
  if (keyInput) keyInput.value = "";
  if (status) status.textContent = result.ok
    ? `Launched: ${result.launch.activity}. Fictional students can now save Photo and Screenshot evidence to the pilot Drive folder.`
    : `Launch not completed (${result.reason}). Check that the local pilot service is running and paste its current teacher key.`;
}

function renderTeacherLiveEvidence() {
  const region = document.querySelector("[data-live-evidence-inbox]");
  if (region) region.outerHTML = teacherLiveEvidenceMarkup();
}

async function refreshTeacherLiveEvidence() {
  const keyInput = document.querySelector("[data-evidence-teacher-key]");
  evidenceTeacherRuntimeKey = keyInput?.value.trim() || evidenceTeacherRuntimeKey;
  teacherLiveEvidenceNotice = "Checking the protected fictional evidence inbox…";
  renderTeacherLiveEvidence();
  const result = await evidenceUploadClient.listEvidence({ teacherKey: evidenceTeacherRuntimeKey });
  if (!result.ok) {
    teacherLiveEvidenceNotice = `Live evidence unavailable (${result.reason}). Paste the current memory-only teacher key and try again.`;
    renderTeacherLiveEvidence();
    return;
  }
  teacherLiveEvidence = result.evidence;
  if (teacherLiveEvidencePreviewUrl) URL.revokeObjectURL(teacherLiveEvidencePreviewUrl);
  teacherLiveEvidencePreviewUrl = "";
  teacherLiveEvidenceSelection = teacherLiveEvidence[0]?.id || "";
  teacherLiveEvidenceNotice = teacherLiveEvidence.length
    ? `${teacherLiveEvidence.length} persistent fictional submission${teacherLiveEvidence.length === 1 ? "" : "s"} loaded from the teacher-owned Drive.`
    : "No fictional image submissions were found in the configured Drive folder.";
  renderTeacherLiveEvidence();
}

async function openTeacherLiveEvidence(evidenceId) {
  teacherLiveEvidenceSelection = evidenceId;
  if (teacherLiveEvidencePreviewUrl) URL.revokeObjectURL(teacherLiveEvidencePreviewUrl);
  teacherLiveEvidencePreviewUrl = "";
  teacherLiveEvidenceNotice = "Loading the protected visual preview…";
  renderTeacherLiveEvidence();
  const result = await evidenceUploadClient.loadEvidencePreview({ teacherKey: evidenceTeacherRuntimeKey, evidenceId });
  teacherLiveEvidenceNotice = result.ok ? "Protected fictional visual evidence loaded." : `Visual preview unavailable (${result.reason}).`;
  if (result.ok) teacherLiveEvidencePreviewUrl = URL.createObjectURL(result.blob);
  renderTeacherLiveEvidence();
  document.querySelector(".platform-live-evidence-preview")?.focus();
}

function isCameraEvidence(type) {
  return type === EVIDENCE_TYPES.PHOTO || type === EVIDENCE_TYPES.VIDEO;
}

function releaseEvidenceCamera() {
  const camera = evidenceCamera;
  evidenceCamera = null;
  if (!camera) return;
  clearTimeout(camera.timer);
  if (camera.recorder?.state === "recording") camera.recorder.stop();
  camera.stream?.getTracks().forEach((track) => track.stop());
}

function resetEvidenceDraft(type) {
  releaseEvidenceCamera();
  if (evidenceDraft?.previewUrl) URL.revokeObjectURL(evidenceDraft.previewUrl);
  evidenceDraft = type ? { type, detail: "", fileName: "", file: null, previewUrl: "", hasSelection: false } : null;
}

function stageEvidenceFile(file, type) {
  const image = file.type.startsWith("image/");
  const video = file.type.startsWith("video/");
  if (!type) type = image ? EVIDENCE_TYPES.PHOTO : video ? EVIDENCE_TYPES.VIDEO : EVIDENCE_TYPES.MORE;
  if ((type === EVIDENCE_TYPES.VIDEO && !video) || ([EVIDENCE_TYPES.PHOTO, EVIDENCE_TYPES.SCREENSHOT].includes(type) && !image)) {
    const error = document.querySelector("[data-evidence-error]");
    if (error) {
      error.hidden = false;
      error.textContent = type === EVIDENCE_TYPES.VIDEO ? "Choose a video file." : "Choose an image file.";
    }
    return;
  }
  resetEvidenceDraft(type);
  evidenceNotice = "";
  evidenceDraft.fileName = file.name;
  evidenceDraft.file = file;
  evidenceDraft.detail = `${file.name} · ${Math.max(1, Math.round(file.size / 1024))} KB`;
  evidenceDraft.previewUrl = URL.createObjectURL(file);
  evidenceDraft.hasSelection = true;
  renderEvidenceFoundation();
  document.querySelector("#evidence-capture-title")?.focus({ preventScroll: true });
}

async function openEvidenceCamera() {
  releaseEvidenceCamera();
  const panel = document.querySelector("[data-evidence-camera]");
  const draft = evidenceDraft;
  if (!panel || !draft || panel.closest('[aria-disabled="true"]')) return;
  const video = panel.querySelector("video");
  const status = panel.querySelector("[data-evidence-camera-status]");
  const capture = panel.querySelector('[data-action="evidence-camera-capture"]');
  const retry = panel.querySelector('[data-action="evidence-camera-open"]');
  const camera = { video, capture, status, draft, retry };
  evidenceCamera = camera;
  capture.hidden = true;
  retry.disabled = true;
  status.textContent = "Opening camera…";
  try {
    const recording = draft.type === EVIDENCE_TYPES.VIDEO;
    if (!navigator.mediaDevices?.getUserMedia || (recording && !window.MediaRecorder)) {
      status.textContent = recording ? "Live recording is unavailable here. Choose a video file." : "Live camera is unavailable here. Choose a photo file.";
      releaseEvidenceCamera();
      retry.disabled = false;
      return;
    }
    const videoSettings = { facingMode: { ideal: "environment" } };
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: videoSettings, audio: recording });
    } catch (error) {
      // A missing or blocked microphone should not prevent a video-only recording.
      if (!recording || evidenceCamera !== camera || !panel.isConnected ||
          !["NotAllowedError", "NotFoundError", "NotReadableError"].includes(error.name)) throw error;
      stream = await navigator.mediaDevices.getUserMedia({ video: videoSettings, audio: false });
    }
    if (evidenceCamera !== camera || !panel.isConnected || panel.closest('[aria-disabled="true"]')) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    camera.stream = stream;
    video.srcObject = stream;
    video.hidden = false;
    await video.play();
    if (evidenceCamera !== camera) return;
    status.textContent = recording
      ? stream.getAudioTracks().length ? "Record up to 30 seconds." : "Microphone unavailable. You can record up to 30 seconds without sound."
      : "Camera ready. Select Take Photo.";
    capture.hidden = false;
    retry.hidden = true;
    retry.disabled = false;
  } catch (error) {
    if (evidenceCamera !== camera) return;
    releaseEvidenceCamera();
    video.hidden = true;
    retry.hidden = false;
    retry.disabled = false;
    status.textContent = error.name === "NotAllowedError"
      ? "Camera access is blocked. Allow the camera in your browser’s site settings, then try again or choose a file."
      : "The camera couldn’t start. Open it again or choose a file.";
  }
}

function captureEvidenceMedia() {
  const camera = evidenceCamera;
  if (!camera?.stream || !camera.video.videoWidth) return;
  const { video, draft, capture, status, retry } = camera;
  if (draft.type === EVIDENCE_TYPES.PHOTO) {
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);
    canvas.toBlob((blob) => {
      if (evidenceCamera === camera && blob) stageEvidenceFile(new File([blob], `Photo-${Date.now()}.jpg`, { type: "image/jpeg" }), draft.type);
    }, "image/jpeg", 0.9);
    return;
  }

  if (camera.recorder?.state === "recording") {
    camera.recorder.stop();
    return;
  }
  try {
    const chunks = [];
    const recorder = new MediaRecorder(camera.stream);
    camera.recorder = recorder;
    recorder.addEventListener("dataavailable", (event) => { if (event.data.size) chunks.push(event.data); });
    recorder.addEventListener("stop", () => {
      if (evidenceCamera !== camera) return;
      const mime = recorder.mimeType || chunks[0]?.type || "video/webm";
      if (chunks.length) {
        const extension = mime.startsWith("video/mp4") ? "mp4" : "webm";
        stageEvidenceFile(new File(chunks, `Video-${Date.now()}.${extension}`, { type: mime }), draft.type);
      } else {
        releaseEvidenceCamera();
        capture.hidden = true;
        video.hidden = true;
        retry.hidden = false;
        status.textContent = "No video was captured. Open the camera again or choose a video file.";
      }
    }, { once: true });
    recorder.addEventListener("error", () => {
      if (evidenceCamera !== camera) return;
      releaseEvidenceCamera();
      capture.hidden = true;
      video.hidden = true;
      retry.hidden = false;
      status.textContent = "Recording stopped unexpectedly. Open the camera again or choose a video file.";
    }, { once: true });
    recorder.start();
    capture.textContent = "Stop Recording";
    status.textContent = "Recording…";
    camera.timer = setTimeout(() => {
      if (recorder.state === "recording") recorder.stop();
    }, 30000);
  } catch {
    status.textContent = "Recording could not start. Try again or choose a video file.";
  }
}

async function createEvidenceThumbnail(draft) {
  const isVideo = draft.file?.type.startsWith("video/");
  if (!isVideo && !draft.file?.type.startsWith("image/")) return "";
  const media = document.createElement(isVideo ? "video" : "img");
  const url = URL.createObjectURL(draft.file);
  try {
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error("Preview timed out")), 2500);
      media.addEventListener(isVideo ? "loadeddata" : "load", () => {
        clearTimeout(timeout);
        resolve();
      }, { once: true });
      media.addEventListener("error", () => {
        clearTimeout(timeout);
        reject(new Error("Preview unavailable"));
      }, { once: true });
      if (isVideo) {
        media.preload = "auto";
        media.muted = true;
        media.playsInline = true;
      }
      media.src = url;
    });
    const width = isVideo ? media.videoWidth : media.naturalWidth;
    const height = isVideo ? media.videoHeight : media.naturalHeight;
    if (!width || !height) return "";
    const scale = Math.min(1, 240 / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    canvas.getContext("2d").drawImage(media, 0, 0, canvas.width, canvas.height);
    const thumbnail = canvas.toDataURL("image/jpeg", 0.65);
    return thumbnail.length <= 22000 ? thumbnail : canvas.toDataURL("image/jpeg", 0.35);
  } catch {
    return "";
  } finally {
    media.removeAttribute("src");
    if (isVideo) media.load();
    URL.revokeObjectURL(url);
  }
}

async function saveEvidenceDraft() {
  const draft = evidenceDraft;
  const state = session.read();
  const activity = currentEvidenceActivity();
  const error = document.querySelector("[data-evidence-error]");
  const isLinked = [EVIDENCE_TYPES.SLIDES, EVIDENCE_TYPES.LINK].includes(draft?.type);
  const projectUrl = isLinked ? evidenceProjectUrl(document.querySelector("[data-evidence-project-url]")?.value, draft.type) : "";
  const projectTitle = document.querySelector("[data-evidence-project-title]")?.value.trim();
  const detail = isLinked ? projectUrl : draft?.type === EVIDENCE_TYPES.REFLECTION ? draft.detail : draft?.fileName;
  if (isLinked && !projectUrl) {
    if (error) { error.hidden = false; error.textContent = "Paste a valid HTTPS link to your saved project."; }
    return;
  }
  if (!draft || !String(detail || "").trim()) {
    if (error) { error.hidden = false; error.textContent = "Add evidence before saving."; }
    return;
  }
  const label = document.querySelector("[data-evidence-label-input]")?.value.trim();
  const isAttachment = draft.type === EVIDENCE_TYPES.MORE;
  const storageReady = missionWorkspaceByClass.get(state.classId)?.evidenceMediaAvailable === true;
  if (productionIdentityConfig.enabled && state.studentId !== "student-preview-1" && isAttachment && !storageReady) {
    error.hidden = false;
    error.textContent = "File storage is unavailable. Keep your file and try again later.";
    return;
  }
  const liveMedia = storageReady && (isCameraEvidence(draft.type) || isAttachment || draft.type === EVIDENCE_TYPES.SCREENSHOT) && draft.file;
  if (liveMedia) {
    const supported = draft.type !== EVIDENCE_TYPES.VIDEO ? /^(image\/(jpeg|png|webp|gif))$/ : /^(video\/(webm|mp4|quicktime))$/;
    if (!draft.file.size || draft.file.size > 40 * 1024 * 1024 || (!isAttachment && !supported.test(draft.file.type.split(";")[0]))) {
      error.hidden = false;
      error.textContent = isAttachment ? "Choose a nonempty file up to 40 MB." : "Choose a supported photo or video up to 40 MB.";
      return;
    }
    const retry = Boolean(draft.saveId);
    draft.saveId ||= `media-${crypto.randomUUID()}`;
    const title = label || draft.fileName;
    const thumbnail = await createEvidenceThumbnail(draft);
    if (evidenceDraft !== draft) return;
    const metadata = await classroomLesson.saveWorkspace({
      kind: "evidence", id: draft.saveId, title, type: draft.type, activity, fileName: draft.fileName,
      thumbnail: thumbnail?.length <= 22000 ? thumbnail : "",
    });
    const renamed = metadata.ok && (!retry || !isCameraEvidence(draft.type) || (await classroomLesson.saveWorkspace({
      kind: "rename-evidence", id: draft.saveId, evidenceClassId: state.classId, title,
    })).ok);
    const saved = renamed && await classroomLesson.saveEvidenceMedia(draft.saveId, draft.file);
    if (evidenceDraft !== draft || evidenceAccountKey(session.read()) !== evidenceAccountKey(state)) return;
    if (!saved?.ok) {
      error.hidden = false;
      error.textContent = "The file couldn’t upload. Your capture is still here. Try Save Evidence again.";
      return;
    }
    resetEvidenceDraft();
    evidenceLogOpen = true;
    evidenceNotice = "Evidence saved to your account.";
    renderEvidenceFoundation();
    await loadEvidenceArchive(state);
    return;
  }
  const thumbnailPromise = createEvidenceThumbnail(draft);
  let driveEvidence = null;
  let driveFailure = "drive-upload-not-attempted";
  const canUpload = [EVIDENCE_TYPES.PHOTO, EVIDENCE_TYPES.SCREENSHOT].includes(draft.type) && draft.file;
  if (canUpload && !productionIdentityConfig.enabled) {
    const launch = await evidenceUploadClient.currentLaunch();
    driveFailure = launch.ok ? "fictional-student-session-required" : `launch-${launch.reason}`;
    if (launch.ok && state.studentId) {
      const ticket = await evidenceUploadClient.requestTicket({ launchId: launch.launch.id, studentId: state.studentId });
      driveFailure = ticket.ok ? "upload-not-completed" : `ticket-${ticket.reason}`;
      if (ticket.ok) {
        const upload = await evidenceUploadClient.uploadImage({ ticket: ticket.ticket, file: draft.file, fileName: draft.fileName, evidenceType: draft.type });
        if (upload.ok) driveEvidence = upload.evidence;
        else driveFailure = `upload-${upload.reason}`;
      }
    }
  }
  const timelineDetail = driveEvidence ? `Teacher Drive pilot · ${driveEvidence.name}` : detail;
  const thumbnail = await thumbnailPromise;
  if (evidenceDraft !== draft) return;
  const result = evidenceFoundation.save({ type: draft.type, title: isLinked ? projectTitle || draft.type : draft.type === EVIDENCE_TYPES.REFLECTION ? "New reflection" : label || draft.fileName, activity: activity || "No activity set", detail: timelineDetail, scope: state, thumbnail });
  if (!result.ok) {
    if (error) { error.hidden = false; error.textContent = result.reason === "storage-unavailable" ? "Evidence could not be saved in this browser. Try again." : "Add evidence before saving."; }
    return;
  }
  if (draft.previewUrl) URL.revokeObjectURL(draft.previewUrl);
  evidenceDraft = null;
  evidenceNotice = driveEvidence
    ? "Evidence saved to the teacher-owned fictional pilot Drive and your timeline."
    : (canUpload ? `The Drive pilot was unavailable (${driveFailure}), so this evidence was saved only in your browser timeline.` : "Evidence saved to your pilot timeline.");
  if (productionIdentityConfig.enabled && state.studentId !== "student-preview-1") {
    const synced = await syncMissionWork(state, {
      kind: "evidence", id: result.item.id, savedAt: result.item.savedAt, title: result.item.title, activity, type: draft.type,
      detail, projectUrl, thumbnail: thumbnail?.length <= 22000 ? thumbnail : "",
    });
    if (session.read().studentId !== state.studentId || session.read().classId !== state.classId) return;
    evidenceNotice = synced ? "Evidence added to your teacher’s inbox."
      : "Saved in this browser. Sharing is pending while the classroom service is unavailable.";
  }
  renderEvidenceFoundation();
  const gallery = document.querySelector("[data-weekly-evidence]");
  if (gallery) gallery.outerHTML = weeklyEvidenceMarkup(state);
}

function updateVoiceMeterPresentation(value) {
  const threshold = readVoiceMeterActivity().target;
  const state = voiceMeterState(value, threshold);
  const now = Date.now();
  const previousBobState = voiceBobState;
  if (state !== voiceBobState && now - voiceBobStateChangedAt >= 2400) {
    voiceBobState = state;
    voiceBobStateChangedAt = now;
  }
  updateBobUnlockProgress(voiceBobState);
  const bobMessages = { green: "Bob is calm and happy.", yellow: "Bob is asking the class to quiet down.", red: "Bob is uncomfortable because the room is too loud." };
  document.querySelectorAll("[data-voice-meter]").forEach((meter) => {
    meter.style.setProperty("--voice-meter-level", `${value}%`);
    meter.dataset.meterState = state;
    const output = meter.querySelector("[data-voice-meter-output]");
    if (output) output.textContent = String(value);
  });
  document.querySelectorAll("[data-voice-bob-message]").forEach((label) => { label.textContent = voiceBobState === "green" && now < floatingBobUnlockMessageUntil ? floatingBobUnlockMessage : bobMessages[voiceBobState]; });
  document.querySelectorAll("[data-voice-bob]").forEach((bob) => { bob.dataset.meterState = voiceBobState; bob.dataset.poseUnlocked = String(voiceBobState === "green" && now < floatingBobUnlockMessageUntil); bob.setAttribute("aria-label", bobMessages[voiceBobState]); if (voiceBobState !== "green") bob.classList.remove("is-walking-out", "is-walking-in", "is-unlocked-pose"); });
  if (previousBobState !== voiceBobState && voiceBobState === "green") applyUnlockedBobPose([...document.querySelectorAll(".platform-floating-voice-bob")], Math.max(0, floatingBobLastPose));
  if (voiceBobState === "green") delete document.body.dataset.voiceFrame;
  else document.body.dataset.voiceFrame = voiceBobState;
  const prediction = predictedLearningType(value);
  document.querySelectorAll("[data-voice-prediction]").forEach((label) => { label.textContent = `${prediction.icon} ${prediction.label}`; });
}

function relocateFloatingBob() {
  const setting = readClassroomBobDisplay();
  const corners = classroomBobCorners(setting.placement);
  const bobs = [document, classroomPresentationWindow?.document].filter(Boolean).flatMap((documentRef) => [...documentRef.querySelectorAll(".platform-floating-voice-bob")]);
  const visibleBobs = bobs.filter((bob) => !bob.hidden);
  if (!visibleBobs.length || visibleBobs.some((bob) => bob.dataset.meterState !== "green" || bob.classList.contains("is-walking-out") || bob.classList.contains("is-walking-in"))) return;
  visibleBobs.forEach((bob) => { bob.classList.remove("is-unlocked-pose"); bob.classList.add("is-walking-out"); });
  window.setTimeout(() => {
    const connectedBobs = visibleBobs.filter((bob) => bob.isConnected && bob.dataset.meterState === "green");
    if (!connectedBobs.length) return;
    floatingBobCornerIndex = (floatingBobCornerIndex + 1) % corners.length;
    floatingBobIdleSet = (floatingBobIdleSet % 4) + 1;
    connectedBobs.forEach((bob) => { bob.dataset.corner = corners[floatingBobCornerIndex]; bob.dataset.idleSet = String(floatingBobIdleSet); bob.classList.remove("is-walking-out"); bob.classList.add("is-walking-in"); });
    window.setTimeout(() => { connectedBobs.forEach((bob) => bob.classList.remove("is-walking-in")); applyUnlockedBobPose(connectedBobs); }, 2800);
  }, 2800);
}

function whiteboardCanvas() {
  return document.querySelector("[data-whiteboard-canvas]");
}

function updateWhiteboardHistoryControls() {
  document.querySelectorAll('[data-action="whiteboard-undo"]').forEach((button) => { button.disabled = whiteboardUndoStack.length === 0; });
  document.querySelectorAll('[data-action="whiteboard-redo"]').forEach((button) => { button.disabled = whiteboardRedoStack.length === 0; });
}

function refreshWhiteboardLibraryOptions(selectedId = "") {
  const select = document.querySelector("[data-whiteboard-saved]");
  if (!select) return;
  const boards = readWhiteboardLibrary();
  select.innerHTML = `<option value="">Choose a saved board</option>${boards.map((board) => `<option value="${escapeHtml(board.id)}"${board.id === selectedId ? " selected" : ""}>${escapeHtml(board.title)} · ${escapeHtml(whiteboardScheduleLabel(board))}${board.studentDisplay ? " · Student Display" : ""}</option>`).join("")}`;
}

function setWhiteboardStatus(message) {
  const status = document.querySelector("[data-whiteboard-status]");
  if (status) status.textContent = message;
  const pixelStatus = document.querySelector("[data-pixel-status]");
  if (pixelStatus) pixelStatus.textContent = message;
}

function showWhiteboardBobMeasurementCoach() {
  const coach = document.querySelector("[data-whiteboard-bob-coach]");
  if (!coach) return;
  if (!coach.hidden && ["intro", "directions"].includes(coach.dataset.state)) return;
  let seen = false;
  try { seen = window.sessionStorage.getItem(WHITEBOARD_BOB_MEASUREMENT_COACH_KEY) === "seen"; } catch {}
  coach.hidden = false;
  coach.dataset.state = seen ? "collapsed" : "intro";
  coach.querySelector("[data-whiteboard-bob-intro]").hidden = seen;
  coach.querySelector("[data-whiteboard-bob-directions]").hidden = true;
  if (!seen) { try { window.sessionStorage.setItem(WHITEBOARD_BOB_MEASUREMENT_COACH_KEY, "seen"); } catch {} }
}

function setWhiteboardBobCoachState(state) {
  const coach = document.querySelector("[data-whiteboard-bob-coach]");
  if (!coach) return;
  coach.hidden = false; coach.dataset.state = state;
  coach.querySelector("[data-whiteboard-bob-intro]").hidden = state !== "intro";
  coach.querySelector("[data-whiteboard-bob-directions]").hidden = state !== "directions";
  const compareUnit = document.querySelector("[data-whiteboard-compare-unit]");
  if (compareUnit) compareUnit.dataset.bobHighlight = state === "directions" ? "true" : "false";
}

function syncWhiteboardDimensionCompareControl() {
  const control = document.querySelector("[data-whiteboard-dimension-compare]");
  if (!control) return;
  const selected = whiteboardObjects.find((object) => object.id === whiteboardSelectedObjectId);
  control.disabled = selected?.type !== "dimension";
  if (selected?.type === "dimension") control.value = selected.compareUnit ?? (selected.unit === "mm" ? "cm" : "mm");
}

function whiteboardSnapshot(canvas = whiteboardCanvas()) {
  return canvas?.toDataURL("image/png") ?? "";
}

function whiteboardStudentDisplayImage(canvas = whiteboardCanvas()) {
  if (!canvas) return "";
  const preview = document.createElement("canvas");
  const scale = Math.min(1, 1200 / canvas.width, 720 / canvas.height);
  preview.width = Math.max(1, Math.round(canvas.width * scale));
  preview.height = Math.max(1, Math.round(canvas.height * scale));
  preview.getContext("2d").drawImage(canvas, 0, 0, preview.width, preview.height);
  return preview.toDataURL("image/jpeg", 0.78);
}

async function saveWhiteboardAssignmentForClass(classId, title, snapshot) {
  const pages = structuredClone(snapshot).map(({ title, objects }) => ({ title, objects }));
  for (const [index, page] of snapshot.entries()) {
    const backgroundId = await uploadWhiteboardAssignmentImage(page.backgroundSrc, classId);
    if (backgroundId) pages[index].backgroundId = backgroundId;
    for (const object of pages[index].objects) {
      if (object.type !== "image" || !object.src) continue;
      object.mediaId = await uploadWhiteboardAssignmentImage(object.src, classId);
      delete object.src;
    }
  }
  if (new TextEncoder().encode(JSON.stringify(pages)).length > 192_000) {
    throw new Error("This assignment has too many editable objects. Try assigning fewer slides at a time.");
  }
  return classroomLesson.saveWorkspace({ kind: "whiteboard-assignments", classId, title, pages });
}

async function uploadWhiteboardAssignmentImage(source, classId) {
  if (!source) return undefined;
  if (source.startsWith("/api/classrooms/v1/evidence-media?")) {
    const query = new URL(source, location.origin).searchParams;
    if (query.get("kind") === "whiteboard-background" && query.get("classId") === classId) return query.get("id");
  }
  const embedded = /^data:(image\/(?:jpeg|png|webp|gif));base64,([a-z0-9+/=]+)$/i.exec(source);
  let image;
  if (embedded) {
    const bytes = Uint8Array.from(atob(embedded[2]), (character) => character.charCodeAt(0));
    image = new Blob([bytes], { type: embedded[1] });
  } else {
    const url = new URL(source, location.origin);
    if (url.origin !== location.origin || url.pathname !== "/api/classrooms/v1/evidence-media") {
      throw new Error("This picture is not available to save with the assignment.");
    }
    const response = await fetch(url, { credentials: "same-origin" });
    if (!response.ok) throw new Error("Could not read an assignment image.");
    image = await response.blob();
  }
  if (!["image/png", "image/jpeg"].includes(image.type)) {
    const bitmap = await createImageBitmap(image);
    try {
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      image = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    } finally { bitmap.close(); }
    if (!image) throw new Error("Could not prepare the assignment image.");
  }
  const hash = await crypto.subtle.digest("SHA-256", await image.arrayBuffer());
  const id = Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("");
  const url = "/api/classrooms/v1/evidence-media?" + new URLSearchParams({ kind: "whiteboard-background", classId, id });
  const upload = await fetch(url, { method: "PUT", credentials: "same-origin", body: image });
  if (!upload.ok) throw new Error("Could not save an assignment image. Try again.");
  return id;
}

function serializableWhiteboardObjects() {
  return whiteboardObjects.map(({ element, ...object }) => object);
}

function newWhiteboardPage(title = "") {
  return { id: globalThis.crypto?.randomUUID?.() ?? `page-${Date.now()}-${Math.random()}`, title: title || `Page ${whiteboardPages.length + 1}`, objects: [] };
}

function syncCurrentWhiteboardPage() {
  if (!whiteboardPages.length) whiteboardPages = [newWhiteboardPage("Page 1")];
  const page = whiteboardPages[whiteboardCurrentPageIndex] ?? whiteboardPages[0];
  page.objects = structuredClone(serializableWhiteboardObjects());
  const canvas = whiteboardCanvas();
  if (canvas) {
    const preview = document.createElement("canvas"); preview.width = 320; preview.height = 180;
    const context = preview.getContext("2d"); context.fillStyle = "#fff"; context.fillRect(0, 0, preview.width, preview.height); context.drawImage(canvas, 0, 0, preview.width, preview.height);
    page.thumbnail = preview.toDataURL("image/jpeg", 0.68);
  }
}

function openWhiteboardDocument(board, { savedId = "" } = {}) {
  currentSavedWhiteboardId = savedId;
  whiteboardSlideSelection.clear();
  whiteboardSlideAnchor = "";
  pushWhiteboardHistory();
  if (Array.isArray(board.pages) && board.pages.length) {
    whiteboardPages = structuredClone(board.pages).map(({ thumbnail, ...page }) => ({ ...page, id: page.id || crypto.randomUUID() }));
    whiteboardCurrentPageIndex = Math.min(Math.max(0, Number(board.currentPageIndex) || 0), whiteboardPages.length - 1);
    whiteboardObjects = structuredClone(whiteboardPages[whiteboardCurrentPageIndex].objects ?? []);
  } else {
    whiteboardObjects = Array.isArray(board.objects) && board.objects.length ? structuredClone(board.objects) : [createWhiteboardObject("image", { x: 0, y: 0, width: whiteboardCanvas().width, height: whiteboardCanvas().height, src: board.image })];
    whiteboardPages = [{ ...newWhiteboardPage("Page 1"), objects: structuredClone(whiteboardObjects) }];
    whiteboardCurrentPageIndex = 0;
  }
  whiteboardGridUnit = ["plain", "inch", "cm", "mm"].includes(board.gridUnit) ? board.gridUnit : "plain";
  whiteboardBackground = { type: "white", color1: "#ffffff", color2: "#d8edf5", imageSrc: "", element: null, ...(board.background ?? {}) };
  syncWhiteboardBackgroundFields(whiteboardBackground.type, whiteboardBackground);
  if (whiteboardBackground.imageSrc) { const backgroundImage = new Image(); backgroundImage.onload = () => { whiteboardBackground.element = backgroundImage; renderWhiteboardObjects(); }; backgroundImage.src = whiteboardBackground.imageSrc; }
  whiteboardRulerUnit = ["none", "english", "metric"].includes(board.rulerUnit) ? board.rulerUnit : "none";
  whiteboardRuler = board.ruler && typeof board.ruler === "object" ? { ...whiteboardRuler, ...board.ruler } : whiteboardRuler;
  whiteboardDrawingTitle = board.title || "Workshop Drawing";
  const gridControl = document.querySelector("[data-whiteboard-grid]"); const rulerControl = document.querySelector("[data-whiteboard-ruler]"); const rulerSides = document.querySelector("[data-whiteboard-ruler-sides]");
  if (gridControl) gridControl.value = whiteboardGridUnit; if (rulerControl) rulerControl.value = whiteboardRulerUnit; if (rulerSides) rulerSides.value = whiteboardRuler.sides;
  whiteboardSelectedObjectId = ""; renderWhiteboardPageStrip(); hydrateWhiteboardImages(() => { renderWhiteboardObjects(); saveWhiteboard(); }); renderWhiteboardObjects();
  const title = document.querySelector("[data-whiteboard-title]");
  if (title) title.value = board.title;
  const scheduleType = document.querySelector("[data-whiteboard-schedule-type]");
  const weekday = document.querySelector("[data-whiteboard-day]");
  const date = document.querySelector("[data-whiteboard-date]");
  const studentDisplay = document.querySelector("[data-whiteboard-student-display]");
  if (scheduleType) scheduleType.value = board.scheduleType === "date" ? "date" : board.scheduleType === "weekly" && board.day && board.day !== "any" ? "weekly" : "none";
  if (weekday && board.day && board.day !== "any") weekday.value = board.day;
  if (date) date.value = board.date ?? "";
  if (studentDisplay) studentDisplay.checked = board.studentDisplay === true;
  if (scheduleType) scheduleType.dispatchEvent(new Event("change", { bubbles: true }));
  saveWhiteboard();
  updateWhiteboardHistoryControls();
  setWhiteboardStatus(`Loaded “${board.title}”.`);
}

const whiteboardBackgroundImages = new Map();
const whiteboardPendingPageBackgrounds = new WeakSet();

function whiteboardPageImage(source) {
  if (!source) return Promise.resolve(null);
  if (!whiteboardBackgroundImages.has(source)) {
    if (whiteboardBackgroundImages.size >= 24) whiteboardBackgroundImages.delete(whiteboardBackgroundImages.keys().next().value);
    const image = new Image();
    image.src = source;
    const entry = { image: null, promise: null };
    entry.promise = image.decode().then(() => (entry.image = image)).catch(() => {
      whiteboardBackgroundImages.delete(source);
      return null;
    });
    whiteboardBackgroundImages.set(source, entry);
  }
  return whiteboardBackgroundImages.get(source).promise;
}

function drawFixedWhiteboardPage(context, image) {
  const scale = Math.min(900 / image.naturalWidth, 520 / image.naturalHeight);
  context.drawImage(image, 0, 0, image.naturalWidth * scale, image.naturalHeight * scale);
}

async function drawWhiteboardReviewPage(canvas, page, { detached = false, boardBackground } = {}) {
  const background = await whiteboardPageImage(page.backgroundSrc);
  const objects = (page.objects ?? []).filter((object) => object && typeof object === "object").map((object) => ({ ...object }));
  await Promise.all(objects.filter((object) => object.type === "image" &&
    (/^data:image\/(?:png|jpeg|webp|gif);base64,/i.test(object.src ?? "") || object.src?.startsWith("/api/classrooms/v1/evidence-media?kind=whiteboard-background&"))).map(async (object) => {
    const image = new Image();
    image.src = object.src;
    try { await image.decode(); object.element = image; } catch {}
  }));
  if (!detached && !canvas.isConnected) return;
  const context = canvas.getContext("2d");
  context.fillStyle = boardBackground?.type === "solid" ? boardBackground.color1 : "#ffffff";
  if (boardBackground?.type === "gradient") {
    const gradient = context.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, boardBackground.color1);
    gradient.addColorStop(1, boardBackground.color2);
    context.fillStyle = gradient;
  }
  context.fillRect(0, 0, canvas.width, canvas.height);
  if (boardBackground?.type === "image") {
    const image = await whiteboardPageImage(boardBackground.imageSrc);
    if (image) context.drawImage(image, 0, 0, canvas.width, canvas.height);
  }
  context.save();
  try {
    const board = whiteboardCanvas();
    context.scale(canvas.width / (board?.width || 900), canvas.height / (board?.height || 520));
    if (background) drawFixedWhiteboardPage(context, background);
    drawWhiteboardPageObjects(context, objects);
  } finally { context.restore(); }
}

function showWhiteboardClassReview(panel, assignmentId, { title, pages, students }) {
  const review = (panel.closest("#platform-classroom-whiteboard") ?? panel).querySelector("[data-whiteboard-review]");
  const classId = panel.dataset.classId;
  review.hidden = false;
  review.innerHTML = `<header><h3>${escapeHtml(title)} · Class Work</h3><button type="button" data-close-whiteboard-review>Close Class Work</button></header>
    <p>Use ↑ and ↓ to move between students and ← and → to move between pages. Thumbnails check for saved changes every 15 seconds.</p>
    <button type="button" data-refresh-whiteboard-review>Refresh Thumbnails</button>
    <span data-whiteboard-review-refresh-status role="status"></span>
    <div class="platform-whiteboard-class-gallery">${students.map(({ name }, row) =>
      `<div class="platform-whiteboard-class-row"><strong>${escapeHtml(name)}</strong><div>
        ${pages.map((label, column) => `<button type="button" data-review-row="${row}" data-review-column="${column}">
          <canvas width="160" height="90" aria-hidden="true" hidden></canvas>
          <span>${escapeHtml(label)}</span></button>`).join("")}
      </div></div>`).join("") || "<p>No active students in this class.</p>"}</div>
    <figure class="platform-whiteboard-review-page" hidden><figcaption aria-live="polite"></figcaption></figure>`;
  const preview = review.querySelector("figure");
  const caption = preview.querySelector("figcaption");
  const load = (studentId, pageIndex) => classroomLesson.workspace({
    kind: "whiteboard-page", classId, assignmentId, studentId, pageIndex,
  });
  const pageButton = (row, column) => review.querySelector(`[data-review-row="${row}"][data-review-column="${column}"]`);
  const visible = new Set();
  const loaded = new WeakMap();
  const loading = new WeakSet();
  const fingerprints = (roster) => new Map(roster.flatMap(({ id, saves }) => saves.map(({ pageIndex, revision, savedAt }) =>
    [JSON.stringify([id, pageIndex]), `${revision}:${savedAt}`])));
  let versions = fingerprints(students);
  let disposed = false;
  let refreshing = false;
  const refreshMessage = review.querySelector("[data-whiteboard-review-refresh-status]");
  const refreshButton = review.querySelector("[data-refresh-whiteboard-review]");
  const active = () => !disposed && review.isConnected && !review.closest("[hidden]");
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) {
        visible.add(target);
        void loadThumbnail(target);
      } else visible.delete(target);
    }
  });
  function disconnect() {
    disposed = true;
    window.clearInterval(timer);
    observer.disconnect();
    visible.clear();
  }
  async function loadThumbnail(button) {
    if (!active() || loading.has(button)) return;
    const { reviewRow, reviewColumn } = button.dataset;
    const id = students[reviewRow].id;
    const column = Number(reviewColumn);
    const key = JSON.stringify([id, column]);
    const version = versions.get(key);
    const canvas = button.querySelector("canvas");
    if (!version) { canvas.hidden = true; loaded.delete(button); return; }
    if (loaded.get(button) === version) return;
    loading.add(button);
    try {
      const result = await load(id, column);
      if (!active() || versions.get(key) !== version || !result.ok) return;
      await drawWhiteboardReviewPage(canvas, result.page);
      if (!active() || versions.get(key) !== version) return;
      loaded.set(button, version);
      canvas.hidden = false;
    } catch {
      if (!loaded.has(button)) canvas.hidden = true;
    } finally {
      loading.delete(button);
      if (active() && visible.has(button) && versions.get(key) !== version) void loadThumbnail(button);
    }
  }
  async function refreshThumbnails(manual = false) {
    if (!active()) { disconnect(); return; }
    if (refreshing || (!manual && document.hidden)) return;
    refreshing = true;
    refreshButton.disabled = true;
    if (manual) refreshMessage.textContent = "Checking for saved changes…";
    try {
      const result = await classroomLesson.workspace({ kind: "whiteboard-gallery", classId, assignmentId });
      if (!active()) return;
      if (!result.ok) {
        refreshMessage.textContent = "Could not check for updates. The last previews are still shown.";
        return;
      }
      versions = fingerprints(result.students);
      await Promise.all([...visible].map(loadThumbnail));
      if (active()) refreshMessage.textContent = manual ? "Thumbnails checked." : "";
    } finally {
      refreshing = false;
      if (active()) refreshButton.disabled = false;
    }
  }
  const timer = window.setInterval(() => void refreshThumbnails(), 15_000);
  review.querySelectorAll("[data-review-row]").forEach((button) => observer.observe(button));
  let selected = 0;
  review.onclick = async (event) => {
    if (event.target.closest("[data-close-whiteboard-review]")) {
      disconnect();
      review.hidden = true;
      if (!panel.closest("[hidden]")) panel.querySelector('[data-action="whiteboard-review-assignment"]')?.focus();
      return;
    }
    if (event.target.closest("[data-refresh-whiteboard-review]")) { await refreshThumbnails(true); return; }
    const button = event.target.closest("[data-review-row]");
    if (!button) return;
    const version = ++selected;
    const student = students[button.dataset.reviewRow];
    const pageIndex = Number(button.dataset.reviewColumn);
    preview.hidden = false;
    preview.querySelector("canvas")?.remove();
    const label = `${student.name} · Page ${pageIndex + 1} of ${pages.length}`;
    caption.textContent = `${label} · Loading…`;
    const result = await load(student.id, pageIndex);
    if (version !== selected || !caption.isConnected) return;
    if (!result.ok) { caption.textContent = `${label} · Could not load this page.`; return; }
    const canvas = document.createElement("canvas");
    canvas.width = 960; canvas.height = 540;
    preview.append(canvas);
    try {
      await drawWhiteboardReviewPage(canvas, result.page);
      if (version !== selected) return;
      caption.textContent = result.savedAt ? label : `${label} · Starter page`;
    } catch { if (version === selected) caption.textContent = `${label} · Could not draw this page.`; }
  };
  review.onkeydown = (event) => {
    const button = event.target.closest("[data-review-row]");
    if (!button) return;
    let row = Number(button.dataset.reviewRow);
    let column = Number(button.dataset.reviewColumn);
    if (event.key === "ArrowUp") { row--; column = 0; }
    else if (event.key === "ArrowDown") { row++; column = 0; }
    else if (event.key === "ArrowLeft") column--;
    else if (event.key === "ArrowRight") column++;
    else return;
    event.preventDefault();
    const next = pageButton(row, column);
    if (next) { next.focus(); next.click(); }
  };
  review.querySelector("[data-close-whiteboard-review]").focus();
  return { disconnect };
}

const whiteboardPagePreviews = new WeakMap();

function whiteboardPagePreview(page) {
  const { type, color1, color2, imageSrc } = whiteboardBackground;
  const backgroundKey = JSON.stringify([type, color1, color2, imageSrc]);
  const cached = whiteboardPagePreviews.get(page);
  if (cached?.objects === page.objects && cached.backgroundKey === backgroundKey && cached.source === page.backgroundSrc) return cached.preview;
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 180;
  const preview = drawWhiteboardReviewPage(canvas, page, { detached: true, boardBackground: { type, color1, color2, imageSrc } })
    .then(() => canvas.toDataURL("image/jpeg", 0.68)).catch(() => "");
  whiteboardPagePreviews.set(page, { objects: page.objects, backgroundKey, source: page.backgroundSrc, preview });
  return preview;
}

let whiteboardSlideSelection = new Set();
let whiteboardSlideAnchor = "";
let whiteboardSlideClipboard = [];
let whiteboardSlideDrag = false;

function selectedWhiteboardSlides() {
  const selected = whiteboardPages.filter(({ id }) => whiteboardSlideSelection.has(id));
  return selected.length ? selected : whiteboardPages.slice(whiteboardCurrentPageIndex, whiteboardCurrentPageIndex + 1);
}

function selectWhiteboardSlide(index, extend = false) {
  const page = whiteboardPages[index];
  if (!page) return;
  const anchor = whiteboardPages.findIndex(({ id }) => id === whiteboardSlideAnchor);
  if (extend) {
    const start = anchor < 0 ? whiteboardCurrentPageIndex : anchor;
    whiteboardSlideAnchor = whiteboardPages[start].id;
    whiteboardSlideSelection = new Set(whiteboardPages.slice(Math.min(start, index), Math.max(start, index) + 1).map(({ id }) => id));
  } else {
    whiteboardSlideAnchor = page.id;
    whiteboardSlideSelection = new Set([page.id]);
  }
  openWhiteboardPage(index);
  renderWhiteboardSlideSelection();
}

function renderWhiteboardSlideSelection() {
  const slideMenu = document.querySelector('[data-whiteboard-menu="slide"][open]');
  if (slideMenu) syncWhiteboardSlideCommands(slideMenu);
  const selected = new Set(selectedWhiteboardSlides().map(({ id }) => id));
  document.querySelectorAll("[data-whiteboard-slide-card]").forEach((card) => {
    card.dataset.selected = String(selected.has(card.dataset.whiteboardSlideCard));
  });
}

function finishWhiteboardSlideReorder(active) {
  whiteboardCurrentPageIndex = whiteboardPages.indexOf(active);
  saveWhiteboard();
  document.querySelector(`[data-whiteboard-page-index="${whiteboardCurrentPageIndex}"]`)?.focus();
  setWhiteboardStatus("Slide order updated.");
}

function moveWhiteboardSlidesBy(offset) {
  const selected = selectedWhiteboardSlides();
  const active = whiteboardPages[whiteboardCurrentPageIndex];
  const first = whiteboardPages.indexOf(selected[0]), last = whiteboardPages.indexOf(selected.at(-1));
  if (offset < 0 ? first === 0 : last === whiteboardPages.length - 1) return;
  moveWhiteboardSlidesTo(offset < 0 ? first - 1 : last + 2);
}

function moveWhiteboardSlidesTo(target) {
  const active = whiteboardPages[whiteboardCurrentPageIndex];
  const selected = new Set(selectedWhiteboardSlides());
  syncCurrentWhiteboardPage();
  const insertion = whiteboardPages.slice(0, target).filter((page) => !selected.has(page)).length;
  const rest = whiteboardPages.filter((page) => !selected.has(page));
  rest.splice(insertion, 0, ...selected);
  whiteboardPages = rest;
  finishWhiteboardSlideReorder(active);
}

function cloneWhiteboardSlides(pages, duplicate = false) {
  return pages.map((page) => ({ ...structuredClone(page), id: newWhiteboardPage().id,
    title: duplicate ? `${page.title} copy`.slice(0, 40) : page.title }));
}

function insertWhiteboardSlides(pages, duplicate = false) {
  if (!pages.length) return;
  syncCurrentWhiteboardPage();
  const index = whiteboardPages.indexOf(selectedWhiteboardSlides().at(-1)) + 1;
  const copies = cloneWhiteboardSlides(pages, duplicate);
  whiteboardPages.splice(index, 0, ...copies);
  whiteboardSlideAnchor = copies[0].id;
  whiteboardSlideSelection = new Set(copies.map(({ id }) => id));
  openWhiteboardPage(index, { save: false });
  document.querySelector(`[data-whiteboard-page-index="${index}"]`)?.focus();
}

function copySlidesToBlankWhiteboard(pages) {
  const library = readWhiteboardLibrary();
  if (library.length >= 12) { setWhiteboardStatus("Save space in your board library before copying slides to a blank whiteboard."); return; }
  const { type, color1, color2, imageSrc } = whiteboardBackground;
  const background = { type, color1, color2, imageSrc };
  const original = {
    id: newWhiteboardPage().id, title: whiteboardDrawingTitle || "Whiteboard",
    classId: document.querySelector("[data-whiteboard-class]")?.value ?? "all",
    image: whiteboardSnapshot(), savedAt: Date.now(), background,
    pages: structuredClone(whiteboardPages), currentPageIndex: whiteboardCurrentPageIndex,
    gridUnit: whiteboardGridUnit, rulerUnit: whiteboardRulerUnit, ruler: structuredClone(whiteboardRuler),
  };
  if (!writeWhiteboardLibrary([original, ...library])) { setWhiteboardStatus("The current board is too large to save. Your board is still open."); return; }
  const copies = cloneWhiteboardSlides(pages);
  openWhiteboardDocument({ title: "Copied slides", pages: copies, gridUnit: whiteboardGridUnit, background });
  refreshWhiteboardLibraryOptions(original.id);
  setWhiteboardStatus("Slides copied to a blank board. The original is in Saved boards.");
}

async function exportWhiteboardSlides(operation, pages) {
  const printing = operation.startsWith("print-");
  const printWindow = printing ? window.open("", "_blank") : null;
  if (printing && !printWindow) { setWhiteboardStatus("Allow a print window to open and try again."); return; }
  try {
    if (printWindow) {
      printWindow.opener = null;
      printWindow.document.title = "Whiteboard slides";
      printWindow.document.body.textContent = "Preparing slides for print…";
    }
    const gif = operation === "gif";
    const background = { ...whiteboardBackground };
    const ratio = (whiteboardCanvas()?.width || 900) / (whiteboardCanvas()?.height || 520);
    const width = gif ? 480 : 1200, height = Math.max(1, Math.round(width / ratio));
    const slides = [];
    for (const page of pages) {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      await drawWhiteboardReviewPage(canvas, page, { detached: true, boardBackground: background });
      slides.push(gif ? canvas.getContext("2d").getImageData(0, 0, width, height).data : canvas);
    }
    if (printWindow) {
      const perPage = Number(operation.split("-")[1]);
      const doc = printWindow.document;
      const style = doc.createElement("style");
      style.textContent = `@page{size:landscape;margin:10mm} body{margin:0}.sheet{height:175mm;display:grid;gap:3mm;grid-template-columns:repeat(${perPage === 4 ? 2 : 1},minmax(0,1fr));grid-template-rows:repeat(${perPage === 1 ? 1 : 2},minmax(0,1fr));break-after:page}.sheet:last-child{break-after:auto}img{width:100%;height:100%;object-fit:contain}`;
      doc.head.append(style);
      doc.body.replaceChildren();
      const images = [];
      for (let index = 0; index < slides.length; index += perPage) {
        const sheet = doc.createElement("section");
        sheet.className = "sheet";
        doc.body.append(sheet);
        for (const canvas of slides.slice(index, index + perPage)) {
          const image = doc.createElement("img");
          image.src = canvas.toDataURL("image/jpeg", .94);
          sheet.append(image);
          images.push(image.decode());
        }
      }
      await Promise.all(images);
      printWindow.focus();
      printWindow.print();
      return;
    }
    const filename = (whiteboardDrawingTitle || "whiteboard").replace(/[^\w -]/g, "").trim() || "whiteboard";
    if (operation === "pdf") {
      const blob = whiteboardSlidesPdf(slides.map((canvas) => ({ width, height, data: canvas.toDataURL("image/jpeg", .94) })));
      downloadPixelStudio(URL.createObjectURL(blob), `${filename}.pdf`);
    } else if (gif) {
      downloadPixelStudio(URL.createObjectURL(whiteboardSlidesGif(slides, width, height)), `${filename}.gif`);
    } else {
      // Multiple selected slides appear in a single PNG contact sheet.
      const columns = slides.length > 1 ? 2 : 1;
      const rows = Math.ceil(slides.length / columns);
      const scale = Math.min(1, 8192 / (rows * height));
      const tileWidth = Math.max(1, Math.floor(width * scale)), tileHeight = Math.max(1, Math.floor(height * scale));
      const output = document.createElement("canvas");
      output.width = columns * tileWidth;
      output.height = rows * tileHeight;
      const context = output.getContext("2d");
      context.fillStyle = "#fff";
      context.fillRect(0, 0, output.width, output.height);
      slides.forEach((slide, index) => context.drawImage(slide, (index % columns) * tileWidth, Math.floor(index / columns) * tileHeight, tileWidth, tileHeight));
      downloadWhiteboardImage(output.toDataURL("image/png"), `${filename}.png`);
    }
    setWhiteboardStatus(`${pages.length} slide${pages.length === 1 ? "" : "s"} exported.`);
  } catch {
    printWindow?.close();
    setWhiteboardStatus("Couldn’t prepare these slides. Try selecting fewer slides.");
  }
}

function syncWhiteboardSlideCommands(menu) {
  menu.querySelector('[data-slide-operation="gif"]').disabled = selectedWhiteboardSlides().length < 2;
  const paste = menu.querySelector('[data-slide-operation="paste"]');
  if (paste) paste.disabled = !whiteboardSlideClipboard.length;
}

function showWhiteboardSlideMenu(x, y) {
  const menu = document.querySelector("[data-whiteboard-slide-menu]");
  const teacher = !menu.closest("[data-student-whiteboard]");
  menu.querySelectorAll("[data-teacher-slide-action]").forEach((button) => { button.hidden = !teacher; });
  syncWhiteboardSlideCommands(menu);
  menu.hidden = false;
  menu.style.left = `${Math.max(8, Math.min(x, window.innerWidth - menu.offsetWidth - 8))}px`;
  menu.style.top = `${Math.max(8, Math.min(y, window.innerHeight - menu.offsetHeight - 8))}px`;
  menu.querySelector("button:not([hidden]):not(:disabled)")?.focus();
}

function bindWhiteboardSlideStrip(display) {
  const strip = display.querySelector("[data-whiteboard-pages]");
  const menu = display.querySelector("[data-whiteboard-slide-menu]");
  const student = display.matches("[data-student-whiteboard]");
  const focusSlide = () => strip.querySelector(`[data-whiteboard-page-index="${whiteboardCurrentPageIndex}"]`)?.focus();
  display.addEventListener("pointerdown", (event) => {
    if (!menu.contains(event.target)) menu.hidden = true;
  });
  strip.addEventListener("contextmenu", (event) => {
    if (event.target.matches("input")) return;
    const card = event.target.closest("[data-whiteboard-slide-card]");
    if (!card) return;
    event.preventDefault();
    const index = whiteboardPages.findIndex(({ id }) => id === card.dataset.whiteboardSlideCard);
    if (!selectedWhiteboardSlides().includes(whiteboardPages[index])) selectWhiteboardSlide(index);
    showWhiteboardSlideMenu(event.clientX, event.clientY);
  });
  strip.addEventListener("change", (event) => {
    const input = event.target.closest("[data-whiteboard-slide-name]");
    if (!input || student) return;
    const page = whiteboardPages.find(({ id }) => id === input.dataset.whiteboardSlideName);
    if (!page) return;
    page.title = input.value.trim().slice(0, 40) || page.title;
    input.value = page.title;
    input.closest("[data-whiteboard-slide-card]").querySelector("button").setAttribute("aria-label", page.title);
    saveWhiteboard(whiteboardCanvas(), { updateStrip: false });
  });
  strip.addEventListener("keydown", (event) => {
    if (event.target.matches("[data-whiteboard-slide-name]") && event.key === "Enter") {
      event.preventDefault();
      event.target.blur();
      return;
    }
    if (!event.target.matches("[data-whiteboard-page-index]")) return;
    const index = Number(event.target.dataset.whiteboardPageIndex);
    if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) {
      event.preventDefault();
      if (!selectedWhiteboardSlides().includes(whiteboardPages[index])) selectWhiteboardSlide(index);
      const bounds = event.target.getBoundingClientRect();
      showWhiteboardSlideMenu(bounds.right, bounds.top);
      return;
    }
    const offset = ["ArrowDown", "ArrowRight"].includes(event.key) ? 1 : ["ArrowUp", "ArrowLeft"].includes(event.key) ? -1 : 0;
    if (!offset) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.altKey && !student) moveWhiteboardSlidesBy(offset);
    else {
      selectWhiteboardSlide(Math.min(whiteboardPages.length - 1, Math.max(0, index + offset)), event.shiftKey);
      focusSlide();
    }
  });
  menu.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    menu.hidden = true;
    focusSlide();
    event.stopPropagation();
  });
  if (student) return;
  strip.addEventListener("dragstart", (event) => {
    const card = event.target.closest("[data-whiteboard-slide-card]");
    if (!event.target.matches("[data-whiteboard-page-index]") || !card || !event.dataTransfer) return;
    const id = card.dataset.whiteboardSlideCard;
    if (!selectedWhiteboardSlides().some((page) => page.id === id)) {
      whiteboardSlideAnchor = id;
      whiteboardSlideSelection = new Set([id]);
      renderWhiteboardSlideSelection();
    }
    whiteboardSlideDrag = true;
    event.dataTransfer.setData("text/plain", id);
    event.dataTransfer.effectAllowed = "move";
  });
  const clearDropMarker = () => strip.querySelector("[data-slide-drop]")?.removeAttribute("data-slide-drop");
  const dropAfter = (event, card) => {
    const bounds = card.getBoundingClientRect();
    return window.innerWidth <= 760 ? event.clientX > bounds.left + bounds.width / 2 : event.clientY > bounds.top + bounds.height / 2;
  };
  strip.addEventListener("dragover", (event) => {
    const card = event.target.closest("[data-whiteboard-slide-card]");
    if (!whiteboardSlideDrag || !card) return;
    event.preventDefault();
    clearDropMarker();
    card.dataset.slideDrop = dropAfter(event, card) ? "after" : "before";
  });
  strip.addEventListener("drop", (event) => {
    const card = event.target.closest("[data-whiteboard-slide-card]");
    if (!whiteboardSlideDrag || !card) return;
    event.preventDefault();
    const index = whiteboardPages.findIndex(({ id }) => id === card.dataset.whiteboardSlideCard);
    if (index >= 0) moveWhiteboardSlidesTo(index + Number(dropAfter(event, card)));
    whiteboardSlideDrag = false;
    clearDropMarker();
  });
  strip.addEventListener("dragend", () => {
    whiteboardSlideDrag = false;
    clearDropMarker();
  });
}

function renderWhiteboardPageStrip() {
  const strip = document.querySelector("[data-whiteboard-pages]");
  if (!strip) return;
  const tabs = strip.querySelector("[data-whiteboard-page-tabs]");
  const teacher = !strip.closest("[data-student-whiteboard]");
  tabs.innerHTML = whiteboardPages.map((page, index) => {
    const title = escapeHtml(page.title || `Slide ${index + 1}`);
    return `<div class="platform-whiteboard-slide-card" data-whiteboard-slide-card="${escapeHtml(page.id)}">
      <button type="button" data-action="whiteboard-page-select" data-whiteboard-page-index="${index}" aria-label="${title}" aria-current="${index === whiteboardCurrentPageIndex ? "page" : "false"}"${teacher ? ' draggable="true"' : ""}>
        <img${page.thumbnail ? ` src="${escapeHtml(page.thumbnail)}"` : ' class="platform-whiteboard-page-blank"'} alt="" draggable="false">
      </button>
      ${teacher ? `<input type="text" data-whiteboard-slide-name="${escapeHtml(page.id)}" maxlength="40" value="${title}" aria-label="Name slide ${index + 1}">` : `<span>${title}</span>`}
    </div>`;
  }).join("");
  renderWhiteboardSlideSelection();
  whiteboardPages.forEach((page, index) => {
    if (page.thumbnail) return;
    const image = tabs.children[index].querySelector("img");
    void whiteboardPagePreview(page).then((url) => {
      if (url && image.isConnected && whiteboardPages[index] === page) image.src = url;
    });
  });
  const count = strip.querySelector("[data-whiteboard-page-count]");
  if (count) count.textContent = `${whiteboardCurrentPageIndex + 1} / ${whiteboardPages.length}`;
  const board = strip.closest("#platform-classroom-whiteboard");
  const first = whiteboardCurrentPageIndex === 0, last = whiteboardCurrentPageIndex >= whiteboardPages.length - 1;
  const selected = selectedWhiteboardSlides();
  for (const [name, disabled] of [["previous", first], ["next", last], ["left", selected[0] === whiteboardPages[0]], ["right", selected.at(-1) === whiteboardPages.at(-1)], ["delete", whiteboardPages.length <= 1]]) {
    board.querySelector(`[data-action="whiteboard-page-${name}"]`).disabled = disabled;
  }
}

function openWhiteboardPage(index, { save = true } = {}) {
  if (!Number.isInteger(index) || index < 0 || index >= whiteboardPages.length || index === whiteboardCurrentPageIndex) return;
  if (save) syncCurrentWhiteboardPage();
  whiteboardCurrentPageIndex = index;
  whiteboardObjects = structuredClone(whiteboardPages[index].objects ?? []);
  whiteboardSelectedObjectId = "";
  whiteboardUndoStack = [];
  whiteboardRedoStack = [];
  hydrateWhiteboardImages(() => renderWhiteboardObjects());
  renderWhiteboardObjects();
  renderWhiteboardPageStrip();
  saveWhiteboard();
  updateWhiteboardHistoryControls();
  setWhiteboardStatus(`Showing ${whiteboardPages[index].title}.`);
}

function cloneEditableWhiteboardObject(object) {
  if (!object) return null;
  const { element, ...editable } = object;
  return structuredClone(editable);
}

function studentWhiteboardStatus(message) {
  const status = document.querySelector("[data-student-whiteboard-save]");
  if (status) { status.hidden = false; status.textContent = message; }
}

async function flushStudentWhiteboard(board) {
  window.clearTimeout(board.timer);
  if (board.saving) return board.saving;
  if (!board.pending.size) return true;
  board.saving = (async () => {
    while (board.pending.size && studentWhiteboard === board && whiteboardCanvas()?.isConnected) {
      const [pageIndex, next] = board.pending.entries().next().value;
      studentWhiteboardStatus("Saving…");
      const result = await classroomLesson.saveWorkspace({
        kind: "whiteboard-page", assignmentId: board.id, pageIndex,
        page: JSON.parse(next), revision: board.revisions[pageIndex],
      });
      if (studentWhiteboard !== board) return false;
      if (!result.ok) {
        board.closedForClass = ["whiteboard-assignment-paused", "whiteboard-assignment-archived"].includes(result.error);
        studentWhiteboardStatus(board.closedForClass ? "Your teacher closed this whiteboard to editing. Recent edits could not be saved."
          : result.status === 409 ? "This page changed in another tab. Your latest edit is still on this screen."
          : result.status === 413 ? "This page is too large to save. Try removing a large image."
          : "Could not save. Use Save Now to retry.");
        return false;
      }
      board.revisions[pageIndex] = result.revision;
      board.saved[pageIndex] = next;
      if (board.pending.get(pageIndex) === next) board.pending.delete(pageIndex);
    }
    if (!board.pending.size) studentWhiteboardStatus("Saved");
    return !board.pending.size;
  })();
  try { return await board.saving; } finally { board.saving = null; }
}

function queueStudentWhiteboardSave(board) {
  const index = whiteboardCurrentPageIndex;
  const { title, objects } = whiteboardPages[index];
  const json = JSON.stringify({ title, objects });
  if (json === (board.pending.get(index) ?? board.saved[index])) return;
  board.pending.set(index, json);
  studentWhiteboardStatus("Unsaved changes");
  window.clearTimeout(board.timer);
  board.timer = window.setTimeout(() => void flushStudentWhiteboard(board), 700);
}

function saveWhiteboard(canvas = whiteboardCanvas(), { updateStrip = true } = {}) {
  if (!canvas) return;
  try {
    syncCurrentWhiteboardPage();
    if (canvas.closest("[data-student-whiteboard]")) {
      if (studentWhiteboard) queueStudentWhiteboardSave(studentWhiteboard);
      if (updateStrip) renderWhiteboardPageStrip();
      return;
    }
    window.sessionStorage.setItem(WHITEBOARD_SESSION_KEY, whiteboardSnapshot(canvas));
    window.sessionStorage.setItem(WHITEBOARD_OBJECT_SESSION_KEY, JSON.stringify(serializableWhiteboardObjects()));
    window.sessionStorage.setItem(WHITEBOARD_PAGES_SESSION_KEY, JSON.stringify({ currentPageIndex: whiteboardCurrentPageIndex, pages: whiteboardPages }));
    window.sessionStorage.setItem(WHITEBOARD_VIEW_SESSION_KEY, JSON.stringify({ gridUnit: whiteboardGridUnit, rulerUnit: whiteboardRulerUnit, lastRulerUnit: whiteboardLastRulerUnit, zoom: whiteboardZoom, ruler: whiteboardRuler, title: whiteboardDrawingTitle, savedId: currentSavedWhiteboardId, controlsHidden: whiteboardControlsHidden, pageDock: whiteboardPageDock, background: { type: whiteboardBackground.type, color1: whiteboardBackground.color1, color2: whiteboardBackground.color2, imageSrc: whiteboardBackground.imageSrc } }));
    if (updateStrip) renderWhiteboardPageStrip();
  } catch {
    const status = document.querySelector("[data-whiteboard-status]");
    if (status) status.textContent = "The board is working, but this browser could not save a recovery copy.";
  }
}

function paintWhiteboardSnapshot(snapshot, canvas = whiteboardCanvas(), afterPaint = null) {
  if (!canvas) return;
  const context = canvas.getContext("2d");
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  if (!snapshot) { afterPaint?.(); return; }
  const image = new Image();
  image.onload = () => { context.drawImage(image, 0, 0, canvas.width, canvas.height); afterPaint?.(); };
  image.src = snapshot;
}

function pushWhiteboardHistory() {
  whiteboardUndoStack.push(JSON.stringify(serializableWhiteboardObjects()));
  if (whiteboardUndoStack.length > 30) whiteboardUndoStack.shift();
  whiteboardRedoStack = [];
  updateWhiteboardHistoryControls();
}

function whiteboardPoint(event, canvas) {
  const bounds = canvas.getBoundingClientRect();
  return { x: (event.clientX - bounds.left) * canvas.width / bounds.width, y: (event.clientY - bounds.top) * canvas.height / bounds.height };
}

function refreshPendingWhiteboardTextEntryStyle() {
  const entry = document.querySelector("[data-whiteboard-text-entry]");
  const canvas = whiteboardCanvas();
  if (!entry || !canvas) return;
  const scaleX = canvas.clientWidth / canvas.width, scaleY = canvas.clientHeight / canvas.height;
  const size = Number(document.querySelector("[data-whiteboard-text-size]")?.value ?? 30);
  const fontFamily = document.querySelector("[data-whiteboard-text-font]")?.value ?? "Arial";
  const backgroundName = document.querySelector("[data-whiteboard-text-background]")?.value ?? "transparent";
  const guide = fontFamily === "School Cursive" ? document.querySelector("[data-whiteboard-cursive-lines]")?.value ?? "none" : "none";
  entry.dataset.cursiveGuide = guide;
  entry.style.fontFamily = `"${fontFamily}"`;
  entry.style.fontSize = `${size * scaleY}px`;
  entry.style.lineHeight = "1.22";
  entry.style.fontWeight = document.querySelector('[data-text-command="bold"]')?.getAttribute("aria-pressed") === "true" ? "700" : "400";
  entry.style.fontStyle = document.querySelector('[data-text-command="italic"]')?.getAttribute("aria-pressed") === "true" ? "italic" : "normal";
  entry.style.textDecoration = document.querySelector('[data-text-command="underline"]')?.getAttribute("aria-pressed") === "true" ? "underline" : "none";
  entry.style.color = backgroundName === "black" ? "#ffffff" : document.querySelector("[data-whiteboard-text-color]")?.value ?? "#12384d";
  entry.style.backgroundColor = whiteboardTextBackground(backgroundName) || "transparent";
  entry.style.width = `${Math.min(canvas.clientWidth - entry.offsetLeft - 4, Math.max(180 * scaleX, (entry.value.length + 2) * size * 0.55 * scaleX))}px`;
  entry.style.height = `${Math.max(38, size * 1.55 * scaleY)}px`;
  entry.style.minHeight = entry.style.height;
}

function openPencilGripTutorial() {
  document.querySelector("[data-pencil-grip-tutorial]")?.remove();
  const tutorial = document.createElement("div");
  tutorial.className = "platform-pencil-grip-tutorial"; tutorial.dataset.pencilGripTutorial = "true";
  tutorial.innerHTML = `<section role="dialog" aria-modal="true" aria-labelledby="pencil-grip-title"><button type="button" class="platform-pencil-grip-close" aria-label="Close pencil grip tutorial">×</button><h3 id="pencil-grip-title">How to hold a pencil for cursive writing</h3><img src="./assets/images/whiteboard/proper-pencil-grip.jpg" alt="Close view of a relaxed tripod pencil grip"><ol><li>Rest the pencil on the side of the middle finger.</li><li>Hold it gently between the thumb and index finger.</li><li>Keep all three fingers curved and relaxed.</li><li>Let the side of the hand glide across the paper.</li></ol></section>`;
  const close = () => tutorial.remove();
  tutorial.addEventListener("click", (event) => { if (event.target === tutorial || event.target.closest(".platform-pencil-grip-close")) close(); });
  document.body.append(tutorial); tutorial.querySelector("button")?.focus();
}

function updateWhiteboardCursiveCoach() {
  const entry = document.querySelector("[data-whiteboard-text-entry]");
  const surface = entry?.parentElement;
  surface?.querySelector("[data-whiteboard-cursive-coach-preview]")?.remove();
  const mode = document.querySelector("[data-whiteboard-cursive-coach]")?.value ?? "off";
  const font = document.querySelector("[data-whiteboard-text-font]")?.value ?? "Arial";
  const text = entry?.value ?? "";
  if (!entry || !surface || mode === "off" || font !== "School Cursive" || !text) { refreshPendingWhiteboardTextEntryStyle(); return; }
  const coach = document.createElement("aside");
  coach.className = "platform-whiteboard-pencil-grip-photo"; coach.dataset.whiteboardCursiveCoachPreview = "true";
  coach.innerHTML = `<button type="button" aria-label="Open the pencil grip tutorial"><img src="./assets/images/whiteboard/proper-pencil-grip.jpg" alt="A hand demonstrating a tripod pencil grip while writing"><small>Relaxed tripod pencil grip<br>Click for tutorial</small></button>`;
  coach.querySelector("button")?.addEventListener("click", openPencilGripTutorial);
  coach.style.left = "8px";
  coach.style.top = "8px";
  surface.append(coach);
  window.setTimeout(() => coach.classList.add("is-fading"), 5800);
  window.setTimeout(() => coach.remove(), 6600);
}

function showWhiteboardCursiveModel(text, object, canvas, onComplete) {
  const surface = canvas.parentElement;
  if (!surface || !text) return;
  surface.querySelector("[data-whiteboard-cursive-model]")?.remove();
  const modeledLetters = [...text].reduce((letters, character, sourceIndex, sourceCharacters) => {
    if (/^[A-Za-z]$/.test(character)) letters.push({
      character,
      connectsFromPrevious: sourceIndex > 0 && /^[A-Za-z]$/.test(sourceCharacters[sourceIndex - 1]),
      connectsToNext: sourceIndex < sourceCharacters.length - 1 && /^[A-Za-z]$/.test(sourceCharacters[sourceIndex + 1]),
    });
    return letters;
  }, []);
  if (!modeledLetters.length) return;
  const model = document.createElement("aside");
  model.className = "platform-whiteboard-cursive-model"; model.dataset.whiteboardCursiveModel = "true";
  const scaleX = canvas.clientWidth / canvas.width, scaleY = canvas.clientHeight / canvas.height;
  model.style.left = `${Math.max(4, object.x * scaleX)}px`; model.style.top = `${Math.max(4, object.y * scaleY)}px`;
  model.innerHTML = `<strong data-whiteboard-cursive-model-title>Watch each letter form</strong><svg data-whiteboard-cursive-model-svg viewBox="-12 -5 58 42" aria-live="polite"><g class="platform-whiteboard-cursive-guides" aria-hidden="true"><line x1="-12" x2="46" y1="-4" y2="-4"/><line class="is-midline" x1="-12" x2="46" y1="8" y2="8"/><line x1="-12" x2="46" y1="17" y2="17"/></g></svg>`;
  surface.append(model);
  const modelTitle = model.querySelector("[data-whiteboard-cursive-model-title]");
  const modelSvg = model.querySelector("[data-whiteboard-cursive-model-svg]");
  const penSpeedMillisecondsPerUnit = 45;
  const pauseAfterLetter = 800;
  const playLetter = (index) => {
    if (!model.isConnected || !modelTitle || !modelSvg) return;
    if (index >= modeledLetters.length) {
      const replay = window.confirm("The cursive letter model is complete. Would you like to replay it once more?");
      model.remove();
      if (replay) showWhiteboardCursiveModel(text, object, canvas, onComplete);
      else onComplete?.();
      return;
    }
    const { character, connectsFromPrevious, connectsToNext } = modeledLetters[index];
    const isUppercase = /^[A-Z]$/.test(character);
    const glyph = isUppercase ? null : CURSIVE_STROKE_LETTERS[character];
    const letterStrokes = isUppercase
      ? `<text class="platform-whiteboard-cursive-capital" x="0" y="9">${escapeHtml(character)}</text>`
      : glyph?.paths.map((path) => path.dot
        ? `<circle class="platform-whiteboard-cursive-dot" cx="${path.dot.cx}" cy="${path.dot.cy}" r="${path.dot.r}"/>`
        : `<path pathLength="1" d="${path.d}"/>`).join("") || "";
    modelTitle.textContent = `Letter ${index + 1} of ${modeledLetters.length}: ${character}`;
    modelSvg.setAttribute("aria-label", `${connectsFromPrevious ? "How to continue from the previous letter and form" : "How to begin at the baseline and form"} the cursive letter ${character}`);
    const previousLetter = modelSvg.querySelector("[data-cursive-letter-active]");
    modelSvg.insertAdjacentHTML("beforeend", `<g data-cursive-letter-active transform="translate(12 8)">${letterStrokes}</g>`);
    const currentLetter = [...modelSvg.querySelectorAll("[data-cursive-letter-active]")].at(-1);
    if (currentLetter) {
      const drawnPaths = [...currentLetter.querySelectorAll("path")];
      const firstDrawnPath = drawnPaths[0];
      const lastDrawnPath = drawnPaths.at(-1);
      const capitalBounds = currentLetter.querySelector("text")?.getBBox();
      const pathStart = firstDrawnPath?.getPointAtLength(0);
      const pathEndpoint = lastDrawnPath?.getPointAtLength(lastDrawnPath.getTotalLength());
      const entryEndX = pathStart?.x ?? 0;
      const entryEndY = pathStart?.y ?? 9;
      const entryStartX = entryEndX - 6;
      const previousEndpointY = Number(previousLetter?.dataset.cursiveExitY);
      const entryStartY = connectsFromPrevious && Number.isFinite(previousEndpointY) ? previousEndpointY : 9;
      if (!isUppercase) currentLetter.insertAdjacentHTML("afterbegin", `<path class="platform-whiteboard-cursive-entry${connectsFromPrevious ? " platform-whiteboard-cursive-incoming" : ""}" pathLength="1" d="M ${entryStartX} ${entryStartY} C ${entryStartX + 2} ${entryStartY}, ${entryEndX - 2} ${entryEndY}, ${entryEndX} ${entryEndY}"/>`);
      currentLetter.dataset.cursiveEntryX = String(entryStartX);
      currentLetter.dataset.cursiveExitX = String(pathEndpoint?.x ?? (capitalBounds ? capitalBounds.x + capitalBounds.width : 0));
      currentLetter.dataset.cursiveExitY = String(pathEndpoint?.y ?? 9);
      if (previousLetter) {
        const previousBounds = previousLetter.getBBox();
        const previousEndpointX = Number(previousLetter.dataset.cursiveExitX) || previousBounds.x + previousBounds.width;
        previousLetter.setAttribute("transform", `translate(${12 + entryStartX - previousEndpointX} 8)`);
        previousLetter.removeAttribute("data-cursive-letter-active");
        previousLetter.classList.add("is-fading");
        window.setTimeout(() => previousLetter.remove(), 800);
      }
    }
    let elapsedDrawingTime = 0;
    currentLetter?.querySelectorAll("path, circle, text").forEach((stroke) => {
      const isPath = stroke.tagName.toLowerCase() === "path";
      const isDot = stroke.tagName.toLowerCase() === "circle";
      const duration = isPath
        ? Math.max(650, Math.min(2200, stroke.getTotalLength() * penSpeedMillisecondsPerUnit))
        : isDot ? 180 : 1100;
      stroke.style.setProperty("--stroke-delay", `${elapsedDrawingTime}ms`);
      stroke.style.setProperty("--stroke-duration", `${duration}ms`);
      elapsedDrawingTime += duration;
    });
    window.setTimeout(() => playLetter(index + 1), elapsedDrawingTime + pauseAfterLetter);
  };
  playLetter(0);
}

function openCursiveTouchPractice(text) {
  document.querySelector("[data-cursive-touch-practice]")?.remove();
  const practice = document.createElement("section");
  practice.className = "platform-cursive-touch-practice";
  practice.dataset.cursiveTouchPractice = "true";
  practice.setAttribute("role", "dialog"); practice.setAttribute("aria-modal", "true"); practice.setAttribute("aria-labelledby", "cursive-touch-title");
  practice.innerHTML = `<header><div><p class="platform-command-label">Touch Writing Practice</p><h2 id="cursive-touch-title">Write “${escapeHtml(text)}”</h2></div><button type="button" data-touch-close aria-label="Close touch writing practice">Close</button></header><main><section class="platform-cursive-touch-model" data-touch-model-panel><span>Your cursive model</span><strong data-touch-model>${escapeHtml(text)}</strong></section><div class="platform-cursive-touch-options"><label>Writing paper<select data-touch-paper><option value="wide" selected>Wide ruled</option><option value="practice">Handwriting practice — 3 lines</option><option value="none">No lines</option></select></label><label>Writing help<select data-touch-help required><option value="" selected>Choose before writing</option><option value="model">Show the modeled writing while I write</option><option value="independent">Try without help</option></select></label><span data-touch-ready>Choose writing help to unlock the touch area.</span><button type="button" data-touch-previous>← Previous space</button><span data-touch-page-count>Space 1 of 1</span><button type="button" data-touch-next>Next space →</button><button type="button" data-touch-add-page>+ New writing space</button></div><section class="platform-cursive-touch-pages is-locked" data-touch-pages aria-label="Finger writing area"></section><div class="platform-cursive-touch-actions"><button type="button" data-touch-clear>Clear this space</button><button type="button" class="platform-button-primary" data-touch-finish>I'm done writing</button></div><section class="platform-cursive-touch-result" data-touch-result hidden></section></main>`;
  document.body.append(practice);
  const pages = [];
  let currentPageIndex = 0, activeStroke = null, paper = "wide", traceMode = false, helpChoice = "";
  const pagesRegion = practice.querySelector("[data-touch-pages]");
  const pageCount = practice.querySelector("[data-touch-page-count]");
  const drawPaper = (context, canvas) => {
    context.clearRect(0, 0, canvas.width, canvas.height); context.fillStyle = "#fff"; context.fillRect(0, 0, canvas.width, canvas.height);
    if (paper === "wide") { context.strokeStyle = "#8bc4dc"; context.lineWidth = 3; [115, 225, 335].forEach((y) => { context.beginPath(); context.moveTo(0, y); context.lineTo(canvas.width, y); context.stroke(); }); }
    if (paper === "practice") { [28, 142, 256].forEach((top) => { context.strokeStyle = "#76b6d0"; context.lineWidth = 2; context.setLineDash([]); context.beginPath(); context.moveTo(0, top); context.lineTo(canvas.width, top); context.moveTo(0, top + 76); context.lineTo(canvas.width, top + 76); context.stroke(); context.setLineDash([10, 9]); context.beginPath(); context.moveTo(0, top + 38); context.lineTo(canvas.width, top + 38); context.stroke(); }); context.setLineDash([]); }
    if (traceMode) { context.save(); context.globalAlpha = 0.16; context.fillStyle = "#12384d"; context.font = '110px "School Cursive", cursive'; context.fillText(text, 35, 215); context.restore(); }
  };
  const renderPage = (page) => {
    const context = page.canvas.getContext("2d"); drawPaper(context, page.canvas); context.strokeStyle = "#12384d"; context.lineWidth = 8; context.lineCap = "round"; context.lineJoin = "round";
    page.strokes.forEach((stroke) => { if (!stroke.length) return; context.beginPath(); context.moveTo(stroke[0].x, stroke[0].y); stroke.slice(1).forEach((point) => context.lineTo(point.x, point.y)); context.stroke(); });
  };
  const showPage = (index) => { currentPageIndex = index; pages.forEach((page, pageIndex) => { page.canvas.hidden = pageIndex !== index; }); pageCount.textContent = `Space ${index + 1} of ${pages.length}`; practice.querySelector("[data-touch-previous]").disabled = index === 0; practice.querySelector("[data-touch-next]").disabled = index === pages.length - 1; };
  const addPage = () => {
    const canvas = document.createElement("canvas"); canvas.width = 1200; canvas.height = 370; canvas.setAttribute("aria-label", `Touch writing space ${pages.length + 1}`); canvas.style.touchAction = "none"; canvas.style.setProperty("--touch-canvas-width", `${canvas.width}px`);
    const page = { canvas, strokes: [], inkLength: 0, minX: Infinity, maxX: -Infinity }; pages.push(page); pagesRegion.append(canvas); renderPage(page); showPage(pages.length - 1);
    const pointFromEvent = (event) => { const rect = canvas.getBoundingClientRect(); return { x: (event.clientX - rect.left) * canvas.width / rect.width, y: (event.clientY - rect.top) * canvas.height / rect.height }; };
    canvas.addEventListener("pointerdown", (event) => { if (!helpChoice) return; event.preventDefault(); canvas.setPointerCapture(event.pointerId); activeStroke = [pointFromEvent(event)]; page.strokes.push(activeStroke); });
    canvas.addEventListener("pointermove", (event) => { if (!activeStroke) return; event.preventDefault(); const point = pointFromEvent(event), previous = activeStroke.at(-1); activeStroke.push(point); page.inkLength += Math.hypot(point.x - previous.x, point.y - previous.y); page.minX = Math.min(page.minX, point.x); page.maxX = Math.max(page.maxX, point.x); if (point.x > canvas.width - 40) { canvas.width += 800; canvas.style.setProperty("--touch-canvas-width", `${canvas.width}px`); } renderPage(page); if (point.x > pagesRegion.scrollLeft + pagesRegion.clientWidth - 90) pagesRegion.scrollTo({ left: point.x - pagesRegion.clientWidth + 140, behavior: "smooth" }); });
    const stop = () => { activeStroke = null; }; canvas.addEventListener("pointerup", stop); canvas.addEventListener("pointercancel", stop);
  };
  addPage();
  practice.querySelector("[data-touch-paper]").addEventListener("change", (event) => { paper = event.target.value; pages.forEach(renderPage); });
  practice.querySelector("[data-touch-help]").addEventListener("change", (event) => { helpChoice = event.target.value; pagesRegion.classList.toggle("is-locked", !helpChoice); practice.querySelector("[data-touch-model-panel]").hidden = helpChoice === "independent"; practice.querySelector("[data-touch-ready]").textContent = helpChoice ? "Touch writing is ready." : "Choose writing help to unlock the touch area."; });
  practice.querySelector("[data-touch-previous]").addEventListener("click", () => showPage(Math.max(0, currentPageIndex - 1)));
  practice.querySelector("[data-touch-next]").addEventListener("click", () => showPage(Math.min(pages.length - 1, currentPageIndex + 1)));
  practice.querySelector("[data-touch-add-page]").addEventListener("click", addPage);
  practice.querySelector("[data-touch-clear]").addEventListener("click", () => { const page = pages[currentPageIndex]; page.strokes = []; page.inkLength = 0; page.minX = Infinity; page.maxX = -Infinity; renderPage(page); });
  practice.querySelector("[data-touch-finish]").addEventListener("click", () => {
    const totalInk = pages.reduce((sum, page) => sum + page.inkLength, 0); const writtenWidth = pages.reduce((sum, page) => sum + Math.max(0, page.maxX - page.minX), 0);
    const difficultToRead = totalInk < Math.max(180, text.length * 24) || writtenWidth < Math.min(280, text.length * 20);
    const result = practice.querySelector("[data-touch-result]");
    result.hidden = false; result.innerHTML = `<h3>Your writing</h3><div class="platform-cursive-touch-submission">${pages.map((page, index) => `<figure><img src="${page.canvas.toDataURL("image/png")}" alt="Touch writing page ${index + 1}"><figcaption>Page ${index + 1}</figcaption></figure>`).join("")}</div>${difficultToRead ? `<aside class="platform-cursive-touch-bob"><strong>Bob's suggestion</strong><p>Some of this writing is difficult to read. Rewatch how the model is written, trace the typed cursive once, and then try writing it again.</p><button type="button" data-touch-rewatch>Rewatch model writing</button><button type="button" data-touch-trace>Trace the typed writing</button></aside>` : `<p class="platform-cursive-touch-success">Your touch writing is saved below the cursive model.</p>`}`;
    practice.querySelector("[data-touch-rewatch]")?.addEventListener("click", () => { const model = practice.querySelector("[data-touch-model]"); model.classList.remove("is-replaying"); window.requestAnimationFrame(() => model.classList.add("is-replaying")); });
    practice.querySelector("[data-touch-trace]")?.addEventListener("click", () => { traceMode = true; addPage(); result.hidden = true; });
    result.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  practice.querySelector("[data-touch-close]").addEventListener("click", () => practice.remove());
  practice.focus();
}

function openWhiteboardTextEntry(point, canvas, { centered = false } = {}) {
  const surface = canvas.parentElement;
  if (!surface) return;
  surface.querySelector("[data-whiteboard-text-entry]")?.remove();
  const entry = document.createElement("textarea");
  entry.className = "platform-whiteboard-text-entry";
  entry.dataset.whiteboardTextEntry = "true";
  entry.maxLength = 120;
  entry.placeholder = "Type here";
  entry.setAttribute("aria-label", "Type whiteboard text at this location");
  const scaleX = canvas.clientWidth / canvas.width;
  const scaleY = canvas.clientHeight / canvas.height;
  entry.style.left = `${Math.max(4, Math.min(canvas.clientWidth - 230, point.x * scaleX))}px`;
  entry.style.top = `${Math.max(4, Math.min(canvas.clientHeight - 55, point.y * scaleY))}px`;
  if (centered) {
    entry.style.left = `${point.x * scaleX}px`;
    entry.style.top = `${point.y * scaleY}px`;
    entry.classList.add("platform-whiteboard-text-centered");
  }
  let finished = false;
  let returnReminderTimer = null;
  const scheduleReturnReminder = () => {
    window.clearTimeout(returnReminderTimer);
    surface.querySelector("[data-whiteboard-return-reminder]")?.remove();
    returnReminderTimer = window.setTimeout(() => {
      if (!entry.isConnected || !entry.value.trim()) return;
      const reminder = document.createElement("p");
      reminder.className = "platform-whiteboard-return-reminder"; reminder.dataset.whiteboardReturnReminder = "true"; reminder.setAttribute("role", "alert");
      reminder.textContent = "Press Return to complete this line of text.";
      reminder.style.left = entry.style.left; reminder.style.top = `${entry.offsetTop + entry.offsetHeight + 6}px`;
      surface.append(reminder);
    }, 10000);
  };
  const close = () => { if (finished) return; finished = true; window.clearTimeout(returnReminderTimer); surface.querySelector("[data-whiteboard-return-reminder]")?.remove(); surface.querySelector("[data-whiteboard-cursive-coach-preview]")?.remove(); surface.querySelector("[data-whiteboard-live-cursive]")?.remove(); entry.remove(); canvas.focus({ preventScroll: true }); };
  const commit = () => {
    if (finished) return;
    const value = entry.value.trim().slice(0, 120);
    if (!value) { close(); setWhiteboardStatus("Text placement canceled."); return; }
    pushWhiteboardHistory();
    const size = Number(document.querySelector("[data-whiteboard-text-size]")?.value ?? 30);
    const object = createWhiteboardObject("text", { text: value, x: point.x, y: point.y, width: Math.min(canvas.width - point.x, Math.max(180, value.length * size * 0.55)), height: size * 1.3, fontSize: size, fontFamily: document.querySelector("[data-whiteboard-text-font]")?.value ?? "Arial", color: document.querySelector("[data-whiteboard-text-color]")?.value ?? document.querySelector("[data-whiteboard-color]")?.value ?? "#12384d", background: document.querySelector("[data-whiteboard-text-background]")?.value ?? "transparent", cursiveGuide: document.querySelector("[data-whiteboard-cursive-lines]")?.value ?? "none", bold: document.querySelector('[data-text-command="bold"]')?.getAttribute("aria-pressed") === "true", italic: document.querySelector('[data-text-command="italic"]')?.getAttribute("aria-pressed") === "true", underline: document.querySelector('[data-text-command="underline"]')?.getAttribute("aria-pressed") === "true", rotation: 0 });
    if (centered) {
      const context = canvas.getContext("2d");
      context.save();
      context.font = `${object.italic ? "italic " : ""}${object.bold ? 700 : 400} ${size}px "${object.fontFamily}"`;
      object.width = Math.max(12, context.measureText(value).width);
      context.restore();
      object.x = point.x - object.width / 2;
      object.y = point.y - object.height / 2;
    }
    const shouldModelCursive = object.fontFamily === "School Cursive" && document.querySelector("[data-whiteboard-cursive-coach]")?.value !== "off";
    const touchPractice = object.fontFamily === "School Cursive" && document.querySelector("[data-whiteboard-touch-practice]")?.checked;
    whiteboardObjects.push(object); whiteboardSelectedObjectId = object.id; close(); renderWhiteboardObjects(canvas); saveWhiteboard(canvas); updateWhiteboardHistoryControls(); setWhiteboardStatus(shouldModelCursive || touchPractice ? "Text added. Watch each cursive stroke and letter connection." : "Text added at the selected spot. Drag it to reposition it.");
    if (touchPractice) window.requestAnimationFrame(() => showWhiteboardCursiveModel(value, object, canvas, () => openCursiveTouchPractice(value)));
    else if (shouldModelCursive) window.requestAnimationFrame(() => showWhiteboardCursiveModel(value, object, canvas));
  };
  entry.addEventListener("blur", (event) => {
    if (entry.value.trim()) { commit(); return; }
    if (event.relatedTarget?.closest?.(".platform-whiteboard-quick-actions")) return;
    window.requestAnimationFrame(() => { if (entry.isConnected) entry.focus({ preventScroll: true }); });
  });
  entry.addEventListener("input", () => { refreshPendingWhiteboardTextEntryStyle(); updateWhiteboardCursiveCoach(); scheduleReturnReminder(); });
  entry.addEventListener("keydown", (event) => {
    if (event.key === "Escape") { event.preventDefault(); close(); setWhiteboardStatus("Text placement canceled."); }
    else if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); commit(); }
  });
  surface.append(entry);
  refreshPendingWhiteboardTextEntryStyle();
  scheduleReturnReminder();
  window.requestAnimationFrame(() => { if (entry.isConnected) entry.focus({ preventScroll: true }); });
  setWhiteboardStatus("Type directly on the board. Press Enter or click elsewhere to finish; Escape cancels.");
}

function cancelPendingWhiteboardTextEntry() {
  document.querySelector("[data-whiteboard-cursive-coach-preview]")?.remove();
  document.querySelector("[data-whiteboard-live-cursive]")?.remove();
  document.querySelector("[data-whiteboard-text-entry]")?.remove();
}

function whiteboardRichTextRuns(html, fallbackText, fallbackSize = 36, fallbackColor = "#12384d", fallbackFont = "Arial") {
  if (!html) return [{ text: fallbackText ?? "", bold: true, italic: false, underline: false, size: fallbackSize, color: fallbackColor, fontFamily: fallbackFont }];
  const template = document.createElement("template");
  template.innerHTML = html;
  const runs = [];
  const visit = (node, style) => {
    if (node.nodeType === Node.TEXT_NODE && node.textContent) { runs.push({ ...style, text: node.textContent }); return; }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const tag = node.tagName.toLowerCase(), next = { ...style };
    if (["b", "strong"].includes(tag)) next.bold = true;
    if (["i", "em"].includes(tag)) next.italic = true;
    if (tag === "u") next.underline = true;
    if (node.getAttribute("color")) next.color = node.getAttribute("color");
    if (node.style?.color) next.color = node.style.color;
    if (node.getAttribute("face")) next.fontFamily = node.getAttribute("face");
    if (node.style?.fontFamily) next.fontFamily = node.style.fontFamily.replace(/["']/g, "");
    const size = Number(node.dataset?.textSize || node.style?.fontSize?.replace("px", "")); if (size) next.size = size;
    node.childNodes.forEach((child) => visit(child, next));
  };
  template.content.childNodes.forEach((node) => visit(node, { bold: false, italic: false, underline: false, size: fallbackSize, color: fallbackColor, fontFamily: fallbackFont }));
  return runs.length ? runs : [{ text: fallbackText ?? "", bold: true, italic: false, underline: false, size: fallbackSize, color: fallbackColor, fontFamily: fallbackFont }];
}

function openWhiteboardRichTextEditor(object, canvas) {
  const surface = canvas.parentElement; if (!surface || object?.type !== "text" || object.emojiStamp) return;
  surface.querySelector("[data-whiteboard-rich-editor]")?.remove();
  const editor = document.createElement("section"); editor.className = "platform-whiteboard-rich-editor"; editor.dataset.whiteboardRichEditor = "true";
  editor.style.left = `${Math.max(4, object.x * canvas.clientWidth / canvas.width)}px`; editor.style.top = `${Math.max(4, object.y * canvas.clientHeight / canvas.height)}px`;
  editor.innerHTML = `<div class="platform-whiteboard-rich-toolbar"><button type="button" data-rich-command="bold" title="Bold (Ctrl+B)"><b>B</b></button><button type="button" data-rich-command="italic" title="Italic (Ctrl+I)"><i>I</i></button><button type="button" data-rich-command="underline" title="Underline (Ctrl+U)"><u>U</u></button><label>Font <select data-rich-font>${["Arial","Verdana","Courier New","Comic Sans MS","School Cursive"].map((font) => `<option value="${font}"${font === (object.fontFamily ?? "Arial") ? " selected" : ""}>${font}</option>`).join("")}</select></label><label>Font color <input type="color" data-rich-color value="${escapeHtml(object.color ?? "#12384d")}"></label><label>Size <select data-rich-size>${[18,24,30,36,48,60,72].map((size) => `<option value="${size}"${size === Math.round((object.fontSize ?? 36) * (object.textScale ?? 1)) ? " selected" : ""}>${size}</option>`).join("")}</select></label><button type="button" data-rich-done>Done</button></div><div class="platform-whiteboard-rich-content" contenteditable="true" role="textbox" aria-label="Edit and format whiteboard text"></div>`;
  const content = editor.querySelector("[contenteditable]"); content.innerHTML = object.richHtml || escapeHtml(object.text);
  editor.querySelectorAll("[data-rich-command]").forEach((button) => button.addEventListener("mousedown", (event) => { event.preventDefault(); document.execCommand(button.dataset.richCommand); content.focus(); }));
  editor.querySelector("[data-rich-color]").addEventListener("input", (event) => { content.focus(); document.execCommand("foreColor", false, event.target.value); });
  editor.querySelector("[data-rich-font]").addEventListener("change", (event) => { content.focus(); document.execCommand("fontName", false, event.target.value); });
  editor.querySelector("[data-rich-size]").addEventListener("change", (event) => { content.focus(); document.execCommand("fontSize", false, "7"); content.querySelectorAll('font[size="7"]').forEach((node) => { node.removeAttribute("size"); node.dataset.textSize = event.target.value; node.style.fontSize = `${event.target.value}px`; }); });
  const save = () => { object.richHtml = content.innerHTML; object.text = content.textContent.trim().slice(0, 120); object.fontSize = Number(editor.querySelector("[data-rich-size]").value); object.fontFamily = editor.querySelector("[data-rich-font]").value; object.color = editor.querySelector("[data-rich-color]").value; object.textScale = 1; object.height = Math.max(object.height, object.fontSize * 1.4); pushWhiteboardHistory(); editor.remove(); renderWhiteboardObjects(canvas); saveWhiteboard(canvas); setWhiteboardStatus("Formatted text saved."); canvas.focus(); };
  editor.querySelector("[data-rich-done]").addEventListener("click", save); surface.append(editor); content.focus();
}

function drawWhiteboardGrid(context, canvas) {
  if (whiteboardGridUnit === "plain") return;
  const minor = whiteboardGridUnit === "inch" ? 24 : whiteboardGridUnit === "cm" ? 37.8 : 3.78;
  const majorEvery = whiteboardGridUnit === "inch" ? 4 : whiteboardGridUnit === "cm" ? 1 : 10;
  for (let index = 0, x = 0; x <= canvas.width; index += 1, x += minor) {
    context.beginPath(); context.strokeStyle = index % majorEvery === 0 ? "#83aec0" : "#d5e8ef"; context.lineWidth = index % majorEvery === 0 ? 1.4 : 0.55; context.moveTo(x, 0); context.lineTo(x, canvas.height); context.stroke();
  }
  for (let index = 0, y = 0; y <= canvas.height; index += 1, y += minor) {
    context.beginPath(); context.strokeStyle = index % majorEvery === 0 ? "#83aec0" : "#d5e8ef"; context.lineWidth = index % majorEvery === 0 ? 1.4 : 0.55; context.moveTo(0, y); context.lineTo(canvas.width, y); context.stroke();
  }
}

function drawWhiteboardTitleBar(context, canvas) {
  if (whiteboardGridUnit === "plain") return;
  const unitLabel = whiteboardGridUnit === "inch" ? "English · inches" : whiteboardGridUnit === "cm" ? "Metric · centimeters" : "Metric · millimeters";
  const scaleLabel = whiteboardGridUnit === "inch" ? "Major: 1 in · Minor: 1/4 in" : whiteboardGridUnit === "cm" ? "Major grid: 1 cm" : "Major: 1 cm · Minor: 1 mm";
  const width = Math.min(410, canvas.width * 0.44), height = 102, x = canvas.width - width - 12, y = canvas.height - height - 12;
  context.save(); context.globalAlpha = 0.96; context.fillStyle = "#ffffff"; context.strokeStyle = "#12384d"; context.lineWidth = 2; context.fillRect(x, y, width, height); context.strokeRect(x, y, width, height);
  context.beginPath(); context.moveTo(x, y + 48); context.lineTo(x + width, y + 48); context.moveTo(x + width * 0.62, y + 48); context.lineTo(x + width * 0.62, y + height); context.stroke();
  context.fillStyle = "#12384d"; context.font = "800 19px sans-serif"; context.fillText(whiteboardDrawingTitle || "Workshop Drawing", x + 10, y + 30, width - 20);
  context.font = "700 12px sans-serif"; context.fillText(unitLabel, x + 10, y + 69, width * 0.58); context.fillText(scaleLabel, x + 10, y + 89, width * 0.58); context.fillText("DATE", x + width * 0.65, y + 65); context.font = "600 13px sans-serif"; context.fillText(new Date().toLocaleDateString(), x + width * 0.65, y + 87); context.restore();
}

function drawWhiteboardRuler(context, canvas) {
  if (whiteboardRulerUnit === "none") return;
  const metric = whiteboardRulerUnit === "metric";
  const unit = whiteboardPixelsPerUnit(metric ? "cm" : "in");
  const subdivisions = metric ? 10 : 8;
  const width = Math.max(150, whiteboardRuler.length);
  const tickSpacing = unit / subdivisions, totalTicks = Math.floor(width / tickSpacing);
  const height = 62;
  context.save(); context.translate(whiteboardRuler.x, whiteboardRuler.y); context.rotate(whiteboardRuler.angle); context.globalAlpha = 0.94; context.fillStyle = "#fff1a8"; context.strokeStyle = "#6b5312"; context.lineWidth = 2; context.fillRect(0, 0, width, height); context.strokeRect(0, 0, width, height); context.fillStyle = "#3e320d"; context.font = "700 13px sans-serif";
  for (let tickIndex = 0; tickIndex <= totalTicks; tickIndex += 1) {
    const tickX = tickIndex * tickSpacing, tick = tickIndex % subdivisions;
    const length = tick === 0 ? 28 : tick % (subdivisions / 2) === 0 ? 20 : tick % (subdivisions / 4) === 0 ? 15 : 10;
    if (tick === 0) context.fillText(String(tickIndex / subdivisions), tickX + 3, 43);
    context.beginPath(); context.moveTo(tickX, 0); context.lineTo(tickX, length); context.stroke();
    if (whiteboardRuler.sides === "both") { context.beginPath(); context.moveTo(tickX, height); context.lineTo(tickX, height - length); context.stroke(); }
  }
  context.beginPath(); context.moveTo(width, 0); context.lineTo(width, 12); if (whiteboardRuler.sides === "both") { context.moveTo(width, height); context.lineTo(width, height - 12); } context.stroke();
  context.fillText(metric ? "cm" : "in", width - 25, 43);
  if (document.querySelector("[data-whiteboard-tool]")?.value === "ruler-adjust") { context.fillStyle = "#087ba0"; context.fillRect(width - 7, height / 2 - 7, 14, 14); context.beginPath(); context.arc(width, -24, 8, 0, Math.PI * 2); context.fill(); context.strokeStyle = "#087ba0"; context.beginPath(); context.moveTo(width, 0); context.lineTo(width, -16); context.stroke(); }
  context.restore();
}

function whiteboardTextBackground(value) {
  return ({ white: "#ffffff", black: "#111820", "highlight-yellow": "rgba(255, 226, 88, 0.62)", "highlight-green": "rgba(116, 219, 148, 0.58)", "highlight-pink": "rgba(255, 145, 196, 0.58)", "highlight-blue": "rgba(105, 196, 235, 0.58)" })[value] ?? "";
}

function drawWhiteboardCursiveGuides(context, object) {
  if (object.fontFamily !== "School Cursive" || !["wide", "practice"].includes(object.cursiveGuide)) return;
  const left = -object.width / 2 - 6, right = object.width / 2 + 6, top = -object.height / 2, bottom = object.height / 2;
  context.save(); context.lineWidth = 1.5; context.strokeStyle = "rgba(64, 142, 190, 0.72)";
  if (object.cursiveGuide === "wide") {
    const spacing = Math.max(26, (object.fontSize ?? 36) * (object.textScale ?? 1) * 1.35);
    for (let y = bottom - 3; y >= top; y -= spacing) { context.beginPath(); context.moveTo(left, y); context.lineTo(right, y); context.stroke(); }
  } else {
    [top + 3, bottom - 3].forEach((y) => { context.beginPath(); context.moveTo(left, y); context.lineTo(right, y); context.stroke(); });
    context.setLineDash([7, 5]); context.strokeStyle = "rgba(207, 82, 82, 0.68)"; context.beginPath(); context.moveTo(left, 0); context.lineTo(right, 0); context.stroke();
  }
  context.restore();
}

function traceWhiteboardPath(context, points, offsetX = 0, offsetY = 0) {
  if (!points?.length) return;
  context.beginPath();
  points.forEach((point, index) => index ? context.lineTo(point.x + offsetX, point.y + offsetY) : context.moveTo(point.x + offsetX, point.y + offsetY));
  context.stroke();
}

function drawWhiteboardCalligraphyRibbon(context, object) {
  const points = object.points ?? [];
  if (!points.length) return;
  const nibSize = object.size ?? 10;
  const nibAngle = -Math.PI / 4;
  const nibX = Math.cos(nibAngle) * nibSize * 0.5;
  const nibY = Math.sin(nibAngle) * nibSize * 0.5;
  context.save();
  context.fillStyle = object.color ?? "#12384d";
  if (points.length === 1) {
    context.beginPath(); context.ellipse(points[0].x, points[0].y, nibSize * 0.52, Math.max(1.5, nibSize * 0.16), nibAngle, 0, Math.PI * 2); context.fill(); context.restore(); return;
  }
  context.beginPath();
  points.forEach((point, index) => index ? context.lineTo(point.x + nibX, point.y + nibY) : context.moveTo(point.x + nibX, point.y + nibY));
  [...points].reverse().forEach((point) => context.lineTo(point.x - nibX, point.y - nibY));
  context.closePath(); context.fill();
  context.restore();
}

function drawWhiteboardPath(context, object) {
  const points = object.points ?? [];
  if (object.strokeStyle === "eraser") {
    context.save(); context.globalCompositeOperation = "destination-out"; context.strokeStyle = "rgba(0,0,0,1)"; context.fillStyle = "rgba(0,0,0,1)"; context.globalAlpha = 1; context.lineWidth = object.size ?? 40; context.lineCap = "round"; context.lineJoin = "round";
    if (points.length === 1) { context.beginPath(); context.arc(points[0].x, points[0].y, context.lineWidth / 2, 0, Math.PI * 2); context.fill(); }
    else traceWhiteboardPath(context, points);
    context.restore(); return;
  }
  if (object.strokeStyle === "calligraphy") {
    drawWhiteboardCalligraphyRibbon(context, object);
    return;
  }
  if (object.strokeStyle === "brush") {
    context.save();
    context.lineCap = "round"; context.lineJoin = "round"; context.globalAlpha *= 0.5; context.lineWidth = Math.max(3, (object.size ?? 18) * 0.62);
    traceWhiteboardPath(context, points);
    const bristleOffsets = [-0.34, -0.18, 0, 0.19, 0.36];
    bristleOffsets.forEach((offset, index) => {
      context.globalAlpha = (object.opacity ?? 1) * (0.34 + index * 0.08);
      context.lineWidth = Math.max(1.25, (object.size ?? 18) * (index % 2 ? 0.09 : 0.055));
      traceWhiteboardPath(context, points, offset * (object.size ?? 18), Math.sin(index * 1.7) * (object.size ?? 18) * 0.13);
    });
    context.restore();
    return;
  }
  traceWhiteboardPath(context, points);
}

function whiteboardYouTubeId(value) {
  try {
    const url = new URL(String(value).trim());
    const host = url.hostname.replace(/^www\./, "");
    const candidate = host === "youtu.be" ? url.pathname.slice(1).split("/")[0] : host.endsWith("youtube.com") ? (url.searchParams.get("v") || url.pathname.match(/^\/(?:embed|shorts)\/([^/?#]+)/)?.[1]) : "";
    return /^[A-Za-z0-9_-]{6,15}$/.test(candidate ?? "") ? candidate : "";
  } catch { return ""; }
}

function addWhiteboardYouTubeVideo(videoId) {
  const canvas = whiteboardCanvas();
  if (!videoId || !canvas) return false;
  pushWhiteboardHistory();
  const width = Math.min(640, canvas.width * 0.7), height = width * 9 / 16;
  const object = createWhiteboardObject("youtube", { videoId, x: (canvas.width - width) / 2, y: Math.max(20, (canvas.height - height) / 2), width, height });
  whiteboardObjects.push(object); whiteboardSelectedObjectId = object.id; renderWhiteboardObjects(canvas); saveWhiteboard(canvas); updateWhiteboardHistoryControls();
  setWhiteboardStatus("YouTube video added. Use its header to move it and the corner handle to resize it.");
  return true;
}

function syncWhiteboardYouTubeOverlays(canvas = whiteboardCanvas()) {
  const surface = canvas?.parentElement;
  if (!canvas || !surface) return;
  surface.querySelectorAll("[data-whiteboard-youtube-overlay]").forEach((overlay) => overlay.remove());
  const scaleX = canvas.clientWidth / canvas.width, scaleY = canvas.clientHeight / canvas.height;
  whiteboardObjects.filter((object) => object.type === "youtube" && object.videoId).forEach((object) => {
    const overlay = document.createElement("section"); overlay.className = "platform-whiteboard-youtube-overlay"; overlay.dataset.whiteboardYoutubeOverlay = object.id;
    const place = () => { overlay.style.left = `${object.x * scaleX}px`; overlay.style.top = `${object.y * scaleY}px`; overlay.style.width = `${object.width * scaleX}px`; overlay.style.height = `${object.height * scaleY}px`; };
    overlay.innerHTML = `<header data-youtube-drag><strong>YouTube Video</strong><span>Drag to move</span></header><iframe src="https://www.youtube-nocookie.com/embed/${escapeHtml(object.videoId)}" title="YouTube video on the whiteboard" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe><button type="button" data-youtube-resize aria-label="Resize YouTube video"></button>`;
    place(); surface.append(overlay);
    const begin = (event, mode) => { event.preventDefault(); const start = { x: event.clientX, y: event.clientY, objectX: object.x, objectY: object.y, width: object.width, height: object.height }; event.currentTarget.setPointerCapture(event.pointerId); whiteboardSelectedObjectId = object.id;
      const move = (moveEvent) => { const dx = (moveEvent.clientX - start.x) / scaleX, dy = (moveEvent.clientY - start.y) / scaleY; if (mode === "move") { object.x = Math.max(0, start.objectX + dx); object.y = Math.max(0, start.objectY + dy); } else { object.width = Math.max(240, start.width + dx); object.height = Math.max(170, start.height + dy); } place(); };
      const end = () => { event.currentTarget.removeEventListener("pointermove", move); event.currentTarget.removeEventListener("pointerup", end); saveWhiteboard(canvas); renderWhiteboardObjects(canvas); };
      event.currentTarget.addEventListener("pointermove", move); event.currentTarget.addEventListener("pointerup", end);
    };
    overlay.querySelector("[data-youtube-drag]").addEventListener("pointerdown", (event) => begin(event, "move"));
    overlay.querySelector("[data-youtube-resize]").addEventListener("pointerdown", (event) => begin(event, "resize"));
  });
}

function traceWhiteboardPolygon(context, object, sides, innerRatio = 1) {
  const centerX = object.x + object.width / 2, centerY = object.y + object.height / 2;
  const points = innerRatio < 1 ? sides * 2 : sides;
  for (let index = 0; index < points; index += 1) {
    const radiusScale = innerRatio < 1 && index % 2 ? innerRatio : 1;
    const angle = -Math.PI / 2 + index * Math.PI * 2 / points;
    const x = centerX + Math.cos(angle) * object.width / 2 * radiusScale;
    const y = centerY + Math.sin(angle) * object.height / 2 * radiusScale;
    if (index) context.lineTo(x, y); else context.moveTo(x, y);
  }
  context.closePath();
}

function drawWhiteboard3DShape(context, object) {
  const bounds = objectBounds(object), x = bounds.x, y = bounds.y, width = bounds.width, height = bounds.height;
  const depth = Math.min(Math.min(width, height) * 0.45, Math.max(10, object.depth ?? Math.min(width, height) * 0.22));
  context.beginPath();
  if (["cube", "rectangular-prism", "triangular-prism", "hexagonal-prism"].includes(object.type)) {
    context.rect(x, y + depth, width - depth, height - depth);
    context.moveTo(x, y + depth); context.lineTo(x + depth, y); context.lineTo(x + width, y); context.lineTo(x + width - depth, y + depth);
    context.moveTo(x + width, y); context.lineTo(x + width, y + height - depth); context.lineTo(x + width - depth, y + height);
  } else if (object.type === "cylinder") {
    context.ellipse(x + width / 2, y + depth / 2, width / 2, depth / 2, 0, 0, Math.PI * 2);
    context.moveTo(x, y + depth / 2); context.lineTo(x, y + height - depth / 2);
    context.moveTo(x + width, y + depth / 2); context.lineTo(x + width, y + height - depth / 2);
    context.ellipse(x + width / 2, y + height - depth / 2, width / 2, depth / 2, 0, 0, Math.PI * 2);
  } else if (object.type === "cone") {
    context.moveTo(x + width / 2, y); context.lineTo(x, y + height - depth / 2);
    context.moveTo(x + width / 2, y); context.lineTo(x + width, y + height - depth / 2);
    context.ellipse(x + width / 2, y + height - depth / 2, width / 2, depth / 2, 0, 0, Math.PI * 2);
  } else if (object.type === "pyramid") {
    context.moveTo(x + width / 2, y); context.lineTo(x, y + height - depth); context.lineTo(x + width / 2, y + height); context.lineTo(x + width, y + height - depth); context.closePath();
    context.moveTo(x + width / 2, y); context.lineTo(x + width / 2, y + height);
  } else if (object.type === "sphere" || object.type === "hemisphere") {
    context.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
    context.moveTo(x, y + height / 2); context.bezierCurveTo(x + width * 0.2, y + height * 0.35, x + width * 0.8, y + height * 0.35, x + width, y + height / 2);
    if (object.type === "sphere") { context.moveTo(x + width / 2, y); context.bezierCurveTo(x + width * 0.35, y + height * 0.2, x + width * 0.35, y + height * 0.8, x + width / 2, y + height); }
  }
  context.stroke();
  const faceColors = { front: object.faceColors?.front ?? object.color ?? "#12384d", side: object.faceColors?.side ?? object.color ?? "#287da0", top: object.faceColors?.top ?? object.color ?? "#6aa9bf" };
  const strokeFace = (face, trace, fillTrace = trace) => { const color = faceColors[face]; context.save(); if (object.fillColor || object.faceColors?.[face]) { context.save(); context.globalAlpha = 0.2; context.fillStyle = object.fillColor || color; context.beginPath(); fillTrace(); context.fill(); context.restore(); } context.strokeStyle = color; context.beginPath(); trace(); context.stroke(); context.restore(); };
  if (["cube", "rectangular-prism", "triangular-prism", "hexagonal-prism"].includes(object.type)) {
    strokeFace("front", () => context.rect(x, y + depth, width - depth, height - depth));
    strokeFace("top", () => { context.moveTo(x, y + depth); context.lineTo(x + depth, y); context.lineTo(x + width, y); context.lineTo(x + width - depth, y + depth); context.closePath(); });
    strokeFace("side", () => { context.moveTo(x + width - depth, y + depth); context.lineTo(x + width, y); context.lineTo(x + width, y + height - depth); context.lineTo(x + width - depth, y + height); context.closePath(); });
    if (object.type === "triangular-prism") strokeFace("front", () => { context.moveTo(x, y + height - depth); context.lineTo(x + (width - depth) / 2, y + depth); context.lineTo(x + width - depth, y + height - depth); context.closePath(); });
    if (object.type === "hexagonal-prism") strokeFace("front", () => { context.moveTo(x, y + height / 2); context.lineTo(x + depth, y + depth); context.lineTo(x + width - depth, y + depth); context.lineTo(x + width, y + height / 2); context.closePath(); });
  } else if (object.type === "cylinder") {
    strokeFace("top", () => context.ellipse(x + width / 2, y + depth / 2, width / 2, depth / 2, 0, 0, Math.PI * 2));
    strokeFace("side", () => { context.moveTo(x, y + depth / 2); context.lineTo(x, y + height - depth / 2); context.moveTo(x + width, y + depth / 2); context.lineTo(x + width, y + height - depth / 2); }, () => { context.moveTo(x, y + depth / 2); context.lineTo(x, y + height - depth / 2); context.lineTo(x + width, y + height - depth / 2); context.lineTo(x + width, y + depth / 2); context.closePath(); });
    strokeFace("front", () => context.ellipse(x + width / 2, y + height - depth / 2, width / 2, depth / 2, 0, 0, Math.PI * 2));
  } else if (object.type === "pyramid") {
    strokeFace("front", () => { context.moveTo(x + width / 2, y); context.lineTo(x, y + height - depth); context.lineTo(x + width / 2, y + height); context.closePath(); });
    strokeFace("side", () => { context.moveTo(x + width / 2, y); context.lineTo(x + width / 2, y + height); context.lineTo(x + width, y + height - depth); context.closePath(); });
    strokeFace("top", () => { context.moveTo(x, y + height - depth); context.lineTo(x + width / 2, y + height); context.lineTo(x + width, y + height - depth); context.closePath(); });
  } else if (object.type === "cone") {
    strokeFace("side", () => { context.moveTo(x + width / 2, y); context.lineTo(x, y + height - depth / 2); context.moveTo(x + width / 2, y); context.lineTo(x + width, y + height - depth / 2); }, () => { context.moveTo(x + width / 2, y); context.lineTo(x, y + height - depth / 2); context.lineTo(x + width, y + height - depth / 2); context.closePath(); });
    strokeFace("front", () => context.ellipse(x + width / 2, y + height - depth / 2, width / 2, depth / 2, 0, 0, Math.PI * 2));
  } else if (["sphere", "hemisphere"].includes(object.type)) {
    strokeFace("front", () => context.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, Math.PI * 2));
    strokeFace("side", () => { context.moveTo(x + width / 2, y); context.bezierCurveTo(x + width * 0.35, y + height * 0.2, x + width * 0.35, y + height * 0.8, x + width / 2, y + height); });
    strokeFace("top", () => { context.moveTo(x, y + height / 2); context.bezierCurveTo(x + width * 0.2, y + height * 0.35, x + width * 0.8, y + height * 0.35, x + width, y + height / 2); });
  }
  if (object.shapeLabel) {
    const name = ({ "rectangular-prism": "Rectangular Prism", "triangular-prism": "Triangular Prism", "hexagonal-prism": "Hexagonal Prism", cylinder: "Cylinder", pyramid: "Pyramid", hemisphere: "Hemisphere" })[object.type] ?? "3D Shape";
    context.save();
    context.font = "800 18px sans-serif";
    const labelWidth = context.measureText(name).width + 20;
    const labelX = x + width / 2 - labelWidth / 2, labelY = y + height + 8;
    context.fillStyle = "rgba(255,255,255,0.94)"; context.strokeStyle = "#12384d"; context.lineWidth = 1.5;
    context.fillRect(labelX, labelY, labelWidth, 30); context.strokeRect(labelX, labelY, labelWidth, 30);
    context.fillStyle = "#12384d"; context.fillText(name, labelX + 10, labelY + 21);
    context.restore();
  }
}

function whiteboardPixelsPerUnit(unit) {
  return ({ mm: 3.78, cm: 37.8, m: 3780, in: 96, ft: 1152, yd: 3456 })[unit] ?? 37.8;
}

function whiteboardDimensionValue(object, unit = object.unit) {
  return Math.hypot(object.width, object.height) / whiteboardPixelsPerUnit(unit);
}

function suggestedWhiteboardDimensionLabel(start, end) {
  const dx = Math.abs(end.x - start.x), dy = Math.abs(end.y - start.y);
  const selected = whiteboardObjects.find((object) => object.id === whiteboardSelectedObjectId);
  if (selected && ["ellipse", "cylinder", "sphere"].includes(selected.type)) {
    const bounds = objectBounds(selected), center = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
    const startAtCenter = Math.hypot(start.x - center.x, start.y - center.y) <= Math.min(bounds.width, bounds.height) * 0.18;
    const endAtCenter = Math.hypot(end.x - center.x, end.y - center.y) <= Math.min(bounds.width, bounds.height) * 0.18;
    if (startAtCenter || endAtCenter) return { label: "Radius", tip: "A radius goes from the center of a round shape to its outside edge." };
    return { label: "Diameter", tip: "A diameter crosses a round shape from one outside edge to the opposite outside edge." };
  }
  if (dy > dx * 1.35) return { label: "Height", tip: "Look at the direction of the laser. A mostly vertical measurement usually describes height." };
  if (dx > dy * 1.35) return { label: "Length", tip: "Look at the direction of the laser. A mostly horizontal measurement usually describes length." };
  return { label: "Length", tip: "The laser follows the longest direction between the two selected points, so length is the clearest general label." };
}

function drawWhiteboardDimension(context, object) {
  const x2 = object.x + object.width, y2 = object.y + object.height, angle = Math.atan2(object.height, object.width);
  const annotationOffset = Number(object.annotationOffset ?? 18);
  const normalX = -Math.sin(angle) * annotationOffset, normalY = Math.cos(angle) * annotationOffset;
  context.save(); context.strokeStyle = object.color ?? "#b52222"; context.fillStyle = object.color ?? "#b52222"; context.lineWidth = object.size ?? 3;
  context.beginPath(); context.moveTo(object.x, object.y); context.lineTo(object.x + normalX, object.y + normalY); context.moveTo(x2, y2); context.lineTo(x2 + normalX, y2 + normalY); context.moveTo(object.x + normalX, object.y + normalY); context.lineTo(x2 + normalX, y2 + normalY); context.stroke();
  const arrow = (x, y, direction) => { context.beginPath(); context.moveTo(x, y); context.lineTo(x + 12 * Math.cos(direction + 0.5), y + 12 * Math.sin(direction + 0.5)); context.lineTo(x + 12 * Math.cos(direction - 0.5), y + 12 * Math.sin(direction - 0.5)); context.closePath(); context.fill(); };
  arrow(object.x + normalX, object.y + normalY, angle); arrow(x2 + normalX, y2 + normalY, angle + Math.PI);
  const value = whiteboardDimensionValue(object); const digits = object.unit === "mm" ? 0 : 2; const text = `${object.label || "Length"}: ${value.toFixed(digits)} ${object.unit}`;
  const compareUnit = object.compareUnit ?? (object.unit === "mm" ? "cm" : "mm"); const compareValue = whiteboardDimensionValue(object, compareUnit); const compareDigits = compareUnit === "mm" ? 0 : compareUnit === "m" ? 3 : 2; const comparison = `This is the same as ${compareValue.toFixed(compareDigits)} ${compareUnit}`;
  context.font = "700 18px sans-serif"; const textWidth = Math.max(context.measureText(text).width, context.measureText(comparison).width); const midX = (object.x + x2) / 2 + normalX, midY = (object.y + y2) / 2 + normalY; context.translate(midX, midY); context.rotate(angle); context.fillStyle = "rgba(255,255,255,0.94)"; context.fillRect(-textWidth / 2 - 7, -25, textWidth + 14, 49); context.fillStyle = object.color ?? "#b52222"; context.fillText(text, -textWidth / 2, -6); context.font = "600 15px sans-serif"; context.fillText(comparison, -textWidth / 2, 15);
  const drawUnitKey = (unit, y, color) => { const keyLength = whiteboardPixelsPerUnit(unit); context.save(); context.strokeStyle = color; context.fillStyle = color; context.lineWidth = 2; context.beginPath(); context.moveTo(-keyLength / 2, y); context.lineTo(keyLength / 2, y); context.moveTo(-keyLength / 2, y - 6); context.lineTo(-keyLength / 2, y + 6); context.moveTo(keyLength / 2, y - 6); context.lineTo(keyLength / 2, y + 6); context.stroke(); context.font = "700 13px sans-serif"; const keyText = `1 ${unit}`; const keyTextWidth = context.measureText(keyText).width; context.fillStyle = "rgba(255,255,255,0.94)"; context.fillRect(-keyTextWidth / 2 - 4, y + 5, keyTextWidth + 8, 18); context.fillStyle = color; context.fillText(keyText, -keyTextWidth / 2, y + 18); context.restore(); };
  drawUnitKey(object.unit, 39, object.color ?? "#b52222"); drawUnitKey(compareUnit, 71, "#1769aa"); context.restore();
}

function drawWhiteboardLaserPreview(context) {
  const start = whiteboardPendingDimension?.start;
  const end = whiteboardPendingDimension?.end ?? whiteboardPendingDimension?.current;
  if (!start) return;
  context.save();
  if (end) {
    context.beginPath();
    context.moveTo(start.x, start.y);
    context.lineTo(end.x, end.y);
    context.strokeStyle = "rgba(255, 76, 76, 0.48)";
    context.lineWidth = 8;
    context.shadowColor = "#ff1f1f";
    context.shadowBlur = 18;
    context.stroke();
    context.beginPath();
    context.moveTo(start.x, start.y);
    context.lineTo(end.x, end.y);
    context.strokeStyle = "rgba(255, 238, 238, 0.96)";
    context.lineWidth = 2;
    context.shadowBlur = 7;
    context.stroke();
  }
  const glow = context.createRadialGradient(start.x, start.y, 1, start.x, start.y, 22);
  glow.addColorStop(0, "rgba(255,255,255,1)");
  glow.addColorStop(0.18, "rgba(255,48,48,1)");
  glow.addColorStop(0.52, "rgba(255,31,31,0.5)");
  glow.addColorStop(1, "rgba(255,31,31,0)");
  context.fillStyle = glow;
  context.shadowColor = "#ff1f1f";
  context.shadowBlur = 14;
  context.beginPath();
  context.arc(start.x, start.y, 22, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#ffffff";
  context.beginPath();
  context.arc(start.x, start.y, 3, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function whiteboardPointInPolygon(point, polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index++) {
    const a = polygon[index], b = polygon[previous];
    const crosses = (a.y > point.y) !== (b.y > point.y) && point.x < (b.x - a.x) * (point.y - a.y) / ((b.y - a.y) || 0.0001) + a.x;
    if (crosses) inside = !inside;
  }
  return inside;
}

function updateWhiteboardLassoBounds() {
  if (whiteboardLassoPoints.length < 3) { whiteboardLassoBounds = null; return; }
  const xs = whiteboardLassoPoints.map((point) => point.x), ys = whiteboardLassoPoints.map((point) => point.y);
  whiteboardLassoBounds = { x: Math.min(...xs), y: Math.min(...ys), width: Math.max(1, Math.max(...xs) - Math.min(...xs)), height: Math.max(1, Math.max(...ys) - Math.min(...ys)) };
}

function whiteboardLassoObjectIds() {
  return whiteboardObjects.filter((object) => { const bounds = objectBounds(object); return bounds && whiteboardPointInPolygon({ x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 }, whiteboardLassoPoints); }).map((object) => object.id);
}

function whiteboardLassoIntersectingObjectIds() {
  if (!whiteboardLassoBounds) return [];
  const area = whiteboardLassoBounds;
  return whiteboardObjects.filter((object) => { const bounds = objectBounds(object); return bounds && bounds.x < area.x + area.width && bounds.x + bounds.width > area.x && bounds.y < area.y + area.height && bounds.y + bounds.height > area.y; }).map((object) => object.id);
}

function clearWhiteboardLassoChoice() {
  whiteboardLassoPoints = []; whiteboardLassoBounds = null; whiteboardSelectionDownload = "";
  const dialog = document.querySelector("[data-whiteboard-lasso-confirmation]"); if (dialog) dialog.hidden = true;
  renderWhiteboardObjects();
}

function useWhiteboardLassoCutout() {
  const result = whiteboardSelectionCanvas();
  if (!result) return false;
  const selectedIds = new Set(whiteboardLassoIntersectingObjectIds()), source = result.canvas.toDataURL("image/png"), image = new Image();
  pushWhiteboardHistory(); whiteboardObjects = whiteboardObjects.filter((object) => !selectedIds.has(object.id));
  const cutout = createWhiteboardObject("image", { x: result.bounds.x, y: result.bounds.y, width: result.bounds.width, height: result.bounds.height, src: source, element: image, lassoCutout: true, rotation: 0 });
  whiteboardObjects.push(cutout); whiteboardSelectedObjectId = cutout.id; whiteboardSelectionDownload = source; whiteboardLassoPoints = []; whiteboardLassoBounds = null;
  image.addEventListener("load", () => { renderWhiteboardObjects(); saveWhiteboard(); updateWhiteboardHistoryControls(); }, { once: true }); image.src = source;
  const dialog = document.querySelector("[data-whiteboard-lasso-confirmation]"); if (dialog) dialog.hidden = true;
  setWhiteboardStatus("Cutout created as a separate movable image."); return true;
}

function deleteWhiteboardLassoCutout() {
  if (!whiteboardLassoBounds || whiteboardLassoPoints.length < 3) return false;
  const object = whiteboardObjects.find((item) => item.type === "image" && item.element && whiteboardLassoIntersectingObjectIds().includes(item.id));
  if (!object) { clearWhiteboardLassoChoice(); setWhiteboardStatus("Place the lasso over an image before choosing Delete Cutout."); return false; }
  const width = object.element.naturalWidth || Math.max(1, Math.round(object.width)), height = object.element.naturalHeight || Math.max(1, Math.round(object.height));
  const source = document.createElement("canvas"); source.width = width; source.height = height;
  const context = source.getContext("2d"); context.drawImage(object.element, 0, 0, width, height); context.globalCompositeOperation = "destination-out"; context.beginPath();
  whiteboardLassoPoints.forEach((point, index) => { const x = (point.x - object.x) / object.width * width, y = (point.y - object.y) / object.height * height; if (index) context.lineTo(x, y); else context.moveTo(x, y); });
  context.closePath(); context.fill(); context.globalCompositeOperation = "source-over";
  const result = source.toDataURL("image/png"), image = new Image(); pushWhiteboardHistory(); object.src = result; object.element = image; object.backgroundRemoved = true;
  whiteboardLassoPoints = []; whiteboardLassoBounds = null; const dialog = document.querySelector("[data-whiteboard-lasso-confirmation]"); if (dialog) dialog.hidden = true;
  image.addEventListener("load", () => { renderWhiteboardObjects(); saveWhiteboard(); updateWhiteboardHistoryControls(); }, { once: true }); image.src = result;
  setWhiteboardStatus("The area inside the lasso was deleted. Use Undo to restore it."); return true;
}

function fillWhiteboardLassoCutout(color) {
  if (!whiteboardLassoBounds || whiteboardLassoPoints.length < 3) return false;
  const intersectingIds = whiteboardLassoIntersectingObjectIds();
  const object = whiteboardObjects.find((item) => item.type === "image" && item.element && intersectingIds.includes(item.id));
  if (!object) { clearWhiteboardLassoChoice(); setWhiteboardStatus("Place the lasso over an image before replacing its cutout color."); return false; }
  const width = object.element.naturalWidth || Math.max(1, Math.round(object.width)), height = object.element.naturalHeight || Math.max(1, Math.round(object.height));
  const source = document.createElement("canvas"); source.width = width; source.height = height;
  const context = source.getContext("2d"); context.drawImage(object.element, 0, 0, width, height); context.fillStyle = color; context.beginPath();
  whiteboardLassoPoints.forEach((point, index) => { const x = (point.x - object.x) / object.width * width, y = (point.y - object.y) / object.height * height; if (index) context.lineTo(x, y); else context.moveTo(x, y); });
  context.closePath(); context.fill();
  const result = source.toDataURL("image/png"), image = new Image(); pushWhiteboardHistory(); object.src = result; object.element = image;
  whiteboardLassoPoints = []; whiteboardLassoBounds = null; const dialog = document.querySelector("[data-whiteboard-lasso-confirmation]"); if (dialog) dialog.hidden = true;
  image.addEventListener("load", () => { renderWhiteboardObjects(); saveWhiteboard(); updateWhiteboardHistoryControls(); }, { once: true }); image.src = result;
  setWhiteboardStatus(`The cutout was replaced with the matched color ${color}. Use Undo to restore it.`); return true;
}

function whiteboardSelectionCanvas({ removeBackground = false } = {}) {
  const canvas = whiteboardCanvas();
  if (!canvas || !whiteboardLassoBounds || whiteboardLassoPoints.length < 3) return null;
  const bounds = { x: Math.max(0, Math.floor(whiteboardLassoBounds.x)), y: Math.max(0, Math.floor(whiteboardLassoBounds.y)), width: Math.max(1, Math.ceil(whiteboardLassoBounds.width)), height: Math.max(1, Math.ceil(whiteboardLassoBounds.height)) };
  const savedPoints = whiteboardLassoPoints; whiteboardLassoPoints = []; renderWhiteboardObjects(canvas);
  const selection = document.createElement("canvas"); selection.width = bounds.width; selection.height = bounds.height;
  const context = selection.getContext("2d"); context.save(); context.beginPath(); savedPoints.forEach((point, index) => index ? context.lineTo(point.x - bounds.x, point.y - bounds.y) : context.moveTo(point.x - bounds.x, point.y - bounds.y)); context.closePath(); context.clip(); context.drawImage(canvas, bounds.x, bounds.y, bounds.width, bounds.height, 0, 0, bounds.width, bounds.height); context.restore();
  whiteboardLassoPoints = savedPoints; renderWhiteboardObjects(canvas);
  if (removeBackground) {
    const pixels = context.getImageData(0, 0, selection.width, selection.height);
    for (let index = 0; index < pixels.data.length; index += 4) {
      const red = pixels.data[index], green = pixels.data[index + 1], blue = pixels.data[index + 2];
      const light = (red + green + blue) / 3 > 218, neutral = Math.max(red, green, blue) - Math.min(red, green, blue) < 38;
      if (light && neutral) pixels.data[index + 3] = 0;
    }
    context.putImageData(pixels, 0, 0);
  }
  return { canvas: selection, bounds };
}

async function copySelectedWhiteboardObjectAsImage() {
  const canvas = whiteboardCanvas();
  const object = whiteboardObjects.find((item) => item.id === whiteboardSelectedObjectId);
  if (!canvas || !object) { setWhiteboardStatus("Right-click a whiteboard object before choosing Copy Image."); return; }
  const bounds = objectBounds(object), padding = object.type === "image" ? 0 : 12;
  const crop = { x: Math.max(0, Math.floor(bounds.x - padding)), y: Math.max(0, Math.floor(bounds.y - padding)), width: Math.max(1, Math.ceil(bounds.width + padding * 2)), height: Math.max(1, Math.ceil(bounds.height + padding * 2)) };
  const imageCanvas = document.createElement("canvas"); imageCanvas.width = crop.width; imageCanvas.height = crop.height;
  if (object.type === "image" && object.element) imageCanvas.getContext("2d").drawImage(object.element, 0, 0, crop.width, crop.height);
  else {
    const selectedId = whiteboardSelectedObjectId, savedLasso = whiteboardLassoPoints; whiteboardSelectedObjectId = ""; whiteboardLassoPoints = []; renderWhiteboardObjects(canvas);
    imageCanvas.getContext("2d").drawImage(canvas, crop.x, crop.y, crop.width, crop.height, 0, 0, crop.width, crop.height);
    whiteboardSelectedObjectId = selectedId; whiteboardLassoPoints = savedLasso; renderWhiteboardObjects(canvas);
  }
  whiteboardClipboard = structuredClone(serializableWhiteboardObjects().find((item) => item.id === object.id));
  try {
    const blob = await new Promise((resolve) => imageCanvas.toBlob(resolve, "image/png"));
    if (!blob || !navigator.clipboard?.write || typeof ClipboardItem === "undefined") throw new Error("clipboard-image-unavailable");
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    setWhiteboardStatus("Image copied. Paste it into a document, message, or another supported app.");
  } catch {
    setWhiteboardStatus("The browser blocked image clipboard access. The object was copied for Ctrl+V inside this whiteboard.");
  }
}

function downloadWhiteboardImage(source, name = "whiteboard-image.png") {
  const link = document.createElement("a"); link.download = name; link.href = source; link.click();
}

const PIXEL_PALETTE = ["#000000", "#ffffff", "#12384d", "#287da0", "#55a875", "#f0a52b", "#c83b32", "#7449a8", "#f4d35e", "#ee8fb3", "#7bdff2", "#b2f7a5", "#8d6e63", "#9aa7ad", "#243b75", "#f7f3e8"];
const PIXEL_8_BIT_PALETTE = Array.from({ length: 256 }, (_, value) => { const r = Math.round(((value >> 5) & 7) * 255 / 7), g = Math.round(((value >> 2) & 7) * 255 / 7), b = Math.round((value & 3) * 255 / 3); return `#${[r,g,b].map((part) => part.toString(16).padStart(2,"0")).join("")}`; });
function freshPixelFrame(size = pixelStudio.size) { return Array(size * size).fill("#ffffff00"); }
function pixelColorDistance(a, b) { const rgb = (value) => value.match(/[\da-f]{2}/gi)?.map((part) => parseInt(part, 16)) ?? [0, 0, 0]; const aa = rgb(a), bb = rgb(b); return aa.reduce((sum, value, index) => sum + (value - bb[index]) ** 2, 0); }
function pixelPalette() { const count = pixelStudio.bits === 24 ? 16 : 2 ** pixelStudio.bits; if (!pixelStudio.palette.length) pixelStudio.palette = [...PIXEL_PALETTE, ...PIXEL_8_BIT_PALETTE.slice(16)]; return pixelStudio.palette.slice(0, count); }
function nearestPixelColor(color) { if (pixelStudio.bits === 24) return String(color).slice(0, 7).toLowerCase(); return pixelPalette().reduce((best, candidate) => pixelColorDistance(color, candidate) < pixelColorDistance(color, best) ? candidate : best, pixelPalette()[0]); }
function pixelColorLabel(index) { return pixelStudio.bits === 24 ? pixelPalette()[index].toUpperCase() : index.toString(2).padStart(pixelStudio.bits, "0"); }
function randomPixelPalette() { const count = pixelStudio.bits === 24 ? 16 : Math.min(16, 2 ** pixelStudio.bits), next = Array.from({ length: count }, (_, index) => { if (pixelStudio.bits === 1) return index ? "#ffffff" : "#000000"; const hue = Math.round((index * 360 / count + Math.random() * 28) % 360), saturation = 55 + Math.round(Math.random() * 35), lightness = 32 + Math.round(Math.random() * 45); const temporary = document.createElement("canvas").getContext("2d"); temporary.fillStyle = `hsl(${hue} ${saturation}% ${lightness}%)`; temporary.fillRect(0, 0, 1, 1); const [r,g,b] = temporary.getImageData(0,0,1,1).data; return `#${[r,g,b].map((value) => value.toString(16).padStart(2,"0")).join("")}`; }); pixelStudio.palette = [...next, ...pixelStudio.palette.slice(count)]; if (pixelStudio.bits !== 24) pixelStudio.frames = pixelStudio.frames.map((frame) => frame.map((color) => color.endsWith("00") ? color : nearestPixelColor(color))); pixelStudio.pixels = [...pixelStudio.frames[pixelStudio.frameIndex]]; renderPixelStudio(); }
function pixelFrameCanvas(frame = pixelStudio.pixels, scale = 16) { const canvas = document.createElement("canvas"); canvas.width = pixelStudio.size * scale; canvas.height = pixelStudio.size * scale; const context = canvas.getContext("2d"); context.imageSmoothingEnabled = false; frame.forEach((color, index) => { if (color.endsWith("00")) return; context.fillStyle = color; context.fillRect(index % pixelStudio.size * scale, Math.floor(index / pixelStudio.size) * scale, scale, scale); }); return canvas; }
function saveCurrentPixelFrame() { pixelStudio.frames[pixelStudio.frameIndex] = [...pixelStudio.pixels]; }
function renderPixelStudio() {
  const canvas = document.querySelector("[data-pixel-canvas]"); if (!canvas) return;
  const context = canvas.getContext("2d"), cell = canvas.width / pixelStudio.size; context.clearRect(0, 0, canvas.width, canvas.height); context.fillStyle = "#fff"; context.fillRect(0, 0, canvas.width, canvas.height);
  pixelStudio.pixels.forEach((color, index) => { if (!color.endsWith("00")) { context.fillStyle = color; context.fillRect(index % pixelStudio.size * cell, Math.floor(index / pixelStudio.size) * cell, cell, cell); } });
  context.strokeStyle = "rgba(18,56,77,.22)"; context.lineWidth = 1; for (let line = 0; line <= pixelStudio.size; line += 1) { const point = Math.round(line * cell) + .5; context.beginPath(); context.moveTo(point, 0); context.lineTo(point, canvas.height); context.stroke(); context.beginPath(); context.moveTo(0, point); context.lineTo(canvas.width, point); context.stroke(); }
  const frames = document.querySelector("[data-pixel-frames]"); if (frames) frames.innerHTML = pixelStudio.frames.map((frame, index) => `<button type="button" data-action="pixel-select-frame" data-pixel-frame="${index}" aria-pressed="${index === pixelStudio.frameIndex}"><img src="${pixelFrameCanvas(frame, 4).toDataURL()}" alt="Frame ${index + 1}"><span>${index + 1}</span></button>`).join("");
  const palette = document.querySelector("[data-pixel-palette]"), visiblePalette = pixelPalette().slice(0, 16); if (palette) palette.innerHTML = visiblePalette.map((color, index) => `<label class="platform-pixel-palette-color"><button type="button" data-action="pixel-select-color" data-pixel-palette-index="${index}" style="--pixel-palette-color:${color}" aria-label="Select ${pixelColorLabel(index)}"></button><code>${pixelColorLabel(index)}</code><input type="color" data-pixel-palette-color="${index}" value="${color}" aria-label="Change ${pixelColorLabel(index)}"></label>`).join("");
  const paletteHelp = document.querySelector("[data-pixel-palette-help]"); if (paletteHelp) paletteHelp.textContent = pixelStudio.bits <= 4 ? `All ${2 ** pixelStudio.bits} colors available in ${pixelStudio.bits}-bit color are shown. Select one to draw or change its color box.` : pixelStudio.bits === 8 ? "The 8-bit canvas uses 256 colors for image detail. Its first 16 drawing colors are shown and editable here." : "Full Color preserves the many colors in a photograph. These 16 colors are convenient drawing shortcuts; the color picker can choose any color.";
  const preview = document.querySelector("[data-pixel-preview]"); if (preview) { const previewContext = preview.getContext("2d"); previewContext.imageSmoothingEnabled = false; previewContext.clearRect(0, 0, preview.width, preview.height); previewContext.drawImage(pixelFrameCanvas(pixelStudio.frames[pixelStudio.frameIndex] ?? pixelStudio.pixels, 4), 0, 0, preview.width, preview.height); }
}
function startPixelStudioPreview() { window.clearInterval(pixelStudioPreviewTimer); let index = 0; pixelStudioPreviewTimer = window.setInterval(() => { const preview = document.querySelector("[data-pixel-preview]"); if (!preview || document.querySelector("[data-pixel-studio]")?.hidden) return; const context = preview.getContext("2d"); context.imageSmoothingEnabled = false; context.clearRect(0, 0, preview.width, preview.height); context.drawImage(pixelFrameCanvas(pixelStudio.frames[index % pixelStudio.frames.length], 4), 0, 0, preview.width, preview.height); index += 1; }, Number(document.querySelector("[data-pixel-speed]")?.value ?? 400)); }
function openPixelStudio() { if (!pixelStudio.frames.length) { pixelStudio.pixels = freshPixelFrame(); pixelStudio.frames = [[...pixelStudio.pixels]]; pixelStudio.frameIndex = 0; } const dialog = document.querySelector("[data-pixel-studio]"); if (dialog) { dialog.hidden = false; const canvas = dialog.querySelector("[data-pixel-canvas]"), gifInput = dialog.querySelector("[data-pixel-gif]"); if (gifInput && !gifInput.dataset.pixelUploadBound) { gifInput.dataset.pixelUploadBound = "true"; gifInput.addEventListener("change", async (event) => { event.stopPropagation(); const input = event.currentTarget, file = input.files?.[0]; if (!file) return; const uploadLabel = input.closest("label"); setWhiteboardStatus(`Selected ${file.name}. Opening the GIF now…`); if (uploadLabel) uploadLabel.dataset.loading = "true"; input.disabled = true; try { await importPixelGif(file); } catch { setWhiteboardStatus("The selected GIF could not be opened. Try a smaller GIF or update Chrome on the Chromebook."); } finally { input.disabled = false; input.value = ""; if (uploadLabel) delete uploadLabel.dataset.loading; } }); } if (canvas && !canvas.dataset.pixelBound) { canvas.dataset.pixelBound = "true"; canvas.addEventListener("pointerdown", (event) => { event.preventDefault(); pixelStudio.drawing = true; canvas.setPointerCapture(event.pointerId); setPixelAtEvent(event); }); canvas.addEventListener("pointermove", (event) => { if (pixelStudio.drawing) setPixelAtEvent(event); }); const stop = () => { pixelStudio.drawing = false; }; canvas.addEventListener("pointerup", stop); canvas.addEventListener("pointercancel", stop); } renderPixelStudio(); startPixelStudioPreview(); canvas?.focus(); } }
function setPixelAtEvent(event) { const canvas = event.currentTarget, rect = canvas.getBoundingClientRect(), x = Math.floor((event.clientX - rect.left) / rect.width * pixelStudio.size), y = Math.floor((event.clientY - rect.top) / rect.height * pixelStudio.size); if (x < 0 || y < 0 || x >= pixelStudio.size || y >= pixelStudio.size) return; const color = nearestPixelColor(document.querySelector("[data-pixel-color]")?.value ?? "#12384d"); pixelStudio.pixels[y * pixelStudio.size + x] = color; saveCurrentPixelFrame(); renderPixelStudio(); }
function selectedImageToPixels() { const object = whiteboardObjects.find((item) => item.id === whiteboardSelectedObjectId && item.type === "image"); if (!object) { setWhiteboardStatus("Select a pasted or uploaded image first, then reopen Pixel Studio."); return; } const image = object.element; if (!image?.complete) return; const sample = document.createElement("canvas"); sample.width = pixelStudio.size; sample.height = pixelStudio.size; const context = sample.getContext("2d", { willReadFrequently: true }); context.drawImage(image, 0, 0, pixelStudio.size, pixelStudio.size); const data = context.getImageData(0, 0, sample.width, sample.height).data; pixelStudio.pixels = Array.from({ length: pixelStudio.size ** 2 }, (_, index) => data[index * 4 + 3] < 24 ? "#ffffff00" : nearestPixelColor(`#${[0,1,2].map((offset) => data[index * 4 + offset].toString(16).padStart(2, "0")).join("")}`)); saveCurrentPixelFrame(); renderPixelStudio(); setWhiteboardStatus("The selected image was turned into editable pixels."); }
function imageDataToPixelFrame(data) { return Array.from({ length: pixelStudio.size ** 2 }, (_, index) => data[index * 4 + 3] < 24 ? "#ffffff00" : nearestPixelColor(`#${[0,1,2].map((offset) => data[index * 4 + offset].toString(16).padStart(2, "0")).join("")}`)); }
async function importPixelGif(file) {
  if (!file || (file.type !== "image/gif" && !/\.gif$/i.test(file.name ?? ""))) { setWhiteboardStatus("That file is not a GIF. Choose a file whose name ends in .gif."); return false; }
  if (typeof window.ImageDecoder !== "function") { setWhiteboardStatus("This browser version cannot separate animated GIF frames. Update Chrome on the Chromebook, then try the file again."); return false; }
  try {
    setWhiteboardStatus("Opening the GIF and separating its frames…");
    const decoder = new window.ImageDecoder({ data: await file.arrayBuffer(), type: "image/gif" }); await decoder.tracks.ready; const importLimit = document.querySelector("[data-pixel-import-more]")?.checked ? 48 : 12, availableFrames = decoder.tracks.selectedTrack?.frameCount ?? 1, frameCount = Math.min(importLimit, availableFrames), frames = [], sourceFrames = [];
    for (let frameIndex = 0; frameIndex < frameCount; frameIndex += 1) { const decoded = await decoder.decode({ frameIndex }); const original = document.createElement("canvas"), originalWidth = decoded.image.displayWidth || decoded.image.codedWidth || pixelStudio.size, originalHeight = decoded.image.displayHeight || decoded.image.codedHeight || pixelStudio.size, scale = Math.min(1, 1600 / Math.max(originalWidth, originalHeight)); original.width = Math.max(1, Math.round(originalWidth * scale)); original.height = Math.max(1, Math.round(originalHeight * scale)); original.getContext("2d").drawImage(decoded.image, 0, 0, original.width, original.height); sourceFrames.push(original.toDataURL("image/png")); const sample = document.createElement("canvas"); sample.width = pixelStudio.size; sample.height = pixelStudio.size; const context = sample.getContext("2d", { willReadFrequently: true }); context.imageSmoothingEnabled = false; context.drawImage(decoded.image, 0, 0, pixelStudio.size, pixelStudio.size); frames.push(imageDataToPixelFrame(context.getImageData(0, 0, pixelStudio.size, pixelStudio.size).data)); decoded.image.close(); }
    decoder.close(); pixelStudio.frames = frames.length ? frames : [freshPixelFrame()]; pixelStudio.sourceFrames = sourceFrames; pixelStudio.frameIndex = 0; pixelStudio.pixels = [...pixelStudio.frames[0]]; renderPixelStudio(); startPixelStudioPreview(); setWhiteboardStatus(`${pixelStudio.frames.length} GIF frame${pixelStudio.frames.length === 1 ? "" : "s"} from ${file.name} opened as a bit-based editable animation.${availableFrames > frameCount ? ` The GIF has ${availableFrames} frames; turn on Advanced GIF import to open up to 48.` : ""}`); return true;
  } catch { setWhiteboardStatus(`The file ${file.name} could not be separated into frames. Try a smaller GIF or another GIF file.`); return false; }
}
function gifUrlFromClipboardText(value, isHtml = false) { const text = String(value ?? "").trim(); if (!text) return ""; if (isHtml) { const documentCopy = new DOMParser().parseFromString(text, "text/html"); const sources = [...documentCopy.querySelectorAll("img")].flatMap((image) => [image.currentSrc, image.src, image.getAttribute("data-src")]).filter(Boolean); return sources.find((source) => /^https?:\/\//i.test(source) && /\.gif(?:$|[?#])/i.test(source)) ?? sources.find((source) => /^https?:\/\//i.test(source)) ?? ""; } const match = text.match(/https?:\/\/[^\s<>"']+/i); return match?.[0] ?? ""; }
async function importPixelGifUrl(url) {
  const fallback = document.querySelector("[data-pixel-gif-fallback]"), button = document.querySelector('[data-action="pixel-load-gif-url"]');
  if (fallback) fallback.hidden = true;
  if (button) button.disabled = true;
  try {
    const parsed = new URL(String(url ?? "").trim());
    if (!/^https?:$/.test(parsed.protocol)) throw new Error("invalid-address");
    if (fallback) fallback.href = parsed.href;
    setWhiteboardStatus("Checking the GIF address and downloading its frames…");
    const response = await fetch(parsed.href, { mode: "cors" });
    if (!response.ok) throw new Error("download-blocked");
    const blob = await response.blob(), bytes = new Uint8Array(await blob.slice(0, 6).arrayBuffer()), signature = String.fromCharCode(...bytes);
    if (!signature.startsWith("GIF8")) { setWhiteboardStatus("This address is not a direct GIF file. Open it below, then download the GIF and use Upload GIF file."); if (fallback) fallback.hidden = false; return false; }
    await importPixelGif(new File([blob], "copied-website.gif", { type: "image/gif" }));
    return true;
  } catch (error) {
    const invalid = error?.message === "invalid-address";
    setWhiteboardStatus(invalid ? "Enter a complete GIF address beginning with http:// or https://." : "This website prevents Pixel Studio from downloading the GIF directly. Open it below, save the GIF, then use Upload GIF file.");
    if (fallback && !invalid && fallback.href && fallback.getAttribute("href") !== "#") fallback.hidden = false;
    return false;
  } finally { if (button) button.disabled = false; }
}
async function pastePixelGif() {
  try {
    if (!navigator.clipboard?.read) throw new Error(); const items = await navigator.clipboard.read();
    for (const item of items) if (item.types.includes("image/gif")) { await importPixelGif(await item.getType("image/gif")); return; }
    for (const item of items) if (item.types.includes("text/html")) { const url = gifUrlFromClipboardText(await (await item.getType("text/html")).text(), true); if (url) { await importPixelGifUrl(url); return; } }
    for (const item of items) if (item.types.includes("text/plain")) { const url = gifUrlFromClipboardText(await (await item.getType("text/plain")).text()); if (url) { await importPixelGifUrl(url); return; } }
    if (items.some((item) => item.types.some((type) => type.startsWith("image/")))) setWhiteboardStatus("The website copied only a still picture of the GIF. Copy its image address, or download and upload the GIF."); else setWhiteboardStatus("No GIF was found. Copy the GIF or its image address, then paste again.");
  } catch { setWhiteboardStatus("Clipboard access was blocked. Press Ctrl+V or Command+V directly in Pixel Studio, or use Upload GIF."); }
}
function addPixelSpriteToWhiteboard() { const board = whiteboardCanvas(); if (!board) return; const source = pixelFrameCanvas(pixelStudio.pixels, 16).toDataURL("image/png"), image = new Image(); image.onload = () => { pushWhiteboardHistory(); const size = Math.min(320, board.width * .4, board.height * .5); const object = createWhiteboardObject("image", { x: (board.width - size) / 2, y: (board.height - size) / 2, width: size, height: size, src: source, element: image, pixelArt: true }); whiteboardObjects.push(object); whiteboardSelectedObjectId = object.id; renderWhiteboardObjects(); saveWhiteboard(); updateWhiteboardHistoryControls(); setWhiteboardStatus("Pixel sprite added to the whiteboard. It can be moved and resized."); }; image.src = source; }
async function pixelGifFrameImage() { const source = pixelStudio.sourceFrames?.[pixelStudio.frameIndex], treatment = document.querySelector("[data-pixel-photo-treatment]")?.value ?? "natural", image = new Image(); image.src = source || pixelFrameCanvas(pixelStudio.pixels, 24).toDataURL("image/png"); await image.decode(); const longest = Math.max(image.naturalWidth, image.naturalHeight), scale = Math.min(4, Math.max(1, 1200 / longest)), canvas = document.createElement("canvas"); canvas.width = Math.max(1, Math.round(image.naturalWidth * scale)); canvas.height = Math.max(1, Math.round(image.naturalHeight * scale)); const context = canvas.getContext("2d"); context.imageSmoothingEnabled = true; context.imageSmoothingQuality = "high"; context.filter = treatment === "smooth" ? "blur(.35px) saturate(1.05)" : treatment === "vivid" ? "contrast(1.12) saturate(1.2)" : "none"; context.drawImage(image, 0, 0, canvas.width, canvas.height); return canvas; }
async function addPixelGifFrameImageToWhiteboard() { const board = whiteboardCanvas(); if (!board) return; const canvas = await pixelGifFrameImage(), source = canvas.toDataURL("image/png"), image = new Image(); image.onload = () => { pushWhiteboardHistory(); const scale = Math.min(1, board.width * .55 / image.naturalWidth, board.height * .6 / image.naturalHeight), width = image.naturalWidth * scale, height = image.naturalHeight * scale; const object = createWhiteboardObject("image", { x: (board.width - width) / 2, y: (board.height - height) / 2, width, height, src: source, element: image, pixelArt: false }); whiteboardObjects.push(object); whiteboardSelectedObjectId = object.id; renderWhiteboardObjects(); saveWhiteboard(); updateWhiteboardHistoryControls(); setWhiteboardStatus("The selected GIF frame was added as a smooth image on the whiteboard."); }; image.src = source; }
function downloadPixelStudio(source, name) { const link = document.createElement("a"); link.href = source; link.download = name; link.click(); if (String(source).startsWith("blob:")) window.setTimeout(() => URL.revokeObjectURL(source), 1000); }
function newPixelProject({ confirmFirst = true } = {}) { const hasWork = pixelStudio.frames.some((frame) => frame.some((color) => !color.endsWith("00"))); if (confirmFirst && hasWork && !window.confirm("Start a new Pixel Studio project? Save this project first if you want to keep it.")) return false; pixelStudio = { size: 16, bits: 4, frames: [], sourceFrames: [], frameIndex: 0, pixels: [], drawing: false, palette: [...PIXEL_PALETTE, ...PIXEL_8_BIT_PALETTE.slice(16)] }; pixelStudio.pixels = freshPixelFrame(); pixelStudio.frames = [[...pixelStudio.pixels]]; const size = document.querySelector("[data-pixel-size]"), bits = document.querySelector("[data-pixel-bits]"), speed = document.querySelector("[data-pixel-speed]"); if (size) size.value = "16"; if (bits) bits.value = "4"; if (speed) speed.value = "400"; document.querySelectorAll("[data-pixel-level]").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.pixelLevel === "creator"))); renderPixelStudio(); startPixelStudioPreview(); setWhiteboardStatus("A new Creator pixel project is ready."); return true; }
function savePixelProjectFile() { saveCurrentPixelFrame(); const speed = Number(document.querySelector("[data-pixel-speed]")?.value ?? 400), project = { type: "thinkamigbob-pixel-project", version: 1, size: pixelStudio.size, bits: pixelStudio.bits, palette: pixelStudio.palette, frames: pixelStudio.frames, frameIndex: pixelStudio.frameIndex, speed }; downloadPixelStudio(URL.createObjectURL(new Blob([JSON.stringify(project)], { type: "application/json" })), "pixel-studio-project.json"); setWhiteboardStatus("Pixel Studio project saved. Open this file later to continue editing."); }
async function openPixelProjectFile(file) { try { const project = JSON.parse(await file.text()); const validSize = [8,16,24,32,64].includes(project.size), validBits = [1,2,4,8,24].includes(project.bits), validFrames = Array.isArray(project.frames) && project.frames.length >= 1 && project.frames.length <= 120 && project.frames.every((frame) => Array.isArray(frame) && frame.length === project.size ** 2 && frame.every((color) => /^#[0-9a-f]{6}(?:[0-9a-f]{2})?$/i.test(color))); if (project.type !== "thinkamigbob-pixel-project" || !validSize || !validBits || !validFrames) throw new Error(); pixelStudio.size = project.size; pixelStudio.bits = project.bits; pixelStudio.palette = Array.isArray(project.palette) && project.palette.length >= 16 ? [...project.palette.slice(0,256), ...PIXEL_8_BIT_PALETTE].slice(0,256) : [...PIXEL_PALETTE, ...PIXEL_8_BIT_PALETTE.slice(16)]; pixelStudio.frames = project.frames; pixelStudio.frameIndex = Math.min(project.frames.length - 1, Math.max(0, Number(project.frameIndex) || 0)); pixelStudio.pixels = [...pixelStudio.frames[pixelStudio.frameIndex]]; const size = document.querySelector("[data-pixel-size]"), bits = document.querySelector("[data-pixel-bits]"), speed = document.querySelector("[data-pixel-speed]"); if (size) size.value = String(pixelStudio.size); if (bits) bits.value = String(pixelStudio.bits); if (speed) speed.value = String(Math.min(1200, Math.max(100, Number(project.speed) || 400))); document.querySelectorAll("[data-pixel-level]").forEach((button) => button.setAttribute("aria-pressed", "false")); renderPixelStudio(); startPixelStudioPreview(); setWhiteboardStatus(`${pixelStudio.frames.length}-frame Pixel Studio project opened.`); } catch { setWhiteboardStatus("That file is not a valid Pixel Studio project."); } }
function gifLzw(indices, minimumCodeSize) { const clear = 1 << minimumCodeSize, end = clear + 1; let codeSize = minimumCodeSize + 1, next = end + 1, dictionary = new Map(), bytes = [], currentByte = 0, bit = 0; const write = (code) => { for (let i = 0; i < codeSize; i += 1) { currentByte |= ((code >> i) & 1) << bit; bit += 1; if (bit === 8) { bytes.push(currentByte); currentByte = 0; bit = 0; } } }; const reset = () => { dictionary = new Map(); codeSize = minimumCodeSize + 1; next = end + 1; }; reset(); write(clear); let prefix = String(indices[0] ?? 0); for (let i = 1; i < indices.length; i += 1) { const symbol = indices[i], key = `${prefix},${symbol}`; if (dictionary.has(key)) prefix = String(dictionary.get(key)); else { write(Number(prefix)); if (next < 4096) { dictionary.set(key, next++); if (next === (1 << codeSize) && codeSize < 12) codeSize += 1; } else { write(clear); reset(); } prefix = String(symbol); } } write(Number(prefix)); write(end); if (bit) bytes.push(currentByte); return bytes; }
function animatedPixelGif() { const palette = [...pixelStudio.palette, ...PIXEL_8_BIT_PALETTE].slice(0, 256), bytes = [], word = (value) => [value & 255, value >> 8 & 255], text = (value) => [...value].map((character) => character.charCodeAt(0)), paletteIndex = (color) => palette.reduce((best, candidate, index) => pixelColorDistance(color, candidate) < pixelColorDistance(color, palette[best]) ? index : best, 0); bytes.push(...text("GIF89a"), ...word(pixelStudio.size), ...word(pixelStudio.size), 0xf7, 0, 0); palette.forEach((color) => bytes.push(...(color.match(/[\da-f]{2}/gi) ?? ["00","00","00"]).map((part) => parseInt(part, 16)))); bytes.push(0x21,0xff,0x0b,...text("NETSCAPE2.0"),3,1,0,0,0); const delay = Math.max(2, Math.round(Number(document.querySelector("[data-pixel-speed]")?.value ?? 400) / 10)); pixelStudio.frames.forEach((frame) => { const indices = frame.map((color) => color.endsWith("00") ? 1 : paletteIndex(color)); const compressed = gifLzw(indices, 8); bytes.push(0x21,0xf9,4,4,...word(delay),0,0,0x2c,0,0,0,0,...word(pixelStudio.size),...word(pixelStudio.size),0,8); for (let i = 0; i < compressed.length; i += 255) { const block = compressed.slice(i, i + 255); bytes.push(block.length, ...block); } bytes.push(0); }); bytes.push(0x3b); return URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: "image/gif" })); }

function removeSelectedWhiteboardImageBackground(object) {
  if (object?.type !== "image" || !object.element) return false;
  const source = document.createElement("canvas"), width = object.element.naturalWidth || Math.max(1, Math.round(object.width)), height = object.element.naturalHeight || Math.max(1, Math.round(object.height));
  source.width = width; source.height = height;
  const context = source.getContext("2d"); context.drawImage(object.element, 0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, height);
  for (let index = 0; index < pixels.data.length; index += 4) {
    const red = pixels.data[index], green = pixels.data[index + 1], blue = pixels.data[index + 2];
    const light = (red + green + blue) / 3 > 218, neutral = Math.max(red, green, blue) - Math.min(red, green, blue) < 38;
    if (light && neutral) pixels.data[index + 3] = 0;
  }
  context.putImageData(pixels, 0, 0);
  const result = source.toDataURL("image/png"), image = new Image();
  pushWhiteboardHistory(); object.src = result; object.backgroundRemoved = true; object.element = image;
  image.addEventListener("load", () => { renderWhiteboardObjects(); saveWhiteboard(); updateWhiteboardHistoryControls(); }, { once: true }); image.src = result;
  setWhiteboardStatus("Image background removed. The transparent PNG can now be copied or downloaded.");
  if (window.confirm("The image background was removed. Would you like to download the transparent PNG?")) downloadWhiteboardImage(result, "whiteboard-image-no-background.png");
  return true;
}

function pasteWhiteboardClipboard(point = null) {
  if (!whiteboardClipboard) { setWhiteboardStatus("Copy or cut a whiteboard object before pasting."); return false; }
  pushWhiteboardHistory();
  let copy = duplicateWhiteboardObject(whiteboardClipboard);
  if (point) {
    const bounds = objectBounds(copy);
    copy = moveWhiteboardObject(copy, point.x - (bounds.x + bounds.width / 2), point.y - (bounds.y + bounds.height / 2));
  }
  whiteboardObjects.push(copy); whiteboardSelectedObjectId = copy.id;
  hydrateWhiteboardImages(() => renderWhiteboardObjects()); renderWhiteboardObjects(); saveWhiteboard(); updateWhiteboardHistoryControls();
  setWhiteboardStatus("Copied image pasted onto the board."); return true;
}

function addClipboardImageToWhiteboard(blob, point = null) {
  if (!blob || !String(blob.type).startsWith("image/")) { setWhiteboardStatus("The clipboard does not contain an image."); return false; }
  if (blob.size > 6 * 1024 * 1024) { setWhiteboardStatus("The copied image is too large. Use an image smaller than 6 MB."); return false; }
  const reader = new FileReader();
  reader.addEventListener("load", () => {
    const canvas = whiteboardCanvas(), image = new Image();
    if (!canvas) return;
    image.addEventListener("load", () => {
      pushWhiteboardHistory();
      const scale = Math.min((canvas.width * 0.7) / image.width, (canvas.height * 0.7) / image.height, 1), width = image.width * scale, height = image.height * scale;
      const x = point ? Math.max(0, point.x - width / 2) : (canvas.width - width) / 2, y = point ? Math.max(0, point.y - height / 2) : (canvas.height - height) / 2;
      const object = createWhiteboardObject("image", { x, y, width, height, src: String(reader.result), element: image });
      whiteboardObjects.push(object); whiteboardSelectedObjectId = object.id; renderWhiteboardObjects(canvas); saveWhiteboard(canvas); updateWhiteboardHistoryControls();
      setWhiteboardStatus("Copied image pasted onto the board. Drag it to move or resize it.");
    }, { once: true });
    image.src = String(reader.result);
  }, { once: true });
  reader.readAsDataURL(blob);
  return true;
}

function cutSelectedWhiteboardObject() {
  const selected = whiteboardObjects.find((object) => object.id === whiteboardSelectedObjectId);
  if (!selected) { setWhiteboardStatus("Select a whiteboard object before cutting it."); return false; }
  whiteboardClipboard = structuredClone(serializableWhiteboardObjects().find((object) => object.id === selected.id));
  pushWhiteboardHistory(); whiteboardObjects = whiteboardObjects.filter((object) => object.id !== selected.id); whiteboardSelectedObjectId = "";
  renderWhiteboardObjects(); saveWhiteboard(); updateWhiteboardHistoryControls(); setWhiteboardStatus("Object cut. Right-click or press Ctrl+V or Command+V to paste it."); return true;
}

function duplicateSelectedWhiteboardObject() {
  const selected = whiteboardObjects.find((object) => object.id === whiteboardSelectedObjectId);
  if (!selected) { setWhiteboardStatus("Select a whiteboard object before duplicating it."); return false; }
  pushWhiteboardHistory(); const copy = duplicateWhiteboardObject(serializableWhiteboardObjects().find((object) => object.id === selected.id)); whiteboardObjects.push(copy); whiteboardSelectedObjectId = copy.id;
  hydrateWhiteboardImages(() => renderWhiteboardObjects()); renderWhiteboardObjects(); saveWhiteboard(); updateWhiteboardHistoryControls(); setWhiteboardStatus("Selected object duplicated."); return true;
}

function canFillWhiteboardObject(object) {
  return object && [...WHITEBOARD_CLOSED_2D_SHAPES, ...WHITEBOARD_3D_SHAPES, "shape-fragment"].includes(object.type);
}

function fillSelectedWhiteboardObject(object) {
  if (!canFillWhiteboardObject(object)) return false;
  pushWhiteboardHistory();
  object.fillColor = document.querySelector("[data-whiteboard-color]")?.value ?? "#12384d";
  whiteboardSelectedObjectId = object.id;
  renderWhiteboardObjects();
  saveWhiteboard();
  updateWhiteboardHistoryControls();
  setWhiteboardStatus("Shape filled. Use Undo to restore its previous color.");
  return true;
}

function deleteSelectedWhiteboardObject() {
  const selected = whiteboardObjects.find((object) => object.id === whiteboardSelectedObjectId);
  if (!selected) { setWhiteboardStatus("Select a whiteboard object before deleting it."); return false; }
  pushWhiteboardHistory(); whiteboardObjects = whiteboardObjects.filter((object) => object.id !== selected.id); whiteboardSelectedObjectId = "";
  renderWhiteboardObjects(); saveWhiteboard(); updateWhiteboardHistoryControls(); setWhiteboardStatus("Selected object deleted. Use Undo to restore it."); return true;
}

function formatSelectedWhiteboardText(command) {
  const selected = whiteboardObjects.find((object) => object.id === whiteboardSelectedObjectId);
  if (selected?.type !== "text" || selected.emojiStamp) { setWhiteboardStatus("Select a text box before changing its formatting."); return false; }
  pushWhiteboardHistory(); selected.richHtml = "";
  if (["bold", "italic", "underline"].includes(command)) selected[command] = !selected[command];
  if (command === "font") selected.fontFamily = document.querySelector("[data-whiteboard-text-font]")?.value ?? "Arial";
  if (command === "color") selected.color = document.querySelector("[data-whiteboard-text-color]")?.value ?? "#12384d";
  renderWhiteboardObjects(); saveWhiteboard(); updateWhiteboardHistoryControls(); setWhiteboardStatus("Text formatting updated."); return true;
}

function activateWhiteboardTextTool(message = "Text is active. Click anywhere on the whiteboard to start typing.") {
  whiteboardDeleteNextObject = false;
  const tool = document.querySelector("[data-whiteboard-tool]");
  if (tool) { tool.value = "text"; tool.dispatchEvent(new Event("change", { bubbles: true })); }
  document.querySelectorAll("[data-whiteboard-quick-tool]").forEach((button) => button.setAttribute("aria-pressed", "false"));
  whiteboardCanvas()?.focus({ preventScroll: true }); setWhiteboardStatus(message);
}

function connectedWhiteboardObjectIds(seed) {
  if (!seed) return new Set();
  const editable = whiteboardObjects.filter((object) => object.strokeStyle !== "eraser");
  const connected = new Set([seed.id]);
  const queue = [seed];
  const touches = (first, second) => {
    const a = objectBounds(first), b = objectBounds(second), padding = Math.max(8, Number(first.size ?? 0) / 2, Number(second.size ?? 0) / 2);
    return a.x <= b.x + b.width + padding && a.x + a.width + padding >= b.x && a.y <= b.y + b.height + padding && a.y + a.height + padding >= b.y;
  };
  while (queue.length) {
    const current = queue.shift();
    editable.forEach((candidate) => { if (!connected.has(candidate.id) && touches(current, candidate)) { connected.add(candidate.id); queue.push(candidate); } });
  }
  return connected;
}

function isAccidentalWhiteboardDot(object) {
  if (!object || object.strokeStyle === "eraser" || object.emojiStamp) return false;
  if (object.type === "path") return (object.points?.length ?? 0) < 2;
  if (["line", "arrow", ...WHITEBOARD_CLOSED_2D_SHAPES, "cube", "rectangular-prism", "triangular-prism", "hexagonal-prism", "cylinder", "cone", "pyramid", "sphere", "hemisphere"].includes(object.type)) return Math.hypot(Number(object.width ?? 0), Number(object.height ?? 0)) < 5;
  return false;
}

function makeWhiteboardObject3D(object, depth = 24) {
  const typeMap = { rectangle: "rectangular-prism", ellipse: "cylinder", triangle: "pyramid" };
  const normalizedDepth = Math.max(10, Math.min(120, Number(depth) || 24));
  return typeMap[object.type]
    ? { ...object, type: typeMap[object.type], original2DType: object.type, shapeLabel: true, depth: normalizedDepth }
    : { ...object, original2DType: object.type, extruded3D: true, depth: normalizedDepth };
}

const WHITEBOARD_CLOSED_2D_SHAPES = Object.freeze(["rectangle", "ellipse", "triangle", "diamond", "pentagon", "hexagon", "star"]);
const WHITEBOARD_3D_SHAPES = Object.freeze(["cube", "rectangular-prism", "triangular-prism", "hexagonal-prism", "cylinder", "cone", "pyramid", "sphere", "hemisphere"]);

function bisectWhiteboardShapeWithLine(line) {
  if (!line || line.type !== "line") return false;
  const x1 = line.x, y1 = line.y, x2 = line.x + line.width, y2 = line.y + line.height;
  if (Math.hypot(x2 - x1, y2 - y1) < 20) return false;
  const lineBounds = { x: Math.min(x1, x2), y: Math.min(y1, y2), width: Math.abs(x2 - x1), height: Math.abs(y2 - y1) };
  const candidate = [...whiteboardObjects].reverse().find((object) => {
    if (object.id === line.id || ![...WHITEBOARD_CLOSED_2D_SHAPES, ...WHITEBOARD_3D_SHAPES].includes(object.type)) return false;
    const bounds = objectBounds(object);
    if (lineBounds.x > bounds.x + bounds.width || lineBounds.x + lineBounds.width < bounds.x || lineBounds.y > bounds.y + bounds.height || lineBounds.y + lineBounds.height < bounds.y) return false;
    const signed = (x, y) => (x2 - x1) * (y - y1) - (y2 - y1) * (x - x1);
    const corners = [[bounds.x, bounds.y], [bounds.x + bounds.width, bounds.y], [bounds.x, bounds.y + bounds.height], [bounds.x + bounds.width, bounds.y + bounds.height]].map(([x, y]) => signed(x, y));
    return Math.min(...corners) < 0 && Math.max(...corners) > 0;
  });
  if (!candidate) return false;
  const bounds = objectBounds(candidate), normalizedCut = { x1: (x1 - bounds.x) / bounds.width, y1: (y1 - bounds.y) / bounds.height, x2: (x2 - bounds.x) / bounds.width, y2: (y2 - bounds.y) / bounds.height };
  const base = structuredClone(serializableWhiteboardObjects().find((object) => object.id === candidate.id)); delete base.id; delete base.type;
  const fragments = [-1, 1].map((cutSide) => createWhiteboardObject("shape-fragment", { ...base, sourceType: candidate.type, cutSide, normalizedCut }));
  whiteboardObjects = whiteboardObjects.filter((object) => object.id !== candidate.id && object.id !== line.id); whiteboardObjects.push(...fragments); whiteboardSelectedObjectId = fragments[0].id;
  return true;
}

function flattenWhiteboard3DShape(object) {
  if (object.type === "shape-fragment") {
    const flatType = { cube: "rectangle", "rectangular-prism": "rectangle", "triangular-prism": "triangle", "hexagonal-prism": "hexagon", cylinder: "ellipse", cone: "triangle", pyramid: "triangle", sphere: "ellipse", hemisphere: "ellipse" }[object.sourceType];
    if (!flatType) return [];
    const restored = { ...object, sourceType: flatType };
    delete restored.original2DType; delete restored.shapeLabel; delete restored.depth; delete restored.extruded3D; delete restored.faceColors;
    return [restored];
  }
  if (object.original2DType) {
    const restored = { ...object, type: object.original2DType };
    delete restored.original2DType; delete restored.shapeLabel; delete restored.depth; delete restored.extruded3D;
    return [restored];
  }
  if (!["cube", "rectangular-prism", "triangular-prism", "hexagonal-prism", "cylinder", "cone", "pyramid", "sphere", "hemisphere"].includes(object.type)) return [];
  const { id, type, original2DType, shapeLabel, depth, extruded3D, ...style } = object;
  const bounds = objectBounds(object), gap = 24;
  const part = (partType, values) => createWhiteboardObject(partType, { ...style, rotation: 0, ...values });
  if (["sphere", "hemisphere"].includes(type)) return [part("ellipse", { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height })];
  if (type === "triangular-prism") return [part("triangle", { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height }), part("triangle", { x: bounds.x + bounds.width + gap, y: bounds.y, width: bounds.width, height: bounds.height })];
  if (type === "hexagonal-prism") return [part("hexagon", { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height }), part("hexagon", { x: bounds.x + bounds.width + gap, y: bounds.y, width: bounds.width, height: bounds.height })];
  if (type === "cylinder") return [
    part("rectangle", { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height }),
    part("ellipse", { x: bounds.x + bounds.width + gap, y: bounds.y, width: bounds.width, height: Math.max(24, bounds.width * 0.42) }),
  ];
  if (type === "cone") return [
    part("triangle", { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height }),
    part("ellipse", { x: bounds.x + bounds.width + gap, y: bounds.y + bounds.height - Math.max(24, bounds.width * 0.42), width: bounds.width, height: Math.max(24, bounds.width * 0.42) }),
  ];
  if (type === "pyramid") return [
    part("triangle", { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height }),
    part("rectangle", { x: bounds.x + bounds.width + gap, y: bounds.y + bounds.height - Math.max(36, bounds.height * 0.42), width: bounds.width, height: Math.max(36, bounds.height * 0.42) }),
  ];
  const sideWidth = type === "cube" ? bounds.width : Math.max(36, Number(object.depth ?? bounds.width * 0.35));
  return [
    part("rectangle", { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height }),
    part("rectangle", { x: bounds.x + bounds.width + gap, y: bounds.y, width: sideWidth, height: bounds.height }),
  ];
}

function drawWhiteboardExtrusion(context, object) {
  if (!object.extruded3D) return;
  const depth = Math.max(10, Math.min(48, Number(object.depth ?? 24)));
  const layers = Math.max(5, Math.min(14, Math.ceil(depth / 3)));
  const bounds = objectBounds(object);
  for (let layer = layers; layer >= 1; layer -= 1) {
    const ratio = layer / layers, offset = depth * ratio;
    const gradient = context.createLinearGradient(bounds.x, bounds.y, bounds.x + bounds.width + depth, bounds.y + bounds.height + depth);
    gradient.addColorStop(0, object.faceColors?.top ?? "rgba(255,255,255,0.96)"); gradient.addColorStop(0.34, object.faceColors?.side ?? object.color ?? "#287da0"); gradient.addColorStop(1, object.faceColors?.side ?? "#082b3b");
    context.save(); context.translate(offset, offset); context.globalAlpha = 0.055 + 0.045 * ratio; context.strokeStyle = gradient; context.fillStyle = gradient; context.lineWidth = Math.max(2, Number(object.size ?? 6) * 0.72); context.lineCap = "round"; context.lineJoin = "round";
    if (object.type === "path") drawWhiteboardPath(context, { ...object, opacity: 1, extruded3D: false });
    else if (object.type === "line" || object.type === "arrow") { context.beginPath(); context.moveTo(object.x, object.y); context.lineTo(object.x + object.width, object.y + object.height); context.stroke(); }
    else if (object.type === "text") {
      context.translate(object.x + object.width / 2, object.y + object.height / 2); context.rotate(object.rotation ?? 0);
      if (whiteboardTextBackground(object.background)) context.fillRect(-object.width / 2 - 8, -object.height / 2 - 5, object.width + 16, object.height + 10);
      context.font = `700 ${object.fontSize ?? 36}px sans-serif`; context.fillText(object.text ?? "", -object.width / 2, -object.height / 2 + (object.fontSize ?? 36));
    }
    else if (WHITEBOARD_CLOSED_2D_SHAPES.includes(object.type)) {
      context.beginPath();
      if (object.type === "rectangle") context.rect(object.x, object.y, object.width, object.height);
      if (object.type === "ellipse") context.ellipse(object.x + object.width / 2, object.y + object.height / 2, Math.abs(object.width / 2), Math.abs(object.height / 2), 0, 0, Math.PI * 2);
      if (object.type === "triangle") { context.moveTo(object.x + object.width / 2, object.y); context.lineTo(object.x + object.width, object.y + object.height); context.lineTo(object.x, object.y + object.height); context.closePath(); }
      if (object.type === "diamond") traceWhiteboardPolygon(context, object, 4);
      if (object.type === "pentagon") traceWhiteboardPolygon(context, object, 5);
      if (object.type === "hexagon") traceWhiteboardPolygon(context, object, 6);
      if (object.type === "star") traceWhiteboardPolygon(context, object, 5, 0.44);
      context.stroke();
    }
    context.restore();
  }
}

function drawWhiteboardShapeFragment(context, object) {
  const bounds = objectBounds(object), cut = object.normalizedCut;
  if (!cut) return;
  const x1 = bounds.x + cut.x1 * bounds.width, y1 = bounds.y + cut.y1 * bounds.height, x2 = bounds.x + cut.x2 * bounds.width, y2 = bounds.y + cut.y2 * bounds.height;
  const dx = x2 - x1, dy = y2 - y1, length = Math.max(1, Math.hypot(dx, dy)), ux = dx / length, uy = dy / length, nx = -uy * object.cutSide, ny = ux * object.cutSide, far = Math.max(4000, bounds.width * 8, bounds.height * 8);
  context.save(); context.beginPath(); context.moveTo(x1 - ux * far, y1 - uy * far); context.lineTo(x2 + ux * far, y2 + uy * far); context.lineTo(x2 + ux * far + nx * far, y2 + uy * far + ny * far); context.lineTo(x1 - ux * far + nx * far, y1 - uy * far + ny * far); context.closePath(); context.clip();
  const source = { ...object, type: object.sourceType };
  if (WHITEBOARD_3D_SHAPES.includes(source.type)) drawWhiteboard3DShape(context, source);
  else { context.beginPath(); if (source.type === "rectangle") context.rect(source.x, source.y, source.width, source.height); if (source.type === "ellipse") context.ellipse(source.x + source.width / 2, source.y + source.height / 2, Math.abs(source.width / 2), Math.abs(source.height / 2), 0, 0, Math.PI * 2); if (source.type === "triangle") { context.moveTo(source.x + source.width / 2, source.y); context.lineTo(source.x + source.width, source.y + source.height); context.lineTo(source.x, source.y + source.height); context.closePath(); } if (source.type === "diamond") traceWhiteboardPolygon(context, source, 4); if (source.type === "pentagon") traceWhiteboardPolygon(context, source, 5); if (source.type === "hexagon") traceWhiteboardPolygon(context, source, 6); if (source.type === "star") traceWhiteboardPolygon(context, source, 5, 0.44); if (source.fillColor) { context.fillStyle = source.fillColor; context.fill(); } context.stroke(); }
  context.restore();
  context.save(); context.strokeStyle = object.color ?? "#12384d"; context.lineWidth = object.size ?? 6; context.beginPath(); context.moveTo(x1, y1); context.lineTo(x2, y2); context.stroke(); context.restore();
}

function whiteboardFragmentCutSegment(object) {
  const bounds = objectBounds(object), cut = object.normalizedCut;
  if (!bounds || !cut) return null;
  const start = { x: bounds.x + cut.x1 * bounds.width, y: bounds.y + cut.y1 * bounds.height };
  const end = { x: bounds.x + cut.x2 * bounds.width, y: bounds.y + cut.y2 * bounds.height };
  const dx = end.x - start.x, dy = end.y - start.y;
  if (Math.hypot(dx, dy) < 1) return null;
  const points = [];
  const add = (t) => { const point = { x: start.x + dx * t, y: start.y + dy * t }; if (point.x >= bounds.x - 0.5 && point.x <= bounds.x + bounds.width + 0.5 && point.y >= bounds.y - 0.5 && point.y <= bounds.y + bounds.height + 0.5 && !points.some((item) => Math.hypot(item.x - point.x, item.y - point.y) < 1)) points.push(point); };
  if (Math.abs(dx) > 0.001) { add((bounds.x - start.x) / dx); add((bounds.x + bounds.width - start.x) / dx); }
  if (Math.abs(dy) > 0.001) { add((bounds.y - start.y) / dy); add((bounds.y + bounds.height - start.y) / dy); }
  if (points.length < 2) return null;
  let pair = [points[0], points[1]], greatest = 0;
  points.forEach((first) => points.forEach((second) => { const distance = Math.hypot(second.x - first.x, second.y - first.y); if (distance > greatest) { greatest = distance; pair = [first, second]; } }));
  return { start: pair[0], end: pair[1], length: greatest };
}

function whiteboardRulerLocalPoint(point) {
  const dx = point.x - whiteboardRuler.x, dy = point.y - whiteboardRuler.y, cosine = Math.cos(-whiteboardRuler.angle), sine = Math.sin(-whiteboardRuler.angle);
  return { x: dx * cosine - dy * sine, y: dx * sine + dy * cosine };
}

function whiteboardObjectCenter(bounds) {
  return { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
}

function canRotateWhiteboardObject(object) {
  return !["dimension", "youtube"].includes(object.type);
}

function whiteboardRotationHandle(object, bounds = objectBounds(object)) {
  const center = whiteboardObjectCenter(bounds);
  return rotateWhiteboardPoint({ x: center.x, y: bounds.y - 32 }, center, object.rotation ?? 0);
}

function whiteboardResizeCorner(bounds, point) {
  const corners = { nw: { x: bounds.x, y: bounds.y }, ne: { x: bounds.x + bounds.width, y: bounds.y }, sw: { x: bounds.x, y: bounds.y + bounds.height }, se: { x: bounds.x + bounds.width, y: bounds.y + bounds.height } };
  return Object.entries(corners).find(([, corner]) => Math.hypot(point.x - corner.x, point.y - corner.y) <= 12)?.[0] ?? "";
}

function resizeWhiteboardObjectFromCorner(object, corner, dx, dy) {
  const bounds = objectBounds(object);
  const angle = canRotateWhiteboardObject(object) ? object.rotation ?? 0 : 0;
  if (angle) ({ x: dx, y: dy } = rotateWhiteboardPoint({ x: dx, y: dy }, { x: 0, y: 0 }, -angle));
  let left = bounds.x, top = bounds.y, right = bounds.x + bounds.width, bottom = bounds.y + bounds.height;
  if (corner.includes("w")) left = Math.min(right - 12, left + dx);
  if (corner.includes("e")) right = Math.max(left + 12, right + dx);
  if (corner.includes("n")) top = Math.min(bottom - 12, top + dy);
  if (corner.includes("s")) bottom = Math.max(top + 12, bottom + dy);
  if (["ellipse", "sphere", "hemisphere", "cube"].includes(object.type)) {
    const side = Math.max(12, Math.max(right - left, bottom - top));
    if (corner.includes("w")) left = right - side; else right = left + side;
    if (corner.includes("n")) top = bottom - side; else bottom = top + side;
  }
  let resized = resizeWhiteboardObject(object, right - left, bottom - top);
  if (object.type === "path") resized = moveWhiteboardObject(resized, left - bounds.x, top - bounds.y);
  else resized = { ...resized, x: left, y: top, width: right - left, height: bottom - top };
  if (object.type === "text" && !object.emojiStamp) resized.textScale = Math.max(0.25, Math.min(4, (object.textScale ?? 1) * ((bottom - top) / Math.max(12, bounds.height))));
  if (angle) {
    const center = whiteboardObjectCenter(bounds);
    const nextCenter = whiteboardObjectCenter(objectBounds(resized));
    const rotatedCenter = rotateWhiteboardPoint(nextCenter, center, angle);
    resized = moveWhiteboardObject(resized, rotatedCenter.x - nextCenter.x, rotatedCenter.y - nextCenter.y);
  }
  return resized;
}

function currentBobRadiusChallenge() {
  const shape = whiteboardObjects.find(({ id }) => id === whiteboardSelectedObjectId);
  if (!shape || !["sphere", "hemisphere", "ellipse"].includes(shape.type)) return null;
  const bounds = objectBounds(shape);
  if (shape.type === "ellipse" && Math.abs(bounds.width - bounds.height) > 1) return null;
  const question = radiusPassportQuestion(Math.round(Math.min(bounds.width, bounds.height) / 2));
  return question && { shape, bounds, question };
}

function syncBobRadiusPrompt() {
  const prompt = document.querySelector("[data-bob-skill-prompt]");
  if (!prompt) return;
  const challenge = currentBobRadiusChallenge();
  prompt.hidden = !challenge;
  const key = challenge ? `${challenge.shape.id}:${challenge.question.answer}` : "";
  if (prompt.dataset.challenge === key) return;
  prompt.dataset.challenge = key;
  const opener = prompt.querySelector('[data-action="bob-skill-open"]');
  opener.setAttribute("aria-expanded", "false");
  prompt.querySelector("[data-bob-skill-content]").hidden = true;
  const form = prompt.querySelector("form");
  form.reset();
  form.hidden = true;
  prompt.querySelector("[data-bob-skill-feedback]").textContent = "";
  prompt.querySelector("[data-bob-skill-explanation]").textContent = challenge?.question.explanation ?? "";
  prompt.querySelector("[data-bob-skill-question]").textContent = challenge?.question.question ?? "";
}

function bobRadiusSnapshot({ shape, bounds }) {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 240;
  const ctx = canvas.getContext("2d");
  const scale = Math.min(264 / bounds.width, 184 / bounds.height);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.scale(scale, scale);
  ctx.translate(-bounds.x - bounds.width / 2, -bounds.y - bounds.height / 2);
  drawWhiteboardPageObjects(ctx, [shape]);
  drawWhiteboardSelectionMeasurements(ctx, shape);
  return canvas.toDataURL("image/jpeg", .82);
}

function drawWhiteboardSelectionMeasurements(context, object) {
  const bounds = objectBounds(object);
  if (!bounds) return;
  const centerX = bounds.x + bounds.width / 2, centerY = bounds.y + bounds.height / 2;
  context.save(); context.strokeStyle = "#b52222"; context.fillStyle = "#b52222"; context.lineWidth = 2.5; context.font = "800 16px sans-serif";
  const label = (text, x, y) => { const width = context.measureText(text).width + 12; context.fillStyle = "rgba(255,255,255,0.96)"; context.fillRect(x - width / 2, y - 16, width, 22); context.strokeStyle = "rgba(181,34,34,0.35)"; context.strokeRect(x - width / 2, y - 16, width, 22); context.fillStyle = "#b52222"; context.fillText(text, x - width / 2 + 6, y); };
  if (object.type === "shape-fragment") {
    const segment = whiteboardFragmentCutSegment(object);
    if (segment) {
      const dx = segment.end.x - segment.start.x, dy = segment.end.y - segment.start.y, length = Math.max(1, segment.length);
      const normal = { x: -dy / length * 26 * object.cutSide, y: dx / length * 26 * object.cutSide };
      const acuteAngle = Math.max(1, Math.min(89, Math.round(Math.atan2(Math.abs(dy), Math.abs(dx)) * 180 / Math.PI)));
      label(`${acuteAngle}°`, segment.start.x + normal.x, segment.start.y + normal.y);
      label(`${180 - acuteAngle}°`, segment.end.x + normal.x, segment.end.y + normal.y);
    }
    if (["ellipse", "cylinder", "sphere", "hemisphere", "cone"].includes(object.sourceType)) {
      const radius = Math.min(bounds.width, bounds.height) / 2;
      context.beginPath(); context.moveTo(centerX, centerY); context.lineTo(centerX + radius, centerY); context.stroke();
      context.beginPath(); context.arc(centerX, centerY, 4, 0, Math.PI * 2); context.fill();
      label(`r = ${Math.round(radius)}`, centerX + radius / 2, centerY - 12);
    }
    context.restore(); return;
  }
  if (["ellipse", "sphere", "hemisphere"].includes(object.type)) {
    const radius = Math.min(bounds.width, bounds.height) / 2;
    context.beginPath(); context.moveTo(centerX, centerY); context.lineTo(centerX + radius, centerY); context.stroke();
    context.beginPath(); context.arc(centerX, centerY, 4, 0, Math.PI * 2); context.fill();
    label(`r = ${Math.round(radius)}`, centerX + radius / 2, centerY - 12);
  }
  if (["cylinder", "cone"].includes(object.type)) {
    const radius = bounds.width / 2;
    label(`r = ${Math.round(radius)}`, centerX, bounds.y + bounds.height + 34);
  }
  if (["triangle", "pyramid", "cone", "triangular-prism"].includes(object.type)) {
    const points = [{ x: 0, y: -bounds.height / 2 }, { x: bounds.width / 2, y: bounds.height / 2 }, { x: -bounds.width / 2, y: bounds.height / 2 }];
    const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const angleAt = (a, b, c) => Math.acos(Math.max(-1, Math.min(1, (distance(a, b) ** 2 + distance(a, c) ** 2 - distance(b, c) ** 2) / (2 * distance(a, b) * distance(a, c))))) * 180 / Math.PI;
    context.translate(centerX, centerY); context.rotate(object.rotation ?? 0);
    points.forEach((point, index) => { const degrees = Math.round(angleAt(point, points[(index + 1) % 3], points[(index + 2) % 3])); const length = Math.max(1, Math.hypot(point.x, point.y)); const outwardX = point.x / length * 32, outwardY = point.y / length * 32; label(`${degrees}°`, point.x + outwardX, point.y + outwardY); });
  } else if (["rectangle", "cube", "rectangular-prism"].includes(object.type)) {
    context.translate(centerX, centerY); context.rotate(object.rotation ?? 0); label("90°", -bounds.width / 2 - 24, -bounds.height / 2 - 16); label("90°", bounds.width / 2 + 24, bounds.height / 2 + 28);
  } else if (["diamond", "pentagon", "hexagon", "star", "hexagonal-prism"].includes(object.type)) {
    const sideCount = object.type === "diamond" ? 4 : object.type === "pentagon" ? 5 : object.type === "star" ? 10 : 6;
    const innerRatio = object.type === "star" ? 0.44 : 1;
    const points = Array.from({ length: sideCount }, (_, index) => { const scale = object.type === "star" && index % 2 ? innerRatio : 1, angle = -Math.PI / 2 + index * Math.PI * 2 / sideCount; return { x: Math.cos(angle) * bounds.width / 2 * scale, y: Math.sin(angle) * bounds.height / 2 * scale }; });
    const angleAt = (previous, point, next) => { const a = Math.atan2(previous.y - point.y, previous.x - point.x), b = Math.atan2(next.y - point.y, next.x - point.x); let degrees = Math.abs((b - a) * 180 / Math.PI); if (degrees > 180) degrees = 360 - degrees; return Math.round(degrees); };
    context.translate(centerX, centerY); context.rotate(object.rotation ?? 0);
    points.forEach((point, index) => { const length = Math.max(1, Math.hypot(point.x, point.y)), offset = object.type === "star" && index % 2 ? 20 : 32; label(`${angleAt(points[(index + points.length - 1) % points.length], point, points[(index + 1) % points.length])}°`, point.x + point.x / length * offset, point.y + point.y / length * offset); });
  }
  const rotationDegrees = Math.round((object.rotation ?? 0) * 180 / Math.PI);
  if (rotationDegrees && [...WHITEBOARD_CLOSED_2D_SHAPES, "cube", "rectangular-prism", "triangular-prism", "hexagonal-prism", "cylinder", "cone", "pyramid", "sphere", "hemisphere"].includes(object.type)) {
    context.restore(); context.save(); context.strokeStyle = "#b52222"; context.fillStyle = "#b52222"; context.lineWidth = 2.5; context.font = "800 16px sans-serif";
    const radius = Math.max(bounds.width, bounds.height) / 2 + 24; context.beginPath(); context.arc(centerX, centerY, radius, -Math.PI / 2, -Math.PI / 2 + (object.rotation ?? 0)); context.stroke(); label(`${rotationDegrees}°`, centerX, centerY - radius - 14);
  }
  context.restore();
}

function drawWhiteboardPageObjects(context, objects) {
  for (const object of objects) {
    drawWhiteboardExtrusion(context, object);
    context.save(); context.globalAlpha = object.opacity ?? 1; context.strokeStyle = object.faceColors?.front ?? object.color ?? "#12384d"; context.fillStyle = object.faceColors?.front ?? object.color ?? "#12384d"; context.lineWidth = object.size ?? 6; context.lineCap = "round"; context.lineJoin = "round";
    if (object.rotation && !["text", "image", "dimension", "youtube"].includes(object.type)) { const bounds = objectBounds(object), centerX = bounds.x + bounds.width / 2, centerY = bounds.y + bounds.height / 2; context.translate(centerX, centerY); context.rotate(object.rotation); context.translate(-centerX, -centerY); }
    if (object.type === "path") drawWhiteboardPath(context, object);
    else if (object.type === "text") { const angle = object.rotation ?? 0, background = whiteboardTextBackground(object.background), textScale = object.textScale ?? 1; context.translate(object.x + object.width / 2, object.y + object.height / 2); context.rotate(angle); if (background) { context.fillStyle = background; context.fillRect(-object.width / 2 - 8, -object.height / 2 - 5, object.width + 16, object.height + 10); } drawWhiteboardCursiveGuides(context, object); let cursorX = -object.width / 2; const baseline = object.height / 2 - Math.max(3, (object.fontSize ?? 36) * textScale * 0.12); whiteboardRichTextRuns(object.richHtml, object.text, object.fontSize, object.background === "black" ? "#ffffff" : object.color, object.fontFamily ?? "Arial").forEach((run) => { const runSize = run.size * textScale, runFont = run.fontFamily || object.fontFamily || "Arial"; context.font = `${object.italic || run.italic ? "italic " : ""}${object.bold || run.bold ? "700" : "400"} ${runSize}px "${runFont}"`; context.fillStyle = run.color; context.fillText(run.text, cursorX, baseline); const width = context.measureText(run.text).width; if (object.underline || run.underline) context.fillRect(cursorX, baseline + 3, width, Math.max(1.5, runSize / 18)); cursorX += width; }); }
    else if (object.type === "image" && object.element) { context.translate(object.x + object.width / 2, object.y + object.height / 2); context.rotate(object.rotation ?? 0); context.drawImage(object.element, -object.width / 2, -object.height / 2, object.width, object.height); }
    else if (object.type === "youtube") { context.fillStyle = "#111820"; context.fillRect(object.x, object.y, object.width, object.height); context.strokeStyle = "#ffffff"; context.lineWidth = 4; context.strokeRect(object.x + 2, object.y + 2, object.width - 4, object.height - 4); context.fillStyle = "#ff0033"; context.beginPath(); context.roundRect(object.x + object.width / 2 - 42, object.y + object.height / 2 - 30, 84, 60, 14); context.fill(); context.fillStyle = "#ffffff"; context.beginPath(); context.moveTo(object.x + object.width / 2 - 10, object.y + object.height / 2 - 18); context.lineTo(object.x + object.width / 2 + 22, object.y + object.height / 2); context.lineTo(object.x + object.width / 2 - 10, object.y + object.height / 2 + 18); context.closePath(); context.fill(); }
    else if (object.type === "dimension") drawWhiteboardDimension(context, object);
    else if (object.type === "line" || object.type === "arrow") { context.beginPath(); context.moveTo(object.x, object.y); context.lineTo(object.x + object.width, object.y + object.height); context.stroke(); if (object.type === "arrow") { const angle = Math.atan2(object.height, object.width); context.beginPath(); context.moveTo(object.x + object.width, object.y + object.height); context.lineTo(object.x + object.width - 18 * Math.cos(angle - 0.55), object.y + object.height - 18 * Math.sin(angle - 0.55)); context.moveTo(object.x + object.width, object.y + object.height); context.lineTo(object.x + object.width - 18 * Math.cos(angle + 0.55), object.y + object.height - 18 * Math.sin(angle + 0.55)); context.stroke(); } }
    else if (object.type === "shape-fragment") drawWhiteboardShapeFragment(context, object);
    else if (WHITEBOARD_3D_SHAPES.includes(object.type)) drawWhiteboard3DShape(context, object);
    else { context.beginPath(); if (object.type === "rectangle") context.rect(object.x, object.y, object.width, object.height); if (object.type === "ellipse") context.ellipse(object.x + object.width / 2, object.y + object.height / 2, Math.abs(object.width / 2), Math.abs(object.height / 2), 0, 0, Math.PI * 2); if (object.type === "triangle") { context.moveTo(object.x + object.width / 2, object.y); context.lineTo(object.x + object.width, object.y + object.height); context.lineTo(object.x, object.y + object.height); context.closePath(); } if (object.type === "diamond") traceWhiteboardPolygon(context, object, 4); if (object.type === "pentagon") traceWhiteboardPolygon(context, object, 5); if (object.type === "hexagon") traceWhiteboardPolygon(context, object, 6); if (object.type === "star") traceWhiteboardPolygon(context, object, 5, 0.44); if (object.fillColor && !object.extruded3D) { context.fillStyle = object.fillColor; context.fill(); } context.stroke(); }
    context.restore();
  }
}

function drawWhiteboardEditingGuides(context, selected, bounds) {
  const center = whiteboardObjectCenter(bounds);
  const others = whiteboardObjects.filter((object) => object !== selected &&
    object.strokeStyle !== "eraser" && object.type !== "dimension").map(objectBounds);
  const close = (first, second) => Math.abs(first - second) <= 5;
  const line = (x1, y1, x2, y2) => {
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
  };
  context.save();
  context.lineWidth = 2;
  context.setLineDash([6, 5]);
  context.strokeStyle = "#d32132";
  context.beginPath();
  if (others.some((other) => close(whiteboardObjectCenter(other).x, center.x))) line(center.x, 0, center.x, context.canvas.height);
  if (others.some((other) => close(whiteboardObjectCenter(other).y, center.y))) line(0, center.y, context.canvas.width, center.y);
  context.stroke();
  context.setLineDash([]);
  context.strokeStyle = "#087ba0";
  context.beginPath();
  const showWidth = (box) => {
    const y = Math.max(6, box.y - 12);
    line(box.x, y, box.x + box.width, y);
    line(box.x, y - 4, box.x, y + 4);
    line(box.x + box.width, y - 4, box.x + box.width, y + 4);
  };
  const showHeight = (box) => {
    const x = Math.min(context.canvas.width - 6, box.x + box.width + 12);
    line(x, box.y, x, box.y + box.height);
    line(x - 4, box.y, x + 4, box.y);
    line(x - 4, box.y + box.height, x + 4, box.y + box.height);
  };
  const widths = others.filter((other) => close(other.width, bounds.width));
  const heights = others.filter((other) => close(other.height, bounds.height));
  if (widths.length) [bounds, ...widths].forEach(showWidth);
  if (heights.length) [bounds, ...heights].forEach(showHeight);
  context.stroke();
  context.restore();
}

function drawWhiteboardSelectionFrame(context, object) {
  const bounds = objectBounds(object);
  const center = whiteboardObjectCenter(bounds);
  if (whiteboardDrawing?.tool === "select" && object.type !== "dimension") drawWhiteboardEditingGuides(context, object, bounds);
  context.save();
  context.translate(center.x, center.y);
  if (canRotateWhiteboardObject(object)) context.rotate(object.rotation ?? 0);
  context.strokeStyle = "#087ba0";
  context.fillStyle = "#fff";
  context.lineWidth = 2;
  const left = -bounds.width / 2, top = -bounds.height / 2;
  context.strokeRect(left, top, bounds.width, bounds.height);
  if (canRotateWhiteboardObject(object)) {
    context.beginPath();
    context.moveTo(0, top);
    context.lineTo(0, top - 32);
    context.stroke();
    context.beginPath();
    context.arc(0, top - 32, 7, 0, Math.PI * 2);
    context.fill();
    context.stroke();
  }
  if (object.type !== "dimension") {
    for (const x of [left, -left]) for (const y of [top, -top]) {
      context.fillRect(x - 5, y - 5, 10, 10);
      context.strokeRect(x - 5, y - 5, 10, 10);
    }
  }
  context.restore();
  drawWhiteboardSelectionMeasurements(context, object);
}

function renderWhiteboardObjects(canvas = whiteboardCanvas()) {
  if (!canvas) return;
  const context = canvas.getContext("2d");
  context.clearRect(0, 0, canvas.width, canvas.height);
  if (whiteboardBackground.type === "gradient") { const gradient = context.createLinearGradient(0, 0, canvas.width, canvas.height); gradient.addColorStop(0, whiteboardBackground.color1); gradient.addColorStop(1, whiteboardBackground.color2); context.fillStyle = gradient; context.fillRect(0, 0, canvas.width, canvas.height); }
  else { context.fillStyle = whiteboardBackground.type === "solid" ? whiteboardBackground.color1 : "#ffffff"; context.fillRect(0, 0, canvas.width, canvas.height); }
  if (whiteboardBackground.type === "image" && whiteboardBackground.element) context.drawImage(whiteboardBackground.element, 0, 0, canvas.width, canvas.height);
  const page = whiteboardPages[whiteboardCurrentPageIndex];
  const source = page?.backgroundSrc;
  if (source) {
    const entry = whiteboardBackgroundImages.get(source);
    if (entry?.image) drawFixedWhiteboardPage(context, entry.image);
    else if (!whiteboardPendingPageBackgrounds.has(page)) {
      whiteboardPendingPageBackgrounds.add(page);
      void whiteboardPageImage(source).then((image) => {
        whiteboardPendingPageBackgrounds.delete(page);
        if (image && canvas.isConnected && whiteboardPages[whiteboardCurrentPageIndex] === page) {
          renderWhiteboardObjects(canvas);
          syncCurrentWhiteboardPage();
          renderWhiteboardPageStrip();
        }
      });
    }
  }
  drawWhiteboardGrid(context, canvas);
  drawWhiteboardPageObjects(context, whiteboardObjects);
  const selected = whiteboardObjects.find((object) => object.id === whiteboardSelectedObjectId);
  const rulerVisibility = document.querySelector("[data-whiteboard-ruler-visible]");
  if (rulerVisibility) rulerVisibility.value = whiteboardRulerUnit === "none" ? "off" : "on";
  syncBobRadiusPrompt();
  const make3D = document.querySelector('[data-whiteboard-quick-tool="pull-3d"]');
  if (make3D) make3D.disabled = !selected || selected.original2DType || selected.strokeStyle === "eraser" ||
    ![...WHITEBOARD_CLOSED_2D_SHAPES, "text", "path", "line", "arrow"].includes(selected.type);
  const backTo2D = document.querySelector(".platform-whiteboard-push-help-wrap");
  if (backTo2D) backTo2D.hidden = !selected?.original2DType;
  drawWhiteboardTitleBar(context, canvas);
  drawWhiteboardRuler(context, canvas);
  if (selected) drawWhiteboardSelectionFrame(context, selected);
  drawWhiteboardLaserPreview(context);
  if (whiteboardLassoPoints.length) { context.save(); context.beginPath(); whiteboardLassoPoints.forEach((point, index) => index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y)); if (whiteboardLassoPoints.length > 2 && !whiteboardDrawing) context.closePath(); context.setLineDash([10, 7]); context.strokeStyle = "#d31324"; context.lineWidth = 3; context.shadowColor = "#ffffff"; context.shadowBlur = 4; context.stroke(); context.restore(); }
  syncWhiteboardYouTubeOverlays(canvas);
}

function hydrateWhiteboardImages(after = null) {
  const images = whiteboardObjects.filter((object) => object.type === "image" && object.src && !object.element);
  if (!images.length) { after?.(); return; }
  let remaining = images.length;
  images.forEach((object) => { const image = new Image(); image.onload = () => { object.element = image; remaining -= 1; if (!remaining) after?.(); }; image.src = object.src; });
}

function applyWhiteboardZoom(canvas = whiteboardCanvas()) {
  if (!canvas) return;
  canvas.style.width = `${whiteboardZoom}%`;
  canvas.style.height = `${whiteboardZoom}%`;
  const output = document.querySelector("[data-whiteboard-zoom-output]");
  const control = document.querySelector("[data-whiteboard-zoom]");
  if (output) output.textContent = `${whiteboardZoom}%`;
  if (control) control.value = String(whiteboardZoom);
}

function applyWhiteboardControlsLayout({ resizeCanvas = false } = {}) {
  const display = document.querySelector("#platform-classroom-whiteboard");
  if (!display) return;
  display.dataset.controlsDock = "top";
  display.dataset.controlsHidden = String(whiteboardControlsHidden);
  display.dataset.pageDock = whiteboardPageDock;
  const pageDock = display.querySelector("[data-whiteboard-page-dock]"); if (pageDock) pageDock.value = whiteboardPageDock;
  const toggle = display.querySelector('[data-action="whiteboard-toggle-controls"]');
  if (toggle) { toggle.textContent = whiteboardControlsHidden ? "Show Menus" : "Hide Menus"; toggle.setAttribute("aria-expanded", String(!whiteboardControlsHidden)); }
  if (resizeCanvas) window.requestAnimationFrame(() => {
    const canvas = whiteboardCanvas(), surface = canvas?.parentElement;
    if (!canvas || !surface) return;
    canvas.width = Math.max(900, Math.round(surface.clientWidth || 900)); canvas.height = Math.max(520, Math.round(surface.clientHeight || 520));
    renderWhiteboardObjects(canvas); applyWhiteboardZoom(canvas);
  });
}

function syncWhiteboardBackgroundFields(type, background = null) {
  const selector = document.querySelector("[data-whiteboard-background-type]");
  if (!selector) return;
  selector.value = type;
  const panel = selector.closest("[data-whiteboard-menu]") ?? selector.closest(".platform-whiteboard-background-panel");
  for (const [field, visible] of [
    ["color-1", type === "solid" || type === "gradient"],
    ["color-2", type === "gradient"],
    ["image", type === "image"],
  ]) {
    const input = panel.querySelector(`[data-whiteboard-background-${field}]`);
    const label = input?.closest("label");
    if (label) label.hidden = !visible;
    if (background && input && field !== "image") input.value = field === "color-1" ? background.color1 : background.color2;
  }
}

function installCompactWhiteboardToolbar(display) {
  const top = display.querySelector(".platform-whiteboard-quick-actions");
  const rail = display.querySelector(".platform-whiteboard-tool-rail");
  const oldMenus = [...top.children];
  const one = (selector) => display.querySelector(selector);
  const children = (selector) => [...(one(selector)?.children ?? [])];
  const action = (name) => one(`[data-action="${name}"]`);
  const tool = (name) => one(`[data-whiteboard-quick-tool="${name}"]`);
  const field = (name) => one(`[data-whiteboard-${name}]`)?.closest("label");
  const button = (label, command) => {
    const item = document.createElement("button");
    item.type = "button";
    item.dataset.action = command;
    item.textContent = label;
    return item;
  };

  const menus = [];
  const addMenu = (bar, name, controls, icon = "", wide = false) => {
    const menu = document.createElement("details");
    menu.className = "platform-whiteboard-quick-menu";
    menu.dataset.whiteboardMenu = name.toLowerCase();
    if (wide) menu.dataset.wideMenu = "";
    const summary = document.createElement("summary");
    summary.textContent = icon || name;
    if (icon) {
      summary.title = name;
      summary.setAttribute("aria-label", name);
    }
    const panel = document.createElement("div");
    panel.append(...controls.filter(Boolean));
    menu.append(summary, panel);
    bar.append(menu);
    menus.push(menu);
  };
  const student = display.matches("[data-student-whiteboard]");
  const assignments = one(".platform-whiteboard-controls [data-whiteboard-assignments]");
  const library = one(".platform-whiteboard-library");
  const imageTools = [field("image"), one(".platform-whiteboard-youtube-control")];
  const textStyle = children("[data-whiteboard-text-panel]");
  const textSize = document.createElement("label");
  textSize.innerHTML = '<span>Text size</span><input type="range" min="18" max="160" value="30" data-whiteboard-text-size><output>30</output>';
  textSize.querySelector("input").addEventListener("input", (event) => {
    textSize.querySelector("output").value = event.target.value;
    refreshPendingWhiteboardTextEntryStyle();
  });
  const pageActions = children("[data-whiteboard-pages]").filter((control) =>
    ["whiteboard-page-add", "whiteboard-page-rename", "whiteboard-page-delete"].includes(control.dataset.action));
  const erase = tool("eraser")?.closest("div");
  const workshop = one("[data-whiteboard-3d-workshop]");
  workshop.querySelector("section").append(one(".platform-whiteboard-push-help-wrap"));
  workshop.querySelectorAll(".platform-whiteboard-solid-grid button").forEach((choice) => {
    const type = choice.dataset.whiteboardQuickTool;
    const icon = document.createElement("canvas");
    icon.width = 96;
    icon.height = 64;
    icon.setAttribute("aria-hidden", "true");
    const wide = ["rectangular-prism", "triangular-prism", "hexagonal-prism", "hemisphere"].includes(type);
    const width = wide ? 67 : 48, height = type === "hemisphere" ? 34 : 49;
    const context = icon.getContext("2d");
    context.strokeStyle = "#164860";
    context.lineWidth = 2;
    drawWhiteboard3DShape(context, { type, x: (96 - width) / 2, y: (64 - height) / 2, width, height, depth: 13 });
    choice.prepend(icon);
  });
  const rotations = [action("whiteboard-rotate-left"), action("whiteboard-rotate-right")];

  const fileSection = (title, tone, controls, collapsible = false) => {
    const section = document.createElement(collapsible ? "details" : "section");
    section.className = "platform-whiteboard-file-section";
    section.dataset.fileTone = tone;
    const heading = document.createElement(collapsible ? "summary" : "strong");
    heading.textContent = title;
    const content = document.createElement("div");
    content.append(...controls.filter(Boolean));
    section.append(heading, content);
    return section;
  };
  const fileImportHelp = document.createElement("p");
  fileImportHelp.className = "platform-whiteboard-insert-tip";
  fileImportHelp.textContent = "In Google Slides, download a PowerPoint (.pptx) or PDF. In Google Docs, download a Microsoft Word (.docx) file or PDF. Word import brings in editable text. Use PDF to keep the original layout and images.";
  const fileControls = student ? [action("whiteboard-export")] : [
    fileSection("Start or save a whiteboard", "current", [
      button("New whiteboard", "whiteboard-new-blank"),
      field("title"), field("class"), action("whiteboard-save-named"),
      button("Clear current slide", "whiteboard-clear"),
    ]),
    fileSection("Open a saved board or template", "library", [field("saved"), action("whiteboard-load")]),
    fileSection("Import pdf, powerpoint (.pptx), or Word (.docx)", "files",
      [fileImportHelp, field("pdf"), field("pptx"), field("docx"), action("whiteboard-export")], true),
    assignments ? fileSection("Manage class assignments", "assignments", [assignments]) : null,
    fileSection("Schedule a presentation", "schedule", [field("schedule-type"), field("day"), field("date"), field("student-display")], true),
    fileSection("Delete a board", "delete", [action("whiteboard-delete")], true),
  ];
  addMenu(top, "File", fileControls, "", !student);
  if (student && library) {
    // Keep the title input available to the assigned-workspace save and load handlers.
    library.hidden = true;
  }
  const history = ["undo", "redo"].map((name) => action(`whiteboard-${name}`));
  history.forEach((item) => { item.textContent = item.title; });
  addMenu(top, "Edit", [...history, ...children("[data-whiteboard-select-panel]"),
    ...["copy", "paste", "duplicate", "clear"].map((name) => action(`whiteboard-${name}`)),
    one("[data-whiteboard-lasso-actions]")]);
  addMenu(top, "View", [field("page-dock"), field("zoom"), button("Present Board", "whiteboard-present"),
    student ? null : button("Show on Student Display", "whiteboard-show-students")]);
  const pasteTip = document.createElement("p");
  pasteTip.className = "platform-whiteboard-insert-tip";
  pasteTip.innerHTML = 'Press <kbd>Ctrl+V</kbd> (<kbd>⌘V</kbd> on Mac) to paste copied whiteboard objects or images.';
  const fill = tool("fill");
  fill.querySelector("small").textContent = "Fill a closed shape";
  const color = field("color");
  color.prepend(one("[data-whiteboard-color-chip]"));
  addMenu(top, "Insert", [pasteTip, button("Text Box", "whiteboard-activate-text"), ...imageTools,
    ...children("[data-whiteboard-shapes-panel]"), color, button("Fill selected shape", "whiteboard-fill-selected"), fill, ...children("[data-whiteboard-line-panel]"), field("emoji")]);
  addMenu(top, "Format", [textSize, ...textStyle, field("text-background")]);
  const slideCommands = children("[data-whiteboard-slide-menu]")
    .filter((control) => !student || !control.hasAttribute("data-teacher-slide-action"))
    .map((control) => control.cloneNode(true));
  addMenu(top, "Slide", [...pageActions, one("[data-whiteboard-page-rename]"), one(".platform-whiteboard-page-order"),
    ...slideCommands, ...children(".platform-whiteboard-background-panel")]);
  addMenu(top, "Arrange", rotations);
  addMenu(top, "Tools", [action("whiteboard-eyedropper"), action("whiteboard-remove-selection-background")]);
  addMenu(top, "Extensions", [action("whiteboard-open-pixel-studio")]);
  const help = action("whiteboard-keyboard-help");
  help.textContent = "Keyboard shortcuts";
  addMenu(top, "Help", [help]);

  const drawingColor = one("[data-whiteboard-color]");
  const penColor = document.createElement("label");
  penColor.innerHTML = 'Pen color<input type="color">';
  const penColorInput = penColor.querySelector("input");
  penColorInput.value = drawingColor.value;
  drawingColor.addEventListener("input", () => { penColorInput.value = drawingColor.value; });
  penColorInput.addEventListener("input", () => {
    drawingColor.value = penColorInput.value;
    drawingColor.dispatchEvent(new Event("input", { bubbles: true }));
  });
  const penThickness = field("size");
  penThickness.firstChild.textContent = "Pen thickness";
  addMenu(rail, "Pen and highlighter", [...children("[data-whiteboard-pen-panel]"), penThickness, penColor], "✎");
  addMenu(rail, "Eraser", [...(erase?.children ?? [])], "⌫");
  addMenu(rail, "Graph paper", [field("grid")], "▦");
  const rulerVisibility = document.createElement("label");
  rulerVisibility.innerHTML = 'Ruler visibility<select data-whiteboard-ruler-visible><option value="off">Off</option><option value="on">On</option></select>';
  addMenu(rail, "Ruler", [rulerVisibility, field("ruler"), tool("ruler-adjust"), field("ruler-sides")], "📏︎");
  addMenu(rail, "Laser measure", [...children("[data-whiteboard-measure-panel]"), one("[data-whiteboard-compare-unit]")], "↔");
  addMenu(rail, "3D Workshop", [...workshop.children], "◇", true);
  addMenu(rail, "Handwriting practice", [field("cursive-lines"), field("cursive-coach"), field("touch-practice")], "Aa");

  const editing = document.createElement("div");
  editing.className = "platform-whiteboard-editing-row";
  editing.setAttribute("role", "group");
  editing.setAttribute("aria-label", "Whiteboard editing shortcuts");
  const editingButton = (label, command, symbol) => {
    const shortcut = button(label, command);
    const icon = document.createElement("span");
    icon.className = "platform-whiteboard-editing-symbol";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = symbol;
    shortcut.prepend(icon);
    editing.append(shortcut);
    return shortcut;
  };
  const openEditingOptions = (selector) => {
    const control = one(selector);
    const menu = control?.closest("[data-whiteboard-menu]");
    if (!menu) return;
    menu.querySelector("[data-whiteboard-requested-option]")?.removeAttribute("data-whiteboard-requested-option");
    const highlight = control.closest("label") ?? control;
    highlight.dataset.whiteboardRequestedOption = "";
    menu.open = true;
    window.requestAnimationFrame(() => {
      highlight.scrollIntoView({ block: "nearest" });
      control.focus({ preventScroll: true });
    });
  };
  for (const [label, command, symbol, options] of [["Undo", "whiteboard-undo", "↶"], ["Redo", "whiteboard-redo", "↷"],
    ["Select", "whiteboard-tool-select", "➤"], ["Text Box", "whiteboard-activate-text", "T", "[data-whiteboard-text-font]"],
    ["Pen", "whiteboard-quick-tool", "✎", "[data-whiteboard-size]"], ["Eraser", "whiteboard-quick-tool", "⌫", "[data-whiteboard-eraser-size]"]]) {
    const shortcut = editingButton(label, command, symbol);
    if (command === "whiteboard-quick-tool") shortcut.dataset.whiteboardQuickTool = label.toLowerCase();
    if (command === "whiteboard-tool-select") shortcut.dataset.whiteboardQuickTool = "select";
    if (options) shortcut.addEventListener("click", () => openEditingOptions(options));
  }
  for (const [label, selector, symbol] of [["Image", "[data-whiteboard-image]", "▧"],
    ["Shapes", '[data-whiteboard-quick-tool="rectangle"]', "□○△"], ["Line", '[data-whiteboard-quick-tool="line"]', "╱"],
    ["Color", "[data-whiteboard-color]", "◉"], ["Background", "[data-whiteboard-background-type]", "▤"],
    ["Zoom", "[data-whiteboard-zoom]", "⌕"]]) {
    const shortcut = editingButton(label, "whiteboard-open-editing-options", symbol);
    shortcut.addEventListener("click", () => openEditingOptions(selector));
  }
  top.after(editing);

  // The drawing tool select is internal state shared by keyboard and pointer handlers.
  display.append(one("[data-whiteboard-tool]"));
  oldMenus.forEach((item) => { if (item.parentElement === top) item.remove(); });
  display.classList.add("platform-whiteboard-compact");
  for (const menu of menus) {
    menu.addEventListener("toggle", () => {
      if (!menu.open) return;
      if (menu.dataset.whiteboardMenu === "slide") syncWhiteboardSlideCommands(menu);
      for (const other of menus) if (other !== menu) other.open = false;
      const bounds = menu.firstElementChild.getBoundingClientRect();
      const preferredWidth = menu.dataset.whiteboardMenu === "file" && !student ? 680 : menu.hasAttribute("data-wide-menu") ? 520 : 300;
      const width = Math.min(preferredWidth, window.innerWidth - 16);
      const railMenu = menu.parentElement === rail;
      const left = railMenu ? bounds.left - width - 4 : bounds.left;
      const topEdge = railMenu ? Math.min(bounds.top, window.innerHeight - 224) : bounds.bottom + 2;
      menu.style.setProperty("--quick-menu-left", `${Math.max(8, Math.min(window.innerWidth - width - 8, left))}px`);
      menu.style.setProperty("--quick-menu-top", `${Math.max(8, topEdge)}px`);
      menu.style.setProperty("--whiteboard-menu-width", `${width}px`);
    });
  }
  display.addEventListener("pointerdown", (event) => {
    if (!event.target.closest(".platform-whiteboard-quick-menu, .platform-whiteboard-editing-row")) menus.forEach((menu) => { menu.open = false; });
  });
  display.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const open = menus.find((menu) => menu.open);
    if (!open) return;
    event.stopPropagation();
    open.open = false;
    open.firstElementChild.focus();
  });
}

function openWhiteboardAssignmentMenu(display) {
  const panel = display?.querySelector("[data-whiteboard-assignments]");
  if (!panel) return;
  whiteboardControlsHidden = false;
  applyWhiteboardControlsLayout({ resizeCanvas: true });
  panel.closest("[data-whiteboard-menu]").open = true;
  panel.open = true;
  if (!panel.dataset.assignmentsLoaded) panel.querySelector('[data-action="whiteboard-list-assignments"]')?.click();
  panel.querySelector("summary")?.focus({ preventScroll: true });
}

function mountWhiteboard() {
  const canvas = whiteboardCanvas();
  if (!canvas || canvas.dataset.mounted === "true") return;
  canvas.dataset.mounted = "true";
  const display = canvas.closest("#platform-classroom-whiteboard");
  installCompactWhiteboardToolbar(display);
  bindWhiteboardSlideStrip(display);
  const surface = canvas.parentElement; canvas.width = Math.max(900, Math.round(surface.clientWidth || 900)); canvas.height = Math.max(520, Math.round(surface.clientHeight || 520));
  if (!canvas.closest("[data-student-whiteboard]")) {
    try {
      const pageState = JSON.parse(window.sessionStorage.getItem(WHITEBOARD_PAGES_SESSION_KEY) ?? "null");
      if (Array.isArray(pageState?.pages) && pageState.pages.length) {
        whiteboardPages = pageState.pages.map((page, index) => ({ id: page.id || `page-${index}`, title: String(page.title || `Page ${index + 1}`).slice(0, 40), backgroundSrc: page.backgroundSrc, objects: Array.isArray(page.objects) ? page.objects : [] }));
        whiteboardCurrentPageIndex = Math.min(Math.max(0, Number(pageState.currentPageIndex) || 0), whiteboardPages.length - 1);
        whiteboardObjects = structuredClone(whiteboardPages[whiteboardCurrentPageIndex].objects);
      } else {
        whiteboardObjects = JSON.parse(window.sessionStorage.getItem(WHITEBOARD_OBJECT_SESSION_KEY) ?? "[]");
        whiteboardPages = [{ ...newWhiteboardPage("Page 1"), objects: structuredClone(whiteboardObjects) }];
        whiteboardCurrentPageIndex = 0;
      }
    } catch { whiteboardObjects = []; whiteboardPages = [newWhiteboardPage("Page 1")]; whiteboardCurrentPageIndex = 0; }
    try { const view = JSON.parse(window.sessionStorage.getItem(WHITEBOARD_VIEW_SESSION_KEY) ?? "{}"); whiteboardGridUnit = ["plain", "inch", "cm", "mm"].includes(view.gridUnit) ? view.gridUnit : "plain"; whiteboardRulerUnit = ["none", "english", "metric"].includes(view.rulerUnit) ? view.rulerUnit : "none"; whiteboardLastRulerUnit = view.lastRulerUnit === "english" || whiteboardRulerUnit === "english" ? "english" : "metric"; whiteboardZoom = Math.min(300, Math.max(50, Number(view.zoom) || 100)); whiteboardRuler = view.ruler && typeof view.ruler === "object" ? { ...whiteboardRuler, ...view.ruler } : { ...whiteboardRuler, y: canvas.height - 92 }; currentSavedWhiteboardId = typeof view.savedId === "string" ? view.savedId : ""; whiteboardDrawingTitle = String(view.title || "Workshop Drawing").slice(0, 60); whiteboardControlsHidden = Boolean(view.controlsHidden); whiteboardPageDock = ["left", "right", "hidden"].includes(view.pageDock) ? view.pageDock : "left"; if (view.background) whiteboardBackground = { ...whiteboardBackground, ...view.background, element: null }; } catch { whiteboardGridUnit = "plain"; whiteboardRulerUnit = "none"; whiteboardZoom = 100; whiteboardDrawingTitle = "Workshop Drawing"; whiteboardControlsHidden = false; whiteboardPageDock = "left"; }
  }
  if (whiteboardBackground.imageSrc) { const backgroundImage = new Image(); backgroundImage.onload = () => { whiteboardBackground.element = backgroundImage; renderWhiteboardObjects(); }; backgroundImage.src = whiteboardBackground.imageSrc; }
  const gridControl = document.querySelector("[data-whiteboard-grid]"); const rulerControl = document.querySelector("[data-whiteboard-ruler]"); const rulerSides = document.querySelector("[data-whiteboard-ruler-sides]"); if (gridControl) gridControl.value = whiteboardGridUnit; if (rulerControl) rulerControl.value = whiteboardRulerUnit; if (rulerSides) rulerSides.value = whiteboardRuler.sides; applyWhiteboardControlsLayout({ resizeCanvas: true }); applyWhiteboardZoom(canvas);
  if (!canvas.closest("[data-student-whiteboard]") && !whiteboardObjects.length) { let legacy = ""; try { legacy = window.sessionStorage.getItem(WHITEBOARD_SESSION_KEY) ?? ""; } catch {} if (legacy) whiteboardObjects = [createWhiteboardObject("image", { x: 0, y: 0, width: canvas.width, height: canvas.height, src: legacy })]; }
  whiteboardObjects = whiteboardObjects.filter((object) => !isAccidentalWhiteboardDot(object));
  if (whiteboardPages[whiteboardCurrentPageIndex]) whiteboardPages[whiteboardCurrentPageIndex].objects = structuredClone(serializableWhiteboardObjects());
  syncWhiteboardBackgroundFields(whiteboardBackground.type, whiteboardBackground);
  renderWhiteboardPageStrip(); hydrateWhiteboardImages(() => renderWhiteboardObjects(canvas)); renderWhiteboardObjects(canvas);
  try { if (window.sessionStorage.getItem(WHITEBOARD_BOB_MEASUREMENT_COACH_KEY) === "seen") showWhiteboardBobMeasurementCoach(); } catch {}
  const start = (event) => {
    if (event.button !== undefined && event.button !== 0) return; event.preventDefault(); canvas.focus({ preventScroll: true });
    const point = whiteboardPoint(event, canvas), tool = document.querySelector("[data-whiteboard-tool]")?.value ?? "select";
    const selected = hitTestObjects(whiteboardObjects.filter((object) => object.strokeStyle !== "eraser"), point);
    const activeSelected = whiteboardObjects.find((object) => object.id === whiteboardSelectedObjectId);
    const activeBounds = activeSelected && objectBounds(activeSelected);
    const activeCenter = activeBounds && whiteboardObjectCenter(activeBounds);
    const handle = activeSelected && canRotateWhiteboardObject(activeSelected) && whiteboardRotationHandle(activeSelected, activeBounds);
    if (tool === "select" && !whiteboardDeleteNextObject && handle && Math.hypot(point.x - handle.x, point.y - handle.y) <= 12) {
      pushWhiteboardHistory();
      whiteboardDrawing = { tool, objectId: activeSelected.id, start: point, original: cloneEditableWhiteboardObject(activeSelected), rotate: true, center: activeCenter };
      canvas.setPointerCapture?.(event.pointerId);
      return;
    }
    const localPoint = activeCenter && canRotateWhiteboardObject(activeSelected)
      ? rotateWhiteboardPoint(point, activeCenter, -(activeSelected.rotation ?? 0)) : point;
    const activeResizeCorner = activeSelected && activeSelected.type !== "dimension" ? whiteboardResizeCorner(activeBounds, localPoint) : "";
    if (!whiteboardDeleteNextObject && activeSelected && activeResizeCorner) {
      pushWhiteboardHistory(); whiteboardDrawing = { tool: "select", objectId: activeSelected.id, start: point, original: cloneEditableWhiteboardObject(activeSelected), resize: true, resizeCorner: activeResizeCorner };
      canvas.setPointerCapture?.(event.pointerId); setWhiteboardStatus("Drag the selected corner to resize the object."); return;
    }
    if (!selected && whiteboardSelectedObjectId) { whiteboardSelectedObjectId = ""; syncWhiteboardDimensionCompareControl(); renderWhiteboardObjects(canvas); }
    if (whiteboardDeleteNextObject) {
      if (!selected) { setWhiteboardStatus("Delete is ready. Click the object you want to remove."); return; }
      pushWhiteboardHistory(); whiteboardObjects = whiteboardObjects.filter((object) => object.id !== selected.id); whiteboardSelectedObjectId = ""; whiteboardDeleteNextObject = false;
      const selectTool = document.querySelector("[data-whiteboard-tool]"); if (selectTool) { selectTool.value = "select"; selectTool.dispatchEvent(new Event("change", { bubbles: true })); }
      document.querySelectorAll("[data-whiteboard-quick-tool]").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.whiteboardQuickTool === "select")));
      renderWhiteboardObjects(canvas); saveWhiteboard(canvas); updateWhiteboardHistoryControls(); setWhiteboardStatus("Object deleted. Select and move is active again."); return;
    }
    const directTools = !["lasso-select", "emoji-stamp", "pull-3d", "laser-dimension", "fill", "eraser", "erase-object"].includes(tool);
    if (directTools && whiteboardRulerUnit !== "none") {
      const local = whiteboardRulerLocalPoint(point);
      const nearExtend = Math.hypot(local.x - whiteboardRuler.length, local.y - 31) < 28;
      const nearRotate = Math.hypot(local.x - whiteboardRuler.length, local.y + 24) < 28;
      const onRuler = local.x >= 0 && local.x <= whiteboardRuler.length && local.y >= 0 && local.y <= 62;
      if (nearExtend || nearRotate || onRuler) {
        whiteboardDrawing = { tool: "ruler-adjust", mode: nearRotate ? "rotate" : nearExtend ? "extend" : "move", start: point, originalRuler: structuredClone(whiteboardRuler) };
        canvas.setPointerCapture?.(event.pointerId); setWhiteboardStatus("Ruler selected directly. Drag to place it where you want."); return;
      }
    }
    if (tool === "text") {
      openWhiteboardTextEntry(point, canvas); return;
    }
    if (tool === "lasso-select") {
      whiteboardLassoPoints = [point]; whiteboardLassoBounds = null; whiteboardSelectionDownload = "";
      whiteboardDrawing = { tool, start: point }; canvas.setPointerCapture?.(event.pointerId); renderWhiteboardObjects(canvas); setWhiteboardStatus("Drag around the work you want to turn into an image."); return;
    }
    if (tool === "emoji-stamp") {
      const emoji = document.querySelector("[data-whiteboard-emoji]")?.value || "😀";
      const fontSize = Math.max(42, Number(document.querySelector("[data-whiteboard-size]")?.value ?? 6) * 3);
      pushWhiteboardHistory();
      const stamp = createWhiteboardObject("text", { text: emoji, emojiStamp: true, x: point.x - fontSize / 2, y: point.y - fontSize / 2, width: fontSize * 1.25, height: fontSize * 1.25, fontSize, color: "#12384d", background: "transparent", rotation: 0 });
      whiteboardObjects.push(stamp); whiteboardSelectedObjectId = stamp.id; renderWhiteboardObjects(canvas); saveWhiteboard(canvas); updateWhiteboardHistoryControls();
      setWhiteboardStatus(`${emoji} emoji stamped. Drag it to move, resize, rotate, copy, or delete it.`); return;
    }
    if (tool === "pull-3d") {
      if (!selected || ![...WHITEBOARD_CLOSED_2D_SHAPES, "text", "path", "line", "arrow"].includes(selected.type) || selected.strokeStyle === "eraser") { setWhiteboardStatus("Select a shape, highlighted text box, drawing, or line to make it 3D."); return; }
      pushWhiteboardHistory(); whiteboardSelectedObjectId = selected.id; whiteboardDrawing = { tool, objectId: selected.id, start: point, original: cloneEditableWhiteboardObject(selected) }; canvas.setPointerCapture?.(event.pointerId); return;
    }
    if (tool === "laser-dimension") {
      if (!whiteboardPendingDimension?.start) { whiteboardPendingDimension = { start: point, current: point, attempts: 0 }; renderWhiteboardObjects(canvas); setWhiteboardStatus("Laser point 1 selected. Move the glowing laser to the second point, then select it."); return; }
      whiteboardPendingDimension.end = point;
      whiteboardPendingDimension.current = point;
      renderWhiteboardObjects(canvas);
      const unit = whiteboardGridUnit === "inch" ? "in" : whiteboardGridUnit === "mm" ? "mm" : "cm";
      const unitControl = document.querySelector("[data-whiteboard-dimension-unit]"); if (unitControl) unitControl.value = unit;
      const tip = document.querySelector("[data-whiteboard-measurement-tip]"); if (tip) { tip.hidden = true; tip.textContent = ""; }
      const question = document.querySelector("[data-whiteboard-dimension-question]"); if (question) question.hidden = false;
      setWhiteboardStatus("Two points selected. Answer the measurement question to add the CAD dimension.");
      return;
    }
    if (tool === "ruler-adjust") {
      if (whiteboardRulerUnit === "none") { setWhiteboardStatus("Choose an English or metric ruler first."); return; }
      const local = whiteboardRulerLocalPoint(point);
      const nearExtend = Math.hypot(local.x - whiteboardRuler.length, local.y - 31) < 28;
      const nearRotate = Math.hypot(local.x - whiteboardRuler.length, local.y + 24) < 28;
      if (nearExtend || nearRotate || (local.x >= 0 && local.x <= whiteboardRuler.length && local.y >= 0 && local.y <= 62)) {
        whiteboardDrawing = { tool, mode: nearRotate ? "rotate" : nearExtend ? "extend" : "move", start: point, originalRuler: structuredClone(whiteboardRuler) };
      }
      return;
    }
    if (tool === "select") {
      whiteboardSelectedObjectId = selected?.id ?? "";
      if (selected) {
        whiteboardDrawing = { tool, objectId: selected.id, start: point, original: cloneEditableWhiteboardObject(selected) };
        canvas.setPointerCapture?.(event.pointerId);
        if (selected.type === "dimension") setWhiteboardStatus("Drag the red measurement to the object perimeter, or choose its comparison unit in Laser measure.");
      }
      syncWhiteboardDimensionCompareControl();
      renderWhiteboardObjects(canvas);
      return;
    }
    if (tool === "fill") {
      if (!fillSelectedWhiteboardObject(selected)) setWhiteboardStatus("Use the Paint Can on a closed 2D or 3D shape.");
      return;
    }
    if (tool === "erase-object") {
      if (!selected) { setWhiteboardStatus("Click a connected drawing, line, or filled shape to erase the whole object."); return; }
      const connectedIds = connectedWhiteboardObjectIds(selected);
      pushWhiteboardHistory(); whiteboardObjects = whiteboardObjects.filter((object) => !connectedIds.has(object.id)); whiteboardSelectedObjectId = "";
      renderWhiteboardObjects(canvas); saveWhiteboard(canvas); updateWhiteboardHistoryControls(); setWhiteboardStatus(`${connectedIds.size === 1 ? "Object" : "Connected objects"} erased. Use Undo to restore ${connectedIds.size === 1 ? "it" : "them"}.`); return;
    }
    if (tool === "eraser") {
      pushWhiteboardHistory();
      const size = Number(document.querySelector("[data-whiteboard-eraser-size]")?.value ?? 40);
      const object = createWhiteboardObject("path", { points: [point], color: "#ffffff", size, opacity: 1, strokeStyle: "eraser" });
      whiteboardObjects.push(object); whiteboardSelectedObjectId = "";
      whiteboardDrawing = { tool, objectId: object.id, start: point };
      canvas.setPointerCapture?.(event.pointerId);
      renderWhiteboardObjects(canvas);
      setWhiteboardStatus("Drag the eraser across anything you want to remove."); return;
    }
    pushWhiteboardHistory(); const color = document.querySelector("[data-whiteboard-color]")?.value ?? "#12384d", size = Number(document.querySelector("[data-whiteboard-size]")?.value ?? 6);
    const isDrawingStroke = ["pen", "calligraphy", "brush", "highlighter"].includes(tool);
    const strokeSize = tool === "highlighter" ? size * 2.5 : tool === "brush" ? size * 3 : tool === "calligraphy" ? size * 1.6 : size;
    const object = isDrawingStroke ? createWhiteboardObject("path", { points: [point], color, size: strokeSize, opacity: tool === "highlighter" ? 0.3 : tool === "brush" ? 0.78 : 1, strokeStyle: tool }) : createWhiteboardObject(tool, { x: point.x, y: point.y, width: 1, height: 1, color, size });
    whiteboardObjects.push(object); whiteboardSelectedObjectId = object.id; whiteboardDrawing = { tool, objectId: object.id, start: point }; canvas.setPointerCapture?.(event.pointerId);
  };
  const move = (event) => {
    const point = whiteboardPoint(event, canvas);
    if (!whiteboardDrawing) {
      const tool = document.querySelector("[data-whiteboard-tool]")?.value ?? "select";
      if (tool === "laser-dimension" && whiteboardPendingDimension?.start && !whiteboardPendingDimension?.end) { whiteboardPendingDimension.current = point; renderWhiteboardObjects(canvas); }
      return;
    }
    event.preventDefault();
    if (whiteboardDrawing.tool === "lasso-select") { whiteboardLassoPoints.push(point); renderWhiteboardObjects(canvas); return; }
    if (whiteboardDrawing.tool === "ruler-adjust") {
      const original = whiteboardDrawing.originalRuler;
      if (whiteboardDrawing.mode === "move") { whiteboardRuler.x = original.x + point.x - whiteboardDrawing.start.x; whiteboardRuler.y = original.y + point.y - whiteboardDrawing.start.y; }
      else if (whiteboardDrawing.mode === "rotate") whiteboardRuler.angle = Math.atan2(point.y - original.y, point.x - original.x);
      else { const dx = point.x - original.x, dy = point.y - original.y; whiteboardRuler.length = Math.max(150, Math.min(canvas.width * 1.5, dx * Math.cos(original.angle) + dy * Math.sin(original.angle))); }
      renderWhiteboardObjects(canvas); return;
    }
    const index = whiteboardObjects.findIndex((object) => object.id === whiteboardDrawing.objectId);
    if (index < 0) return;
    const object = whiteboardObjects[index];
    if (whiteboardDrawing.tool === "pull-3d") {
      const depth = Math.max(10, Math.min(120, Math.hypot(point.x - whiteboardDrawing.start.x, point.y - whiteboardDrawing.start.y)));
      whiteboardObjects[index] = makeWhiteboardObject3D(whiteboardDrawing.original, depth);
      renderWhiteboardObjects(canvas); return;
    }
    if (whiteboardDrawing.tool === "select") {
      const dx = point.x - whiteboardDrawing.start.x, dy = point.y - whiteboardDrawing.start.y;
      let updated;
      if (!whiteboardDrawing.changed && Math.hypot(dx, dy) < 2) return;
      if (!whiteboardDrawing.changed && !whiteboardDrawing.rotate && !whiteboardDrawing.resize) pushWhiteboardHistory();
      whiteboardDrawing.changed = true;
      if (whiteboardDrawing.rotate) {
        const { center, start, original } = whiteboardDrawing;
        if (Math.hypot(point.x - center.x, point.y - center.y) < 5) return;
        const angle = Math.atan2(point.y - center.y, point.x - center.x) - Math.atan2(start.y - center.y, start.x - center.x);
        const rotation = (original.rotation ?? 0) + angle;
        updated = { ...original, rotation: Math.atan2(Math.sin(rotation), Math.cos(rotation)) };
      } else if (whiteboardDrawing.original.type === "dimension" && !whiteboardDrawing.resize) {
        const angle = Math.atan2(whiteboardDrawing.original.height, whiteboardDrawing.original.width);
        updated = { ...whiteboardDrawing.original, annotationOffset: Number(whiteboardDrawing.original.annotationOffset ?? 18) + dx * -Math.sin(angle) + dy * Math.cos(angle) };
      } else updated = whiteboardDrawing.resize ? resizeWhiteboardObjectFromCorner(whiteboardDrawing.original, whiteboardDrawing.resizeCorner, dx, dy) : moveWhiteboardObject(whiteboardDrawing.original, dx, dy);
      if (updated.emojiStamp && whiteboardDrawing.resize) updated.fontSize = Math.max(18, updated.height / 1.25);
      if (object.element) updated.element = object.element;
      whiteboardObjects[index] = updated;
    } else if (object.type === "path") object.points.push(point);
    else { object.width = point.x - whiteboardDrawing.start.x; object.height = point.y - whiteboardDrawing.start.y; }
    renderWhiteboardObjects(canvas);
  };
  const end = () => {
    if (!whiteboardDrawing) return;
    const { tool: completedTool, objectId, changed } = whiteboardDrawing;
    whiteboardDrawing = null;
    if (completedTool === "select" && !changed) {
      renderWhiteboardObjects(canvas);
      return;
    }
    if (completedTool === "lasso-select") {
      updateWhiteboardLassoBounds();
      renderWhiteboardObjects(canvas);
      const dialog = document.querySelector("[data-whiteboard-lasso-confirmation]");
      if (whiteboardLassoBounds && dialog) {
        dialog.hidden = false;
        dialog.querySelector('[data-action="whiteboard-lasso-use"]')?.focus();
      }
      setWhiteboardStatus(whiteboardLassoBounds ? "Cutout ready. Choose whether to use it or delete the selected image." : "Draw a larger loop around the work you want to select.");
      return;
    }
    const completedObject = whiteboardObjects.find((object) => object.id === objectId);
    if ([...WHITEBOARD_CLOSED_2D_SHAPES, ...WHITEBOARD_3D_SHAPES, "line", "arrow"].includes(completedTool)) {
      const tool = document.querySelector("[data-whiteboard-tool]");
      if (tool) {
        tool.value = "select";
        tool.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }
    let status = completedTool === "eraser"
      ? "Eraser stroke saved. Use Undo to restore the erased area."
      : "Board saved. Select any object to move, resize, copy, or delete it.";
    if (completedTool === "line" && bisectWhiteboardShapeWithLine(completedObject)) {
      status = "Shape divided into two independently editable objects along the line.";
    } else if (isAccidentalWhiteboardDot(completedObject)) {
      whiteboardObjects = whiteboardObjects.filter((object) => object.id !== objectId);
      whiteboardSelectedObjectId = "";
      status = "No mark added. Drag on the board to draw a line or shape.";
    }
    renderWhiteboardObjects(canvas);
    saveWhiteboard(canvas);
    updateWhiteboardHistoryControls();
    setWhiteboardStatus(status);
  };
  canvas.addEventListener("pointerdown", start); canvas.addEventListener("pointermove", move); canvas.addEventListener("pointerup", end); canvas.addEventListener("pointercancel", end);
  canvas.addEventListener("dblclick", (event) => {
    if (document.querySelector("[data-whiteboard-tool]")?.value !== "select") return;
    const selected = hitTestObjects(whiteboardObjects.filter((object) => object.strokeStyle !== "eraser"), whiteboardPoint(event, canvas));
    if (!selected) return;
    if (selected.type === "text" && !selected.emojiStamp) {
      event.preventDefault();
      whiteboardSelectedObjectId = selected.id;
      openWhiteboardRichTextEditor(selected, canvas);
    } else if ([...WHITEBOARD_CLOSED_2D_SHAPES, ...WHITEBOARD_3D_SHAPES, "shape-fragment"].includes(selected.type)) {
      event.preventDefault();
      openWhiteboardTextEntry(whiteboardObjectCenter(objectBounds(selected)), canvas, { centered: true });
    }
  });
  canvas.addEventListener("contextmenu", (event) => {
    const point = whiteboardPoint(event, canvas), selected = hitTestObjects(whiteboardObjects.filter((object) => object.strokeStyle !== "eraser"), point);
    if (!selected && !whiteboardClipboard) return;
    event.preventDefault(); whiteboardContextPoint = point;
    if (selected) { whiteboardSelectedObjectId = selected.id; syncWhiteboardDimensionCompareControl(); renderWhiteboardObjects(canvas); }
    const menu = document.querySelector("[data-whiteboard-context-menu]");
    if (menu) { menu.hidden = false; menu.style.left = `${Math.min(event.clientX, window.innerWidth - 180)}px`; menu.style.top = `${Math.min(event.clientY, window.innerHeight - 170)}px`; menu.querySelector('[data-action="whiteboard-copy-image"]').disabled = !selected; menu.querySelector('[data-action="whiteboard-cut-image"]').disabled = !selected; menu.querySelector('[data-action="whiteboard-paste-image"]').disabled = !whiteboardClipboard; menu.querySelector("button:not([disabled])")?.focus(); }
    setWhiteboardStatus(selected ? "Object selected. Choose Copy Image, Cut Image, or Paste Image." : "Choose Paste Image to place the copied object here.");
  });
  updateWhiteboardHistoryControls();
}

function stopVoiceMeter(message = "Voice Meter stopped. No audio was saved.") {
  if (voiceMeterAnimationFrame) window.cancelAnimationFrame(voiceMeterAnimationFrame);
  voiceMeterAnimationFrame = null;
  voiceMeterStream?.getTracks().forEach((track) => track.stop());
  voiceMeterStream = null;
  if (voiceMeterAudioContext && voiceMeterAudioContext.state !== "closed") void voiceMeterAudioContext.close();
  voiceMeterAudioContext = null;
  recordVoiceMeterUse();
  document.querySelectorAll("[data-student-voice-meter]").forEach((meter) => { meter.hidden = true; });
  document.querySelectorAll('[data-action="voice-meter-start"]').forEach((button) => { button.disabled = false; });
  document.querySelectorAll('[data-action="voice-meter-stop"]').forEach((button) => { button.disabled = true; });
  const status = document.querySelector("[data-voice-meter-status]");
  if (status) status.textContent = message;
  document.querySelectorAll("[data-live-voice-status]").forEach((label) => { label.dataset.state = "off"; label.innerHTML = `<span aria-hidden="true"></span> Voice Meter is off`; });
  voiceBobState = "green"; voiceBobStateChangedAt = 0; floatingBobGreenSince = Date.now();
  updateVoiceMeterPresentation(0);
  refreshCurrentClassPlan();
}

async function startVoiceMeter() {
  const status = document.querySelector("[data-voice-meter-status]");
  if (!navigator.mediaDevices?.getUserMedia) {
    if (status) status.textContent = "Voice Meter is not supported in this browser. Open the platform in Chrome.";
    return;
  }
  if (status) status.textContent = "Requesting microphone permission…";
  try {
    voiceMeterStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    voiceBobStateChangedAt = 0; floatingBobGreenSince = Date.now();
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    voiceMeterAudioContext = new AudioContextClass();
    const analyser = voiceMeterAudioContext.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.72;
    voiceMeterAudioContext.createMediaStreamSource(voiceMeterStream).connect(analyser);
    beginVoiceMeterUsage();
    const samples = new Uint8Array(analyser.fftSize);
    document.querySelectorAll("[data-student-voice-meter]").forEach((meter) => { meter.hidden = !studentDisplayVoiceMeterIsEnabled(); });
    document.querySelectorAll('[data-action="voice-meter-start"]').forEach((button) => { button.disabled = true; });
    document.querySelectorAll('[data-action="voice-meter-stop"]').forEach((button) => { button.disabled = false; });
    if (status) status.textContent = "Voice Meter is listening. Audio is analyzed live and never saved.";
    document.querySelectorAll("[data-live-voice-status]").forEach((label) => { label.dataset.state = "on"; label.innerHTML = `<span aria-hidden="true"></span> Voice Meter is on and listening`; });
    const sample = () => {
      if (!voiceMeterAudioContext || !voiceMeterStream) return;
      analyser.getByteTimeDomainData(samples);
      const level = Math.max(0, Math.min(100, Math.round(rmsToVoiceLevel(samples) * voiceMeter.readSensitivity() / 100)));
      const sampledAt = Date.now();
      const elapsed = Math.min(250, Math.max(0, sampledAt - voiceMeterUsage.lastSampleAt));
      const change = Math.abs(level - voiceMeterUsage.previousLevel);
      const detectedMode = level <= 22 ? "independent" : (level <= 58 && change <= 9 ? "teacher-led" : "collaborative");
      voiceMeterUsage.detectedSeconds[detectedMode] += elapsed / 1000;
      voiceMeterUsage.goalMilliseconds += elapsed;
      if (level > voiceMeterUsage.target) voiceMeterUsage.loudMilliseconds += elapsed;
      voiceMeterUsage.lastSampleAt = sampledAt;
      voiceMeterUsage.previousLevel = level;
      voiceMeterUsage.total += level;
      voiceMeterUsage.count += 1;
      voiceMeterUsage.peak = Math.max(voiceMeterUsage.peak, level);
      updateVoiceMeterPresentation(level);
      voiceMeterAnimationFrame = window.requestAnimationFrame(sample);
    };
    sample();
  } catch {
    stopVoiceMeter("Microphone permission is blocked. Allow microphone access, then try again.");
  }
}

async function startReflectionDictation(button) {
  const form = button.closest('[data-form="weekly-reflection"]');
  const field = form?.elements.explanation;
  const status = form?.querySelector("[data-reflection-speech-status]");
  const stopButton = form?.querySelector('[data-action="reflection-dictate-stop"]');
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!form || !field || !status) return;
  if (!Recognition) {
    status.textContent = "Speak Answer is not supported in this browser. Open the platform in Chrome or type your answer.";
    return;
  }
  if (reflectionRecognition) {
    reflectionRecognition.stop();
    return;
  }
  button.disabled = true;
  button.setAttribute("aria-pressed", "true");
  status.textContent = "Requesting microphone permission…";
  try {
    if (navigator.mediaDevices?.getUserMedia) {
      const permissionStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      permissionStream.getTracks().forEach((track) => track.stop());
    }
  } catch {
    button.disabled = false;
    button.setAttribute("aria-pressed", "false");
    status.textContent = "Microphone permission is blocked. Allow microphone access in the browser, then try again.";
    return;
  }
  const recognition = new Recognition();
  reflectionRecognition = recognition;
  const answerBeforeListening = field.value.trim();
  recognition.lang = document.documentElement.lang || "en-US";
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  button.hidden = true;
  if (stopButton) stopButton.hidden = false;
  status.textContent = "Start speaking now — listening.";
  recognition.onresult = (event) => {
    const spoken = Array.from(event.results ?? [])
      .filter((result) => result.isFinal !== false)
      .map((result) => String(result?.[0]?.transcript ?? "").trim())
      .filter(Boolean)
      .join(" ");
    if (!spoken) return;
    field.value = `${answerBeforeListening}${answerBeforeListening ? " " : ""}${spoken}`.slice(0, 500);
    field.focus();
    status.textContent = "Your spoken answer was added. Check it before submitting.";
  };
  recognition.onerror = (event) => {
    const permissionError = event.error === "not-allowed" || event.error === "service-not-allowed";
    status.textContent = permissionError
      ? "Microphone permission is blocked. Allow microphone access in the browser, then try again."
      : "I couldn't hear that. Try again or type your answer.";
  };
  recognition.onend = () => {
    reflectionRecognition = null;
    button.disabled = false;
    button.hidden = false;
    if (stopButton) stopButton.hidden = true;
    button.setAttribute("aria-pressed", "false");
    if (status.textContent === "Start speaking now — listening.") status.textContent = "Listening stopped. No words were added; try again or type your answer.";
  };
  try {
    recognition.start();
  } catch {
    reflectionRecognition = null;
    button.disabled = false;
    button.hidden = false;
    if (stopButton) stopButton.hidden = true;
    button.setAttribute("aria-pressed", "false");
    status.textContent = "Speak Answer could not start. Try Chrome or type your answer.";
  }
}

function closeQuickMessageBoard() {
  const panel = document.querySelector("[data-message-board-quick-panel]");
  const home = document.querySelector("[data-message-board-home]");
  const board = document.querySelector("#teacher-message-board");
  if (home && board) home.append(board);
  if (panel) panel.hidden = true;
}

function closeQuickClassSchedule() {
  const panel = document.querySelector("[data-class-schedule-quick-panel]");
  const storage = document.querySelector("[data-class-schedule-storage]");
  const schedule = document.querySelector("#teacher-class-schedule");
  if (storage && schedule) storage.append(schedule);
  if (panel) panel.hidden = true;
}

function askStudentWhiteboardPermission() {
  const dialog = document.querySelector("[data-student-whiteboard-permission]");
  if (!dialog || dialog.open) return Promise.resolve(false);
  dialog.returnValue = "no";
  return new Promise((resolve) => {
    dialog.addEventListener("close", () => resolve(dialog.returnValue === "yes"), { once: true });
    dialog.showModal();
  });
}

let studentWhiteboardAssignmentTimer;

async function updateStudentWhiteboardAvailability(launch) {
  if (!launch?.isConnected) return;
  const result = await classroomLesson.workspace({ kind: "whiteboard-assignments" });
  if (!launch.isConnected || !result.ok) return;
  launch.hidden = !result.assignments.length;
  const allowed = new Set(result.assignments.map(({ id }) => id));
  launch.querySelectorAll("[data-assignment-id]").forEach((button) => {
    if (!allowed.has(button.dataset.assignmentId)) button.remove();
  });
}

async function handleClick(event) {
  const lockedRegion = event.target.closest(".is-captains-log-locked");
  const lockedControl = event.target.closest("a, button, input, select, textarea");
  const lockedAction = lockedControl?.dataset.action ?? "";
  const allowedWhileLocked = lockedAction.startsWith("read-") || lockedControl?.classList.contains("platform-student-listen-button");
  if (lockedRegion && lockedControl && !allowedWhileLocked) {
    event.preventDefault();
    document.querySelector("#reflection-check-title")?.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  const action = event.target.closest("[data-action]");
  const sectionLink = event.target.closest('a[href^="#"]:not([href^="#/"]):not([target])');
  if (sectionLink) {
    const destination = document.getElementById(sectionLink.hash.slice(1));
    const gated = sectionLink.dataset.promptLocked === "true" || destination?.closest(".is-captains-log-locked");
    if (destination || gated) {
      event.preventDefault();
      const section = gated ? document.getElementById("reflection-check-title") : destination;
      if (section) {
        section.setAttribute("tabindex", "-1");
        section.focus({ preventScroll: true });
        section.scrollIntoView({ block: "start" });
      }
      if (gated) return;
    }
  }
  if (!action) return;
  if (action.dataset.action === "jump-to-teacher-mission-step") {
    const route = action.closest(".platform-teacher-mission-route");
    const section = document.getElementById(action.dataset.stepId);
    if (!route || !section?.matches("[data-mission-step]")) return;
    selectedTeacherMissionStep = section.id;
    section.hidden = false;
    route.querySelectorAll("[data-step-id]").forEach((button) => {
      const current = button === action;
      button.classList.toggle("is-current", current);
      if (current) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    });
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
    section.scrollIntoView({ block: "start" });
    return;
  }
  if (action.dataset.action === "open-todays-student-preview") {
    showTodaysStudentPreview();
    return;
  }
  if (action.dataset.action === "start-due-captains-log") {
    const reminder = document.querySelector("[data-student-captains-log-reminder]");
    if (reminder) reminder.hidden = true;
    const form = document.querySelector(".platform-student-reflection-form");
    if (form) form.open = true;
    document.querySelector("#reflection-check-title")?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => form?.querySelector("select, textarea, input")?.focus(), 350);
    return;
  }
  if (action.dataset.action === "dismiss-captains-log-reminder") {
    const reminder = action.closest("[data-student-captains-log-reminder]");
    if (reminder) { reminder.hidden = true; reminder.dataset.dismissed = "true"; }
    return;
  }
  if (action.dataset.action === "generate-new-class-bob-names") {
    const form = action.closest('[data-form="production-classroom-setup"]');
    const status = form.querySelector("[data-roster-paste-status]");
    const result = formatPastedRoster(form.elements.rosterPaste.value, form.elements.rosterOrder.value);
    if (!result.ok) {
      status.textContent = rosterPasteError(result);
      (result.reason === "name-order" ? form.elements.rosterOrder : form.elements.rosterPaste).focus();
      return;
    }
    const usedLabels = [...result.labels];
    const rows = result.labels.map((name) => {
      const [bobName] = randomNameBobChoices(name, { usedLabels });
      usedLabels.push(bobName);
      return `<tr><td><input name="generatedRosterName" aria-label="Roster name for ${escapeHtml(name)}" maxlength="80" value="${escapeHtml(name)}"></td><td><input name="generatedBobName" aria-label="Bob Name for ${escapeHtml(name)}" maxlength="80" value="${escapeHtml(bobName)}"></td></tr>`;
    });
    const preview = form.querySelector("[data-new-class-bob-names]");
    preview.innerHTML = `<table><thead><tr><th scope="col">Student name</th><th scope="col">Bob Name</th></tr></thead><tbody>${rows.join("")}</tbody></table>`;
    preview.hidden = false;
    form.querySelector("[data-error]").hidden = true;
    status.textContent = result.duplicates.length ? "Two or more roster names match. Edit them in the table so each student has a distinct name."
      : `${result.labels.length} Bob Names created. You can edit them before creating the class.`;
    return;
  }
  if (action.dataset.action === "open-student-quest-step") {
    const map = action.closest(".platform-student-quest-map");
    map?.querySelectorAll(".platform-student-quest-stop").forEach((stop) => {
      stop.classList.toggle("is-current", stop === action);
      if (stop === action) stop.setAttribute("aria-current", "step");
      else stop.removeAttribute("aria-current");
    });
    return;
  }
  if (action.dataset.action === "open-student-calendar-day") {
    const detail = action.closest(".platform-student-calendar")?.querySelector("[data-student-calendar-detail]");
    if (!detail) return;
    const symbol = action.dataset.calendarToday === "true" ? "TODAY" : action.dataset.calendarWork === "true" ? "SAVED" : "—";
    detail.querySelector("strong").textContent = `${symbol} ${action.dataset.calendarDate}`;
    detail.querySelector("span").textContent = action.dataset.calendarWork === "true" ? `Main activity: ${action.dataset.calendarActivity}` : "No saved work";
    const activityLink = detail.querySelector("[data-student-calendar-activity-link]");
    if (activityLink) { activityLink.hidden = action.dataset.calendarWork !== "true"; activityLink.href = action.dataset.calendarUrl || "#student-todays-activities"; }
    action.closest(".platform-student-calendar-days")?.querySelectorAll(".is-selected").forEach((day) => day.classList.remove("is-selected"));
    action.classList.add("is-selected");
    return;
  }
  if (action.dataset.action === "read-student-section") {
    const section = action.closest("section, article, details");
    if (!section || !("speechSynthesis" in window)) { action.textContent = "Listening unavailable"; return; }
    if (window.speechSynthesis.speaking && action.getAttribute("aria-pressed") === "true") {
      window.speechSynthesis.cancel();
      action.setAttribute("aria-pressed", "false");
      action.textContent = "Listen";
      return;
    }
    window.speechSynthesis.cancel();
    document.querySelectorAll('[data-action="read-student-section"][aria-pressed="true"]').forEach((button) => { button.setAttribute("aria-pressed", "false"); button.textContent = "Listen"; });
    const copy = section.cloneNode(true);
    copy.querySelectorAll("section, article, nav, form, details, button, [aria-hidden='true'], [hidden]").forEach((element) => element.remove());
    const text = copy.textContent.replace(/\s+/g, " ").trim();
    if (!text) return;
    const message = new SpeechSynthesisUtterance(text);
    message.rate = 0.86;
    message.onend = () => { action.setAttribute("aria-pressed", "false"); action.textContent = "Listen"; };
    action.setAttribute("aria-pressed", "true");
    action.textContent = "■ Stop";
    window.speechSynthesis.speak(message);
    return;
  }
  if (action.dataset.action === "read-student-launches") {
    const status = action.closest(".platform-school-start-launcher")?.querySelector("[data-student-launch-listen-status]");
    if (!("speechSynthesis" in window)) { if (status) status.textContent = "Listening is not available on this device."; return; }
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
      action.setAttribute("aria-pressed", "false");
      action.textContent = "Listen";
      if (status) status.textContent = "Reading stopped.";
      return;
    }
    const sidePaths = [...action.closest(".platform-school-start-launcher").querySelectorAll("[data-student-side-paths strong]")]
      .map((title) => title.textContent).join(". ");
    const sidePathWords = sidePaths ? `Side Paths. ${sidePaths}.` : "No Side Paths assigned yet.";
    const visibleTools = new Set([...action.closest(".platform-school-start-launcher").querySelectorAll(".platform-workshop-program-title")].map((img) => img.alt));
    const tools = STUDENT_WORKSHOP_TOOLS.filter(({ name }) => visibleTools.has(name)).map(({ name, description }) => `${name}. ${description}`).join(" ");
    const message = new SpeechSynthesisUtterance(`${tools} ${sidePathWords}`);
    message.rate = 0.86;
    message.onend = () => { action.setAttribute("aria-pressed", "false"); action.textContent = "Listen"; if (status) status.textContent = "Choose the tool you need."; };
    action.setAttribute("aria-pressed", "true");
    action.textContent = "■ Stop";
    if (status) status.textContent = "Reading the choices aloud.";
    window.speechSynthesis.speak(message);
    return;
  }
  if (action.dataset.action === "open-do-now-editor" || action.dataset.action === "edit-do-now") { openDoNowEditor(readLiveDoNow() || readDoNowPosts().find((item) => item.classId === currentDoNowClassId()) || null); return; }
  if (action.dataset.action === "close-do-now-editor") { action.closest("[data-do-now-editor]")?.remove(); return; }
  if (action.dataset.action === "save-do-now") { saveDoNowDraft(false); return; }
  if (action.dataset.action === "show-do-now") { saveDoNowDraft(true); return; }
  if (action.dataset.action === "copy-do-now") { updateDoNowDraftFromEditor(action.closest("[data-do-now-editor]")); doNowDraft = { ...structuredClone(doNowDraft), id: `do-now-${Date.now()}`, title: `${doNowDraft.title} — Copy`, savedAt: Date.now(), live: false }; openDoNowEditor(doNowDraft); const status = document.querySelector("[data-do-now-status]"); if (status) status.textContent = "Copy created. Change it as needed, then save it."; return; }
  if (action.dataset.action === "hide-do-now") { window.sessionStorage.removeItem(DO_NOW_LIVE_KEY); syncDoNowPresentation(null); return; }
  if (action.dataset.action === "add-do-now-box") { updateDoNowDraftFromEditor(action.closest("[data-do-now-editor]")); doNowDraft.boxes.push({ id: `box-${Date.now()}`, text: "Add your next direction.", color: "#12384d", size: 28, font: "Arial", bold: false, italic: false, underline: false, backgroundType: "solid", background1: "#ffffff", background2: "#ffffff" }); openDoNowEditor(doNowDraft); return; }
  if (action.dataset.action === "remove-do-now-box") { updateDoNowDraftFromEditor(action.closest("[data-do-now-editor]")); doNowDraft.boxes.splice(Number(action.closest("[data-do-now-box]")?.dataset.doNowBox), 1); openDoNowEditor(doNowDraft); return; }
  if (action.dataset.action === "do-now-toggle-format") { const box = doNowDraft?.boxes[Number(action.closest("[data-do-now-box]")?.dataset.doNowBox)]; if (box) { box[action.dataset.format] = !box[action.dataset.format]; action.setAttribute("aria-pressed", String(box[action.dataset.format])); updateDoNowDraftFromEditor(action.closest("[data-do-now-editor]")); } return; }
  if (action.dataset.action === "remove-do-now-image") { if (doNowDraft) doNowDraft.image = ""; openDoNowEditor(doNowDraft); return; }
  if (action.dataset.action === "load-do-now") { const id = action.closest("[data-do-now-editor]")?.querySelector("[data-do-now-saved]")?.value; const post = readDoNowPosts().find((item) => item.id === id); if (post) openDoNowEditor(post); return; }
  if (action.dataset.action === "delete-do-now") { const editor = action.closest("[data-do-now-editor]"), id = editor?.querySelector("[data-do-now-saved]")?.value; if (id && window.confirm("Delete this saved Do Now Post?")) { writeDoNowPosts(readDoNowPosts().filter((item) => item.id !== id)); openDoNowEditor(); } return; }
  if (handleNamePickerAction(action, document)) return;
  if (handleActivitySideTimerAction(action)) return;
  if (action.dataset.action === "assign-research-bank-group") { const state = session.read(), classId = currentTeacherClass(state.teacherId)?.id, group = readTeacherResearchLinkBank().find((item) => item.id === action.dataset.researchGroupId); if (!classId || !group) return; writeTeacherAssignedResearch(classId, { topic: group.title, links: group.links }); render(); return; }
  if (action.dataset.action === "delete-research-bank-group") { const group = readTeacherResearchLinkBank().find((item) => item.id === action.dataset.researchGroupId); if (!group || !window.confirm(`Delete the link group “${group.title}”?`)) return; writeTeacherResearchLinkBank(readTeacherResearchLinkBank().filter((item) => item.id !== group.id)); render(); return; }
  if (action.dataset.action === "preview-assigned-google-search") { const topic = action.closest("form")?.elements.topic?.value.trim(); if (!topic) { action.closest("form")?.elements.topic?.focus(); return; } window.open(`https://www.google.com/search?q=${encodeURIComponent(topic)}`, "_blank", "noopener"); return; }
  if (action.dataset.action === "clear-assigned-research") { const state = session.read(), classId = currentTeacherClass(state.teacherId)?.id, form = action.closest("form"); if (!classId || !form) return; writeTeacherAssignedResearch(classId, { topic: "", links: [] }); form.reset(); form.querySelector("[data-assigned-research-status]").textContent = "Teacher-Assigned Research was cleared for this class in this browser."; return; }
  if (action.dataset.action === "open-assigned-research") { const state = session.read(), approved = readTeacherAssignedResearch(state.classId).links.find((link) => link.url === action.dataset.researchUrl), status = action.closest(".platform-assigned-research")?.querySelector("[data-assigned-research-student-status]"); if (!approved) { if (status) status.textContent = "This resource is not currently approved by your teacher."; return; } const width = Math.max(480, Math.floor(screen.availWidth / 2)), height = screen.availHeight, researchWindow = window.open(approved.url, "thinkamigbob-assigned-research", `popup=yes,width=${width},height=${height},left=${width},top=0,resizable=yes`); if (!researchWindow) { if (status) status.textContent = "The browser blocked the research window. Allow pop-ups for this platform, then try again."; return; } try { window.moveTo(0, 0); window.resizeTo(width, height); } catch {} if (status) status.textContent = `${approved.title} opened. Your browser may ask you to place the windows side by side.`; const closedCheck = window.setInterval(() => { if (!researchWindow.closed) return; window.clearInterval(closedCheck); try { window.moveTo(0, 0); window.resizeTo(screen.availWidth, screen.availHeight); } catch {} if (status?.isConnected) status.textContent = "The research resource closed. The platform is ready to use full screen again."; }, 1000); return; }
  if (action.dataset.action === "whiteboard-activate-text") { activateWhiteboardTextTool(); return; }
  if (action.dataset.action === "whiteboard-format-text") {
    if (!formatSelectedWhiteboardText(action.dataset.textCommand)) action.setAttribute("aria-pressed", String(action.getAttribute("aria-pressed") !== "true"));
    activateWhiteboardTextTool(); refreshPendingWhiteboardTextEntryStyle(); return;
  }
  if (action.dataset.action === "whiteboard-choose-text-font") {
    const font = action.dataset.textFont, fontControl = document.querySelector("[data-whiteboard-text-font]"); if (fontControl) fontControl.value = font;
    const selected = whiteboardObjects.find((object) => object.id === whiteboardSelectedObjectId);
    if (selected?.type === "text" && !selected.emojiStamp) formatSelectedWhiteboardText("font");
    activateWhiteboardTextTool(`${font} selected. Click anywhere on the whiteboard to start typing.`); refreshPendingWhiteboardTextEntryStyle();
    return;
  }
  if (action.closest("[data-class-resource-teacher]") || action.dataset.action?.startsWith("timer-") || action.dataset.action === "instant-timer") window.setTimeout(refreshCurrentClassPlan, 0);
  if (action.dataset.action === "open-current-plan-editor") {
    const modal = action.closest(".platform-current-class-plan")?.querySelector("[data-current-plan-modal]")
      ?? document.querySelector("[data-current-plan-modal]");
    const content = modal?.querySelector("[data-current-plan-editor-content]");
    const title = modal?.querySelector("#current-plan-editor-title");
    const state = session.read();
    const classId = modal?.dataset.currentClassId || currentTeacherClass(state.teacherId)?.id || state.classId;
    const teacherId = modal?.dataset.currentTeacherId || state.teacherId;
    if (!modal || !content || !title || !classId) return;
    const labels = { activities: "Edit Assigned Activities", access: "Student Resource Access", message: "Edit Current Message", timer: "Adjust Today’s Timer", whiteboard: "Latest Whiteboard", voice: "Voice Meter History" };
    title.textContent = labels[action.dataset.currentPlanEditor] || "Quick edit";
    content.innerHTML = currentClassPlanEditorMarkup(action.dataset.currentPlanEditor, classId, teacherId);
    modal.dataset.editorCategory = action.dataset.currentPlanEditor;
    modal.hidden = false;
    modal.querySelector('[data-action="close-current-plan-editor"]')?.focus();
    return;
  }
  if (action.dataset.action === "close-current-plan-editor") {
    closeCurrentClassPlanEditor();
    document.querySelector(`[data-current-plan-editor="${action.closest("[data-current-plan-modal]")?.dataset.editorCategory || ""}"]`)?.focus();
    return;
  }
  if (action.dataset.action === "return-current-plan") {
    closeCurrentClassPlanEditor();
    const plan = document.querySelector(".platform-current-class-plan");
    plan?.scrollIntoView({ behavior: "smooth", block: "start" });
    plan?.querySelector(`[data-current-plan-editor="${action.closest("[data-current-plan-modal]")?.dataset.editorCategory || ""}"]`)?.focus();
    return;
  }
  if (action.dataset.action === "return-to-current-class-plan") {
    closeCurrentClassPlanEditor();
    closeQuickMessageBoard();
    closeQuickClassSchedule();
    const readinessPanel = document.querySelector('[data-form="class-readiness"]');
    if (readinessPanel) readinessPanel.hidden = true;
    const plan = document.querySelector(".platform-current-class-plan");
    plan?.scrollIntoView({ behavior: "smooth", block: "start" });
    plan?.querySelector("#current-class-plan-title")?.focus?.();
    return;
  }
  if (action.dataset.action === "current-plan-open-resources") {
    closeCurrentClassPlanEditor();
    document.querySelector("#teacher-todays-resources")?.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  if (action.dataset.action === "save-current-plan-message") {
    const modal = action.closest("[data-current-plan-modal]");
    const value = modal?.querySelector("[data-current-plan-message]")?.value ?? "";
    const result = teacherMemo.save(value);
    const status = modal?.querySelector("[data-current-plan-editor-status]");
    if (status) status.textContent = result.ok ? "Message saved and displayed." : value.trim() ? `Keep the message to ${TEACHER_MEMO_MAX_CHARACTERS} characters or fewer.` : "Type a message before saving.";
    if (result.ok) {
      preserveCurrentClassSetup(currentTeacherClass(session.read().teacherId)?.id);
      syncTeacherMemoPresentation();
    }
    return;
  }
  if (action.dataset.action === "clear-current-plan-message") {
    teacherMemo.clear();
    preserveCurrentClassSetup(currentTeacherClass(session.read().teacherId)?.id);
    syncTeacherMemoPresentation();
    const modal = action.closest("[data-current-plan-modal]");
    const field = modal?.querySelector("[data-current-plan-message]");
    const status = modal?.querySelector("[data-current-plan-editor-status]");
    if (field) field.value = "";
    if (status) status.textContent = "Message cleared.";
    return;
  }
  if (["open-message-board-quick", "open-whiteboard", "open-today-timer-tools"].includes(action.dataset.action)) closeCurrentClassPlanEditor();
  if (action.dataset.action === "toggle-bob-on-screen") {
    const screen = action.dataset.bobScreen;
    if (screen !== "teacher" && screen !== "classroom") return;
    const daily = readClassroomBobDailyMenu();
    writeClassroomBobDailyMenu({ ...daily, screens: { ...daily.screens, [screen]: !classroomBobVisibleOn(screen, daily) } });
    applyClassroomBobDisplay();
    scheduleNextBobMove();
    return;
  }
  if (action.dataset.action === "open-teacher-preview") {
    session.signInTeacher("teacher-preview-1");
    navigate(ROUTES.TEACHER_DASHBOARD);
    return;
  }
  if (action.dataset.action === "open-student-preview") {
    session.signInStudent("class-preview-1", "student-preview-1");
    navigate(ROUTES.STUDENT_DASHBOARD);
    return;
  }
  if (action.dataset.action === "open-class-readiness") {
    const panel = document.querySelector("[data-form='class-readiness']");
    if (panel) {
      const state = session.read();
      const classId = currentTeacherClass(state.teacherId)?.id;
      const goals = panel.querySelector("[data-quick-goals]");
      if (classId && goals?.dataset.goalsMode === "automatic" && !missionSettings(classId).goals) goals.outerHTML = todaysGoalInputsMarkup(classId);
      closeQuickMessageBoard();
      closeQuickClassSchedule();
      panel.closest("[data-mission-step]").hidden = false;
      panel.hidden = false;
      const lesson = panel.closest(".platform-todays-lesson");
      lesson.scrollIntoView({ block: "start" });
      lesson.querySelector("#todays-lesson-title").focus({ preventScroll: true });
    }
    return;
  }
  if (action.dataset.action === "open-today-timer-tools") {
    const card = document.querySelector("#teacher-timer-card");
    const adjuster = card?.querySelector(".platform-timer-display-settings");
    if (adjuster) adjuster.open = true;
    card?.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  if (action.dataset.action === "toggle-smartboard-tool") {
    const display = action.closest("#platform-student-timer-display");
    installSmartboardToolPopoutButtons(document);
    const tool = display?.querySelector(`[data-smartboard-tool="${action.dataset.smartboardToolName}"]`);
    if (tool) {
      tool.hidden = !tool.hidden;
      if (!tool.hidden) {
        bringSmartboardToolForward(tool);
        keepSmartboardToolsOnScreen(document);
      }
    }
    return;
  }
  if (action.dataset.action === "reset-smartboard-tools") {
    resetSmartboardToolPositions(action.ownerDocument || document);
    return;
  }
  if (action.dataset.action === "fullscreen-classroom-display") {
    void toggleClassroomDisplayFullscreen(action);
    return;
  }
  if (action.dataset.action === "exit-classroom-fullscreen") {
    void exitClassroomDisplayFullscreen(action.ownerDocument);
    return;
  }
  if (action.dataset.action === "popout-smartboard-tool") {
    openSmartboardToolPopout(action.closest("[data-smartboard-tool]"));
    return;
  }
  if (action.dataset.action === "fullscreen-smartboard-tool") {
    toggleSmartboardToolMaximized(action.closest("[data-smartboard-tool]"));
    return;
  }
  if (action.dataset.action === "close-smartboard-tool") {
    const tool = action.closest("[data-smartboard-tool]");
    if (tool) {
      tool.hidden = true;
      const display = tool.closest("#platform-student-timer-display[data-tool-only]");
      if (display) { display.hidden = true; delete display.dataset.toolOnly; }
    }
    return;
  }
  if (action.dataset.action === "open-message-board-quick") {
    const settings = document.querySelector("[data-form='class-readiness']");
    const panel = document.querySelector("[data-message-board-quick-panel]");
    const host = panel?.querySelector("[data-message-board-quick-host]");
    const board = document.querySelector("#teacher-message-board");
    if (settings) settings.hidden = true;
    closeQuickClassSchedule();
    if (panel && host && board) {
      panel.hidden = false;
      host.append(board);
    }
    return;
  }
  if (action.dataset.action === "open-class-schedule-quick") {
    pendingScrollTarget = "teacher-class-schedule";
    navigate(ROUTES.TEACHER_CLASSES);
    return;
  }
  if (action.dataset.action === "close-class-schedule-quick") {
    closeQuickClassSchedule();
    document.querySelector('[data-action="open-class-schedule-quick"]')?.focus();
    return;
  }
  if (action.dataset.action === "close-message-board-quick") {
    closeQuickMessageBoard();
    document.querySelector('[data-action="open-message-board-quick"]')?.focus();
    return;
  }
  if (action.dataset.action === "close-class-readiness") {
    const panel = document.querySelector("[data-form='class-readiness']");
    if (panel) panel.hidden = true;
    return;
  }
  if (action.dataset.action === "add-quick-goal") {
    const goals = action.closest("[data-quick-goals]");
    const list = goals?.querySelector("[data-quick-goal-list]");
    if (!goals || !list) return;
    goals.dataset.goalsMode = "custom";
    list.querySelector("[data-no-quick-goals]")?.remove();
    const index = list.querySelectorAll('[name="todayGoal"]').length;
    list.insertAdjacentHTML("beforeend", `<label>I Can Goal ${index + 1}<span><input name="todayGoal" maxlength="90" value="I can "><button type="button" data-action="delete-quick-goal" aria-label="Delete I Can goal ${index + 1}">Delete</button></span></label>`);
    list.querySelectorAll('[name="todayGoal"]')[index]?.focus();
    return;
  }
  if (action.dataset.action === "delete-quick-goal") {
    const goals = action.closest("[data-quick-goals]");
    const list = goals?.querySelector("[data-quick-goal-list]");
    action.closest("label")?.remove();
    if (goals) goals.dataset.goalsMode = "custom";
    if (list && !list.querySelector('[name="todayGoal"]')) list.innerHTML = `<p data-no-quick-goals>No goal is currently assigned.</p>`;
    return;
  }
  if (action.dataset.action === "keep-readiness-mission") {
    const form = action.closest("[data-form='class-readiness']");
    const confirmation = form?.querySelector("[data-readiness-no-mission-confirmation]");
    if (confirmation) confirmation.hidden = true;
    if (form?.elements.mission) form.elements.mission.value = "previous";
    form?.elements.mission?.focus();
    return;
  }
  if (action.dataset.action === "confirm-readiness-no-mission") {
    const form = action.closest("[data-form='class-readiness']");
    const confirmation = form?.querySelector("[data-readiness-no-mission-confirmation]");
    if (confirmation) confirmation.hidden = true;
    if (form) form.dataset.noMissionConfirmed = "true";
    form?.querySelector('[data-action="save-class-readiness"]')?.click();
    return;
  }
  if (action.dataset.action === "save-class-readiness") {
    const form = action.closest("[data-form='class-readiness']");
    const state = session.read();
    const classId = currentTeacherClass(state.teacherId)?.id;
    if (!form || !classId) return;
    const missionChoice = form.elements.mission.value;
    const planningRange = String(form.elements.planningRange?.value || "today");
    const planningWindows = { today: { label: "Today", schoolDays: 1 }, week: { label: "This week", schoolDays: 5 }, "seven-weeks": { label: "7 weeks", schoolDays: 35 } };
    const selectedWindow = planningWindows[planningRange] || planningWindows.today;
    const planningWindow = { ...selectedWindow, scope: planningRange, startsOn: new Date().toISOString().slice(0, 10), savedAt: Date.now() };
    const currentMission = todaysMission.read();
    if (missionChoice === "none" && currentMission.title && form.dataset.noMissionConfirmed !== "true") {
      const confirmation = form.querySelector("[data-readiness-no-mission-confirmation]");
      const missionName = confirmation?.querySelector("[data-readiness-current-mission]");
      if (missionName) missionName.textContent = currentMission.title;
      if (confirmation) { confirmation.hidden = false; confirmation.querySelector('[data-action="keep-readiness-mission"]')?.focus(); }
      return;
    }
    delete form.dataset.noMissionConfirmed;
    const readiness = { ...classReadiness(classId), mission: missionChoice };
    const profile = classSetupProfiles.profile(classId) ?? {};
    const goalsRegion = form.querySelector("[data-quick-goals]");
    const todayGoals = [...form.querySelectorAll('[name="todayGoal"]')].map((input) => iCanGoal(input.value)).filter(Boolean).slice(0, 6);
    const todayGoalsMode = goalsRegion?.dataset.goalsMode === "custom" ? "custom" : "automatic";
    classSetupProfiles.save(classId, { ...profile, readiness, todayGoals, todayGoalsMode, planningWindow });
    if (readiness.mission === "none" || !todayGoals.length) todaysMission.clear();
    else {
      const resources = classResourceSharing.read(classId).audienceRows.flatMap((row) => row.resources).filter(Boolean);
      todaysMission.save({ title: todayGoals[0], focus: todayGoals.join(" • "), builder: resources.some((item) => item.type === "Builder") ? TODAYS_MISSION_AVAILABILITY.AVAILABLE : TODAYS_MISSION_AVAILABILITY.NOT_PART, workshop: resources.some((item) => item.type === "Workshop") ? TODAYS_MISSION_AVAILABILITY.AVAILABLE : TODAYS_MISSION_AVAILABILITY.NOT_PART });
    }
    const shared = await saveMissionSettings(classId, { goals: readiness.mission === "none" ? [] : todayGoals });
    if (!form.isConnected) return;
    if (!shared) {
      let status = form.querySelector("[data-mission-settings-status]");
      if (!status) { status = document.createElement("p"); status.dataset.missionSettingsStatus = ""; status.setAttribute("role", "status"); form.append(status); }
      status.textContent = "Shared goals couldn’t be saved. Try applying the plan again.";
      return;
    }
    pendingScrollTarget = "teacher-mission-workshop";
    render();
    return;
  }
  if (action.dataset.action === "select-catalog-resource") {
    const form = action.closest('[data-form="class-resource"]');
    if (!form) return;
    form.elements.type.value = action.dataset.resourceType;
    form.elements.title.value = action.dataset.resourceTitle;
    form.elements.url.value = action.dataset.resourceUrl;
    const status = form.querySelector("[data-class-resource-status]");
    if (status) status.textContent = `Selected: ${action.dataset.resourceTitle}. Choose Save for Later or Show on Student Page.`;
    form.elements.title.focus();
    return;
  }
  if (action.dataset.action === "use-custom-webpage") {
    const form = action.closest('[data-form="class-resource"]');
    if (!form) return;
    form.elements.type.value = "Webpage";
    form.elements.title.value = "";
    form.elements.url.value = "";
    const customFields = form.querySelector("[data-custom-resource-fields]");
    if (customFields) customFields.open = true;
    const status = form.querySelector("[data-class-resource-status]");
    if (status) status.textContent = "Enter the page name and address below. Students will not see it until you choose Show on Student Page.";
    form.elements.title.focus();
    return;
  }
  if (action.dataset.action === "add-resource-slot") {
    const state = session.read();
    const classId = currentTeacherClass(state.teacherId)?.id;
    const region = action.closest("[data-class-resource-teacher]");
    if (!classId || !region) return;
    const result = classResourceSharing.addSlot(classId, action.dataset.resourceRowId);
    region.outerHTML = classResourceTeacherMarkup(classId);
    const status = document.querySelector("[data-class-resource-status]");
    if (status && result.ok) status.textContent = `Slot ${result.slotCount} added. Choose another resource when ready.`;
    return;
  }
  if (action.dataset.action === "remove-resource-slot") {
    const state = session.read();
    const classId = currentTeacherClass(state.teacherId)?.id;
    const region = action.closest("[data-class-resource-teacher]");
    if (!classId || !region) return;
    const result = classResourceSharing.removeSlot(classId, action.dataset.resourceRowId);
    region.outerHTML = classResourceTeacherMarkup(classId);
    const status = document.querySelector("[data-class-resource-status]");
    if (status) status.textContent = result.ok ? `Empty Slot ${result.slotCount + 1} deleted.` : "Uncheck the resource in the last slot before deleting that slot.";
    return;
  }
  if (action.dataset.action === "edit-resource-slot") {
    const region = action.closest("[data-class-resource-teacher]");
    const editor = region?.querySelector(".platform-class-resource-editor");
    const form = editor?.querySelector('[data-form="class-resource"]');
    if (!editor || !form) return;
    form.elements.rowId.value = action.dataset.resourceRowId;
    form.elements.slot.value = action.dataset.resourceSlotIndex;
    editor.open = true;
    return;
  }
  if (action.dataset.action === "add-resource-audience") {
    const state = session.read();
    const classId = currentTeacherClass(state.teacherId)?.id;
    const region = action.closest("[data-class-resource-teacher]");
    if (!classId || !region) return;
    classResourceSharing.addAudienceRow(classId);
    region.outerHTML = classResourceTeacherMarkup(classId);
    return;
  }
  if (action.dataset.action === "add-resource-exception") {
    const state = session.read();
    const classId = currentTeacherClass(state.teacherId)?.id;
    const region = action.closest("[data-class-resource-teacher]");
    const type = region?.querySelector("[data-resource-exception-type]")?.value;
    if (!classId || !region || !type) return;
    const row = classResourceSharing.addAudienceRow(classId);
    const label = type === "whole-class" ? "Whole class" : type === "students" ? "Selected students" : type === "teacher-group" ? "Exception Group" : "Random Exception Group";
    classResourceSharing.updateAudience(classId, row.id, { audienceType: type, audienceIds: [], audienceLabel: label });
    region.outerHTML = classResourceTeacherMarkup(classId);
    return;
  }
  if (action.dataset.action === "add-teacher-group") {
    const state = session.read();
    const classId = currentTeacherClass(state.teacherId)?.id;
    const region = action.closest("[data-class-resource-teacher]");
    if (!classId || !region) return;
    const row = classResourceSharing.addAudienceRow(classId);
    const groupNumber = classResourceSharing.read(classId).audienceRows.filter((item) => ["teacher-group", "random-group"].includes(item.audienceType)).length + 1;
    classResourceSharing.updateAudience(classId, row.id, { audienceType: "teacher-group", audienceIds: [], audienceLabel: `Group ${groupNumber}` });
    region.outerHTML = classResourceTeacherMarkup(classId);
    return;
  }
  if (action.dataset.action === "build-random-groups") {
    const state = session.read();
    const classId = currentTeacherClass(state.teacherId)?.id;
    const region = action.closest("[data-class-resource-teacher]");
    if (!classId || !region) return;
    const roster = [...getRosterForClass(classId)].sort(() => Math.random() - 0.5);
    const requestedSize = Number(region.querySelector("[data-random-group-size]")?.value);
    const size = Math.max(1, Math.min(roster.length || 1, Number.isFinite(requestedSize) ? requestedSize : 3));
    const groupCount = Math.max(1, Math.ceil(roster.length / size));
    const groups = Array.from({ length: groupCount }, (_, index) => ({ name: `Random Group ${index + 1}`, audienceIds: [] }));
    roster.forEach((student, index) => groups[index % groupCount].audienceIds.push(student.id));
    classResourceSharing.setGroupRows(classId, groups, "random-group");
    region.outerHTML = classResourceTeacherMarkup(classId);
    return;
  }
  if (action.dataset.action === "save-group-set") {
    const state = session.read();
    const classId = currentTeacherClass(state.teacherId)?.id;
    const region = action.closest("[data-class-resource-teacher]");
    if (!classId || !region) return;
    const result = classResourceSharing.saveGroupSet(classId, region.querySelector("[data-group-set-name]")?.value);
    if (result.ok) region.outerHTML = classResourceTeacherMarkup(classId);
    else {
      const status = region.querySelector("[data-class-resource-status]");
      if (status) status.textContent = "Name the group settings and create at least one group before saving.";
    }
    return;
  }
  if (action.dataset.action === "apply-group-set") {
    const state = session.read();
    const classId = currentTeacherClass(state.teacherId)?.id;
    const region = action.closest("[data-class-resource-teacher]");
    const presetId = region?.querySelector("[data-saved-group-set]")?.value;
    if (!classId || !region || !presetId) return;
    classResourceSharing.applyGroupSet(classId, presetId);
    region.outerHTML = classResourceTeacherMarkup(classId);
    return;
  }
  if (action.dataset.action === "remove-resource-audience") {
    const state = session.read();
    const classId = currentTeacherClass(state.teacherId)?.id;
    const region = action.closest("[data-class-resource-teacher]");
    if (!classId || !region) return;
    classResourceSharing.removeAudienceRow(classId, action.dataset.resourceRowId);
    region.outerHTML = classResourceTeacherMarkup(classId);
    return;
  }
  if (action.dataset.action === "randomize-resource-audience") {
    const state = session.read();
    const classId = currentTeacherClass(state.teacherId)?.id;
    const region = action.closest("[data-class-resource-teacher]");
    if (!classId || !region) return;
    const shuffled = [...getRosterForClass(classId)].sort(() => Math.random() - 0.5);
    const count = Math.max(1, Math.ceil(shuffled.length / 2));
    classResourceSharing.updateAudience(classId, action.dataset.resourceRowId, { audienceType: "random-group", audienceIds: shuffled.slice(0, count).map((student) => student.id), audienceLabel: "Random group" });
    region.outerHTML = classResourceTeacherMarkup(classId);
    return;
  }
  if (action.dataset.action === "show-selected-webpages") {
    const state = session.read();
    const classId = currentTeacherClass(state.teacherId)?.id;
    const region = action.closest("[data-class-resource-teacher]");
    const form = region?.querySelector('[data-form="class-resource"]');
    const selected = [...(region?.querySelectorAll("[data-webpage-selection]:checked") ?? [])];
    if (!classId || !region || !form) return;
    const catalogUrls = new Set(TEACHER_WEBPAGE_CATALOG.map((page) => page.url));
    const retained = classResourceSharing.read(classId).activeResources.filter((resource) => resource.type !== "Webpage" || !catalogUrls.has(resource.url));
    const selectedPages = selected.map((input, selectionIndex) => {
      const page = TEACHER_WEBPAGE_CATALOG[Number(input.value)];
      return page ? { id: `webpage-${Date.now()}-${selectionIndex}`, type: "Webpage", title: page.title, url: page.url, release: form.elements.release.value } : null;
    }).filter(Boolean);
    classResourceSharing.replaceActive(classId, [...retained, ...selectedPages]);
    region.outerHTML = classResourceTeacherMarkup(classId);
    const status = document.querySelector("[data-class-resource-status]");
    if (status) status.textContent = selected.length ? `${selected.length} webpage${selected.length === 1 ? " is" : "s are"} now available to students.` : "Catalog webpages were removed from the student page.";
    return;
  }
  if (action.dataset.action === "whiteboard-fill-selected") {
    const selected = whiteboardObjects.find(({ id }) => id === whiteboardSelectedObjectId);
    if (!fillSelectedWhiteboardObject(selected)) setWhiteboardStatus("Select a closed shape to fill it.");
    else {
      action.closest("[data-whiteboard-menu]").open = false;
      whiteboardCanvas()?.focus({ preventScroll: true });
    }
    return;
  }
  if (action.dataset.action === "whiteboard-quick-tool") {
    whiteboardDeleteNextObject = false;
    const tool = document.querySelector("[data-whiteboard-tool]");
    const nextTool = action.dataset.whiteboardQuickTool;
    if (nextTool !== "text") cancelPendingWhiteboardTextEntry();
    if (nextTool === "pull-3d") {
      const selectedIndex = whiteboardObjects.findIndex((object) => object.id === whiteboardSelectedObjectId);
      const selected = whiteboardObjects[selectedIndex];
      if (selected && [...WHITEBOARD_CLOSED_2D_SHAPES, "text", "path", "line", "arrow"].includes(selected.type) && selected.strokeStyle !== "eraser" && !selected.original2DType) {
        const depth = Number(document.querySelector("[data-whiteboard-3d-depth]")?.value ?? 24);
        const connectedIds = WHITEBOARD_CLOSED_2D_SHAPES.includes(selected.type) ? connectedWhiteboardObjectIds(selected) : new Set([selected.id]);
        const connectedShapes = whiteboardObjects.filter((object) => connectedIds.has(object.id) && WHITEBOARD_CLOSED_2D_SHAPES.includes(object.type) && !object.original2DType);
        const objectsToPull = connectedShapes.length > 1 ? connectedShapes : [selected];
        const idsToPull = new Set(objectsToPull.map((object) => object.id));
        pushWhiteboardHistory(); whiteboardObjects = whiteboardObjects.map((object) => idsToPull.has(object.id) ? makeWhiteboardObject3D(object, depth) : object); renderWhiteboardObjects(); saveWhiteboard(); updateWhiteboardHistoryControls(); setWhiteboardStatus(objectsToPull.length > 1 ? `${objectsToPull.length} connected 2D shapes are now one 3D assembly with thickness ${depth}.` : `Selected object is now 3D with thickness ${depth}. Use Back to 2D to reverse it.`); return;
      }
    }
    if (tool && nextTool) {
      tool.value = nextTool;
      tool.dispatchEvent(new Event("change", { bubbles: true }));
      document.querySelectorAll("[data-whiteboard-quick-tool]").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.whiteboardQuickTool === nextTool)));
      const label = action.textContent?.trim() || action.title || "Whiteboard tool";
      setWhiteboardStatus(`${label} is active.`);
    }
    whiteboardCanvas()?.focus({ preventScroll: true });
    return;
  }
  if (action.dataset.action === "whiteboard-open-pixel-studio") { openPixelStudio(); return; }
  if (action.dataset.action === "pixel-new-project") { newPixelProject(); return; }
  if (action.dataset.action === "pixel-save-project") { savePixelProjectFile(); return; }
  if (action.dataset.action === "pixel-level") { const levels = { starter: { size: 8, bits: 1 }, creator: { size: 16, bits: 4 }, advanced: { size: 64, bits: 8 }, "full-color": { size: 64, bits: 24 } }, level = levels[action.dataset.pixelLevel]; if (!level) return; const hasWork = pixelStudio.frames.some((frame) => frame.some((color) => !color.endsWith("00"))); if (hasWork && !window.confirm("Changing learning level starts a new pixel project. Continue?")) return; pixelStudio.size = level.size; pixelStudio.bits = level.bits; pixelStudio.palette = [...PIXEL_PALETTE, ...PIXEL_8_BIT_PALETTE.slice(16)]; pixelStudio.pixels = freshPixelFrame(); pixelStudio.frames = [[...pixelStudio.pixels]]; pixelStudio.sourceFrames = []; pixelStudio.frameIndex = 0; const size = document.querySelector("[data-pixel-size]"), bits = document.querySelector("[data-pixel-bits]"); if (size) size.value = String(level.size); if (bits) bits.value = String(level.bits); document.querySelectorAll("[data-pixel-level]").forEach((button) => button.setAttribute("aria-pressed", String(button === action))); renderPixelStudio(); startPixelStudioPreview(); setWhiteboardStatus(`${action.textContent.trim()} mode is ready.`); return; }
  if (action.dataset.action === "pixel-close") { const dialog = document.querySelector("[data-pixel-studio]"); if (dialog) dialog.hidden = true; window.clearInterval(pixelStudioPreviewTimer); setWhiteboardStatus("Pixel Studio closed. Your frames are kept while this whiteboard is open."); return; }
  if (action.dataset.action === "pixel-clear") { pixelStudio.pixels = freshPixelFrame(); saveCurrentPixelFrame(); renderPixelStudio(); return; }
  if (action.dataset.action === "pixel-from-image") { selectedImageToPixels(); return; }
  if (action.dataset.action === "pixel-paste-gif") { void pastePixelGif().finally(() => document.querySelector("[data-pixel-gif-url]")?.focus()); return; }
  if (action.dataset.action === "pixel-load-gif-url") { const field = document.querySelector("[data-pixel-gif-url]"), url = field?.value.trim(); if (!url) { setWhiteboardStatus("Paste a GIF image address into the box first."); field?.focus(); return; } void importPixelGifUrl(url); return; }
  if (action.dataset.action === "pixel-add-frame") { saveCurrentPixelFrame(); pixelStudio.frames.push(freshPixelFrame()); pixelStudio.sourceFrames?.push(""); pixelStudio.frameIndex = pixelStudio.frames.length - 1; pixelStudio.pixels = [...pixelStudio.frames[pixelStudio.frameIndex]]; renderPixelStudio(); startPixelStudioPreview(); return; }
  if (action.dataset.action === "pixel-duplicate-frame") { saveCurrentPixelFrame(); pixelStudio.frames.splice(pixelStudio.frameIndex + 1, 0, [...pixelStudio.pixels]); pixelStudio.sourceFrames?.splice(pixelStudio.frameIndex + 1, 0, pixelStudio.sourceFrames[pixelStudio.frameIndex] ?? ""); pixelStudio.frameIndex += 1; pixelStudio.pixels = [...pixelStudio.frames[pixelStudio.frameIndex]]; renderPixelStudio(); startPixelStudioPreview(); return; }
  if (action.dataset.action === "pixel-delete-frame") { if (pixelStudio.frames.length === 1) { pixelStudio.pixels = freshPixelFrame(); pixelStudio.frames[0] = [...pixelStudio.pixels]; pixelStudio.sourceFrames = []; } else { pixelStudio.frames.splice(pixelStudio.frameIndex, 1); pixelStudio.sourceFrames?.splice(pixelStudio.frameIndex, 1); pixelStudio.frameIndex = Math.min(pixelStudio.frameIndex, pixelStudio.frames.length - 1); pixelStudio.pixels = [...pixelStudio.frames[pixelStudio.frameIndex]]; } renderPixelStudio(); startPixelStudioPreview(); return; }
  if (action.dataset.action === "pixel-move-frame-left" || action.dataset.action === "pixel-move-frame-right") { saveCurrentPixelFrame(); const offset = action.dataset.action.endsWith("left") ? -1 : 1, nextIndex = pixelStudio.frameIndex + offset; if (nextIndex >= 0 && nextIndex < pixelStudio.frames.length) { [pixelStudio.frames[pixelStudio.frameIndex], pixelStudio.frames[nextIndex]] = [pixelStudio.frames[nextIndex], pixelStudio.frames[pixelStudio.frameIndex]]; if (pixelStudio.sourceFrames?.length) [pixelStudio.sourceFrames[pixelStudio.frameIndex], pixelStudio.sourceFrames[nextIndex]] = [pixelStudio.sourceFrames[nextIndex], pixelStudio.sourceFrames[pixelStudio.frameIndex]]; pixelStudio.frameIndex = nextIndex; pixelStudio.pixels = [...pixelStudio.frames[nextIndex]]; renderPixelStudio(); startPixelStudioPreview(); } return; }
  if (action.dataset.action === "pixel-select-frame") { saveCurrentPixelFrame(); pixelStudio.frameIndex = Number(action.dataset.pixelFrame); pixelStudio.pixels = [...pixelStudio.frames[pixelStudio.frameIndex]]; renderPixelStudio(); return; }
  if (action.dataset.action === "pixel-add-board") { saveCurrentPixelFrame(); addPixelSpriteToWhiteboard(); return; }
  if (action.dataset.action === "pixel-photo-open") { const tools = document.querySelector("[data-pixel-photo-tools]"), opening = Boolean(tools?.hidden); if (tools) tools.hidden = !opening; action.setAttribute("aria-expanded", String(opening)); setWhiteboardStatus(opening ? "Still-image options opened. Choose a GIF frame before adding or downloading it." : "Still-image options closed. Pixel Studio remains in bit-animation mode."); return; }
  if (action.dataset.action === "pixel-photo-board") { void addPixelGifFrameImageToWhiteboard(); return; }
  if (action.dataset.action === "pixel-photo-download") { void pixelGifFrameImage().then((canvas) => { downloadPixelStudio(canvas.toDataURL("image/png"), `gif-frame-${pixelStudio.frameIndex + 1}.png`); setWhiteboardStatus("The selected GIF frame was downloaded as a smooth PNG image."); }); return; }
  if (action.dataset.action === "pixel-download-png") { saveCurrentPixelFrame(); downloadPixelStudio(pixelFrameCanvas(pixelStudio.pixels, 24).toDataURL("image/png"), "pixel-sprite.png"); return; }
  if (action.dataset.action === "pixel-download-gif") { saveCurrentPixelFrame(); const source = animatedPixelGif(); downloadPixelStudio(source, "pixel-animation.gif"); window.setTimeout(() => URL.revokeObjectURL(source), 1000); setWhiteboardStatus(pixelStudio.bits === 24 ? "Animated GIF downloaded. GIF format reduced each Full Color frame to no more than 256 colors." : "Animated pixel GIF downloaded."); return; }
  if (action.dataset.action === "pixel-eyedropper") { if (typeof window.EyeDropper !== "function") { setWhiteboardStatus("The eyedropper is unavailable here. Choose a pixel color instead."); return; } new window.EyeDropper().open().then(({ sRGBHex }) => { const input = document.querySelector("[data-pixel-color]"); if (input) { input.value = sRGBHex; input.dispatchEvent(new Event("change", { bubbles: true })); } }).catch(() => {}); return; }
  if (action.dataset.action === "pixel-random-palette") { randomPixelPalette(); setWhiteboardStatus(`A new random ${pixelStudio.bits}-bit color palette was generated.`); return; }
  if (action.dataset.action === "pixel-select-color") { const color = pixelPalette()[Number(action.dataset.pixelPaletteIndex)], input = document.querySelector("[data-pixel-color]"); if (input && color) { input.value = color; input.dispatchEvent(new Event("change", { bubbles: true })); } return; }
  if (action.dataset.action === "whiteboard-tool-select") { cancelPendingWhiteboardTextEntry(); whiteboardDeleteNextObject = false; const tool = document.querySelector("[data-whiteboard-tool]"); if (tool) { tool.value = "select"; tool.dispatchEvent(new Event("change", { bubbles: true })); } document.querySelectorAll("[data-whiteboard-quick-tool]").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.whiteboardQuickTool === "select"))); whiteboardCanvas()?.focus({ preventScroll: true }); setWhiteboardStatus("Select and move is active."); return; }
  if (action.dataset.action === "whiteboard-paste-youtube") {
    const field = document.querySelector("[data-whiteboard-youtube-url]");
      navigator.clipboard.readText().then((copied) => {
        if (field) field.value = copied;
        if (whiteboardYouTubeId(copied)) setWhiteboardStatus("YouTube link pasted. Choose Add YouTube Video.");
        else setWhiteboardStatus("The copied text is not a recognized YouTube video link.");
      }).catch(() => {
        setWhiteboardStatus("Clipboard access was blocked. Paste the YouTube link into the link box instead.");
        field?.focus();
      });
      return;
  }
  if (action.dataset.action === "whiteboard-add-youtube") {
    const field = document.querySelector("[data-whiteboard-youtube-url]"), videoId = whiteboardYouTubeId(field?.value ?? ""), canvas = whiteboardCanvas();
    if (!videoId || !canvas) { setWhiteboardStatus("Enter a valid YouTube video link, including youtube.com or youtu.be."); field?.focus(); return; }
    addWhiteboardYouTubeVideo(videoId); if (field) field.value = ""; return;
  }
  if (action.dataset.action === "whiteboard-cut") { cutSelectedWhiteboardObject(); whiteboardCanvas()?.focus({ preventScroll: true }); return; }
  if (action.dataset.action === "whiteboard-copy-image") { const menu = document.querySelector("[data-whiteboard-context-menu]"); if (menu) menu.hidden = true; void copySelectedWhiteboardObjectAsImage(); return; }
  if (action.dataset.action === "whiteboard-cut-image") { const menu = document.querySelector("[data-whiteboard-context-menu]"); if (menu) menu.hidden = true; cutSelectedWhiteboardObject(); return; }
  if (action.dataset.action === "whiteboard-paste-image") { const menu = document.querySelector("[data-whiteboard-context-menu]"); if (menu) menu.hidden = true; pasteWhiteboardClipboard(whiteboardContextPoint); return; }
  if (action.dataset.action === "whiteboard-close-context-menu") { const menu = document.querySelector("[data-whiteboard-context-menu]"); if (menu) menu.hidden = true; return; }
  if (action.dataset.action === "whiteboard-toggle-controls") {
    whiteboardControlsHidden = !whiteboardControlsHidden; applyWhiteboardControlsLayout({ resizeCanvas: true }); saveWhiteboard();
    setWhiteboardStatus(whiteboardControlsHidden ? "Board menus hidden. The canvas now uses the extra space." : "Board menus expanded."); return;
  }
  if (action.dataset.action === "whiteboard-remove-selection-background") {
    const selectedImage = whiteboardObjects.find((object) => object.id === whiteboardSelectedObjectId && object.type === "image");
    if (selectedImage) { try { removeSelectedWhiteboardImageBackground(selectedImage); } catch { setWhiteboardStatus("This image could not remove its background. Try pasting or uploading it again."); } return; }
    if (!whiteboardLassoBounds) { setWhiteboardStatus("Choose Lasso select for image and drag around the work first."); return; }
    try {
      const selectedIds = new Set(whiteboardLassoObjectIds());
      const result = whiteboardSelectionCanvas({ removeBackground: true });
      if (!result) return;
      pushWhiteboardHistory(); whiteboardSelectionDownload = result.canvas.toDataURL("image/png");
      whiteboardObjects = whiteboardObjects.filter((object) => !selectedIds.has(object.id));
      const image = createWhiteboardObject("image", { x: result.bounds.x, y: result.bounds.y, width: result.bounds.width, height: result.bounds.height, src: whiteboardSelectionDownload, backgroundRemoved: true, rotation: 0 });
      whiteboardObjects.push(image); whiteboardSelectedObjectId = image.id; whiteboardLassoPoints = []; whiteboardLassoBounds = null;
      hydrateWhiteboardImages(() => renderWhiteboardObjects()); renderWhiteboardObjects(); saveWhiteboard(); updateWhiteboardHistoryControls();
      setWhiteboardStatus("Background removed. The selection is now one movable image. Use Undo if light details were removed.");
    } catch { setWhiteboardStatus("This selection could not remove its background. Try a smaller selection or an uploaded image from this device."); }
    return;
  }
  if (action.dataset.action === "whiteboard-lasso-use") { useWhiteboardLassoCutout(); return; }
  if (action.dataset.action === "whiteboard-lasso-delete") { deleteWhiteboardLassoCutout(); return; }
  if (action.dataset.action === "whiteboard-lasso-fill") {
    if (typeof window.EyeDropper !== "function") { const currentColor = document.querySelector("[data-whiteboard-color]")?.value ?? "#ffffff"; fillWhiteboardLassoCutout(currentColor); setWhiteboardStatus("Eyedropper is unavailable, so the cutout was replaced with the current toolbar color."); return; }
    new window.EyeDropper().open().then(({ sRGBHex }) => { const color = document.querySelector("[data-whiteboard-color]"); if (color) { color.value = sRGBHex; color.dispatchEvent(new Event("input", { bubbles: true })); } fillWhiteboardLassoCutout(sRGBHex); }).catch(() => setWhiteboardStatus("Color matching canceled. The image was not changed.")); return;
  }
  if (action.dataset.action === "whiteboard-lasso-cancel") { clearWhiteboardLassoChoice(); setWhiteboardStatus("Cutout canceled. The board was not changed."); return; }
  if (action.dataset.action === "whiteboard-eyedropper") {
    if (typeof window.EyeDropper !== "function") { setWhiteboardStatus("The eyedropper is not supported in this browser. Use the color picker instead."); return; }
    new window.EyeDropper().open().then(({ sRGBHex }) => { const color = document.querySelector("[data-whiteboard-color]"); if (!color) return; color.value = sRGBHex; color.dispatchEvent(new Event("input", { bubbles: true })); color.dispatchEvent(new Event("change", { bubbles: true })); setWhiteboardStatus(`${sRGBHex} matched from the screen.`); }).catch(() => setWhiteboardStatus("Eyedropper canceled. The current color was kept."));
    return;
  }
  if (action.dataset.action === "whiteboard-apply-background") {
    const type = document.querySelector("[data-whiteboard-background-type]")?.value ?? "white";
    if (type === "image" && !whiteboardBackground.imageSrc) { setWhiteboardStatus("Choose a background image first."); return; }
    whiteboardBackground.type = ["white", "solid", "gradient", "image"].includes(type) ? type : "white";
    whiteboardBackground.color1 = document.querySelector("[data-whiteboard-background-color-1]")?.value ?? "#ffffff";
    whiteboardBackground.color2 = document.querySelector("[data-whiteboard-background-color-2]")?.value ?? "#d8edf5";
    renderWhiteboardObjects(); saveWhiteboard(); setWhiteboardStatus(`${whiteboardBackground.type === "white" ? "Plain white" : whiteboardBackground.type === "solid" ? "Solid color" : whiteboardBackground.type === "gradient" ? "Gradient" : "Image"} background applied.`); return;
  }
  if (action.dataset.action === "whiteboard-download-selection") {
    try {
      if (!whiteboardSelectionDownload) {
        const result = whiteboardSelectionCanvas();
        if (!result) { setWhiteboardStatus("Use Lasso select for image and drag around the work before downloading."); return; }
        whiteboardSelectionDownload = result.canvas.toDataURL("image/png");
      }
      const link = document.createElement("a"); link.download = "whiteboard-selection.png"; link.href = whiteboardSelectionDownload; link.click();
      setWhiteboardStatus("Selected work downloaded as a PNG image.");
    } catch { setWhiteboardStatus("The selected image could not be downloaded from this browser."); }
    return;
  }
  if (action.dataset.action === "whiteboard-bob-directions") { setWhiteboardBobCoachState("directions"); return; }
  if (action.dataset.action === "whiteboard-bob-collapse") { setWhiteboardBobCoachState("collapsed"); return; }
  if (action.dataset.action === "bob-skill-open") {
    const prompt = action.closest("[data-bob-skill-prompt]");
    const body = prompt.querySelector("[data-bob-skill-content]");
    body.hidden = !body.hidden;
    action.setAttribute("aria-expanded", String(!body.hidden));
    return;
  }
  if (action.dataset.action === "bob-skill-try") {
    const form = action.closest("[data-bob-skill-prompt]").querySelector("form");
    form.hidden = false;
    form.elements.answer.focus();
    return;
  }
  if (action.dataset.action === "bob-skill-hint") {
    const challenge = currentBobRadiusChallenge();
    if (challenge) action.closest("form").querySelector("[data-bob-skill-feedback]").textContent = challenge.question.hint;
    return;
  }
  if (action.dataset.action === "whiteboard-bob-open") { setWhiteboardBobCoachState("directions"); return; }
  if (action.dataset.action === "whiteboard-dimension-cancel") {
    whiteboardPendingDimension = null;
    const question = document.querySelector("[data-whiteboard-dimension-question]"); if (question) question.hidden = true;
    renderWhiteboardObjects();
    setWhiteboardStatus("CAD measurement canceled.");
    return;
  }
  if (action.dataset.action === "whiteboard-dimension-save") {
    if (!whiteboardPendingDimension?.start || !whiteboardPendingDimension?.end) return;
    let choice = document.querySelector("[data-whiteboard-dimension-label]")?.value ?? "Length";
    const custom = document.querySelector("[data-whiteboard-dimension-custom]")?.value.trim();
    const suggestion = suggestedWhiteboardDimensionLabel(whiteboardPendingDimension.start, whiteboardPendingDimension.end);
    const tip = document.querySelector("[data-whiteboard-measurement-tip]");
    if (choice !== "custom" && choice !== suggestion.label) {
      whiteboardPendingDimension.attempts = Number(whiteboardPendingDimension.attempts ?? 0) + 1;
      if (whiteboardPendingDimension.attempts < 2) {
        if (tip) { tip.hidden = false; tip.textContent = `Try again. Tip: ${suggestion.tip}`; }
        setWhiteboardStatus("That label does not match the two laser points yet. Use the tip and try again.");
        return;
      }
      choice = suggestion.label;
      const labelControl = document.querySelector("[data-whiteboard-dimension-label]"); if (labelControl) labelControl.value = choice;
      if (tip) { tip.hidden = false; tip.textContent = `The most logical answer is ${suggestion.label}. ${suggestion.tip}`; }
    }
    const label = choice === "custom" ? custom : choice;
    if (!label) { setWhiteboardStatus("Add your own measurement label before continuing."); return; }
    const unit = document.querySelector("[data-whiteboard-dimension-unit]")?.value ?? "cm";
    const { start, end } = whiteboardPendingDimension; pushWhiteboardHistory();
    const dimension = createWhiteboardObject("dimension", { x: start.x, y: start.y, width: end.x - start.x, height: end.y - start.y, annotationOffset: 18, label, unit, compareUnit: unit === "mm" ? "cm" : unit === "cm" ? "mm" : "cm", color: "#b52222", size: 3 });
    whiteboardObjects.push(dimension); whiteboardSelectedObjectId = dimension.id;
    whiteboardRulerUnit = unit === "in" ? "english" : "metric"; whiteboardRuler.x = Math.min(start.x, end.x); whiteboardRuler.y = Math.max(40, Math.min(start.y, end.y) - 82); whiteboardRuler.angle = Math.atan2(end.y - start.y, end.x - start.x); whiteboardRuler.length = Math.max(150, Math.hypot(end.x - start.x, end.y - start.y));
    const rulerControl = document.querySelector("[data-whiteboard-ruler]"); if (rulerControl) rulerControl.value = whiteboardRulerUnit;
    whiteboardPendingDimension = null; const question = document.querySelector("[data-whiteboard-dimension-question]"); if (question) question.hidden = true;
    syncWhiteboardDimensionCompareControl(); renderWhiteboardObjects(); saveWhiteboard(); showWhiteboardBobMeasurementCoach(); setWhiteboardStatus(`CAD dimension added: ${label}. ${suggestion.tip}`);
    return;
  }
  if (action.dataset.action === "student-load-whiteboards") {
    const launch = action.closest("[data-student-whiteboard-launch]");
    const status = launch.querySelector("[data-student-whiteboard-launch-status]");
    const list = launch.querySelector("[data-student-whiteboard-list]");
    list.replaceChildren();
    status.textContent = "";
    if (!await askStudentWhiteboardPermission() || !launch.isConnected) return;
    action.disabled = true;
    status.textContent = "Loading assignments…";
    const result = await classroomLesson.workspace({ kind: "whiteboard-assignments" });
    if (!launch.isConnected) return;
    action.disabled = false;
    list.innerHTML = result.ok
      ? result.assignments.map(({ id, title }) => `<button type="button" data-action="student-open-whiteboard" data-whiteboard-permission-granted data-assignment-id="${escapeHtml(id)}">${escapeHtml(title)}</button>`).join("") : "";
    status.textContent = !result.ok ? "Could not load whiteboard assignments." : result.assignments.length ? "" : "No whiteboards assigned yet.";
    if (result.ok && result.assignments.length === 1) list.querySelector("button").click();
    else list.querySelector("button")?.focus();
    return;
  }
  if (action.dataset.action === "student-open-lesson-google") {
    const active = session.read();
    const assignments = studentGoogleAssignments.get(JSON.stringify([active.classId, active.studentId])) ?? [];
    const launch = action.closest("[data-lesson-assignment-launch]");
    const files = assignments.filter(({ title, url }) => title === action.dataset.assignmentId && googleAssignmentUrl(url));
    const status = launch.querySelector("[data-lesson-assignment-status]");
    status.textContent = files.length ? "Choose your assigned file below." : "This assignment isn’t available for your sign-in yet.";
    launch.querySelector("[data-lesson-google-files]")?.remove();
    if (files.length) launch.insertAdjacentHTML("beforeend", `<ul data-lesson-google-files>${files.map(({ url }, index) =>
      `<li><a href="${escapeHtml(googleAssignmentUrl(url))}" target="_blank" rel="noopener noreferrer" data-open-google-assignment>${files.length === 1 ? "Open My Assignment" : `Open My Assignment ${index + 1}`}</a></li>`).join("")}</ul>`);
    launch.querySelector("[data-lesson-google-files] a")?.focus();
    return;
  }
  if (action.dataset.action === "load-lesson-assignment-options") {
    const panel = action.closest("[data-lesson-assignment-type]");
    const type = panel.dataset.lessonAssignmentType;
    const classId = currentTeacherClass(session.read().teacherId)?.id;
    if (action.disabled || !classId) return;
    const status = panel.querySelector("[data-lesson-assignment-status]");
    const picker = panel.querySelector("select");
    action.disabled = true;
    status.textContent = "Loading assigned activities…";
    const result = await classroomLesson.workspace({ classId, kind: type === "google" ? "google-assignments" : "whiteboard-assignments" });
    if (!panel.isConnected) return;
    action.disabled = false;
    if (!result.ok) { status.textContent = "Couldn’t load assigned activities. Try again."; return; }
    const items = new Map(result.assignments.filter(({ status }) => !status || status === "active").map(({ id, title }) => [type === "google" ? title : id, title]));
    const card = activityDirections.read(classId).cards.find(({ id }) => id === panel.closest("[data-direction-card-id]").dataset.directionCardId);
    const current = card?.resources.map(({ url }) => lessonAssignmentReference(url)).find((ref) => ref?.type === type);
    picker.replaceChildren(new Option("Choose an assigned activity", ""), ...Array.from(items, ([key, title]) => new Option(title, key)));
    if (current && items.has(current.key)) picker.value = current.key;
    status.textContent = items.size ? "" : "No activities of this type have been assigned to this class yet.";
    return;
  }
  if (action.dataset.action === "student-open-whiteboard") {
    const display = document.querySelector("[data-student-whiteboard]");
    const launch = action.closest("[data-student-whiteboard-launch], [data-lesson-assignment-launch]");
    if (!display || !launch || action.disabled) return;
    if (!action.hasAttribute("data-whiteboard-permission-granted") && !await askStudentWhiteboardPermission()) return;
    if (!launch.isConnected) return;
    const status = launch.querySelector("[data-student-whiteboard-launch-status], [data-lesson-assignment-status]");
    const id = action.dataset.assignmentId;
    const fetchPage = (pageIndex) => classroomLesson.workspace({ kind: "whiteboard-page", assignmentId: id, pageIndex });
    const buttons = launch.querySelectorAll("button");
    buttons.forEach((button) => { button.disabled = true; });
    status.textContent = "Opening your whiteboard…";
    const first = await fetchPage(0);
    const results = first.ok ? [first, ...await Promise.all(Array.from({ length: first.pageCount - 1 }, (_, index) => fetchPage(index + 1)))] : [first];
    if (!display.isConnected) return;
    buttons.forEach((button) => { button.disabled = false; });
    if (results.some((result) => !result.ok)) {
      status.textContent = results.some(({ error }) => ["whiteboard-assignment-paused", "whiteboard-assignment-archived"].includes(error))
        ? "This whiteboard is no longer open for student work." : "Could not open your whiteboard. Try again.";
      void updateStudentWhiteboardAvailability(document.querySelector("[data-student-whiteboard-launch]"));
      return;
    }
    status.textContent = "";
    display.hidden = false;
    whiteboardDisplayTrigger = action;
    whiteboardObjects = [];
    whiteboardPages = [];
    whiteboardCurrentPageIndex = 0;
    whiteboardBackground = { type: "white", color1: "#ffffff", color2: "#d8edf5", imageSrc: "", element: null };
    whiteboardControlsHidden = false; whiteboardPageDock = "left"; whiteboardZoom = 100;
    mountWhiteboard();
    openWhiteboardDocument({ title: action.dataset.assignmentTitle || action.textContent, pages: results.map(({ page }) => page) });
    whiteboardUndoStack = []; whiteboardRedoStack = []; updateWhiteboardHistoryControls();
    studentWhiteboard = { id, revisions: results.map(({ revision }) => revision), saved: results.map(({ page: { title, objects } }) => JSON.stringify({ title, objects })), pending: new Map() };
    studentWhiteboardStatus("Saved");
    display.focus();
    return;
  }
  if (action.dataset.action === "student-save-whiteboard") {
    if (studentWhiteboard) await flushStudentWhiteboard(studentWhiteboard);
    return;
  }
  if (action.dataset.action === "open-whiteboard") {
    const display = document.querySelector("#platform-classroom-whiteboard");
    if (display) {
      whiteboardDisplayTrigger = action;
      display.hidden = false;
      mountWhiteboard();
      display.focus();
      if (action.hasAttribute("data-show-whiteboard-assignments")) openWhiteboardAssignmentMenu(display);
    }
    return;
  }
  if (action.dataset.action === "whiteboard-keyboard-help") {
    const help = document.querySelector("[data-whiteboard-keyboard-help]");
    if (help) { help.hidden = false; help.querySelector("button")?.focus(); }
    return;
  }
  if (action.dataset.action === "whiteboard-close-keyboard-help") {
    const help = document.querySelector("[data-whiteboard-keyboard-help]");
    if (help) help.hidden = true;
    document.querySelector('[data-action="whiteboard-keyboard-help"]')?.focus();
    return;
  }
  if (action.dataset.action === "close-whiteboard") {
    const display = document.querySelector("#platform-classroom-whiteboard");
    if (display?.matches("[data-student-whiteboard]") && studentWhiteboard) {
      if (!await flushStudentWhiteboard(studentWhiteboard) && (!studentWhiteboard?.closedForClass ||
          !window.confirm("This assignment is closed to editing. Close the board and discard the edits that could not be saved?"))) return;
      studentWhiteboard = null;
    }
    if (display) {
      display.hidden = true;
      const review = display.querySelector("[data-whiteboard-review]");
      if (review) review.hidden = true;
      whiteboardClassReviewObservers.get(display.querySelector("[data-whiteboard-assignments]"))?.disconnect();
    }
    whiteboardDisplayTrigger?.focus();
    whiteboardDisplayTrigger = null;
    return;
  }
  if (action.dataset.action === "whiteboard-show-students") {
    const canvas = whiteboardCanvas();
    if (!canvas) return;
    const title = document.querySelector("[data-whiteboard-title]")?.value.trim() || "Whiteboard";
    const currentMemo = teacherMemo.read();
    const result = teacherMemo.save(title, { ...currentMemo, image: whiteboardStudentDisplayImage(canvas) });
    if (!result.ok || !result.state.image) { setWhiteboardStatus("The board could not be prepared for the Student Display. Try exporting it as a PNG."); return; }
    studentDisplayMode.select(STUDENT_DISPLAY_MODES.MESSAGE, { hasMemo: true });
    syncTeacherMemoPresentation();
    openClassroomPresentationWindow();
    syncClassroomPresentationWindow();
    setWhiteboardStatus("The current board is now showing on the Student Display. Click again after drawing to update it.");
    return;
  }
  if (action.dataset.action === "whiteboard-present" || action.dataset.action === "whiteboard-exit-presentation") {
    const display = document.querySelector("#platform-classroom-whiteboard");
    if (display) {
      const presenting = action.dataset.action === "whiteboard-present";
      display.dataset.presentation = String(presenting);
      const exit = display.querySelector("[data-action=\"whiteboard-exit-presentation\"]");
      if (exit) exit.hidden = !presenting;
      if (!presenting) display.focus();
    }
    return;
  }
  if (action.dataset.action === "whiteboard-slide-actions") {
    const bounds = action.getBoundingClientRect();
    showWhiteboardSlideMenu(bounds.right, bounds.top);
    return;
  }
  if (action.dataset.action === "whiteboard-slide-operation") {
    const contextMenu = action.closest("[data-whiteboard-slide-menu]");
    const topMenu = action.closest('[data-whiteboard-menu="slide"]');
    if (contextMenu) contextMenu.hidden = true;
    if (topMenu) {
      topMenu.open = false;
      topMenu.querySelector("summary").focus({ preventScroll: true });
    }
    if (action.hasAttribute("data-teacher-slide-action") && action.closest("[data-student-whiteboard]")) return;
    const { slideOperation } = action.dataset;
    syncCurrentWhiteboardPage();
    const pages = selectedWhiteboardSlides();
    if (!pages.length) return;
    if (slideOperation === "copy") {
      whiteboardSlideClipboard = structuredClone(pages);
      setWhiteboardStatus(`Copied ${pages.length} slide(s). Use Paste slides here to add them to a board.`);
    } else if (slideOperation === "paste") insertWhiteboardSlides(whiteboardSlideClipboard);
    else if (slideOperation === "duplicate") insertWhiteboardSlides(pages, true);
    else if (slideOperation === "blank") copySlidesToBlankWhiteboard(pages);
    else if (slideOperation !== "gif" || pages.length > 1) await exportWhiteboardSlides(slideOperation, structuredClone(pages));
    return;
  }
  if (action.dataset.action === "whiteboard-page-select") {
    selectWhiteboardSlide(Number(action.dataset.whiteboardPageIndex), event.shiftKey);
    return;
  }
  if (action.dataset.action === "whiteboard-page-previous" || action.dataset.action === "whiteboard-page-next") {
    selectWhiteboardSlide(whiteboardCurrentPageIndex + (action.dataset.action === "whiteboard-page-next" ? 1 : -1));
    return;
  }
  if (studentWhiteboard && ["add", "rename", "rename-save", "left", "right", "delete"].some((operation) => action.dataset.action === `whiteboard-page-${operation}`)) return;
  if (action.dataset.action === "whiteboard-page-add") {
    syncCurrentWhiteboardPage();
    whiteboardPages.push(newWhiteboardPage());
    whiteboardSlideSelection.clear();
    whiteboardSlideAnchor = "";
    openWhiteboardPage(whiteboardPages.length - 1, { save: false });
    setWhiteboardStatus("A new blank page was added.");
    return;
  }
  if (action.dataset.action === "whiteboard-page-rename") {
    const page = whiteboardPages[whiteboardCurrentPageIndex];
    const rename = document.querySelector("[data-whiteboard-page-rename]");
    const input = rename?.querySelector("[data-whiteboard-page-name]");
    if (rename && input) { rename.hidden = false; input.value = page.title; input.focus(); input.select(); }
    return;
  }
  if (action.dataset.action === "whiteboard-page-rename-save") {
    const rename = document.querySelector("[data-whiteboard-page-rename]");
    const title = rename?.querySelector("[data-whiteboard-page-name]")?.value.trim().slice(0, 40);
    if (title) { whiteboardPages[whiteboardCurrentPageIndex].title = title; rename.hidden = true; renderWhiteboardPageStrip(); saveWhiteboard(); setWhiteboardStatus(`Page renamed to ${title}.`); }
    return;
  }
  if (action.dataset.action === "whiteboard-page-rename-cancel") {
    const rename = document.querySelector("[data-whiteboard-page-rename]");
    if (rename) rename.hidden = true;
    return;
  }
  if (action.dataset.action === "whiteboard-page-left" || action.dataset.action === "whiteboard-page-right") {
    moveWhiteboardSlidesBy(action.dataset.action === "whiteboard-page-left" ? -1 : 1);
    return;
  }
  if (action.dataset.action === "whiteboard-page-delete") {
    if (whiteboardPages.length <= 1 || !window.confirm(`Delete ${whiteboardPages[whiteboardCurrentPageIndex].title}?`)) return;
    whiteboardPages.splice(whiteboardCurrentPageIndex, 1);
    whiteboardCurrentPageIndex = Math.min(whiteboardCurrentPageIndex, whiteboardPages.length - 1);
    whiteboardObjects = structuredClone(whiteboardPages[whiteboardCurrentPageIndex].objects ?? []);
    whiteboardSelectedObjectId = ""; whiteboardUndoStack = []; whiteboardRedoStack = [];
    hydrateWhiteboardImages(() => renderWhiteboardObjects()); renderWhiteboardObjects(); renderWhiteboardPageStrip(); saveWhiteboard(); updateWhiteboardHistoryControls(); setWhiteboardStatus("Page deleted.");
    return;
  }
  if (action.dataset.action === "whiteboard-save-named") {
    const canvas = whiteboardCanvas();
    const titleField = document.querySelector("[data-whiteboard-title]");
    const title = titleField?.value.trim();
    if (!canvas || !title) { setWhiteboardStatus("Add a board name before saving."); return; }
    const scheduleType = document.querySelector("[data-whiteboard-schedule-type]")?.value ?? "none";
    const date = document.querySelector("[data-whiteboard-date]")?.value ?? "";
    const studentDisplay = Boolean(document.querySelector("[data-whiteboard-student-display]")?.checked);
    if (scheduleType === "date" && !date) { setWhiteboardStatus("Choose the specific date before saving."); return; }
    if (studentDisplay && scheduleType === "none") { setWhiteboardStatus("Choose a weekly schedule or specific date for automatic Student Display use."); return; }
    whiteboardDrawingTitle = title;
    renderWhiteboardObjects(canvas);
    syncCurrentWhiteboardPage();
    const boards = readWhiteboardLibrary();
    const board = { id: globalThis.crypto?.randomUUID?.() ?? `board-${Date.now()}`, title, classId: document.querySelector("[data-whiteboard-class]")?.value ?? "all", scheduleType, day: scheduleType === "weekly" ? (document.querySelector("[data-whiteboard-day]")?.value ?? WEEKDAYS[0]) : "", date: scheduleType === "date" ? date : "", studentDisplay, gridUnit: whiteboardGridUnit, rulerUnit: whiteboardRulerUnit, ruler: structuredClone(whiteboardRuler), background: { type: whiteboardBackground.type, color1: whiteboardBackground.color1, color2: whiteboardBackground.color2, imageSrc: whiteboardBackground.imageSrc }, image: whiteboardSnapshot(canvas), displayImage: studentDisplay ? whiteboardStudentDisplayImage(canvas) : "", objects: serializableWhiteboardObjects(), pages: structuredClone(whiteboardPages), currentPageIndex: whiteboardCurrentPageIndex, savedAt: Date.now() };
    boards.unshift(board);
    if (!writeWhiteboardLibrary(boards)) { setWhiteboardStatus("This board is too large for this browser’s saved-board library. You can still try saving it as a class assignment."); return; }
    currentSavedWhiteboardId = board.id;
    refreshWhiteboardLibraryOptions(board.id);
    saveWhiteboard(canvas);
    setWhiteboardStatus(`Saved “${title}” for later use.`);
    refreshCurrentClassPlan();
    return;
  }
  if (action.dataset.action === "whiteboard-save-assignment") {
    const panel = action.closest("[data-whiteboard-assignments]");
    const status = panel.querySelector("[data-whiteboard-assignment-status]");
    const title = document.querySelector("[data-whiteboard-title]")?.value.trim();
    if (!title) { status.textContent = "Enter a board name before saving an assignment."; return; }
    syncCurrentWhiteboardPage();
    const snapshot = structuredClone(whiteboardPages);
    if (snapshot.length > 20) {
      status.textContent = "This assignment is too large. Use up to 20 simple pages, or save it as a local board.";
      return;
    }
    action.disabled = true;
    const classId = panel.dataset.classId;
    status.textContent = "Saving assignment…";
    let result;
    try {
      result = await saveWhiteboardAssignmentForClass(classId, title, snapshot);
    } catch (error) {
      action.disabled = false;
      status.textContent = error.message;
      return;
    }
    if (!panel.isConnected) return;
    action.disabled = false;
    if (!result.ok) { status.textContent = "Could not save this assignment. Try again."; return; }
    const picker = panel.querySelector("[data-whiteboard-assignment-picker]");
    picker.add(whiteboardAssignmentOption(result.assignment), 1);
    picker.value = result.assignment.id;
    syncWhiteboardAssignmentLifecycle(panel);
    picker.disabled = false;
    panel.querySelector('[data-action="whiteboard-open-assignment"]').disabled = false;
    panel.querySelector('[data-action="whiteboard-review-assignment"]').disabled = false;
    status.textContent = "Saved to Assigned Whiteboards for this class.";
    void loadClassroomPlanAssignments(classId, session.read(), { refresh: true });
    offerActivitySharing(classId, title, async (target) =>
      (await saveWhiteboardAssignmentForClass(target, title, snapshot)).ok);
    return;
  }
  if (["whiteboard-assignment-visibility", "whiteboard-assignment-archive"].includes(action.dataset.action)) {
    const panel = action.closest("[data-whiteboard-assignments]");
    const option = panel.querySelector("[data-whiteboard-assignment-picker]").selectedOptions[0];
    if (!option?.value || action.disabled) return;
    const status = action.dataset.action === "whiteboard-assignment-archive" ? "archived"
      : option.dataset.assignmentStatus === "paused" ? "active" : "paused";
    if (status === "archived" && !window.confirm(`Archive “${option.dataset.assignmentTitle}”? Students will stop seeing it. You can still review their work.`)) return;
    action.disabled = true;
    const result = await classroomLesson.saveWorkspace({ kind: "whiteboard-assignment-status",
      classId: panel.dataset.classId, assignmentId: option.value, status });
    if (!panel.isConnected) return;
    if (result.ok) {
      const replacement = whiteboardAssignmentOption({ id: option.value, title: option.dataset.assignmentTitle, status });
      replacement.selected = option.selected;
      option.replaceWith(replacement);
      void loadClassroomPlanAssignments(panel.dataset.classId, session.read(), { refresh: true });
    }
    syncWhiteboardAssignmentLifecycle(panel);
    panel.querySelector("[data-whiteboard-assignment-status]").textContent = !result.ok ? "Couldn’t update the assignment. Refresh and try again."
      : status === "archived" ? "Archived. Review Class Work is still available."
      : status === "paused" ? "Paused and hidden from students." : "Assignment is visible to students again.";
    return;
  }
  if (["whiteboard-list-assignments", "whiteboard-open-assignment", "whiteboard-review-assignment"].includes(action.dataset.action)) {
    const panel = action.closest("[data-whiteboard-assignments]");
    const status = panel.querySelector("[data-whiteboard-assignment-status]");
    const picker = panel.querySelector("[data-whiteboard-assignment-picker]");
    const open = panel.querySelector('[data-action="whiteboard-open-assignment"]');
    const classId = panel.dataset.classId;
    const listing = action.dataset.action === "whiteboard-list-assignments";
    const reviewing = action.dataset.action === "whiteboard-review-assignment";
    const reviewButton = panel.querySelector('[data-action="whiteboard-review-assignment"]');
    const assignmentId = picker.value;
    if (action.disabled) return;
    if (!listing && !assignmentId) { status.textContent = "Choose an assignment first."; return; }
    action.disabled = true;
    status.textContent = listing ? "Loading assigned whiteboards…" : "Opening assigned whiteboard…";
    const result = await classroomLesson.workspace(listing
      ? { kind: "whiteboard-assignments", classId }
      : { kind: reviewing ? "whiteboard-gallery" : "whiteboard-template", classId, assignmentId });
    if (!panel.isConnected) return;
    action.disabled = false;
    if (!result.ok) { status.textContent = "Could not load from the classroom service. Try again."; return; }
    if (listing) {
      picker.replaceChildren(new Option("Choose an assignment", ""), ...result.assignments.map(whiteboardAssignmentOption));
      if (result.assignments.some(({ id }) => id === assignmentId)) picker.value = assignmentId;
      picker.disabled = !result.assignments.length;
      reviewButton.disabled = picker.disabled;
      if (open) open.disabled = picker.disabled;
      panel.dataset.assignmentsLoaded = "true";
      syncWhiteboardAssignmentLifecycle(panel);
      status.textContent = result.assignments.length ? "" : "No whiteboards assigned to this class yet.";
    } else if (reviewing) {
      if (panel.closest("[hidden]") || picker.value !== assignmentId) { status.textContent = ""; return; }
      whiteboardClassReviewObservers.get(panel)?.disconnect();
      whiteboardClassReviewObservers.set(panel, showWhiteboardClassReview(panel, assignmentId, result));
      status.textContent = "";
    } else {
      if (panel.closest("#platform-classroom-whiteboard").hidden) return;
      if (!window.confirm("Open a working copy of this assignment? Save your current board first if you want to keep it.")) {
        status.textContent = "Current board kept.";
        return;
      }
      openWhiteboardDocument(result.board);
      status.textContent = "Working copy opened. Changes here stay in your whiteboard.";
      const { title, pages } = result.board;
      offerActivitySharing(classId, title, async (target) =>
        (await saveWhiteboardAssignmentForClass(target, title, pages)).ok);
    }
    return;
  }
  if (action.dataset.action === "whiteboard-load") {
    const id = document.querySelector("[data-whiteboard-saved]")?.value;
    const board = readWhiteboardLibrary().find((item) => item.id === id);
    if (!board) { setWhiteboardStatus("Choose a saved board to load."); return; }
    openWhiteboardDocument(board, { savedId: id });
    return;
  }
  if (["whiteboard-new-blank", "whiteboard-delete"].includes(action.dataset.action)) {
    if (action.closest("[data-student-whiteboard]")) return;
    const deleting = action.dataset.action === "whiteboard-delete";
    const boards = readWhiteboardLibrary();
    const saved = boards.find(({ id }) => id === currentSavedWhiteboardId);
    const title = saved?.title || document.querySelector("[data-whiteboard-title]")?.value.trim() || whiteboardDrawingTitle || "Untitled whiteboard";
    if (deleting) {
      if (!window.confirm(`Are you sure you want to delete this whiteboard?\n\n${title}`)) return;
      if (saved && !writeWhiteboardLibrary(boards.filter(({ id }) => id !== saved.id))) {
        setWhiteboardStatus("Couldn’t delete the saved whiteboard. Try again.");
        return;
      }
    } else if ((whiteboardObjects.length || whiteboardPages.length > 1 || whiteboardPages[0]?.backgroundSrc || whiteboardBackground.type !== "white") &&
      !window.confirm(`Open a new blank whiteboard? Save changes to “${title}” first if you want to keep them.`)) return;
    openWhiteboardDocument({ title: "Untitled whiteboard", pages: [newWhiteboardPage("Slide 1")] });
    whiteboardUndoStack = [];
    whiteboardRedoStack = [];
    updateWhiteboardHistoryControls();
    refreshWhiteboardLibraryOptions();
    refreshCurrentClassPlan();
    action.closest("details").open = false;
    whiteboardCanvas()?.focus();
    setWhiteboardStatus(deleting ? `Deleted “${title}”.` : "Opened a new blank whiteboard.");
    return;
  }
  if (action.dataset.action === "whiteboard-export") {
    const canvas = whiteboardCanvas();
    if (!canvas) return;
    const title = document.querySelector("[data-whiteboard-title]")?.value.trim() || "classroom-whiteboard";
    const link = document.createElement("a");
    link.download = `${title.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "classroom-whiteboard"}.png`;
    link.href = whiteboardSnapshot(canvas);
    link.click();
    setWhiteboardStatus("Whiteboard exported as a PNG image.");
    return;
  }
  if (action.dataset.action === "whiteboard-add-text") {
    const canvas = whiteboardCanvas();
    const field = document.querySelector("[data-whiteboard-text]");
    const text = field?.value.trim();
    if (!canvas || !text) return;
    pushWhiteboardHistory();
    const size = Number(document.querySelector("[data-whiteboard-text-size]")?.value ?? 30);
    const object = createWhiteboardObject("text", { text, x: 35, y: Math.min(canvas.height - 80, 30 + whiteboardObjects.length * 24), width: Math.min(canvas.width - 70, Math.max(180, text.length * size * 0.55)), height: size * 1.3, fontSize: size, fontFamily: document.querySelector("[data-whiteboard-text-font]")?.value ?? "Arial", color: document.querySelector("[data-whiteboard-text-color]")?.value ?? document.querySelector("[data-whiteboard-color]")?.value ?? "#12384d", background: document.querySelector("[data-whiteboard-text-background]")?.value ?? "transparent", cursiveGuide: document.querySelector("[data-whiteboard-cursive-lines]")?.value ?? "none", bold: document.querySelector('[data-text-command="bold"]')?.getAttribute("aria-pressed") === "true", italic: document.querySelector('[data-text-command="italic"]')?.getAttribute("aria-pressed") === "true", underline: document.querySelector('[data-text-command="underline"]')?.getAttribute("aria-pressed") === "true", rotation: 0 });
    whiteboardObjects.push(object); whiteboardSelectedObjectId = object.id; field.value = ""; renderWhiteboardObjects(canvas); saveWhiteboard(canvas); updateWhiteboardHistoryControls();
    return;
  }
  if (action.dataset.action === "whiteboard-apply-text-background") {
    const selected = whiteboardObjects.find((object) => object.id === whiteboardSelectedObjectId);
    if (selected?.type !== "text") { setWhiteboardStatus("Select a text object before applying a text background."); return; }
    pushWhiteboardHistory(); selected.background = document.querySelector("[data-whiteboard-text-background]")?.value ?? "transparent"; renderWhiteboardObjects(); saveWhiteboard(); setWhiteboardStatus("Text background updated."); return;
  }
  if (action.dataset.action === "whiteboard-apply-all-3d-face-colors") {
    const selected = whiteboardObjects.find((object) => object.id === whiteboardSelectedObjectId);
    const is3D = Boolean(selected?.extruded3D || ["cube", "rectangular-prism", "triangular-prism", "hexagonal-prism", "cylinder", "cone", "pyramid", "sphere", "hemisphere"].includes(selected?.type));
    if (!selected || !is3D) { setWhiteboardStatus("Select a 3D shape before changing its face colors."); return; }
    const faceColors = { front: document.querySelector("[data-whiteboard-3d-front-color]")?.value ?? "#287da0", side: document.querySelector("[data-whiteboard-3d-side-color]")?.value ?? "#f0a52b", top: document.querySelector("[data-whiteboard-3d-top-color]")?.value ?? "#55a875" };
    pushWhiteboardHistory(); selected.faceColors = faceColors; renderWhiteboardObjects(); saveWhiteboard(); updateWhiteboardHistoryControls(); setWhiteboardStatus("Front, side, and top or back face colors updated together."); return;
  }
  if (["whiteboard-copy", "whiteboard-paste", "whiteboard-duplicate", "whiteboard-push-2d", "whiteboard-rotate-left", "whiteboard-rotate-right", "whiteboard-delete-object"].includes(action.dataset.action)) {
    const selected = whiteboardObjects.find((object) => object.id === whiteboardSelectedObjectId);
    if (action.dataset.action === "whiteboard-copy") { if (selected) { whiteboardClipboard = structuredClone(serializableWhiteboardObjects().find((object) => object.id === selected.id)); if (selected.type === "image") void copySelectedWhiteboardObjectAsImage(); else setWhiteboardStatus("Selected object copied."); } else setWhiteboardStatus("Select an object first."); return; }
    if (action.dataset.action === "whiteboard-paste") { if (!whiteboardClipboard) { setWhiteboardStatus("Copy an object before pasting."); return; } pushWhiteboardHistory(); const copy = duplicateWhiteboardObject(whiteboardClipboard); whiteboardObjects.push(copy); whiteboardSelectedObjectId = copy.id; hydrateWhiteboardImages(() => renderWhiteboardObjects()); saveWhiteboard(); return; }
    if (!selected && action.dataset.action === "whiteboard-delete-object") { whiteboardDeleteNextObject = true; whiteboardCanvas()?.focus({ preventScroll: true }); setWhiteboardStatus("Delete is ready. Click the next object you want to remove."); return; }
    if (!selected) { setWhiteboardStatus("Select an object first."); return; }
    if (action.dataset.action === "whiteboard-push-2d") {
      const flattened = flattenWhiteboard3DShape(selected);
      if (!flattened.length) { setWhiteboardStatus("Select a 3D object first."); return; }
      pushWhiteboardHistory();
      const selectedIndex = whiteboardObjects.findIndex((object) => object.id === selected.id);
      whiteboardObjects.splice(selectedIndex, 1, ...flattened); whiteboardSelectedObjectId = flattened[0]?.id ?? "";
      renderWhiteboardObjects(); saveWhiteboard(); setWhiteboardStatus(flattened.length > 1 ? `The 3D shape was unfolded into ${flattened.length} editable 2D shapes.` : "The object was pushed back to its original 2D form."); return;
    }
    if (["whiteboard-rotate-left", "whiteboard-rotate-right"].includes(action.dataset.action)) {
      if (["path", "dimension"].includes(selected.type)) { setWhiteboardStatus("Rotation is available for images, text, lines, arrows, and 2D or 3D shapes."); return; }
      pushWhiteboardHistory(); selected.rotation = (selected.rotation ?? 0) + (action.dataset.action === "whiteboard-rotate-left" ? -Math.PI / 12 : Math.PI / 12); renderWhiteboardObjects(); saveWhiteboard(); setWhiteboardStatus("Selected object rotated 15 degrees."); return;
    }
    pushWhiteboardHistory();
    if (action.dataset.action === "whiteboard-duplicate") { const copy = duplicateWhiteboardObject(selected); whiteboardObjects.push(copy); whiteboardSelectedObjectId = copy.id; hydrateWhiteboardImages(() => renderWhiteboardObjects()); }
    else { whiteboardObjects = whiteboardObjects.filter((object) => object.id !== selected.id); whiteboardSelectedObjectId = ""; }
    renderWhiteboardObjects(); saveWhiteboard(); return;
  }
  if (action.dataset.action === "whiteboard-undo" || action.dataset.action === "whiteboard-redo") {
    const canvas = whiteboardCanvas();
    if (!canvas) return;
    const source = action.dataset.action === "whiteboard-undo" ? whiteboardUndoStack : whiteboardRedoStack;
    const target = action.dataset.action === "whiteboard-undo" ? whiteboardRedoStack : whiteboardUndoStack;
    const snapshot = source.pop();
    if (!snapshot) return;
    target.push(JSON.stringify(serializableWhiteboardObjects()));
    whiteboardObjects = JSON.parse(snapshot); whiteboardSelectedObjectId = ""; hydrateWhiteboardImages(() => renderWhiteboardObjects(canvas)); renderWhiteboardObjects(canvas); saveWhiteboard(canvas); updateWhiteboardHistoryControls();
    return;
  }
  if (action.dataset.action === "whiteboard-clear") {
    const confirmation = document.querySelector("[data-whiteboard-clear-confirmation]");
    if (confirmation) {
      const menu = action.closest("[data-whiteboard-menu]");
      if (menu) menu.open = false;
      confirmation.hidden = false;
      confirmation.querySelector('[data-action="whiteboard-keep"]').focus();
    }
    return;
  }
  if (action.dataset.action === "whiteboard-keep") {
    const confirmation = document.querySelector("[data-whiteboard-clear-confirmation]");
    if (confirmation) confirmation.hidden = true;
    whiteboardCanvas()?.focus();
    return;
  }
  if (action.dataset.action === "whiteboard-confirm-clear") {
    const canvas = whiteboardCanvas();
    if (canvas) { pushWhiteboardHistory(); whiteboardObjects = []; whiteboardSelectedObjectId = ""; renderWhiteboardObjects(canvas); saveWhiteboard(canvas); }
    whiteboardRedoStack = [];
    updateWhiteboardHistoryControls();
    const confirmation = document.querySelector("[data-whiteboard-clear-confirmation]");
    if (confirmation) confirmation.hidden = true;
    canvas?.focus();
    setWhiteboardStatus("Current slide cleared.");
    return;
  }
  if (action.dataset.action === "voice-meter-start") {
    void startVoiceMeter();
    return;
  }
  if (action.dataset.action === "voice-meter-stop") {
    stopVoiceMeter(action.dataset.meterStopMessage);
    return;
  }
  if (action.dataset.action === "open-voice-meter-display") {
    const display = document.querySelector("#platform-large-voice-meter-display");
    if (display) {
      voiceMeterDisplayTrigger = action;
      display.hidden = false;
      display.focus();
    }
    return;
  }
  if (action.dataset.action === "close-voice-meter-display") {
    const display = document.querySelector("#platform-large-voice-meter-display");
    if (display) display.hidden = true;
    voiceMeterDisplayTrigger?.focus();
    voiceMeterDisplayTrigger = null;
    return;
  }
  if (action.dataset.action === "reflection-dictate") {
    void startReflectionDictation(action);
    return;
  }
  if (action.dataset.action === "reflection-dictate-stop") {
    reflectionRecognition?.stop();
    const status = action.closest("form")?.querySelector("[data-reflection-speech-status]");
    if (status) status.textContent = "Stopping…";
    return;
  }
  if (action.dataset.action === "open-manage-classes-section") {
    event.preventDefault();
    const target = document.getElementById(action.dataset.scrollTarget);
    if (currentRoute() === ROUTES.TEACHER_CLASSES && target) {
      if (target instanceof HTMLDetailsElement) target.open = true;
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      (target.querySelector("summary, h3") || target).focus({ preventScroll: true });
      return;
    }
    pendingScrollTarget = action.dataset.scrollTarget ?? "";
    navigate(ROUTES.TEACHER_CLASSES);
    return;
  }
  if (action.dataset.action === "send-google-assignment-batch") {
    const panel = action.closest("[data-teacher-google-assignments]");
    const form = action.closest("form");
    const status = panel.querySelector("[data-google-assignment-status]");
    const state = googleAssignmentImports.get(panel);
    if (!state?.parsed || state.input !== form.elements.assignmentExport.value || state.driveType !== form.elements.driveType.value) {
      status.textContent = "Review the current class links before sending.";
      return;
    }
    if (state.sending) return;
    const matches = state.parsed.rows ? syncDriveAssignmentReview(form, state.parsed) : state.parsed.matches;
    const title = state.parsed.rows ? form.elements.driveTitle.value.trim() : state.parsed.title;
    if (!matches?.length || action.disabled) return;
    if (!title) {
      form.elements.driveTitle.focus();
      status.textContent = "Enter an assignment title before sending.";
      return;
    }
    state.sending = true;
    const enabledControls = [...form.elements].filter((control) => !control.disabled);
    enabledControls.forEach((control) => { control.disabled = true; });
    const result = await classroomLesson.saveWorkspace({
      kind: "google-assignment-batch", classId: panel.dataset.classId, title,
      rows: matches.map(({ studentId, url }) => ({ studentId, url })),
    });
    if (!panel.isConnected) return;
    state.sending = false;
    enabledControls.forEach((control) => { control.disabled = false; });
    if (result.status === 409) panel.querySelector('[data-action="load-google-assignments"]').hidden = false;
    status.textContent = result.ok ? `Sent to ${result.assigned} student dashboards.`
      : result.status === 409 ? "A roster entry or file assignment changed. No links were sent. Reload the roster and review again."
        : "Couldn’t send the class links.";
    if (result.ok) {
      action.hidden = true;
      form.reset();
      form.querySelector("[data-google-assignment-matches]").replaceChildren();
      googleAssignmentImports.set(panel, { roster: state.roster });
      await loadTeacherGoogleAssignments(panel);
    }
    return;
  }
  if (action.dataset.action === "load-google-assignments") {
    const panel = action.closest("[data-teacher-google-assignments]");
    const status = panel.querySelector("[data-google-assignment-status]");
    if (action.disabled || googleAssignmentImports.get(panel)?.sending) return;
    action.disabled = true;
    status.textContent = "Loading class roster…";
    const roster = await productionIdentity.classRoster(panel.dataset.classId);
    if (!panel.isConnected) return;
    action.disabled = false;
    if (!roster.ok) {
      status.textContent = "Couldn’t load the class roster. Try again.";
      return;
    }
    const students = roster.value.roster.students.filter((student) => student.active).map(({ id, name }) => ({ id, name }));
    googleAssignmentImports.set(panel, { roster: students });
    const form = panel.querySelector('[data-form="assign-google-file"]');
    form.elements.studentId.replaceChildren(new Option("Choose a student", ""), ...students.map(({ id, name }) => new Option(name, id)));
    form.hidden = false;
    const importForm = panel.querySelector('[data-form="import-google-assignments"]');
    importForm.hidden = false;
    importForm.querySelector("[data-google-assignment-matches]").replaceChildren();
    importForm.querySelector('[data-action="send-google-assignment-batch"]').hidden = true;
    status.textContent = "";
    action.hidden = true;
    panel.querySelector('[data-action="refresh-google-assignment-activity"]').hidden = false;
    await loadTeacherGoogleAssignments(panel);
    return;
  }
  if (action.dataset.action === "refresh-google-assignment-activity") {
    const panel = action.closest("[data-teacher-google-assignments]");
    if (action.disabled) return;
    action.disabled = true;
    const refreshed = await loadTeacherGoogleAssignments(panel);
    if (!panel.isConnected) return;
    action.disabled = false;
    panel.querySelector("[data-google-assignment-status]").textContent = refreshed
      ? "Assignment activity refreshed." : "Couldn’t refresh assignment activity. Try again.";
    return;
  }
  if (action.dataset.action === "preview-google-assignment") {
    const host = action.closest("li").querySelector("[data-google-assignment-preview]");
    await openGoogleAssignmentPreview(host, {
      classId: action.closest("[data-teacher-google-assignments]").dataset.classId,
      fileId: action.dataset.fileId,
    });
    return;
  }
  if (action.dataset.action === "play-mission-video") {
    const item = action.closest("li");
    const row = item.querySelector("[data-mission-evidence-row]");
    const host = item.querySelector("[data-mission-video]");
    const { classId } = action.closest("[data-mission-work-review]").dataset;
    pauseOtherMissionVideos(item);
    let video = host.querySelector("video");
    if (!video) {
      video = document.createElement("video");
      video.controls = true;
      video.playsInline = true;
      video.setAttribute("aria-label", "Student evidence video");
      video.src = classroomLesson.evidenceMediaUrl(row.dataset.entryId, { classId, studentId: row.dataset.studentId });
      const loop = document.createElement("label");
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.addEventListener("change", () => { video.loop = checkbox.checked; });
      loop.append(checkbox, " Loop video");
      const status = document.createElement("p");
      status.setAttribute("role", "status");
      video.addEventListener("error", () => { status.textContent = "This video couldn’t be played."; });
      host.append(video, loop, status);
    }
    host.hidden = false;
    void video.play().catch(() => {
      if (video.error) host.querySelector('[role="status"]').textContent = "This video couldn’t be played.";
    });
    return;
  }
  if (action.dataset.action === "select-student-work-view") {
    const opening = action.getAttribute("aria-expanded") !== "true";
    setTeacherStudentWorkView(opening ? action.dataset.workView : "");
    if (opening && action.dataset.workView === "evidence") {
      const review = document.querySelector("[data-mission-work-review]");
      const loaded = missionWorkspaceByClass.get(review.dataset.classId);
      if (!loaded?.work || loaded.filter !== "evidence") review.querySelector('[data-kind="evidence"]').click();
    }
    return;
  }
  if (["load-mission-data", "open-mission-work"].includes(action.dataset.action)) {
    const state = session.read(), classId = currentTeacherClass(state.teacherId)?.id;
    const review = document.querySelector("[data-mission-work-review]");
    if (!classId || !review) return;
    const status = review.querySelector("[data-mission-work-status]");
    const detail = action.closest("li")?.querySelector("[data-mission-inline-detail]") ?? review.querySelector("[data-mission-work-detail]");
    if (action.hasAttribute("data-jump-to-data")) {
      setTeacherStudentWorkView("evidence");
      review.scrollIntoView({ behavior: "smooth", block: "start" });
      review.querySelector("h3")?.focus({ preventScroll: true });
      review.classList.add("is-highlighted");
    }
    if (!productionIdentityConfig.enabled || state.teacherId === "teacher-preview-1") {
      status.textContent = "Class data is available when signed in as a teacher.";
      return;
    }
    const inline = action.matches("[data-mission-evidence-row]");
    if (inline) {
      pauseOtherMissionVideos(action.closest("li"));
      if (action.getAttribute("aria-expanded") === "true") return;
      const previous = review.querySelector('[data-mission-evidence-row][aria-expanded="true"]');
      if (previous) {
        previous.setAttribute("aria-expanded", "false");
        previous.closest("li").querySelector("[data-mission-inline-detail]").hidden = true;
      }
      action.setAttribute("aria-expanded", "true");
    } else action.disabled = true;
    status.textContent = "Loading class data…";
    if (action.dataset.action === "open-mission-work") {
      const result = await classroomLesson.workspace({ classId, entryId: action.dataset.entryId, studentId: action.dataset.studentId });
      if (!review.isConnected || (inline && action.getAttribute("aria-expanded") !== "true")) return;
      action.disabled = false;
      if (inline && !result.ok) action.setAttribute("aria-expanded", "false");
      status.textContent = result.ok ? "" : "Couldn’t open this entry. Try again.";
      if (result.ok) {
        detail.innerHTML = missionWorkDetailMarkup(result.entry);
        detail.hidden = false;
        if (!inline) detail.focus();
      }
      return;
    }
    const kind = action.dataset.kind, offset = Number(action.dataset.offset || 0);
    const result = await classroomLesson.workspace({ classId, kind, offset, since: startOfLocalWeek(Date.now()) });
    if (!review.isConnected || currentTeacherClass(session.read().teacherId)?.id !== classId) return;
    action.disabled = false;
    if (!result.ok) { status.textContent = "Couldn’t load class data. Try refreshing."; return; }
    missionWorkspaceByClass.set(classId, { ...result, filter: kind, offset });
    const highlight = review.classList.contains("is-highlighted");
    closeGoogleAssignmentPreview();
    review.outerHTML = missionWorkReviewMarkup(classId);
    loadVisibleMissionPreviews();
    document.querySelector(".platform-teacher-mission-route").outerHTML = teacherMissionRouteMarkup(classId);
    const progress = document.querySelector("[data-captains-progress]");
    if (progress && result.progress) {
      const required = weeklyReflections.requirement(classId);
      progress.textContent = `${result.progress.filter((student) => student.completed < required).length} of ${result.progress.length} students still need to finish this week.`;
    }
    if (highlight) {
      const updated = document.querySelector("[data-mission-work-review]");
      updated.classList.add("is-highlighted");
      updated.querySelector("h3")?.focus({ preventScroll: true });
    }
    return;
  }
  if (action.dataset.action === "open-teacher-dashboard-section") {
    event.preventDefault();
    pendingScrollTarget = action.dataset.scrollTarget ?? "";
    navigate(ROUTES.TEACHER_DASHBOARD);
    return;
  }
  if (action.dataset.action === "open-teacher-side-paths") {
    openTeacherSidePaths();
    return;
  }
  if (action.dataset.action === "add-lesson-step") {
    const builder = document.querySelector('[data-lesson-builder="steps"]');
    const editor = builder?.querySelector(".platform-direction-editor");
    if (builder) builder.open = true;
    if (editor) editor.open = true;
    editor?.querySelector('[name="title"]')?.focus();
    return;
  }
  if (["star-direction-card", "move-direction-card"].includes(action.dataset.action)) {
    const region = action.closest("[data-activity-directions-teacher]");
    const classId = currentTeacherClass(session.read().teacherId)?.id;
    if (!region || !classId) return;
    const { directionId, directionOffset } = action.dataset;
    if (action.dataset.action === "move-direction-card") {
      const ids = lessonCardsInPlanOrder(classId, activityDirections.read(classId).cards).map(({ id }) => id);
      const index = ids.indexOf(directionId);
      const target = ids[index + Number(directionOffset)];
      if (target) await moveLessonCard(region, classId, directionId, target);
    } else {
      const starred = new Set(missionSettings(classId).starredLessonSteps);
      if (!starred.delete(directionId)) starred.add(directionId);
      await saveLessonPriorities(region, classId, { starredLessonSteps: [...starred] }, directionId);
    }
    return;
  }
  if (["save-direction-card", "save-release-direction-card", "edit-direction-card", "release-direction-card", "withdraw-direction-card", "duplicate-direction-card", "remove-direction-card", "cancel-direction-edit"].includes(action.dataset.action)) {
    const state = session.read(), classId = currentTeacherClass(state.teacherId)?.id;
    const region = action.closest("[data-activity-directions-teacher]") ?? document.querySelector("[data-activity-directions-teacher]");
    const form = region?.querySelector('[data-form="activity-direction"]');
    if (!classId || !region || !form) return;
    const id = action.dataset.directionId;
    if (["save-direction-card", "save-release-direction-card"].includes(action.dataset.action)) {
      const resources = [...form.querySelectorAll("[data-direction-resource-list] .platform-direction-resource-row")].map((row) => ({ mediaType: row.querySelector('[name="resourceType"]').value, title: row.querySelector('[name="resourceTitle"]').value.trim(), url: row.querySelector('[name="resourceUrl"]').value.trim() })).filter((item) => item.url);
      const result = activityDirections.saveCard(classId, { id: form.elements.id.value, title: form.elements.title.value, directions: form.elements.directions.value, resources });
      if (!result.ok) { const output = form.querySelector("[data-activity-direction-status]"); if (output) output.textContent = result.reason === "missing-media" ? "Add a secure https link for the selected media." : "Add both a card title and student directions."; return; }
      const visibility = form.elements.visibility?.value || (action.dataset.action === "save-release-direction-card" ? "released" : "draft");
      if (visibility === "released") activityDirections.release(classId, result.card.id); else activityDirections.withdraw(classId, result.card.id);
      const savedCard = activityDirections.read(classId).cards.find((item) => item.id === result.card.id);
      action.disabled = true;
      const saved = await saveLessonStepToService(classId, savedCard);
      if (saved.ok) offerLessonStepSharing(classId, savedCard);
    }
    if (action.dataset.action === "edit-direction-card") {
      const card = activityDirections.read(classId).cards.find((item) => item.id === id);
      if (!card) return;
      form.elements.id.value = card.id; form.elements.title.value = card.title; form.elements.directions.value = card.directions;
      if (form.elements.visibility) form.elements.visibility.value = card.status;
      const resourceList = form.querySelector("[data-direction-resource-list]"); if (resourceList) resourceList.innerHTML = (card.resources || []).map(directionResourceEditorRow).join("");
      form.closest("details").open = true; form.elements.title.focus(); return;
    }
    if (action.dataset.action === "release-direction-card") {
      activityDirections.release(classId, id);
      action.disabled = true;
      const card = activityDirections.read(classId).cards.find((item) => item.id === id);
      const saved = await saveLessonStepToService(classId, card);
      if (card && saved.ok) offerLessonStepSharing(classId, card);
    }
    if (action.dataset.action === "withdraw-direction-card") {
      activityDirections.withdraw(classId, id);
      action.disabled = true;
      await saveLessonStepToService(classId, activityDirections.read(classId).cards.find((item) => item.id === id));
    }
    if (action.dataset.action === "duplicate-direction-card") activityDirections.duplicate(classId, id);
    if (action.dataset.action === "remove-direction-card") activityDirections.remove(classId, id);
    updateCurrentClassPlanSummary(classId);
    region.outerHTML = activityDirectionsTeacherMarkup(classId);
    return;
  }
  if (action.dataset.action === "add-blank-google-project") {
    const list = action.closest('[data-form="activity-direction"]')?.querySelector("[data-direction-resource-list]");
    const project = BLANK_GOOGLE_PROJECTS[action.dataset.googleProject];
    if (!list || !project) return;
    if (![...list.querySelectorAll('[name="resourceUrl"]')].some((input) => input.value === project.url)) {
      list.insertAdjacentHTML("beforeend", directionResourceEditorRow({ mediaType: "webpage", ...project }));
    }
    [...list.querySelectorAll('[name="resourceUrl"]')].find((input) => input.value === project.url)
      ?.closest(".platform-direction-resource-row")?.querySelector('[name="resourceTitle"]')?.focus();
    return;
  }
  if (["add-direction-resource", "remove-direction-resource", "move-direction-resource"].includes(action.dataset.action)) {
    const list = action.closest('[data-form="activity-direction"]')?.querySelector("[data-direction-resource-list]"); if (!list) return;
    if (action.dataset.action === "add-direction-resource") list.insertAdjacentHTML("beforeend", directionResourceEditorRow());
    if (action.dataset.action === "remove-direction-resource") action.closest(".platform-direction-resource-row")?.remove();
    if (action.dataset.action === "move-direction-resource") { const row = action.closest(".platform-direction-resource-row"), offset = Number(action.dataset.offset), sibling = offset < 0 ? row?.previousElementSibling : row?.nextElementSibling; if (row && sibling) offset < 0 ? list.insertBefore(row, sibling) : list.insertBefore(sibling, row); }
    return;
  }
  if (action.dataset.action === "close-optional-dashboard-section") {
    const section = action.closest("[data-optional-dashboard-section]");
    if (section) section.hidden = true;
    document.querySelector("#teacher-classroom-tools")?.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  if (["prepare-class-resource", "push-class-resource", "hide-class-resource", "push-saved-resource", "remove-saved-resource"].includes(action.dataset.action)) {
    const state = session.read();
    const classId = currentTeacherClass(state.teacherId)?.id;
    const region = action.closest("[data-class-resource-teacher]");
    const form = region?.querySelector('[data-form="class-resource"]');
    if (!classId || !region || !form) return;
    let result = { ok: true };
    if (["prepare-class-resource", "push-class-resource"].includes(action.dataset.action)) {
      const result = classResourceSharing.prepare(classId, { type: form.elements.type.value, title: form.elements.title.value, url: form.elements.url.value, release: form.elements.release.value });
      if (!result.ok) {
        const status = region.querySelector("[data-class-resource-status]");
        if (status) status.textContent = "Add a title and a safe http(s) or platform resource address.";
        return;
      }
    }
    if (action.dataset.action === "push-class-resource") result = classResourceSharing.push(classId, form.elements.slot.value, form.elements.rowId.value);
    if (action.dataset.action === "hide-class-resource") classResourceSharing.stop(classId, action.dataset.resourceIndex, action.dataset.resourceRowId);
    if (action.dataset.action === "push-saved-resource") result = classResourceSharing.pushSaved(classId, action.dataset.resourceId, form.elements.slot.value, form.elements.rowId.value);
    if (action.dataset.action === "remove-saved-resource") classResourceSharing.removeSaved(classId, action.dataset.resourceId);
    region.outerHTML = classResourceTeacherMarkup(classId);
    if (!result.ok && result.reason === "tray-full") {
      const status = document.querySelector("[data-class-resource-status]");
      if (status) status.textContent = "Every current slot is full. Choose Add an Additional Slot, replace a slot, or uncheck a resource.";
    }
    return;
  }
  if (action.dataset.action === "request-student-recovery") {
    const form = action.closest("form");
    const data = new FormData(form);
    const answers = recoveryAnswers(data);
    const status = action.closest("details").querySelector("[data-recovery-status]");
    if (action.disabled) return;
    if (!data.get("studentId") || !validRecoveryAnswers(answers)) {
      status.textContent = "Choose your name and all three answers.";
      return;
    }
    action.disabled = true;
    const result = await productionIdentity.studentRecovery({ classCode: data.get("classCode"), studentId: data.get("studentId"), answers });
    action.disabled = false;
    status.textContent = result.ok ? "Ask your teacher for help resetting your sign-in." : "Couldn’t send the request. Ask your teacher for help.";
    STUDENT_RECOVERY_QUESTIONS.forEach(([key]) => { form.elements[`recovery-${key}`].value = ""; });
    return;
  }
  if (action.dataset.action === "print-current-roster") {
    const template = action.closest("[data-class-roster]")?.querySelector("[data-print-class-roster]");
    if (!template) return;
    const frame = document.createElement("iframe");
    frame.title = "Print class roster";
    frame.className = "platform-roster-print-frame";
    frame.addEventListener("load", () => {
      frame.contentWindow.addEventListener("afterprint", () => frame.remove(), { once: true });
      frame.contentWindow.print();
    }, { once: true });
    frame.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><title>Print Class Roster</title><style>body{font:12pt system-ui;color:#111}table{width:100%;border-collapse:collapse}th,td{padding:.45em;text-align:left;border-bottom:1px solid #aaa}tr{break-inside:avoid}</style></head><body>${template.innerHTML}</body></html>`;
    document.body.append(frame);
    return;
  }
  if (action.dataset.action === "print-classroom-codes") {
    window.print();
    return;
  }
  if (action.dataset.action === "timer-recommend-phases") {
    const form = action.closest('form[data-form="class-timer-schedule"]');
    const duration = Number(form?.querySelector('[name="durationMinutes"]')?.value);
    const recommended = recommendedTimerPhases(duration);
    recommended.forEach((phase) => {
      const input = form?.querySelector(`[data-phase-start="${phase.key}"]`);
      if (input) input.value = String(phase.startMinute);
    });
    return;
  }
  if (action.dataset.action === "timer-test-sound") {
    const form = action.closest("form");
    const selected = form?.querySelector(`[name="${action.dataset.soundField}"]`)?.value;
    if (selected === "Custom Upload") {
      const fileField = form?.querySelector(`[name="${action.dataset.soundField}File"]`);
      const stored = classTimerSchedule.read()[action.dataset.soundField.replace("Sound", "CustomAudio")];
      void readTimerAudioFile(fileField?.files?.[0]).then((audio) => playTimerSound(selected, audio || stored)).catch(() => {
        const output = form?.querySelector("[data-class-timer-schedule-error]");
        if (output) { output.textContent = "Choose a valid custom audio file of 750 KB or smaller."; output.hidden = false; }
      });
    } else playTimerSound(selected);
    return;
  }
  if (["generate-roster-bob-names", "choose-roster-bob-name"].includes(action.dataset.action)) {
    const form = action.closest('form[data-form="class-roster-change"][data-student-id]');
    const panel = form?.closest("[data-class-roster]");
    if (!panel || panel.dataset.busy) return;
    const field = form.elements.bobName;
    const choices = form.querySelector("[data-teacher-bob-choices]");
    const status = form.querySelector("[data-teacher-bob-status]");
    status.hidden = false;
    if (action.dataset.action === "choose-roster-bob-name") {
      field.value = action.dataset.name;
      choices.replaceChildren();
      status.textContent = "Select Save Names to apply this Bob Name.";
      field.focus();
      return;
    }
    const usedLabels = Array.from(panel.querySelectorAll(".platform-roster-list input[name='name'], .platform-roster-list input[name='bobName']"), (input) => input.value);
    choices.innerHTML = randomNameBobChoices(form.elements.name.value, { usedLabels }).map((name) =>
      `<button type="button" data-action="choose-roster-bob-name" data-name="${escapeHtml(name)}">${escapeHtml(name)}</button>`).join("");
    status.textContent = "Choose a Bob Name, then select Save Names.";
    choices.querySelector("button")?.focus();
    return;
  }
  if (action.dataset.action === "load-class-roster") {
    const panel = action.closest("[data-class-roster]");
    const content = panel.querySelector("[data-class-roster-content]");
    action.disabled = true;
    content.textContent = "Loading classroom…";
    const result = await productionIdentity.classRoster(panel.dataset.classId);
    action.disabled = false;
    if (panel.isConnected) {
      if (result.ok) content.innerHTML = classRosterDetailsMarkup(result.value.roster);
      else content.textContent = "The classroom roster could not be loaded. Try again.";
    }
    return;
  }
  if (action.dataset.action === "hide-roster-code") {
    action.closest("[data-roster-issued]")?.remove();
    return;
  }
  if (action.dataset.action === "close-classroom-codes") {
    oneTimeClassroomCodes = null;
    const region = document.querySelector("[data-classroom-setup]");
    if (region) {
      region.outerHTML = classroomSetupMarkup();
      document.querySelector("#teacher-create-classroom > summary")?.focus();
    }
    return;
  }
  if (action.dataset.action === "change-student-entry-class") {
    render();
    document.querySelector("#production-class-code")?.focus();
    return;
  }
  if (["generate-student-bob-name", "save-student-bob-name"].includes(action.dataset.action)) {
    const panel = action.closest("[data-student-bob-name]");
    if (!panel || panel.dataset.busy) return;
    const status = panel.querySelector("[data-student-bob-status]");
    const choices = panel.querySelector("[data-student-bob-choices]");
    const generating = action.dataset.action === "generate-student-bob-name";
    const choice = action.dataset.bobChoice ? JSON.parse(action.dataset.bobChoice) : null;
    panel.dataset.busy = "true";
    const buttons = [...panel.querySelectorAll("button")];
    buttons.forEach((button) => { button.disabled = true; });
    status.textContent = generating ? "Finding three Bob Names…" : "Saving your name…";
    const result = generating
      ? await productionIdentity.studentBobNameOptions()
      : await productionIdentity.saveStudentBobName(choice);
    delete panel.dataset.busy;
    buttons.forEach((button) => { button.disabled = false; });
    if (!panel.isConnected) return;
    if (!result.ok) {
      status.textContent = result.reason === "bob-name-choice-expired" || result.reason === "bob-name-unavailable"
        ? "That choice has expired or is already in use. Ask for three more names."
        : result.reason === "bob-name-request-pending" ? "Your teacher already has a name change to review."
        : "Bob Names aren’t available right now. Try again in a moment.";
      return;
    }
    const profile = result.value.profile;
    if (generating) {
      choices.innerHTML = profile.choices.map((option) => `<button type="button" data-action="save-student-bob-name" data-bob-choice="${escapeHtml(JSON.stringify(option))}">${escapeHtml(option.bobName)}</button>`).join("");
      action.textContent = "Show Me Three More";
      status.textContent = profile.request ? "Your teacher is reviewing your request."
        : profile.changesNeedApproval ? "Choose a name to send to your teacher for approval." : "Choose the Bob Name you want to use.";
      choices.querySelector("button")?.focus();
      return;
    }
    productionStudentDisplayLabel = profile.bobName || profile.name;
    const heading = document.querySelector("#student-orientation-title");
    if (heading) heading.textContent = productionStudentDisplayLabel;
    status.textContent = profile.request
      ? `Request sent to your teacher. You’re still using ${productionStudentDisplayLabel}.`
      : `You’re using ${productionStudentDisplayLabel}.`;
    if (choices.contains(action)) panel.querySelector('[data-action="generate-student-bob-name"]').focus();
    choices.replaceChildren();
    return;
  }
  if (action.dataset.action === "toggle-backup-assignment") {
    const state = session.read();
    const panel = action.closest("[data-student-backup]");
    const status = panel.querySelector("[data-backup-student-status]");
    if (state.role !== PLATFORM_ROLES.STUDENT || backupAssignments.get(state.classId)?.status !== "released") return;
    if (evidenceDraft || evidenceSaving) {
      status.textContent = "Save or cancel your current evidence before changing activities.";
      return;
    }
    const active = !isUsingBackupAssignment(state);
    if (active) window.sessionStorage.setItem(BACKUP_ASSIGNMENT_SESSION_KEY, backupSelectionKey(state));
    else window.sessionStorage.removeItem(BACKUP_ASSIGNMENT_SESSION_KEY);
    render();
    const updatedPanel = document.querySelector("[data-student-backup]");
    if (updatedPanel) {
      updatedPanel.open = true;
      updatedPanel.querySelector("[data-backup-student-status]").textContent = active
        ? "Started. The Evidence Vault will use this activity name."
        : "Stopped. The Evidence Vault is back to the regular activity.";
      updatedPanel.querySelector('[data-action="toggle-backup-assignment"]').focus({ preventScroll: true });
    }
    return;
  }
  if (action.dataset.action === "evidence-start") {
    if (evidenceSaving) return;
    resetEvidenceDraft(action.dataset.evidenceType);
    evidenceDraft.googleProject = action.dataset.googleProject;
    evidenceNotice = "";
    renderEvidenceFoundation();
    const heading = document.querySelector("#evidence-capture-title");
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: "nearest" });
    if (isCameraEvidence(evidenceDraft.type)) void openEvidenceCamera();
    return;
  }
  if (action.dataset.action === "evidence-teacher-launch") {
    void launchEvidencePilot();
    return;
  }
  if (action.dataset.action === "evidence-teacher-refresh") {
    void refreshTeacherLiveEvidence();
    return;
  }
  if (action.dataset.action === "evidence-teacher-live-open") {
    void openTeacherLiveEvidence(action.dataset.evidenceId);
    return;
  }
  if (action.dataset.action === "governance-simulation-cancel") {
    evidenceGovernanceSimulation.cancel();
    renderGovernanceSimulation();
    return;
  }
  if (action.dataset.action === "governance-simulation-reset") {
    evidenceGovernanceSimulation.reset();
    renderGovernanceSimulation();
    return;
  }
  if (action.dataset.action === "google-connection-preview-begin") {
    googleConnectionPreview.begin();
    renderGoogleConnectionPreview();
    return;
  }
  if (action.dataset.action === "google-connection-preview-cancel") {
    googleConnectionPreview.cancel();
    renderGoogleConnectionPreview();
    return;
  }
  if (action.dataset.action === "google-connection-preview-disconnect") {
    googleConnectionPreview.disconnect();
    renderGoogleConnectionPreview();
    return;
  }
  if (action.dataset.action === "teacher-evidence-open") {
    teacherEvidenceSelection = action.dataset.evidenceId;
    renderTeacherEvidenceReview();
    document.querySelector(".platform-teacher-evidence-detail")?.focus();
    return;
  }
  if (action.dataset.action === "evidence-camera-open") {
    void openEvidenceCamera();
    return;
  }
  if (action.dataset.action === "evidence-camera-capture") {
    captureEvidenceMedia();
    return;
  }
  if (action.dataset.action === "evidence-retake") {
    if (evidenceSaving || !evidenceDraft) return;
    resetEvidenceDraft(evidenceDraft.type);
    evidenceNotice = "Ready for another capture. Nothing was saved.";
    renderEvidenceFoundation();
    if (isCameraEvidence(evidenceDraft.type)) void openEvidenceCamera();
    return;
  }
  if (action.dataset.action === "evidence-cancel") {
    if (evidenceSaving) return;
    resetEvidenceDraft();
    evidenceNotice = "Capture canceled. Nothing was saved.";
    renderEvidenceFoundation();
    return;
  }
  if (action.dataset.action === "evidence-open-log") {
    const log = document.getElementById("student-evidence-log");
    if (!log) return;
    evidenceLogOpen = log.hidden;
    log.hidden = !evidenceLogOpen;
    action.setAttribute("aria-expanded", String(evidenceLogOpen));
    action.textContent = evidenceLogOpen ? "Close Evidence Log" : "Open Evidence Log";
    if (evidenceLogOpen) {
      document.getElementById("evidence-log-title")?.focus({ preventScroll: true });
      log.scrollIntoView({ block: "nearest" });
      const state = session.read();
      if (productionIdentityConfig.enabled && state.studentId !== "student-preview-1" && !evidenceArchive.get(evidenceAccountKey(state))?.entries) {
        void loadEvidenceArchive(state);
      }
    }
    return;
  }
  if (action.dataset.action === "evidence-load-older") {
    const state = session.read();
    await loadEvidenceArchive(state, evidenceArchive.get(evidenceAccountKey(state))?.next);
    return;
  }
  if (action.dataset.action === "evidence-save") {
    if (evidenceSaving) return;
    evidenceSaving = true;
    action.disabled = true;
    void saveEvidenceDraft().catch(() => {
      const error = document.querySelector("[data-evidence-error]");
      if (error) {
        error.hidden = false;
        error.textContent = "Evidence could not be saved. Try again.";
      }
    }).finally(() => {
      evidenceSaving = false;
      action.disabled = false;
    });
    return;
  }
  if (action.dataset.action === "sign-out") {
    window.sessionStorage.removeItem(BACKUP_ASSIGNMENT_SESSION_KEY);
    missionWorkspaceByClass.clear();
    evidenceLogOpen = false;
    stopVoiceMeter();
    resetEvidenceDraft();
    storeLessonTimerDisplayOpen(false);
    lessonTimer.clear();
    session.signOut();
    teacherMemo.clear();
    todaysMission.clear();
    studentDisplayMode.clear();
    navigate(ROUTES.WELCOME, { replace: true });
    if (studentTimerPopout && !studentTimerPopout.closed) studentTimerPopout.close();
    studentTimerPopout = null;
    if (classroomPresentationWindow && !classroomPresentationWindow.closed) classroomPresentationWindow.close();
    classroomPresentationWindow = null;
    if (productionIdentityConfig.enabled) void productionIdentity.signOut();
    pb002jClasswide.signOut();
  }
  if (action.dataset.action === "pb002j-withdraw") {
    void pb002jClasswide.handleWithdraw();
  }
  if (action.dataset.action === "reserved-nav") {
    const status = document.querySelector("#teacher-nav-status");
    if (status) status.textContent = `${action.dataset.label}: Coming in future build.`;
  }
  if (action.dataset.action === "select-student") {
    const state = session.read();
    const student = getStudentById(action.dataset.studentId);
    if (!student || student.classId !== state.pendingClassId) return navigate(ROUTES.STUDENT_ENTRY, { replace: true });
    session.selectStudent(student.id);
    navigate(ROUTES.STUDENT_IDENTIFIER);
  }
  if (action.dataset.action === "instant-timer") {
    lessonTimer.setDuration(Number(action.dataset.instantMinutes));
    lessonTimer.start();
    syncLessonTimerPresentation();
    return;
  }
  if (action.dataset.action === "stopwatch-start") {
    if (stopwatchInterval === null) stopwatchInterval = window.setInterval(() => {
      stopwatchSeconds += 1;
      document.querySelectorAll("[data-stopwatch-output]").forEach((output) => { output.textContent = formatLessonTime(stopwatchSeconds); });
    }, 1000);
    return;
  }
  if (action.dataset.action === "stopwatch-pause") {
    if (stopwatchInterval !== null) window.clearInterval(stopwatchInterval);
    stopwatchInterval = null;
    return;
  }
  if (action.dataset.action === "stopwatch-reset") {
    if (stopwatchInterval !== null) window.clearInterval(stopwatchInterval);
    stopwatchInterval = null;
    stopwatchSeconds = 0;
    document.querySelectorAll("[data-stopwatch-output]").forEach((output) => { output.textContent = formatLessonTime(0); });
    return;
  }
  if (action.dataset.action === "timer-view-mode") {
    setPresentationTimerViewMode(action.dataset.timerViewMode);
    return;
  }
  if (action.dataset.action === "timer-start-or-resume") {
    lessonTimer.read().status === LESSON_TIMER_STATES.PAUSED ? lessonTimer.resume() : lessonTimer.start();
    syncLessonTimerPresentation();
    return;
  }
  const timerActions = {
    "timer-start": () => lessonTimer.start(),
    "timer-pause": () => lessonTimer.pause(),
    "timer-resume": () => lessonTimer.resume(),
    "timer-reset": () => lessonTimer.reset(),
    "timer-end": () => lessonTimer.end(),
    "timer-subtract-minute": () => lessonTimer.subtractMinute(),
    "timer-add-minute": () => lessonTimer.addMinute(),
  };
  if (timerActions[action.dataset.action]) {
    timerActions[action.dataset.action]();
    syncLessonTimerPresentation();
  }
  if (action.dataset.action === "clear-teacher-memo") {
    teacherMemo.clear();
    syncTeacherMemoPresentation();
    const error = document.querySelector("[data-teacher-memo-error]");
    const status = document.querySelector("[data-teacher-memo-status]");
    if (error) {
      error.textContent = "";
      error.hidden = true;
    }
    if (status) {
      status.dataset.state = "empty";
      status.textContent = "Memo cleared. No memo is currently saved.";
    }
  }
  if (action.dataset.action === "apply-memo-format") {
    if (!applyMemoFormatToSelection()) {
      const status = document.querySelector("[data-teacher-memo-status]");
      if (status) status.textContent = "Highlight some memo text, then apply formatting.";
    }
  }
  if (action.dataset.action === "apply-class-setup") {
    const section = action.closest(".platform-class-setup-sharing");
    const currentId = classSetupProfiles.read().currentClassId;
    preserveCurrentClassSetup(currentId);
    const all = section?.querySelector("[data-class-setup-all]")?.checked;
    const targets = all
      ? pilotTeacherClasses.filter((item) => item.id !== currentId).map((item) => item.id)
      : [...(section?.querySelectorAll("[data-class-setup-target]:checked") ?? [])].map((input) => input.value);
    const components = Object.fromEntries([...(section?.querySelectorAll("[data-class-setup-component]") ?? [])].map((input) => [input.dataset.classSetupComponent, input.checked]));
    const targetNames = pilotTeacherClasses.filter((item) => targets.includes(item.id)).map((item) => item.periodLabel).join(", ");
    if (!targets.length || (!components.timer && !components.memo && !components.resources && !components.reflection)) {
      const status = section?.querySelector("[data-class-setup-status]");
      if (status) status.textContent = "Choose at least one class and one setup type.";
      return;
    }
    if (!window.confirm(`Apply the selected setup to ${targetNames}? Unselected settings will remain unchanged.`)) return;
    classSetupProfiles.copy(currentId, targets, components);
    if (components.resources) targets.forEach((classId) => classResourceSharing.copyPlan(currentId, classId));
    if (components.reflection) {
      const required = weeklyReflections.requirement(currentId);
      targets.forEach((classId) => weeklyReflections.setRequirement(classId, required));
    }
    const status = section?.querySelector("[data-class-setup-status]");
    if (status) status.textContent = `Setup copied to ${targetNames}.`;
  }
  if (action.dataset.action === "save-message-to-library") {
    const title = document.querySelector("[data-message-library-title]")?.value ?? "";
    const memo = teacherMemo.read();
    const result = messageLibrary.save({ title, ...memo });
    if (!result.ok) {
      const status = document.querySelector("[data-message-library-status]");
      if (status) status.textContent = result.reason === "limit" ? "The 20-message library is full." : "Add a title and save a memo first.";
      return;
    }
    render();
  }
  if (action.dataset.action === "save-class-message") {
    const region = action.closest(".platform-class-message-creator");
    const result = messageLibrary.save({
      title: region?.querySelector("[data-class-message-title]")?.value ?? "",
      text: region?.querySelector("[data-class-message-text]")?.value ?? "",
      color: region?.querySelector("[data-class-message-color]")?.value ?? "white",
      size: region?.querySelector("[data-class-message-size]")?.value ?? "extra-large",
      style: region?.querySelector("[data-class-message-style]")?.value ?? "bold",
    });
    if (!result.ok) {
      const status = region?.querySelector("[data-class-message-status]");
      if (status) status.textContent = result.reason === "limit" ? "The shared library is full. Delete an older message first." : "Add both a message title and message text.";
      return;
    }
    render();
    return;
  }
  if (action.dataset.action === "use-saved-message") {
    const message = messageLibrary.read().messages.find((item) => item.id === action.dataset.messageId);
    if (message) { teacherMemo.save(message.text, message); render(); }
  }
  if (action.dataset.action === "delete-saved-message") {
    if (window.confirm("Delete this saved message?")) { messageLibrary.remove(action.dataset.messageId); render(); }
  }
  if (action.dataset.action === "delete-captains-log-prompt") {
    if (window.confirm("Delete this Captain’s Log prompt from My Library?")) { weeklyReflections.deleteCaptainLogPrompt(action.dataset.promptId); render(); }
  }
  if (action.dataset.action === "copy-captains-log-week") {
    const state = session.read(), classId = currentTeacherClass(state.teacherId)?.id;
    const section = action.closest(".platform-captains-log-planner");
    const targets = [...section.querySelectorAll("[data-captains-log-copy-target]:checked")].map((input) => input.value);
    const editorWeek = Number(section.dataset.captainsLogEditorWeek);
    const result = weeklyReflections.copyCaptainLogWeekPlan(classId, targets, CAPTAINS_LOG_WEEKDAYS, editorWeek);
    const status = section.querySelector("[data-captains-log-copy-status]");
    if (status) status.textContent = result.ok ? `Copied the five-day plan to ${result.copied} class${result.copied === 1 ? "" : "es"}.` : "Choose at least one other class.";
    return;
  }
  if (action.dataset.action === "save-message-assignments") {
    document.querySelectorAll("[data-message-assignment]").forEach((select) => messageLibrary.assign(action.dataset.classId, select.dataset.messageAssignment, select.value));
    render();
  }
  if (action.dataset.action === "clear-todays-mission") {
    const confirmation = document.querySelector("[data-todays-mission-confirmation]");
    if (confirmation && confirmation.hidden) {
      confirmation.hidden = false;
      confirmation.querySelector('[data-action="keep-todays-mission"]')?.focus();
    }
  }
  if (action.dataset.action === "keep-todays-mission") {
    closeTodaysMissionClearConfirmation();
  }
  if (action.dataset.action === "confirm-clear-todays-mission") {
    if (action.disabled) return;
    action.disabled = true;
    todaysMission.clear();
    syncTodaysMissionPresentation();
    const form = document.querySelector('[data-form="todays-mission"]');
    if (form) {
      form.elements.title.value = "";
      form.querySelectorAll('input[type="checkbox"]').forEach((control) => {
        control.checked = false;
      });
    }
    const titleCount = document.querySelector("[data-todays-mission-title-count]");
    const focusCount = document.querySelector("[data-todays-mission-focus-count]");
    const error = document.querySelector("[data-todays-mission-error]");
    const status = document.querySelector("[data-todays-mission-status]");
    if (titleCount) titleCount.textContent = "0";
    if (focusCount) focusCount.textContent = "0";
    if (error) {
      error.textContent = "";
      error.hidden = true;
    }
    if (status) {
      status.dataset.state = "empty";
      status.textContent = "Today’s Plan cleared. No plan is currently saved.";
    }
    closeTodaysMissionClearConfirmation({ restoreFocus: false });
  }
  if (action.dataset.action === "select-presentation-mode") {
    const hasMessageContent = Boolean(teacherMemo.read().text || todaysMission.read().title);
    const result = studentDisplayMode.select(action.dataset.presentationMode, { hasMemo: hasMessageContent });
    if (result.ok) syncStudentDisplayPresentation();
  }
  if (action.dataset.action === "open-amig-anchor-chart") {
    openClassroomPresentationWindow();
    const chart = classroomPresentationWindow?.document.querySelector('[data-smartboard-tool="amig"]');
    if (chart) {
      chart.hidden = false;
      bringSmartboardToolForward(chart);
      chart.focus?.();
    }
    const status = document.querySelector("[data-classroom-window-status]");
    if (status && chart) status.textContent = "The AMIG Anchor Chart is showing on the Classroom Display.";
  }
  if (action.dataset.action === "open-timer-display") {
    syncStudentDisplayPresentation();
    const display = document.querySelector("#platform-student-timer-display");
    if (display) {
      lessonTimerDisplayTrigger = action;
      storeLessonTimerDisplayOpen(true);
      display.hidden = false;
      display.focus();
      window.requestAnimationFrame(fitStudentMemoPresentation);
      if (studentDisplayVoiceMeterIsEnabled() && !voiceMeterStream) void startVoiceMeter();
    }
  }
  if (action.dataset.action === "open-name-picker-display") {
    syncStudentDisplayPresentation();
    installSmartboardToolPopoutButtons(document);
    const display = document.querySelector("#platform-student-timer-display");
    const picker = display?.querySelector('[data-smartboard-tool="names"]');
    if (picker && display) {
      picker.hidden = false;
      updateNamePickerView(document);
      display.dataset.toolOnly = "names";
      display.hidden = false;
      installSmartboardPopoutFullscreenButton(picker, document);
      picker.focus?.();
    }
  }
  if (action.dataset.action === "open-timer-popout") {
    openStudentTimerPopout();
  }
  if (action.dataset.action === "show-classroom-message") {
    if (!teacherMemo.read().text) return;
    studentDisplayMode.select(STUDENT_DISPLAY_MODES.MESSAGE, { hasMemo: true });
    openClassroomPresentationWindow();
    return;
  }
  if (action.dataset.action === "open-classroom-presentation-window") {
    openClassroomPresentationWindow();
  }
}

function renderEvidenceFoundation() {
  const region = document.querySelector("[data-evidence-foundation]");
  if (!region) return;
  const workspace = region.querySelector(".platform-evidence-workspace");
  if (workspace) workspace.outerHTML = evidenceCaptureMarkup();
}

function renderTeacherEvidenceReview() {
  const region = document.querySelector("[data-teacher-evidence-review]");
  if (region) region.outerHTML = teacherEvidenceReviewMarkup();
}

function renderGovernanceSimulation() {
  const region = document.querySelector("[data-governance-simulation]");
  if (!region) return;
  const policyReady = evidenceGovernance.read().status === EVIDENCE_GOVERNANCE_STATUS.DRAFT_SAVED;
  region.outerHTML = governanceSimulationMarkup({ policyReady });
}

function renderGoogleConnectionPreview() {
  const region = document.querySelector("[data-google-connection-preview]");
  if (region) region.outerHTML = googleConnectionPreviewMarkup();
}

function render() {
  if (evidenceCamera) {
    releaseEvidenceCamera();
    evidenceNotice = "Camera closed. Select Photo or Video to open it again.";
  }
  const requestedRoute = currentRoute();
  if (!knownRoutes.has(requestedRoute)) return navigate(ROUTES.WELCOME, { replace: true });
  if (requestedRoute === ROUTES.PREVIEW_CLASSROOM_DEMO) {
    setClassroomDemoMode(true);
    session.signInTeacher("teacher-preview-1");
    seedClassroomDemo();
    return navigate(ROUTES.TEACHER_DASHBOARD, { replace: true });
  }
  if (requestedRoute === ROUTES.PREVIEW_TEACHER) {
    setClassroomDemoMode(false);
    session.signInTeacher("teacher-preview-1");
    lessonTimer.setDuration(classTimerSchedule.readEffective().durationMinutes);
    return navigate(ROUTES.TEACHER_DASHBOARD, { replace: true });
  }
  if (requestedRoute === ROUTES.PREVIEW_STUDENT) {
    session.signInStudent("class-preview-1", "student-preview-1");
    return navigate(ROUTES.STUDENT_DASHBOARD, { replace: true });
  }
  const state = session.read();
  const allowedRoute = guardRoute(requestedRoute, state);
  if (allowedRoute !== requestedRoute) return navigate(allowedRoute, { replace: true });
  clearStudentDashboardDemo?.();
  closeGoogleAssignmentPreview();
  if (studentWhiteboard) {
    window.clearTimeout(studentWhiteboard.timer);
    studentWhiteboard = null;
  }
  root.innerHTML = viewForRoute(allowedRoute, state);
  window.clearInterval(studentWhiteboardAssignmentTimer);
  const studentLaunch = root.querySelector("[data-student-whiteboard-launch]");
  if (studentLaunch) {
    void updateStudentWhiteboardAvailability(studentLaunch);
    studentWhiteboardAssignmentTimer = window.setInterval(() => {
      if (!document.hidden) void updateStudentWhiteboardAvailability(studentLaunch);
    }, 15000);
  }
  loadVisibleMissionPreviews();
  if (allowedRoute === ROUTES.TEACHER_DASHBOARD) {
    installClassroomDisplayChoices();
    applyClassroomBobDisplay();
    void loadClassroomPlanAssignments(currentTeacherClass(state.teacherId)?.id, state);
  }
  if (allowedRoute === ROUTES.TEACHER_LOGIN) mountProductionGoogleSignIn();
  if (allowedRoute === ROUTES.TEACHER_DASHBOARD) pb002jClasswide.mount(root, "teacher");
  if (allowedRoute === ROUTES.STUDENT_DASHBOARD) pb002jClasswide.mount(root, "student");
  if (allowedRoute === ROUTES.STUDENT_DASHBOARD) installStudentReadAloudControls();
  manageLessonTimerPresentation(allowedRoute);
  if (allowedRoute === ROUTES.TEACHER_DASHBOARD) {
    syncStudentDisplayPresentation();
    updateNamePickerView(document);
    enterStandaloneClassroomDisplayMode();
  }
  const studentDisplayRestored = restoreLessonTimerDisplay(allowedRoute, state);
  window.requestAnimationFrame(() => {
    const scrollTarget = pendingScrollTarget ? document.querySelector(`#${pendingScrollTarget}`) : null;
    if (scrollTarget) {
      if (scrollTarget.id === "teacher-google-assignments") setTeacherStudentWorkView("google");
      if (scrollTarget.id === "teacher-mission-data") {
        const button = scrollTarget.querySelector('[data-work-view="evidence"]');
        if (button?.getAttribute("aria-expanded") !== "true") button?.click();
      }
      if (scrollTarget.matches("[data-optional-dashboard-section]")) scrollTarget.hidden = false;
      if (scrollTarget instanceof HTMLDetailsElement) scrollTarget.open = true;
      if (scrollTarget.matches("[data-mission-step]")) scrollTarget.hidden = false;
      for (let parent = scrollTarget.parentElement; parent; parent = parent.parentElement) {
        if (parent instanceof HTMLDetailsElement) parent.open = true;
      }
      if (pendingOpenClassResourceEditor) {
        const resourceEditor = scrollTarget.querySelector(".platform-class-resource-editor");
        if (resourceEditor) resourceEditor.open = true;
        pendingOpenClassResourceEditor = false;
      }
      pendingScrollTarget = "";
      scrollTarget.scrollIntoView({ behavior: "smooth", block: "start" });
      scrollTarget.querySelector("h3, summary")?.focus({ preventScroll: true });
    } else if (studentDisplayRestored) {
      document.querySelector("#platform-student-timer-display")?.focus({ preventScroll: true });
    } else {
      document.querySelector("#platform-main")?.focus({ preventScroll: true });
    }
  });
}

function installStudentReadAloudControls() {
  root.querySelectorAll(".platform-student-home section, .platform-student-home article").forEach((section) => {
    if (section.matches(".platform-school-start-launcher") || section.querySelector(":scope > .platform-student-section-listen")) return;
    const heading = section.querySelector(":scope > h2, :scope > h3, :scope > h4, :scope > div > h2, :scope > div > h3, :scope > div > h4");
    if (!heading) return;
    const readable = [...section.childNodes].some((node) => node.nodeType === Node.TEXT_NODE ? node.textContent.trim() : node.matches?.("p, div:not(:has(section, article)), ul, ol"));
    if (!readable) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "platform-student-section-listen";
    button.dataset.action = "read-student-section";
    button.setAttribute("aria-pressed", "false");
    button.setAttribute("aria-label", `Listen to ${heading.textContent.trim()}`);
    button.textContent = "Listen";
    heading.insertAdjacentElement("afterend", button);
  });
}

function mountProductionGoogleSignIn() {
  if (!productionIdentityConfig.googleEnabled) return;
  const target = document.querySelector("[data-production-google-signin]");
  if (!target) return;
  const renderButton = () => {
    if (!globalThis.google?.accounts?.id || !target.isConnected) return;
    globalThis.google.accounts.id.initialize({ client_id: productionIdentityConfig.clientId, ux_mode: "redirect", login_uri: `${window.location.origin}/api/auth/v1/google` });
    globalThis.google.accounts.id.renderButton(target, { type: "standard", theme: "outline", size: "large", text: "continue_with", width: 280 });
  };
  if (globalThis.google?.accounts?.id) return renderButton();
  if (document.querySelector('script[data-production-google-identity]')) return;
  const script = document.createElement("script");
  script.src = "https://accounts.google.com/gsi/client";
  script.async = true;
  script.dataset.productionGoogleIdentity = "true";
  script.addEventListener("load", renderButton, { once: true });
  document.head.append(script);
}

root.addEventListener("submit", handleSubmit);
root.addEventListener("click", handleClick);
root.addEventListener("click", (event) => {
  const action = event.target.closest?.('[data-action="open-name-picker-display"]');
  if (!action) return;
  const display = document.querySelector("#platform-student-timer-display");
  const picker = display?.querySelector('[data-smartboard-tool="names"]');
  if (!display || !picker) return;
  installSmartboardToolPopoutButtons(document);
  picker.hidden = false;
  updateNamePickerView(document);
  display.dataset.toolOnly = "names";
  display.hidden = false;
  installSmartboardPopoutFullscreenButton(picker, document);
  picker.focus?.();
});
root.addEventListener("pointerover", (event) => {
  if (!window.matchMedia("(hover: hover)").matches) return;
  const category = event.target instanceof Element ? event.target.closest(".platform-teacher-menu-category") : null;
  if (!category || category.contains(event.relatedTarget)) return;
  document.querySelectorAll(".platform-teacher-menu-category[open]").forEach((item) => { if (item !== category) item.open = false; });
  category.open = true;
});
root.addEventListener("pointerout", (event) => {
  if (!window.matchMedia("(hover: hover)").matches) return;
  const category = event.target instanceof Element ? event.target.closest(".platform-teacher-menu-category") : null;
  if (!category || category.contains(event.relatedTarget)) return;
  category.open = false;
});
root.addEventListener("focusin", (event) => {
  const category = event.target instanceof Element ? event.target.closest(".platform-teacher-menu-category") : null;
  if (category) category.open = true;
});
root.addEventListener("focusout", (event) => {
  const category = event.target instanceof Element ? event.target.closest(".platform-teacher-menu-category") : null;
  if (category && !category.contains(event.relatedTarget)) category.open = false;
});
function closeTodaysMissionClearConfirmation({ restoreFocus = true } = {}) {
  const confirmation = document.querySelector("[data-todays-mission-confirmation]");
  if (!confirmation || confirmation.hidden) return;
  confirmation.hidden = true;
  const confirmButton = confirmation.querySelector('[data-action="confirm-clear-todays-mission"]');
  if (confirmButton) confirmButton.disabled = false;
  if (restoreFocus) document.querySelector('[data-action="clear-todays-mission"]')?.focus();
}

function handleTodaysMissionEdit(event) {
  const missionForm = event.target.closest('[data-form="todays-mission"]');
  if (missionForm) {
    const title = missionForm.elements.title?.value ?? "";
    const focus = title;
    const builder = missionForm.elements.builder.checked ? TODAYS_MISSION_AVAILABILITY.AVAILABLE : TODAYS_MISSION_AVAILABILITY.NOT_PART;
    const workshop = missionForm.elements.workshop.checked ? TODAYS_MISSION_AVAILABILITY.AVAILABLE : TODAYS_MISSION_AVAILABILITY.NOT_PART;
    const saved = todaysMission.read();
    const titleCount = missionForm.querySelector("[data-todays-mission-title-count]");
    const focusCount = missionForm.querySelector("[data-todays-mission-focus-count]");
    const error = missionForm.querySelector("[data-todays-mission-error]");
    const status = missionForm.querySelector("[data-todays-mission-status]");
    if (titleCount) titleCount.textContent = String(title.length);
    if (focusCount) focusCount.textContent = String(focus.length);
    if (error) {
      error.textContent = "";
      error.hidden = true;
    }
    if (status) {
      const hasUnsavedChanges = title.trim() !== saved.title || focus.trim() !== saved.focus ||
        builder !== saved.builder || workshop !== saved.workshop;
      status.dataset.state = hasUnsavedChanges ? "unsaved" : (saved.title ? "saved" : "empty");
      status.textContent = hasUnsavedChanges
        ? "Unsaved changes. Save before refreshing or opening Student Display."
        : (saved.title
            ? "Today’s Plan is saved for this class and Student Display."
            : "No plan has been prepared for this class today.");
    }
    return true;
  }
  return false;
}

let smartboardToolZIndex = 30;
const SMARTBOARD_TOOL_DEFAULT_STYLES = Object.freeze({
  timer: "left: 3%; top: 12%;",
  message: "right: 3%; top: 12%;",
  stopwatch: "left: 35%; top: 18%;",
  voice: "right: 16%; top: 18%;",
  names: "left: 24%; top: 8%; width: min(28rem, 82vw);",
  whiteboard: "left: 8%; top: 8%; width: min(46rem, 82vw); height: min(34rem, 72vh);",
});

function bringSmartboardToolForward(tool) {
  if (!tool) return;
  smartboardToolZIndex += 1;
  tool.style.zIndex = String(smartboardToolZIndex);
}

function keepSmartboardToolsOnScreen(documentRef = document) {
  const view = documentRef.defaultView || window;
  const margin = 8;
  documentRef.querySelectorAll("[data-smartboard-tool]:not([hidden])").forEach((tool) => {
    if (documentRef.fullscreenElement === tool) return;
    tool.style.maxWidth = `${Math.max(220, view.innerWidth - margin * 2)}px`;
    tool.style.maxHeight = `${Math.max(150, view.innerHeight - margin * 2)}px`;
    let rect = tool.getBoundingClientRect();
    if (rect.width > view.innerWidth - margin * 2) tool.style.width = `${view.innerWidth - margin * 2}px`;
    if (rect.height > view.innerHeight - margin * 2) tool.style.height = `${view.innerHeight - margin * 2}px`;
    rect = tool.getBoundingClientRect();
    const left = Math.max(margin, Math.min(rect.left, view.innerWidth - rect.width - margin));
    const top = Math.max(margin, Math.min(rect.top, view.innerHeight - rect.height - margin));
    if (Math.abs(left - rect.left) > 0.5 || Math.abs(top - rect.top) > 0.5) {
      tool.style.right = "auto";
      tool.style.left = `${left}px`;
      tool.style.top = `${top}px`;
    }
  });
}

function resetSmartboardToolPositions(documentRef = document) {
  documentRef.querySelectorAll("[data-smartboard-tool]").forEach((tool) => {
    const initialStyle = tool.dataset.smartboardDefaultStyle ?? SMARTBOARD_TOOL_DEFAULT_STYLES[tool.dataset.smartboardTool] ?? "";
    tool.setAttribute("style", initialStyle);
    tool.style.zIndex = "";
  });
}

function installSmartboardToolPopoutButtons(documentRef = document) {
  documentRef.querySelectorAll("[data-smartboard-tool]").forEach((tool) => {
    const header = tool.querySelector("[data-smartboard-drag-handle]");
    const close = header?.querySelector('[data-action="close-smartboard-tool"]');
    if (!header || !close || header.querySelector('[data-action="popout-smartboard-tool"], [data-action="fullscreen-smartboard-tool"]')) return;
    const button = documentRef.createElement("button");
    button.type = "button";
    button.dataset.action = "fullscreen-smartboard-tool";
    button.className = "platform-smartboard-fullscreen-button";
    button.setAttribute("aria-label", `Show ${tool.dataset.smartboardTool} tool full screen`);
    button.title = "Fill the Classroom Display with this tool";
    button.textContent = "Full Screen";
    header.insertBefore(button, close);
  });
}

function toggleSmartboardToolMaximized(tool) {
  if (!tool) return;
  const maximized = !tool.classList.contains("platform-smartboard-tool-maximized");
  if (maximized) {
    bringSmartboardToolForward(tool);
    tool.dataset.smartboardRestoreStyle = tool.style.cssText;
    tool.classList.add("platform-smartboard-tool-maximized");
    for (const [property, value] of [["inset", "0"], ["width", "100vw"], ["height", "100vh"], ["max-width", "none"], ["max-height", "none"], ["z-index", "300"]]) tool.style.setProperty(property, value, "important");
  } else {
    tool.classList.remove("platform-smartboard-tool-maximized");
    tool.style.cssText = tool.dataset.smartboardRestoreStyle || SMARTBOARD_TOOL_DEFAULT_STYLES[tool.dataset.smartboardTool] || "";
    delete tool.dataset.smartboardRestoreStyle;
  }
  const button = tool.querySelector('[data-action="fullscreen-smartboard-tool"]');
  if (button) {
    button.textContent = maximized ? "Restore" : "Full Screen";
    button.setAttribute("aria-pressed", String(maximized));
    button.title = maximized ? "Return this tool to its window" : "Fill the Classroom Display with this tool";
  }
}

async function toggleClassroomDisplayFullscreen(button) {
  const displayWindow = button?.ownerDocument?.defaultView;
  const displayDocument = button?.ownerDocument;
  if (!displayWindow || !displayDocument) return;
  const status = displayDocument.querySelector("[data-classroom-display-layout-status]");
  if (displayDocument.body.classList.contains("platform-classroom-presentation-mode") || displayDocument.fullscreenElement) return exitClassroomDisplayFullscreen(displayDocument);
  displayDocument.body.classList.add("platform-classroom-presentation-mode");
  displayDocument.body.dataset.classroomRestoreWindow = JSON.stringify({
    left: displayWindow.screenX,
    top: displayWindow.screenY,
    width: displayWindow.outerWidth,
    height: displayWindow.outerHeight,
  });
  const exitButton = displayDocument.querySelector("[data-action='exit-classroom-fullscreen']");
  if (exitButton) exitButton.hidden = false;
  const screen = displayWindow.screen;
  try {
    displayWindow.moveTo(Number(screen.availLeft || 0), Number(screen.availTop || 0));
    displayWindow.resizeTo(Number(screen.availWidth || screen.width), Number(screen.availHeight || screen.height));
  } catch {}
  try {
    await displayDocument.documentElement.requestFullscreen({ navigationUI: "hide" });
    if (status) status.textContent = "Classroom Display is full screen.";
  } catch {
    if (status) status.textContent = "The Classroom Display window was expanded to fill the smartboard.";
  }
}

async function exitClassroomDisplayFullscreen(displayDocument) {
  if (!displayDocument) return;
  if (displayDocument.fullscreenElement) {
    try { await displayDocument.exitFullscreen(); } catch {}
  }
  displayDocument.body.classList.remove("platform-classroom-presentation-mode");
  const displayWindow = displayDocument.defaultView;
  try {
    const restoreWindow = JSON.parse(displayDocument.body.dataset.classroomRestoreWindow || "null");
    if (restoreWindow && displayWindow) {
      displayWindow.moveTo(restoreWindow.left, restoreWindow.top);
      displayWindow.resizeTo(restoreWindow.width, restoreWindow.height);
    }
  } catch {}
  delete displayDocument.body.dataset.classroomRestoreWindow;
  const exitButton = displayDocument.querySelector("[data-action='exit-classroom-fullscreen']");
  if (exitButton) exitButton.hidden = true;
  const status = displayDocument.querySelector("[data-classroom-display-layout-status]");
  if (status) status.textContent = "Full-screen presentation mode closed.";
}

function smartboardToolSource(name) {
  if (classroomPresentationWindow && !classroomPresentationWindow.closed) {
    const tool = classroomPresentationWindow.document.querySelector(`[data-smartboard-tool="${name}"]`);
    if (tool) return tool;
  }
  return document.querySelector(`[data-smartboard-tool="${name}"]`);
}

function syncSmartboardToolPopout(name) {
  const popout = smartboardToolPopouts.get(name);
  const source = smartboardToolSource(name);
  if (!popout || popout.closed || !source) return;
  const target = popout.document.querySelector("[data-smartboard-tool]");
  if (!target) return;
  target.innerHTML = source.innerHTML;
  target.querySelector('[data-action="popout-smartboard-tool"]')?.remove();
  installSmartboardPopoutFullscreenButton(target, popout.document);
}

function installSmartboardPopoutFullscreenButton(tool, documentRef) {
  const header = tool?.querySelector("header");
  const close = header?.querySelector('[data-action="close-smartboard-tool"]');
  if (!header || !close || header.querySelector('[data-action="fullscreen-smartboard-tool"]')) return;
  const button = documentRef.createElement("button");
  button.type = "button";
  button.dataset.action = "fullscreen-smartboard-tool";
  button.className = "platform-smartboard-fullscreen-button";
  button.textContent = "Full Screen";
  header.insertBefore(button, close);
}

function openSmartboardToolPopout(sourceTool) {
  const name = sourceTool?.dataset.smartboardTool;
  if (!name) return null;
  const existing = smartboardToolPopouts.get(name);
  if (existing && !existing.closed) { existing.focus(); syncSmartboardToolPopout(name); return existing; }
  const title = sourceTool.querySelector("header strong")?.textContent?.trim() || "Presentation Tool";
  const styles = [...document.querySelectorAll('link[rel="stylesheet"]')].map((link) => `<link rel="stylesheet" href="${escapeHtml(link.href)}">`).join("");
  const clone = sourceTool.cloneNode(true);
  clone.hidden = false;
  clone.removeAttribute("style");
  clone.querySelector('[data-action="popout-smartboard-tool"]')?.remove();
  installSmartboardPopoutFullscreenButton(clone, clone.ownerDocument);
  const sourceWindow = sourceTool.ownerDocument?.defaultView || window;
  const popout = sourceWindow.open("", `thinkamigbob-tool-${name}`, "popup=yes,width=520,height=640,resizable=yes");
  if (!popout) return null;
  smartboardToolPopouts.set(name, popout);
  popout.document.write(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)} · THINKamigBOB</title>${styles}<style>html,body{margin:0;min-height:100%;background:#dce9ee}.platform-smartboard-tool{position:relative!important;inset:auto!important;display:grid!important;width:auto!important;min-height:calc(100vh - 1rem);max-height:none!important;margin:.5rem}.platform-smartboard-resize-handle,.platform-floating-tool-switcher{display:none!important}</style></head><body class="platform-app">${clone.outerHTML}</body></html>`);
  popout.document.close();
  popout.document.addEventListener("click", (event) => {
    const action = event.target.closest("[data-action]");
    if (!action) return;
    if (action.dataset.action === "close-smartboard-tool") { popout.close(); return; }
    if (action.dataset.action === "fullscreen-smartboard-tool") {
      if (popout.document.fullscreenElement) void popout.document.exitFullscreen();
      else void popout.document.documentElement.requestFullscreen();
      return;
    }
    const source = smartboardToolSource(name);
    const candidates = [...(source?.querySelectorAll(`[data-action="${action.dataset.action}"]`) || [])];
    const matching = candidates.find((candidate) => !action.dataset.studentId || candidate.dataset.studentId === action.dataset.studentId) || candidates[0];
    matching?.click();
    window.setTimeout(() => syncSmartboardToolPopout(name), 40);
    window.setTimeout(() => syncSmartboardToolPopout(name), 1150);
  });
  popout.addEventListener("beforeunload", () => smartboardToolPopouts.delete(name));
  popout.focus();
  return popout;
}

function installSmartboardToolGestures(eventTarget) {
  const documentRef = eventTarget.nodeType === 9 ? eventTarget : eventTarget.ownerDocument;
  installSmartboardToolPopoutButtons(documentRef);
  eventTarget.querySelectorAll?.("[data-smartboard-tool]").forEach((tool) => {
    if (!tool.dataset.smartboardDefaultStyle) tool.dataset.smartboardDefaultStyle = tool.getAttribute("style") || "";
  });
  eventTarget.addEventListener("pointerdown", (event) => {
    const resizeHandle = event.target.closest?.("[data-smartboard-resize-handle]");
    const dragHandle = event.target.closest?.("[data-smartboard-drag-handle]");
    const handle = resizeHandle || dragHandle;
    const tool = handle?.closest("[data-smartboard-tool]");
    if (!handle || !tool || (!resizeHandle && event.target.closest("button"))) return;
    if (tool.dataset.smartboardDefaultStyle === undefined) tool.dataset.smartboardDefaultStyle = SMARTBOARD_TOOL_DEFAULT_STYLES[tool.dataset.smartboardTool] ?? tool.getAttribute("style") ?? "";
    const view = eventTarget.defaultView || window;
    const bounds = { left: 0, top: 0, width: view.innerWidth, height: view.innerHeight };
    const rect = tool.getBoundingClientRect();
    bringSmartboardToolForward(tool);
    smartboardDrag = {
      tool,
      mode: resizeHandle ? "resize" : "move",
      pointerId: event.pointerId,
      handle,
      bounds,
      startX: event.clientX,
      startY: event.clientY,
      startLeft: rect.left,
      startTop: rect.top,
      startWidth: rect.width,
      startHeight: rect.height,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
    };
    handle.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  });

  eventTarget.addEventListener("pointermove", (event) => {
    if (!smartboardDrag || smartboardDrag.pointerId !== event.pointerId) return;
    const { tool, bounds } = smartboardDrag;
    if (smartboardDrag.mode === "resize") {
      const width = Math.max(220, Math.min(bounds.width - smartboardDrag.startLeft, smartboardDrag.startWidth + event.clientX - smartboardDrag.startX));
      const height = Math.max(150, Math.min(bounds.height - smartboardDrag.startTop - 52, smartboardDrag.startHeight + event.clientY - smartboardDrag.startY));
      tool.style.width = `${width}px`;
      tool.style.height = `${height}px`;
      tool.style.maxHeight = "none";
    } else {
      const left = Math.max(0, Math.min(bounds.width - tool.offsetWidth, event.clientX - smartboardDrag.offsetX));
      const top = Math.max(0, Math.min(bounds.height - tool.offsetHeight, event.clientY - smartboardDrag.offsetY));
      tool.style.right = "auto";
      tool.style.left = `${left}px`;
      tool.style.top = `${top}px`;
    }
    event.preventDefault();
  });

  const endGesture = (event) => {
    if (smartboardDrag && event.pointerId === smartboardDrag.pointerId) smartboardDrag = null;
  };
  eventTarget.addEventListener("pointerup", endGesture);
  eventTarget.addEventListener("pointercancel", endGesture);
  const view = documentRef.defaultView || window;
  if (!documentRef.documentElement.dataset.smartboardResizeGuard) {
    documentRef.documentElement.dataset.smartboardResizeGuard = "true";
    view.addEventListener("resize", () => keepSmartboardToolsOnScreen(documentRef));
  }
}

installSmartboardToolGestures(root);

root.addEventListener("dragstart", (event) => {
  const student = event.target.closest("[data-group-student-id]");
  if (!student || !event.dataTransfer) return;
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData("text/plain", student.dataset.groupStudentId);
});

function evidenceDropTarget(event) {
  return event.dataTransfer?.types.includes("Files") && event.target.closest("[data-evidence-foundation]");
}

root.addEventListener("dragover", (event) => {
  const vault = evidenceDropTarget(event);
  if (vault) {
    event.preventDefault();
    const allowed = !evidenceSaving && !vault.matches('[aria-disabled="true"]');
    event.dataTransfer.dropEffect = allowed ? "copy" : "none";
    event.target.closest(".platform-evidence-drop, .platform-evidence-capture")?.classList.toggle("is-evidence-drag-over", allowed);
    return;
  }
  if (event.target.closest("[data-group-drop-row-id]")) event.preventDefault();
});

root.addEventListener("dragleave", (event) => {
  const target = event.target.closest(".is-evidence-drag-over");
  if (target && (!event.relatedTarget || !target.contains(event.relatedTarget))) target.classList.remove("is-evidence-drag-over");
});

root.addEventListener("drop", (event) => {
  const vault = evidenceDropTarget(event);
  if (vault) {
    event.preventDefault();
    vault.querySelectorAll(".is-evidence-drag-over").forEach((item) => item.classList.remove("is-evidence-drag-over"));
    if (evidenceSaving || vault.matches('[aria-disabled="true"]')) return;
    const [file] = event.dataTransfer.files;
    if (file) {
      stageEvidenceFile(file, event.target.closest(".platform-evidence-capture [data-evidence-file], .platform-evidence-file") ? evidenceDraft?.type : undefined);
      if (event.dataTransfer.files.length > 1) {
        evidenceNotice = "One file is ready. Save it, then add the next file.";
        document.querySelector(".platform-evidence-notice").textContent = evidenceNotice;
      }
    }
    return;
  }
  const dropzone = event.target.closest("[data-group-drop-row-id]");
  const studentId = event.dataTransfer?.getData("text/plain");
  if (!dropzone || !studentId) return;
  event.preventDefault();
  const sessionState = session.read();
  const classId = currentTeacherClass(sessionState.teacherId)?.id;
  const region = dropzone.closest("[data-class-resource-teacher]");
  if (!classId || !region) return;
  const current = classResourceSharing.read(classId);
  current.audienceRows.filter((row) => ["teacher-group", "random-group"].includes(row.audienceType)).forEach((row) => {
    const audienceIds = row.audienceIds.filter((id) => id !== studentId);
    if (dropzone.dataset.groupDropRowId === row.id) audienceIds.push(studentId);
    classResourceSharing.updateAudience(classId, row.id, { audienceIds: [...new Set(audienceIds)] });
  });
  region.outerHTML = classResourceTeacherMarkup(classId);
});

root.addEventListener("change", async (event) => {
  const studentPicker = event.target.closest("[data-entry-student-picker]");
  if (studentPicker) {
    const form = studentPicker.form;
    form.querySelector("[data-entry-credentials]").hidden = !studentPicker.value;
    form.querySelector('[type="submit"]').disabled = !studentPicker.value;
    form.elements.studentCode.value = "";
    form.querySelector("[data-error]").hidden = true;
    for (const choice of form.querySelectorAll("[data-picture-label]:checked")) choice.checked = false;
    for (const selected of form.querySelectorAll("[data-picture-selected]")) selected.textContent = "";
    return;
  }
  const pictureMode = event.target.closest("[data-picture-entry-mode]");
  if (pictureMode) {
    const form = pictureMode.form;
    form.querySelector("[data-picture-private-code]").hidden = pictureMode.value === "sign-in";
    form.querySelector("[data-entry-picture-choices]").hidden = pictureMode.value === "code";
    form.elements.studentCode.value = "";
    form.querySelector("[data-error]").hidden = true;
    return;
  }
  if (event.target.matches("[data-picture-label]")) {
    const category = event.target.closest(".platform-picture-category");
    category.querySelector("[data-picture-selected]").textContent = ` · ${event.target.dataset.pictureLabel}`;
    const next = category.nextElementSibling;
    if (next?.matches(".platform-picture-category")) next.open = true;
    return;
  }

  const studentNameplateControl = event.target.closest?.("[data-student-nameplate-control]");
  if (studentNameplateControl) {
    const nameplate = studentNameplateControl.closest("[data-student-nameplate]");
    const font = nameplate?.querySelector('[data-student-nameplate-control="font"]')?.value || "slab";
    const background = nameplate?.querySelector('[data-student-nameplate-control="background"]')?.value || "cream";
    const color = nameplate?.querySelector('[data-student-nameplate-control="color"]')?.value || "#173247";
    if (!nameplate || !STUDENT_NAMEPLATE_FONTS.includes(font) || !STUDENT_NAMEPLATE_BACKGROUNDS.includes(background) || !/^#[0-9a-f]{6}$/i.test(color)) return;
    STUDENT_NAMEPLATE_FONTS.forEach((value) => nameplate.classList.remove(`platform-student-nameplate-font-${value}`));
    STUDENT_NAMEPLATE_BACKGROUNDS.forEach((value) => nameplate.classList.remove(`platform-student-nameplate-bg-${value}`));
    nameplate.classList.add(`platform-student-nameplate-font-${font}`, `platform-student-nameplate-bg-${background}`);
    nameplate.style.setProperty("--student-name-color", color);
    writeStudentNameplate(nameplate.dataset.studentId, { font, background, color });
    return;
  }
  const activityTitle = event.target.closest?.("[data-activity-directions-title]");
  if (activityTitle) { const state = session.read(), classId = currentTeacherClass(state.teacherId)?.id; if (classId) activityDirections.setTitle(classId, activityTitle.value); return; }
  const rotationWeek = event.target.closest?.("[data-current-rotation-week]");
  if (rotationWeek) {
    const classId = currentTeacherClass(session.read().teacherId)?.id;
    if (classId) {
      const week = saveCurrentRotationWeek(classId, rotationWeek.value);
      const status = rotationWeek.closest("form")?.querySelector("[data-class-timer-schedule-status]");
      if (status) status.textContent = `Current Rotation Week saved as Week ${week}. Captain’s Log and student activities now follow Week ${week}.`;
    }
    return;
  }
  if (event.target.matches?.("[data-classroom-bob-enabled], [data-classroom-bob-menu-hidden], [data-classroom-bob-placement], [data-classroom-bob-earn-minutes], [data-classroom-bob-daily-limit]")) {
    const controls = document.querySelector(".platform-classroom-bob-controls"), enabledInput = document.querySelector("[data-classroom-bob-enabled]"), menuInput = document.querySelector("[data-classroom-bob-menu-hidden]");
    const enabled = enabledInput?.checked ?? false;
    let menuHidden = controls?.dataset.menuHidden === "true";
    if (event.target.matches("[data-classroom-bob-enabled]")) menuHidden = !enabled;
    if (event.target.matches("[data-classroom-bob-menu-hidden]")) menuHidden = !menuHidden;
    if (!enabled) menuHidden = true;
    if (controls) controls.dataset.menuHidden = String(menuHidden);
    if (menuInput) menuInput.checked = false;
    const placement = document.querySelector("[data-classroom-bob-placement]")?.value || "move", earnMinutes = Math.min(30, Math.max(1, Number(document.querySelector("[data-classroom-bob-earn-minutes]")?.value) || 5)), dailyUnlockLimit = Math.min(10, Math.max(1, Number(document.querySelector("[data-classroom-bob-daily-limit]")?.value) || 6));
    window.localStorage.setItem(CLASSROOM_BOB_DISPLAY_KEY, JSON.stringify({ placement, earnMinutes, dailyUnlockLimit }));
    writeClassroomBobDailyMenu({ enabled, menuHidden, screens: event.target.matches("[data-classroom-bob-enabled]") ? {} : readClassroomBobDailyMenu().screens });
    const menuLabel = document.querySelector("[data-classroom-bob-menu-label]");
    if (menuLabel) menuLabel.textContent = menuHidden ? "Show menu" : "Hide menu";
    floatingBobCornerIndex = 0; floatingBobGreenSince = Date.now(); updateBobRewardOutputs(); applyClassroomBobDisplay(); scheduleNextBobMove(); return;
  }
  const doNowImage = event.target.closest?.("[data-do-now-image]");
  if (doNowImage) { const file = doNowImage.files?.[0]; if (file?.type.startsWith("image/") && file.size <= 6 * 1024 * 1024) { const reader = new FileReader(); reader.addEventListener("load", () => { doNowDraft.image = String(reader.result); openDoNowEditor(doNowDraft); }, { once: true }); reader.readAsDataURL(file); } return; }
  if (event.target.closest?.("[data-do-now-editor]")) { updateDoNowDraftFromEditor(event.target.closest("[data-do-now-editor]")); return; }
  const quickScheduleSetting = event.target.closest('form[data-form="class-timer-schedule"] [name="enabled"], form[data-form="class-timer-schedule"] [name="weekdays"], form[data-form="class-timer-schedule"] [name="startTime"], form[data-form="class-timer-schedule"] [name="timeZone"], form[data-form="class-timer-schedule"] [name="pomodoroEnabled"], form[data-form="class-timer-schedule"] [name="phaseName"], form[data-form="class-timer-schedule"] [name="phaseStart"], form[data-form="class-timer-schedule"] [name="yellowSound"], form[data-form="class-timer-schedule"] [name="redSound"], form[data-form="class-timer-schedule"] [name="endSound"]');
  if (quickScheduleSetting) {
    const result = saveQuickClassTimerSchedule(quickScheduleSetting.closest("form"));
    if (result.ok && lessonTimer.read().status === LESSON_TIMER_STATES.READY) lessonTimer.setDuration(result.schedule.durationMinutes);
    syncLessonTimerPresentation();
    return;
  }
  const pixelProjectFile = event.target.closest("[data-pixel-project-file]");
  if (pixelProjectFile) { const file = pixelProjectFile.files?.[0]; pixelStudio.sourceFrames = []; if (file) void openPixelProjectFile(file); pixelProjectFile.value = ""; return; }
  const pixelGif = event.target.closest("[data-pixel-gif]");
  if (pixelGif) return;
  const pixelSize = event.target.closest("[data-pixel-size]");
  if (pixelSize) { const nextSize = Number(pixelSize.value); if (nextSize !== pixelStudio.size && window.confirm("Changing the grid size starts a new pixel drawing. Continue?")) { pixelStudio.size = nextSize; pixelStudio.pixels = freshPixelFrame(); pixelStudio.frames = [[...pixelStudio.pixels]]; pixelStudio.frameIndex = 0; renderPixelStudio(); startPixelStudioPreview(); } else pixelSize.value = String(pixelStudio.size); return; }
  const pixelBits = event.target.closest("[data-pixel-bits]");
  if (pixelBits) { pixelStudio.bits = Number(pixelBits.value); pixelStudio.frames = pixelStudio.frames.map((frame) => frame.map((color) => color.endsWith("00") ? color : nearestPixelColor(color))); pixelStudio.pixels = [...pixelStudio.frames[pixelStudio.frameIndex]]; renderPixelStudio(); return; }
  const paletteColor = event.target.closest("[data-pixel-palette-color]");
  if (paletteColor) { const index = Number(paletteColor.dataset.pixelPaletteColor), oldColor = pixelPalette()[index], newColor = paletteColor.value; pixelStudio.palette[index] = newColor; pixelStudio.frames = pixelStudio.frames.map((frame) => frame.map((color) => color === oldColor ? newColor : color)); pixelStudio.pixels = [...pixelStudio.frames[pixelStudio.frameIndex]]; const drawingColor = document.querySelector("[data-pixel-color]"); if (drawingColor?.value.toLowerCase() === oldColor.toLowerCase()) drawingColor.value = newColor; renderPixelStudio(); setWhiteboardStatus(pixelStudio.bits === 24 ? `${oldColor} was replaced with ${newColor} throughout the animation.` : `Color code ${index.toString(2).padStart(pixelStudio.bits, "0")} was changed throughout the animation.`); return; }
  const pixelColor = event.target.closest("[data-pixel-color]");
  if (pixelColor) { const code = document.querySelector("[data-pixel-code]"), paletteIndex = pixelPalette().indexOf(nearestPixelColor(pixelColor.value)); if (code) code.textContent = pixelStudio.bits === 24 ? `Full Color RGB: ${pixelColor.value.toUpperCase()}` : `Color code: ${Math.max(0, paletteIndex).toString(2).padStart(pixelStudio.bits, "0")}`; return; }
  const assignmentPicker = event.target.closest("[data-whiteboard-assignment-picker]");
  if (event.target.matches("[data-class-sharing-default]")) {
    const state = session.read();
    window.localStorage.setItem(classSharingPreference(state.teacherId), String(event.target.checked));
    return;
  }
  if (assignmentPicker) { syncWhiteboardAssignmentLifecycle(assignmentPicker.closest("[data-whiteboard-assignments]")); return; }
  const backgroundType = event.target.closest("[data-whiteboard-background-type]");
  if (backgroundType) { syncWhiteboardBackgroundFields(backgroundType.value); return; }
  const whiteboardBackgroundImage = event.target.closest("[data-whiteboard-background-image]");
  if (whiteboardBackgroundImage) {
    const file = whiteboardBackgroundImage.files?.[0];
    if (!file) return;
    if (!String(file.type).startsWith("image/") || file.size > 6 * 1024 * 1024) { setWhiteboardStatus("Choose a background image no larger than 6 MB."); whiteboardBackgroundImage.value = ""; return; }
    const reader = new FileReader(); reader.addEventListener("load", () => { const image = new Image(); image.addEventListener("load", () => { whiteboardBackground = { ...whiteboardBackground, type: "image", imageSrc: String(reader.result), element: image }; const type = document.querySelector("[data-whiteboard-background-type]"); if (type) syncWhiteboardBackgroundFields("image"); renderWhiteboardObjects(); saveWhiteboard(); setWhiteboardStatus("Image background applied."); }, { once: true }); image.src = String(reader.result); }, { once: true }); reader.readAsDataURL(file); whiteboardBackgroundImage.value = ""; return;
  }
  if (event.target.closest("[data-whiteboard-text-font]")) { if (whiteboardSelectedObjectId) formatSelectedWhiteboardText("font"); activateWhiteboardTextTool(`${event.target.value} selected. Click anywhere on the whiteboard to start typing.`); refreshPendingWhiteboardTextEntryStyle(); return; }
  if (event.target.closest("[data-whiteboard-text-color]")) { if (whiteboardSelectedObjectId) formatSelectedWhiteboardText("color"); activateWhiteboardTextTool("Font color selected. Click anywhere on the whiteboard to start typing."); refreshPendingWhiteboardTextEntryStyle(); return; }
  if (event.target.closest("[data-class-resource-teacher]")) window.setTimeout(refreshCurrentClassPlan, 0);
  const planResourceToggle = event.target.closest("[data-current-plan-resource-toggle]");
  if (planResourceToggle) {
    const state = session.read();
    const classId = currentTeacherClass(state.teacherId)?.id;
    if (!classId) return;
    classResourceSharing.stop(classId, planResourceToggle.dataset.resourceIndex, planResourceToggle.dataset.resourceRowId);
    refreshCurrentClassPlan();
    return;
  }
  const classComparison = event.target.closest("[data-class-plan-comparison]");
  if (classComparison) {
    teacherComparisonClassId = classComparison.value;
    render();
    return;
  }
  const planMode = event.target.closest("[data-resource-plan-mode]");
  if (planMode) {
    const state = session.read();
    const classId = currentTeacherClass(state.teacherId)?.id;
    const region = planMode.closest("[data-class-resource-teacher]");
    if (!classId || !region) return;
    const current = classResourceSharing.read(classId);
    classResourceSharing.configureAssignment(classId, planMode.value, current.exceptionsEnabled);
    region.outerHTML = classResourceTeacherMarkup(classId);
    return;
  }
  const exceptionsEnabled = event.target.closest("[data-resource-exceptions-enabled]");
  if (exceptionsEnabled) {
    const state = session.read();
    const classId = currentTeacherClass(state.teacherId)?.id;
    const region = exceptionsEnabled.closest("[data-class-resource-teacher]");
    if (!classId || !region) return;
    const current = classResourceSharing.read(classId);
    classResourceSharing.configureAssignment(classId, current.assignmentMode, exceptionsEnabled.value === "yes");
    region.outerHTML = classResourceTeacherMarkup(classId);
    return;
  }
  const groupName = event.target.closest("[data-resource-group-name]");
  if (groupName) {
    const state = session.read();
    const classId = currentTeacherClass(state.teacherId)?.id;
    if (!classId) return;
    classResourceSharing.updateAudience(classId, groupName.dataset.resourceRowId, { audienceLabel: groupName.value.trim() || "Unnamed group" });
    return;
  }
  const audienceType = event.target.closest("[data-resource-audience-type]");
  if (audienceType) {
    const state = session.read();
    const classId = currentTeacherClass(state.teacherId)?.id;
    const region = audienceType.closest("[data-class-resource-teacher]");
    if (!classId || !region) return;
    const type = audienceType.value;
    classResourceSharing.updateAudience(classId, audienceType.dataset.resourceRowId, { audienceType: type, audienceIds: type === "whole-class" ? [] : undefined, audienceLabel: type === "whole-class" ? "Whole class" : type === "students" ? "Selected students" : type === "teacher-group" ? "Teacher group" : "Random group" });
    region.outerHTML = classResourceTeacherMarkup(classId);
    return;
  }
  const audienceStudent = event.target.closest("[data-resource-audience-student]");
  if (audienceStudent) {
    const state = session.read();
    const classId = currentTeacherClass(state.teacherId)?.id;
    const region = audienceStudent.closest("[data-class-resource-teacher]");
    if (!classId || !region) return;
    const resourceState = classResourceSharing.read(classId);
    const row = resourceState.audienceRows.find((item) => item.id === audienceStudent.dataset.resourceRowId);
    if (audienceStudent.checked && ["teacher-group", "random-group"].includes(row?.audienceType)) {
      resourceState.audienceRows.filter((item) => item.id !== row.id && ["teacher-group", "random-group"].includes(item.audienceType)).forEach((item) => {
        classResourceSharing.updateAudience(classId, item.id, { audienceIds: item.audienceIds.filter((id) => id !== audienceStudent.value) });
      });
    }
    const audienceIds = new Set(row?.audienceIds ?? []);
    if (audienceStudent.checked) audienceIds.add(audienceStudent.value); else audienceIds.delete(audienceStudent.value);
    classResourceSharing.updateAudience(classId, audienceStudent.dataset.resourceRowId, { audienceIds: [...audienceIds] });
    region.outerHTML = classResourceTeacherMarkup(classId);
    return;
  }
  const activeResourceToggle = event.target.closest("[data-active-resource-toggle]");
  if (activeResourceToggle && !activeResourceToggle.checked) {
    const state = session.read();
    const classId = currentTeacherClass(state.teacherId)?.id;
    const region = activeResourceToggle.closest("[data-class-resource-teacher]");
    if (!classId || !region) return;
    classResourceSharing.stop(classId, activeResourceToggle.dataset.resourceIndex, activeResourceToggle.dataset.resourceRowId);
    region.outerHTML = classResourceTeacherMarkup(classId);
    const status = document.querySelector("[data-class-resource-status]");
    if (status) status.textContent = "Resource removed from the student page.";
    return;
  }
  const webpageSelection = event.target.closest("[data-webpage-selection]");
  if (webpageSelection) {
    const picker = webpageSelection.closest("[data-resource-picker-webpage]");
    const selectedCount = picker?.querySelectorAll("[data-webpage-selection]:checked").length ?? 0;
    const status = webpageSelection.closest("[data-class-resource-teacher]")?.querySelector("[data-class-resource-status]");
    if (status) status.textContent = `${selectedCount} webpage choice${selectedCount === 1 ? "" : "s"} selected. Choose Show Selected Pages to Students when ready.`;
    return;
  }
  const webpageCategory = event.target.closest("[data-webpage-category]");
  if (webpageCategory) {
    webpageCategory.closest("[data-resource-picker-webpage]")?.querySelector("[data-webpage-search]")?.dispatchEvent(new Event("input", { bubbles: true }));
    return;
  }
  const pageDock = event.target.closest("[data-whiteboard-page-dock]");
  if (pageDock) {
    whiteboardPageDock = ["left", "right", "hidden"].includes(pageDock.value) ? pageDock.value : "left";
    applyWhiteboardControlsLayout({ resizeCanvas: true }); saveWhiteboard(); setWhiteboardStatus(whiteboardPageDock === "hidden" ? "Page thumbnails hidden." : `Page thumbnails moved to the ${whiteboardPageDock}.`); return;
  }
  const textBackground = event.target.closest("[data-whiteboard-text-background]");
  if (textBackground) {
    const selected = whiteboardObjects.find((object) => object.id === whiteboardSelectedObjectId);
    if (selected?.type === "text") { pushWhiteboardHistory(); selected.background = textBackground.value; renderWhiteboardObjects(); saveWhiteboard(); updateWhiteboardHistoryControls(); }
    refreshPendingWhiteboardTextEntryStyle();
    setWhiteboardStatus(`${textBackground.options[textBackground.selectedIndex].text} text background selected.`); return;
  }
  const cursiveLines = event.target.closest("[data-whiteboard-cursive-lines]");
  if (cursiveLines) {
    const selected = whiteboardObjects.find((object) => object.id === whiteboardSelectedObjectId);
    if (selected?.type === "text") { pushWhiteboardHistory(); selected.cursiveGuide = cursiveLines.value; renderWhiteboardObjects(); saveWhiteboard(); updateWhiteboardHistoryControls(); }
    refreshPendingWhiteboardTextEntryStyle();
    setWhiteboardStatus(`${cursiveLines.options[cursiveLines.selectedIndex].text} selected for School Cursive text.`); return;
  }
  const cursiveCoach = event.target.closest("[data-whiteboard-cursive-coach]");
  if (cursiveCoach) { updateWhiteboardCursiveCoach(); setWhiteboardStatus(cursiveCoach.value === "off" ? "Cursive Coach is off." : `${cursiveCoach.options[cursiveCoach.selectedIndex].text} is active.`); return; }
  const emojiChoice = event.target.closest("[data-whiteboard-emoji]");
  if (emojiChoice) {
    const tool = document.querySelector("[data-whiteboard-tool]");
    if (tool) { tool.value = "emoji-stamp"; tool.dispatchEvent(new Event("change", { bubbles: true })); }
    setWhiteboardStatus(`${emojiChoice.value} selected. Click the whiteboard to place it.`);
    return;
  }
  const whiteboardTool = event.target.closest("[data-whiteboard-tool]");
  if (whiteboardTool) {
    const canvas = whiteboardCanvas();
    if (canvas) canvas.dataset.whiteboardPointer = whiteboardTool.value === "select" ? "select" : "draw";
    document.querySelectorAll("[data-whiteboard-quick-tool]").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.whiteboardQuickTool === whiteboardTool.value)));
    const emojiLabel = document.querySelector("[data-whiteboard-emoji-label]");
    if (emojiLabel) emojiLabel.hidden = false;
    const lassoActions = document.querySelector("[data-whiteboard-lasso-actions]");
    if (lassoActions) lassoActions.hidden = whiteboardTool.value !== "lasso-select";
    const help = document.querySelector("[data-whiteboard-push-help]");
    if (help) help.hidden = whiteboardTool.value !== "pull-3d";
    if (whiteboardTool.value === "pull-3d") setWhiteboardStatus("Pull a rectangle, oval, or triangle into 3D. Back to 2D restores it later.");
    return;
  }
  const dimensionCompare = event.target.closest("[data-whiteboard-dimension-compare]");
  if (dimensionCompare) {
    const selected = whiteboardObjects.find((object) => object.id === whiteboardSelectedObjectId);
    if (selected?.type === "dimension") { pushWhiteboardHistory(); selected.compareUnit = dimensionCompare.value; renderWhiteboardObjects(); saveWhiteboard(); setWhiteboardStatus(`Dimension comparison changed to ${dimensionCompare.options[dimensionCompare.selectedIndex].text}.`); }
    return;
  }
  const dimensionLabel = event.target.closest("[data-whiteboard-dimension-label]");
  if (dimensionLabel) {
    const custom = document.querySelector("[data-whiteboard-dimension-custom-label]");
    if (custom) custom.hidden = dimensionLabel.value !== "custom";
    return;
  }
  const whiteboardGrid = event.target.closest("[data-whiteboard-grid]");
  if (whiteboardGrid) {
    whiteboardGridUnit = whiteboardGrid.value;
    renderWhiteboardObjects(); saveWhiteboard(); setWhiteboardStatus(`${whiteboardGrid.options[whiteboardGrid.selectedIndex].text} graph paper selected.`);
    return;
  }
  const rulerVisibility = event.target.closest("[data-whiteboard-ruler-visible]");
  if (rulerVisibility) {
    const ruler = rulerVisibility.closest("[data-whiteboard-menu]").querySelector("[data-whiteboard-ruler]");
    if (whiteboardRulerUnit !== "none") whiteboardLastRulerUnit = whiteboardRulerUnit;
    ruler.value = rulerVisibility.value === "on" ? whiteboardLastRulerUnit : "none";
    ruler.dispatchEvent(new Event("change", { bubbles: true }));
    return;
  }
  const whiteboardRuler = event.target.closest("[data-whiteboard-ruler]");
  if (whiteboardRuler) {
    whiteboardRulerUnit = whiteboardRuler.value;
    if (whiteboardRulerUnit !== "none") whiteboardLastRulerUnit = whiteboardRulerUnit;
    renderWhiteboardObjects(); saveWhiteboard(); setWhiteboardStatus(whiteboardRulerUnit === "none" ? "Ruler hidden." : `${whiteboardRuler.options[whiteboardRuler.selectedIndex].text} shown on the board.`);
    return;
  }
  const whiteboardRulerSides = event.target.closest("[data-whiteboard-ruler-sides]");
  if (whiteboardRulerSides) {
    whiteboardRuler.sides = whiteboardRulerSides.value === "top" ? "top" : "both";
    renderWhiteboardObjects(); saveWhiteboard(); setWhiteboardStatus(whiteboardRuler.sides === "both" ? "Ruler measurements shown on both sides." : "Ruler measurements shown on one side.");
    return;
  }
  const whiteboardScheduleType = event.target.closest("[data-whiteboard-schedule-type]");
  if (whiteboardScheduleType) {
    const usesDate = whiteboardScheduleType.value === "date";
    const usesWeekday = whiteboardScheduleType.value === "weekly";
    const weekdayLabel = document.querySelector("[data-whiteboard-weekday-label]");
    const dateLabel = document.querySelector("[data-whiteboard-date-label]");
    if (weekdayLabel) weekdayLabel.hidden = !usesWeekday;
    if (dateLabel) dateLabel.hidden = !usesDate;
    return;
  }
  const powerPoint = event.target.closest("[data-whiteboard-pptx]");
  if (powerPoint) {
    const file = powerPoint.files?.[0];
    powerPoint.value = "";
    if (!file || !window.confirm("Open this PowerPoint as a new board? Save your current board first if you want to keep it.")) return;
    powerPoint.disabled = true;
    setWhiteboardStatus("Opening PowerPoint…");
    try {
      const board = await importWhiteboardPptx(file);
      if (!powerPoint.isConnected || powerPoint.closest("[hidden]")) return;
      openWhiteboardDocument(board);
      const skipped = board.skipped ? ` ${board.skipped} unsupported items were skipped.` : "";
      setWhiteboardStatus(`Opened ${board.pages.length} editable slides. Review fonts and layout before assigning.${skipped}`);
    } catch (error) {
      setWhiteboardStatus(error.message || "Could not open this PowerPoint deck.");
    } finally { powerPoint.disabled = false; }
    return;
  }
  const word = event.target.closest("[data-whiteboard-docx]");
  if (word) {
    const file = word.files?.[0];
    word.value = "";
    if (!file || !window.confirm("Open this Word document as a new board? Save your current board first if you want to keep it.")) return;
    word.disabled = true;
    setWhiteboardStatus("Opening Word document…");
    try {
      const board = await importWhiteboardDocx(file);
      if (!word.isConnected || word.closest("[hidden]")) return;
      openWhiteboardDocument(board);
      setWhiteboardStatus(`Opened ${board.pages.length} whiteboard pages with editable text.`);
    } catch (error) {
      setWhiteboardStatus(error.message || "Could not open this Word document.");
    } finally { word.disabled = false; }
    return;
  }
  const whiteboardPdf = event.target.closest("[data-whiteboard-pdf]");
  if (whiteboardPdf) {
    const file = whiteboardPdf.files?.[0];
    whiteboardPdf.value = "";
    if (!file || !window.confirm("Open this PDF as a new board? Save your current board first if you want to keep it.")) return;
    whiteboardPdf.disabled = true;
    setWhiteboardStatus("Opening PDF…");
    try {
      const board = await importWhiteboardPdf(file);
      if (!whiteboardPdf.isConnected || whiteboardPdf.closest("[hidden]")) return;
      openWhiteboardDocument(board);
      setWhiteboardStatus("PDF opened. Add your work on top or save the board as a class assignment.");
    } catch (error) {
      setWhiteboardStatus(error.message || "Could not open this PDF.");
    } finally { whiteboardPdf.disabled = false; }
    return;
  }
  const whiteboardImage = event.target.closest("[data-whiteboard-image]");
  if (whiteboardImage) {
    const file = whiteboardImage.files?.[0];
    if (!file) return;
    if (!String(file.type).startsWith("image/") || file.size > 3 * 1024 * 1024) {
      setWhiteboardStatus("Choose an image file no larger than 3 MB.");
      whiteboardImage.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const canvas = whiteboardCanvas();
      if (!canvas) return;
      const image = new Image();
      image.onload = () => {
        pushWhiteboardHistory();
        const scale = Math.min((canvas.width * 0.7) / image.width, (canvas.height * 0.7) / image.height, 1);
        const width = image.width * scale;
        const height = image.height * scale;
        const object = createWhiteboardObject("image", { x: (canvas.width - width) / 2, y: (canvas.height - height) / 2, width, height, src: String(reader.result), element: image });
        whiteboardObjects.push(object); whiteboardSelectedObjectId = object.id; renderWhiteboardObjects(canvas);
        saveWhiteboard(canvas);
        setWhiteboardStatus("Image added to the board. Use Undo to remove it.");
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    whiteboardImage.value = "";
    return;
  }
  const studentDisplayVoiceMeter = event.target.closest("[data-student-display-voice-meter]");
  if (studentDisplayVoiceMeter) {
    storeStudentDisplayVoiceMeterEnabled(studentDisplayVoiceMeter.checked);
    document.querySelectorAll("[data-student-voice-meter]").forEach((meter) => {
      meter.hidden = !studentDisplayVoiceMeter.checked || !voiceMeterStream;
    });
    return;
  }
  const voiceTarget = event.target.closest("[data-voice-meter-target]");
  if (voiceTarget) {
    const result = voiceMeter.setLevel(voiceTarget.value);
    const activityKey = result.level.key === "team" ? "collaborative" : (["silent", "whisper"].includes(result.level.key) ? "independent" : "teacher-led");
    const activity = VOICE_METER_ACTIVITIES.find((item) => item.key === activityKey) ?? VOICE_METER_ACTIVITIES[0];
    try { window.localStorage.setItem(VOICE_METER_ACTIVITY_KEY, activity.key); } catch {}
    segmentActiveVoiceMeter(activity);
    const status = document.querySelector("[data-voice-meter-status]");
    if (status) status.textContent = result.ok ? `Expected level: ${result.level.label}.` : "Choose a supported voice level.";
    document.querySelectorAll("[data-voice-meter-target]").forEach((select) => { select.value = result.level.key; });
    document.querySelectorAll("[data-student-voice-meter] > p").forEach((label) => { label.textContent = `${result.level.icon} ${result.level.label}`; });
    document.querySelectorAll("[data-large-voice-level-label]").forEach((label) => { label.textContent = `${result.level.icon} ${result.level.label}`; });
    document.querySelectorAll("[data-voice-meter-activity]").forEach((select) => { select.value = activity.key; });
    document.querySelectorAll("[data-voice-meter]").forEach((meter) => { meter.style.setProperty("--voice-threshold", `${activity.target}%`); });
    updateVoiceMeterPresentation(Number(document.querySelector("[data-voice-meter-output]")?.textContent ?? 0));
    return;
  }
  const voiceActivity = event.target.closest("[data-voice-meter-activity]");
  if (voiceActivity) {
    const activity = VOICE_METER_ACTIVITIES.find((item) => item.key === voiceActivity.value) ?? VOICE_METER_ACTIVITIES[0];
    try { window.localStorage.setItem(VOICE_METER_ACTIVITY_KEY, activity.key); } catch {}
    segmentActiveVoiceMeter(activity);
    const matchingLevel = { "teacher-led": "partner", independent: "whisper", collaborative: "team" }[activity.key];
    const result = voiceMeter.setLevel(matchingLevel);
    document.querySelectorAll("[data-voice-meter-target]").forEach((select) => { select.value = result.level.key; });
    document.querySelectorAll("[data-large-voice-level-label]").forEach((label) => { label.textContent = `${result.level.icon} ${result.level.label}`; });
    document.querySelectorAll("[data-voice-meter]").forEach((meter) => { meter.style.setProperty("--voice-threshold", `${activity.target}%`); });
    const status = document.querySelector("[data-voice-meter-status]");
    if (status) status.textContent = `${activity.label} selected. The louder-than-expected threshold is set automatically.`;
    return;
  }
  const voiceStarGoal = event.target.closest("[data-voice-star-goal]");
  if (voiceStarGoal) {
    const percentage = Math.max(50, Math.min(100, Math.round(Number(voiceStarGoal.value) || 80)));
    try { window.localStorage.setItem(VOICE_METER_STAR_GOAL_KEY, String(percentage)); } catch {}
    refreshCurrentClassPlan();
    return;
  }
  const voiceWeeklyStarGoal = event.target.closest("[data-voice-weekly-star-goal]");
  if (voiceWeeklyStarGoal) {
    const days = Math.max(1, Math.min(5, Math.round(Number(voiceWeeklyStarGoal.value) || 3)));
    try { window.localStorage.setItem(VOICE_METER_WEEKLY_STAR_GOAL_KEY, String(days)); } catch {}
    refreshCurrentClassPlan();
    return;
  }
  const voiceDisplayMode = event.target.closest("[data-voice-meter-display-mode]");
  if (voiceDisplayMode) {
    const mode = voiceDisplayMode.value === "prediction" ? "prediction" : "basic";
    try { window.localStorage.setItem(VOICE_METER_DISPLAY_MODE_KEY, mode); } catch {}
    document.querySelectorAll("[data-voice-display-mode]").forEach((element) => { element.dataset.voiceDisplayMode = mode; });
    document.querySelectorAll("[data-voice-meter-display-mode]").forEach((select) => { select.value = mode; });
    return;
  }
  const reflectionActivity = event.target.closest('[data-form="weekly-reflection"] [name="activityChoice"]');
  if (reflectionActivity) {
    const form = reflectionActivity.closest("form");
    const other = form?.querySelector("[data-reflection-other-activity]");
    const input = other?.querySelector("input");
    const usesOther = reflectionActivity.value === "__other__";
    if (other) other.hidden = !usesOther;
    if (input) {
      input.required = usesOther;
      if (usesOther) input.focus();
      else input.value = "";
    }
    return;
  }
  const captainWeekSetting = event.target.closest('[data-form="captains-log-week-plan"] [name^="enabled-"], [data-form="captains-log-week-plan"] [name^="assignment-"], [data-captains-log-required]');
  if (captainWeekSetting) {
    const form = captainWeekSetting.closest("form");
    const enabledRows = [...form.querySelectorAll("[data-captains-log-day]")].filter((row) => row.querySelector('[name^="enabled-"]')?.checked);
    const assigned = enabledRows.filter((row) => row.querySelector('[name^="assignment-"]')?.value !== "Daily student choice").length;
    const required = Number(form.elements.required?.value || 0);
    const summary = form.querySelector("[data-captains-log-summary]");
    if (summary) summary.innerHTML = `<strong>${required} required · ${enabledRows.length} prompts available</strong><span>${assigned} assigned to specific days · ${enabledRows.length - assigned} student choices</span>${required > enabledRows.length ? `<em>Add ${required - enabledRows.length} more prompt${required - enabledRows.length === 1 ? "" : "s"} or lower the weekly goal.</em>` : required < assigned ? `<em>Raise the weekly goal to at least ${assigned}, or change an assigned prompt to Student Choice.</em>` : ""}`;
    return;
  }
  const captainPromptChoice = event.target.closest('[data-form="captains-log-plan"] [name="promptId"]');
  if (captainPromptChoice) {
    const form = captainPromptChoice.closest("form");
    const prompt = [...CAPTAINS_LOG_PRESET_PROMPTS, ...weeklyReflections.captainLogLibrary()].find((item) => item.id === captainPromptChoice.value);
    if (prompt) {
      form.elements.prompt.value = prompt.prompt;
      if (prompt.week) form.elements.week.value = String(prompt.week);
    } else {
      form.elements.prompt.value = "";
      form.elements.prompt.focus();
    }
    return;
  }
  const captainDayPromptChoice = event.target.closest("[data-captains-log-prompt-choice]");
  if (captainDayPromptChoice) {
    const row = captainDayPromptChoice.closest("[data-captains-log-day]");
    const prompt = [...CAPTAINS_LOG_PRESET_PROMPTS, ...weeklyReflections.captainLogLibrary()].find((item) => item.id === captainDayPromptChoice.value);
    const input = row?.querySelector(`[name="prompt-${row.dataset.captainsLogDay}"]`);
    const customRow = row?.querySelector("[data-captains-log-custom-row]");
    if (input) input.value = prompt?.prompt ?? "";
    if (customRow) customRow.hidden = Boolean(prompt);
    if (!prompt) input?.focus();
    return;
  }
  const captainEditorWeek = event.target.matches?.("select[data-captains-log-editor-week]") ? event.target : null;
  if (captainEditorWeek) {
    const state = session.read(), classId = currentTeacherClass(state.teacherId)?.id;
    setCaptainLogEditorWeek(classId, Number(captainEditorWeek.value));
    render();
    return;
  }
  const pathGroup = event.target.closest("[data-side-path-group]");
  if (pathGroup) {
    const all = pathGroup.querySelector("[data-side-path-all]");
    const choices = [...pathGroup.querySelectorAll('[name="sidePathActivity"]')];
    if (event.target === all) choices.forEach((input) => { input.checked = all.checked; });
    const selected = choices.filter((input) => input.checked).length;
    all.checked = selected === choices.length;
    all.indeterminate = selected > 0 && selected < choices.length;
    pathGroup.querySelector("[data-side-path-count]").textContent = `${selected} / ${choices.length} selected`;
    if (event.target.matches("[data-side-path-preview-select]")) {
      const path = SIDE_PATH_CATALOG.find(({ id }) => id === pathGroup.dataset.sidePathGroup);
      const activity = path?.activities.find(([id]) => id === event.target.value);
      const preview = pathGroup.querySelector("[data-side-path-preview]");
      preview.hidden = !activity;
      if (activity) preview.innerHTML = sidePathActivityPreview(path, activity);
      else preview.replaceChildren();
    }
    return;
  }
  if (event.target.matches('[data-form="activity-direction"] select[name="resourceType"], [data-class-resource-type]') &&
      ["side-path", "Side Path"].includes(event.target.value) && document.getElementById("teacher-side-paths")) {
    openTeacherSidePaths();
    return;
  }
  const resourceType = event.target.closest("[data-class-resource-type]");
  if (resourceType) {
    const form = resourceType.closest('[data-form="class-resource"]');
    const defaults = resourceType.value === "Builder"
      ? { title: "STEM Builder", url: "../index.html" }
      : resourceType.value === "Workshop"
        ? { title: "STEM Workshop", url: "http://192.168.1.252:8000" }
        : null;
    if (defaults && form) {
      form.elements.title.value = defaults.title;
      form.elements.url.value = defaults.url;
    }
    const picker = form?.querySelector("[data-resource-picker]");
    const missionPicker = picker?.querySelector("[data-resource-picker-mission]");
    const sidePathPicker = picker?.querySelector("[data-resource-picker-side-path]");
    const webpagePicker = picker?.querySelector("[data-resource-picker-webpage]");
    if (picker) {
      picker.hidden = !["Mission Activity", "Side Path", "Webpage"].includes(resourceType.value);
      picker.dataset.pickerMode = resourceType.value === "Side Path" ? "side-path" : resourceType.value === "Webpage" ? "webpage" : "mission";
    }
    if (missionPicker) missionPicker.hidden = resourceType.value !== "Mission Activity";
    if (sidePathPicker) sidePathPicker.hidden = resourceType.value !== "Side Path";
    if (webpagePicker) webpagePicker.hidden = resourceType.value !== "Webpage";
    return;
  }
  const currentClass = event.target.closest("[data-current-teacher-class]");
  if (currentClass) {
    const state = session.read();
    const classId = currentClass.value;
    const previousId = currentTeacherClass(state.teacherId)?.id;
    if (classId === previousId || !teacherClassOptions(state.teacherId).some((item) => item.id === classId)) return;
    preserveCurrentClassSetup(previousId);
    classSetupProfiles.select(classId);
    if (productionIdentityConfig.enabled && state.teacherId !== "teacher-preview-1") {
      window.sessionStorage.setItem(PRODUCTION_CURRENT_CLASS_KEY, classId);
      void loadLessonStepsFromService(state).then(() => {
        if (currentTeacherClass(session.read().teacherId)?.id === classId) render();
      });
    }
    activateClassSetup(classId);
    render();
    return;
  }
  const allClasses = event.target.closest("[data-class-setup-all]");
  if (allClasses) {
    allClasses.closest(".platform-class-setup-sharing")?.querySelectorAll("[data-class-setup-target]").forEach((input) => { input.checked = allClasses.checked; });
    return;
  }
  if (event.target.closest("[data-memo-format]")) {
    memoTypingFormat = {
      color: document.querySelector('[data-memo-format="color"]')?.value ?? "white",
      size: document.querySelector('[data-memo-format="size"]')?.value ?? "extra-large",
      style: document.querySelector('[data-memo-format="style"]')?.value ?? "bold",
    };
    const status = document.querySelector("[data-teacher-memo-status]");
    if (status) status.textContent = `New typing will use ${memoTypingFormat.color.replaceAll("-", " ")}, ${memoTypingFormat.size.replaceAll("-", " ")}, ${memoTypingFormat.style.replaceAll("-", " ")}. Highlight existing text and choose Apply to change it.`;
    return;
  }
  const memoImage = event.target.closest("[data-memo-image-file]")?.files?.[0];
  if (memoImage) {
    const status = document.querySelector("[data-teacher-memo-status]");
    if (!String(memoImage.type).startsWith("image/") || memoImage.size > 500 * 1024) {
      if (status) status.textContent = "Choose an image no larger than 500 KB.";
      return;
    }
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      const hidden = document.querySelector('[name="memoImage"]');
      if (hidden) hidden.value = String(reader.result ?? "");
      if (status) status.textContent = "Image ready. Save the memo to keep it.";
    }, { once: true });
    reader.readAsDataURL(memoImage);
    return;
  }
  const liveEvidenceFilter = event.target.closest("[data-live-evidence-filter]");
  if (liveEvidenceFilter) {
    teacherLiveEvidenceFilters = { ...teacherLiveEvidenceFilters, [liveEvidenceFilter.dataset.liveEvidenceFilter]: liveEvidenceFilter.value };
    const visible = teacherLiveEvidence.filter((item) => Object.entries(teacherLiveEvidenceFilters).every(([field, value]) => value === "All" || item[field] === value));
    teacherLiveEvidenceSelection = visible[0]?.id || "";
    if (teacherLiveEvidencePreviewUrl) URL.revokeObjectURL(teacherLiveEvidencePreviewUrl);
    teacherLiveEvidencePreviewUrl = "";
    renderTeacherLiveEvidence();
    return;
  }
  const teacherFilter = event.target.closest("[data-teacher-evidence-filter]");
  if (teacherFilter) {
    teacherEvidenceFilter = teacherFilter.value;
    const visible = teacherEvidenceFilter === "All" ? PILOT_TEACHER_EVIDENCE : PILOT_TEACHER_EVIDENCE.filter((item) => item.type === teacherEvidenceFilter);
    teacherEvidenceSelection = visible[0]?.id ?? "";
    renderTeacherEvidenceReview();
    return;
  }
  const evidenceInput = event.target.closest("[data-evidence-file]");
  if (evidenceInput) {
    const [file] = evidenceInput.files;
    evidenceInput.value = "";
    if (file && !evidenceSaving && !evidenceInput.closest('[aria-disabled="true"]')) {
      stageEvidenceFile(file, evidenceInput.closest(".platform-evidence-capture") ? evidenceDraft?.type : undefined);
    }
    return;
  }
  handleTodaysMissionEdit(event);
});

root.addEventListener("beforeinput", (event) => {
  const editor = event.target.closest("[data-teacher-memo-editor]");
  if (!editor || !memoTypingFormat || event.inputType !== "insertText" || !event.data) return;
  const selection = window.getSelection();
  if (!selection?.rangeCount) return;
  const range = selection.getRangeAt(0);
  if (!editor.contains(range.commonAncestorContainer)) return;
  event.preventDefault();
  if (editor.innerText.length >= TEACHER_MEMO_MAX_CHARACTERS && range.collapsed) return;
  range.deleteContents();
  const span = document.createElement("span");
  span.dataset.memoColor = memoTypingFormat.color;
  span.dataset.memoSize = memoTypingFormat.size;
  span.dataset.memoStyle = memoTypingFormat.style;
  memoFormatRevision += 1;
  span.dataset.memoPriority = String(memoFormatRevision);
  span.textContent = event.data;
  range.insertNode(span);
  range.setStartAfter(span);
  range.collapse(true);
  selection.removeAllRanges();
  selection.addRange(range);
  const hidden = document.querySelector("[data-teacher-memo]");
  if (hidden) hidden.value = editor.innerText.slice(0, TEACHER_MEMO_MAX_CHARACTERS);
  const count = document.querySelector("[data-teacher-memo-count]");
  if (count) count.textContent = String(hidden?.value.length ?? 0);
  const status = document.querySelector("[data-teacher-memo-status]");
  if (status) {
    status.dataset.state = "unsaved";
    status.textContent = "Unsaved changes. Save before refreshing or opening Student Display.";
  }
});

root.addEventListener("input", (event) => {
  if (event.target.closest?.("[data-do-now-editor]")) { const editor = event.target.closest("[data-do-now-editor]"); const range = event.target.matches('input[type="range"]') ? event.target : null; if (range) range.nextElementSibling && (range.nextElementSibling.textContent = `${range.value} px`); updateDoNowDraftFromEditor(editor); return; }
  const pixelSpeed = event.target.closest("[data-pixel-speed]");
  if (pixelSpeed) { const output = document.querySelector("[data-pixel-speed-output]"); if (output) output.textContent = `${(Number(pixelSpeed.value) / 1000).toFixed(1)} sec`; startPixelStudioPreview(); return; }
  const pixelColor = event.target.closest("[data-pixel-color]");
  if (pixelColor) { pixelColor.dispatchEvent(new Event("change", { bubbles: true })); return; }
  const voiceSensitivity = event.target.closest("[data-voice-sensitivity]");
  if (voiceSensitivity) {
    const sensitivity = voiceMeter.setSensitivity(voiceSensitivity.value);
    document.querySelectorAll("[data-voice-sensitivity]").forEach((input) => { input.value = String(sensitivity); });
    document.querySelectorAll("[data-voice-sensitivity-value]").forEach((output) => { output.textContent = `${sensitivity}%`; });
    const status = document.querySelector("[data-voice-meter-status]");
    if (status) status.textContent = sensitivity === 100 ? "Sensitivity is set to normal." : sensitivity < 100 ? "Sensitivity reduced for a louder room or microphone." : "Sensitivity increased for a quieter room or microphone.";
    return;
  }
  const quickGoal = event.target.closest('[name="todayGoal"]');
  if (quickGoal) {
    const goals = quickGoal.closest("[data-quick-goals]");
    if (goals) goals.dataset.goalsMode = "custom";
    return;
  }
  const webpageSearch = event.target.closest("[data-webpage-search]");
  if (webpageSearch) {
    const picker = webpageSearch.closest("[data-resource-picker-webpage]");
    const category = picker?.querySelector("[data-webpage-category]")?.value ?? "all";
    const query = webpageSearch.value.trim().toLowerCase();
    let visible = 0;
    picker?.querySelectorAll("[data-webpage-catalog-item]").forEach((item) => {
      const matches = (!query || item.dataset.webpageSearchValue.includes(query)) && (category === "all" || item.dataset.webpageCategoryValue === category);
      item.hidden = !matches;
      if (matches) visible += 1;
    });
    const empty = picker?.querySelector("[data-webpage-empty]");
    if (empty) empty.hidden = visible > 0;
    return;
  }
  const whiteboardTitle = event.target.closest("[data-whiteboard-title]");
  if (whiteboardTitle) {
    whiteboardDrawingTitle = whiteboardTitle.value.trim() || "Workshop Drawing";
    renderWhiteboardObjects();
    return;
  }
  const whiteboardZoomControl = event.target.closest("[data-whiteboard-zoom]");
  if (whiteboardZoomControl) {
    whiteboardZoom = Math.min(300, Math.max(50, Number(whiteboardZoomControl.value) || 100));
    applyWhiteboardZoom(); saveWhiteboard(); setWhiteboardStatus(`Zoom set to ${whiteboardZoom}%.`);
    return;
  }
  const whiteboardSize = event.target.closest("[data-whiteboard-size]");
  if (whiteboardSize) {
    const output = document.querySelector("[data-whiteboard-size-output]");
    if (output) output.textContent = whiteboardSize.value;
    return;
  }
  const whiteboardColor = event.target.closest("[data-whiteboard-color]");
  if (whiteboardColor) {
    const chip = document.querySelector("[data-whiteboard-color-chip]");
    const paintCan = document.querySelector("[data-whiteboard-paint-can-icon]");
    if (chip) chip.style.setProperty("--whiteboard-selected-color", whiteboardColor.value);
    if (paintCan) paintCan.style.setProperty("--whiteboard-selected-color", whiteboardColor.value);
    return;
  }
  const whiteboardLineSize = event.target.closest("[data-whiteboard-line-size]");
  if (whiteboardLineSize) {
    const size = document.querySelector("[data-whiteboard-size]");
    const output = document.querySelector("[data-whiteboard-line-size-output]");
    if (size) { size.value = whiteboardLineSize.value; size.dispatchEvent(new Event("input", { bubbles: true })); }
    if (output) output.textContent = whiteboardLineSize.value;
    return;
  }
  const whiteboardEraserSize = event.target.closest("[data-whiteboard-eraser-size]");
  if (whiteboardEraserSize) {
    const output = document.querySelector("[data-whiteboard-eraser-size-output]");
    if (output) output.textContent = whiteboardEraserSize.value;
    return;
  }
  const whiteboard3DDepth = event.target.closest("[data-whiteboard-3d-depth]");
  if (whiteboard3DDepth) {
    const depth = Number(whiteboard3DDepth.value);
    const output = document.querySelector("[data-whiteboard-3d-depth-output]");
    if (output) output.textContent = String(depth);
    const selected = whiteboardObjects.find((object) => object.id === whiteboardSelectedObjectId);
    if (selected?.original2DType) { selected.depth = depth; renderWhiteboardObjects(); saveWhiteboard(); setWhiteboardStatus(`3D thickness set to ${depth}.`); }
    return;
  }
  const scheduleDuration = event.target.closest('form[data-form="class-timer-schedule"] [name="durationMinutes"]');
  if (scheduleDuration) {
    const form = scheduleDuration.closest("form");
    const duration = Number(scheduleDuration.value);
    recommendedTimerPhases(duration).forEach((phase) => {
      const input = form?.querySelector(`[data-phase-start="${phase.key}"]`);
      if (input) { input.value = String(phase.startMinute); input.max = String(Math.max(0, duration - 1)); }
    });
    if (Number.isInteger(duration) && duration >= MIN_LESSON_MINUTES && duration <= MAX_LESSON_MINUTES) {
      const currentSchedule = classTimerSchedule.read();
      const saved = classTimerSchedule.save({ ...currentSchedule, durationMinutes: duration, phases: recommendedTimerPhases(duration) });
      if (saved.ok) {
        preserveCurrentClassSetup(currentTeacherClass(session.read().teacherId)?.id);
        const status = form?.querySelector("[data-class-timer-schedule-status]");
        if (status) status.textContent = `Class duration saved automatically at ${duration} minutes.`;
      }
    }
    if (Number.isInteger(duration) && duration >= MIN_LESSON_MINUTES && duration <= MAX_LESSON_MINUTES && lessonTimer.read().status === LESSON_TIMER_STATES.READY) {
      lessonTimer.setDuration(duration);
      syncLessonTimerPresentation();
    }
    return;
  }
  const reflection = event.target.closest("[data-evidence-reflection]");
  if (reflection && evidenceDraft) {
    evidenceDraft.detail = reflection.value;
    const preview = document.querySelector("[data-evidence-preview]");
    if (preview) preview.innerHTML = `<p>${escapeHtml(reflection.value || "Your preview will appear here before anything is saved.")}</p>`;
    return;
  }
  if (handleTodaysMissionEdit(event)) return;
  const editor = event.target.closest("[data-teacher-memo-editor]");
  const field = editor ? document.querySelector("[data-teacher-memo]") : event.target.closest("[data-teacher-memo]");
  if (!field) return;
  if (editor) field.value = editor.innerText.slice(0, TEACHER_MEMO_MAX_CHARACTERS);
  const count = document.querySelector("[data-teacher-memo-count]");
  const error = document.querySelector("[data-teacher-memo-error]");
  const status = document.querySelector("[data-teacher-memo-status]");
  if (count) count.textContent = String(field.value.length);
  if (error) {
    error.textContent = "";
    error.hidden = true;
  }
  if (status) {
    const savedText = teacherMemo.read().text;
    const hasUnsavedChanges = field.value.trim() !== savedText;
    status.dataset.state = hasUnsavedChanges ? "unsaved" : (savedText ? "saved" : "empty");
    status.textContent = hasUnsavedChanges
      ? "Unsaved changes. Save before refreshing or opening Student Display."
      : (savedText ? "Saved for refresh and Student Display." : "No memo saved yet.");
  }
});
window.addEventListener("hashchange", () => {
  stopVoiceMeter();
  render();
});
window.addEventListener("storage", (event) => {
  if (event.key === CLASSROOM_BOB_DAILY_MENU_KEY || event.key === CLASSROOM_BOB_DISPLAY_KEY) {
    applyClassroomBobDisplay();
    return;
  }
  if (![CLASS_RESOURCE_STORAGE_KEY, ACTIVITY_DIRECTIONS_STORAGE_KEY, WEEKLY_REFLECTION_STORAGE_KEY].includes(event.key)) return;
  const state = session.read();
  if (currentRoute() === ROUTES.STUDENT_DASHBOARD && state.role === PLATFORM_ROLES.STUDENT) render();
  if (currentRoute() === ROUTES.TEACHER_DASHBOARD && state.role === PLATFORM_ROLES.TEACHER) {
    const classId = currentTeacherClass(state.teacherId)?.id;
    const region = document.querySelector("[data-class-resource-teacher]");
    if (classId && region) region.outerHTML = classResourceTeacherMarkup(classId);
    const directionsRegion = document.querySelector("[data-activity-directions-teacher]");
    if (classId && directionsRegion) directionsRegion.outerHTML = activityDirectionsTeacherMarkup(classId);
  }
});
window.addEventListener("resize", () => window.requestAnimationFrame(fitStudentMemoPresentation));
document.addEventListener("selectionchange", () => {
  const selection = window.getSelection();
  const editor = document.querySelector("[data-teacher-memo-editor]");
  if (!editor || !selection?.rangeCount || selection.isCollapsed) return;
  const range = selection.getRangeAt(0);
  if (editor.contains(range.commonAncestorContainer)) memoSelectionRange = range.cloneRange();
});
installSidePathNavigation(document);

document.addEventListener("focusin", (event) => {
  const row = event.target.closest?.("[data-mission-evidence-row]");
  if (row?.getAttribute("aria-expanded") === "false") row.click();
});

document.addEventListener("keydown", (event) => {
  if (!event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey &&
      ["ArrowUp", "ArrowDown"].includes(event.key)) {
    const item = event.target.closest?.(".platform-mission-work-list > li");
    if (!event.target.closest?.("[data-mission-video]") && item?.querySelector("[data-mission-evidence-row]")) {
      event.preventDefault();
      const next = event.key === "ArrowDown" ? item.nextElementSibling : item.previousElementSibling;
      next?.querySelector("[data-mission-evidence-row]")?.focus();
      return;
    }
  }
  const openWhiteboard = document.querySelector("#platform-classroom-whiteboard:not([hidden])");
  const typingTarget = event.target instanceof Element && event.target.closest("textarea, [contenteditable='true'], input:not([type='button']):not([type='range']):not([type='color'])");
  const shortcutKey = (event.ctrlKey || event.metaKey) && !event.altKey ? event.key.toLowerCase() : "";
  if (openWhiteboard && !typingTarget && ["b", "i", "u"].includes(shortcutKey)) {
    event.preventDefault(); formatSelectedWhiteboardText({ b: "bold", i: "italic", u: "underline" }[shortcutKey]); return;
  }
  if (openWhiteboard && !typingTarget && ["c", "x", "d"].includes(shortcutKey)) {
    event.preventDefault();
    if (shortcutKey === "c") {
      const selected = whiteboardObjects.find((object) => object.id === whiteboardSelectedObjectId);
      if (!selected) { setWhiteboardStatus("Select a whiteboard object before copying it."); return; }
      whiteboardClipboard = structuredClone(serializableWhiteboardObjects().find((object) => object.id === selected.id));
      if (selected.type === "image") void copySelectedWhiteboardObjectAsImage(); else setWhiteboardStatus("Selected object copied. Press Ctrl+V or Command+V to paste it."); return;
    }
    if (shortcutKey === "x") { cutSelectedWhiteboardObject(); return; }
    if (shortcutKey === "d") { duplicateSelectedWhiteboardObject(); return; }
  }
  if (openWhiteboard && !typingTarget && !event.target.closest?.("[data-whiteboard-slide-card]") &&
      (event.key === "Backspace" || event.key === "Delete")) {
    if (!whiteboardSelectedObjectId) return;
    event.preventDefault(); deleteSelectedWhiteboardObject(); return;
  }
  if (event.key !== "Escape") return;
  const whiteboard = document.querySelector("#platform-classroom-whiteboard:not([hidden])");
  if (whiteboard) {
    event.preventDefault();
    const keyboardHelp = whiteboard.querySelector("[data-whiteboard-keyboard-help]:not([hidden])");
    const contextMenu = whiteboard.querySelector("[data-whiteboard-context-menu]:not([hidden])");
    const confirmation = whiteboard.querySelector("[data-whiteboard-clear-confirmation]:not([hidden])");
    const lassoConfirmation = whiteboard.querySelector("[data-whiteboard-lasso-confirmation]:not([hidden])");
    const pixelDialog = whiteboard.querySelector("[data-pixel-studio]:not([hidden])");
    const dimensionQuestion = whiteboard.querySelector("[data-whiteboard-dimension-question]:not([hidden])");
    if (pixelDialog) { pixelDialog.hidden = true; window.clearInterval(pixelStudioPreviewTimer); setWhiteboardStatus("Pixel Studio closed. Your frames are kept while this whiteboard is open."); }
    else if (keyboardHelp) keyboardHelp.hidden = true;
    else if (contextMenu) contextMenu.hidden = true;
    else if (lassoConfirmation) { clearWhiteboardLassoChoice(); setWhiteboardStatus("Cutout canceled. The board was not changed."); }
    else if (dimensionQuestion) { dimensionQuestion.hidden = true; whiteboardPendingDimension = null; renderWhiteboardObjects(); setWhiteboardStatus("CAD measurement canceled."); }
    else if (confirmation) confirmation.hidden = true;
    else if (whiteboard.dataset.presentation === "true") {
      whiteboard.dataset.presentation = "false";
      const exit = whiteboard.querySelector('[data-action="whiteboard-exit-presentation"]');
      if (exit) exit.hidden = true;
      whiteboard.focus();
    }
    else {
      whiteboard.hidden = true;
      whiteboardDisplayTrigger?.focus();
      whiteboardDisplayTrigger = null;
    }
    return;
  }
  const voiceDisplay = document.querySelector("#platform-large-voice-meter-display:not([hidden])");
  if (voiceDisplay) {
    event.preventDefault();
    voiceDisplay.hidden = true;
    voiceMeterDisplayTrigger?.focus();
    voiceMeterDisplayTrigger = null;
    return;
  }
  const missionConfirmation = document.querySelector("[data-todays-mission-confirmation]:not([hidden])");
  if (missionConfirmation) {
    event.preventDefault();
    closeTodaysMissionClearConfirmation();
    return;
  }
  const display = document.querySelector("#platform-student-timer-display:not([hidden])");
  if (!display) return;
  storeLessonTimerDisplayOpen(false);
  display.hidden = true;
  const focusTarget = lessonTimerDisplayTrigger?.isConnected
    ? lessonTimerDisplayTrigger
    : document.querySelector('[data-action="open-timer-display"]');
  lessonTimerDisplayTrigger = null;
  focusTarget?.focus();
});
// Record a dashboard launch while letting the browser open the original link.
for (const eventName of ["click", "auxclick"]) {
  document.addEventListener(eventName, (event) => {
    const assignment = event.target.closest?.("[data-open-google-assignment]");
    if (!assignment || event.defaultPrevented || event.button !== (eventName === "click" ? 0 : 1)) return;
    const url = googleAssignmentUrl(assignment.href);
    if (url) void classroomLesson.saveWorkspace({ kind: "open-google-assignment", url });
  });
}
document.addEventListener("toggle", (event) => {
  const panel = event.target;
  if (panel.matches?.("[data-lesson-assignment-type][open]") && panel.querySelector("select").options.length === 1) {
    panel.querySelector('[data-action="load-lesson-assignment-options"]').click();
  }
}, true);
document.addEventListener("toggle", (event) => {
  const panel = event.target;
  if (!panel.matches?.("[data-teacher-google-assignments][open]")) return;
  const rosterLoaded = googleAssignmentImports.has(panel);
  panel.querySelector(rosterLoaded
    ? '[data-action="refresh-google-assignment-activity"]'
    : '[data-action="load-google-assignments"]').click();
}, true);
document.addEventListener("change", (event) => {
  if (!event.target.matches?.('[data-form="attach-lesson-assignment"] select[name="assignment"]')) return;
  if (event.target.value && event.target.form.elements.classroomUrl) event.target.form.elements.classroomUrl.value = "";
});
document.addEventListener("change", (event) => {
  const select = event.target;
  if (!select.matches?.("[data-drive-match]")) return;
  const state = googleAssignmentImports.get(select.closest("[data-teacher-google-assignments]"));
  if (state?.parsed?.rows) syncDriveAssignmentReview(select.form, state.parsed);
});
document.addEventListener("paste", (event) => {
  const target = event.target;
  if (target.matches?.('[data-form="import-google-assignments"] textarea') && event.clipboardData) {
    const plain = event.clipboardData.getData("text/plain");
    const html = event.clipboardData.getData("text/html");
    if (html && html.length <= 1000000) {
      const clipboard = document.createElement("template");
      clipboard.innerHTML = html;
      const links = [...clipboard.content.querySelectorAll("a[href]")].map((anchor) => ({
        name: anchor.textContent.trim(), url: anchor.getAttribute("href"),
      })).filter(({ name, url }) => name && /^https:\/\/(?:docs|drive)\.google\.com\//.test(url));
      const paste = driveAssignmentPasteText(plain, links);
      if (paste !== plain) {
        event.preventDefault();
        target.setRangeText(paste, target.selectionStart, target.selectionEnd, "end");
      }
    }
    return;
  }
  const doNowEditor = document.querySelector("[data-do-now-editor]");
  if (doNowEditor && !(event.target instanceof Element && event.target.closest("textarea, input, [contenteditable='true']"))) {
    const imageItem = [...(event.clipboardData?.items || [])].find((item) => item.type.startsWith("image/"));
    const imageFile = imageItem?.getAsFile();
    if (imageFile) { event.preventDefault(); const reader = new FileReader(); reader.addEventListener("load", () => { doNowDraft.image = String(reader.result); openDoNowEditor(doNowDraft); }, { once: true }); reader.readAsDataURL(imageFile); return; }
  }
  const openWhiteboard = document.querySelector("#platform-classroom-whiteboard:not([hidden])");
  const openPixelStudio = document.querySelector("[data-pixel-studio]:not([hidden])");
  if (openPixelStudio) {
    const gifItem = [...(event.clipboardData?.items || [])].find((item) => item.type === "image/gif");
    const gifFile = gifItem?.getAsFile();
    if (gifFile) { event.preventDefault(); void importPixelGif(gifFile); return; }
    const htmlUrl = gifUrlFromClipboardText(event.clipboardData?.getData("text/html"), true), textUrl = gifUrlFromClipboardText(event.clipboardData?.getData("text/plain"));
    if (htmlUrl || textUrl) { event.preventDefault(); void importPixelGifUrl(htmlUrl || textUrl); return; }
    const stillImage = [...(event.clipboardData?.items || [])].some((item) => item.type.startsWith("image/"));
    if (stillImage) { event.preventDefault(); setWhiteboardStatus("The website copied only one still frame. Copy the GIF image address, or download and upload the GIF."); return; }
  }
  const typingTarget = event.target instanceof Element && event.target.closest("textarea, [contenteditable='true'], input");
  const vault = document.querySelector('[data-evidence-foundation]:not([aria-disabled="true"])');
  if (vault && !openWhiteboard && !typingTarget && !evidenceSaving) {
    const image = [...(event.clipboardData?.files || [])].find((file) => file.type.startsWith("image/"))
      || [...(event.clipboardData?.items || [])].find((item) => item.kind === "file" && item.type.startsWith("image/"))?.getAsFile();
    if (image) {
      event.preventDefault();
      stageEvidenceFile(image, EVIDENCE_TYPES.SCREENSHOT);
      document.querySelector("#evidence-capture-title")?.scrollIntoView({ block: "nearest" });
      return;
    }
  }
  if (!openWhiteboard || typingTarget) return;
  const imageItem = [...(event.clipboardData?.items || [])].find((item) => item.type.startsWith("image/"));
  const blob = imageItem?.getAsFile();
  if (blob) { event.preventDefault(); addClipboardImageToWhiteboard(blob); return; }
  if (whiteboardClipboard) { event.preventDefault(); pasteWhiteboardClipboard(); }
});
window.addEventListener("pagehide", releaseEvidenceCamera);

async function startPlatform() {
  if (productionIdentityConfig.enabled) {
    const result = await productionIdentity.session();
    if (result.ok && result.value.teacher?.id) {
      session.signInTeacher(result.value.teacher.id);
      const classrooms = await productionIdentity.listClassrooms();
      if (classrooms.ok) setProductionTeacherClasses(classrooms.value.classrooms);
    }
    else if (result.ok && result.value.student?.id && result.value.student?.classId) session.signInStudent(result.value.student.classId, result.value.student.id);
    else if (result.ok) session.signOut();
    if (result.ok && (result.value.teacher?.id || result.value.student?.id)) await loadLessonStepsFromService(session.read());
    if (result.ok && result.value.student?.id) void syncMissionWork(session.read());
  }
  render();
  enterStandaloneClassroomDisplayMode();
  if (floatingBobRoamingInterval === null) scheduleNextBobMove();
}

async function refreshStudentMissionWorkspace() {
  const state = session.read();
  if (!productionIdentityConfig.enabled || state.role !== PLATFORM_ROLES.STUDENT ||
      state.studentId === "student-preview-1" || currentRoute() !== ROUTES.STUDENT_DASHBOARD) return;
  const before = JSON.stringify(missionSettings(state.classId));
  await syncMissionWork(state);
  await loadMissionWorkspace(state.classId, state);
  const active = session.read();
  if (active.studentId === state.studentId && active.classId === state.classId &&
      !evidenceDraft && !document.querySelector('[data-form="weekly-reflection"]:focus-within') &&
      before !== JSON.stringify(missionSettings(state.classId))) render();
}

window.addEventListener("focus", refreshStudentMissionWorkspace);
window.addEventListener("online", refreshStudentMissionWorkspace);
void startPlatform();
function captainLogEditorWeek(classId) {
  try { return Math.max(1, Math.min(7, Number(JSON.parse(window.localStorage.getItem(CAPTAINS_LOG_EDITOR_WEEK_KEY) || "{}")[classId] ?? weeklyReflections.activeCaptainLogWeek(classId)))); }
  catch { return weeklyReflections.activeCaptainLogWeek(classId); }
}

function setCaptainLogEditorWeek(classId, week) {
  try { const all = JSON.parse(window.localStorage.getItem(CAPTAINS_LOG_EDITOR_WEEK_KEY) || "{}"); all[classId] = Number(week); window.localStorage.setItem(CAPTAINS_LOG_EDITOR_WEEK_KEY, JSON.stringify(all)); }
  catch {}
}
