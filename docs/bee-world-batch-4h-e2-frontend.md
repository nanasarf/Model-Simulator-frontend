# Batch 4H-E2 — Frontend implementation and acceptance

## Outcome

Implemented the E1-authoritative workflow UI and classroom closure flow in the existing application. Students and instructors see the server-reported simulation stage and only receive lifecycle controls when the workflow says they can be invoked. Classroom closure now requires a fresh impact preview, a nonblank reason, explicit confirmation, an idempotent request, and a committed backend receipt.

## Verified environment and contract

- Backend branch: `backend/bee-world-4h-e1`
- Backend handoff HEAD: `110c87a84e56c8e5aab95e4eb28c63638c7154ea`
- Running API assembly reported by the handoff: `dabd4a060cf8a22e941ecb232fbd1dd7a199e1db`
- API: `http://localhost:5072`; `/health/ready` returned HTTP 200 `Healthy` before live testing.
- Database: dedicated E1 PostgreSQL test database; 16 migrations applied.
- Frontend used by browser tests: Vite at `http://127.0.0.1:5175`, with `/api` proxied to port 5072. No shared frontend process or backend main branch was replaced.
- Frontend branch/HEAD during validation: `main` / `8ff00946c626a565b62cbb9dca8fa27b01340468`; E2 changes remain uncommitted in the existing working tree.
- Prepared session used for non-destructive policy-v2 workflow and scenario-version discovery: `738bd9cf-54ae-4b0e-bfa0-3d576f70ee53`. Its classroom was not closed.
- Frontend workflow contract consumed: `protocolVersion: 1`, `SessionWorkflowView`, `WorkflowPermission`, `WorkflowTransition`, participant/instructor permissions and progress. Closure types consumed: `ClassroomClosureImpact`, `CloseClassroomRequest`, and `ClassroomClosureReceipt` from `src/types/session-workflow-v1.ts`.
- Contract endpoints used: `GET /api/v1/sessions/{id}/workflow?view=student|instructor`; `GET /api/v1/classrooms/{id}/closure-impact`; `POST /api/v1/classrooms/{id}/closure`; `GET /api/v1/classrooms/{id}/closure`.

## Frontend changes

- Added typed E1 workflow and classroom-closure contracts and a session workflow query key/service.
- Added a stage panel showing status, round, phase, role/team, launch readiness, phase readiness, submission/confirmation state, and the next permitted action. Earlier phases are shown only when present in authorized history; it does not assume a universal phase sequence.
- Student launch and round readiness controls use `changeLobbyReadiness`, `roundReadinessRequired`, `roundReadinessAccepted`, `setReady`, and `setNotReady`. Briefing no longer shows a misleading round-ready control. Required submissions or quotation confirmation are explained before readiness.
- Instructor Start/Pause/Resume buttons and transitions use workflow permissions. Phase options come from `nextTransitions`; `execute-round` is presented separately and gated per team. Successful mutations refresh workflow and recovered session state; conflicts trigger authoritative refresh and remain visible.
- Native CompetitiveMarket actions are filtered by current phase and authorized availability. Invalid selected actions are cleared; an empty action list displays an explanation instead of an enabled-looking JSON form.
- Added preview-and-confirm closure UI. It displays classroom identity, session and participation impact, impacted students, and preserved records. The confirmation sends the current impact token, `confirm: true`, reason, and a retained `Idempotency-Key` for the same retry identity.
- `classroom.impact_changed` invalidates confirmation and requires reviewing the refreshed impact. `classroom.closed` attempts to recover the committed receipt. Successful closure invalidates classroom/session queries and removes closed session caches. Access-revocation events stop affected session/world state and redirect former participants; repeated events are safe.
- Existing legacy classroom DELETE behavior remains available through its existing service contract; the new UI uses the E1 closure operation.

### Files changed for E2

- `src/types/session-workflow-v1.ts`
- `src/features/sessions/service.ts`
- `src/lib/api/query.ts`
- `src/features/simulation/SessionWorkflowPanel.tsx`
- `src/features/simulation/workspace.tsx`
- `src/features/instructor/sessions.tsx`
- `src/features/competitive-market/MarketInstructorProgression.tsx`
- `src/features/courses/service.ts`
- `src/features/instructor/classrooms.tsx`
- `src/features/student/home.tsx`
- `src/features/world/HoneyvillePage.tsx`
- `src/features/world/presence.ts`
- `src/lib/signalr/session-connection.ts`
- `src/components/states.tsx`
- `tests/session-workflow-panel.test.tsx`
- `tests/classroom-delete.test.tsx`
- `tests/gameplay-routing.test.tsx`
- `tests/helpers.ts`
- `e2e/classroom-closure-live-e1.spec.ts`
- `e2e/session-workflow-live-e1.spec.ts`

The working tree contains other pre-existing uncommitted files from earlier batches. They were preserved and are not included in the E2 file list above.

## Acceptance evidence

### Fixture-backed

- Unit/React suite: **PASS — 235 tests across 28 files**.
- Browser regression suite: **PASS — 23 passed, 6 skipped**. Skips were live-account/backend scenarios in the general suite; the separate live E1 cases below were run.
- Production build: **PASS** (`tsc -b` and Vite build). Vite emitted the existing large-chunk advisory for the Phaser game bundle.
- Workflow UI tests: **PASS**, including phase-gated readiness, permission-gated controls, and recovery presentation.
- Closure UI test: **PASS**, including preview, explicit reason/confirmation, exact request body and presence of an idempotency header.
- Gameplay-routing tests: **PASS** for native, v1/v2 and unsupported policy routing regression coverage.

### Live backend/browser

The prepared-session live test used three independent browser contexts authenticated as instructor, buyer, and seller. The workflow endpoint returned HTTP 200 for both student and instructor views; the paired-v2 student workspace returned HTTP 200. Buyer and seller roles and the Briefing phase were visible, and no round-readiness action appeared during Briefing. The prepared session was not mutated. Evidence: [student workflow screenshot](bee-world-batch-4h-e2-frontend/live-student-workflow.png), [instructor workflow screenshot](bee-world-batch-4h-e2-frontend/live-instructor-workflow.png), and [sanitized response summary](bee-world-batch-4h-e2-frontend/live-workflow-responses.json).

The separate disposable closure test passed using the same three accounts and a newly created classroom. It created one Running and one Paused policy-v2 session, admitted two students to each, and opened the actual React closure dialog. The preview reported 2 active sessions, 4 active participations, and 2 affected students; its session rows showed the expected resulting `Cancelled` state. The UI required a reason and explicit checkbox confirmation. Closure returned HTTP 200 with `completionStatus: Committed`; receipt recovery succeeded. Both former students were redirected to `/student`, and direct session-state requests returned HTTP 404. The prepared classroom/session was untouched.

- Disposable classroom: `4ce4666a-1c10-4d10-96c0-28adccdbacdb`
- Running session: `8e0d18c2-63d0-4c49-8381-d1fa4608dc1a`
- Paused session: `2638586d-4d99-4ac6-bb38-5b9ec814181d`
- Sanitized receipt/evidence: [live closure evidence](bee-world-batch-4h-e2-frontend/live-closure-evidence.json)
- Screenshots: [student stage](bee-world-batch-4h-e2-frontend/live-student-stage.png), [instructor closure impact preview](bee-world-batch-4h-e2-frontend/live-closure-preview.png)

The general browser suite also exercised the existing Phaser scene, multiplayer connection recovery, navigation cleanup, and session isolation. The synthetic 30-bee headless run measured about 11.4 FPS and 104.2 ms p95 frame time under SwiftShader; this is a renderer-only headless result, not a classroom/network-capacity claim.

## Remaining limitations

- Live tests did not mutate the prepared policy-v2 session through Decision, Results, Reflection, and Completion; preserving the handoff's prepared state was intentional. Those paths remain covered by existing fixture-backed workflow and economic lifecycle tests, not by this E1 live run.
- The live closure test covered Running and Paused session cancellation, committed receipt recovery, participant redirect, and post-closure 404. Impact-token mismatch, explicit idempotent retry after a lost response, unauthorized closure, and duplicate revocation delivery were not independently exercised live.
- The UI receives progress/history and current workflow, but cannot mark an unobserved historical phase complete; a stage is marked completed only when authorized history contains its phase transition.
- No accessibility audit with assistive technology or ordinary physical-device performance test was performed for this batch.
- No backend changes, commits, merges, or pushes were made.
