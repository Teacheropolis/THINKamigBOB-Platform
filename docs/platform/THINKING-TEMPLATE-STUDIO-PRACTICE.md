# BOB’s Thinking Template Studio — practice branch

## Try the existing whiteboard integration

Serve the repository using a local HTTP server. Open `platform/` in the teacher practice environment, open Classroom Whiteboard, choose **File → BOB’s Thinking Template Studio**. Choose a category and template, customize the headings/directions, and select **Open on whiteboard**. Use the existing whiteboard editing tools, **Save Board**, or class assignment controls. The Studio is not offered on the student whiteboard. The generated pages consist of ordinary editable whiteboard objects; no database migration is introduced.

The independent `preview/thinking-template-studio.html` is a fictional-teacher preview of the builder (not a live class or a full whiteboard). It can export a native whiteboard JSON document for developer inspection. It does not upload anything or access real accounts.

## Included

- CER, RACE, RACER, TAG peer feedback, OREO, sandwich paragraph, PEEL, POW, TREE, single/four/five paragraph, main-idea tree/house/web/pyramid, optional separate writing draft page.
- Short video notes for science, social studies, STEM, careers and general learning. A simplified three-heading option is available for each. Teacher-entered HTTPS YouTube links are checked and create a native video object; embedded playback still depends on network, school filters and video permissions.
- Universal note-taking organizers, Venn (2/3), Frayer with a central circle, cause/effect, experiment planning, groups/variables, visual numbered steps and other thinking organizers.
- Editable headings, topic, directions, layout, column count, 1–12 boxes; 18 reusable directions; quick build; local teacher-keyed saved prompts and templates. Existing native editing supports moving, sizing, formatting, images and videos.

## Guardrails and unfinished work

The teacher selects whether to open the new board and confirms before replacing a nonempty one. The stored catalog is never mutated. Saved prompts/templates are specific to the current teacher key **in this browser only**; a future backend is needed for account-synced sharing. No changes to permissions or assignment API were made. The preview does not implement student voting, Notebook/Evidence Vault integration, granular per-element permissions, a dynamic graph editor, live/scheduled voting state, or grade-specific student tool filtering. Data Detective is presently a graph planning organizer only. All these require further implementation and privacy/reliability testing. No live deployment or generated public-site bundle is included in this draft.

## Checks

`node --test tests/platform/thinking-template-studio.test.mjs` checks catalog, native object bounds, page payload budget, required templates, editable copies, and strict YouTube link validation. `node --check platform/scripts/platform-app.mjs` checks the source integration. The practice renderer was also visually checked on representative native organizer previews. Browser UI/end-to-end class testing is still required before release.
