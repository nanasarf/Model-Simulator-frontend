# Model Simulator 2 — Experience Architecture

**Status:** Proposed architecture and screen behavior. This document does not authorize production code, new API contracts, or model changes.

## 1. Architecture principles

1. **Shared platform frame, model-specific academic work.** Reuse authentication, classroom/session navigation, workflow state, privacy, error states and accessibility patterns. The market, macro, growth, and trade workspaces must not be forced into identical forms or charts.
2. **Frozen identity decides capability.** Resolve exact model identifier/version and frozen gameplay identifier/version from authoritative recovery. Unknown/missing identity is an explicit unavailable state; never infer from a world, route, role, date, or response shape.
3. **One service path.** React academic workspace owns economic HTTP calls and state. Honeyville bridge can request that same workspace open for context, but Phaser does not calculate, authorize, submit, or cache economics.
4. **Separate channels.** Economic API, classroom session SignalR and Honeyville world presence have separate health/recovery labels. Each may fail independently.
5. **Server is authoritative.** Workflow permissions are advisory; submission, readiness, transitions, execution, closure, information disclosure, and outcomes are validated by backend contracts.
6. **Data has provenance.** Every value has model, period, units, source/release state and audience scope. No missing value becomes zero; no illustrative series appears as a result.

## 2. Existing implementation map and reuse

| Responsibility | Existing frontend seam | Reuse in proposal |
|---|---|---|
| App shell / role routes | `src/app/router.tsx`, `shell.tsx`, `runtime.tsx` | Keep authentication/protected routing. Change only information hierarchy in a later batch. |
| Classroom and roster | `features/instructor/classrooms.tsx`, `features/student/home.tsx`, `features/courses/service.ts` | Keep admission, rosters, codes, closure preview/receipt, and access revocation. Compose in one classroom overview. |
| Scenario library/authoring | `features/scenarios/*`, `features/competitive-market/authoring.tsx`, `features/short-run-macro/authoring.tsx` | Keep typed module adapters, optimistic versioning, backend validation, preview, frozen publish/version. Add review/summary presentation only if fields exist. |
| Session admission/setup | `features/instructor/sessions.tsx`, `features/instructor/classroom-sessions.tsx`, `features/student/session-selection.tsx`, `features/sessions/*` | Keep role assignment and admission authority. Improve task flow without replacing calls. |
| Workflow/lifecycle | `features/simulation/SessionWorkflowPanel.tsx`, workflow services/types | Use `canInvoke`, blockers, `nextTransitions`, progress and execution data; never duplicate state machine rules in UI. |
| Model/gameplay routing | `features/simulation/gameplay-routing.ts`, `registry.ts`, `workspace.tsx` | Preserve classification for native, paired v1/v2, unknown and missing; route before mounting endpoint-owning components. |
| Paired quotation | `features/competitive-market/PairedQuotationWorkspace.tsx`, `MarketInstructorProgression.tsx`, service and v1/v2 types | Preserve exact v1/v2 contracts, quantity rules, confirmation, generation/idempotency, readiness/correction and released outcomes. |
| Short-Run Macro | `features/short-run-macro/adapter.tsx`, `capabilities.ts`, `src/types/short-run-macro.ts`, authoring and analytics/replay types | Keep projections/qualitative action vocabulary. Design proposed student panels only from actual manifests/action permission and model DTOs. |
| World | `features/world/HoneyvillePage.tsx`, `PhaserWorld.tsx`, `game.ts`, `bridge.ts`, `presence.ts`, `interpolation.ts` | Keep renderer, keyboard movement, collision, assets, presence and cleanup. Bridge opens shared React workspace; no duplicate UI/action logic. |
| API/cache/errors | `lib/api/client.ts`, services, query keys, React Query | Continue identity-scoped cache keys and invalidation after actions, workflow changes, reconnect and account/session switch. |

### Proposed component boundary

```text
ApplicationShell
├── ClassroomWorkspace (course/classroom data, roster, navigation)
├── SimulationSessionLayout (frozen identity, workflow, service health)
│   ├── SessionStageHeader (phase, period, status, next owner/action)
│   ├── ModelWorkspaceRouter (exact model + gameplay policy)
│   │   ├── CompetitiveMarketWorkspace (native / paired v1 / paired v2)
│   │   ├── ShortRunMacroWorkspace (exact 1.0.0 adapter)
│   │   └── UnsupportedModelState
│   ├── ResultsReflection (authorized released data and supported prompts)
│   └── OptionalWorldEntry (Honeyville React bridge → same workspace)
└── InstructorSessionRoom (same session context + instructor-only panels)
```

This is a conceptual ownership map, not a request to add a plugin registry or make every view a new component. Keep the existing registry and service boundaries unless an implementation review demonstrates a concrete limitation.

## 3. Shared session frame and lifecycle states

Every session screen has a consistent top-level context:

- Session title, scenario title/version, model/version and gameplay policy when bound.
- Classroom and team/role for the current user (only if authorized).
- Backend-reported session status, phase and period/round.
- Next permitted action and action owner (student, instructor, system/wait).
- Separate economic API, session hub and world presence states if relevant.
- Recoverable stale/conflict states that refresh from authoritative state.

### State presentation matrix

| Server state | Student presentation | Instructor presentation | Action rule |
|---|---|---|---|
| Draft | “Not launched”; show instructor-provided preparation, assigned role if authorized, lobby readiness only if permission allows. | Setup/preflight; roster/roles, launch blockers and start only if `canInvoke`. | Do not imply decision period is open. |
| Briefing | Objectives, assumptions, public/private information and current instructions; no round-ready button unless contract explicitly permits. | Briefing status, participant launch readiness distinct from round readiness, valid transition list. | Wait or analyze; any action only if exact model contract allows. |
| Decision | Role-specific decision form; existing submission/confirmation state; requirements before ready. | Authoritative per-team readiness, missing confirmation/submission blockers without hidden private values. | Submit/confirm only when authorized; readiness follows server requirements. |
| Paused | Read-only accepted state and why actions are paused; recovery persists. | Resume/pause commands only when contract allows; correction is policy-specific and still server-authorized. | No new economic action unless explicit contract permits while paused. |
| Locked | “Decision period closed; awaiting execution/results.” | Execution controls only if authoritative readiness says can execute. | No reopening after policy-specific cutoff. |
| Results | Released values with period attribution and explanations; unreleased fields omitted/labelled withheld. | Results and next allowed stage; execution status from server. | No current-period result inferred from historical rows. |
| Reflection | Show actual supported discussion prompts and released period; no forced unsupported submission form. | Facilitation prompt view; next transition only if permitted. | Personal reflection persistence requires a contract. |
| Completed | Historical read-only summary and preserved results. | Historical session view. | No controls that imply restart/edit. |
| Cancelled | Explain classroom/session access was revoked/closed; link back to remaining classrooms. Not economic completion. | Closure receipt and safe return to classroom list; historical data according to authorization. | Stop world/session actions and invalidate affected cache. |

The educational cycle Observe → Analyze → Decide → Execute → Experience → Reflect is a navigation/teaching lens, not a replacement state machine. A module may map backend phases differently; UI labels should include actual phase where useful and never claim a stage was completed unless server state proves it.

## 4. Student screen concepts

### A. Student home and classroom selection

**Purpose:** Answer “where should I go next?” in one view.

1. **Next up:** one prominent active/available session with title, class, status, current phase, role/team (if authorized) and direct “Open academic workspace” action.
2. **My classrooms:** class name, instructor and admission state; join request/code flow as currently supported.
3. **Recent sessions:** only authorized history; identify Completed vs Cancelled distinctly.
4. **Connection strip:** state the service and practical impact, e.g. “World presence offline; academic workspace available.”

Avoid fictional class schedules, “recommended” sessions without actual data, or a “continue” action that points to an inaccessible session.

### B. Student simulation workspace (shared shell)

**Header:** scenario name and model/version; status/phase/period; role and team; service status; safe back path.

**First view:** learning question, objective, available information, constraints and next action.

**Model region:** typed workspace selected by exact frozen identity.

**Secondary navigation:** Workspace · Information · Results & reflection · Optional Honeyville. Tabs appear only when data/capability exists.

**Footer/status:** draft/submitted/confirmed/awaiting execution/released status, last recovery and instructor wait state.

Every specialized view must handle loading, unauthorized, unknown policy/version, missing metadata, unavailable API, stale phase, submission accepted, conflict, paused, withheld results, completed and cancelled states. Unknown gameplay must not silently mount native or v2 UI.

### C. Buyer/seller decision experience — Paired Quotation v2

**Grounded behavior:** explicit `Honeyville.PairedQuotation` version 2; `Economics.CompetitiveMarket:1.0.0`; designated buyer/seller; role-specific authorized information; one quote per side/team/period; quantity exactly one; durable slot generation; deliberate confirmation; instructor correction/reopen; instructor-controlled execution; authoritative released market result.

**Student composition:**

- **Decision heading:** “Buyer quotation” or “Seller quotation”; team; period; current phase.
- **Objective & information:** show only frozen, authorized objective and the student's own permitted information. Label model units and any stated schedule range. Do not imply individual endowments or wallets.
- **Price input:** decimal numeric price as backend allows; quantity displayed as fixed 1 and not editable for v2.
- **Review panel:** role, period, price and one-unit quantity; explain confirmation seals this slot and changes require instructor reopening. Confirmation is not a purchase, sale, or executed trade.
- **Slot lifecycle:** Open → Confirmed; Reopened (reason, generation, resubmission required) → Confirmed. Display own receipt status and period; stale or superseded response triggers authoritative refetch, never rollback to stale state.
- **Wait state:** “Confirmed; waiting for instructor-controlled readiness/execution.”

**Instructor view:** authoritative decision-readiness endpoint; per team/side slot completeness and blockers; no private quote price. Correction form requires target, current generation and nonblank reason; reopening does not edit/replace quote and student must reconfirm. Once locked/executed, correction is closed. Execution and results remain server-driven.

**Results:** show match if released, model-reported price and quantity if supplied, correct period and a plain-language description of the paired rule. Do not calculate consumer/producer surplus, welfare, individual profit, or claim market equilibrium. For the documented example bid 80/ask 20, display 50 and quantity 1 only if those are actual backend-released results for that run.

**Version distinction:** v1 retains its actual quantity bounds and multiple-submission limitation; never show v2 fixed-one/confirmation/correction UX unless frozen binding says v2. Native CompetitiveMarket uses its supported native actions and is not relabeled as paired laboratory.

### D. Results and reflection

Use a calm “What the model reported” page with:

- Result period and session status.
- Match/no-match and price/quantity only where released.
- Chart only if the data supports the stated interpretation; for one paired observation, prefer a clearly labeled comparison graphic or text over a pseudo supply/demand curve.
- “What this experiment does not establish” notes appropriate to model and scenario.
- Instructor prompts as prompts, not grades or persisted student answers unless a supported submission contract exists.
- Historical period navigator using the server's periods/results and authorization.

Textual summary must communicate all essential chart values and labels. Do not combine periods in a way that hides an unreleased/current distinction.

## 5. Instructor control-room concept

### Layout

**Top:** classroom/session/model identity, phase + period, status, independent connection badges, allowed next transitions.

**Center-left:** Session stage, blocker and execution panel.

**Center-right:** Team/participant progress table.

**Bottom/secondary:** released outcomes, prompts and authorized history.

### Progress table semantics

Separate columns/labels for **launch readiness**, **current phase submission/confirmation**, **round readiness**, **execution**, and **result release**. A participant can be launch-ready but have no current-round action; do not collapse these into one percent.

For paired quotation v2, readiness comes from its authoritative endpoint. Render team, buyer/seller slot state, missing confirmations, correction pending, not-ready, can-execute and reason codes. Never expose private prices to a viewer who is not authorized. For native market and macro, use their own actual readiness and execution contracts; no generic count-based inference.

### Controls

- Start/Pause/Resume only with workflow `canInvoke` true.
- Phase selection limited to backend `nextTransitions`.
- `execute-round` separated from phase transition when contract separates them.
- Mutation pending state prevents double activation; after success refetch authoritative workflow/recovery.
- Conflict triggers fresh state and current blocker. Do not globally suppress 409/422.
- Setup editing is visually separated and read-only after launch where backend prohibits changes.
- Projector mode removes controls, uses large typography and only released/public authorized information. It is not a new data endpoint or permission bypass.

## 6. Module-specific experience proposals

### Competitive Market (installed)

**Current verified basis:** exact `Economics.CompetitiveMarket:1.0.0`, team/round execution, role assignments, native action submission, configured buyer/seller schedules and model results. Paired quotation binding is separate: v1 or v2. The model's current mathematics and each policy's limits must remain visible.

| Experience | Use |
|---|---|
| Native scenario | Render authorized native actions and current server state. Do not show an empty action control. Do not call it Nectar Market v2 without explicit binding. |
| Paired v1 | Use v1 workspace/contract; display its actual quantity/submission constraints and known execution limitations. Do not import v2 correction or single-slot claims. |
| Paired v2 | Use designated buyer/seller, one confirmed one-unit quote each, correction generations, authoritative readiness and released result. |
| Analysis | One-period outcome explanation, actual quotes only to authorized owner, result comparison only if released. No equilibrium or welfare claim based on the pair alone. |

### Short-Run Macroeconomics (installed)

**Verified model identity:** `Economics.ShortRunMacro:1.0.0`. Backend documentation describes a deterministic quarterly teaching model of aggregate-demand/short-run-aggregate-supply adjustment, not a forecasting model. Four roles are supported: Government, Central Bank, Business, Household/Labor. Their qualitative policy actions use direction/intensity vocabulary; predictions may be captured with supported actions. The projection includes headline output, inflation and unemployment for all roles, with institutional indicators and causal detail capability-filtered. Instructor/scenario shock controls and `MACRO_VIEW_ALL` are distinct capabilities. The current frontend adapter presents authorized state; it is not yet a full, model-specific student decision workspace.

**Proposed workspace:**

1. “Quarter and role” band, showing the participant's institution, objective, current policy phase and action permission.
2. “What I can observe” section with output, inflation and unemployment, plus authorized institutional fields; each measure includes units/description as returned by model.
3. A qualitative decision panel using only currently authorized action code, direction/intensity enums and any supported prediction/explanation fields. No user-entered GDP/inflation/unemployment values.
4. A causal timeline of backend-released contributions, policy conflict diagnostics and lagged effects only if authorized. Show model language, not a frontend-generated causal assertion.
5. Prediction versus realized changes only when actual assessment response is released. Label model score as model-generated evidence, not a universal grade.

**Scope that is installed versus not promised:**

- Supported: bounded starting macro indicators, 1–20 quarter horizon, four roles, qualitative policies/intensities, model-supported scheduled shocks, objectives, role visibility, discussion prompts, backend validation/private deterministic preview, model projections and assessment/causal diagnostics.
- Must verify per exact session manifest/runtime contract before showing: current action choices, prediction field availability, submit/readiness rules and per-student feedback visibility.
- Not in this model: international trade/exchange rates, banking/financial markets, detailed tax instruments, asset prices, heterogeneous households/firms, Solow growth, endogenous innovation or empirical country calibration. Do not draw those as computed model outputs.

### Solow Growth (future concept only)

No Solow module is claimed as installed or registered in the audited frontend/backend catalog. Concept direction: a long-run capital/labor/productivity model workspace, likely time-series and steady-state/transition analysis if academically and mathematically approved. It needs a new verified identifier/version, state/parameter units, feasible savings/investment decisions, depreciation/population/technology assumptions, transition equations, result contract and scenario/assessment specification before design can become a production UI. Do not reuse macro charts or imply current platform support.

### Open Economy / International Trade (future concept only)

No Open Economy module is claimed as installed. Concept direction: institution/region comparison and policy/flow visualization only after contracts define agents, currency/unit conventions, trade balances, exchange-rate mechanism, price formation, customs/tariffs, cross-team/shared-state scope, allocation and confidentiality. A map can be a useful explanatory representation, but cross-border movement of sprites is not an economic flow. Do not add ports or foreign flags as if the model is operational.

## 7. Honeyville as optional living world

### Movement decision

Retain optional WASD/keyboard movement, camera, collision, scene, bee art, facility inspection, presence, interpolation and reconnection. Do not increase movement's role in core navigation. Academic workspace remains available from a persistent direct control and from session route; facility interaction opens the identical React workspace.

### Active institution model

Each session's frozen scenario/capability data determines whether an institution is active, contextual-only, or unavailable. The backend projection (not the scene) supplies released facts. An inactive site may be visually present but must say it is not part of this scenario rather than implying hidden mechanics. These are conceptual places, not proof of model features:

| Honeyville location | Potential academic association | Current product direction |
|---|---|---|
| Honey Market | Competitive market / paired quotation | Contextual entry to same workspace. Show only model-authorized, released board information. |
| Government Building | Fiscal policy | Activate in Short-Run Macro only when scenario/capability supports it. |
| Central Bank | Monetary policy | Same policy; no real-world country claim. |
| Production Factory | Business strategy/capacity | Do not imply employment/output effects beyond model projection. |
| Residential Hive | Household/labor | Contextual when macro scenario activates role; no personal inventory/wallet. |
| Public Square | Released announcements | Good place for instructor-authored public briefing and released results, if backed by existing authorized content. |
| Nectar Fields / Trading Port / Investment Center / Research Institute | Resource, trade, capital, technology | Future concepts only unless a published model manifest activates actual variables. |

### Presentation feedback

Small environmental changes may mirror committed, released projections only: e.g. a backend-authorized activity indicator or scenario state. No fabricated stockpiles, unemployment visuals, inflation glow, production animation or private price labels. Provide equivalent textual state in React; animation respects reduced motion and never carries sole information.

## 8. Data and privacy architecture

| Data class | Student | Instructor | Projector/public |
|---|---|---|---|
| Frozen scenario identity, phase, period | own authorized session | owned session | public authorized subset only |
| Own role objective and entitled information | yes | as authorized | no private role data |
| Own quote/confirmation | yes, own slot | status/completeness according to readiness contract; price only if separately authorized | no |
| Opposing quote/private schedules | only when explicit scenario contract authorizes | only where actual instructor contract authorizes | no |
| Unreleased outcomes | no | only if instructor contract allows access; do not publish through projection | no |
| Released result | role/session-authorized | instructor view | only approved released public data |
| Presence position/name | according to presence contract | according to presence contract | not economic evidence |

Cache keys must include user identity, session identity and policy/period where relevant. Session switching/account switching clears prior session data and subscriptions. SignalR is notification, not authority; recover REST state after reconnect and process revision/epoch rules. Keep raw payloads out of logs/screenshots.

## 9. Accessibility, device reliability and risk controls

- Academic path has meaningful heading structure, persistent labels, text errors, keyboard focus, logical tab order, screen-reader status regions and no hover-only affordances.
- Controls expose pending/accepted/disabled rationale and do not rely on color. Inputs support browser zoom and narrow widths.
- Charts have a textual summary, units, period, values and data table/download only when authorized. Avoid animated-only transitions.
- Honor `prefers-reduced-motion`; keep Honeyville independently disableable/unavailable without blocking study.
- Failures report service: economic API (decisions/results), classroom hub (classroom notifications), world presence (avatars). Do not show generic “Disconnected” with ambiguous consequences.
- Separate a draft, a request in flight, a server acknowledgment and a released result. Reconnect does not erase accepted state or silently resubmit it.
- No E2E mock suite establishes data confidentiality or real classroom capacity; validate backend authorization and browser behavior separately.

## 10. Implementation dependencies / approval matrix

| Proposed work | Frontend-only possible? | Requires backend contract / academic approval? | Gate |
|---|---|---|---|
| Navigation and information hierarchy using existing routes/data | Yes | No if it does not alter access semantics | Usability review and regression. |
| Shared stage header and service health labels | Mostly | Need authoritative sources for each connection/status | Define source/query/event mapping first. |
| Improve paired v2 composition/copy | Yes | No, if exact v2 contract and permissions unchanged | Contract and privacy tests. |
| Macro student decision workspace | UI can be built, but action visibility/submission schema must be exact | Yes: reviewed session action/prediction/assessment contract and information policy | Contract mapping + academic review. |
| Persist individual prediction/reasoning/reflection | No | Yes: endpoints, ownership, privacy, retention, rubric/academic policy | Defer. |
| New analytics, ranking, grades, contribution attribution | No | Yes, with academic validation, fairness, disclosure and appeal policy | Defer; no wealth leaderboard. |
| Projector mode | UI shell possible | Must use authorized public/released data and avoid private state | Use existing permitted DTOs; otherwise defer. |
| More world reactions/institution activation | Visual shell possible | Yes: exact projections + model meanings and accessibility equivalent | No decorative implication before contract. |
| Solow/Open Economy workspace | No | New model/backend contracts, equations, academic specification | Concept only. |

## 11. Roadmap sequencing

1. Approve this design and settle unresolved learning-evidence/privacy questions.
2. Conduct moderated tests of current student classroom→session flow and instructor setup→live session flow; identify the fewest navigation changes needed.
3. Prototype common shell and instructor control room with sanitized contract fixtures; validate status comprehension and keyboard path.
4. Implement presentation-only consolidation in a separate authorized batch, with no API/economic changes.
5. Upgrade per-model student workspaces using exact capability DTOs: paired v2 first (already grounded), then macro after action contract review.
6. Add accessible result/analysis components only for available released values.
7. Pilot with an instructor and students, then decide which participation/feedback contract is academically warranted.
8. Enrich optional world projection after performance and parity acceptance.

## 12. Review questions before production design approval

1. Should students see all available simulation sessions or only sessions the instructor has opened to them? Which actual endpoint supplies that list?
2. Are roles selected by students in any supported model, instructor-assigned, or scenario-specific? Keep current role authority in either case.
3. Which model outputs are public to all students after release, and which remain team/role-private?
4. Does Short-Run Macro expose student assessment output individually, team-wide, or only as an instructor view? The UI must not guess.
5. Should predictions and reflections be retained? If yes, who can read them, how long are they retained, and can students revise them before execution?
6. Is projector mode allowed to show released team-specific outcomes? What is the authorization surface?
7. What classroom size/browser/device is the target pilot, and what minimum laptop performance is acceptable for optional Phaser?
