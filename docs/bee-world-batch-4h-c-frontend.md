# Batch 4H-C2 — Frontend gameplay routing and live validation

## Summary

Session recovery now selects the academic experience from the frozen gameplay binding before any policy-specific component or query mounts. An unbound native CompetitiveMarket session uses the existing generic model workspace and instructor controls. Paired Quotation v1 and v2 select their existing interfaces; unknown or unavailable metadata receives a compatibility state and does not trigger speculative economic requests.

## Backend and frontend versions

- Backend handoff: `docs/bee-world-batch-4h-c-backend.md` on `backend/bee-world-4h-c1`, HEAD `160ee5b57b56f56b7e3137123fd6c97e19ca8469`.
- Validated implementation commit: `22655191a91be7fe72c66ac3a562da14f839f988`.
- The running API was started from the isolated C1 validation checkout at `http://localhost:5071`. Its production API assembly SHA-256 matched the checksum in the handoff. `/health/ready` returned Healthy; database initialization reported all migrations up to date. The frontend was served by Vite at `http://127.0.0.1:5174` with its `/api` proxy targeting that C1 API.
- Frontend branch and HEAD: `main`, `3aebfbfcc3b68b8b33c0669df95dcfefba32404f`, plus the local working changes listed below. No backend source was changed.
- Consumed `docs/contracts/session-recovery-gameplay-v1.ts`. `GET /api/v1/sessions/{id}/state` always includes `gameplay` on C1: `null` means no frozen gameplay binding; an object contains the exact opaque identifier and integer version. An omitted property from a rolling older backend remains distinct from `null`.

## Routing behavior

The typed classifier in `src/features/simulation/gameplay-routing.ts` uses only the recovery `gameplay` property:

| Recovery metadata | Routing |
|---|---|
| `gameplay: null` with any supported model | Native model adapter and supported generic actions/controls |
| `Honeyville.PairedQuotation`, version 1 | Existing v1 workspace and v1 instructor path |
| `Honeyville.PairedQuotation`, version 2 | Existing v2 workspace, confirmation, readiness, correction, and execution path |
| Unknown identifier or unsupported version | Unsupported-policy status; no economic workspace calls |
| Missing or malformed metadata | Metadata-unavailable status; no economic workspace calls |

The router does not infer policy from model identity/version, world binding, creation date, role, or phase. Unknown/missing policy states retain generic authorized session status but do not render policy-specific economic controls.

The student lab query mounts only for a known v1/v2 binding. Its cache key includes user, session, team, policy identifier, and policy version. Instructor policy-v2 readiness is enabled only for v2; v1 continues to use its existing progression path. Query refresh stops on errors, with retries disabled for the policy endpoints. A 422 from an applicable bound policy endpoint remains visible as an error; it is not silently converted to native mode.

## Network and request verification

Fixture-backed React tests assert endpoint activation by policy and role:

- Native CompetitiveMarket student and instructor: zero paired-laboratory workspace calls and zero v2 decision-readiness calls.
- Paired Quotation v1 student and instructor: existing v1 laboratory calls; zero v2 readiness or correction calls.
- Paired Quotation v2 student and instructor: v2 workspace/readiness calls are made.
- Unknown identifier/version and missing metadata, for both roles: zero policy-specific economic calls.
- Null metadata with ShortRunMacro: existing macro adapter remains selected.

An unexpected error from a selected policy endpoint remains visible. The prior `market.lab_required` compatibility handling no longer masks a 422 when recovery asserts that the session is bound to that laboratory.

## Live validation

### C1 policy-v2 session

Three separate Edge contexts used the configured instructor, buyer, and seller accounts with normal sign-in. No shared storage state was reused. Session `16c57e2b-5c07-4bf8-b9d8-8a11fb9e844b`, team `adfaa91d-58ec-4581-9754-6a066f4fca6e`, was initially Running / Briefing / period 1, with the exact v2 binding and no prior submissions. The verified C1 database and API were used through the frontend proxy.

| Case | Expected | Actual | Result |
|---|---|---|---|
| Recovery binding | Exact frozen v2 identifier/version | HTTP 200, `Honeyville.PairedQuotation` version 2 for instructor, buyer, seller | PASS |
| Student workspace | Specialized workspace, role-specific information | Buyer and seller workspace HTTP 200; BUYER and SELLER roles and separate authorized schedules rendered | PASS |
| Instructor readiness | Authoritative v2 status | Decision-readiness HTTP 200; designated slots/blockers rendered without quote prices | PASS |
| Briefing restriction | Do not submit until Decision | Quote action unavailable during Briefing | PASS |
| Period opening | Existing instructor progression | Instructor opened Decision through the existing control | PASS |
| Quotation confirmation | Deliberate, fixed one-unit confirmation | Buyer bid 80 and seller ask 20 reviewed and confirmed; quantity fixed at one | PASS |
| Instructor correction | Audited reopening and student resubmission | Buyer slot reopened with a reason; student deliberately reconfirmed; instructor then executed the period | PASS |
| Released outcome | Backend-authoritative period result | Period 1 released price 50, quantity 1, matching the model result | PASS |
| Reflection and completion | Preserve released result | Instructor advanced through Reflection and Completion; student still recovered period 1 price 50 and quantity 1 | PASS |

Screenshots from the actual C1 browser run (not fixtures):

- [Instructor readiness in v2](bee-world-batch-4h-c-frontend/live-instructor-v2.png)
- [Buyer v2 workspace](bee-world-batch-4h-c-frontend/live-buyer-v2.png)
- [Seller v2 workspace](bee-world-batch-4h-c-frontend/live-seller-v2.png)
- [Instructor results/progression](bee-world-batch-4h-c-frontend/live-instructor-v2-results.png)
- [Buyer completed session](bee-world-batch-4h-c-frontend/live-buyer-v2-completed.png)

The local C1 API/proxy checks are evidence of policy-v2 compatibility; they do not establish production deployment or classroom-scale capacity.

### Historical native session

The backend handoff identifies `59ca34c1-0160-4578-a1d4-7c478f55a83e` as native CompetitiveMarket with no gameplay binding. The configured test instructor and student accounts are not members. Authenticated requests for that session returned HTTP 404 `session.not_found` for both accounts. This live historical-session browser case is **BLOCKED**; membership was not changed and no account was impersonated. The native routing case is covered by fixture-backed tests, including zero specialized endpoint calls for both student and instructor.

## Test and build results

- Targeted gameplay routing, workspace, v1 UI, and v2 UI tests: **40 passed** across 4 files.
- Full unit/React suite: **231 passed** across 27 files.
- Production build: **passed** (`tsc -b` and `vite build`). Vite reported its existing Phaser chunk-size warning; build completed successfully.
- Browser suite, final run: **23 passed, 4 skipped** (27 discovered, 3.8 minutes). The skipped tests require a separate live configuration. An earlier run exposed a stale fixture that exercised v1 behavior but omitted policy metadata; after correcting it to declare v1, the focused rerun and final full suite passed. Native Honeyville fixtures now send explicit `gameplay: null`; paired-laboratory fixtures explicitly declare their actual policy version.
- `git diff --check`: no whitespace errors.
- Fixture/browser tests are not live-backend tests. Only the three-account C1 results above are live.

## Files changed for Batch 4H-C2

- Added: `src/types/session-recovery-gameplay-v1.ts`, `src/features/simulation/gameplay-routing.ts`, `tests/gameplay-routing.test.tsx`, this report.
- Updated routing/types: `src/types/sessions.ts`, `src/features/simulation/workspace.tsx`, `src/features/world/HoneyvillePage.tsx`.
- Updated policy query behavior: `src/features/competitive-market/PairedQuotationWorkspace.tsx`, `src/features/competitive-market/MarketInstructorProgression.tsx`.
- Updated fixtures/regressions: `tests/helpers.ts`, `tests/workspace.test.tsx`, `tests/paired-quotation-ui.test.tsx`, `tests/paired-quotation-v2-ui.test.tsx`, `e2e/honeyville.spec.ts`, `e2e/paired-quotation.spec.ts`, `e2e/paired-quotation-v2.spec.ts`.

The working tree contained unrelated changes before this batch. They were preserved. Temporary live browser scripts were removed; no credentials were written to files or logs.

## Limitations

- The specific historical native session cannot be opened with the configured test accounts, so a live zero-request observation on that session is unavailable. Fixture-backed routing tests prove the behavior when C1 returns `gameplay: null`.
- An older backend that omits `gameplay` deliberately produces a metadata-unavailable state until recovery is served by a compatible backend; the client does not guess.
- Live acceptance was conducted on local C1 development infrastructure and headless Edge. It is not production acceptance or a hardware performance claim.
