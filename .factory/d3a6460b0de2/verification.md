# Verification report

**Status:** `fail`  
**Source issue:** tvriesde/crm-central#1  
**Tested revision:** `8697ea5` (working tree clean; no implementation files changed during this tester turn)  
**Environment:** static Python HTTP server, browser checks at 1440px and 390px, synthetic records only.

## Implementation snapshot

| Path | SHA-256 |
| --- | --- |
| `index.html` | `44cf5f464bd078a0fef63ac93dfd93c139d3a8d5f7a2c318203dd6ab2840a4ce` |
| `app.js` | `c592eb600256da9fd5ff7abc1d87f1e4a864f88d927038d385d9e182424c27e7` |
| `styles.css` | `9c3eaae77da20e3b7e170a1d37eec27e8b4aee9db6283833911830abac041a4c` |
| `README.md` | `8fd95a1040ccce3327ae89bca9c4c378182bf05e3fca8231c74533d0f5d8516f` |
| `favicon.svg` | `0bdb6476d6792cf6ae94be780221470380a93753e89b0c641b210eff088cfda9` |

## Evidence by acceptance criterion

| Criterion | Result | Observed evidence |
| --- | --- | --- |
| AC1 | Pass | Served as a static site; HTML, CSS, JS and SVG favicon loaded from the same origin. No CDN or other app network dependency observed. `node --check app.js` passed. |
| AC2 | Pass | Created company and contact with details, linked them, edited contact notes, archived/restored then deleted the company, and deleted the contact. Required-name and invalid-email errors appeared while retaining entered values. |
| AC3 | Pass | Contact and company details showed their association, related opportunity/task/activity, and related-record links. |
| AC4 | Pass | Contact search matched a record; company Archived filter and Recently added sort worked. Archive/delete confirmation copy was observed; company deletion removed links but preserved contact and pipeline/task records. |
| AC5 | Pass | Created and edited an opportunity, set value/date/owner/notes and links, then relinked a record after contact deletion. A lead with an empty close date was also created. |
| AC6 | Pass | Moved an opportunity to Won; pipeline and detail showed its status and $25,000 value, and dashboard/report totals reflected the stage. |
| AC7 | Partial | Added a stage and removed a stage containing a record after prompt-based reassignment; record remained in the selected destination. Rename, reorder, and last-stage guard were not individually exercised. |
| AC8 | Fail | A UI-created linked email activity appeared in history and related details. However, the importer accepted an activity with no contact, company or opportunity link; see finding below. The resulting activity has a broken `/#opportunity:` link. |
| AC9 | Pass | Created a linked high-priority task, reloaded to verify its details, completed it, and created an overdue task. Work view grouped overdue/completed items and dashboard showed overdue count 1. |
| AC10 | Pass | Dashboard showed open pipeline count/value and upcoming/overdue counts; moving an opportunity and completing a task updated the shown values. Recent activity was displayed. |
| AC11 | Pass | Reversed date range produced “End date must be on or after start date.” An inclusive one-day range counted the record closing on that date; undated lead was excluded with a date filter and included when dates were cleared. Won/lost totals were visible. |
| AC12 | Pass | Search/filter/sort in directories and pipeline returned the matching records; contact editing was saved and verified after reload. |
| AC13 | Pass | Company/contact/opportunity/task data and links survived reload; contact edit also survived reload. |
| AC14 | Pass | Export action downloaded a dated JSON backup and announced success. A valid versioned backup was confirmed and restored; restored state appeared in storage/UI. |
| AC15 | Fail | Unsupported-version JSON was rejected; canceled import and a simulated quota failure left saved state unchanged. But the malformed unlinked-activity backup described below was accepted and replaced data. |
| AC16 | Partial | Simulated `QuotaExceededError` on save showed a persistent error, “changes were not saved” status, retained form value and no persisted record. Unavailable-storage read/startup path was not separately exercised. |
| AC17 | Pass | Clean isolated browser context started empty. README and Settings explain device-local storage, data-loss risk, no synchronization, backups and no authentication/encryption/sensitive-data protection. |
| AC18 | Pass | At 390px document width equaled viewport; menu opened/closed and Escape returned focus. Keyboard Tab showed a 3px visible focus outline. Form labels and inline validation were observed. Screen-reader testing was not run. |
| AC19 | Partial | Core persistence, pipeline/task/dashboard, search/edit, backup/restore, validation and write-error flows were manually exercised. No automated test suite was present/run; stage rename/reorder and inaccessible-storage read were not tested. |

## Findings

### AC8 / AC15 — importer accepts activity without a required record link (medium)

**Steps:** In a clean isolated browser context, open Settings and choose a JSON backup with `version: 1`, empty companies/contacts/opportunities/tasks arrays, valid open/won/lost stages, and one activity `{ "id":"unlinked-activity-qa", "type":"note", "date":"2026-12-29", "content":"Unlinked activity validation QA", "contactId":"", "companyId":"", "opportunityId":"" }`. Confirm replacement, then open Tasks & activity.

**Expected:** Reject the backup because a new activity must link to at least one relevant record, leave the prior dataset unchanged, and show a validation error.

**Actual:** The app announced “Backup restored.” and replaced state. Activity history displayed the unlinked note with a “View related record” link to `/#opportunity:`, which leads to a missing record. This violates the activity-link rule and allows an invalid backup to replace existing data.

## Checks not run

- Individual checks for stage rename, reorder and last-stage-of-classification guard.
- Browser storage read-denial/unavailable-on-startup simulation (write quota failure was tested).
- Full screen-reader/assistive-technology review; all other listed accessibility checks were browser/manual.

## Final verdict

`fail` — the CRM's main workflows and failure handling worked in the observed checks, but AC8 and AC15 remain blocked by the reproducible invalid-activity import above. No implementation changes were made by the tester. The Python server and browser tabs started for verification were stopped/closed.
