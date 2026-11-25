# Requested product changes and decisions

Use the [task board](tasks.md) for implementation/verification state and [current contracts](../current/README.md) for implemented rules. R1/R2/R3a–d/SI/B1-P/F/R/J, T2a and the selected UI overhaul/consistency pass are locally merged. Delivered decisions below are preservation constraints, not an invitation to implement them again; selected future directions still require bounded approval. Pending QA is not missing source implementation.

## Readiness, review and progression

**[selected direction, supersedes the mandatory review path]** Extraction/review supports screening; it is not a prerequisite for a screening decision. Shared HR may preselect or reject any undecided application, individually or in bulk, even while processing/review is unfinished. No-task applications need no human extraction review. Do not use “ready for preselection” as a processing/review eligibility gate, including in export/import. Recruitment, processing and review remain separate dimensions, not one linear stage enum.

- Review editing/completion starts for the whole application after all extraction work finishes with success or ordinary terminal failure, or after manual release. Do not introduce a per-task review journey. Answers/files remain viewable before then. A stopped service, interrupted operation or queue/infrastructure problem must not look like completed work; unknown/error values display cleanly.
- Whoever can review can manually release unfinished work into review. Shared admin/recruiter review with conflict protection and explicit local refresh/reapply are implemented; no exclusive claim/assignment introduced. Taking charge of an application remains a possible later discussion, not selected behavior.
- **[implemented]** Manual release may target any unfinished work, including active processing, with explicit confirmation; no detected-stall timer is required. It permanently closes further processing for that application, preserves existing evidence and leaves human review unfinished. Already-admitted external work may still incur cost. [P0-S scope/remainder](review-processing-contract.md) separates completed backend/UI from remaining integration verification and live recovery. The approved new-synthetic cohort runs native PDF parsing and scoped real Jev from a key-empty start; no agent live smoke, paid QA, key access or limit changes.
- HR may complete review with partial/unavailable values. Forced readiness must not fabricate successful extraction, negatives or human corrections.
- Candidate answers/files remain immutable after submission. HR corrections stay separate and editable during review, then lock at review completion **or either committed screening outcome**, whichever comes first. Screening preserves unfinished review as unfinished; it must not fabricate human completion. Retain existing results/corrections read-only afterwards; they are not a requirement for interviews. No reopening/correction-history UI is planned.
- Processing is not revision-driven: never rerun successful tasks or start extraction after review completion/selection. Manual release or a screening decision closes processing eligibility; fence late saves so they cannot overwrite results/corrections, reopen review or regress recruitment. Eligibility/closure and claim/start/save/finish checks must be transactional, not a frontend check or a check-before-call alone. Cancellation of admitted external work is best-effort, not proof that cost was avoided. Uncertain paid attempts must not automatically retry.
- **[B1-R/B1-J source implemented]** Derive readiness across frozen tasks; persist manual release attribution and structured failure categories separately from retryability. Release/completion/screening fence late writes. UI confirms release; matching list/export filters remain optional facts, not screening gates. Local unsaved corrections survive conflict/refresh for explicit reapplication. [Current contract](../current/contracts/processing-review-api.md#optional-shared-review); migration 008 applied in local demo setup, real integration/manual evidence remains pending. Durable uncertain paid-attempt recovery remains B4-S, not solved by classifying interruption.
- Shared review, manual selection and owner finalization differ: current preselection is shared HR; Offer/Hired owner-only. Do not silently make every decision owner-only.

| Situation | Selected action / effect |
| --- | --- |
| Undecided, extraction pending or review unfinished | HR can preselect/reject; committing either closes processing and freezes extraction/review without marking it complete |
| Undecided, all extraction tasks settled normally or manually released | HR can start shared review; manual release does not decide screening |
| Review completed, still undecided | Corrections locked; HR still chooses preselected/rejected explicitly |
| No extraction tasks | No human review required or attributed; screening immediately actionable |
| Screening committed | No screening reversal/batch undo; preselected applications continue to interviews/owner finalization and may later be rejected through subsequent recruitment actions |

**[CV source implemented; scoped real worker active]** One configured extractor executes
one multi-question request with frozen date and success-only exact-request reuse.
Runtime parser/response caches use private files; durable request guards remain
separate. Post-commit wake + periodic DB scans are enabled only for the explicitly
selected mode. User approved real new synthetic submissions, fixed boundary and
unchanged controls; preserve readiness/closure and gateway bounds. No agent paid
diagnostics; [contract](../current/contracts/processing-review-api.md).

## Publication and vacancy lifecycle

**[selected; B1-P source implemented]** Publish with valid form/selected tasks and a valid optionally empty interview plan. Freeze all configuration at publication; appointment logistics retain their own rules. [Current contract](../current/contracts/vacancy-api.md#publishclose) confirms both vacancy/interview revisions under one lock. Isolated checks only; DB/HTTP/manual UX remains pending.

**[selected direction, supersedes the minimum-one-interview rule]** Zero extraction tasks and zero configured interviews are both valid. Keep the existing bounded interview model, not generic workflow activities. Product/UI wording is **Interviews / Interview plan**, not “pipeline” or “steps”; internal schema/API identifiers need not be mechanically renamed as a prerequisite. Assignees belong to application appointments, not interview-plan entries; no publish-time participant requirement is selected.

**[selected; B1-F source implemented]** With configured interviews, all must pass before explicit owner Offer. With zero, preselected is directly eligible for that same owner confirmation. Neither preselection nor Pass automatically offers; Hired separately requires Offer. No artificial appointment or duplicate approval stage. [Current finalization contract](../current/contracts/interview-api.md#owner-offer-and-separate-hired) records checks/limits; DB/HTTP/manual evidence remains pending, with no new migration or notification effects.

Freezing means no adding/removing/reordering after publication. No generic activity or post-publication plan-change feature. B1-P validates plan content and both counters under the same vacancy lock as plan edits; fixtures configure interviews before publication. Published configuration is not reopened or backfilled. B1-F implements the explicit empty-plan owner path above. Migrations 007/008 and initial lifecycle seed were applied locally; that setup is not full functional QA.

**[later / needs decision]** Archive applications wherever they are when a vacancy closes/is filled. Define close-intake vs finish-recruitment vs archive, visibility, pending jobs and scheduled interviews. Current close only stops submissions; it must not be silently repurposed.

## Notifications, counters and email

**[selected direction]** Separate three UI mechanisms and email:

- Toast: immediate confirmation to the actor. Significant personal events may also warrant a notification, but no automatic actor copy for every action.
- Notification tray: information a person needs for their responsibilities or their own application, avoiding bulk spam. Current UI calls it Inbox and places its link in the top bar only, including when empty; do not reintroduce a sidebar duplicate. Future unread indicators remain independent of workload counts.
- Workload indicators on HR Applications navigation/filters: counts of ready reviews, possibly preselected applications with unscheduled interviews. No per-application ready-for-review tray message.
- Email: independently selected recipients/channel policies. Do not make a notification helper automatically send email too. Existing identity email stays; recruitment emails/external bulk-mail support deferred.

**Candidate direction:** submission receipt notification plus immediate confirmation; preselection notification; interview scheduling/change/cancellation with title, date/time and place/link. A Pass message names the completed interview and says the application continues, not that another appointment is already booked. Rejection communicates the outcome without internal notes. All required interviews passed alerts the owner to finalization availability; for zero interviews, preselection creates that availability. The candidate gets the positive offer message only when the owner records Offer, then the recorded Hired status. Use generic wording appropriate to different contract arrangements, not a promise of a signed contract. Start in-app, mail later; own-application progress supports multiple named interviews and hides internal extraction/review/assessment notes. Current-progress projection versus historical event feed/backfill still needs a bounded contract; do not invent historical events.

For the bounded version prefer rescheduling over standalone appointment cancellation: current cancelled interview instances cannot be replaced for the same configured interview. Avoid standalone cancellation as a normal HR action; rejection still cancels remaining appointments internally and should produce one clear candidate outcome, not several redundant cancellation notices. Shared HR schedules, one responsible interviewer submits immutable final feedback; conflict and overlap checks remain.

**Staff direction:** assignment and scheduling changes notify involved responsible staff; candidate also needs appointment changes. Owner finalization availability is a meaningful responsibility alert, not a default copy of every decision. Exact other feedback/request recipients, initiator inclusion, deduplication/grouping and importance rules need an explicit scenario matrix. Batch actions should not create 100 actor notifications.

**Tray lifetime:** read and hide are separate. User can explicitly hide; no default delete-after-read cleanup in the desired model. Optional per-kind expiry can wait. Hide is not an audit deletion or proof a task is complete. Existing seven-day retention remains operational until a future implementation checkpoint deliberately changes it; no process stop authorized by these docs.

**Work counters:** user accepts browser requests at login and periodic intervals → backend cache-first Redis → on miss query PostgreSQL, repopulate with TTL, return counts. Redis itself does not push to the browser. No WebSocket or counter-maintenance worker selected. **[needs decision]** TTL/poll cadence, HR scope (shared/all vs owned vacancies), count definition for unscheduled interviews, stale-data/error handling. A count plus filter is preferred over another complicated workflow screen. Several interviews can be scheduled ahead. Ready-review workload must exclude screening-frozen applications, not treat unfinished frozen review as an outstanding task.

**Implemented subset:** candidate preselection/screening-rejection notices and read filtering exist through SI; the user reported the preselection/read-filter path working. This is not delivery of submission/appointment/Pass/Offer/Hired notices or the whole recipient matrix. Logout/login isolation, links, deduplication and broader recipient/privacy checks remain QA; do not assume retention explains unconfirmed missed events.

## Export and final selection wizard

[Selected import direction/remainder](screening-import-contract.md) records the later choices. The [source implementation](../current/contracts/screening-api.md) delivers one-CSV export/preview/apply/wizard plus shared screening closure and candidate screening notices; migration 007 applied locally, integration remains pending. This is not delivery of all notification changes in this document.

**[selected direction, supersedes reviewed-only selection export]** Any undecided application can participate regardless of processing/review completion. Unavailable extraction values export blank/null with truthful original status/provenance; HR decides information adequacy. Filters must not become mandatory gates. Exclude already-decided records. Implemented source slice preserves diagnostic export-all and adds explicit undecided screening export; see its current contract for deployment limits.

- Desired filters: dates, previously exported/not exported, search; regex is only a possible request, with syntax/performance unresolved. Externally apply complex language/math rules, spreadsheets, agents or manual selection; no in-platform arbitrary ranking engine.
- Export history/tracking is **deferred**: no accepted batch-ledger or boolean design yet. Define whether downloaded/produced/retried counts as exported and whether it is shared or per HR before schema work.
- **[selected 2026-11-07; source implemented]** One CSV with mandatory application ID, candidate email and `preselected` / `rejected` decision; optional internal rejection `reason`. Other columns, including names/extraction/review, are ignored, never imported as corrections. ID is the application key; frozen email must match. No identity overwrite, JSON or separate outcome-file uploads in the first version. Invalid rows are excluded with reasons, not repaired in the wizard.
- Editable selection wizard: parse rows, highlight problematic ones, and let HR remove invalid rows or manually exclude valid ones. HR can switch proposed rejected rows to preselected and vice versa, individually or using multiselect/bulk buttons. Kanban-like decision groups are an interaction idea, not a drag-and-drop requirement. Excluded rows are unchanged, not rejected. Completely unparseable upload gets a clear error.
- Before final confirmation, show included outcomes, exclusions and unresolved errors clearly; permit further edits or cancellation without persisted decisions/notifications. Invalid rows cannot be forced through by changing their proposed outcome. Candidate identity/answers/review values are never overwritten by the wizard. Missing rows never imply rejection.
- Store rejection cause to distinguish screening rejection from interview-stage rejection. Exact internal stage key/name migration remains open; current key is `not_selected`.
- **[selected direction, supersedes earlier reversal request]** Applied screening decisions are final for individual and bulk/import actions: no manual reversal or batch undo. Flexibility belongs in the pre-commit wizard; notifications to candidates make later undo misleading/complex. Either committed outcome also freezes extraction/review as described above. Preselected applicants continue to interviews/owner finalization; finality means no undo of screening, not stopping later progression/rejection. Bulk rejection must also work for applications whose extraction/review is unfinished, not be hidden behind a reviewed-only export flow.
- **[selected; source implemented]** First committed decision wins; no assignment/holds/debate states. Preview is not concurrency authorization: recheck scope/identity/workflow revision/transitions at apply. Atomic **included set**, not whole original file; conflicts preserve other choices and require reconfirmation, never silent partial apply. Invalid and already-decided rows are visibly distinct. Review/extraction changes alone do not block. New identical decisions on already-decided records conflict/exclude, not replay effects. Unknown outcomes require refresh, no automatic retry/receipt claim. Hierarchy/coordination can be agreed offline; shared HR eligibility does not enforce manager-only authority.

## Action policies and revision design

**[selected direction]** Express what actions can be done and what they require: static role eligibility plus resource/ownership/assignment resolution and state prerequisites, e.g. edit own draft, review shared application, assess assigned interview. “Action policies” is clearer than using “capability” for every requirement. A small Nest decorator/guard plus reusable scoped policy functions/service can cover existing backend and UI actions in a coherent checkpoint; no new permission framework dependency selected. Existing cookie session supplies trusted user ID/role; no JWT migration or stale ownership encoded in a long-lived token.

**[implementation direction]** Coarse guard checks role eligibility; service evaluates record-level authority and prerequisites inside the mutation transaction. API exposes typed action availability/reasons for UI rather than duplicating backend rules; server remains authoritative. Keep business-rule ownership scoped; avoid a global switch growing into every feature's logic. First preserve current behavior, and introduce changed screening/publication rules in their own checkpoints.

Delivered R1 slice: the [current action inventory/contracts](../current/contracts/action-policies.md), shared role eligibility, scoped policies and typed availability across backend/UI. Compatibility fields remain; UI visibility is distinct from authority. This does not implement publication-time freeze, zero-interview Offer, review locks/processing closure or candidate effects. Regression/UX verification is deferred, not passed.

**[selected direction]** Frontend dirty guard + backend no-op detection (`revisionedUpdate` helper direction). Keep small concurrency counters, not historical versions; hide technical counter numbers from normal UI. Under a row lock, check authority/editability and expected counter before comparing normalized editable fields. Current identical saves return unchanged without increment/time/effects/reattribution; stale saves still require refresh even if identical. Actual changes increment once. Omitting a correction leaves an existing override untouched; explicit null stores unknown; removing an existing override is a change even if effective displayed values match (removing an already-absent override is a no-op). Shared HR users see latest editor/save time; preserve unsaved input on conflict for manual reapplication after refresh, with no automatic merging or exclusive claim workflow. Compare interview-plan equality before regenerating stored IDs. UI/backend double validation remains appropriate. Split by resource for verification; derive comparisons from business/schema semantics rather than reopening settled rules.

Delivered slices: R3a backend [draft vacancy PATCH](../current/contracts/vacancy-api.md#staff-createupdate), R3b [interview-plan PUT no-ops](../current/contracts/interview-api.md#interview-plan-saves), R3c [review no-ops](../current/contracts/processing-review-api.md#review-no-op-saves), B1-J local draft refresh/reapply, R3d-a [review navigation guard](../current/contracts/processing-review-api.md#review-navigation-guard) and R3d-b/c vacancy, interview-plan, candidate-application and screening-import guards in the shared [editor navigation contract](../current/contracts/editor-navigation.md). Their real DB/HTTP/manual regression gates remain pending. Authority/editability and expected-revision checks remain separate and precede equality under the mutation lock. Review skill membership compares case-insensitive unordered sets, preserving explicit unknown vs absent overrides; unchanged corrections do not implicitly start review. Same-state publish/close idempotency is unchanged; B1-P independently freezes interview plans at publication.

**[selected 2026-11-07; review, vacancy, plan, candidate and import slices source implemented]** Unsaved-editor leave warnings for review, vacancy drafts, interview plans, candidate applications and screening imports offer Stay or Discard and leave, not a new Save all and leave flow. Current save/submit/apply controls remain explicit; no automatic merge/save/retry/apply. In-app leaving waits for a pending write to settle, without claiming it was cancelled. Reload/tab-close prompts and native-history behavior remain browser-controlled/manual QA. No further entry form is currently unguarded; future editors require their own scoped decision, not blanket authorization from this selection.

## QA-driven UX follow-ups

**[implemented and merged through `e1f1d86`]** CV authoring should read as the
question with inline blanks, not a schema form followed by provider debug output.
HR supplies skill/credential/scope and optional accepted keywords, not category
rubrics or protocol instructions. Keep exact provider wording secondary, no
repeated scope/date/competence lectures. Draft date remains a read-only today
preview; first-publication freezing is unchanged. New field identities derive
from targets in lower snake case with collision suffixes, preserving saved IDs.
User GUI acceptance pending; no tests or browser automation.

**UI preservation baseline:** the [current design guide](../current/guides/frontend-design.md) records implemented entity/role/intent hierarchy, restrained visual/HR language, native navigation and focused dialogs, role-relevant actions, independent work/recruitment state, scoped filter memory and the selected page/view boundaries. It is a durable guide, not a log or still-open competing design proposal. [Remaining follow-ups](ui-ux-overhaul.md) stay bounded; no framework migration or blanket backlog approval. Preserve backend authority/privacy/revisions and existing dirty/pending/conflict guards.

Vacancy convenience filters are implemented and locally merged: staff owner/status selection, My drafts (session owner + draft) and All vacancies (clear owner/status, keep sort), persisted with other list preferences. All owner options/count/page semantics are server-side, not current-page inference; no authority change or public owner projection. The completed UI merge is not authorization to push or implement more cards.

UX-CAND-STATUS (B2b subset): the reported rejection-notice/Received mismatch is addressed by the explicitly approved [coarse public-stage allowlist](../current/contracts/application-api.md#candidate-public-status), now source-implemented in own list/detail. Internal review stages remain masked; no screening reasons, review data or assessments are published. This is not an email-only policy or permission to expose arbitrary future staff stages. Broader progress/timeline/notification effects remain separate; authenticated/manual verification is pending.

UX-STATE selected scope: retain useful application/vacancy/inbox filters, sort and page in account/role-scoped tab-session storage, cleared on logout/identity changes. No elaborate history, exact-window restoration or persisted drafts. [Source-implemented behavior](../current/guides/frontend-design.md#list-filter-memory); existing agenda behavior stays unchanged.

UX-AGENDA selected and source-implemented: Upcoming / Past / Cancelled with Monday-first week navigation and an optional Awaiting feedback filter in Past. User explicitly chose movement at **start**, not end: current-week Upcoming must not include that week's already-started appointments. Past includes ongoing appointments and submitted results; server filtering precedes count/page. [Current rules and verification limits](../current/contracts/agenda-navigation.md). No mutation, live polling or new notification effects; manual/authenticated verification remains pending.

UX-ID/form presentation and the selected UX-DENSITY overhaul are implemented; their original reports are not open implementation requests. Existing authenticated/frozen email remains authoritative for CSV matching, and fixture provenance remains truthful but secondary. UX-NAV alone retains the unconfirmed missing interview-sidebar report: source includes eligible-staff navigation, so reproduce actor/session/discoverability rather than inventing a new permission. Manual reports and their limits belong in status.

UX-EXPORT/UX-IMPORT are implemented and locally merged: [compact effective-value decision export and visual wizard](../current/contracts/screening-api.md); [earlier feedback/exact CSV](hr-export-import-ux.md) is context only. One application row groups valid source numbers, application link, separate email and one proposed outcome. Agreement is prefilled, conflict needs selection; differing reasons require a source outcome/reason pair. Final confirmation is the only commitment. Malformed/mismatched rows are barred; decided/excluded rows are grey; whole-file errors use a dialog. Decision files include contact/answers/date/authorized links/review and per-skill effective Yes/No/Unknown, with truthful provenance. Diagnostic export stays separate. ID+frozen email, fresh eligibility, atomic included-set apply and first commit wins remain; no alias, identity repair, silent merge or public file access. Builds/focused offline/DOM evidence exists; real round-trip/native/privacy/race QA remains pending.

UX-ID/form-authoring subset is also approved/source-implemented: explicit fixed account email in builder/preview/intake, clearer optional skill-check wording and technical configuration in secondary disclosures. Server session email remains the sole submission identity; no extra editable email answer or removal of existing custom questions. [Current presentation/limits](../current/guides/frontend-design.md#decision-files-and-form-authoring).

Consistency choices: Inbox belongs in the top bar only; plan viewing is readable rather than a disabled editor, scoped pages name their vacancy, navigation/status/validation use consistent human labels, and submitted choice answers use frozen labels. Duplicate import is one row per validated application with grouped source numbers, link, email and one proposed screening result: agreement is prefilled, conflict requires selection, final confirmation is the only commitment. Source proposal selection retains outcome/reason together; an explicit outcome override must not inherit an unrelated reason. [Durable baseline](../current/guides/frontend-design.md).

Extraction output/export shape belongs to the predefined task, not a generic UI
formatter: one field per configured CV question, including integer coverage.
Descriptors, stable keys and unknown/correction/source encoding are implemented
in the [current contract](../current/contracts/processing-review-api.md). Research
observations remain distinct from delivered behavior and quality evidence.

UX-CAND-ENTRY is implemented and locally merged: vacancy summary → separate checked `/apply`, existing-submission lookup before mounting a form, View your application for existing applicants, and application-first My applications links. Candidate Not applied yet filtering runs server-side before count/page. Loading/error fails closed; backend duplicate-return protection remains the racing-client backstop. No actual resubmission/overwrite/withdrawal was added. Authenticated/native/race verification remains separate on the board.

## CV extraction research handoff — implemented source, verification remainder

The [selected design](extraction-design.md) and [lab integration/asset map](research/cv-extraction-lab.md) replace the earlier second-template exploration. Priority is PDF → structured fields → persistence → HR correction → effective CSV for presentation/demo, not candidate ranking/filtering/decisions or more open-ended research. Existing explicit human screening/recruitment workflows remain intact.

- Attach one logical CV extractor to a file/document field with repeated flat uniquely identified questions: education level, one certification (no validity), experience duration bins, coverage count, individual skill evidence. Skills/credentials accept names or named aliases; accepted skill terms can be directional, not symmetric synonyms. Code-owned deterministic question preview; Jinja is the readable spec, TypeScript builder acceptable.
- Freeze reference date at **first vacancy publication**, not draft modification or parsing. Draft preview today is provisional; expected-education look-ahead is publication-relative, omitted/zero completed-only. No rolling refresh and no separate awarded/expected result field; display the question/window accurately.
- Preserve raw Choice probabilities/confidence/usage and independent machine/HR/effective values. Failure/unavailable is not non-mention/zero; no thresholds/caps/calibration or automatic acceptance policy selected. Legacy Noul >=0.8 was the old starter, not the CV conversion rule.
- Portable assets/provenance/licenses preserved; destination source is implemented.
  The resumed offline-demo worktree adds private file caches (PDF/parser identity
  and exact hydrated request hash), async wake/scans and setup. Archived provider
  observations are never populated as runtime cache entries; no latch transplant.
- Project-pinned Node parser 1.25.2 has earlier small foundation parity evidence
  and one observed native parse in this offline launch. Neither is full parser,
  workflow, privacy/race or live-quality acceptance. Durable send guards remain
  mandatory; unscoped/historical live draining stays refused. Tests remain forbidden.

Evidence/highlighting, suggestions/skills graph, advanced retrieval, additional evaluation and exact corpus regeneration are not near-term prerequisites. The 20 lab artifacts / 102 answers / 14 identities are exploratory/provisional, not a validated accuracy percentage or destination live evidence.

## Local mail capture and viewer (later)

Selected simple layout: `mail-outbox/<email-address>/<timestamp>.email`, UTF-8 plain text with `Metadata-Name: value` header lines, a `---` separator, then body. Include recipient, subject and capture timestamp; no HTML/read-state lifecycle. Keep the address recognizable as a safe single directory component. UUID filenames are unnecessary; exclusive creation and advancing to an available timestamp prevents simultaneous capture overwrites. Viewer lists addresses and messages. Current capture still stores only the latest message per hashed address; history/layout change is future work, not implemented by this decision. Recruitment mail remains independent of notifications.

## Data, fixtures, testing and sequencing

- **Latest clarification:** the intended demonstration must use real Jev with
  RAM-loaded credentials, retaining today's hard gateway constants; offline
  declarations alone do not satisfy that goal. User explicitly approved new
  synthetic submissions after the fixed boundary, unchanged controls and a
  backend restart/user key reload. That real worker is now active, key-empty at
  startup. Singleton rotation and cached local DB recovery are implemented.
  No agent paid diagnostics, old queue drain, limit increase or spending reset.

- **2026-11-13 resumed offline demo:** file-backed parser/validated-response caches
  supersede memory caching. Async post-commit wake plus periodic DB scans, one
  request at a time; bounded memory is only scheduling, not durable task ownership.
  New offline submissions use truthful declared fixture outcomes, never paid
  inference. Build/repair, migration/reseed and RMUX launch approved; tests remain
  forbidden. Normal restart is nondestructive; setup/reset is explicit. Preserve
  passwords, request ledger and all spending state. See [launch checkpoint](cv-demo-launch.md).

- Current records are fake/demo. User explicitly accepts deleting/reseeding development recruitment data, including manual entries, when simpler for QA/migration; no real records need legacy preservation. Major ER departures still require review. This is not permission to wipe infrastructure volumes, credentials or Jev counters. Existing scoped seed behavior stays documented; local launch needed no deletion.
- Prefer relational IDs, ownership, foreign keys, uniqueness and transition-critical guarantees. JSONB suits dynamic typed results/answers/corrections. Do not invent full review history because a table example mentioned generations; detail deferred.
- Backend-first resource guarding: existing Jev safeguards remain fixed; storage should eventually have generous individual and tighter global quotas with typed errors to UI. Global quota values/accounting and any dashboard are later decisions; no new storage gateway is assumed necessary.
- Testing preference: avoid repeated broad runs during planning/refactor churn. Use meaningful isolated checks where needed and a checkpoint-level suite after coherent changes. No paid/limit tests without explicit separate consent. Database integration checks create data; they are not read-only checks.
- **[selected 2026-11-07; T2a implemented and initially seeded]** Repeatable demo-owned lifecycle fixtures before broad manual QA: five vacancies/25 scenarios, coherent relative dates/relations, synthetic private PDFs and declared fixture results. Explicit scoped reset includes new manual submissions where both lifecycle candidate and vacancy are demo-owned; its existing safeguards preserve unrelated data/passwords/counters. [Current fixture contract](../current/guides/lifecycle-demo.md). Authorized setup applied migrations 007/008, seeded the dataset and launched services; Q-T2A repeat/reset/auth/manual remainder remains pending. The overarching launcher remains T2b, not implemented; no automatic startup reset. Empty-platform deployment checks are later work.
- Docs first, then obstacle/design discussion, then small branch/worktree checkpoints, local merge and worktree removal. No remote push.
