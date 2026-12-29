# CRM scope decision

**Source:** tvriesde/crm-central#1; session d3a6460b0de2  
**Scope verdict:** `ready`  
**Design status:** `design: ready` for this session; no human review requested.  
**Delivery verdict:** pending implementation and verification.

## User outcome

A small business can manage customers, sales and follow-ups day to day in one browser, retain its work locally, and back up and restore the complete CRM without a server or external service.

## Smallest valuable scope and must-haves

All requirements.md acceptance criteria **AC 1-19 are must-haves**; none are deferred or waived. The smallest acceptable delivery is the complete, locally persistent workflow specified by those criteria:

- Static, offline-capable HTML, CSS and vanilla JavaScript with no build step, dependencies, backend, accounts or network services (AC 1).
- Contacts and companies with the requested fields, validation, links, related records, search, filters, sorting, archive/restore and confirmed deletion with preserved surviving records (AC 2-4, 12-13).
- Linked leads and opportunities with fields, pipeline overview, open/won/lost stages and persistent stage configuration, including safe reassignment when removing a used stage (AC 5-7, 12-13).
- Dated activities and editable, completable follow-up tasks, with upcoming and overdue views and the specified dashboard and date-filtered sales reports (AC 8-11, 13).
- Complete versioned JSON export and validated, explicitly confirmed, all-or-nothing restore; visible storage failures without false success; browser-local data and security limitations explained (AC 14-17).
- Responsive, accessible, keyboard-operable workflows, helpful validation and states, user documentation, and core workflow testing including persistence, import/export, validation and storage failures (AC 18-19).

The detailed rules, acceptance criteria and interaction design in requirements.md and design.md remain authoritative. In particular, preserve entered form values on validation or storage failures and retain saved data when restore fails.

## Exclusions and tradeoffs

- No multi-user access, accounts, authentication, synchronization, encryption, server/database storage, external integrations, telemetry, automatic communications or production customer data.
- Start empty; optional sample data must be synthetic, clearly labeled and never overwrite existing records. No sample-data feature is required.
- A contact links to at most one company; owners are free text. Deleting a contact or company unlinks rather than cascades surviving records, which remain visible and relinkable.
- Reports summarize current records using expected close dates, not historical conversion events. Undated records appear only without a date filter. No drag-and-drop is required; stage controls must work with a keyboard.
- Browser storage is device- and browser-specific, can be cleared or unavailable, and does not provide sensitive-data protection. Regular backup is essential; the app must not imply cloud backup or security.

## Rationale and decisions

`ready`: The brief, requirements and design cover the requested outcome, constraints and acceptance criteria without a material open question or requested human review. The practical assumptions above are documented choices, not reductions in requested scope. No maintainer decision is needed before architecture and implementation.

## Delivery review and verification handoff

Delivery review has not occurred. Do not mark `ship` unless current implementation meets every must-have, design status remains acceptable, verification passes, and core-flow evidence covers persistence, pipeline/task/dashboard updates, search and editing, backup/restore, invalid input and storage errors. Verify static/offline operation, mobile and keyboard accessibility, and documentation as specified in requirements.md. This scope review could not run commands or browser checks; the tester must execute and record them in the current session's verification.md. Record any unmet criteria, missing evidence or remaining material risks as `hold` with follow-up items.
