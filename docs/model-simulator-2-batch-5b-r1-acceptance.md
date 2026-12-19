# Model Simulator 2.0 — Batch 5B-R1 Acceptance

## Finding

The reported “You were removed from this session” state was misleading. It was triggered by an ambiguous 404 session.not_found, which does not distinguish removal from a session that is absent or inaccessible.

The original test session, 7ca77d07-1f89-4540-822c-90cd77cb18ae, was not configured with both students. An authenticated instructor read of session setup showed one participant: the buyer (6c3e76bc-00c6-438e-85f8-a0ba4740f1ae). The buyer received HTTP 200 from recovery, workflow, listing and the v2 workspace. The seller (10de0962-d271-4fbd-9699-a82f1f167a9d) received HTTP 404 session.not_found from recovery, workflow and the v2 workspace, and was absent from the authorized student session listing. The backend correctly denied an account without a participation record.

This was not a Batch 5B authorization regression. The same assertion and wording were present at the design branch base, 7b7cc4c. Batch 5B did not change session membership, authorization or workspace request behavior. The frontend defect was presenting an ambiguous 404 as proof that the student had been removed.

## Environment and live session

- Frontend branch: frontend/model-simulator-2-batch-5b
- Frontend starting commit: 001a11c
- R1 fix commit: 6f59c9c84b5d883ab97a2516e1190eddb201e3c3
- Frontend API proxy: Vite http://127.0.0.1:5177 → API http://localhost:5073
- Backend application source/runtime: 0d9817a3db29b0195354d1e5d4495a89d8b4dd41, ProductVersion 1.0.0+0d9817a
- Backend handoff documentation main: 2774544
- Database: dedicated simulation_4he1_20261217053454_56bfcc, 16 migrations applied
- Fresh live session: 7a56019c-1732-4e55-bd36-add0670210a3
- Classroom/scenario identifier: 0a6f8028-36ec-47cf-b7c7-11f1905c1103; scenario version 5f029402-c4e0-4e08-8efa-513c22a27eba
- Frozen gameplay: Honeyville.PairedQuotation, version 2
- Team: 0a708c53-6df0-44e8-bed8-3c9f17d4b018
- Independent accounts: instructor 98f2f3b1-19f2-49cb-b189-4e455ff9e66c, buyer 6c3e76bc-00c6-438e-85f8-a0ba4740f1ae, seller 10de0962-d271-4fbd-9699-a82f1f167a9d

Credentials and tokens were not recorded. All three accounts authenticated independently against the same API/database.

## Access observations

On the new session, both students had assigned, distinct BUYER and SELLER roles. At Draft/Briefing, Running/Briefing, and Decision before any quotation, each account received HTTP 200 from:

- GET /api/v1/sessions/{id}/state?view=student
- GET /api/v1/sessions/{id}/workflow?view=student
- The authorized student session listing
- The paired quotation workspace

The returned state kept the same session ID, team, role and gameplay v2 binding across the phase transition. Refreshing at Decision still returned HTTP 200. No SessionAccessRevoked notification was observed. This confirms that authorized participation survived Briefing → Decision on the live backend.

## Completed live lifecycle

The isolated three-account browser run used the actual React application and API. It confirmed the correction path and generation behavior, then completed the existing v2 workflow:

1. Buyer and seller opened their authorized workspaces in Decision.
2. Buyer confirmed a quotation at 90 and seller confirmed at 20.
3. The instructor reopened the buyer slot with a correction reason.
4. The buyer submitted the replacement quotation at 80 in generation 1.
5. A stale generation-0 confirmation was rejected with HTTP 409, code decision.slot_stale; it did not replace the new quotation.
6. Student readiness was recorded and instructor readiness was checked without disclosing private prices.
7. The instructor locked and executed the period.
8. Both authorized student workspaces showed the released period-1 outcome: price 50 and quantity 1.
9. The instructor advanced through Reflection to Completion. Both students refreshed and still saw Completion and the released outcome.

The eventual price/quantity matches the live model response; no personal profit or welfare outcome was inferred. The old-session test was never repaired by bypassing authorization; a fresh properly enrolled session was used.

The continuation runner initially attempted to resume the already advanced session at Decision and failed its stale precondition because the authoritative phase had become Reflection. This was a test resumption mismatch, not an application failure. A read-only state check confirmed Reflection and the released result; a phase-aware run then advanced to Completion successfully.

## Frontend correction

For an ambiguous student session-recovery 404, the page now says “We can’t open this session” and explains that the session may have closed, access may have changed, or the link may no longer be valid. It offers a route back to Student Home. It no longer asserts that the student was removed.

No authorization, retry, caching, routing, session-membership or economic behavior was changed. Other errors retain their existing handling.

## Files changed

- src/features/simulation/workspace.tsx — accurate, non-disclosing 404 fallback wording.
- tests/workspace-access-unavailable.test.tsx — regression test for session.not_found and the ambiguous-access copy.
- docs/model-simulator-2-batch-5b-r1-acceptance.md — this report.

Temporary live test scripts and private environment access were not included in the deliverable.

## Validation

- Frontend unit/React suite: **238 passed** across 30 test files.
- Production build: **passed** (tsc -b && vite build). Vite emitted existing SignalR annotation and large-chunk warnings; no build errors.
- Configured browser suite: **23 passed, 12 skipped**. The skipped cases were environment-dependent live tests and temporary R1 harnesses excluded by absent normal-suite configuration. Fixture-backed Honeyville, world recovery, quotation, keyboard/narrow-layout and access-revocation tests passed.
- Live access diagnosis: **passed** with separate instructor, buyer and seller contexts.
- Live v2 lifecycle through Completion: **passed** on the fresh session above.
- Browser rendering in the configured headless SwiftShader suite measured about 12 FPS for the 30-synthetic-bee test. This is not ordinary hardware performance or a live 30-student capacity claim.

## Limitations and publication

The 404 response intentionally does not reveal whether the cause is missing membership, closure or another access condition. The corrected copy preserves that privacy boundary. The original improperly configured session was left unchanged.

The fix was committed as 6f59c9c84b5d883ab97a2516e1190eddb201e3c3. The report publication update is bf392123f28e71e55c095753beb6532c8e3fadca. The final remote ref origin/frontend/model-simulator-2-batch-5b was verified at bf392123f28e71e55c095753beb6532c8e3fadca, matching local HEAD. No merge to main was performed. Pre-existing unrelated working-tree modifications remain unstaged and preserved.
