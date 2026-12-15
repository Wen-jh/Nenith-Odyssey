# Nenith Odyssey M2: Continuous Root Motion Playback (Pre8)

**Gate: M2 UNFROZEN. M3 approved assets: 0. This is a deterministic animation-player experiment, not an implementation in the existing playable game.**

## The specific bug this solves

The Pre7 `walk_contact` and `run_contact` experiments have nonzero Root translation from the first to last animation key. A naive looping GLB player snaps its Root translation to the first key at each wrap. Pre8 now composes a continuous character world-space position by accumulating one GLB Root cycle delta **exactly once** per completed clip cycle while retaining the original Root animation as local motion. `turn_contact` returns to a zero-delta initial facing pose and keeps position fixed.

The authoritative data source is the actual LINEAR `Root.translation` sampler in each of the eight `character/contact_trials/*-contact-experimental.glb` files. `tools/build_root_motion_player.py` extracts all 33 keyframes for all three clips per model; checks clip extras and SHA256 against the independent Pre7 audit; and writes `data/foundation/root-motion-playback-v2.json`. Candidate metres/unit come from the Pre6 scale registry, not from official HUNTER x HUNTER character dimensions.

## Correct transform contract

Define `T` as a clip duration, `d = Root(T) - Root(0)` as one GLB-unit cycle delta, `s` as candidate metres/GLB unit, `n = floor(elapsed/T)`, and `p = elapsed - n*T`. Then:

- `cycleBaseWorld = originWorld + n*s*d`
- `localRootMotionWorld = s*(Root(p)-Root(0))`
- `continuousWorld = cycleBaseWorld + localRootMotionWorld`

**Engine integration requirement:** set the actor entity parent transform to `cycleBaseWorld`, preserving the original GLB animated `Root(p)` in the child rig and its fixed candidate scale wrapper. Do NOT also add `localRootMotionWorld` to the parent, or displacement will be double-counted. If an engine instead strips child Root translation, its parent must use `continuousWorld`, not `cycleBaseWorld`. These strategies are mutually exclusive. The runtime exposes both components explicitly.

At every boundary, the pre-wrap pose reaches `Root(T)`, the next cycle base adds `s*d`, and the reset child Root is at `Root(0)`; their sum is continuous. `seek()` computes absolute positions from total elapsed time rather than incrementally summing frame deltas; this avoids lost/duplicated cycles when frames are dropped. `switchTrack()` preserves the actor's last world position and starts the replacement clip at time zero. Speed changes only alter elapsed animation time; no clips or source tracks are rewritten.

## New code and assets

- `src/foundation/root-motion-player.js`: dependency-free browser/Node runtime with strict input validation, binary-search linear keyframe interpolation, deterministic seeking, playback speed and continuous clip switching.
- `tools/build_root_motion_player.py`: deterministic extraction from actual eight source GLBs; SHA/metadata cross-check; optional full sprite rebuild.
- `data/foundation/root-motion-playback-v2.json`: **8 rigs x 3 clips** of true Root sampler data (24 source tracks).
- `docs/root-motion-sprite-atlas-v2.png`: Gon and Killua real CPU-skinned GLB mesh poses for three clips, nine poses per action, with a tighter viewport on narrow mobile screens. A **visualization aid**, not a new approved character atlas or 3D runtime renderer; skinned poses were rendered using the same provisional scale, not independently resized.
- `tools/root-motion-player.html`: single-file, fully offline browser motion laboratory with play/pause, restart, adjustable speed, time seek up to 12 cycles, two visual preview actors, all three clips, measured world/entity/local displacement and gentle responsive scenery. The scenery is a technical test backdrop, not a canonical Whale Island layout.
- `test/foundation/root_motion_player.cjs` and `test/foundation/root_motion_glb.py`: per-model, per-clip cycle-seam and invalid-input tests, source fidelity and no-M3-approval checks.
- `test/browser_root_motion_player.py`: Chromium desktop/portrait/landscape QA.

## Verification

```
npm run test:root-motion
npm run test:browser:root-motion
npm run test:root-motion:visual
npm run test:preproduction
```

The first command checks all real GLB Root samplers, unit data, 24 clip continuity contracts, speeds, 1,000+ cycles, clip switch without teleport and malformed-track rejection. The browser tests inspect image load and continuous displacement behavior after action switches. The visual command is deliberately separate because 54 CPU-skinned mesh frames cost more than the CI model/data audit.

## Explicit limitations / next action

1. This corrects the **boundary offset**, not the artistic quality of IK joints or garment skin deformation. Native Blender inspection is still not done in this environment.
2. This is a separate M2 player; the old 2D gameplay engine, existing sprite atlases, save keys, maps and quests are untouched. No production runtime adoption is claimed.
3. The root motion moves along the legacy rig's local +Y axis. A real movement controller must also rotate that vector to the actor's current world heading and reconcile collision/pathfinding velocity. This has **not** been developed here.
4. Sprite preview is 9 poses/clip for two characters, not an animation bake approved for final quality. All eight actors have full source root tracks in the JSON, but only two visualized skinned sprites.
5. M2 camera and human scale are still provisional (1.47m/1.72m classes); the 2.16m reference doorway is an engineering proxy.
6. Next: Blender-native foot roll, knee and costume review, then speed/heading/collision integration in a separate controller, art/camera sign-off, and only then M3 approved production assets.
