# Pre9 Playable Whale Island Movement Vertical Slice — engineering contract

**Scope:** integrate working root-motion playback into actual game-provided Whale Island coordinates, collision, A* and gameplay interactions. Coordinates in `data/whale-island-v1.25.json` are an expressly labeled *noncanonical* SCENE_PIXEL layout. The `sceneUnitsPerMeter=52` and walk/run clip tempos are temporary technical candidates, not physical canon scale or frozen game art.

## Actual playable user workflow

1. Launch the offline `tools/whale-traversal.html` (single-file; map art and motion frames embedded).
2. Keyboard arrows/WASD or touch direction buttons move Gon; Shift / button switches walk and run. A sharp steering change plays the experimental `turn_contact` in place instead of walking backwards.
3. Clicking land or `前往目标` calls the same 8-neighbor, no-corner-cut A* as the old game; arrows may override the route. Collisions reject buildings, swamp, seawater and blocked pier cells. Character radius is 4 scene pixels; blocked root displacement does **not** teleport the entity.
4. Interact by clicking a nearby marker, pressing E or tapping the action button. Talk to Mito → fish at the existing swamp point (bite timing gate) → return to Mito → consult dock worker → board ship. Completion explicitly does not open an unimplemented Hunter Exam map.
5. The lab autosaves every four seconds and after quest steps in `nenith.m2.whale-traversal-lab.v1`, preserving both legacy game save keys without modification.

## Reused and new engineering

- Reused: legacy V1.26 Whale Island layout JSON, house polygons / swamp / coast / pier coordinates, quest objectives, the captured original island artwork from `whaleSceneCanvas`, Pre7 GLB contact clips and Pre8 GLB root track records + true CPU-skinned Gon sprite frames.
- New: shared `src/whale-navigation.js` for both original game and lab; `src/foundation/whale-traversal.js` with deterministic steering, clip change, root-to-heading mapping, collision, path following and isolated story state; `tools/traversal` page source and deterministic generator; automated functional + browser tests.
- Transparency: facing-left preview mirrors limited source frames; it does NOT pretend rear/eight-direction action art is complete. Original role animations are not replaced. All provisional assets remain blocked by M2/M3 visual gates.

## Exit requirements and honest limitations

- Passing this milestone means the **technical full loop works**, not that visual art, story fidelity or performance has been approved.
- The new lab demonstrates actual gameplay integration but stays separate from V1.26's production-facing engine; the old game shares only its extracted navigation module. Next milestone should coordinate the animation driver with the existing actor/game runtime after formal camera and model-size visual review.
- Rendering still uses an experimental baked atlas, not runtime GLB meshes. No new `.blend` asset has been authored; mesh knees, shading, shadow/camera, 8 directions and touch hardware remain unverified.
