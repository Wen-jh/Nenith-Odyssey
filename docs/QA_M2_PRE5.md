# Nenith Odyssey V2.0 pre5 · M2 Rig Motion Prototype QA

**Milestone:** M2 (unfrozen). **Production approvals:** 0. **Test date:** 2026-12-15.

## Implemented

- Deterministically authored `turn`, `interact`, `hurt` clips in independent experimental copies of eight actual 17-bone skinned GLB models. New sampler and output accessor data is written into standards-compliant aligned binary GLB chunks.
- 24 genuinely new clips, **136 nontrivial joint-quaternion channels**, six frames per channel, and six distinct named clips per experimental model.
- Original 8 GLB files, 8 WebP atlases and the original game's HTML remain unchanged. Original animation tracks, rig layout, mesh primitives, material descriptions and BIN prefix are exact in the trial models.
- An offline rig preview that reads *the trial GLBs' actual animation channels* and renders the 17-joint hierarchy with play/pause, scrub, restart and eight actor/six animation controls.
- Optional CPU-rendered before/peak pose contact sheet using actual 3D vertices, skin weights, inverse bind matrices and GLB material colors. The rendered body is not a Blender-approved model.
- Optional Blender import bridge only; **Blender executable not installed here, and no editable `.blend` trial file was created**.

## Run results

| Test | Outcome | Notes |
|---|---|---|
| `npm run test:rig-trials` | **PASS** | Byte-for-byte generator reproducibility for 8 GLBs+JSON+HTML; tests actual sampler/output vectors, nonzero rotations, quaternions, old binary preservation and malformed input. |
| `npm run test:preproduction` | **PASS** | Golden scene, 12-camera and 48-HUD audit, 8 legacy assets, new motions, game source validation/build, canon, whale task logic and legacy world director. |
| `npm run test:browser:rigs` | **PASS** | 1280×720, 390×844, 844×390; actors, 6 clips, scrub, stop, restart, actual joint pose changes, mobile horizontal overflow, no JS errors. |
| `python3 tools/render_rig_motion_sheet.py` | **PASS** | Generated visible six-frame actual skinned GLB mesh contact sheet. Manual visual inspection of output performed, but not art sign-off. |
| `python3 test/browser_whale_home.py` | **PASS** | 3 screen sizes, interior entry, pathing, furniture interaction and quest state. |
| `python3 test/browser_whale_ui.py` | **PASS** | 3 screen sizes, HUD, minimap, journal/atlas buttons. |
| `python3 test/browser_foundation.py` | **PASS** | 3 screens and 4 candidate elevations. |
| `python3 test/browser_camera_matrix.py` | **PASS** | 3 screens, projection mode switching and readout. |
| `python3 test/browser_asset_readiness.py` | **PASS** | Desktop/mobile report layout. |
| `python3 test/browser_hud_occlusion.py` | **PASS** | 3 screen sizes and actual controls. |
| Built game SHA256 vs previous pre4 | **PASS** | Exact: `abd5e5afc9aa4ae90146e53e17a82d5674da93c10aa4c1796f0943fbd7f76d1a`. |
| `python3 tools/validate_foundation.py --gate M2` | **BLOCKED AS DESIGNED** | No human camera/scale sign-off. |
| `python3 test/browser_whale.py` | **INCOMPLETE / TIMEOUT** | The legacy full browser E2E suite did not finish in this environment; logic-based Whale regression passed separately. Do not count as pass. |
| `node test/boot.cjs` | **NOT VERIFIED THIS ROUND** | Historical environment lacks the required `@napi-rs/canvas` native module. |
| Blender native import, IK and visual QA | **NOT RUN** | Blender unavailable; source import script provided. |
| Real phone/device performance and intellectual-property approval | **NOT RUN** | Separate manual verification required. |

## Actual results and outstanding quality concerns

- The `turn` trial causes a smooth quarter-turn and reset; `interact` raises an arm to an interaction pose and returns to rest; `hurt` introduces a short torso/arm recoil and returns to rest.
- Current bone-only preview is explicitly **not** a skinned character render. The separate mesh contact sheet proves the generated animations deform the model via its actual skinning, but is still an approximate diagnostic renderer.
- Experimental track availability 6/6 does **not** mean model appearance, gameplay hit animation quality, root motion, pose transitions, physics, foot IK, authoring metres or Blender `.blend` sources are production-ready.
- No original runtime animation atlas is rewritten and no camera values are frozen. V1.26 gameplay and save compatibility remain unchanged.

## Next correct work

1. Review and compare the skinned contact sheet at all required camera/view settings; note deformed clothing, foot contact and model-vs-door scale. The code-level baseline is now ready for full Blender evaluation.
2. In an environment with Blender, use `character/rig_trials/import_trials_blender.py` to create editable sources, retouch animation curves, test foot IK and accurately calibrate character height against metric architecture.
3. Complete M2 human and device art acceptance before freezing the camera, human scale and final export profile.
4. Only then promote one character, one adult NPC, one building, terrain and prop into M3 production work. No blind map expansion.

## Git status

Local commit and packaging verification are recorded after the source build. Target remote remains `git@github.com:Wen-jh/Nenith-Odyssey.git`; current environment lacks an SSH client, so no remote upload is claimed.
