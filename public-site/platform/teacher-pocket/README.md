# Teacher Pocket Dashboard — interactive prototype

Open index.html in a browser (no installation required). The iPhone and unlocked Apple Watch previews share one in-memory demo state. No student accounts, messages, mood entries, device tokens, or credentials are fetched, stored, transmitted, or required. Reloading resets the prototype.

## What you can try

- Choose either fictional class, toggle Roaming Mode and change teacher availability.
- Filter the help queue, acknowledge a request, privately reply, and mark it resolved from either device preview.
- Select and message a fictional student, including quick replies.
- Review student-reported mood check-ins and open a private follow-up thread.
- Set, start, pause, and reset a class timer. The timer is deadline-based and shared by the two views.
- Configure simulated alert types, watch mirroring and generic notification previews.
- Use the demo event controls to generate sample requests, messages or mood check-ins.

## Production integration plan (not implemented by this preview)

Keep the existing platform identity and roster. Do not create parallel student credentials. The existing browser client in `../scripts/platform-production-identity.mjs` uses same-origin credentials with `GET /api/auth/v1/session` and `GET /api/classrooms/v1`. A hosted browser implementation should verify the teacher role with the server and list only that teacher's authorized classrooms. The backend must enforce account/class membership for **every** read, write, subscription and push event; never rely on a UI role check or classroom ID alone. The existing platform identity service needs a reviewed native authentication/session strategy before an iOS client can reuse it securely.

Proposed API contract, subject to backend review (these routes **do not yet exist**):

- Teacher-scoped state by classroom: queue, status, messages, student-shared check-ins and active class timer.
- Student-scoped submit help request, withdraw request, privately message teacher, submit optional check-in.
- Teacher-scoped acknowledge/resolve help request, private reply, record follow-up, availability and countdown changes.
- Authorized realtime events (or scoped polling initially) with event version, event ID and timestamps to handle reconnection and repeated requests.
- Teacher/device-scoped notification preferences and revocable device registration. Keep sensitive student content out of remote notification payloads; fetch privileged details only after app unlock/session validation.
- A watch companion must use a reviewed secure session / paired iPhone data sharing strategy and protect on-device data. Implement actual push with native iOS notification registration and a server-side APNs provider integration, and validate watch mirroring, permission settings and delivery on real devices; the preview does not send or mirror system notifications.
- Use minimal student labels (first name + last initial or approved Bob name); avoid full names and student identifiers in notifications, logging and analytics. Keep messages and check-ins private, minimize retention, provide teacher-controlled handling and audit access, and never interpret check-ins as diagnoses. No real school testing until privacy, district requirements, role-based authorization and device testing are completed.

The prototype doesn't modify existing teacher/student platform code, routes, deployment config or Bobiscool. It has no live backend dependencies or analytics.
