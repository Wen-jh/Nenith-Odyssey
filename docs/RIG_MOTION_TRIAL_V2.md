# M2 Rig Motion Prototypes · V2.0 pre5

**Classification: M2 laboratory models only. NOT production assets and NOT original-canon art approval.**

## Why this is different from the previous audit

Previous milestones correctly found that 8 existing human rigs contained only `idle`, `walk`, `run`. This milestone actually authors **three missing GLB animation tracks** on separate experimental copies. They are not placeholder names: each new clip has its own float32 time sampler, joint-quaternion sampler(s), six keyframes, bone targets and returning-to-rest motion.

| Item | Before | After in experiment | Production qualification |
|---|---:|---:|---|
| Existing 8 GLB files | 8 × 3 clips | Unchanged (bit-identical) | 0 approved |
| Reversible trial GLB files | 0 | 8 × 6 clips | 0 approved |
| New clips | 0 | 24 (turn, interact, hurt × 8) | Blender review pending |
| New animated joint tracks | 0 | 136 channels | 136 animation-accessor channels structurally tested |
| Original animation WebP atlases | 8 | Unchanged | Still legacy |
| Editable Blender sources for trials | 0 verified | 0 verified | Must generate/review with Blender |

**Caveat:** A track labelled `hurt` is only an initial pose curve, not a gameplay-ready hit reaction. Existing `walk` and `run` foot IK remain unverified. Character physical size remains in **unknown authoring units**. The art renderer uses a temporary preview-only normalization; it is NOT model-scale certification. M2 visual acceptance remains blocked; M3 accepted assets remain 0.

## Design/technical invariants

1. Original assets in `character/studio/output/` are never rewritten; the new GLBs are in `character/rig_trials/` and include `M2_EXPERIMENTAL_NOT_PRODUCTION` metadata.
2. Original glTF skeleton, mesh definitions, materials, original animation JSON, and original BIN byte prefix remain byte-exact. Only new animation accessors/tracks are appended in valid aligned GLB v2 chunks.
3. New clips have six strictly increasing timestamps, meaningful quaternion movement, normalized quaternions, no duplicate node targets, and return to rest.
4. Do not animate the feet/legs or pelvis via these new trial clips. Foot-locking/weight deformation still needs real 3D QA.
5. Use actual GLB animation channels and bone hierarchy for the *offline* rig lab rather than a visually unrelated dummy animation.

## Files and steps

- `tools/build_rig_motion_trials.py` generates all 8 experimental GLBs plus the data-backed HTML preview.
- `tools/rig-motion-lab.html` lets you select every character and six actions, play/pause, scrub or restart. **This preview draws bones, not meshes.**
- `tools/render_rig_motion_sheet.py` optionally CPU-renders the **actual skinned mesh** using inverse-bind matrices and vertex weights, producing `docs/rig-motion-mesh-contact-sheet-v2.png` (requires numpy and Pillow; not CI-mandatory).
- `character/rig_trials/import_trials_blender.py` is an optional Blender-side script to import the experimental GLBs and create *local editable `.blend` files*. This was **not executed in this environment** because Blender is unavailable.
- `test/foundation/rig_motion_trials.py` tests all GLB output bytes, added tracks, nontrivial quaternion motion, original compatibility and malformed input. `test/browser_rig_motion_lab.py` tests browser interactions on 3 screen sizes.

```sh
python3 tools/build_rig_motion_trials.py --write
npm run test:rig-trials
npm run test:browser:rigs
python3 tools/render_rig_motion_sheet.py  # optional: numpy + Pillow required
# In a Blender-enabled environment:
blender --background --python character/rig_trials/import_trials_blender.py -- --all
```

## Hard gates before production

- M2 visual camera/scale approval remains signed off by a human reviewer, not by this script.
- Import and examine trial GLB in Blender: inspect clipping, body silhouette, root rotation, bone orientation, toe/heel contact, mesh weights and animation loops, including measured metric dimensions.
- Retouch/rebuild the trial clips into approved animation assets with editable source `.blend`, and separately regenerate appropriately framed game sprites/exports; the WebP atlas has **not** been updated here.
- Only then can M3 candidate resources be submitted to `data/foundation/production-assets-v2.json` for normal gates. No automatic promotion.
