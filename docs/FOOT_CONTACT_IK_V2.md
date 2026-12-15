# Nenith Odyssey · M2 Planted-Foot IK Trial (Pre7)

**Status: experimental, NOT approved for the game, M2 camera not frozen, M3 accepted assets: zero.**
The eight earlier GLBs, the six base clips per metric GLB, the original rendered WebP atlases, the offline playable HTML and the save keys are untouched.

## What was actually authored

Each of eight metric-candidate rigs gets **three new real GLB clips**: `walk_contact`, `run_contact`, `turn_contact` (24 new animation clips total). The earlier 6 clips remain byte-preserved and loadable. New tracks include non-stretching two-bone leg IK, pelvis and shin/ankle rotations, alternating left/right planted soles, foot-lift swing intervals and a Root translation stride for walk/run. Turning cancels the world sole yaw while pelvis turns. Every leg still contains the same 0.50+0.52 **legacy-model-unit** links; rotations, not foot-bone translations, place the ankles.

The numerical height conversion continues to use **provisional project classes** (1.47m younger and 1.72m adult) and a reversible outer scene wrapper. These are not official manga heights or reviewed Blender measures. The contact sole calibration compensates for deformation from mixed shin/foot skin weights; it does not mask other mesh distortion.

## What the true-skinned-mesh tests found

The original action trio had 8×3 = **24 foot-slide threshold flags**. Recomputed with the **same sampled actual weighted mesh vertices, provisional scaling and numeric thresholds**, the new three clips have **0 threshold flags out of 24**. New maximum grounded slide is approximately 0.0001–0.036m, versus original maxima around 0.063–0.224m, depending on action and model. Measured ground penetration is 0m under this sampling setup. This is a substantial test improvement, **not a guarantee of realistic visual motion or perfect contact**. In particular, skin deformation, stance switching and sparse temporal sampling still require artist review.

Every new clip is independently evaluated at authored keys plus regular samples. CI additionally verifies all leg lengths, unique GLB animation channels, no original buffer or clip modification, planted-world ankle marker drift, two-foot contact count, and frame 0/end cyclic *pose* continuity. The original six clips are still kept, including their prior QA warnings.

## Crucial integration caveat: root motion

`walk_contact` and `run_contact` intentionally encode a **nonzero Root translation** across one cycle. This is necessary to measure physical planted-world feet. A naive GLB looping player will jump backward at the loop boundary. A future runtime needs to **extract each completed cycle's Root displacement and accumulate it in entity/world movement exactly once**, then play the pose relative to that accumulated transform. Otherwise this animation cannot be used as-is. The project has **not** integrated these experimental clips into the existing 2D game.

## Visual review and optional Blender

The contact before/after atlas is rendered from **actual skinned GLB meshes**, not from rig stick figures. `tools/contact-motion-review.html` is an offline interactive visual diagnostic for all 8 actors × 3 motions, at one fixed candidate metric scale and the same temporary 2.16m reference doorway. Its snapshots are not evidence of animation smoothness. They do not prove good joint contours, knee direction, footroll, costume fidelity or 8-direction animation baking. For native Blender review on a machine with Blender installed:

```sh
blender --background --python character/contact_trials/import_contact_trials_blender.py -- --character gon
```

The import bridge is supplied but **was not run in this environment**. No per-character final `.blend` source, final root-motion player, final WebP atlas or M3 asset approval is claimed.

## Reproduction

```sh
python3 tools/build_contact_motion_trials.py --write
python3 tools/build_contact_motion_review.py --write
npm run test:contact
npm run test:browser:contact
npm run test:contact:visual
```

Next: inspect the real clips inside Blender with authored hips/knees and 2.16m door, correct deforming clothes and foot roll, implement/test root-motion consumption in an isolated animation player, then obtain M2 artist acceptance and only afterward start production assets.
