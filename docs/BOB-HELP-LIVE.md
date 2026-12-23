# Bob’s Ask 3 Before Me — classroom web integration

This release moves the approved help flow from the Mac-only fictional
rehearsal into the actual Thinkery cards and floating/inline BOB toolbox.
It uses the current authenticated classroom session, released activity
directions and teacher-authored resources. It never serves the fictional
rehearsal API, copies fictional students, or changes a school filter.

- Teacher dashboard → Student search settings: choose the grade and search
  providers for the selected class; save. Search is off until enabled.
  Kiddle is eligible K–3; KidzSearch grades 3–12; Google is an optional
  teacher choice and requires district-managed filtering. Grade 3 overlaps.
  The authenticated redirect re-reads the current policy and sends no
  student identifier, question or query to external sites.
- Thinkery card → Help, or activity player → Help / Float BOB → Help:
  choose a question type and three distinct strategies. Reread the actual
  directions; open tutorial/example/reference links the teacher assigned
  with those labels. No fabricated app-specific tutorials are introduced.
  If none has been assigned, the student can choose other strategies.
  Change my mind does not count as an attempt. Drafts persist in the
  current signed-in page session and reset on classroom/account change.
- Regular requests are saved to the existing private classroom messages with
  activity title, question, and tried-source summary. A safety/personal
  request can bypass the scaffold and is marked urgent. An immediate danger
  prompt tells the student to find an adult nearby; this isn't an emergency
  dispatch service. Teacher-only messages show newest first with priority
  status and abbreviated roster name plus selected Bob alias.
- The server validates distinct strategies and rechecks search permissions.
  The strategies are student self-reports; the platform does not monitor
  search queries or browser activity. Direct outside URLs remain subject to
  school controls.
- Uses the existing revisioned `BOB_STUDIO.bob_looks` settings table in a
  separate `bob-help-search` class namespace. Existing notes and replies
  remain in their current storage. No new production database or secret,
  native access grant, Apple device enrollment or real Watch mirroring is
  introduced. The native Teacher Pocket live connection, queue status and
  group-help actions remain isolated in the separate staging branch until
  its scoped backend, privacy review and device testing are completed.

Validation:
```sh
node --test tests/bob-toolbox.test.mjs tests/platform/bob-help-live.test.mjs tests/platform/thinkery-time.test.mjs
```

The activity-player regression suite has three pre-existing failures on
the parent commit (obsolete integration assertions and prior popup launch
expectations); the same three fail after the change. New help, capture and
class authorization tests pass.
