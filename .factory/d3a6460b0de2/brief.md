# Triage brief - session d3a6460b0de2

- Source: [CRM system initial work, issue #1](https://github.com/tvriesde/crm-central/issues/1)
- Work location: repository root for the static application and its user documentation; session working notes in `.factory/d3a6460b0de2/`.
- Classification: new application. The checkout contains only a minimal `README.md`; no existing CRM or use-case directory was found. No open pull requests were found.

## Request

Create a practical single-browser CRM for contacts and companies, linked leads and opportunities, configurable pipeline stages, activities and follow-up tasks, dashboard and date-filtered sales reporting. Support searching, filtering, sorting, editing, archival and confirmed deletion where requested. Data must persist across reloads. Provide complete JSON backup and validated, explicitly confirmed restore without partial replacement, and surface storage failures without false success. Deliver a responsive, keyboard-accessible interface with useful validation and states, plus instructions for running, using and backing up the application.

## Constraints and assumptions

- Plain semantic HTML, responsive CSS and useful vanilla JavaScript; local, relative assets and static serving only. No build step, dependencies, backend, accounts, external services, telemetry or network dependency.
- Browser localStorage is the only persistence mechanism. Clearly explain device/browser locality, no synchronization, loss on browser-data clearing, regular backups, and absence of authentication, encryption or protection for sensitive customer data.
- Use only synthetic data in development and testing; treat user-supplied strings as text. Any optional sample data must be clearly identified and must never overwrite existing records.
- Practical implementation choices for unspecified details are permitted and should be documented; preserve all requested features and the source issue's acceptance criteria.
- The user requests core workflow testing, including persistence, import/export, validation and storage errors, as well as documentation. The tester should also check static/offline operation, mobile and keyboard accessibility. Triage cannot run commands or browser checks in this environment.

## Reviews and decisions

- Requested reviews: no separate named review or maintainer approval; verify the issue's six acceptance criteria and listed core workflows.
- Maintainer decisions: none requested or made for this session. No matching open pull request requires a decision.
