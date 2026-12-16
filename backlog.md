# Project Planner backlog

## PP-01 — Read-only project Gantt view

- Priority: P1
- Status: Implemented; staging and release checks pending
- Add a Gantt view inside the existing Project Planner Desk page; reuse its selected project and permission-filtered task data.
- Default to chronological order: expected start date ascending, expected end date then task ID for ties, undated tasks last. Offer the existing hierarchy order as an alternative.
- Display task names, planned start/finish, timeline bars and milestones; ensure calendar alignment across months and show undated/invalid ranges without misleading bars.
- Show all tasks, including dates outside the project's expected dates; use theme-aware colors and independent horizontal/vertical scrolling.
- Keep the editable task grid, selections, saved sequence, dependency actions and scheduling logic unchanged. Switching views must not persist ordering or call a write API.
- Acceptance: test descending input, ties, undated tasks, calendar boundaries, milestones, hierarchy order, unchanged source arrays, and view switching; verify the Desk page on a staging site.
- Scope: UI-only; no new DocTypes, analytics or navigation destinations.
