# Nenith Odyssey V2.0 pre6 · M2 Metric Rig Candidate QA

**Version:** 2.0.0-pre.6. **Stage:** M2 (UNFROZEN). **New M3 approved assets:** 0.

## Actual implementation

1. Eight new **reversible** metric-candidate GLBs, not overwritten legacy GLBs. The only change to the skin/mesh scene graph is a constant equal-axis scaling and ground-offset parent. Original GLB binary buffer, meshes, joints, skin, accessors, all six animations and old rendered WebP atlases stay unchanged.
2. 8 actors × 6 GLB clips = **48 real skinned mesh poses sampled on 25+ timestamps per clip**, including keyframes. Floor-Z and Foot.L/Foot.R weighted vertices are used to estimate grounded slide, penetration and simultaneous airborne feet.
3. **24 instances with FOOT_CONTACT_SLIDE warning**: every model's walk, run and turn. No model is promoted automatically. Worst measured value is approximately **0.224 m** (walker/run, right foot) under the provisional model size profile and this contact-cluster method. These are risk diagnostics, not Blender-confirmed animation defects.
4. Offline **real mesh comparison**: `tools/metric-rig-review.html`; `docs/rig-metric-contact-atlas-v2.png` displays 8 × 6 material-colored skinned mesh frames against the same provisional 2.16 m doorway. It is a **static frame selector**, not a full 3D video or Blender review.
5. Blender import helper to create per-character editable `.blend` candidates and test mesh size/axis when Blender is present. **Not executed** (Blender unavailable here).
6. Added malformed profile guards, test coverage and GitHub Actions requirements for numerical QA.

## Tested this round

| Command / target | Result | Evidence / limitation |
|---|---|---|
| `npm run test:preproduction` | **PASS** | M2 validators, camera matrix 12 cases, HUD 48, asset gate, 8 motion GLBs, 8 metric candidates, world/canon/Whale mission logic, game build. |
| `npm run test:metric` | **PASS** | Byte-preserving GLB wrapper, immutable fixed scaling across six actions, floor contact and intentionally bad profiles rejected, HTML/atlas/data coherence. |
| `python3 tools/build_metric_review.py --check` | **PASS** | Independently reproduced full 48-image actual skinned atlas and HTML byte-for-byte. Intentionally kept separate from the fast everyday CI due to render cost. |
| `python3 test/browser_metric_rig_review.py` | **PASS** | Chromium desktop 1280×720, phone portrait 390×844, landscape 844×390; actor/clip controls and raster output, no JavaScript errors. |
| `python3 test/browser_rig_motion_lab.py` | **PASS** | Three screen profiles; six actual bone clips and controls. |
| `python3 test/browser_whale_home.py` | **PASS** | Three screen profiles, indoor navigation, notes, exit and story state. |
| `python3 test/browser_whale_ui.py` | **PASS** | Three screen profiles, HUD, minimap, atlas, journal and buttons. |
| Other legacy browser regression in combined run | **INCOMPLETE / TIMEOUT** | Batch execution timed out at `test/browser_foundation.py` after the four above had completed. Do not count the remaining programs as this-round passes. |
| Generated game HTML SHA256 | **PASS / unchanged** | `abd5e5afc9aa4ae90146e53e17a82d5674da93c10aa4c1796f0943fbd7f76d1a`, identical to Pre5. |
| M2/M3 phase gates | **BLOCKED BY DESIGN** | M2 missing art review and frozen camera; M3 has no accepted five-category production asset inventory. |
| Native Blender, real devices and physical IK | **NOT TESTED** | No Blender executable or real-device evaluation. |
| `node test/boot.cjs` | **NOT TESTED** | `@napi-rs/canvas` dependency unavailable here. |
| Remote GitHub push | **NOT DONE** | No SSH client in execution environment; GitHub remote cannot be accessed from here. |

## Remaining high-priority work

- In native Blender, validate glTF axis, metre conversion, animations and costume mesh against the same door; check raw authoring scene unit assumptions. The candidate 1.47m/1.72m human classes are **game engineering references, not original-canon heights**.
- Adjust planted walk/run/turn contacts with appropriate pelvis/root motion and IK; test the retouched animation on the actual mesh before any atlas bake.
- Evaluate 35°/45°/55°/60° cameras using the actual mesh and mobile layout; obtain documented M2 human visual acceptance. No camera freeze or M3 admission in this version.
- Preserve the separate old-game functional sandbox and existing save keys while preparing future formal Whale Island scene assets.

## Local commit, full ZIP and remote

The complete repo tree, change log, test files, all GLB models, scene data and `.git` history are included in the one-ZIP delivery. The final local Git SHA and post-extraction tests are verified at packaging time. The GitHub remote is not claimed pushed.
