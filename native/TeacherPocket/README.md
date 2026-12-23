# THINKamigBOB Teacher Pocket — native paired-device development build

**Status: fictional classroom only.** The original browser prototype remains in
`public-site/platform/teacher-pocket/`. This is a separate native iPhone and
Apple Watch SwiftUI implementation on the `teacher-pocket-dashboard` branch.
It does not modify or deploy the existing THINKamigBOB or Bobiscool websites.

## Approved publication name

- Official App Store name: **THINKamigBOB Teacher Pocket**.
- Installed iPhone and Apple Watch display name: **Teacher Pocket**.
- Brand tagline: Your classroom at your fingertips.

Approved by the product owner on December 21, 2026. This records the intended
branding only; the App Store name has not been reserved, and trademark
clearance has not been completed. Confirm both before public distribution.
The existing app bundle identifiers and display names remain unchanged.

## Open and run
1. Install Xcode compatible with your Mac from Apple's developer downloads
   (https://developer.apple.com/download/all/). Xcode 26 supports macOS 15.6 or
   newer; check the current matrix at
   https://developer.apple.com/xcode/system-requirements before installing.
2. Open `TeacherPocket.xcodeproj`. The project includes the schemes
   `TeacherPocket` and `TeacherPocketWatch`. Targets require iOS 17 and
   watchOS 10 or later.
3. Start with paired iPhone and watch simulators supported by your Mac. Build
   the iPhone target and companion; if Xcode reports settings/signing issues,
   resolve those before running on a physical device. The starter uses
   development bundle identifiers under `org.teacheropolis.thinkamigbob.pocket`.
   Select your own Apple development team for each target when testing on hardware;
   adjust bundle IDs and the watch companion identifier together if necessary.
4. Launch both apps. The phone's Settings tab shows the pairing and app
   reachability status. The watch can refresh the latest application context.
5. On the phone or watch, tap **I'm coming** for two requests. The first is
   on your way; the second is next in line. **Start helping** marks your arrival,
   and **Resolve** advances the line and updates private practice messages.
   Confirm both devices show the same state. Switch classes on the phone and
   confirm the watch sees only that class.
6. In the phone's Queue tab under Practice events, add 2 matching help requests
   or add 6 matching help requests. On iPhone, a persistent banner below the
   class picker shows the matching-help alert even while you scroll or switch
   tabs; tap it to review the suggestions. The full-height review shows the
   help focus, number of matching students, proposed group with white names
   and each student's original request, and any additional matching students.
   Suggestions use an explicit shared topic
   or matching normalized question text (not AI). The teacher can keep helping
   individually, schedule a small group of 2–5 distinct students, or plan
   a whole-class review when 6+ distinct students need the same help. Shared-help
   alerts and actions are teal on both devices; filled gold and teal action
   buttons use black labels for contrast. The initial
   group is the first eligible students in queue order. A group occupies one
   place in the help line. Start/finish the group or class review from either
   device. Whole-class planning notifies the matching students; only starting
   the review sends a generic practice classwide instruction. Finishing resolves
   the matching requests, not unrelated requests.
7. On the iPhone, open Check-ins and select Inventor Bob's requested private
   follow-up. The composer shows the student's mood, two context-sensitive
   recommendations, an expandable list of alternatives, and an editable draft.
   Selecting a suggestion does not send anything. Only Approve & send creates
   the fictional private reply and marks that check-in responded to. In
   Messages, select an unanswered student message or Reply on a conversation
   message to use the same composer. Sample student message / reply creates an
   incoming practice message for the selected student so you can test the reply
   again. Pending check-in and inbox badges clear when their linked reply is
   approved. Private check-ins, messages, and suggestion drafts are phone only.
   Recommendations are local teacher-editable templates, not AI. Each of the
   six Bobiscool feelings (Excited, Happy, Okay, Worried, Sad, Angry) has two
   unique recommendations and five distinct alternatives; unknown labels use
   neutral support. Under Check-ins → Practice events, select a fictional
   student and feeling, then Add practice check-in to try each response list.
8. In Settings, set the school counselor's email address and optionally your
   school sending address (use a test address while in practice mode). From an
   individual check-in or incoming student message, choose Contact counselor.
   Choose/edit a support request, optionally write a teacher observation and
   include the class, reported mood, follow-up request or one student message.
   The class is included by default; student responses and follow-up details
   must be opted in separately. An optional saved teacher signature is added
   to the draft. Review the complete email. The subject excludes names and the body is marked
   fictional, and uses only the roster-provided first name and last initial, never the Bob alias in the generated name field. Missing names cannot generate a draft. On a Mail-enabled iPhone, Open school email draft opens the native
   Mail composer; verify To and your school From account and manually send.
   Apple Mail is unavailable in some simulators; review is still available there.
   Only school addresses and an optional teacher signature persist locally. No
   referral history, draft, or private text is sent automatically or transferred to the watch. A counselor draft
   does not resolve a student check-in or send a student reply.
9. In Messages, select a fictional student, then Contact parent. Choose one
   of four reasons (success, concern, progress, custom), enter your own specific
   details, optionally add a next step/signature, and generate the editable
   draft. Parent-facing screen headers and generated drafts use only the
   roster-provided first name and last initial (fictional e.g. Sam R.), never
   the Bob alias or full surname. Missing names cannot generate a draft.
   Teachers should check their own notes, changes and quotes for names before
   copying. Review it before choosing Copy message & open ParentSquare. The
   practice label is included in the local-only, five-minute clipboard copy.
   Only ParentSquare's official sign-in URL is opened; no student details are
   included in the URL. App-versus-browser behavior depends on the device.
   ParentSquare handles authentication, guardian selection, paste and manual
   sending. Teacher Pocket never logs in to ParentSquare, retrieves guardians,
   sends parent messages, or includes private student conversations automatically.
   Contact parent is also available directly on a check-in, an incoming student
   message, or its reply composer. The selected check-in shows its reported
   feeling and any associated student comment. A message shows only that
   message and, if available, the same student's most recent check-in mood,
   clearly labeled as a separate event. Neither is included by default. The
   teacher may include the mood, omit the message, write/edit a factual summary
   (recommended), or explicitly include the exact words. Known fictional
   examples have suggested summaries; arbitrary text is summarized by the
   teacher locally. Teacher observations, next steps, and the full draft are
   editable. The general student-picker contact option previews the student's
   latest available incoming message, or a check-in with a comment, or a mood
   without a comment. Two independent switches at the top of Contact parent
   allow sharing the mood, the message, both or neither; turn on the message
   switch to choose exact words or a summary. If multiple responses exist,
   visible source rows allow selecting another of that student's check-ins or
   incoming messages. Both switches start off, and changing sources clears the
   switches, summaries and reviewed drafts. Add a practice check-in with an optional fictional comment
   to try the flow; the initial Inventor Bob check-in includes a sample
   comment. Parent messaging does not mark check-ins as responded to or send a
   private reply. No private context or draft is sent to the watch or persisted.
   Photos and attachments are handled in ParentSquare, not Teacher Pocket.
10. In Settings, tap Allow notifications and Schedule a practice alert, then lock
   the iPhone if you want to test the system's watch notification routing.
   Actual delivery depends on pairing, Watch notification settings, Focus
   mode, and whether the devices are locked.

The logic uses WatchConnectivity application context snapshots and immediate
message commands with acknowledgement, not a simulated watch inside a web view.
The iPhone is authoritative for the demonstration; commands have a session,
class, state revision, and UUID to reject stale commands and prevent duplicates.
When the iPhone is not reachable, the watch can display its last snapshot but
actions are paused. There is no queued offline mutation. The watch snapshot
contains fictional aliases, the associated open help-request text and status,
class timer and availability; the watch displays that request above its quick
reply choices. It contains no private inbox conversation or mood text,
student credentials, or authentication tokens. When a request cannot be read,
quick reply is disabled. The app does not write credentials or classroom data to its own storage; WatchConnectivity may retain its latest fictional context.
Local practice notifications are generic and use Apple's normal permission
prompt; the app does not send APNs push or register device tokens.

## Verification
Run the pure shared state tests with:
```sh
cd native/TeacherPocket
swift test
```
These exercise duplicate/stale commands, class isolation, quick replies,
privacy-limited snapshots, deadline-based timers, individual help-line ordering,
shared-topic detection, group scheduling, explicit class-review start, private
reply approval, check-in/message links, class validation and privacy. The existing browser
prototype's tests are independent:
```sh
node --test public-site/platform/teacher-pocket/preview.test.cjs
```
The shared Swift model compiled successfully and the dependency-free smoke
checks passed (acknowledgement/idempotence, stale commands and class isolation,
quick replies and minimal snapshots, timer expiry). Both app Swift files parsed
and the Xcode project plist and shared scheme XML passed validation. The three
browser-preview tests passed. With Xcode 26.3 installed, the full XCTest suite
now passes: twenty-seven tests, zero failures (2026-12-21), including parent message source selection and privacy. To rerun the smoke checks
without XCTest on a Mac with a usable Swift SDK:

```sh
cd native/TeacherPocket
build_dir=$(mktemp -d)
xcrun swiftc -module-cache-path "$build_dir/cache" Shared/PocketModel.swift Smoke/main.swift -o "$build_dir/smoke"
"$build_dir/smoke"
```

**Unsigned native device build verified with Xcode 26.3 (iOS/watchOS 26.2 SDKs).**
Both the iPhone arm64 target and the watch arm64/arm64_32 target compiled and
linked. The watch app is embedded inside the iPhone app and its companion
bundle identifier matches. The watch quick-reply UI uses a watchOS-compatible
sheet that checks the current session, class, and request before sending.

**Unsigned native simulator build also verified with Xcode 26.3.** Both the
phone app and embedded watch companion are universal x86_64/arm64 executables,
suitable for Intel or Apple silicon simulator hosts. The iOS/watchOS simulator
runtimes must be installed before an interactive paired test.

The iPhone 17 Pro and Apple Watch Series 7 (41 mm) simulators have been paired
and both practice apps launched. The phone reported Watch paired/reachable;
the user confirmed a watch Resolve command updated the phone but did not
immediately remove the request on the watch. The updated protocol requests
read-only snapshots while the watch is active, prioritizes the command reply,
rejects delayed stale snapshots and times out without automatically retrying
a mutation. The resolution regression test and simulator build passed;
the user subsequently confirmed the updated pair resolves on both screens and
that the watch's quick reply reaches the phone. The queue now distinguishes
Waiting for help, Replied (still open), On the way, In line, and Helping.
"I'm coming" reserves a place in the FIFO help line and sends a position-aware
message. Start helping is separate; resolving advances the next request and
notifies students when their positions change. The line is class-scoped and
does not expose the names of other students in student-facing notes. Replies linked to a help request change its
status, while unrelated private messages do not. Resolving remains a separate
action. Both apps must be updated together to recognize the new replied state;
interactive testing of these new queue labels is still required. The next
revision also includes the fictional help question on the queue card and in
the reply sheet, with private inbox and mood content excluded. All ten model
tests and the native simulator build pass; confirm the watch layout after
rerunning both apps. In a future
production integration, help-text display on a paired watch must be covered by
teacher authorization and district privacy/access policy; do not expose help
text in lock-screen or push notification previews.

Signing on physical devices, live authentication and notification delivery
have not yet been verified. To build without signing:

```sh
cd native/TeacherPocket
xcodebuild -project TeacherPocket.xcodeproj -scheme TeacherPocket \
  -configuration Debug -destination 'generic/platform=iOS' \
  -derivedDataPath /tmp/teacher-pocket-build CODE_SIGNING_ALLOWED=NO build
```

## Next: connect the existing platform securely
- Reuse the existing teacher account through a reviewed native authentication
  flow, with short-lived scoped authorization and revocation. Do not copy web
  cookies from Safari or use student login credentials. Use the existing
  teacher-scoped backend and server-validated class ownership.
- Integrate the existing authorized teacher inbox and check-in service,
  then add help queue, availability and timer endpoints as needed. The server
  should own real classroom state, validate actions and provide versioned
  refreshes. Test with a fictional classroom first.
- Require sign-in and watch access rules before displaying any real student
  data; on sign-out or class switch invalidate the companion snapshot.
  Pairing is not a substitute for teacher authorization. Watch notification
  payloads must stay generic.
- Implement device registration/revocation and server-side APNs only after
  appropriate signing, entitlements, district/privacy review and real-device
  verification. APNs credentials never belong in the app or Git repository.
- No live domains, roster data or production services are changed by this build.

Apple references:
- https://developer.apple.com/documentation/watchconnectivity/wcsession
- https://developer.apple.com/documentation/watchconnectivity/wcsession/updateapplicationcontext(_:)
- https://support.apple.com/en-us/108369

## School connection pilot (December 21, 2026)

The iPhone Settings tab now has **Connect teacher account**. This is a separate,
read-only school connection screen. The rest of Teacher Pocket (including the
watch, queue, messages, mood check-ins, and drafts) remains fictional. This
does not import student records, send a message, or authorize the watch.

The pilot is disabled by default. In an approved test environment the native
app opens the existing teacher sign-in session in an Apple web authentication
session. A teacher explicitly approves reading active class names. The
authorization code is bound to a random PKCE S256 proof and state, expires in
two minutes, and is exchanged once. The scoped bearer is kept in memory and
expires within 15 minutes, no later than the existing web session. Closing the
screen, backgrounding an active connection, or disconnecting removes locally
displayed class information; disconnect attempts server revocation, and the
short validity limits offline revocation failure. Reopening the screen
requires authorization again. No bearer, roster, class name, or real student
data is transferred to the companion watch or stored in practice state.

### Gate before a school pilot

- Rebase or selectively integrate these changes into the active platform
  worker versions (this branch predates some Bobiscool/Thinkery work). Review
  migration numbering and apply the new table to an isolated staging DB, not
  production. Verify the database D1 atomic update/RETURNING behavior. Confirm
  audit and retention policy covers the new table; schedule deletion of
  expired rows (code_expired if never consumed, access_expired otherwise).
- Establish a staging HTTPS origin and fictional classrooms. Configure
  PLATFORM_ORIGIN to that exact origin in both auth workers, keep existing
  production/auth/audit readiness checks, set POCKET_CLASS_LIST_ENABLED=true
  in both staging bindings only, and supply a dedicated
  POCKET_ACCESS_RATE_LIMIT binding on the public identity service. Verify
  no query strings, proof, bearer or class names appear in logging.
- Set the iPhone target user-defined build setting
  TEACHER_POCKET_PILOT_ORIGIN to the staging HTTPS origin (no trailing slash);
  the default is unset and disables connection. Sign into the staging teacher
  site first, then Settings → Connect teacher account → Approve class
  connection. The login page does not yet preserve a pending connection
  through first-time Google sign-in: return to the app and start again after
  completing sign-in. Verify this flow on physical hardware, including
  backgrounding, revocation, callback validation and class ownership changes.
- Verify an unauthorized/other teacher, student, ended browser session,
  expired/replayed code, denied consent and offline connection do not receive
  class names. No real student data until privacy/security and district review.
- Next integrate the current Bobiscool notes service with server-authorized
  class selection and explicit teacher review, then authoritative help queue
  and timer state. Keep the practice data separate. Only after this add a
  teacher-authorized privacy-limited watch view and generic APNs notifications.

### Publication milestones (not yet completed)

1. Signed development builds on the teacher's iPhone and paired Series 7.
2. Pilot actual classroom workflows after district approval; verify weak
   connectivity, watch lock/background behavior, push preferences and sign-out.
3. Apple Developer Program enrollment by the owner; register signing
   identifiers, APNs entitlement and protected server credentials.
4. Archive both targets, set release version/build, prepare original app icons,
   screenshots, privacy policy and App Store Connect privacy responses.
5. TestFlight invitation-only testing, then appropriate App Store distribution
   and review. Never include real student data in review screenshots or demos.

Local verification: 32 Node tests passed across the new service, platform
auth/identity workers and Pages gateway. The three browser practice preview
tests passed. Native iPhone sources type-checked against the iOS 26.2 SDK with
Xcode 26.3; both project and new source Info.plist parsed. No signed install,
staging deployment, real login, or real APNs test has yet taken place.

## Read-only Bobiscool inbox pilot (next revision)

Settings → Connect teacher account offers **Connect classes & inbox** and
**Connect class names only**. The first requests separate explicit
`classes:read inbox:read` consent (the second preserves the previous scope).
The iPhone reads one selected class, displays messages in newest-sent-first order, moods,
review status and existing replies, and refreshes about every 15 seconds
while the screen is active. It shows the first name and last initial from the
authorized roster label alongside the student’s selected Bob name (if assigned). It does not transmit replies, change review status,
or share real information with the watch, the fictional queue or notification
content. The app clears the inbox on class change, sign-out, expiration,
backgrounding or failed refresh. It obscures the view when inactive.

The server uses the same `bob_notes` and `bob_replies` schema as the newer
Bobiscool Pages messaging service (reviewed at platform commit c3a70fc).
No duplicate storage, write paths or automatic messages are introduced.
Only the selected active class and its active students are included.
Up to 20 recent notes (newest sent first) and the 3 latest teacher replies per
note are returned (plus the existing due automatic reply, if applicable).
Priority labels remain visible, and Priority only retrieves unanswered priority messages even when they predate the latest 20 messages.
Archived students may reduce the number of visible notes in a page.
No student IDs, teacher IDs, credentials or roster export are returned.
The auth and Bobiscool messages databases cannot share a transaction;
the service rechecks current membership and roster after reading notes,
before releasing the data. Authorized status is refreshed on each request;
the screen may show the last successful refresh briefly until the next
check. The pilot is not a substitute for district authorization.

For the next staging integration, apply the 0022 scope migration after 0021
(review numbering against current migrations). Configure the isolated
staging BOB_NOTES database binding on the private auth worker, pointing to
the same fictional notes database as the staging Bobiscool Pages service.
Set POCKET_INBOX_READ_ENABLED=true on both identity and auth staging workers,
in addition to the previous class-list flags and rate limit. The production
flag remains off; the native staging origin is unset by default. Verify
real D1 behavior and authorization against scripted fictional classrooms
and device testing before any real student content.

Local checks: 36 backend/gateway tests passed, including denial of class-only
grants, class/student isolation, read-only behavior and revocation during a
cross-database read. The updated iPhone Swift sources type-checked against
iOS 26.2. Actual staging deployment, signed device run, live sign-in and
notification tests are not yet verified.

## Approved reply pilot revision

The staging integration branch adds a separate reply grant and an iPhone
composer under School connection. Select classes & approved replies, approve
the web consent, select a class and a note, choose a mood-specific suggestion
or type a private reply, review it, then tap Approve & send. This requires
the staging server and explicit default-off reply flag; practice data and
Apple Watch behavior have not changed. No automatic replies or AI calls.
See docs/TEACHER-POCKET-STAGING.md for the fictional-only write constraint,
idempotent retries and remaining deployment gates.

## Interactive Mac classroom rehearsal (Debug iPhone simulator)

From the repository root, run:

```sh
node scripts/pocket-rehearsal/server.mjs
```

Keep the terminal running and open http://127.0.0.1:8793/ in your Mac browser.
Open this project's TeacherPocket scheme in Xcode, run on the iPhone simulator
in Debug, then go to Settings → Connect teacher account → Connect to Mac
rehearsal. Select the fictional Grade 4 · STEM rehearsal class. Send a note
from the browser and approve a private response in the simulator. See the
reply in the browser. The watch remains in separate practice mode. Stop or
restart the server to clear fictional data. No physical device or App Store
account is required. See docs/TEACHER-POCKET-STAGING.md for isolation details.

### Teacher-only name display

The fictional iPhone queue, similar-help cards, messages, check-ins and reply composers show both labels (for example, Sam R. · Inventor Bob). The paired practice watch receives only abbreviated names for current fictional help requests, not the roster, private check-ins or message threads. The connected inbox reads both fields from its active, authorized class membership; the Bob name is optional until selected. Counselor and ParentSquare draft name fields use only first name and last initial. No real student records are synced to the watch in this pilot.

### Connected Bobiscool help-queue rehearsal (local only)

Restart the Mac rehearsal server to load the updated student page (this clears
the existing fictional session), then rebuild both simulator apps. Open
http://127.0.0.1:8793/ and choose a fictional student. The **Ask for help**
form is distinct from mood/private messages. On iPhone, open **Queue →
Connect Bobiscool rehearsal**; the paired watch switches to the same queue.
Submit a help request from the student page. Both devices show the student's
first name + last initial, Bob alias, request, priority, and status. Choose
**I'm coming**, **Start helping**, then **Resolve** on either device. Student
status refreshes automatically; a second promised request waits in line and
advances to on-the-way when the current session finishes. Only the student's
own help requests, positions, and quick replies appear in their browser.
Matching topics can be grouped in the connected rehearsal. One open request
per fictional student prevents duplicate requests. Disconnection and stale
commands pause or reject actions; reconnect after the 15-minute grant expires
or the server restarts.

The Mac-only server owns this queue in memory. The iPhone polls it and relays
the minimal fictional help snapshot to its paired watch, with revision and
command-ID validation. No real school backend, new push notification system,
or persistent student storage is connected. Only the help queue is linked;
private messages and mood check-ins continue to use the separate rehearsal
inbox, and the practice timer/availability remain separate. The old practice
queue remains available by disconnecting. The connected rehearsal has three
fictional students, so whole-class (>5) help is still tested in practice mode.

### Try 3 before me (Mac rehearsal)

Ordinary student help requests now require three different self-reported attempts.
The student selects the type of difficulty to get suggested help strategies,
can choose another available strategy, and marks each as tried/still stuck or
solved. The request stays disabled until three distinct sources are tried.
The queue also validates attempts server-side. Teachers see the question and
short tried-source summary on iPhone and Watch without a native rebuild.
Urgent safety/personal help bypasses the gate and is flagged; students are told
to seek an adult immediately in an emergency. Private messages and check-ins
remain available without this academic help gate. No real assignments or
external tutorials are connected to the fictional preview; students use their
actual assigned directions/resources as available. This is self-reporting,
not automatic verification of students’ actions.

### Actionable help resources and teacher-approved search (Mac rehearsal)

The student rehearsal has two fictional assigned activities, each with a working
practice activity, its own directions, example and step-by-step BOB tutorial.
Selecting a resource opens it within the student page; Back to question, Return
to activity, and Back to help retain the current help draft, attempt count and
practice activity state during the page session. No real Thinkery assignment or
outside app is launched by these sample activities.

Open http://127.0.0.1:8793/teacher to connect as the fictional teacher and set
search options. Google is available as a teacher choice across grades, Kiddle
for K–3, and KidzSearch for grades 3–12. All are off by default. Grade 3 overlaps.
Only enabled age-eligible engines are offered in the student help menu; a local
redirect checks the current policy again before opening the destination. No
student name, activity, question or search query is passed to external sites.
The student types their own query. This does not enforce school internet
filtering or restrict direct URL use; Google SafeSearch must be managed by the
school. The settings are in-memory fictional rehearsal settings, not real
teacher account settings, and reset on server restart. Production integration
requires authenticated class-scoped settings and real activity resource links.
