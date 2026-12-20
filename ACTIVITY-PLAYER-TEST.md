# Activity Player — separate development branch

Base reference inspected: Teacheropolis/THINKamigBOB-Platform main at
`613559e9f8b502f5359e931270c07b984282f91f`. The release branch `student-activity-player` is based directly on this main
commit and includes the Activity Player patch, generated platform bundle and
matching header-source fix. Publish to a preview deployment, not main.

## Teacher workflow

1. In Today's Lesson → Lesson Steps, add a resource with type Webpage,
   Builder, Mission Activity, or Side Path. Enter its activity title and
   a secure HTTPS address.
2. Select **Play inside THINKamigBOB** or **Open in a separate tab**.
3. Click **Preview activity** and actually use the webpage. If it is blank,
   blocked, or requires a sign-in incompatible with the sandbox, choose an
   approved alternate activity or explicitly permit a separate tab.
4. Release the lesson step using the existing authenticated lesson service.
   Today's Resources supports the same mode controls and existing assignment
   groups but remains the existing browser-local sharing workflow. Do not
   confuse that with authenticated cross-device release.
5. From the Bobiscool student home, select the assigned website directly in the **Website Activities** bar above the castle. There is no need to open Inventor's Workshop. The same bar is available in Preview Student View. A sample Builder activity is offered only in the fictional teacher preview when no embedded assignment is available.
   Catalog side-path activity tools and the four curated Auxiliary Machines
   use the Activity Player. Existing Google file assignment and directions
   viewing workflows are retained; the mode does not override dedicated
   image, Slides, YouTube, or Google assignment renderers.

## Student workflow

The home bar derives its shortcuts from the already-authorized student assignment controls, honors hidden and locked assignments, and synchronizes when assignments change. The external castle does not receive URLs, student data, or new messaging permissions from this bar.

- Back to activities closes the modal without destroying the active iframe.
- Resume returns to the same iframe; End activity removes it.
- Help goes back to Bobiscool's existing classroom home so the student can
  access its existing help/message features. In a non-castle preview it
  prompts the student to ask their teacher.
- Evidence Vault returns to the existing, permission-gated evidence tools.
  Take a Chromebook screenshot and paste or upload it; the platform cannot
  silently capture the contents of a cross-origin website.
- Timer mirrors the existing student timer when it is available.
- Expand enlarges the panel without reloading or entering browser fullscreen.
- The player removes the frame after sign-out/switch of student or class
  or when its assigned activity disappears from the student's dashboard.

## Safety / deployment

- Arbitrary third-party HTTPS links use a restricted sandbox: scripts and
  forms only, no new windows, parent navigation, or access to platform
  storage. A small exact-origin allowlist of separately hosted first-party
  tools permits their own origin/storage. Same-origin platform pages never
  get the allow-same-origin token. No student identifiers or platform
  credentials are inserted into the activity URL or sent with postMessage.
- No camera, microphone, payment, or geolocation permissions are granted
  to the player frame; referrer is suppressed. Existing Evidence Vault
  permissions remain unchanged. HTTPS embedding is allowed by the parent
  CSP without relaxing script, connection, or frame-ancestor protections.
- Frame restrictions from outside websites and district filtering still
  apply. This is not a general web filter: an embedded site may navigate
  within its own frame to other pages. Teacher preview is manual, not a
  guarantee of compatibility or an automatic detector.
- Existing Google document links and legacy HTTP links keep their separate
  tab behavior if they have no new teacher setting.
- Deploy the updated authenticated lesson-resource repository along with
  the front end so launchMode survives a secure lesson-service round trip.
  No database schema change is needed; resources are already JSON.

## Local demo

From this checkout, with a local web server permitted:
```sh
python3 -m http.server 8765 --bind 127.0.0.1
```
Then visit http://127.0.0.1:8765/preview/activity-player.html.
It uses the actual player module and buttons with a sample bridge activity.
No live accounts or student data are used. The teacher preview and student practice view are deployed on the separate
student-activity-player Pages branch. Practice embeds use an isolated
credentialless frame where supported, and are removed when the preview ends.

## Automated verification

```sh
node --test tests/platform/activity-player.test.mjs tests/platform/activity-directions.test.mjs tests/platform/class-resource-sharing.test.mjs tests/platform/classroom-lesson-client.test.mjs tests/platform/platform-auth-d1-repository.test.mjs
npm run build:cloudflare
```
35 targeted tests passed (7 new). Entire platform suite: 417 passed, 59
failed, compared with 410 passed, 59 failed in the baseline. Failure names
matched the baseline. Production front-end build and syntax checks passed.

## Bobiscool Class Tools

The live student shell and script-free practice dashboard share a Class Tools
navigation bar. Its shortcuts use the same dashboard DOM and existing session,
teacher feature switches, assignment visibility, and Captain’s Log gate.
More Tools includes the student's personal tools and assigned extras. The
independent castle still receives only its established task identifiers; the
newer shortcuts are rendered by the platform shell, not by the castle.
Practice nameplate changes are ephemeral; live whiteboards, Google assignments,
and Bob Studio remain available only with the corresponding live account and
service. The Website Activities dock continues to work independently.

```sh
node --test tests/platform/student-hub-tools.test.mjs tests/platform/activity-player.test.mjs tests/platform/student-preview-timer.test.mjs
```

### Compact tools menu

Only Mission Briefing, Inventor’s Workshop, Evidence Vault, Captain’s Log,
and released backup/assigned whiteboard shortcuts are in Class Tools. More
Tools shows My Lookbook (including the Mission Ledger and saved work), Skill
Passport, the teacher-enabled Class Timer, and grouped My Bob Settings
(including nameplate, Customize Bob, Bob Name, and recovery). Related
workshop and evidence resources remain inside those existing sections.
The individual internal task IDs and assignment/reflection gates are retained.

### Student-first Bobiscool test branch

The platform now renders the student's castle home directly, using the original
owner-provided public castle artwork recovered from bobiscool.thinkamigbob.com.
The student sign-in uses the Bobiscool brand; account, lesson, timer, evidence,
and workshop routes continue to use the existing platform state and identity.
The castle no longer loads an externally hosted student home. Its emblem uses
only the existing local Bob Studio renderer with same-origin messages containing
visual preferences only. The native check-ins and teacher messages use the
existing same-origin student-scoped notes API; practice interactions are local
and fictional. The compact tool routes continue to honor assignment gates.
The original independently hosted castle's seasonal/weather animations are not
part of this migration yet. The original site is left untouched.

Before any production DNS changes, test a real student account on the preview
with the appropriate service bindings, confirm saved Bob looks, private replies,
and evidence; verify that the new student hostname has working identity/API
bindings and origin checks, and sign-in establishes its own correctly scoped
session. Keep teacher and app URLs on THINKamigBOB; do not share session cookies
across unrelated domains. Preserve legacy sign-in links until rollout is tested.

Focused tests: 21 passed; generated Pages build completed.
