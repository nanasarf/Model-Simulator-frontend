# Model Simulator 2.0 — Batch 5B Frontend

## Scope

Batch 5B implements the first production vertical slice of the approved direct-first hybrid experience. Academic tasks stay in the React session workspace; Honeyville remains an optional route to that same workspace. Phaser, authentication, API contracts, economic rules, classroom management, and frozen gameplay routing were not redesigned.

The design basis is the Batch 5A product redesign, experience architecture, visual direction, and isolated fixture prototype at commit `7b7cc4c`. The v2 UI continues to consume the existing paired-quotation-v2 contracts and session workflow projection.

## Changed files

- `src/app/model-simulator-2.css` — scoped tokens and shared application styling.
- `src/main.tsx` — loads the Model Simulator stylesheet after legacy styles so its intended shell and control styles win the cascade.
- `src/app/shell.tsx` — task-oriented instructor/student navigation and Model Simulator identity.
- `src/features/simulation/workspace.tsx` — session identity, stage context, workflow integration, and secondary Honeyville entry.
- `src/features/simulation/SessionWorkflowPanel.tsx` — clearer stage rail and visually emphasized server-permitted instructor actions.
- `src/features/competitive-market/PairedQuotationWorkspace.tsx` — clearer v2 context, next step, status, role information, and workflow-authorized readiness display.
- `src/features/competitive-market/MarketInstructorProgression.tsx` — v2 instructor control-room identity and structured readiness presentation.
- `tests/model-simulator-2-workspace.test.tsx` — readiness permission regression coverage.
- `docs/model-simulator-2-batch-5b/` — sanitized fixture-backed interface screenshots.
- `docs/model-simulator-2-batch-5b-frontend.md` — this report.

No pre-existing unrelated dirty files were included in the Batch 5B change set. Work remains on the dedicated branch `frontend/model-simulator-2-batch-5b`; it has not been merged to `main`.

## Visual foundation

The new scoped tokens use charcoal/black shell surfaces, honey gold and restrained amber accents, warm paper reading surfaces, warm neutral form fields, muted complementary text colors, and clear success/warning/error/focus states. Typography uses the system sans stack for interface text, a Georgia/Charter editorial serif for headings, and existing tabular numeric styling for economic values. Borders are fine and sparse; transitions are restrained and reduced under `prefers-reduced-motion`.

Small-screen layout wraps the authenticated brand and account controls, and long session/team identifiers wrap rather than widening the page. The CSS was moved after the legacy stylesheet after browser evidence showed the earlier cascade left several old shell rules active.

## Production behavior implemented

### Shared navigation and session context

The authenticated shell now identifies the product and groups existing routes around instructor overview, classrooms, scenarios, and live sessions; student overview, classrooms, and sessions remain available. Protected routing, account switching, administration, setup, and history routes remain intact.

Student and instructor session pages show the session title, model/version, server-recovered status, phase, round, role/team context, connection status, and one optional world/setup route. The accessible page heading remains “Simulation session.” The Honeyville link is labeled “Enter Honeyville (optional).”

### Student paired-quotation v2 workspace

The existing v2 workspace remains selected only by frozen gameplay metadata. Its presentation gives prominence to scenario/period/role/team, server-provided role objectives and authorized schedules, quotation history, the deliberate review/confirmation step, correction and slot-generation state, period readiness, and released result attribution. A new “Your next step” message describes the currently appropriate action or the instructor-controlled wait. The readiness control uses the authoritative workflow’s `currentRoundReady`, `roundReadinessRequired`, `setReady.canInvoke`, and blockers; it does not invent permission or change the existing mutation contract.

Quotation confirmation, one-unit quantity, idempotency, generation-scoped resubmission, server validation, privacy, instructor correction, execution, and results remain backend-controlled. Native CompetitiveMarket, paired v1, macroeconomics, unbound, and unsupported policy routing was not changed.

### Instructor control room

The existing progression and readiness endpoints remain authoritative. The interface labels the paired-quotation policy, distinguishes its readiness dashboard from workflow progress, presents readiness in a structured table, and emphasizes only controls already marked invokable by the server. Existing blockers, corrections, execution and result-release behavior remain unchanged.

### World boundary

Honeyville remains optional. Direct and world entry continue to use the same session workspace and backend services. No economics action depends on avatar position, movement authority, proximity, or world SignalR presence. No Phaser or multiplayer implementation was changed.

## Screenshots

These images are fixture-backed Playwright captures of the production React components, not live economic values. They use the authoritative consumer contract fixtures and are labeled as such:

- [Student paired-quotation v2 workspace](model-simulator-2-batch-5b/student-workspace-v2-fixture.png)
- [Instructor v2 readiness/control room](model-simulator-2-batch-5b/instructor-readiness-v2-fixture.png)
- [Student session shell and decision workspace](model-simulator-2-batch-5b/student-workspace-fixture.png)
- [Instructor session shell and progression](model-simulator-2-batch-5b/instructor-control-room-fixture.png)

The live test did not reach the economic workspace, so no live-backend result screenshot is claimed.

## Validation

### Unit and build

- Full Vitest suite: **29 files, 237 tests passed** on the final source.
- TypeScript and Vite production build: **passed**. Vite emitted the existing large Phaser/game chunk warning and an upstream SignalR annotation warning; there were no build errors.
- Focused 5B readiness test: passed as part of the full suite.

### Browser regressions

- Honeyville browser file: **16 passed**, including map navigation/collision, scene lifecycle, optional return to the session, responsive controls, 30 local synthetic bees, secondary-tab movement restrictions, and world transport recovery.
- Paired Quotation browser file: **5 passed**, including direct/world equivalence, renderer/network fallback, authoring, and keyboard submission at 390px with reduced motion.
- Other full-suite browser cases: classroom roles and policy-v2 confirmation/correction passed.
- Seven environment-dependent live cases were skipped by the normal fixture suite.
- The first complete browser run exposed two stale Honeyville selectors after the session heading and optional entry labels changed. Those accessible labels were restored; both affected full files passed on rerun. The complete suite was not rerun after those label-only corrections; all previously passing non-world/non-quotation browser cases were unchanged.

The 30-bee report is renderer-only synthetic data under headless Chromium/Edge. It is not evidence of 30 authenticated connections or ordinary laptop performance.

### Live backend acceptance

The current integrated backend handoff was checked: runtime API `http://localhost:5073`, source version `0d9817a` (backend main documentation head `2774544`), with its dedicated integration database. Credentials remained in private environment variables and were not emitted.

The live three-account test used independent instructor, buyer, and seller contexts and the real React scenario/session workflow. It successfully authored/published the policy-v2 scenario, created the test session, admitted both students, assigned buyer/seller roles, collected launch readiness, started the session, and advanced to Decision. It then **failed** when student workspace recovery showed the server-backed “You were removed from this session” state. The browser did not reach quotation confirmation, instructor execution, release, or Reflection/Completion; this is not a live lifecycle pass. No evidence proves the cause was frontend or backend, and no economic action was sent by the test. The resulting test session is `7ca77d07-1f89-4540-822c-90cd77cb18ae`; it was not reset or closed.

An earlier attempt against port 5070 was not used for acceptance because it served a stale pre-E1 workflow endpoint. All accepted live progression observations above are against port 5073.

## Accessibility and remaining limitations

- Keyboard focus styling, labels, semantic headings/statuses, reduced motion, and narrow-screen layout are preserved or improved. Keyboard quotation submission passed the fixture browser case at 390px.
- This batch did not perform a manual screen-reader audit or test physical iOS/Android devices.
- Instructor participant privacy, authorized results, and hidden/private quotation rules remain governed by the current backend contracts.
- Full three-account live v2 confirmation/correction/execution/release remains unverified because the newly created test students lost access after launch. The implementation must not be called classroom-ready based on this run.
- Vite continues to emit large JS chunk warnings; no chunking changes were made because that would be separate performance work.
- No grading, leaderboard, prediction persistence, personal-profit metric, or reflection storage was introduced.

## Acceptance status

The production visual foundation and direct-first workspace slice are implemented, unit-tested, and buildable. Fixture-backed economics and navigation regressions pass. The separate live acceptance gate is **incomplete** due to the session-access failure described above and requires a backend/environment-supported rerun before classroom deployment.
