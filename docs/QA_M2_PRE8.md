# Nenith Odyssey V2.0 pre8 / M2 Root Motion Playback QA

**Status: experimental player complete; M2 NOT FROZEN; M3 approved assets 0.**

## Genuine development result

An isolated browser/Node Root-motion player now consumes true GLB `Root.translation` keys for 8 rigs x 3 experimental contact actions = **24 real clip tracks**. It holds the source pose locally, moves the actor entity by the completed-cycle delta exactly once, and never relies on a hardcoded per-frame stride. This fixes the known *cycle-reset teleport* for the M2 experiment without replacing or altering the original game, models or save keys. A 9-frame-per-action, 2-character PNG sprite sheet is baked from actual GLB CPU-skinned geometry to illustrate the motion. It is a proxy motion visualization, not accepted character art.

## Verified in this session

| Test | Observed result | Boundaries |
|---|---|---|
| `npm run test:preproduction` | **PASS** (exit code 0). | Foundation, camera, assets, old rigs/metric/contact, new Root data, canon, Whale Island/world logic, fresh game build. |
| `npm run test:root-motion` | **PASS**. | 8 rigs x 3 actual GLB clips, source SHA, 33 keyframes each, true metadata/cycle deltas, 1,000+ loop seeks, edge continuity, speed, pauses, switches, bad-data rejection. |
| `npm run test:root-motion:visual` | **PASS**. | Actual CPU-skinned 2 actors x 3 clips x 9 poses; image is byte-identical when fully rerendered. |
| `npm run test:browser:root-motion` | **PASS**. | Chromium desktop 1280x800, portrait 390x844, landscape 844x390; real canvas, data, controls, switching, seek, no script errors or horizontal overflow. |
| `python3 test/browser_whale_home.py` | **PASS**. | Three screen profiles: indoor NPC/home notes, collision and exit. |
| `python3 test/browser_whale_ui.py` | **PASS**. | Three screen profiles: HUD, minimap, journal, zoom and atlas. |
| `python3 test/browser_contact_motion_review.py` | **PASS**. | Three screen profiles: old/new skinned mesh contact review. |
| Built `gmzh-tide-isle.html` SHA256 | **PASS; unchanged**. | `abd5e5afc9aa4ae90146e53e17a82d5674da93c10aa4c1796f0943fbd7f76d1a`. |
| M2 and M3 approval gates | **BLOCKED AS REQUIRED**. | Visual/camera sign-off missing, 0 accepted assets; a refused gate is the correct safety behavior. |
| Full old `@napi-rs/canvas` suite | **NOT EXECUTED**. | Optional package unavailable; not represented as passed. |
| Complete old Whale Island outdoor Chromium E2E | **NOT EXECUTED**. | Game data/mission test and home/UI subsets passed; large outdoor browser suite not rerun this time. |
| Native Blender and actual mobile hardware review | **NOT EXECUTED**. | Blender unavailable; Chromium device emulation is not hardware performance testing. |

## Correct transform invariant

`worldPosition(t) = entityOrigin + floor(t/T) * candidateScale * (Root(T)-Root(0)) + candidateScale * (Root(t mod T)-Root(0))`.

**When the child skeleton animates its Root locally, apply only the entity's complete-cycle base transform to the parent.** Adding local Root motion to the parent as well would move it twice. `turn_contact` is a turn-and-return gesture with zero net displacement. Clip transitions preserve world translation but do not implement persistent facing, collisions or real game scene integration.

## Remaining problems, not hidden

- Pre7 foot IK skeleton and apparel deformation still need Blender artist inspection; no claim that the 9-frame sprite atlas is fluid production animation.
- Camera inclination, character proportions, candidate height standards and native Blender edit sources remain unapproved.
- No ability has been integrated into the old playable Whale Island; future controller must handle facing/local-to-world motion, collision and acceleration before replacing gameplay sprite atlases.
- GitHub remote push requires working SSH/HTTPS transport and valid new credentials; local commit is not proof of remote sync.

## Artifacts

- `tools/root-motion-player.html` (standalone offline demo)
- `src/foundation/root-motion-player.js` (pure JS runtime)
- `data/foundation/root-motion-playback-v2.json` (actual GLB animation tracks)
- `docs/root-motion-sprite-atlas-v2.png` (baked actual-skinned preview poses)
- `docs/root-motion-player-pre8-{desktop,portrait,landscape}.png` (browser screenshots)
- `docs/ROOT_MOTION_PLAYBACK_V2.md` (technical details)

## Next stage gate

Run native Blender review of Gon/Killua knees, foot roll, costume deformation and scale; match rendered output against verified camera/HUD references, decide a single accepted camera and metre conversion; only then admit the first formal characters/buildings to M3. No new canonical regions in this milestone.
