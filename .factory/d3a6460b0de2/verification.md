# Verification report

**Verdict:** `pass`  
**Source:** tvriesde/crm-central#1; session d3a6460b0de2  
**Tested revision:** `0f418c7672cdbcc9f6bb49e419e7d8376e1e501f`; implementation working tree clean.  
**Environment:** Real Playwright Chromium browser contexts with synthetic data; local Python static servers for current revision and revision `8697ea5`; desktop and 390px mobile. Servers and browser stopped after testing.

## Implementation snapshot

| Path | SHA-256 |
| --- | --- |
| `index.html` | `44cf5f464bd078a0fef63ac93dfd93c139d3a8d5f7a2c318203dd6ab2840a4ce` |
| `app.js` | `ddf1169429fa0aa8708b050ece86baa85b24de4d736409aa27373e1731684835` |
| `styles.css` | `9c3eaae77da20e3b7e170a1d37eec27e8b4aee9db6283833911830abac041a4c` |
| `favicon.svg` | `0bdb6476d6792cf6ae94be780221470380a93753e89b0c641b210eff088cfda9` |
| `README.md` | `b5cb07930d36865b0a98b89dc345b03c067d98c292a05ce6ea558aae81ba1890` |

## Required finding retests

1. **AC16 / AC19 — startup read failure: pass.** Created `Existing synthetic`, made `Storage.prototype.getItem` throw `SecurityError` on reload while leaving `setItem` functional, then attempted to save `Replacement synthetic`. The persistent alert said saving was blocked, the form retained the new name and said changes were not saved, and the original localStorage bytes were unchanged. Separately, malformed stored JSON blocked saves and its exact original bytes could be exported for safekeeping.
2. **AC14 — legacy backup: pass.** In revision `8697ea5`, created a company, logged a company-only note, deleted the company, and downloaded its real version-1 backup. In the current revision, selecting that file displayed a warning explaining that deletion-unlinked activities and damaged/edited files look the same. Cancel preserved the current dataset byte-for-byte. Accepting the warning and a separate replacement confirmation restored the note as `Unlinked`, without a broken related-record link; it remained visible after reload.

**Ambiguous legacy input:** An unmarked version-1 unlinked activity cannot be distinguished structurally from the earlier malformed example. This revision no longer silently accepts it: it requires an explicit trust decision followed by the replacement confirmation. Canceling either preserves existing bytes. Explicitly invalid unlinked input with `unlinkedByDeletion: false` was rejected with validation feedback and preserved the stored dataset. Users should accept the legacy warning only for a trusted backup, as documented.

## Evidence by requirements.md criterion

The following are fresh browser checks against the tested revision unless identified as manual inspection. They are representative regression checks, not an exhaustive combination test.

| Criterion | Result | Evidence |
| --- | --- | --- |
| AC1 | Pass | Static server loaded local HTML, CSS, JS and favicon only; Pipeline navigation worked after setting the browser offline. `node --check app.js` succeeded. |
| AC2 | Pass | Created company and contact, verified invalid email feedback, edited company notes, archived and restored company, and confirmed contact deletion. The prior revision's adjacent workflow was rechecked with synthetic records; not every optional field combination was repeated. |
| AC3 | Pass | Linked contact to company and opportunity; contact detail showed company, opportunity and linked note. |
| AC4 | Pass | Company search, Archived filter, archive/restore and confirmed contact delete/unlink worked; settings and lists expose sort controls. |
| AC5 | Pass | Created contact-linked opportunity with value and date; negative value and missing link produced errors. Deleting its contact retained the unlinked opportunity. |
| AC6 | Pass | Moved opportunity to Won; dashboard showed zero open value and reports showed won 1 / $25,000. |
| AC7 | Pass | Added and reordered a stage, moved an opportunity into it, removed it with reassignment to Qualified, and confirmed stored stages and reassignment. Removing the last Lost stage was blocked. |
| AC8 | Pass | Logged a dated linked note and saw it in contact detail. After deleting the contact, the note remained `Unlinked` without a broken link; trusted legacy migration was tested as above. Other activity types were not repeated individually. |
| AC9 | Pass | Created a linked dated task, completed it, edited its title and saw it in Completed. Overdue grouping was not separately repeated. |
| AC10 | Pass | Dashboard reflected zero open opportunities and zero upcoming tasks after stage/task changes; empty sections were displayed. |
| AC11 | Pass | Won report showed 1 / $25,000; inclusive one-day date range included the matching opportunity and reversed dates showed an error. Undated handling was not independently repeated. |
| AC12 | Pass | Company search, Archived filter, editing and task editing worked; search and sort controls were inspected. Not all view/filter combinations were repeated. |
| AC13 | Pass | Created company, linked contact, opportunity and task; reload retained records and links. Stage configuration, task completion and editing persisted. A separate browser restart was not exercised. |
| AC14 | Pass | Downloaded a complete current JSON export and restored it after confirmation; also restored a genuine prior-revision deletion-unlinked export via the warned migration path and checked after reload. |
| AC15 | Pass | Malformed JSON and an explicitly invalid activity were rejected; canceling valid restore and canceling legacy replacement preserved bytes. Simulated quota failure during valid restore preserved bytes and reported failure without success. See the ambiguity note above. |
| AC16 | Pass | Startup read denial and malformed stored data blocked ordinary saves and preserved original bytes; simulated restore quota failure reported unsaved data. |
| AC17 | Pass | Fresh browser context started empty. Settings and README disclose browser/device storage, data clearing, no sync, regular backup, and lack of authentication/encryption/sensitive-data protection. |
| AC18 | Pass | At 390px document and viewport were both 390px; menu opened via keyboard and Escape closed it. Tab exposed a solid focus outline on the skip link; form labels and inline errors were observed. Desktop layout was inspected visually. No formal contrast or screen-reader audit was run. |
| AC19 | Pass | README manually inspected for startup, workflows, backup/restore and limitations. Core flows, validation, import/export, persistence, failed reads and quota writes were exercised in browser. |

## Checks not run

No automated test suite, separate browser restart persistence check, formal contrast measurement or screen-reader review. Individual untested workflow variants are identified above. No implementation files were edited by the tester.
