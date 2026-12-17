# Batch 4H-G1 — Honeyville movement investigation

## Outcome

**Live movement acceptance remains BLOCKED; no movement defect has been attributed to the frontend or backend.** The F3 recording shows that neither the local nor observed remote X coordinate changed from 1008 after the keyboard attempt. It does not record the browser focus/visibility state, delivered key events, Phaser velocity/frame activity, movement lease details, `MoveWorld` invocation/acknowledgment, or a server rejection. That evidence is insufficient to classify the failure as an input, frontend, or backend defect.

No application movement code or acceptance assertions were changed. The original test already focuses the canvas and brings the owner page forward, but does not verify that those operations resulted in a visible document with the canvas as `activeElement`, nor does it capture a local movement trace or SignalR completion. Changing the hold duration or relaxing the movement requirement would not establish the cause.

## Reproduction and environment

- F3 report: [bee-world-batch-4h-f3-frontend.md](bee-world-batch-4h-f3-frontend.md).
- Original combined test: `e2e/paired-quotation-live.spec.ts`; world-only acceptance: `e2e/world-live.spec.ts`.
- F3 reproduction values: local X before/after `1008`/`1008`; peer-observed X before/after `1008`/`1008`; input was `d` for about 450 ms. The connected-player label showed two bees and no “Observing” lease warning.
- Current API `http://localhost:5073/health/ready`: **HTTP 200, `Healthy`**. Current Vite `http://127.0.0.1:5176/auth`: **HTTP 200**.
- The only configured test-account set in this environment was rejected by the verified API with **HTTP 401** at login. The F3 prepared session `a1074ae9-dc69-4dec-a806-d8a365397fd5` had already been completed, so it is not a valid movement test session.
- Required to complete live acceptance: valid independently authenticated buyer/seller accounts on the 5073 test database, and a fresh authorized Running Honeyville-bound session with both students assigned. No credentials, tokens, or private response bodies are recorded here.

## Findings by failure category

| Area | Evidence and conclusion |
|---|---|
| Keyboard/focus | `game.ts` accepts keyboard movement only when the document is visible and `document.activeElement === this.game.canvas`. F3 did not capture either condition or keydown/keyup delivery. **Unresolved.** |
| Movement ownership | The recorded UI lacked the “Observing; another tab may control movement” warning, which is consistent with control, but the live lease identifier/ownership state was not captured. **Not conclusively verified.** |
| Physics and geometry | The configured arrival point is `(1008, 980)`. Nearby collision-layer tiles are empty, and the navigation geometry has no obstruction along a short eastward route from that point. Fixture-backed Phaser movement and collision tests pass. **No map blockage reproduced.** |
| Phaser frame and local movement | F3's final local coordinate was unchanged, but no in-press samples, velocity, active-frame, or visibility diagnostics were retained. **Unresolved live.** |
| Network synchronization | The 100 ms client loop sends a sequenced `MoveWorld` only when it has a controlled lease and a current pose. F3 recorded no sent invocation, completion, server error, or peer event for the failed attempt. **No basis for backend attribution.** |
| Reconciliation | The frontend applies authoritative corrections and accepted snapshots. F3 has no trace showing a correction or recovery during the key press. **Unresolved live.** |

The protocol consumed by the current client remains presence-v1 from `src/features/world/presence-contracts.ts`: `EnterWorld`, `RecoverWorld`, `MoveWorld`, `LeaveWorld`, and ordered `WorldPresenceChanged` events. Movement requests include session, epoch, lease, sequence, position, facing, and movement state. No protocol changes were made.

## Validation run

- **PASS — Honeyville browser regressions (fixture-backed):** `e2e/honeyville.spec.ts`, 16/16. Includes real Phaser local navigation, map collision, scene navigation/destruction, paused movement, secondary-tab ownership, transport reconnect/snapshot recovery, and 30 synthetic local sprites. This does not represent real network capacity.
- **PASS — targeted frontend unit tests:** `tests/world-presence.test.ts` and `tests/workspace.test.tsx`, 25/25.
- **PASS — production build:** `npm run build`; TypeScript and Vite completed. Existing large Phaser chunk advisory remains.
- **BLOCKED — live two-student movement:** no valid credentials for API 5073 and no active assigned two-student session were available. The live world test was not run against an alternative or unverified API.
- **NOT RUN — live reconnect, observer-tab, paused-session, access-revocation, and economic lifecycle checks:** these require the same valid live accounts/session. Fixture-backed portions remain covered by the Honeyville browser suite; the independent economic lifecycle had passed in F3.

The headless Honeyville 30-sprite fixture sample measured 12.4 FPS and 90.3 ms p95 frame time in this run. It is a SwiftShader/headless sample and is not a measurement of ordinary hardware-accelerated devices or networked players.

## Files and changes

- Added this investigation report only: `docs/bee-world-batch-4h-g1-movement.md`.
- No frontend runtime, protocol, backend, or test assertion changes.
- Temporary diagnostic prerequisite test was removed after use. Existing unrelated working-tree modifications were preserved and not staged.

## Next live diagnostic

With valid 5073 buyer/seller accounts and a fresh Running bound session, rerun the existing movement acceptance while recording, for the same input interval:

1. Owner page `document.visibilityState`, `document.hasFocus()`, and whether the canvas is `activeElement`.
2. Captured canvas keydown/keyup and sampled local X/Y/facing plus Phaser FPS.
3. Presence status, controlled flag, current epoch/revision, and roster identity (never the lease secret).
4. Outbound `MoveWorld` count and invocation sequence, SignalR completion success/error, and resulting authoritative owner/peer positions.
5. Any reconciliation/snapshot recovery during the interval.

These observations separate an unfocused/hidden Playwright page, input/physics failure, missing lease, server validation rejection, and remote event/interpolation failure. Only a captured server rejection of an otherwise valid owned movement should be escalated to BACKEND. A frontend patch should follow a reproduced client-side cause.
