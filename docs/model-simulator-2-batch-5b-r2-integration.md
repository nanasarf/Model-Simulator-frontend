# Model Simulator 2.0 — Batch 5B-R2 Integration

## Scope and integration state

This closeout integrates the reviewed 5A design, G1/G2B movement-test work, 5B production interfaces, R1 access correction, and R2 regression fixes. No backend contracts, economics, authorization rules, quotation policies, or multiplayer protocols changed.

The implementation candidate is based on `30eba86` in the `frontend/model-simulator-2-batch-5b` history, whose pre-5B base is `8369cd3`. The final default regression passed; R2 is ready for normal publication and integration. No force push or history rewrite was used.

## Root causes and fixes

Two live UI defects were confirmed and corrected:

1. An untouched TanStack Query mutation exposes `error: null`. The session workspace forwarded that `null`, and `SessionWorkflowPanel` rendered every non-`undefined` value as an error, so all roles could see a false “Unable to connect” alert despite successful HTTP responses. The workspace now forwards only non-null errors, and the panel independently treats null as absent. A routed regression test asserts that a clean workflow has no alert. Three independently signed-in live pages then showed no false connection alert.
2. The v2 workspace counted historical `executionEligibility: superseded` submissions as competing active quotations after an audited correction. The warning now counts only non-superseded submissions for v2; v1 retains its prior count behavior. Superseded quotations remain visible in the authorized history. A fixture regression covers an old superseded quotation plus the current effective quotation, and the live corrected v2 workspace no longer shows the warning.

The R2 responsive fix gives the instructor's designated-slot table a keyboard-focusable, horizontally scrollable region with a width constrained to its parent. The policy publication page also uses neutral launch-readiness language instead of displaying the unresolved-D3 warning for every CompetitiveMarket publication.

## Reviewed branch history

The eight commits ahead of the pre-5B frontend main were:

- `3556a6c` — G1 movement investigation.
- `05f9471` — G2B live movement acceptance.
- `7b7cc4c` — Model Simulator 2.0 product, architecture, and visual direction.
- `001a11c` — 5B application shell and production workspace implementation.
- `6f59c9c` — clarify unavailable student-session access.
- `bf39212` — R1 acceptance report.
- `8c95885` — R1 publication verification.
- `25cd55b` — finalize R1 publication report.
- `30eba86` — align frontend regressions with redesigned workflow ownership (added during R2; the original branch was eight commits ahead before this commit).

The branch inventory includes the 5A documents/prototype, G1/G2B reports and world-live tests, 5B application components and regressions, R1 report/screenshots, and the R2 files below. Pre-existing modified screenshots, older batch artifacts, and other dirty-tree changes were not staged or included.

## R2 files

- `src/features/competitive-market/PairedQuotationWorkspace.tsx` — count effective v2 submissions for the multiple-quotation advisory.
- `src/features/competitive-market/MarketInstructorProgression.tsx` — add an accessible bounded scrolling region for the wide readiness table.
- `src/features/simulation/workspace.tsx` and `src/features/simulation/SessionWorkflowPanel.tsx` — avoid rendering a null mutation error as a connection failure.
- `src/app/model-simulator-2.css` — constrain horizontal table overflow.
- `src/features/scenarios/library.tsx` — clarify publication readiness without applying the v1 D3 advisory globally.
- `tests/paired-quotation-v2-ui.test.tsx`, `tests/workspace.test.tsx`, `tests/published-version.test.tsx` — regressions for superseded v2 history, null mutation errors, and publication copy.
- `e2e/paired-quotation.spec.ts`, `e2e/paired-quotation-v2.spec.ts` — update browser fixtures to the authoritative workflow controls.
- `docs/model-simulator-2-batch-5b-r2-integration.md` and the eight screenshots in `docs/model-simulator-2-batch-5b-r2-integration/`.

## Validation

### Automated checks

- Unit/React: **235 passed**, 29 files.
- Production TypeScript/Vite build: **passed**. Existing warnings remain for SignalR pure annotations and the large Phaser game chunk; no build errors occurred.
- Full configured Playwright suite on the earlier clean candidate: **23 passed, 4 skipped**. This run occurred before the final effective-submission warning filter.
- Final default configured Playwright suite on the exact R2 source: **23 passed, 4 skipped**. E1 live workflow and closure tests were not run because their isolated environment was unavailable. Two world-live tests were skipped because live credentials were absent.
- Collision/navigation test repeated serially: **5/5 passed**, each about 1.3 minutes.
- Focused Paired Quotation browser suite after the effective-submission change: **6 passed**.
- Live privacy-redacted responsive capture after both fixes: **passed** for instructor and buyer at 1440, 1024, 768, and 390 CSS pixels; all measured document widths equaled viewport width. Keyboard Tab focus landed on a link with a visible solid outline.

An earlier dirty-worktree run showed unrelated test failures. The final exact candidate passed the collision test five times and the default browser suite.

### Live economic acceptance

The real React UI used three independently authenticated test contexts against the integrated API on port 5073 and the dedicated test database. Backend source/runtime identity was `0d9817a3db29b0195354d1e5d4495a89d8b4dd41`, from the integrated backend main environment reported at `2774544`.

The disposable policy-v2 session completed through Briefing, Decision, confirmation, instructor correction, readiness, Locked, execution, Results, Reflection, and Completion. The instructor reopened the buyer slot with a reason; the slot advanced to generation 1, and a stale generation-0 request was rejected with HTTP 409 `decision.slot_stale`. Buyer and seller workspaces recovered their own authorized state. The server released a period-1 matched result at model-reported price 50 and quantity 1; no personal profit or welfare was inferred. Instructor and both student state/workspace endpoints returned HTTP 200 at Completion. No private quotations are included in this report or screenshots.

The previously accepted full three-account lifecycle predates the final presentation-only warning filter. After that filter, the final source passed the 235-test suite, build, focused paired-quotation browser suite, and live completed-session UI checks. It did not rerun economic mutations against the already completed session.

## Screenshots and visual/accessibility notes

All eight screenshots are live-backend views of the completed acceptance session. Student-only schedules, tables, and quotation history were covered with warm-neutral masks before saving; public released results remain visible. Files are named by role and viewport (`buyer-*` and `instructor-*`).

At 1440, 1024, 768, and 390 pixels, student and instructor pages had no document-level horizontal overflow. The wide instructor readiness table remains available inside its focusable scroll region. Keyboard focus was visibly outlined. Reduced-motion and layout source support were inspected; there was no physical screen-reader or device audit.

The browser renderer was headless Edge/SwiftShader. A local 30-sprite synthetic rendering test measured about 12.3 FPS and 90.3 ms p95 frame time in that software-rendered environment. This is not an ordinary laptop or 30-networked-student capacity result. No hardware-accelerated laptop benchmark or classroom-scale live network test was performed for R2.

## Compatibility and limitations

- Native CompetitiveMarket, Paired Quotation v1/v2, Short-Run Macro, and unsupported-policy routing remain separate.
- Direct academic access remains independent of Phaser and world presence; Honeyville remains optional.
- Existing classroom closure and revocation behavior was regression-tested in the configured suite and not changed.
- The four credential-dependent live browser cases remain skipped in the general Playwright suite; the three-account v2 acceptance was run separately against the real backend.
- Screen-reader, physical-device, and ordinary hardware performance audits remain outstanding.
- The backend's classroom-scale p95 and capacity claims are not frontend performance evidence.

## Working-tree preservation

Only the explicit R2 files are to be committed. Existing modifications to earlier batch evidence, other scripts/tests, `.artifacts`, and unrelated source files remain unstaged and preserved.

## Integration blocker

The owner-approved release policy accepts prior R1 three-account v2 lifecycle evidence. Prior F3 closure evidence supports unchanged behavior, but is not claimed as a new R2 live test. E1 remains unverified on the redesigned UI; its tests remain in the repository for a correctly configured isolated environment.
