# Verification report

**Verdict:** `fail`  
**Source:** tvriesde/crm-central#1; session d3a6460b0de2  
**Tested revision:** `bc140efaefef0e5331b8b2cf4935f1deee449cc7` (implementation working tree clean).  
**Environment:** Python static HTTP servers and real Playwright browser contexts; synthetic records; desktop and 390px mobile. The servers and browser were stopped after testing.

## Implementation snapshot

| Path | SHA-256 |
| --- | --- |
| `index.html` | `44cf5f464bd078a0fef63ac93dfd93c139d3a8d5f7a2c318203dd6ab2840a4ce` |
| `app.js` | `6f2eeb3a7f30c45b0e809bd7cb9a7ff653fddcb04c8e72732ae2f2696dd0f19e` |
| `styles.css` | `9c3eaae77da20e3b7e170a1d37eec27e8b4aee9db6283833911830abac041a4c` |
| `favicon.svg` | `0bdb6476d6792cf6ae94be780221470380a93753e89b0c641b210eff088cfda9` |
| `README.md` | `2d9b67af462ab062d77b133e00f1825b2e89eed51a61ebb2a406d14e023d0ae2` |

## Previous finding retest

In a fresh browser context, created a prior company, imported the specified version-1 backup with valid stages and a note dated 2026-12-29 whose three record links were empty. Validation rejected it before any replacement confirmation; the alert identified the missing link, storage was byte-for-byte unchanged, and the note was absent from Tasks & activity. The original AC8/AC15 finding is fixed. Separately, deleting the sole contact linked to a UI-created note retained it as Unlinked with no broken related-record link; its new export included `unlinkedByDeletion: true` and restored successfully.

## Evidence by requirements.md criterion

| Criterion | Result | Current browser/manual evidence |
| --- | --- | --- |
| AC1 | Pass | Static Python server delivered local HTML, CSS, JS and favicon only; Pipeline navigation worked with network set offline after load. `node --check app.js` passed. |
| AC2 | Partial | Created company and contact; invalid email retained entered name and showed an inline error. Edited company notes, archived, filtered Archived, restored and reloaded. Deleted contact with confirmation. Did not repeat every field and both entity deletion paths in this retest. |
| AC3 | Pass | Linked contact to company and opportunity; contact detail showed company, opportunity and note. |
| AC4 | Partial | Company search, Archived filter, archive/restore and contact delete/unlink exercised. Did not independently repeat all sorting/filter combinations in this retest. |
| AC5 | Partial | Created linked opportunity with value and date; it survived reload and remained after deleting the contact. Negative value/date and relinking not repeated. |
| AC6 | Pass | Moved opportunity to Won; dashboard open count/value became 0 and report showed won 1 / $25,000. |
| AC7 | Pass | Renamed Proposal to Offer, reordered it, added Temporary, guarded removal of last Lost stage, and removed a used Temporary stage by reassignment to Qualified; order and reassigned opportunity survived reload. |
| AC8 | Pass | Created a linked note, observed it in related detail/history after reload, and retested invalid unlinked import and surviving deletion behavior as above. Other activity types were not individually repeated. |
| AC9 | Partial | Created high-priority dated task linked to opportunity, reloaded, completed it and observed Completed; overdue and task editing were not repeated this turn. |
| AC10 | Pass | Dashboard reflected stage and completion updates (0 open opportunities, 0 upcoming tasks) and showed recent activity. |
| AC11 | Partial | Won totals and $25,000 shown; reversed dates showed an error and inclusive one-day range counted the matching record. Undated handling not repeated. |
| AC12 | Partial | Company/contact search, archived filter and company editing worked; all view/sort combinations not repeated. |
| AC13 | Partial | Company, linked contact, opportunity, task and note survived reload; stage configuration, reassignment, task completion and company edit/restore persisted. Browser restart persistence was not separately exercised. |
| AC14 | Fail | Current export downloaded JSON with all created record types and restored, including a deletion-unlinked note with the new marker. A genuine version-1 export from the previous revision containing an activity unlinked by deletion was rejected; see finding 2. |
| AC15 | Pass | The specified malformed backup was rejected without replacing the prior dataset. Canceling a valid replacement and a simulated quota failure during valid restore preserved stored bytes; a replacement warning was shown. |
| AC16 | Fail | Simulated quota write failure showed an error, retained form input and no false success. Simulated startup read denial, however, allowed a subsequent save to overwrite existing data while claiming success; see finding 1. |
| AC17 | Pass | Fresh context started empty. Settings and README disclose browser/device storage, clearing, no sync, regular backup and no authentication/encryption/sensitive-data protection. |
| AC18 | Partial | At 390px document width matched viewport, menu opened, Escape closed it and returned focus with a solid outline. Native labels and inline validation observed. Full keyboard-only workflow, contrast measurements and screen-reader testing not repeated. |
| AC19 | Fail | README manually inspected and covers startup, workflows, backup/restore and limitations. Core flows were manually exercised; startup read-error and prior-backup restore exposed failures below. No automated test suite was run. |

## Unresolved findings

### 1. AC16 / AC19 — startup read failure permits destructive overwrite (high)

**Steps:** Create and save a company named `Existing synthetic`. In the same browser context, before reloading install `Storage.prototype.getItem = function () { throw new DOMException('Denied', 'SecurityError'); }` while leaving `setItem` functional. Reload. Observe the startup storage error, navigate to Companies, add and save `Replacement synthetic`. Inspect the `crm-central-data-v1` localStorage property directly.

**Expected:** A failed load must prevent ordinary saves from publishing an empty replacement state; existing stored data remains untouched, and the app must not claim the new company was saved while the original data cannot be read.

**Actual:** Startup says no changes will be reported saved until storage is available, but Save announces `Company saved.` and replaces the previously stored dataset with a fresh dataset containing only `Replacement synthetic`, losing `Existing synthetic` and the prior stages. The read failure remains active. This also applies to a startup parse/validation failure followed by a successful write.

### 2. AC14 — previous version-1 backups with retained activities cannot be restored (medium)

**Steps:** Serve the previous implementation at revision `8697ea5` on a separate local static server. In a clean browser context create a company, log a note linked only to that company, delete the company with confirmation, and export a JSON backup. This real version-1 export contains the retained activity with all three links empty and no `unlinkedByDeletion` property. Open the current implementation's Settings in another context and select that exported file.

**Expected:** A complete valid backup produced by the previous version should have a safe, explicit restoration or migration path, preserving its retained activity and other data.

**Actual:** Import rejects the file with `An activity must link to a contact, company or pipeline record.` and offers no restoration path. The current app still labels both formats version 1. Prior legitimate deletion-unlinked activities are indistinguishable by shape from the malformed input in the original finding, so an automatic acceptance of all such files would reintroduce that finding; compatibility needs an explicit safe decision/path rather than silent acceptance.

## Checks not run

No full automated suite or screen-reader review; no separate browser restart persistence test. Individual untested workflow variants are identified above. Desktop inspection was via the browser accessibility snapshot and DOM, not a formal visual or contrast audit. No implementation files were edited by the tester.
