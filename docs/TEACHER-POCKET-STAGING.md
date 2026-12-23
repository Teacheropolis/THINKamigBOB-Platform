# Teacher Pocket — isolated classroom rehearsal and staging handoff

Status: local integration only, no Cloudflare resource or live website change.
Branch: teacher-pocket-staging, based on Bobiscool student-activity-player
commit c3a70fc. Includes the previously approved native iPhone/watch practice
apps, separate scoped teacher class connection, read-only inbox, full-stack
tests and disabled staging configuration generation. Reconcile with newer
teacher dashboard and evidence changes before publishing any web code.

## Local rehearsal completed
Run from this repository root with Node 22.13+ (tested with Node 24):
```sh
node --test tests/platform/teacher-pocket-staging-e2e.test.mjs \
  tests/platform/teacher-pocket-access.test.mjs \
  tests/platform/teacher-pocket-staging-config.test.mjs
```
The integration test uses in-memory auth and notes databases with all auth
migrations, real platform repository/workers, Pages gateway and the existing
Bobiscool notes service. Only the Google identity verification is substituted
with a fictional test verifier; no native signed run or live Google login
is claimed. It creates two distinct teacher classrooms, signs in fictional
students, sends notes through Bobiscool, retrieves only permitted class
messages through the scoped Pocket endpoint, reads a web teacher reply in
both student and Pocket inboxes and verifies signout/revocation. Separate
tests cover denied scopes, expired codes, disabled flags and cleanup.

## Remote staging resources (not created)
Do not run Wrangler against the root wrangler.toml: it describes the existing
platform project and a production data binding. Do not point this test at
the live Bobiscool origin, existing class/student records or production D1.
Use a separately created private Pages project, two private Worker services,
two new D1 databases, and a Google web sign-in client registered for the new
staging origin. Suggested origin: https://pocket-staging.thinkamigbob.com
(subject to domain ownership and available DNS); test with a teacher-approved
test account and only made-up class/student records. Keep evidence and studio
operations disabled in this small staging environment.

The following are intentionally **not** in this repo: Cloudflare account
credentials, OAuth credentials, secret classroom hash keys, actual private
teacher allowlist, production database details or active staging bindings.
Provision database IDs and Google public client ID in the service dashboard.
Use new secret values and separate staging resources. Confirm the source
and destination bindings before any remote command.

## Disabled config generator
Create a private input JSON outside Git. Substitute actual newly created
database IDs and the staging Google public client ID; populate the exclusion
list with *all* live database IDs. This example is nonfunctional:
```json
{
  "origin": "https://pocket-staging.thinkamigbob.com",
  "authDatabaseId": "NEW-AUTH-D1-UUID",
  "notesDatabaseId": "NEW-NOTES-D1-UUID",
  "excludedProductionDatabaseIds": ["ALL-LIVE-D1-UUIDS"],
  "googleClientId": "STAGING-PUBLIC-CLIENT-ID.apps.googleusercontent.com",
  "fictionalDataOnly": true,
  "separateResourcesConfirmed": true
}
```
Generate local disabled configs:
```sh
node scripts/generate-teacher-pocket-staging-configs.mjs --config=/path/to/private-input.json
```
Output stays under ignored platform/integrations/cloudflare/.generated/
teacher-pocket-staging/. The generator performs no remote actions and will
reject the known live notes/studio database or any supplied production ID.
The exclusion list depends on the operator providing all real production IDs;
it cannot independently check Cloudflare ownership or resource identity.
Review the generated resource names, binding IDs and relative paths with
Wrangler checks before deploying. Auth and identity access, audit approval,
student sign-in and Pocket flags default off. No teacher is allowlisted.
The Pages config references the new private project only.

## Activation and hardware gates
1. Review and deploy only isolated staging resources with the features off
   and private access restrictions. Validate configuration paths, Worker
   bindings, rate-limit namespace uniqueness and dashboard access restrictions.
2. Apply all auth migrations (including 0021 and 0022, subject to merge
   numbering), plus messaging/staging-migrations to the isolated notes
   database. Confirm the native auth service and staging Pages point to that
   same notes DB. Set a new staging classroom hash key using Worker secrets.
3. Verify audit and retention policy, allowlisted staging teacher sign-in,
   and actual D1 atomic exchange behavior; enable only staging class list,
   inbox, student access and cleanup switches after review. Do not copy
   real classroom records. Confirm no request credentials or student text
   appear in logs. Test unauthorized teachers/classes and signout.
4. Build the native iPhone project with TEACHER_POCKET_PILOT_ORIGIN set to
   the dedicated staging HTTPS origin. Test authenticated browser consent
   into the physical iPhone, pairing and isolation. No school inbox
   information is currently sent to Watch; the watch remains fictional.
5. Add separately scoped, explicitly teacher-approved reply and queue
   actions only after the read-only flow is confirmed. Verify student
   privacy, lock-screen behavior and district approval before real data.
   APNs signing, device registration, TestFlight, and App Store publication
   remain future milestones.

## Teacher-approved reply revision

The separate `classes:read inbox:read inbox:reply` consent is now implemented
for the isolated fictional classroom pilot. The 0023 migration adds a
default-off reply permission to previous grants. Both workers must explicitly
enable `POCKET_INBOX_REPLY_ENABLED` and the configured origin must be the
dedicated pocket-staging host; generated configs default off. The updated
native screen offers mood-specific local suggestions and free-text replies,
shows the full draft and recipient, and only sends after a second explicit
approval. No AI is used. Replying updates the same Bobiscool message and
marks it reviewed, just as the teacher website does. Private text stays on
the iPhone; Watch and the practice model remain separate.

The mobile request uses a stable random ID so duplicate delivery of the same
approved reply does not create duplicate replies. If an acknowledgement is
lost the teacher can explicitly retry the exact approved message. Do not
automatically retry, or use a new ID for an unconfirmed send. If a session
ends before confirmation, check the inbox before attempting another reply.
Scopes, class membership, teacher identity, active student and note identity
are checked server-side before writing. The existing reply and note review
are stored in a single batch in the notes DB.

Important: auth and notes are separate databases; a narrowly timed revocation
between the final auth check and the notes transaction cannot be made atomic.
This write path is restricted to the dedicated fictional staging pilot;
production writes require a reviewed transactional authorization design,
district/privacy approval, actual D1 verification and physical device testing.
Neither live student data nor remote resources have been used. The two-way
test uses the real existing Bobiscool message service with local SQLite-backed
bindings. Native UI and remote signing still require interactive validation.

Next Mac step: configure a trusted test origin reachable by the simulator or
continue testing the practice app. No need for paid Apple membership to test
in Simulator. No production site changes.

## Mac-only interactive rehearsal

From the repository root, run `node scripts/pocket-rehearsal/server.mjs` and
keep the terminal open. Visit http://127.0.0.1:8793/ on the Mac. The page lets
you act as three fictional students and send new check-ins or messages.
Open the native project in Xcode 26.3, select the TeacherPocket scheme and
an iPhone simulator, and run the Debug build. Open Settings → Connect teacher
account → Connect to Mac rehearsal, choose Grade 4 · STEM rehearsal, and
reply to the fictional note using Review reply → Approve & send. The student
page refreshes automatically; the phone refreshes every 15 seconds while
the school connection screen is active.

The runner is an in-memory integration fixture, not a deployment. It binds
only to 127.0.0.1 and requires a local client header. No real credentials,
classes, student records, Google sign-in or Cloudflare services are used.
Stop it with Control-C to discard all data; restart for a clean class.
The debug simulator alone can connect through the fixed localhost endpoint.
All normal builds retain HTTPS-only school configuration and the ordinary
consent flow. The watch remains in the separate fictional practice mode;
no private messages or school tokens are sent to WatchConnectivity.

### Student reply visibility
The local rehearsal now starts with a clearly labeled fictional example
reply for Sam in addition to the three original practice requests. New
teacher replies appear in a green-highlighted conversation at the top of
the student inbox. The student can select "I read it" to acknowledge that
conversation; the server records only the displayed reply timestamp for the
authenticated student's own note. Automatic Bob replies are not counted as
new teacher replies. Existing messages stay available after acknowledgment.

The same inbox renderer and a new-reply badge for the Bobiscool student
dashboard are prepared in this branch's platform source and public build.
The rehearsal polls every four seconds while visible; the platform polls
every ten seconds while the signed-in student dashboard is visible. These
changes are local only; no live website was deployed.

### Approved help flow and search settings (December 23, 2026)

The teacher approved the rehearsal's help settings and format. Preserve this
version on the separate Teacher Pocket staging branch, not the live class
platform. The Mac-only teacher settings page is at
http://127.0.0.1:8793/teacher and the student rehearsal at
http://127.0.0.1:8793/. Search is off by default; Google is an optional
teacher choice, Kiddle is eligible for K–3, and KidzSearch is eligible for
grades 3–12. Grade 3 overlaps. Only teacher-enabled eligible engines appear.
The redirect rechecks the setting; it never sends a student name or query.
School-managed filtering remains necessary.

Students choose a fictional activity, open its actual rehearsal directions
or tutorial, try and reflect on three distinct help strategies before a
regular teacher request, or bypass the requirement for urgent safety or
personal help. The help queue is shared with the simulator-only phone and
paired practice watch. It sends fictional data only. Teacher-only name
labels, chronological inbox ordering, and the priority filter remain
supported in this staging version.

For production, replace the rehearsal's in-memory settings, activity
fixtures, and queue with authenticated, persistent class-scoped services
and real assigned resources. Integrate the approved design with the
current Thinkery and floating BOB toolbox, verify authorization and district
filtering, and test the isolated deployment before merging to the live
platform. Do not copy rehearsal endpoints or fictional data into production.

Validation:
```sh
node --test tests/platform/teacher-pocket-help-rehearsal.test.mjs \
  tests/platform/teacher-pocket-staging-e2e.test.mjs \
  tests/platform/teacher-pocket-access.test.mjs \
  tests/platform/teacher-pocket-staging-config.test.mjs \
  tests/platform/student-reply-inbox.test.mjs
```
