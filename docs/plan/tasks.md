# Checkpoint task board

Checkpoint: 2026-11-25. The selected implementation is in main: backend action/notification policies and no-op saves, screening/CSV, publication/readiness/release/finalization, the recruitment UI overhaul, and CV/PDF/Jev processing. The [current contracts](../current/README.md) and [frontend baseline](../current/guides/frontend-design.md) own exact behavior. Dated build/manual evidence is in [status](../current/status.md). This board lists future work only.

## Done — no implementation backlog

Earlier board revisions listed completed implementation cards. They are merged into main; do not reimplement them from old research or planning notes. Current contracts and guides are the source of truth. [Journal](../journal.md) keeps dated history.

## QA archived

The Q-* gates were skipped under time pressure. Partial manual paths were reported, but there was no full regression, native keyboard/mouse, DB/race or privacy pass. Do not create explicit QA todos from them and do not treat them as pending implementation. Run a QA check only when explicitly requested; QA here means a keyboard/mouse component walkthrough. Dated evidence remains in [status](../current/status.md#manual-qa-report).

## Active future cards

| Card | Work |
| --- | --- |
| P0-N | Notification scenario matrix remains. |
| B2c / B2d | Proposed candidate/owner effects and Inbox hide/retention/lifetime cards. |
| B2e / B2f | Proposed count API/cache and polling/navigation filters; TTL/cadence/scope still need decisions. |
| R4a | Proposed retirement of proven-unused legacy extraction wiring after a dependency inventory. |
| T1 | Planned timestamped mail history + operator-local viewer; not delivered. |
| T3 | Later storage quota/accounting and possible monitoring; needs a decision. |
| UX-NAV | Reported missing interview sidebar item; reproduction pending. |
| INTERVIEW-TIME | Open source risk: recheck future appointment time after waiting for the interviewer advisory lock. |

## Demo data

| Card | State |
| --- | --- |
| T2a | Source implemented and seeded: five vacancies/25 scenarios, reserved reset, seed-relative event dates, synthetic PDFs and declared snapshots. Guide: [lifecycle demo](../current/guides/lifecycle-demo.md). |
| T2b | `demo:setup seed|reset` runs migrations + scoped setup; full service launcher deferred. Handoff: [CV demo launch](cv-demo-launch.md). Selected direction in local branch `feat/portable-demo-bootstrap` (`node docker/docker-app.mjs demo`, [docker/README.md](../../docker/README.md)); not merged to `main`, pending user VM validation. |

Deferred around demo data: confirm truncate/reset and an active worker before an instructor demo; integrate setup/reset with Docker rather than glue scripts. No implementation is authorized here. Development recruitment data is disposable, including manual entries; this is not permission to reset infrastructure volumes, credentials or Jev counters.

## Ordering

Keep behavior-preserving changes separate from new policies, bug fixes and schema changes. Each card names a proposed branch, not blanket approval; resolve its obstacle before execution. B4-S is a hard prerequisite to unattended live B4-R. Presentation review stays separate. No further card is authorized by this board.

## Verification

Dated manual reports are in [status](../current/status.md#manual-qa-report); they are partial UI-path evidence, not full gates. Prefer scoped builds/static/offline checks during churn. Checks that mutate tagged PostgreSQL/file fixtures need their own bounded scope; explicitly select disabled live/fixture ports. Do not use browser automation or provider experiments for deferred user checks.

## Backlog / deferred decisions

Inventory only, not authorization to execute every card. Keep deadline-critical CV work separate from the larger product backlog.

| Scope | Actual unfinished work (not merely testing) |
| --- | --- |
| Genuine existing source bug | INTERVIEW-TIME: recheck future appointment time after waiting for the interviewer lock, before writing; separate from deferred race verification |
| Mail/demo convenience | T1 timestamped mail history + viewer; full T2b service launcher. Latest-recipient mail CLI and explicit migration/seed setup already exist |
| Broader product work | Remaining candidate/owner appointment/Pass/Offer/Hired/submission notifications, Inbox hide/retention semantics, unread/workload counts. Recipient policies/definitions still need bounded decisions; existing screening notices are delivered |
| Later hardening/refactoring | Storage quota/accounting/orphan reconciliation and bounded cache disk retention; retire proven-unused extraction wiring. Not prerequisites to the focused CV demo |

CV live integration and local cached-response persistence recovery are source-implemented and committed; no migration/cache replacement is required. The real new-submission cohort is key-empty until the user loads a key. Their paid/manual/recovery/privacy/race acceptance remains unperformed.

Release hygiene includes aligning stale static OpenAPI/older documentation with the current contract. This is documentation/source alignment, not an instruction to run tests. Archive/participant/OAuth/calendar and other optional directions below remain deferred, not hidden mandatory demo implementation.

Cache clarification: runtime files map parser identity (PDF bytes hash + parser version/options) and the exact hydrated request hash to values. No filenames/application IDs are cache keys. A response cannot safely use only a PDF hash because questions, aliases, date or model may differ. No DB migration or cache replacement is needed merely to add local persistence replay.

- Export-tracking schema (batch ledger vs per-application markers vs other), reviewer assignment/claims, safe regex/search scope.
- [Screening implementation/remainder](screening-import-contract.md): one-CSV ID/email/outcome/reason, grouped wizard and atomic first-committed apply are done. Only broader formats/receipts/assignments remain; strict evidence freshness was not selected.
- Vacancy archive/fill/close semantics and handling pending work. Decision reversal/undo is explicitly dropped; retain flexible selection preview before final commit.
- Panels/other employees as participants, feedback ownership, overlap and visibility. Near-term wording **Responsible interviewer** selected; no participant field yet.
- Recruitment email vs external HR bulk-mail tooling/export; keep MailSender decoupled and identity mail functioning. Viewer T1 is later in the near-term todo list, not dropped indefinitely.
- Future semantic form presets/catalog: phone, portfolio, availability, supporting documents; singleton standard-field chips vs repeatable custom fields and any newly scoped selected-input refinements. Generic editor/preview and UX-ID fixed-email presentation already exist; frozen account email/CSV assertion stays authoritative.
- Candidate withdrawal/resubmission/corrections, public communication copy, guest invitations, admin override, saved drafts, clone/repost, descriptive edits to published jobs.
- Five CV families, publication-date freeze, shared-CV question request and parser/request caches are source-implemented. Do not reimplement them from old research text. Later: language/management families, highlighting/quotes/geometry, suggestions/graph, retrieval, OCR/DOCX, validity/rolling dates, alternatives/evaluation. No arbitrary prompts/DAG or gateway-control changes implied.
- Production mail, OAuth (Google desired; LinkedIn optional), staff-management UI, quotas/scan/orphan reconciliation/backups, portability/hosting, availability/calendar sync, reminders/chat, SQL analytics, hired-person export, staff attachments/reference documents.
- Interview retries/reopening remain unimplemented; no selection undo feature planned. Prefer rescheduling to standalone cancellation in the bounded UI.
- Candidate entry/application-first links, requested list filters, fixed email and selected enterprise UI cleanup are done above, not deferred. Remaining: UX-NAV reproduction, unread/workload counts, broader candidate communication, any newly scoped fixture/CV improvements. Fixture labels remain truthful; T2a already provides synthetic lifecycle PDFs.
- OpenAPI alignment to current skills/provenance, report-support journal and presentation review (CAP name/framing/institution/program); no invented results or slide changes in this pass.

Excluded without reopening scope: automatic qualification/ranking, employee management, marketplace/multi-tenancy, event sourcing, generic executable workflow/form engines, arbitrary raw DB admin, custom training, extra infrastructure without demonstrated need.
