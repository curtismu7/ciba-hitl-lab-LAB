# CIBA HITL final-UI conversion

**Status:** draft **Owner:** curtismu7 **Tier:** 2

## Goal
Bring the existing CIBA human-in-the-loop lab to the approved final UI without changing its teaching, bounded live-token workflow or simulated approval/refusal semantics. Verify only unconfigured Mock; do not contact a tenant.

## Acceptance criteria
1. Use canonical AI-DEMO-Standalone `main` `da1b968c1eb3b4824cc2a685fb261a6a5669a052`; exclude #865/#868/#874. Every retained vendored file matches its byte-pin and no shared file is edited.
2. Shared header and View controls retain Flow/Live run, Mock/Real availability, Postman downloads, Present, Talk track, Help, version, Reset, Shelf and return navigation. Reach every destination and tool on desktop, compact 900px and phone layouts in light/dark.
3. Preserve all 24 steps, playback/details, Live run decisions, deny-with-identifier, approve/replay-permit, irreversible deny, expiry and re-denial, Run observability and per-workspace Reset.
4. Keep the first-use disclosure's precise Real wording. Do not configure credentials, issue a live token or imply live policy/CIBA/gateway/MCP behavior. No new business vertical, Story mode or recording.
5. Generate content pack and talk track only with existing commands; create `docs/FINAL-UI-CONVERSION.md` with honest limitations. Baseline dependency advisories are recorded, not silently upgraded.

## Unhappy paths
- Unconfigured Real remains unavailable; a Real attempt is refused without changing the Mock run.
- Denied and expired identifiers cannot later permit; approved/replayed identifiers cannot be reused.
- Failed diagram/API loads do not strand tabs or tool access; unavailable browser storage does not break View or modal dismissal.
- Long content and text enlargement keep compact navigation reachable without horizontal page overflow.

## Out of scope
Tenant calls, Real verification, deployment, Docker/container changes, shared edits, submodule pins, dependency upgrades and unrelated WIP. No merge without separate owner authorization.

## Protected
The RFC 8693-only real-call boundary, denial/approval/expiry semantics, mock IAM and all 24 teaching steps, run-observability records, Postman collection download and ReturnLink behavior.

## Verification plan
Use the unmodified baseline tests and static-pattern findings. Add failing-first header/navigation regression checks; convert app-owned shell and re-vendor only from the named canonical source. Re-run the full Node 26 local gate (Air unavailable), canonical/pin comparisons, production-browser Mock workflows/layouts, independent exact-head review, draft PR CI and separate owner visual acceptance. Do not claim Real or screen-reader certification.
