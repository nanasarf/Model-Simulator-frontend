# Batch 4H-G2B — Live Honeyville movement diagnosis

## Result

**PASS — live local and remote movement verified.** The original F3 no-motion result was not reproduced against the backend-prepared session. The live acceptance ran with the supplied movement-only test configuration, two independently authenticated students, and the real API/SignalR hub. The test made no economic submissions, lifecycle changes, classroom closure requests, or execution calls.

The F3 run's exact cause remains **unconfirmed**: its evidence did not capture focus, velocity, movement invocations, acknowledgements, or errors. G2B found no current Phaser, authorization, geometry, speed, or remote-delivery defect. The verified headless run establishes that keyboard movement works under the G2A test setup; it does not retroactively identify why the earlier combined test produced no motion.

## Verified environment

| Component | Verified identity |
|---|---|
| Backend branch / handoff | `backend/bee-world-4h-g2a`, handoff commit `64fa121` |
| Backend runtime | `0d9817a3db29b0195354d1e5d4495a89d8b4dd41`; ProductVersion `1.0.0+0d9817a3db29b0195354d1e5d4495a89d8b4dd41` |
| API | `http://localhost:5073`, `/health/ready` returned HTTP 200 `Healthy` |
| Database | Dedicated local G2A database; handoff verifies 16 migrations applied |
| Frontend Git HEAD during run | `3556a6c` (G1 report commit on top of frontend `main` `8369cd3`) |
| Frontend | `http://127.0.0.1:5176`, HTTP 200; backend-provided Playwright config used this base URL and the API/hub proxy to port 5073 |
| Session | `e8df12fa-a0c7-4a1d-b081-11ed941e91bb`, Running / Briefing, `Honeyville.PairedQuotation` v2 |
| Browser | Microsoft Edge headless, Chromium channel, SwiftShader (`--use-angle=swiftshader`), 1500×1120 viewport |

The G2A report states that the API/database/session and F2 buyer/seller credentials were validated. Credentials were read from Windows User environment variables into the test process and were not printed or committed. The prepared session remained active and usable.

The checkout contained pre-existing unrelated modifications. The only pre-existing world runtime diffs during acceptance were renderer identification attributes in `game.ts` and a development-only synthetic rendering profile in `PhaserWorld.tsx`; movement and presence code were unchanged. Temporary G2 diagnostic attributes were removed before final acceptance.

## Original live movement test

`e2e/world-live.spec.ts` was run against the supplied G2A config. The final run passed both the two-student movement/recovery case and the same-account secondary-tab case.

In the primary case:

- Browser visibility was `visible`; `document.hasFocus()` and canvas focus were both true.
- `keydown` and `keyup` for `d` reached the Phaser canvas.
- Presence showed `2 bees connected` with movement control held by the buyer tab.
- Starting local and seller-observed X were both 1008 at Y 980.
- Local X advanced to 1016.5; the seller observed X 1016.5000000000001.
- Four `MoveWorld` invocations (sequences 1–4) returned successful SignalR completions. Accepted X positions were 1008, 1010.8333, 1013.6667, and 1016.5; no server error code was returned.
- A repeated run advanced local/remote X from 1008 to 1019.3 with five successful invocations. The variation reflects headless scheduling and packet sampling; both runs exceeded the live test's movement threshold.
- During a temporary diagnostic run, the controller calculated velocity `(170, 0)` for eastward `d` input. At an in-press sample around 200 ms, the sampled local position still read `(1008,980)`; at key release after the 500 ms press it had advanced to X 1016.5. Phaser reported 23–46.8 FPS across live samples, confirming the render loop was active. The cumulative update counter read 4 at that sample; an interval frame delta was not retained. Collision-correction and authoritative-reconciliation counters did not increase during the measured input interval. The spawn path eastward is clear under the existing geometry.
- Accepted movement acknowledgements and the peer's rendered position agreed. No lease/connection loss appeared during the normal movement interval. The live probe counted movement invocations and acknowledgements but did not count periodic `RecoverWorld` calls.

The first G2A run of the unmodified movement-only test also passed. The added assertions now retain focus, local movement, peer movement, and successful movement acknowledgements as diagnostic evidence.

## Control lease and secondary-tab behavior

The authoritative [presence-v1 contract](https://github.com/nanasarf/Model-Simulator-backend/blob/backend/bee-world-4h-g2a/docs/bee-world-presence-v1.md) defines the expected rule: a new transport receives a new controlling lease, while other tabs observe. The test therefore checks that the older tab loses control when the new same-account transport enters, rather than assuming the first tab keeps the lease.

Live observations:

- The earlier tab displayed `Observing; another tab may control movement` after the new transport entered.
- Focused keyboard input in the older tab left its local position unchanged and generated zero `MoveWorld` invocations.
- The new transport displayed connected/control state, accepted movement input, and sent movement acknowledged by the server. The peer rendered the updated actor position.
- No raw lease identifier was recorded.

This is an exclusive lease handoff, not an unauthorized observer movement. An observer with an empty lease cannot publish movement; a newly admitted controller can move under the server-issued lease.

## Reconnect and academic access

- The seller transport was taken offline and restored; the world roster recovered without a duplicate actor.
- The buyer/controller transport was also interrupted and restored. It recovered control and subsequently moved again; the seller observed the movement.
- A separate fresh buyer context opened the direct student academic workspace without entering Honeyville. Its paired-quotation workspace GET returned HTTP 200 and rendered the authorized workspace.
- No economic action, quotation confirmation, execution, pause, phase transition, or closure request was made. The fresh prepared session stayed Running / Briefing.

The live test did not pause the prepared session because that would mutate the handoff session. The fixture-backed Honeyville suite passed the paused-session movement block and observer behavior. Invalid server movement was not deliberately submitted; movement limits and validation were left unchanged.

## Test and build results

- **Live G2A movement suite:** PASS, 2/2 cases in the final run. Includes local/remote movement, accepted acknowledgements, controller handoff, non-controller input suppression, two connection interruptions/recoveries, and direct workspace access.
- **Frontend unit/React suite:** PASS, 235 tests across 28 files.
- **Honeyville browser regressions:** PASS, 16/16 fixture-backed cases. Covers movement/navigation, collision, paused behavior, observer rendering, scene cleanup, revocation, and synthetic rendering. The 30-bee profile is renderer-only, not network capacity evidence.
- **Production build:** PASS (`npm run build`; TypeScript and Vite). Existing large Phaser chunk advisory remains.
- Live browser and fixture-backed results are reported separately.

## Files changed

- `e2e/world-live.spec.ts`: added sanitized visibility/focus and canvas key-delivery checks; asserts local and remote movement plus accepted `MoveWorld` acknowledgements; verifies the documented exclusive lease handoff; checks reconnect recovery and direct academic workspace access.
- `docs/bee-world-batch-4h-g2b-movement.md`: this report.

No application movement code, protocol, backend code, economics, session lifecycle, collision, speed, lease, authorization, or reconciliation logic changed. Temporary Phaser diagnostics and the temporary credential-loading runner were removed. Existing uncommitted work was preserved.

## Remaining limitations

- The exact F3 combined-test cause cannot be reconstructed from the available F3 trace. The same headless movement-only scenario succeeds on G2A; no backend rejection was observed, so no backend defect is being escalated.
- Live paused-session behavior was not exercised to preserve the prepared Running session. Fixture-backed paused behavior passes.
- The browser was headless SwiftShader. Its FPS is not an ordinary hardware-accelerated laptop benchmark, and two authenticated students do not establish classroom-scale capacity.
- Long-duration movement reliability, campus-network conditions, and deliberately invalid movement rejection were not tested in this batch.
