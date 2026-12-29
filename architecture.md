# CRM architecture plan

**Source:** tvriesde/crm-central#1; session d3a6460b0de2  
**Status:** ready for implementation  
**Inputs:** `.factory/d3a6460b0de2/brief.md`, `requirements.md`, `scope.md`, `design.md`  
**Existing implementation:** none; checkout contains only a minimal `README.md`. There is no behavior or data format to preserve.

## Approach

Build a single-page CRM served as a plain static site, with semantic HTML, local CSS and vanilla JavaScript. Keep the UI, data logic and storage adapter in one small application module, render user-controlled values as text, and use native forms/controls and dialogs. Navigation changes the active view without a build step or network request. No sample records are seeded.

Persist the complete application state as one versioned JSON value under one localStorage key. This bounds writes and backup/restore to one dataset: validate proposed state fully, write it, and only then publish it in memory and render success. Catch and surface storage read/write failures; preserve entered form values after failed saves. Never represent a failed write as saved. On startup, show a clear storage error rather than silently presenting an empty CRM if loading existing state fails.

## Files to create or update

- `index.html` — app shell, skip link, navigation, main landmark, live status area, initial storage/data notice, and app entry point with relative local asset references.
- `styles.css` — desktop navigation/content layout, responsive narrow-screen navigation and stacked cards/forms, dialogs, status treatments, readable contrast and visible keyboard focus.
- `app.js` — versioned data model, localStorage access, validation and relationship-safe mutations, view rendering, interactions, reporting, and JSON backup/restore.
- `README.md` — static startup instructions, core workflows, backup/restore steps, and local-only storage, data-loss, synchronization and security limitations.

No package manifest, build output, third-party library, remote asset, backend, or external service is needed.

## State and data

Use one normalized state object with a schema version and arrays for contacts, companies, pipeline records, tasks and activities, plus configured stages. Give records stable unique IDs and created/updated dates where useful. Store contacts' optional company reference; pipeline records' optional contact and company references, type (lead/opportunity), value, expected close date, stage ID, owner and notes; task/activity links to relevant records. Contacts and companies contain the requested details, tags, notes and archived state. Tasks carry due date, priority and completion state; activities carry type, content and date. Stages carry name, classification (open/won/lost) and order.

Use a documented default set of open, won and lost stages for a new empty CRM. Validate stage references, required fields, supported values, unique IDs and relationship references on edits and backup restore. Permit explicitly supported unlinked pipeline records after contact/company deletion. Removing a used stage requires reassignment before mutation; prevent removal of the final stage in any classification. Archive records without changing links. Confirm deletion, then remove the entity and unlink survivors without cascading deletion; deleting a company also unlinks its contacts.

Storage writes are full-state replacements. For each mutation, create and validate a candidate state, serialize and call `localStorage.setItem`, then update rendered/in-memory saved state only after that succeeds. A write exception leaves prior persisted/in-memory data intact and the form available for retry. Backup export serializes the whole state, including archived/completed records and configuration, into a downloadable local JSON file. Restore parses and validates a complete supported version and all references before the second explicit confirmation; write the candidate as one value before changing the displayed state. Invalid input, cancellation or failed write must leave existing state unchanged and report the failure.

## Views and interactions

- **Dashboard:** derive open count/value, upcoming and overdue incomplete tasks by local date, and recent activity from saved state. Links lead to corresponding filtered views.
- **Contacts and Companies:** searchable, filterable, sortable lists with empty/no-match states; create/edit detail forms; association/related-record context; archive/restore and consequence-confirmed delete actions.
- **Pipeline:** cards or stage sections with record count/value and clear open/won/lost classification. Include leads clearly as lead records, expose details and native stage selection for moving records, and provide create/edit flows.
- **Tasks & activity:** separate overdue, upcoming, completed and activity history; add/edit task, complete task and log dated call/meeting/email/note against relevant entities.
- **Reports:** aggregate count/value by current stage and won/lost classification. Inclusive date filtering is on expected close date; explain undated behavior and reject reversed ranges.
- **Settings:** stage configuration with safe reassignment, export/import controls and persistent data/security explanation.

Keep search/filter/sort selections in view state, not persistent CRM data. Use native dialog behavior or an accessible equivalent for destructive and restore confirmations. Use only text insertion for untrusted strings; do not inject record content as HTML.

## Accessibility and responsive constraints

Follow `design.md`: skip link; semantic landmarks and heading order; labeled native inputs/buttons/selects; `aria-current` on the active destination; live status/errors; field error associations and invalid state; first-invalid-field focus; visible `:focus-visible`; keyboard-operable controls and dialogs with focus entry, Escape dismissal and focus return. Never convey archive, completion or stage only by color. At narrow widths, collapse navigation behind a labeled menu and stack cards, forms and pipeline sections without horizontal page scrolling; keep primary actions reachable. Ensure dialog content can scroll within the viewport.

## Verification plan and handoff

The tester should verify against requirements.md AC 1-19 and record evidence in `.factory/d3a6460b0de2/verification.md`:

1. Serve the root as a static site; load with network disabled and confirm local assets and all navigation work.
2. Create company, linked contact, opportunity and task; reload and verify all fields and associations. Edit/search/filter/sort records and verify archive/restore and confirmed deletion/unlink behavior.
3. Move a pipeline record among open/won/lost stages, configure/reassign stages, complete a task, and confirm dashboard and report summaries update and persist. Check inclusive report date boundaries and undated records with/without filters.
4. Add and view each activity type; verify upcoming, overdue and completed task groupings against local date.
5. Export a complete backup, change state, restore with confirmation and verify relationships/configuration/archived/completed records. Test canceled replacement, malformed/unsupported JSON, invalid references, and simulated storage write failure; confirm prior saved state remains unchanged in every failure case.
6. Test required/invalid form fields, retained form values after errors, unavailable/full localStorage read/write paths, and no false success messages.
7. Check keyboard-only flows, visible focus, labels/errors/live feedback, dialogs and focus return; inspect desktop/mobile layouts and the documented data limitations.

This agent cannot run commands or browser checks in this environment. No implementation or tests were changed in this architecture step; execution and verification remain for the developer/tester stages.