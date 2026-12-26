# BOB’s Thinking Template Studio — practice branch

## Try the existing whiteboard integration

Serve the repository using a local HTTP server. Open `platform/` in the teacher practice environment, open Classroom Whiteboard, choose **File → BOB’s Thinking Template Studio**. Choose a category and template, customize the headings, then read or edit the full student directions directly under the organizer preview. The ready-to-use directions menu updates this editor and the live preview; select Use template directions to restore the original. Then select **Open on whiteboard**. Use the existing whiteboard editing tools, **Save Board**, or class assignment controls. The Studio is not offered on the student whiteboard. The generated pages consist of ordinary editable whiteboard objects; no database migration is introduced.

The independent `preview/thinking-template-studio.html` is a fictional-teacher preview of the builder (not a live class or a full whiteboard). It can export a native whiteboard JSON document for developer inspection. It does not upload anything or access real accounts.

## Included

- CER, RACE, RACER, TAG peer feedback, OREO, sandwich paragraph, PEEL, POW, TREE, single/four/five paragraph, main-idea tree/house/web/pyramid, optional separate writing draft page.
- Short video notes for science, social studies, STEM, careers and general learning. A simplified three-heading option is available for each. Teacher-entered HTTPS YouTube links are checked and create a native video object; embedded playback still depends on network, school filters and video permissions.
- Universal note-taking organizers, Venn (2/3), Frayer with a central circle, cause/effect, experiment planning, groups/variables, visual numbered steps and other thinking organizers.
- Editable headings, topic, directions, layout, column count, 1–12 boxes; 18 reusable directions; quick build; local teacher-keyed saved prompts and templates. Existing native editing supports moving, sizing, formatting, images and videos.

## BOB’s organizer coach

Every premade organizer includes its own outcome goal, concrete starting action, two next-thinking prompts and a self-check. Each writing draft page has its own guidance. Teachers select Quick start, Guided help (default), Step-by-step, or Teacher-led (no coach), and may override the goal and first step. The choices persist in teacher-saved templates and assignment masters.

The student sees the goal and starting action once per page per open browser session. When dismissed, the board is unobstructed and the **I need BOB’s help** header button remains available. The help menu respects the selected level, with step-by-step guidance only on request. Read to me is explicit; closing the coach or pressing Stop BOB ends its speech. It provides generic prompts and a self-check, not generated answers or automatic grading.

The standalone practice preview lets a teacher preview both student introduction and on-demand help, then open a student board with page navigation. Video organizers with a valid teacher-entered link have an embedded player next to editable practice note fields. Notes stay in their boxes while the video plays and are included as editable text in the JSON export. Other practice organizers are visual previews; the full native platform provides drawing, formatting and assignment saving. No student accounts or live editing API are used.

## Watch and take notes

The whiteboard maintains a single privacy-enhanced YouTube iframe for each active video object on the current page. Drawing, text edits, object redraws and zoom update its geometry without reloading the player. Built-in playback, pause and seek controls remain usable while notes are entered. Changing/removing the video, changing pages or closing the whiteboard removes the old player. Video organizers reserve space next to and below the player for notes. Playback availability depends on Chromebook filters and YouTube embedding permissions; test with a school-approved video on an actual Chromebook before release.

## Guardrails and unfinished work

The teacher selects whether to open the new board and confirms before replacing a nonempty one. The stored catalog is never mutated. Saved prompts/templates are specific to the current teacher key **in this browser only**; a future backend is needed for account-synced sharing. Assignment pages now carry bounded teacher-controlled organizer coaching metadata; student saves cannot overwrite it. No changes to account permissions or database schema were made. The preview does not implement student voting, Notebook/Evidence Vault integration, granular per-element permissions, a dynamic graph editor, live/scheduled voting state, or grade-specific student tool filtering. Data Detective is presently a graph planning organizer only. All these require further implementation and privacy/reliability testing. No live deployment or generated public-site bundle is included in this draft.

## Checks

`node --test tests/platform/thinking-template-studio.test.mjs` checks catalog, native object bounds, page payload budget, required templates, editable copies, and strict YouTube link validation. `node --check platform/scripts/platform-app.mjs` checks the source integration. The practice renderer was also visually checked on representative native organizer previews. The coaching tests also check all templates, custom prompts, support-level limits, and the backend assignment/save/reload round trip including attempted student override. Video player regression tests verify iframe identity across note edits, drawing, cloned objects and zoom, and removal on page/video changes. Browser UI/end-to-end class testing is still required before release.

The practice file must be served over HTTP(S) to test YouTube playback. Local HTML and sandboxed file previews may not send the website referrer required by YouTube. The hosted private rehearsal lets a teacher test a validated video ID without affecting the live platform; if the video itself disables embedding or a school filter blocks it, use another approved video. Link-format validation is not a guarantee of playback.

## Adding pictures to any organizer
Copy an image (or screenshot) and press Ctrl+V on Chromebook/Windows or Command+V on Mac while the studio is open. Click the preview first to choose its starting location. Import image also accepts a local image file. Plain text paste remains unchanged. Images can be selected, dragged, resized with the blue corner or size slider, moved with arrow keys, and removed. The studio supports up to six optimized raster images per organizer. Imported pictures are stored as native editable image objects, not a flattened image of the board; saved templates retain their pictures within the browser. The existing assignment media-upload path handles them on the native platform. The practice browser was tested for real clipboard paste, resizing, dragging, save/reload, ordinary text paste, and display of the picture after opening the board.

## Feedback and grading rehearsal

The standalone studio includes **Feedback & grading**, a fictional classroom rehearsal for organizers/whiteboards, writing/Notebook, Think & Vote, and STEM/Evidence Vault. BOB offers on-demand evidence-presence checks during work and a strength/next-step/question on submission, either immediately, after one hour, or disabled (teacher-only extended review). The teacher can review any submission, use an editable draft comment, customize three criteria and optionally assign ratings. BOB does not evaluate accuracy or assign grades.

Choose three random students without repeats until the class cycle is complete; selections remain in the review queue until actual teacher feedback is sent. Manual feedback also counts, and a last partial group is supported. Choose whether to restart selection each new school day or carry the unfinished cycle forward. Students see their private unread feedback count, distinct teacher and BOB messages, text-to-speech and the option to revise. Earlier feedback is preserved with its submission history. The practice data is local to this browser with fictional names; the demo clock simulates delayed delivery. Production requires shared assignment/evidence adapters, authorized per-student records, server-side scheduled delivery, and unread indicators on Bobiscool dashboard, activity cards, Notebook and Evidence Vault. No real grades or teacher notifications are sent. Run `node --test tests/platform/feedback-workflow.test.mjs` for feedback logic checks.
