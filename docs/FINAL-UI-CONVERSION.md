# Final UI conversion: ciba-hitl-lab

Date: 2026-12-03

Canonical source: AI-DEMO-Standalone `main` `da1b968c1eb3b4824cc2a685fb261a6a5669a052`; #865/#868/#874 deltas excluded.

Classification: teaching diagram + live Mock run · optional Real token legs retained, not exercised · business verticals **none** · Agent-run view **none** · Story mode **none** · video/e2e **none**.

State: **LOCAL VERIFICATION COMPLETE. Independent exact-head review, fresh PR CI and explicit owner visual acceptance remain required. No merge is authorized.**

- [x] **Scope and preservation.** All 24 teaching steps, group details, diagram controls and passports, Flow/Live run, deny with identifier, irreversible refusal, expiry, approval/replay/permit, one-use identifiers, Run observability, Reset, Postman downloads, Help, Talk track, Present and return navigation are preserved. No tenant call, credentials, deployment, container edit or submodule pin was made.
- [x] **Canonical shared files.** Standalone UI, th-bridge, TopMenu/CSS/ReleaseNotes, ModeModal/CSS/test, FloatingDialog family and five diagram-kit production/test files are byte-equal to the named canonical revision; 19 comparisons passed. Pins were regenerated. No canonical source or open-PR delta was edited. The older repo packaging scans now exempt documentation-only Markdown from their blanket host/secret-job wording rules, accept the shell's actual 599/1200/1599px breakpoints and still scan shipped code.
- [x] **Header and compact navigation.** Shared TopMenu owns View, Present, Talk track, Help, version, Reset and Shelf. App-owned destination links and compact-only Mock/Real and Postman controls remain available in the sheet. At 1200px and above all destinations stay reachable; below 1200px the sheet retains every tool. Compact navigation auto-closes on a destination click.
- [x] **Honest Mock/Real operation.** Unconfigured Mock reports `source: "mock"`, `realAvailable: false`; the Real control exposes setup help and POST `/api/mode` returns 409. The shared first-use disclosure says the IAM, policy, CIBA, gateway and MCP/RS are simulated with no tenant or outbound network. Precise Real wording is retained, but no Real leg was run or claimed. The redundant persistent badge was removed.
- [x] **Agent-run not applicable.** Canonical diagram-kit tests retain their bytes. Only the optional Agent-run integration case becomes an explicit todo under Vitest; the test-only import stub throws if it executes. Production does not use that transform and no topology feature is claimed.
- [x] **Failing-first regression.** The focused compact-navigation test initially failed because Shelf was absent. Wiring the real Shelf endpoint into the shared header made it pass. The isolated Present/unit-storage additions repeatedly timed out and were removed: they are not claimed as passing regressions. The scoped dialog guard is exercised in production Chromium instead.
- [x] **Local automated evidence.** Air was unreachable, so Node `v26.8.2` local fallback was used.
  - `npm test`: **32 server + 165 web + 32 packaging = 229 passing; one intentional optional topology todo; 14 web files**. No SIGTERM/timeout is counted as a pass.
  - `npm run build`: **215 modules**, `index-DgSAV833.css`, `index-kyzsOnKA.js`. Content pack generation/validation and talk-track generation leave no generated-file drift. `PORT=7581 npm run doctor` passes all checks; the default port's earlier failure was the owned browser-verification listener.
  - `git diff --check`, byte-pin comparisons, gitleaks, history scan (`0`), no-AI-attribution and Conformance (`0 failed`, three advisory GatewayTrace/deferred-k8s warnings) pass. Enforced Flow/Run UI pages pass; only retained JsonPane advisories remain in that gate. Legacy `check-css.sh` reports one unchanged vendored run-observability italic declaration.
- [x] **Production Chromium evidence.** The unconfigured server served the production bundle on `127.0.0.1:7580` with tenant variables explicitly unset. `check.py` and screenshots/results live outside the repo under `/private/var/folders/mr/z8wwjmr13c30csw2p9btb1q00000gp/T/opencode/ciba-hitl-browser/`.
  - **29 checks pass**, including the 24-step flow, terminal refusal (re-approval 404), expiry, approval/replay/permit and tool run, single-use refusal, both Reset controls, observability details/chain/stream disclosure, Postman collection/environment downloads, Shelf/Help, Present and both dialog guards, blocked-storage fallback and zero page errors.
  - **Sixteen viewport/theme cells:** 1600/1280/1199/1024/900/768/599/375 × light/dark. Both destinations and every compact tool were exercised; no horizontal document overflow. Screenshots include desktop, phone, compact, dark, first-use modal and release notes; representative images were visually inspected.
- [x] **Dependency disclosure.** Lockfile and dependency declarations are unchanged. Current `npm audit`: **1 moderate, 2 high, 2 critical**. Vitest/tinypool/@vitest/mocker are development tooling; `ws` is retained through development jsdom. Reachable production `body-parser@1.20.8` carries a compressed-body DoS advisory; the lab is loopback-only with same-origin write guards. No silent upgrade or `npm audit fix` was performed. This does not certify immunity from those advisories.
- [ ] **Review and publication.** Commit and publish the exact verified head, obtain independent review and fresh CI, then leave a draft, unmerged PR for owner visual acceptance. No merge, deployment, container, submodule-pin, shared-source or Real operation follows without separate authorization.

## Parked / limits

1. Owner visual acceptance is still required; automated checks and screenshots do not replace it.
2. No Real token/policy behavior, real screen reader, multiple browser engines, Docker rebuild or accessibility certification is claimed.
3. Optional Agent-run topology remains an explicit todo because this lab has no Agent-run view.
4. Existing dependency advisories and legacy shared-CSS findings are documented above rather than silently repaired out of scope.
