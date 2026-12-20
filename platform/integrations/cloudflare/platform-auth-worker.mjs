import { whiteboardBackgroundMedia } from "./whiteboard-background-media.mjs";
import { studentEvidenceMedia } from "./student-evidence-media.mjs";
import { classroomMissionWorkspace } from "./classroom-mission-workspace.mjs";
import { createPlatformAuthD1Repository, PLATFORM_SESSION_COOKIE } from "./platform-auth-d1-repository.mjs";
import { evaluatePlatformAuditPolicy } from "./platform-audit-policy.mjs";
import { evaluateAuditRetentionHealth } from "./audit-retention-health.mjs";

const SESSION_PATH = "/internal/evidence/v1/session";
const ASSIGNMENT_PREVIEW_PATH = "/internal/evidence/v1/authorize-assignment-preview";
const CLASS_PATH = "/internal/evidence/v1/authorize-class";
const TEACHER_SESSION_PATH = "/internal/identity/v1/teacher-session";
const STUDENT_ROSTER_PATH = "/internal/identity/v1/student-roster";
const STUDENT_SESSION_PATH = "/internal/identity/v1/student-session";
const STUDENT_PICTURE_PATH = "/internal/identity/v1/student-picture";
const REVOKE_SESSION_PATH = "/internal/identity/v1/revoke-session";
const CLASSROOMS_PATH = "/internal/classroom/v1/classrooms";
const STUDENT_RECOVERY_PATH = "/internal/classroom/v1/student-recovery";
const STUDENT_BOB_NAME_PATH = "/internal/classroom/v1/student-bob-name";
const CLASS_ROSTER_PATH = "/internal/classroom/v1/roster";
const MISSION_WORKSPACE_PATH = "/internal/classroom/v1/mission-workspace";
const EVIDENCE_MEDIA_PATH = "/internal/classroom/v1/evidence-media";
const LESSON_STEPS_PATH = "/internal/classroom/v1/lesson-steps";
const AUDIT_RETENTION_STATUS_PATH = "/internal/operations/v1/audit-retention";
const MAX_BODY_BYTES = 32768;

function json(status, body) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" } });
}

function sessionToken(request) {
  const matches = String(request.headers.get("cookie") || "").split(";").map((part) => part.trim()).filter((part) => part.startsWith(`${PLATFORM_SESSION_COOKIE}=`));
  if (matches.length !== 1) return null;
  const token = matches[0].slice(PLATFORM_SESSION_COOKIE.length + 1);
  return token.length >= 32 && token.length <= 200 ? token : null;
}

async function body(request, limit = MAX_BODY_BYTES) {
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > limit) throw Object.assign(new Error("request-too-large"), { status: 413 });
  const text = await request.text();
  if (text.length > limit) throw Object.assign(new Error("request-too-large"), { status: 413 });
  try { return JSON.parse(text || "{}"); } catch { throw Object.assign(new Error("invalid-json"), { status: 400 }); }
}

export function createPlatformAuthWorker({ repositoryFactory = ({ database, classroomCodeKey }) => createPlatformAuthD1Repository({ database, classroomCodeKey }), now = () => Date.now() } = {}) {
  return Object.freeze({
    async fetch(request, env) {
      const path = new URL(request.url).pathname;
      const auditPolicy = evaluatePlatformAuditPolicy(env);
      const productionReady = env?.PRODUCTION_ENABLED === "true" && typeof env?.AUTH_DB?.prepare === "function" && Boolean(env?.CLASSROOM_CODE_HASH_KEY) && auditPolicy.ready;
      if (path === "/health") return json(200, { ok: true, productionReady });
      if (![SESSION_PATH, ASSIGNMENT_PREVIEW_PATH, CLASS_PATH, TEACHER_SESSION_PATH, STUDENT_ROSTER_PATH, STUDENT_SESSION_PATH, STUDENT_PICTURE_PATH, REVOKE_SESSION_PATH, CLASSROOMS_PATH, CLASS_ROSTER_PATH, STUDENT_BOB_NAME_PATH, STUDENT_RECOVERY_PATH, LESSON_STEPS_PATH, MISSION_WORKSPACE_PATH, EVIDENCE_MEDIA_PATH, AUDIT_RETENTION_STATUS_PATH].includes(path)) return json(404, { error: "not-found" });
      if (!productionReady) return json(503, { status: "setup-required" });
      try {
        const repository = repositoryFactory({ database: env.AUTH_DB, classroomCodeKey: env.CLASSROOM_CODE_HASH_KEY });
        const token = sessionToken(request);
        const session = token ? await repository.findSession(token) : null;

        if (path === AUDIT_RETENTION_STATUS_PATH && request.method === "GET") {
          return json(200, { retention: evaluateAuditRetentionHealth(await repository.readAuditRetentionStatus(), { now: now() }) });
        }

        if (path === SESSION_PATH && request.method === "GET") {
          return json(200, {
            teacher: session?.role === "teacher" ? { id: session.id } : null,
            student: session?.role === "student" ? { id: session.id, classId: session.classId, ...(session.switchBobEnabled ? { switchBobEnabled: true } : {}) } : null,
          });
        }

        if (path === ASSIGNMENT_PREVIEW_PATH && request.method === "POST") {
          if (session?.role !== "teacher") return json(200, { authorized: false });
          const { classId, fileId } = await body(request);
          if (typeof fileId !== "string" || !/^[\w-]{1,150}$/.test(fileId) ||
              typeof classId !== "string" || !/^[\w-]{1,150}$/.test(classId) ||
              !await repository.teacherOwnsClass({ teacherId: session.id, classId })) return json(200, { authorized: false });
          const row = await env.AUTH_DB.prepare(`SELECT 1 AS assigned
            FROM platform_google_assignments
            WHERE class_id = ?1 AND project_url IN (?2, ?3) LIMIT 1`).bind(classId,
              `https://docs.google.com/presentation/d/${fileId}/edit`,
              `https://docs.google.com/document/d/${fileId}/edit`).first();
          return json(200, { authorized: Boolean(row?.assigned) });
        }

        if (path === CLASS_PATH && request.method === "POST") {
          if (session?.role !== "teacher") return json(200, { authorized: false });
          const input = await body(request);
          if (String(input.teacherId || "") !== session.id) return json(200, { authorized: false });
          const authorized = await repository.teacherOwnsClass({ teacherId: session.id, classId: input.classId });
          return json(200, { authorized });
        }

        if (path === TEACHER_SESSION_PATH && request.method === "POST") {
          const input = await body(request);
          const teacher = await repository.findOrCreateGoogleTeacher({ subject: input.subject, hostedDomain: input.hostedDomain });
          const issued = await repository.createSession({ role: "teacher", userId: teacher.teacherId });
          return json(201, { token: issued.token, expiresAt: issued.expiresAt, created: teacher.created });
        }

        if (path === STUDENT_ROSTER_PATH && request.method === "POST") {
          const input = await body(request);
          const roster = await repository.studentSignInRoster({ classCode: input.classCode });
          return roster ? json(200, { roster }) : json(401, { error: "classroom-entry-not-recognized" });
        }

        if (path === STUDENT_SESSION_PATH && request.method === "POST") {
          const input = await body(request);
          const student = await repository.findStudentEntry({ classCode: input.classCode, studentCode: input.studentCode, studentId: input.studentId });
          if (!student) return json(401, { error: "classroom-entry-not-recognized" });
          const issued = await repository.createSession({ role: "student", userId: student.studentId, classId: student.classId });
          return json(201, { token: issued.token, expiresAt: issued.expiresAt });
        }

        if (path === STUDENT_PICTURE_PATH && ["GET", "PATCH"].includes(request.method)) {
          if (session?.role !== "student") return json(401, { error: "authenticated-student-required" });
          const member = { studentId: session.id, classId: session.classId };
          if (request.method === "GET") return json(200, { picture: await repository.studentPictureStatus(member) });
          const input = await body(request);
          if (!await repository.setStudentPicture({ ...member, picture: input.picture, initialOnly: true })) return json(409, { error: "picture-already-set-or-unavailable" });
          return json(200, { picture: { enabled: true, configured: true } });
        }

        if (path === STUDENT_PICTURE_PATH && request.method === "POST") {
          const input = await body(request);
          let student;
          if (input.mode === "setup") {
            student = await repository.findStudentEntry({ classCode: input.classCode, studentCode: input.studentCode, studentId: input.studentId, pictureSetup: true });
            if (student && !(await repository.setStudentPicture({ ...student, picture: input.picture }))) student = null;
          } else if (input.mode === "sign-in") {
            student = await repository.findStudentPictureEntry({ classCode: input.classCode, studentLabel: input.studentLabel, studentId: input.studentId, picture: input.picture });
          }
          if (!student) return json(401, { error: "classroom-entry-not-recognized" });
          const issued = await repository.createSession({ role: "student", userId: student.studentId, classId: student.classId });
          return json(201, { token: issued.token, expiresAt: issued.expiresAt });
        }

        if (path === CLASSROOMS_PATH && request.method === "PATCH") {
          if (session?.role !== "teacher") return json(401, { error: "authenticated-teacher-required" });
          const input = await body(request);
          const pictureLoginEnabled = await repository.setClassPictureLogin({ teacherId: session.id, classId: input.classId, enabled: input.enabled });
          return json(200, { pictureLoginEnabled });
        }

        if (path === REVOKE_SESSION_PATH && request.method === "POST") {
          return json(200, { revoked: token ? await repository.revokeSession(token) : false });
        }

        if (path === CLASSROOMS_PATH && request.method === "POST") {
          if (session?.role !== "teacher") return json(401, { error: "authenticated-teacher-required" });
          const input = await body(request);
          return json(201, { classroom: await repository.createClassroom({ teacherId: session.id, name: input.name, studentLabels: input.studentLabels, bobNames: input.bobNames, signInMethod: input.signInMethod, classCode: input.classCode, reuseClassId: input.reuseClassId }) });
        }

        if (path === CLASSROOMS_PATH && request.method === "GET") {
          if (session?.role !== "teacher") return json(401, { error: "authenticated-teacher-required" });
          return json(200, { classrooms: await repository.listTeacherClassrooms({ teacherId: session.id }) });
        }

        if (path === STUDENT_RECOVERY_PATH && ["POST", "PATCH"].includes(request.method)) {
          const input = await body(request);
          if (request.method === "PATCH") {
            if (session?.role !== "student") return json(401, { error: "authenticated-student-required" });
            await repository.saveStudentRecovery({ studentId: session.id, classId: session.classId, answers: input.answers });
          } else {
            await repository.requestStudentRecovery(input);
          }
          return json(200, { ok: true });
        }

        if (path === STUDENT_BOB_NAME_PATH && ["GET", "PATCH"].includes(request.method)) {
          if (session?.role !== "student") return json(401, { error: "authenticated-student-required" });
          const student = { classId: session.classId, studentId: session.id };
          if (request.method === "GET") {
            return json(200, { profile: await repository.studentBobNameOptions(student) });
          }
          const input = await body(request);
          return json(200, { profile: await repository.setStudentBobName({ ...student, choice: input.choice }) });
        }

        if (path === CLASS_ROSTER_PATH && ["GET", "PATCH"].includes(request.method)) {
          if (session?.role !== "teacher") return json(401, { error: "authenticated-teacher-required" });
          if (request.method === "GET") {
            const classId = new URL(request.url).searchParams.get("classId");
            return json(200, { roster: await repository.readClassRoster({ teacherId: session.id, classId }) });
          }
          const input = await body(request);
          return json(200, await repository.updateClassRoster({ teacherId: session.id, classId: input.classId, change: input.change }));
        }

        if (path === EVIDENCE_MEDIA_PATH && ["GET", "PUT"].includes(request.method)) {
          const media = new URL(request.url).searchParams.get("kind") === "whiteboard-background"
            ? whiteboardBackgroundMedia : studentEvidenceMedia;
          return await media({ db: env.AUTH_DB, bucket: env.STUDENT_EVIDENCE_MEDIA, repository, session, request });
        }

        if (path === MISSION_WORKSPACE_PATH && ["GET", "POST"].includes(request.method)) {
          const result = await classroomMissionWorkspace({ db: env.AUTH_DB, bucket: env.STUDENT_EVIDENCE_MEDIA, repository, session,
            method: request.method, query: new URL(request.url).searchParams,
            input: request.method === "POST" ? await body(request, new URL(request.url).searchParams.get("kind") === "whiteboard-assignments" ? 200_000 : undefined) : null, now: now() });
          if (session?.role === "student" && result.settings) result.evidenceMediaAvailable = Boolean(env.STUDENT_EVIDENCE_MEDIA);
          return json(200, result);
        }

        if (path === LESSON_STEPS_PATH && request.method === "POST") {
          if (session?.role !== "teacher") return json(401, { error: "authenticated-teacher-required" });
          const input = await body(request);
          if (input.step?.operation === "remove") {
            const removed = await repository.removeLessonStep({ teacherId: session.id, classId: input.classId, id: input.step.id });
            return json(200, { removed });
          }
          const step = await repository.saveLessonStep({ teacherId: session.id, classId: input.classId, step: input.step });
          return json(201, { step });
        }

        if (path === LESSON_STEPS_PATH && request.method === "GET") {
          if (session?.role === "teacher") {
            const classId = new URL(request.url).searchParams.get("classId");
            return json(200, { steps: await repository.listTeacherLessonSteps({ teacherId: session.id, classId }) });
          }
          if (session?.role === "student") return json(200, {
            steps: await repository.listReleasedLessonSteps({ classId: session.classId }),
            studentLabels: await repository.listActiveStudentLabels({ classId: session.classId }),
            studentLabel: await repository.findStudentDisplayLabel({ studentId: session.id, classId: session.classId }),
          });
          return json(401, { error: "authenticated-classroom-session-required" });
        }

        return json(405, { error: "method-not-allowed" });
      } catch (error) {
        const status = Number(error?.status) || 500;
        console.error(JSON.stringify({ event: "platform-auth-error", path, status, reason: status === 500 ? "internal-error" : String(error.message) }));
        return json(status, { error: status === 500 ? "authentication-service-unavailable" : String(error.message) });
      }
    },
    scheduled(_controller, env, context) {
      const auditPolicy = evaluatePlatformAuditPolicy(env);
      if (env?.PRODUCTION_ENABLED !== "true" || typeof env?.AUTH_DB?.prepare !== "function" || !env?.CLASSROOM_CODE_HASH_KEY || !auditPolicy.ready) return;
      const repository = repositoryFactory({ database: env.AUTH_DB, classroomCodeKey: env.CLASSROOM_CODE_HASH_KEY });
      const cleanup = repository
        .deleteExpiredAuditEvents({ retentionDays: auditPolicy.retentionDays, limit: 500 })
        .then(async (result) => {
          await repository.recordAuditRetentionSuccess(result);
          console.log(JSON.stringify({ event: "platform-audit-retention-complete", deleted: result.deleted }));
        })
        .catch(() => console.error(JSON.stringify({ event: "platform-audit-retention-error", reason: "cleanup-failed" })));
      context.waitUntil(cleanup);
    },
  });
}

export default createPlatformAuthWorker();

export const PLATFORM_IDENTITY_INTERNAL_PATHS = Object.freeze({ session: SESSION_PATH, teacherSession: TEACHER_SESSION_PATH, studentRoster: STUDENT_ROSTER_PATH, studentSession: STUDENT_SESSION_PATH, studentPicture: STUDENT_PICTURE_PATH, revokeSession: REVOKE_SESSION_PATH, classrooms: CLASSROOMS_PATH, roster: CLASS_ROSTER_PATH, studentBobName: STUDENT_BOB_NAME_PATH, studentRecovery: STUDENT_RECOVERY_PATH, lessonSteps: LESSON_STEPS_PATH, missionWorkspace: MISSION_WORKSPACE_PATH, evidenceMedia: EVIDENCE_MEDIA_PATH, auditRetentionStatus: AUDIT_RETENTION_STATUS_PATH });
