# Consolidated release status — 2026-12-23

Production: PR #15, merge commit 6e4746acdf6e341b00050b934317b7137505f4d0.
Cloudflare Pages production deployment 664397e0-d5ff-4bb6-bf08-e155ab6a9c81 succeeded.

Production includes metallic dashboard navigation, schedule headings, count labels,
and teacher-selected numbered core priority order backed by existing lessonOrder.
Existing production Float BOB, safety screenshot capture/review, student help and
search settings are retained.

This branch is an integration candidate, **not** a production release. It combines
the approved classroom Catch Up Day, priority and make-up work, current website
list, teacher-specific reminders, and classroom app-access rules. It builds and
the 12 focused priority/access/workspace tests pass. Before production:
- Integrate with the latest main, preserving its updated teacher schedule controls.
- Deploy and test compatible auth-worker settings/routes in staging with isolated
  fictional students; verify student and teacher permissions and cancellation.
- Register only verified protected school app origins. Direct public URLs cannot
  be locked by the platform. Keep the user-facing claim consistent with that limit.
- Test each app's authorized evidence integration and preserve latest screen/window
  capture verification. Automatic app evidence remains on its own integration
  branches and is not part of this candidate.
- Teacher Pocket and school account testing remain independent; neither is included
  in this classroom release candidate.

The full production comparison had 70 baseline failures, unchanged after the safe
release; 448 tests passed. Resolve or triage those existing failures independently
before production release of the remaining server-dependent work.
