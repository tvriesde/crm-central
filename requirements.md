# CRM requirements

**Status: ready**  
**Source: tvriesde/crm-central#1; session d3a6460b0de2**  
**Work location:** repository root. This is a new application; the existing README contains no CRM behavior to preserve. No material unknowns require a maintainer decision.

## Actors, outcome and prerequisites

A small-business user manages their own CRM in one browser on one device. The outcome is a usable, persistent CRM rather than a visual prototype. The user needs a modern browser with JavaScript and usable localStorage, and a way to serve the files as a static site. An exported backup file is needed to restore data. No account or network service is involved.

## Requested behavior and flows

1. Create a company and contact, link them, then create a linked lead or opportunity and a follow-up task. Find and edit records through their lists and detail views; after reload, find the same data and links.
2. Record calls, meetings, emails and notes against relevant records. Review related activities and opportunities from contacts and companies. Update pipeline stages and complete tasks; review the resulting dashboard and reports.
3. Search, filter and sort relevant lists. Archive or delete contacts and companies, confirming destructive actions; review archived records when needed.
4. Export all CRM data to JSON. Select a backup, review a warning and explicitly confirm replacement. Invalid files or a failed storage write must not partially replace the existing data.
5. On invalid input, show actionable validation without discarding entered values. On unavailable or full storage, clearly report that the change was not saved; do not display a success claim. The user can retry after resolving storage or use an existing backup.

## Practical assumptions and business rules

- Start with an empty CRM and useful default stages. Do not automatically load sample records. If sample data is offered, identify it as synthetic and never overwrite existing data.
- Names are required for contacts and companies. Other requested details are optional; validate nonempty email and website inputs and provide useful error messages. Support tags and notes as user-entered text.
- A contact can link to one company; a company can have multiple contacts. A lead or opportunity is a pipeline record classified as a lead or opportunity, initially linked to at least one contact or company. Owner is free text, not an account. Value is a nonnegative amount; an empty value is allowed and contributes zero to totals. Expected close date and other nonessential details may be blank.
- Archiving hides a contact or company from default active lists without deleting it or its relationships. An archived filter makes it discoverable and it can be restored. Deleting a contact or company requires confirmation and unlinks it from surviving records rather than silently deleting those records. If it was the last linked entity, the surviving item remains visibly unlinked and can be relinked; deleting a company also unlinks its contacts. Show the consequence before confirmation.
- Stages are configurable, including at least one open stage and terminal won and lost stages. A stage has a name and an open, won or lost classification. Users may add, rename, reorder and remove stages, but may not remove the last stage of a classification; before removing a stage containing records, reassign them to another stage. A record's current stage determines whether it is open, won or lost. Changes persist and are included in backups.
- Activities have a type, content and date, and link to at least one relevant contact, company or pipeline record. Tasks have a title, due date, priority and completion state, and may be linked to relevant records. A task is overdue when incomplete and due before the user's local current date; it is upcoming when incomplete and due today or later. Completed tasks are not upcoming or overdue.
- Reports group current pipeline records by stage and won/lost classification, showing counts and total values. Date filters apply inclusively to expected close dates; records without a date are included when no date filter is set and excluded when a date filter is active. Explain this basis in the interface; it is not historical conversion reporting.
- Import accepts the application's complete, versioned JSON backup only after validating its shape, field values and references, including supported unlinked records. Export includes all records, relationships and stage configuration, including archived and completed items. Failed parsing, validation, cancellation or persistence leaves the previously saved dataset unchanged.
- User-provided content is treated as text, not executable markup. Browser data is not synchronized, authenticated or encrypted by this app and is not protected against access by others with access to the browser or device.

## Numbered acceptance criteria

1. The application runs from a static local web server using only local HTML, CSS and JavaScript assets, with no build, backend, accounts, CDN or external network dependency.
2. A user can create, view, edit, archive, restore and delete companies and contacts. Forms support name, email, phone, address, website, tags and notes; required and invalid values receive helpful feedback without losing other entered values.
3. A user can link a contact to a company and see the association, related activities and related pipeline records from the relevant contact and company views.
4. Contact and company lists support search, relevant filters including archived records, and sorting. Archive preserves data and links; delete requires confirmation, explains the unlinking effect, and preserves surviving records as described above.
5. A user can create and edit a lead or opportunity linked to a contact or company, recording title, value, expected close date, status, owner and notes. Required fields and invalid dates or negative values are rejected with helpful feedback. A record made unlinked by deletion remains visible and can be relinked.
6. A pipeline overview shows records by stage and exposes record details. A user can move a record among configured open, won and lost stages and see its current status and value reflected in the overview.
7. A user can add, rename, reorder and remove stages under the rules above; stage changes and any reassignment are retained after reload and do not silently discard pipeline records.
8. A user can record and view dated calls, meetings, emails and notes against relevant records, with useful validation and empty states.
9. A user can create and edit follow-up tasks with due dates and priorities, link them to relevant records, and mark them complete. A central view separates upcoming and overdue incomplete tasks according to the stated date rules.
10. The dashboard shows the count and total value of open pipeline records, upcoming and overdue tasks, and recent activity. Changing a stage or completing a task updates the displayed results; empty sections explain that there is no data.
11. Sales reports show counts and values by stage and won/lost status, support inclusive date filters on expected close date, and explain how undated records are handled. Invalid date ranges produce a helpful error.
12. Relevant record views provide working search, filters and sorting, and allow existing records to be found and edited. No matching results produce a clear empty state.
13. Creating a company, linked contact, opportunity and task, then reloading, retains their fields and associations. Edits, stage configuration, activities, task completion and archival also persist across reloads and browser restarts when storage is available.
14. Export produces a downloadable complete JSON backup. Restoring a valid backup after an explicit replacement warning and confirmation restores all exported records, links, archived/completed states and stages, including after reload.
15. Canceling restore, selecting invalid or unsupported JSON, or encountering a failed restore write leaves the previously saved data unchanged; errors are visible and no partial import or false success is shown.
16. When localStorage is unavailable or full, affected saves visibly fail without a success message. The interface does not present an unsaved change as persisted and retains previously saved data.
17. The interface explains storage in this browser on this device, loss if browser data is cleared, lack of synchronization, the need for regular backups, and the absence of authentication, encryption and protection for sensitive customer data. Any sample data is explicitly labeled and cannot overwrite existing data.
18. Desktop and mobile layouts remain usable; controls have accessible labels, keyboard navigation and visible focus, and text has readable contrast. Forms and destructive actions are keyboard operable, with clear validation, success and error states.
19. User documentation explains static-site startup, main workflows, backup and restore, and the local-only security and data-loss limitations. Core workflows are tested, including persistence, import/export, form validation and unavailable/full storage errors.

## Out of scope

Multi-user access, accounts, authentication, synchronization, encryption, server/database storage, external integrations, telemetry and production customer data are excluded. No automatic communications or historical conversion analytics are requested.

## Verification handoff

No commands or browser checks can be run by the Business Analyst in this environment. The tester should execute the core flows and simulated unavailable/full localStorage, valid/invalid/canceled imports, failed restore writes, static/offline operation, mobile layout and keyboard accessibility against the delivered application; record evidence in the session verification artifact.
