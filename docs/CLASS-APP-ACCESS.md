# Class app permissions and school website list

This branch adds the teacher's per-app rules, classroom-scoped student decisions, and exact-hostname list for released current work. The workspace endpoint
`GET /api/classrooms/v1/mission-workspace?kind=app-access&app=dance`
requires existing verified student session and active class membership; the response
is `{ app, allowed, reason }`. The session, never a supplied student ID or class ID,
determines access. The teacher may confirm work for one student for two hours or
revoke confirmation. A locked rule overrides a lesson assignment. Global optional
app conditions also consider catch-up and evidence; the student self-check is not proof
of completion for server-side teacher-confirmed access.

**Deployment status:** no public app is made private by this branch alone. The existing
Builder, Dance Lab, Zap the Back and Challenge Creator Studio URLs are separate
deployments, and public pages must not be presented as protected. Inside the classroom
dashboard, saved rules disable recognized app launch controls. The teacher website
list is a copy/review aid, not a GoGuardian API integration. It includes exact hostnames,
not student identities or private file URLs; it separates conditional sites and
does not discover all redirect/CDN/login dependencies. Other classroom resource slots
and research settings are browser-local, so review from the teacher dashboard.

For each school-app deployment:
1. Register a dedicated school app origin, with no publicly reachable alias for its
   private assets. Keep the public edition separate and don't allow its domain in
   school filtering when it needs to be restricted.
2. Establish a verified, short-lived school session on that origin using a private
   server-side authentication exchange. Do not widen the platform's host-only cookie
   to every subdomain or pass credentials/student IDs in URLs. Design and test
   logout, enrollment revocation, expiry and origin-bound session handoff.
3. Wire the app server to consult the authoritative classroom service on every
   protected entry/asset request. The `protectedSchoolAppResponse` adapter in
   `class-app-gateway.mjs` is a fail-closed building block; its authorize callback
   must be supplied by the trusted app server. Bind a private asset service. Do not
   use it to relay outside websites or public app assets behind a school filter.
   Set a restrictive CSP, isolate student-generated content, and apply no-store.
4. Update the platform's launch catalog with the protected app origins only after
   that app passes direct URL authorization, expired-session, other-student,
   withdrawal, and private asset access tests.
5. Test GoGuardian with district approval. Allow the verified school app origins
   individually; for outside assigned activities copy the generated list and
   review supporting destinations. Never broadly allow all subdomains before the
   separate app gates work. Previously loaded in-memory client apps may require
   an app-specific heartbeat/revocation implementation to stop after a teacher lock.

The gateway adapter isn't installed on public sites. No deployment, DNS or district
filter settings have been changed.

## Website reminders and permanent school app list

The reminder is displayed on the teacher dashboard whenever the current copy list
has unreviewed additions/removals. Teachers can opt out immediately or restore
the preference under Account → Settings. The preference is per teacher on the
current browser, across all classes; it is not synchronized across devices.
Opting out never disables website list generation or student authorization.

A deployment-owned registry, PROTECTED_SCHOOL_APP_ORIGINS, starts empty. After a
school-only app origin is verified and deployed, register that origin; its
hostname is always included in the generated copy list, regardless of assignment,
class selection, student prerequisites or explicit lock. The four current public
app origins are listed separately as awaiting secure connection. They cannot be
registered as permanent school origins, and should not be broadly allowlisted.
No new school hostname has been invented or provisioned.

## Approved current-activities policy

The school filter export uses current assignments and available activities only.
The existing reusable activity library and research link bank are planning tools;
there is no year-long outside-site allowlist. Prepared/draft/expired assignments,
inactive Google assignments, and resources in groups with no students do not
enter the copied list. A domain stays included while another active assignment
still needs it. The dashboard refreshes the list periodically and when the
teacher returns to the tab. Teachers must apply the list in their school
management system; editing the list in THINKamigBOB alone does not revoke direct
browser access to any outside site.
