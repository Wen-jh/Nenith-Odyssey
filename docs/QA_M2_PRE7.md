# V2.0 pre7 / M2 Planted-Foot IK QA

Status: **M2 UNFROZEN, M3 approved production assets 0.** Actual source/control tests were executed in this work session. The new GLBs are experimental and are NOT used by the main game.

## New development and measured comparison

- `character/contact_trials/*-contact-experimental.glb`: 8 additional GLB variants, each with three **additional** GLB animation clips (`walk_contact`, `run_contact`, `turn_contact`). Source 8 metric candidates, original 6 tracks/meshes/skin/binary prefixes are preserved. New content: 24 distinct real skeletal animation clips.
- Authored explicit Root forward delta for walk/run, fixed left/right world sole targets, synchronized lifted swing foot, analytic two-bone hip/knee IK without stretching legs, ankle orientation compensation and cyclic pose continuity. **The GLB root resets each loop; a future runtime MUST extract and accumulate delta, otherwise there is a visible snap.** No existing runtime playback integration is claimed.
- Numerical comparison with the **same real skinned-foot vertex measurement and provisional thresholds**: old `walk/run/turn` clip set 24/24 foot-slide flags; new 0/24 flags. Maximum drift from 0.224122m (legacy maximum) to 0.035883m (new worst). Median/average reduction differs by actor/action; minimum improvement 77.94%, mean improvement 89.9%. The new clips show no measured ground penetration under the 25+ sample strategy. These results are *contact metrics only*, not a human animation-quality sign-off.
- `docs/rig-contact-before-after-v2.png`: 48 snapshots of actual weighted GLB geometry (8 characters × 3 old/new pairs). `tools/contact-motion-review.html`: offline responsive comparison selecting character/action and citing current measurement data. All actors share one fixed candidate metric scale per actor and a 2.16m door reference.

## Tests completed

| Verification | Outcome | Limitations |
|---|---|---|
| `npm run test:preproduction` | **PASS** | Includes M2 foundation, contact source regeneration/validation, true-skinned contacts, world/canon/Whale Island logic, offline game build. |
| `python3 tools/build_contact_motion_trials.py --check` | **PASS** | 8 byte-identical regenerated GLBs and manifest. |
| `python3 test/foundation/contact_motion_trials.py` | **PASS** | 24 new clips; exact bone link length (0.50/0.52 legacy units); planted-world ankle markers; pose/cycle seam with root delta; rejects unreachable targets. |
| `python3 tools/build_contact_motion_review.py --check` | **PASS** | 48 actual skinned mesh atlas regenerated deterministically. |
| `python3 tools/validate_contact_motion_review.py` | **PASS** | Embedded HTML/PNG/data consistency; not a screenshot-only fake. |
| `python3 test/browser_contact_motion_review.py` | **PASS** | Chromium 1280×720 / 390×844 / 844×390, select 8 actors and 3 actions, before/after mesh changes, no JS errors. |
| `python3 test/browser_whale_home.py` | **PASS** | Three viewport profiles, interior navigation, notes, return and quest state. |
| `python3 test/browser_whale_ui.py` | **PASS** | Three viewport profiles, HUD/atlas/journal/minimap camera controls. |
| Main game HTML rebuild SHA256 | **PASS, unchanged** | `abd5e5afc9aa4ae90146e53e17a82d5674da93c10aa4c1796f0943fbd7f76d1a`. |
| Combined full visual+browser shell invocation | **TIMEOUT** | Split the heavy atlas validation and old browser tests; each was then rerun separately and passed as listed above. |
| Native Blender `.blend`, IK deformation and art review | **NOT EXECUTED** | Blender binary unavailable. An optional import script is included. |
| True hardware mobile and root-motion player integration | **NOT EXECUTED** | Browser simulations are not device certification. The new GLBs are isolated from the game runtime. |
| Older Node Canvas-only suite | **NOT EXECUTED** | `@napi-rs/canvas` not installed in this environment. |
| M2/M3 gate | **CLOSED BY DESIGN** | Camera and art visual sign-off unfinished; 0 approved assets. |

## Limitations still blocking admission

1. This trial is tuned to the old 17-bone rig, so it cannot be considered a general purpose Blender IK solver or an official physical motion capture.
2. Sole locking is measured using the mesh weighted to `Foot.L/Foot.R`; knee contours, skin weighting and shoe mesh deformation still need expert Blender review.
3. Walk/run clips are root-motion tracks. A correct engine player must consume and accumulate root cycle delta; direct GLB loops are not seamless in absolute root translation.
4. Candidate height values (1.47m and 1.72m) are project engineering placeholders, not verified original character heights.
5. No new WebP sprites or game runtime scenes are created; old game remains unchanged by design during M2.

## Git and delivery state

Local `main` commit is checked after all relevant tests; only a single ZIP containing working tree plus `.git` history will be delivered. GitHub remote pushing requires a functioning external Git transport and newly scoped credential; do not claim a successful remote push unless verified.
