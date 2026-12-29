# CRM interface design

**Source:** tvriesde/crm-central#1; session d3a6460b0de2  
**Status:** `design: ready`  
**Acceptance criteria covered:** requirements.md AC 1–19.  
**Review:** No human review requested.  
**Existing interface:** None; this is a new application.

## Design direction

Build a calm, work-focused CRM with persistent global navigation, clear page titles, prominent primary actions and compact, scannable records. Use semantic HTML, local assets, responsive CSS and only useful vanilla JavaScript. Keep every view operable without network access. Use plain language, readable contrast and visible focus; do not rely on color alone for statuses. Do not load sample records automatically.

## Desktop layout (wide viewport)

```text
┌──────────────────┬──────────────────────────────────────────────────────────┐
│ CRM Central      │ Page title                       [Primary action]        │
│                  ├──────────────────────────────────────────────────────────┤
│ Dashboard        │ Search…       Filters…       Sort…                       │
│ Contacts         │                                                          │
│ Companies        │ Main content: list/table, pipeline, report or dashboard   │
│ Pipeline         │                                                          │
│ Tasks & activity │ Record rows/cards open a detail view; edit in a form      │
│ Reports          │                                                          │
│ Settings         │                                                          │
│                  ├──────────────────────────────────────────────────────────┤
│ Local data note  │ Status/feedback messages appear near the action/content  │
└──────────────────┴──────────────────────────────────────────────────────────┘
```

Keep the navigation column stable while the main content scrolls. Lists should prioritize names/titles, company or linked-record context, key status/date and an explicit row action. Use a details page or side panel with a clear heading, related records and activity; do not hide essential controls in hover-only actions. Use confirmation dialogs for deletion and import replacement.

## Narrow layout (mobile)

```text
┌─────────────────────────────────────┐
│ [Menu] CRM Central     [New record] │
├─────────────────────────────────────┤
│ Page title                          │
│ Search…                             │
│ [Filters] [Sort]                    │
│                                     │
│ Stacked record cards                │
│ Name/title       Status             │
│ Company/date     [Open] [More]      │
│                                     │
│ Forms and details stack vertically  │
│ Local-data notice / feedback        │
└─────────────────────────────────────┘
```

The menu button opens a labeled navigation drawer with the same destinations as desktop and closes after navigation. Keep search and the primary action reachable without horizontal scrolling. Replace wide tables and multi-column pipeline boards with stacked cards or stage sections; provide a stage selector/action on each opportunity card. Dialogs fit the viewport, scroll internally when needed and keep their actions visible. Do not require drag-and-drop.

## Navigation, controls and interaction copy

Use these destination labels consistently: **Dashboard**, **Contacts**, **Companies**, **Pipeline**, **Tasks & activity**, **Reports**, **Settings**. Identify the current destination visually and with `aria-current="page"`.

- **Dashboard:** show open opportunity count/value, overdue and upcoming task summaries, and recent activity. Summary links open the corresponding filtered list. Empty copy: “No opportunities yet. Add one to start your pipeline.” / “No upcoming tasks.” / “No overdue tasks.” / “No recent activity yet.”
- **Contacts / Companies:** labeled search (“Search contacts” / “Search companies”), filters, sort selector, and **Add contact** / **Add company**. Each record opens details; **Edit**, **Archive**, **Restore**, and **Delete** are explicit actions. Archived records are excluded by default and discoverable with an **Archived** filter. Empty search result: “No records match your search or filters.” Initial empty state offers the relevant add action.
- **Pipeline:** show opportunities grouped by stage with each stage's count and value; include leads in their own labeled classification or stage-consistent grouping. **Add opportunity** / **Add lead** opens the same record form with its type clear. Each card opens detail and exposes **Edit** and a labeled **Move to [stage]** control. Won and lost stages are plainly labeled and visually distinct beyond color. Stage configuration is in **Settings**.
- **Tasks & activity:** separate **Overdue**, **Upcoming**, **Completed**, and activity history. A task row has a completion checkbox labeled “Mark [task title] complete”, due date, priority, linked record and **Edit**. Offer **Add task** and **Log activity**; activity type is explicit (call, meeting, email or note), and activity content is shown as text.
- **Reports:** provide **From** and **To** date inputs and **Apply dates** / **Clear dates**. Explain beside the controls: “Dates filter expected close dates. The range is inclusive; undated opportunities appear only when no date filter is set.” Show counts and values by stage and won/lost status. Invalid range copy: “End date must be on or after start date.”
- **Settings:** configure stages and present data-management controls: **Export backup**, **Import backup**, and a persistent local-data/security notice. Stage removal prompts for reassignment where records use that stage and prevents removing the last stage of a classification.

Forms use visible labels, required indicators and concise helper text. Contact/company fields: name, email, phone, address, website, tags and notes; contact also has a company selector with an option for no company. Opportunity/lead fields: title, type, linked contact and/or company, value, expected close date, stage/status, owner and notes. Task fields: title, due date, priority, links and completion state. Activity fields: type, content, date and links. Place **Save** and **Cancel** after fields; preserve entered values after validation or storage errors. Use a selector rather than free-text stage input so only configured stages can be chosen.

Exact confirmations and outcomes:

- Archive: “Archive this [contact/company]? It will be hidden from active lists. Related records will remain.” Actions **Cancel** / **Archive**.
- Delete: “Delete this [contact/company]? Related records will remain, but links to this record will be removed.” Actions **Cancel** / **Delete**.
- Import: “Importing replaces all CRM data in this browser, including archived records and settings. Export a backup first if you may need the current data.” Actions **Cancel** / **Choose backup**. After selecting and validating a file, show a second confirmation: “Replace all current CRM data with this backup?” Actions **Cancel** / **Replace data**. No write occurs before confirmation and full validation.
- Success messages only follow a successful save: “Contact saved.” / “Company saved.” / “Opportunity saved.” / “Task saved.” / “Activity saved.” / “Task marked complete.” / “Backup exported.” / “Backup restored.”

## Keyboard, focus and accessible behavior

DOM order follows the visual order: skip link, app header/menu, primary navigation, page heading and primary action, search/filters, content, then footer/local-data notice. Use native links, buttons, inputs, selects and checkboxes, with explicit persistent labels; placeholders are not labels. Use headings in hierarchical order, semantic landmarks, table headers for any true data table, and accessible names for icon-only controls. Include a “Skip to main content” link.

All actions are keyboard operable. Tab follows DOM order; Enter/Space activate native controls; Escape closes an open dialog/drawer and returns focus to its opener. On dialog open, move focus into it and keep tab focus within; on close, restore opener focus. Provide a visible high-contrast `:focus-visible` indicator, never remove outlines without a replacement. Announce inline validation and async-style status messages via an appropriate live region; associate field errors with inputs using `aria-describedby` and `aria-invalid`. Ensure state is conveyed in text/icons as well as color, including task completion, archive and pipeline status.

## Empty, validation, error and success states

- **Empty CRM:** explain that records will appear after creation; show a useful primary action. Never seed or replace records silently.
- **No matches:** retain current search/filter values and show “No records match your search or filters.” Provide a clear-filters action where applicable.
- **Validation:** show a form-level instruction and field-level errors beside the relevant control; focus the first invalid field, keep all other values, and explain how to correct it (for example, required name, valid email/website, nonnegative value, valid date range, required link). Do not use a success message on failure.
- **Storage unavailable/full:** display a persistent, clearly visible error near the form and global status area: “Could not save your changes. Browser storage is unavailable or full. Your changes were not saved.” Retain form input for retry, and do not update the UI to imply persistence.
- **Import:** distinguish unreadable/unsupported JSON, invalid backup content/references and failed storage write. Say the existing data was not replaced when validation/write fails; do not report partial success. Cancel leaves current data unchanged.
- **Success:** after a confirmed successful operation, announce a concise success message and refresh the relevant list/detail/dashboard. Keep focus predictable; do not unexpectedly move it on routine saves.

## Persistent data notice

Show this notice in Settings and make it readily discoverable from the app shell: “Your CRM data is stored in this browser on this device. It is not synchronized, and clearing browser data can erase it. Export backups regularly. This app does not provide authentication, encryption or protection for sensitive customer data.” The notice must not imply account security or cloud backup.

## Open questions

None. Requirements specify the material behavior and no maintainer review is pending.
