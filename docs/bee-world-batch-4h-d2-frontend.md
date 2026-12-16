# Batch 4H-D2 — Policy-aware routing and final browser verification

## Summary

Batch 4H-C2 is committed on the frontend `main` branch as `87d5f805a6d57790d5dd034409b3f4fd9c038db1` (`fix: route academic workspace by frozen gameplay policy`). The commit contains only the routing implementation, its tests, the C2 report and the five live C2 screenshots referenced by that report. Existing unrelated working-tree changes were left uncommitted.

The C1 frozen gameplay contract is integrated into backend `main`. A new policy-v2 scenario was authored and published through React, and a separate instructor, buyer and seller context completed the new session through the supported classroom and instructor workflows. Both student workspaces and instructor readiness used the expected policy endpoints. Buyer bid 80 and seller ask 20 were confirmed as one-unit quotations; backend execution reported the period-1 matched result at price 50, quantity 1. The session was progressed through Reflection and Completion.

## Versions and runtime

| Item | Verified value |
|---|---|
| Frontend branch / commit | `main` / `87d5f805a6d57790d5dd034409b3f4fd9c038db1` |
| Frontend base before C2 | `3aebfbfcc3b68b8b33c0669df95dcfefba32404f` |
| Frontend `origin/main` at verification | `3aebfbfcc3b68b8b33c0669df95dcfefba32404f`; local C2 commit is not pushed |
| Backend integrated `main` | `4dc611979533b9a44f38db7fc9251b8c0fe49210` (`4dc6119`), matching local and `origin/main` |
| Backend production implementation | `160ee5b57b56f56b7e3137123fd6c97e19ca8469`; `4dc6119` is the subsequent recovery-finalization/reporting commit |
| Runtime API | `http://localhost:5070`, process PID 48036, built from the clean main integration worktree |
| Runtime API assembly SHA-256 | `1EF2E1DAE2BC4A7AEAD3744B881659671E59CA459AD679D2953E4EF9AC27415D` |
| API readiness | `/health/ready`: HTTP 200, `Healthy` |
| Database | Existing local PostgreSQL 17.11 development database; backend handoff confirms all 16 migrations applied, no migration was run or changed for this frontend batch |
| Vite | `http://127.0.0.1:5176`, HTTP 200, process PID 30556; launched from this frontend worktree with the `/api` proxy directed to port 5070 |
| Browser | Microsoft Edge 159, separate Playwright browser contexts for each account |

The browser Network responses below came through Vite's `/api` proxy and the actual backend runtime. Credentials and authentication tokens were supplied through existing environment configuration and are not recorded here.

## Contract and routing

The frontend consumes `docs/contracts/session-recovery-gameplay-v1.ts`. The authoritative endpoint remains `GET /api/v1/sessions/{id}/state`. The classifier uses the frozen `gameplay` property only:

| Recovery value | Client behavior | Specialized endpoint behavior |
|---|---|---|
| `gameplay: null` | Select native model experience | No paired-lab workspace or v2 readiness call |
| `Honeyville.PairedQuotation`, version 1 | Select v1 laboratory | No v2-only readiness/correction calls |
| `Honeyville.PairedQuotation`, version 2 | Select v2 laboratory | Uses applicable v2 workspace and instructor readiness endpoints |
| Unknown binding or unsupported version | Show compatibility state; retain authorized generic session details | No policy-specific economics calls |
| Missing/malformed field | Show metadata-unavailable state; do not guess | No policy-specific economics calls |

The implementation does not infer a policy from model/version, world binding, role, scenario date or phase. The 422 response from an applicable selected endpoint remains visible; the client does not suppress unrelated failures.

## Live acceptance

Fresh live scenario: **H4D2 fresh policy-v2 acceptance**, authored, bound to the backend-provided Honeyville template, policy v2 selected, validated and published in the existing instructor UI. Session `5f28180c-f423-44f5-82df-22e32965a78a` was created in the existing classroom. The two student accounts joined through the classroom session list and selected the BUYER and SELLER roles in the same team. The instructor started the session, opened and closed the decision period, executed the ready team, advanced through Reflection and completed the session.

| Case | Expected | Actual | Result |
|---|---|---|---|
| Instructor recovery | Frozen v2 binding and current session state | HTTP 200; `gameplay` was `{ "identifier": "Honeyville.PairedQuotation", "version": 2 }`; `Economics.CompetitiveMarket` 1.0.0, period 1 | PASS — live |
| Student recovery | Same frozen v2 binding, role-specific workspace | Buyer and seller each received HTTP 200 for session recovery and the paired-lab workspace; BUYER and SELLER roles rendered | PASS — live |
| Instructor readiness | Applicable authoritative v2 endpoint, with no private prices | `/decision-readiness` and `/console` both returned HTTP 200; readiness displayed missing confirmations before submission and confirmed slots after submission | PASS — live |
| Policy-aware routing | No unsupported endpoint requests | The native historic session could not be accessed with these accounts (see below). On the bound v2 session, the correct v2 endpoints returned HTTP 200 for all three contexts | PASS — live v2; native live case BLOCKED |
| Deliberate confirmation | One-unit quotation review and explicit confirmation | Buyer bid 80 and seller ask 20 were reviewed and confirmed; the backend workspace reported each accepted quotation and quantity 1 | PASS — live |
| Period readiness and execution | Instructor follows server-reported readiness and executes only after closure | Both slots showed confirmed/readiness confirmed; execution was blocked while Decision remained open, then became ready after instructor closed the period; team execution succeeded | PASS — live |
| Released result | Display only backend result, correctly attributed | During Reflection and after Completion, buyer workspace showed result period 1, matched, model-reported price 50 and quantity exchanged 1 | PASS — live |
| Completion recovery | Preserve submission and result state | Session reached `Completed`; the released period-1 result remained available to the student | PASS — live |
| Classroom and world multiplayer | Not required for economic workspace selection | This run validated independent classroom/student browser contexts and direct workspace access; it did not claim a new live world-presence acceptance | NOT RUN — outside D2's routing proof |

Sanitized Network evidence from the live run:

- Instructor: `/api/v1/sessions/{id}/state` — **200**, exact v2 binding; `/api/v1/economics/competitive-market/sessions/{id}/decision-readiness` — **200**; `/console` — **200**.
- Buyer and seller: `/api/v1/sessions/{id}/state` — **200**; `/api/v1/economics/competitive-market/sessions/{id}/workspace` — **200** (workspace refreshes also returned 200).
- Both students: the UI acknowledged quotation confirmation and backend workspace recovery returned HTTP 200 with their confirmed one-unit submissions. The sanitized browser response logger did not retain the direct quotation/period-readiness POST response codes, so this report does not claim a numeric POST status.
- After execution, the authorized buyer workspace response reported `phase: Reflection`, `releaseStatus: current-period-released`, `resultPeriod: 1`, `price: "50"`, `quantityExchanged: 1`.

The actual backend result matches the configured pair and midpoint pricing rule. No individual profit, welfare measure or equilibrium claim was inferred.

### Historical native session

The requested historical session `59ca34c1-0160-4578-a1d4-7c478f55a83e` remains **BLOCKED** for live browser verification. The backend handoff states the configured test accounts are not members. The authorized test accounts are not used to bypass that restriction; their cross-session recovery returns `404 session.not_found`. No historical membership was changed. Fixture-backed routing tests assert zero specialized endpoint calls for native student and instructor sessions, but this is not represented as a live native-session result.

## Tests and build

| Validation | Result | Evidence type |
|---|---|---|
| Full Vitest suite | **231 passed**, 27 files | Fixture-backed frontend tests |
| Production build | **PASS** — `tsc -b && vite build` | Local build |
| Playwright browser suite | **23 passed, 4 skipped** (27 discovered; 3.9 minutes) | Fixture-backed browser tests; four cases require separately configured live acceptance |
| Gameplay-routing tests | Included in full suite; 10 passed | Fixture-backed |
| Fresh policy-v2 workflow | Authoring through Completion as reported above | Live backend / independent browser contexts |
| Historical native workflow | **BLOCKED** due to unavailable authorized membership | Live access restriction; no impersonation |

The browser suite's 30-bee case reported 12.4 FPS and p95 90.3 ms, with one-bee baseline 13.0 FPS and p95 83.4 ms. Those numbers came from headless Chromium with simulated/local actors; they are not ordinary hardware-accelerated laptop measurements and do not establish live 30-player capacity. The build also retains its existing large Phaser chunk warning.

## Commits and file isolation

### C2 implementation commit

`87d5f805a6d57790d5dd034409b3f4fd9c038db1` contains exactly these 21 files:

- `docs/bee-world-batch-4h-c-frontend.md`
- `docs/bee-world-batch-4h-c-frontend/live-buyer-v2-completed.png`
- `docs/bee-world-batch-4h-c-frontend/live-buyer-v2.png`
- `docs/bee-world-batch-4h-c-frontend/live-instructor-v2-results.png`
- `docs/bee-world-batch-4h-c-frontend/live-instructor-v2.png`
- `docs/bee-world-batch-4h-c-frontend/live-seller-v2.png`
- `e2e/honeyville.spec.ts` (only the C2 explicit-null gameplay fixture hunk)
- `e2e/paired-quotation-v2.spec.ts`
- `e2e/paired-quotation.spec.ts`
- `src/features/competitive-market/MarketInstructorProgression.tsx`
- `src/features/competitive-market/PairedQuotationWorkspace.tsx`
- `src/features/simulation/gameplay-routing.ts`
- `src/features/simulation/workspace.tsx` (C2 routing hunks only)
- `src/features/world/HoneyvillePage.tsx`
- `src/types/session-recovery-gameplay-v1.ts`
- `src/types/sessions.ts`
- `tests/gameplay-routing.test.tsx`
- `tests/helpers.ts`
- `tests/paired-quotation-ui.test.tsx` (C2 routing tests and v1 props only)
- `tests/paired-quotation-v2-ui.test.tsx`
- `tests/workspace.test.tsx`

### D2 evidence

This report and [the sanitized instructor readiness screenshot](bee-world-batch-4h-d2-frontend/live-v2-readiness-crop.png) are the D2 artifacts. The screenshot shows server-reported slot status and execution readiness, without student names, private schedules or quotation prices.

Other uncommitted work was preserved. It remains visible in `git status` and is excluded from the C2 commit. The frontend local branch is already `main`; `origin/main` remains at the base commit above. This change has **not been pushed**. No force operation, reset, merge of unrelated work, or backend change was performed.

## Limitations

- Live HTTP 422 avoidance could not be observed on the specified historical native session because authorized test users are not members. Native zero-call behavior is directly asserted by the routing suite and full workspace tests.
- This live run proves current local integrated-main API compatibility and a complete v2 workflow with three independently authenticated contexts. It is not production deployment acceptance or a multi-classroom capacity test.
- The full browser regression suite skips four optional live-configured scenarios. Live v2 acceptance here was performed separately and is not counted as a fixture test.
- Browser profile was headless Edge on the local test host; ordinary-hardware rendering performance was not measured in D2.
