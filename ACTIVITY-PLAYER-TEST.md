# Activity Player — separate development branch

Base reference inspected: Teacheropolis/THINKamigBOB-Platform main at
`613559e9f8b502f5359e931270c07b984282f91f`. The release branch `student-activity-player` is based directly on this main
commit and includes the Activity Player patch, generated platform bundle and
matching header-source fix. Publish to a preview deployment, not main.

## Teacher workflow

1. In Today's Lesson → Lesson Steps, add a resource with type Webpage,
   Builder, Mission Activity, or Side Path. Enter its activity title and
   a secure HTTPS address.
2. Select **Inside THINKamigBOB**, **Activity Window (separate window)**, or **Browser Tab**.
3. Click **Preview activity** and actually use the webpage. If it is blank,
   blocked, or requires a sign-in incompatible with the sandbox, choose an
   Activity Window, approved alternate activity, or regular browser tab.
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

## Activity Window preview (separate student-activity-window branch)

Built from student-activity-player at 300ac90, preserving website-only lesson
steps. Choose Activity Window in a website resource's opening-mode selector,
then Preview activity. Chrome is asked for a large, minimal popup window;
the website retains its real origin, its normal browser accounts, district
filtering and standard browser permission prompts. The address/title controls
and window placement are decided by Chrome. The external site cannot access
the platform opener and no referrer or platform identity is sent. A blank
window is opened synchronously, its opener is detached before the external
navigation, and only a parent-side focus handle is retained. The Return to
Activity Window button focuses the existing window without assigning a URL.
Back and Evidence Vault preserve the current activity for Resume. If a site
severs the handle using Cross-Origin-Opener-Policy or Chrome ignores focus, use
the Chrome/ChromeOS window switcher. No new copy is opened automatically in
that case. If the popup was blocked initially, Open Activity Window can retry.
If the original window was actually closed, finish the activity before
starting again. The platform never reads the outside site's content.
The embedded sandbox still remains unchanged; embedded-only sites cannot be
bypassed by embedding through a proxy. Test on a managed student Chromebook.
The lesson-resource worker must also be deployed before production release to
preserve the new launch mode across authenticated assignment round trips.

## Capture Evidence toolbar

Activity Window requests a window near the top of the parent with 265px of
vertical space reserved for browser chrome and the bottom evidence controls.
Window position and stacking are requests, not guarantees. If Chrome covers
the toolbar on a managed Chromebook, move/resize the outside window, capture
a Chromebook screenshot and return to the toolbar to paste it, or use the
embedded launch mode where supported.

In Preview Student View or an authenticated student session, Capture Evidence
requests one tab/window via Chrome's screen chooser (never a whole display;
no audio). Choose the actual activity. Capture is explicit, not triggered
by a close event or background recording. The stream is stopped immediately
after drawing one frame and any late permission result is discarded if the
activity ends. The captured PNG is staged in the existing Evidence Vault for
review and Save Evidence; it is not silently uploaded. The original embedded
iframe or outside window can be resumed without reloading. The outside window
remains open until the student closes it. If screen capture is blocked, use ChromeOS screen capture and
paste the image into the toolbar. Screenshots respect the existing Captain's
Log/unsaved-evidence gates. Direct teacher resource previews show layout only;
test screenshot saving with Preview Student View. The screen chooser is a
browser-controlled permission prompt. Do not select unrelated tabs or windows.

## Returning to an existing Activity Window

1. In Preview Student View launch a website in Activity Window mode. Make a
   visible change or advance in the activity without closing it.
2. Click the platform toolbar, then Return to Activity Window several times.
   Confirm the original window is brought forward without reload or duplicate.
3. Capture evidence, review/save it, and select Resume or the original activity
   shortcut. Confirm the same work is still visible.
4. With the original window closed (or a site that isolates its window from
   the launcher), confirm Return does not open a duplicate. The status tells
   students how to switch windows or deliberately finish and restart.
5. Verify that session/class changes and withdrawn assignments remove the
   launcher/resume controls. No outside page is inspected or silently captured.
