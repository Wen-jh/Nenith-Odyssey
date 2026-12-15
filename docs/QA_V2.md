# V2.0 pre1 foundation quality report - 2026-12-15

## Scope, important distinction

This is **a preproduction/architecture deliverable**, not a newly completed HUNTER x HUNTER region. The only new scene is a G-class generic metric calibration diorama. v1.26 game play, its existing sprite sheets and both save keys are unchanged. M2 visual freeze and M3 production art sign-off have NOT happened.

## Passed checks

| Test | Actual result |
|---|---|
| `npm run test:preproduction` | PASS: art data, six injected rejection tests, 24 metric/camera invariants, existing project data, offline build, eight GLB file audits, canon and legacy systems, Whale Island logic |
| `python3 test/browser_foundation.py` | PASS at 1280x900 desktop, 390x844 portrait and 844x390 landscape, tested four elevation trials, overlay controls, deterministic reset, door/adult world-to-screen ratio; no JS errors |
| `python3 test/browser_whale_home.py` | PASS at 1280x720, 390x844, 844x390 for interior navigation, 3 notes, return to outdoor quest; no JS errors |
| `python3 test/browser_whale_ui.py` | PASS at 1280x720, 390x844, 844x390 for HUD, minimap, journal, atlas, inputs and camera crop; no JS errors |
| `python3 test/browser_canon.py` | PASS at 1280x720, 390x844, 844x390 for original atlas, tabs and save separation |
| `node test/whale-island.cjs` | PASS: 20 outdoor routes, five indoor targets, three optional notes, four stage gates, save migration and old island isolation |
| `node test/canon-world.cjs` | PASS: nine original-world chapter records, eleven cited location records, no fabricated official coordinates |
| `node test/world-director.cjs` | PASS: twelve check groups, eight fan sandbox regions and sixteen observations |
| `python3 build.py` | PASS: rebuild of the old playable HTML is byte-for-byte SHA256-identical to pre-refactor game (`abd5e5afc9aa4ae90146e53e17a82d5674da93c10aa4c1796f0943fbd7f76d1a`) |
| `python3 tools/audit_legacy_rigs.py` | PASS: eight glTF 2.0 skeleton files, seventeen required bone names and idle/walk/run. **Zero** approved production-quality models. |

## Limitations and blocked gates

- `python3 tools/validate_foundation.py --gate M2`: BLOCKED intentionally. A reviewer has not accepted the projection, physical dimension profile or real-device screenshots.
- `python3 tools/validate_foundation.py --gate M3`: BLOCKED intentionally. The approved production asset library is empty.
- Existing eight GLBs are **structurally valid** but lack target `turn`, `interact`, `hurt` clips; no visual approval, Blender native scene inspection, topology or animation quality acceptance.
- Full legacy Node Canvas suite not run in this environment because `@napi-rs/canvas` is missing. The prior all-in-one `test/browser_whale.py` run timed out during the first viewport; do not count that full end-to-end browser case as passed.
- Browser tests used real Chromium headless desktop/mobile emulation, not physical phone devices. Mobile frame rates and input latency have not been measured.
- This Golden Scene is not the original-world geographical Whale Island map; the drawn coastal lot is a generic visual calibration sample.
- The V2 world-metre scale intentionally has **no guessed numerical conversion** from legacy island coordinate units. Migrating gameplay will need an explicit mapping and save-validation plan after M2 approval.

## Visual review notes

See `docs/golden-scene-v2-desktop.png`, `docs/golden-scene-v2-mobile.png` and `docs/golden-scene-v2-camera-trials.png`.

The four angles produce notably different projected character heights. At 60 degrees the upright character appears substantially shorter on screen than at 35 degrees; **neither candidate has been approved**. The visible review lot confirms shared projection and 1-metre grid, not complete pose or art-production quality. Human silhouette, texture consistency, mobile swipe behavior and animation foot sliding still require further acceptance.

## Next safe work

Compare candidate cameras against official character designs and actual gameplay movement, then sign off a camera profile with evidence. Produce one Blender-authored adolescent, one adult NPC, a standard doorway/house, a tree and a prop. Run production asset gate and build a tiny Whale Island blockout only after the art assets meet their contract.
