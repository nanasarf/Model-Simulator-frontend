# Model Simulator 2 — Product and Educational Experience Redesign

**Status:** Product proposal for review; no production interfaces or contracts are changed by this document.
**Audit snapshot:** frontend branch `frontend/bee-world-4h-g2b-movement`, commit `05f9471`, with unrelated pre-existing working-tree modifications preserved. The adjacent backend checkout was on `backend/bee-world-4g-reliability` at documentation/evidence commit `62fb62b`, following implementation commit `a47e22c`; that checkout had 13 pre-existing modified/untracked paths and was not changed. The audit also reviewed the backend's published educational foundations, Short-Run Macro model and authoring documents, CompetitiveMarket scenario design, and paired-quotation v2 protocol. This is a design audit, not a fresh live acceptance run.

## Executive recommendation

Build a **hybrid living-economy experience**: direct academic workspaces are the primary route for all essential participation; Honeyville is an optional, shared spatial representation of the active model. Visiting an institution provides context and social presence, while its interaction opens the same React workspace, data, permissions, and backend action path available from the session page. The world never grants an earlier, larger, or exclusive opportunity.

This keeps the distinctive Honeyville environment and multiplayer investment while making economic work fast to find, accessible without movement, and appropriate to a scheduled university class. It also lets different models activate different institutions and visualizations without forcing them into one generic dashboard.

## Product outcomes

1. A student can always answer: **What is happening? What is my role? What evidence can I see? What is my permitted next action? What will happen after I submit?**
2. An instructor can see class readiness and blockers at a glance, then control the model using server-authorized transitions.
3. Students interpret released results with period, units, model context, and limitations. The interface never invents an outcome or presents an unreleased value.
4. Model-specific workflows remain model-specific. Shared navigation and lifecycle language do not erase differences in economic structure.
5. Participation does not depend on movement skill, proximity, connection to world presence, fast clicking, or rendering performance.

## Existing product audit

The checked-out application already has substantially more than a basic prototype. The table separates current capability from the proposed experience.

| Area | Present in the audited frontend | Gap or experience opportunity | Preserve / proposed direction |
|---|---|---|---|
| Identity and shell | Authenticated Instructor/Student routes, account switching, sign-out, connection status, protected pages, route focus and responsive shell | Connection label is broad; students should understand which service is disconnected. Navigation is route-oriented rather than task-oriented. | Preserve auth boundaries. Give classroom/session context priority and label classroom, world-presence, and economic API status separately where available. |
| Classroom | Instructor classroom create/list/detail, join codes, admission approvals, roster, sessions, roles and closure flow. Student can request/join and view classroom/session entry points. | Classroom, course, scenario, and session can feel like separate products. Role assignment/progression is spread across pages. | Preserve established admission and closure APIs. Compose them as one Classroom home with clearly grouped Setup, People, Simulations, and Archive. |
| Scenario authoring | Model discovery and compatible typed editors; draft/version lifecycle, validation, preview, publish, templates, role/objective inputs for supported models. | Cross-model comparison and “what will students do?” overview can be stronger. Authoring must not expose unsupported knobs. | Preserve typed editors, backend validation, frozen versions, and model-specific capabilities. Add a review step that summarizes actual published configuration. |
| Session launch | Published scenario selection, classroom/session creation, team/role controls and student admission; workflow contract exposes allowed transitions and blockers. | Instructor has to move among setup, session and runtime surfaces to understand progress. | Reframe as a preflight-to-live flow over existing routes/services; do not replace authoritative workflow. |
| Student workspace | Direct session access, recovery, role/team/phase, generic action UI, paired quotation v1/v2 dedicated workspaces, optional world link. | Native generic action form is too technical when actions are available; “work” and “world” entry points may look like peers even though one is essential. | Make the academic workspace the default session landing. Render model-specific views from frozen model/gameplay metadata. Keep Honeyville secondary and optional. |
| CompetitiveMarket | Team/round model. Paired quotation v1 and opted-in v2. V2 has one designated buyer and seller, one-unit sealed quotation slots, correction generations, instructor readiness, execution and released result. | Results support a narrow paired exercise, not broad market equilibrium, personal profit or welfare claims. v1 retains different constraints. | Use as the grounded reference. Explain quote → confirmation → instructor execution → released model result. Keep v1/v2 rules distinct. |
| Short-Run Macro | `Economics.ShortRunMacro:1.0.0` and typed authoring exist. Installed model accepts qualitative institutional actions and produces authorized macro projections/causal reports. | Existing student adapter primarily displays authorized state; the broader guided decision/expectation experience is not fully realized in the current student UI. | Proposed richer model workspace may surface only existing role/capability/action/projection fields. Preserve current backend scoring and permissions; do not create new policy actions in the UI. |
| Outcomes and reflection | Paired result display, period attribution, workflow stages, existing analytics/replay types and backend services are present in parts of the platform. | A universal reflection submission/personal reasoning record is not supported by paired quotation contracts. Current common result release and reflection behavior has documented visibility/lifecycle limits. | Reuse supported views only. Treat debrief prompts and discussion as instructor-led unless an approved reflection contract exists. |
| Honeyville | Phaser 4 tilemap, movement, collision, facilities, camera, multiplayer presence, ordered revisions/snapshot recovery, reconciliation and scene lifecycle; direct workspace remains independent. | Exploration can distract from decision tasks; world-information parity and service-specific connectivity can be clearer. Rendering and movement are not academic evidence. | Preserve Phaser and original assets. Use it as optional social/context layer and render only model-authorized environmental projections. |
| Accessibility and resilience | Semantic forms and navigation, keyboard/focus patterns, direct session routes, reduced-motion foundations, API/world separation and reconnection paths are established. | Full screen-reader/keyboard audit and ordinary-device user testing remain necessary; some complex charts need text equivalents. | Extend with a11y acceptance per screen, chart summaries, reduced motion and a robust direct fallback. |

### What the current product should not claim

- A paired bid/ask example is not a complete competitive-equilibrium experiment. Its result is the reported outcome of the specific paired rule and frozen configuration.
- A team result does not prove each member's contribution, reasoning, profit, or learning.
- A Short-Run Macro scenario is a teaching model, not an empirical forecast for a real economy.
- A visually active building does not prove that the model computes its concept. Institution activation and projections must be bound to actual scenario capabilities.
- Presence, online time, movement, clicks, and submission speed are not learning evidence.

## Direction review: A, B, and C

Scores are qualitative design judgments for this product; they are not user-research measurements. **High** is favorable except engineering complexity, where High means greater cost.

| Direction | Educational value | Engagement | Cognitive load | Accessibility/fairness | Class-time efficiency | Complexity | Existing-module fit | Long-term extensibility |
|---|---|---|---|---|---|---|---|---|
| A. Movement-first world | Medium for spatial/institutional orientation; weak if movement competes with decisions | High for exploration | High risk: map navigation becomes an extra task | Poor unless every essential action has a fully equivalent non-spatial path | Low to medium; travel consumes teaching time | High: scene, navigation and network state become a gate | Uses Phaser well but conflicts with educational-foundation constraints | Medium; spatial mechanics may be awkward for abstract models |
| B. Direct economics laboratory | High for decision clarity and analytical focus | Medium; relies on meaningful model feedback and discussion | Low to medium | High with accessible forms and direct service access | High | Medium; model-specific forms/charts still need engineering | Strong for existing session and economic APIs; underuses world investment | High if adapters remain model-specific |
| C. Hybrid living economy | High if model evidence stays explicit and the workspace remains primary | High; social presence and optional context enrich the lab | Medium; must clearly subordinate exploration | High when the direct route is complete and equivalent | High; students can skip traversal | High initially, but reuses current Phaser bridge | Best fit: preserve both React academic UX and Honeyville | Very high if projections are generic envelopes and models declare active institutions |

**Recommendation: C, with B as the required baseline and A rejected as the default.** The hybrid is not a compromise that makes the world mandatory. Its core is the direct laboratory; the world is an optional second surface over the same authorized academic service. If the team cannot maintain parity or the renderer becomes a reliability problem, the academic experience still stands on its own.

## Product structure

Use three durable levels:

1. **Course / Classroom** — instructor-owned teaching context, roster, admission, published simulations and history.
2. **Simulation session** — a particular frozen scenario run, with its own team/role assignments, periods, phase, status and authorized data.
3. **Model workspace** — the model-specific decision and analysis interface within a session.

Do not make “classroom” and “simulation” competing concepts. One classroom can host multiple simulation sessions over a term; each session uses one published, frozen scenario version and may run a model-defined sequence of periods. Scenario is the reusable academic design; session is the actual run.

## Proposed navigation and student journey

### Student information architecture

```text
Home
└── My classrooms
    └── Classroom overview
        ├── Available simulations
        │   └── Session briefing / workspace (default)
        │       ├── Decision workspace (model-specific)
        │       ├── Information & analysis (authorized)
        │       ├── Results & reflection (released only)
        │       └── Explore Honeyville (optional)
        └── Past sessions (authorized history)
```

### Student journey

| Moment | Student question | Proposed screen behavior | Actual state authority |
|---|---|---|---|
| Sign in | Where is my class? | Home lists enrolled classrooms and pending admission state; no invented sessions or join rights. | Authenticated classroom services and membership. |
| Join | What do I need to do? | Request access using the supported code/admission flow; show Pending/Approved/Declined with next step. | Admission response. |
| Choose simulation | What is open now? | Classroom timeline lists launched/available/completed sessions from authorized data; show title, model, status and role if released. | Session list, scenario metadata, workflow recovery. |
| Enter | What is this lab about? | Briefing: learning question, model assumptions, phase/period, role/team, objectives, constraints, available information and instructor instructions. | Frozen scenario manifest + authorized projection + workflow. |
| Observe/analyze | What can I see, and what is private? | Model workspace leads with role-authorized measures. Analysis tools appear only if supported. Use units, periods, and source labels. | Capability-filtered model projection. |
| Decide | What action is allowed now? | Typed model form, explicit constraints, draft and review; no JSON editor in normal student flow. Clearly distinguish draft from submitted/confirmed. | Backend actions, phase, assignment, gameplay policy and constraints. |
| Confirm | What does this do? | Review role, period, chosen inputs, quantity/constraints and consequence of confirmation. Keyboard-operable final action. | Submission response and recovery state. |
| Wait | Who acts next? | State “Accepted; awaiting instructor execution” (or exact server state). Explain blockers only from authoritative workflow. | Acknowledgment + workflow/readiness. |
| Experience | What happened? | After release, show actual period result, units, matching/outcome, available explanations and information withheld. | Released projection/results only. |
| Reflect | What did I expect? | Instructor-led discussion using released data. A personal prediction/reflection capture is shown only if a supported contract exists. | Current platform has limited per-model reflection submission support. |
| Review | What did this session include? | Historical timeline separates role, submitted actions, execution, released outcomes and feedback; no invented individual gains. | Authorized session history/analytics. |

At every point the page should identify current phase and whether the next step belongs to the student or instructor. A paused world connection should not change economic availability; an expired authentication or revoked session should fail closed with a recovery route.

## Proposed instructor journey and control-room structure

### Instructor information architecture

```text
Instructor home
└── Classroom
    ├── Overview (class status, next teaching action, active session)
    ├── People (admission, roster, teams, role assignment)
    ├── Simulations
    │   ├── Scenario library / authoring / validation / preview
    │   └── Session setup and preflight
    ├── Live control room (one active session)
    │   ├── Stage and period
    │   ├── Participants and readiness
    │   ├── Model-specific execution/readiness
    │   ├── Released outcomes
    │   └── Projector view (read-only, policy-filtered)
    ├── Reflection / discussion
    ├── Session history and analytics (only supported data)
    └── Classroom closure / archive
```

### Instructor workflow

1. **Set up the classroom:** create classroom within the current course model, review code, admit students, handle roster.
2. **Choose or author a scenario:** select only a compatible model/template, edit supported parameters and role objectives, validate and preview with backend. Review frozen version summary before publish.
3. **Prepare a session:** select classroom and published scenario; inspect teams, designated roles, privacy disclosures, active institutions, participation accommodations, and launch blockers.
4. **Launch and observe:** a single live room shows status, phase, period, transition options, participants, launch readiness, current decision readiness, submission/confirmation states, and service availability. Distinguish “connected” from “ready” and “submitted.”
5. **Facilitate:** choose only backend-reported transitions. Explain why the next stage is blocked. Execution remains a separate model action where the contract separates it from phase transition.
6. **Execute:** show authoritative readiness and server blockers, then request execution. Report backend acceptance/failure; never optimistically advance.
7. **Release and interpret:** see only instructor-authorized results. Projector mode uses the same release and privacy policy, hides controls, and supports legible large type.
8. **Reflect and close:** show model-specific discussion prompts if frozen scenario metadata includes them. Review history and analytics only where permitted. Classroom closure uses the audited preview/confirm/reason/receipt workflow already implemented.

### Live control room hierarchy

- **Top strip:** classroom/session name, model/version, status, period/phase, service health (HTTP academic API, classroom hub, world presence separately).
- **Main stage:** permitted next transition or execution action; authoritative blockers; decision deadline only if configured.
- **Participant rail/table:** student, team, role, launch-ready, current-phase submission/confirmation, round-ready, last update. Do not expose private quotation values or counterpart private information.
- **Model panel:** readiness endpoint, execution state, result release. Use module-specific details; no generic quote-count heuristic.
- **Instructor notes:** frozen objectives, briefing, reflection prompts and private facilitation notes only if local support is approved.

Avoid a real-time wall of animated avatars as the primary instructor monitoring view. The instructor needs a quiet, scannable account of learning-stage progress.

## Gamification and engagement policy

The product should use **inquiry mechanics**, not reward mechanics.

| Idea | Status | Recommendation / prerequisite |
|---|---|---|
| Role-based decision with constraints | Implemented by current model/session contracts | Present clearly; use frozen scenario role and capability data. |
| Predict before execution | Macro model supports directional prediction with its action and assessment mechanism; paired market prediction action exists in model but its classroom contract/UX should be checked per scenario | Show only when the frozen scenario/action exposes it. Label a student expectation separately from model prediction and outcome. Do not invent a new persistence endpoint. |
| Compare expectations to results | Supported in Short-Run Macro assessment output; paired v2 release has matching/price but no individual prediction result workflow established | Use macro-authorized result. For paired quotation, offer instructor discussion prompts unless an approved prediction contract exists. |
| Scenario challenge briefs | Current scenario title, learning objective, prompt and constraints support a challenge frame | Frame around an economic question, not a timed race or score. |
| Team discussion and justification | Scenario has prompts; v2 confirms role quotation; persistent individual reasoning record is not established for paired workflow | Support live classroom discussion. Persist only through an approved contract and privacy/assessment policy. |
| Instructor-led shocks | Short-Run Macro has supported scheduled/instructor shocks; CompetitiveMarket has model-defined scheduled shifts (not all settings have intended classroom meaning) | Show only declared model inputs and allowed phases; make assumptions explicit. No arbitrary “surprise” button. |
| Multiple-round learning/adaptation | Session lifecycle/scenario horizons support rounds for installed models | Compare same-model authorized periods with units and model assumptions. Avoid misleading cross-version comparisons. |
| Optional institution exploration | Honeyville world/presence is implemented | Curiosity path, no reward, hidden economic information, or action privilege. |
| Badges, wealth ranking, XP, movement races | Not implemented; not recommended | Reject as academic measures without a separately validated rubric and evidence model. No movement/latency/hardware advantages. |

## Prioritized roadmap and approval gates

### P0 — Product decisions before implementation

- Approve the hybrid/direct-first principle and one classroom → many sessions → frozen scenario structure.
- Name the source of truth for each status and the allowed data scope for student, instructor and projector views.
- Agree how classroom time, accommodations, missed connection and student late arrival are handled without ranking by speed.
- Academic owners approve how learning objectives, model assumptions, prediction/expectation and reflection evidence are represented.

### P1 — Experience consolidation using existing contracts

- Reorganize information hierarchy in a design-only review, then implement in a separate authorized batch.
- Make student home/classroom/session discovery task-focused.
- Create one coherent instructor session room around existing workflow, readiness, execution and results services.
- Keep scenario/model adapters typed and preserve frozen gameplay classification.
- Separate HTTP session/economic connection, classroom SignalR, and world presence indicators.

### P2 — Model-specific academic workspaces

- Paired v2: improve decision review and released-result explanation without changing confirmation semantics.
- Native CompetitiveMarket and paired v1: retain appropriate distinct flows and explain actual limitations.
- Short-Run Macro: surface supported qualitative actions and role-authorized projection/assessment data only after exact action contract/UI acceptance is verified.
- Add common accessible chart primitives with plain-text summary and downloadable data only where authorized.

### P3 — Learning evidence and instructor analytics (contract + academic review required)

- Define prediction/justification, individual versus team evidence, consent/visibility, retention and instructor feedback.
- Ensure evidence is not inferred from presence, time online, clicks or team wealth.
- Design replay as a verified event/result narrative with explicit provenance; do not reconstruct missing/private values.

### P4 — World projection enrichment

- Activate Honeyville institutions per scenario manifest and model projection.
- Add only deterministic, released, authorized visual changes with a text equivalent.
- Profile on ordinary devices and test keyboard/screen-reader parity before adding visual detail.

## Acceptance criteria for the redesign

- Direct academic route fully supports every required decision and authorized view without Phaser or world SignalR.
- World interaction opens the same component and service path, with no different permission, timing, or data.
- Student identifies phase, period, role, team, next action, and whether waiting on instructor within a short moderated usability task.
- Instructor sees session stage, role assignment, launch readiness, decision readiness, authoritative blocker and allowed next operation in one live session surface.
- No submission is represented as execution; no unreleased/unauthorized result is displayed.
- CompetitiveMarket copy never infers personal profit, welfare, or market equilibrium without an approved measure.
- Short-Run Macro copy labels outputs as this model's deterministic teaching projection, not an empirical forecast.
- Future modules are labeled conceptual until exact model IDs/contracts are published.
- Critical flows pass keyboard-only, screen-reader review, reduced-motion, narrow-screen, loss-of-world-presence and session-switching tests.
- Ordinary laptop profiles establish frame/interaction budgets; local synthetic sprites are never presented as network capacity.

## Review artifacts

- [Experience architecture](model-simulator-2-experience-architecture.md)
- [Visual direction and design tokens](model-simulator-2-visual-direction.md)
- [Isolated concept prototype](../design-prototypes/model-simulator-2/index.html) — static fixture content; not routed or connected to production.
