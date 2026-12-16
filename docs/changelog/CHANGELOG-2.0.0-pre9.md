# V2.0 Pre9 · Playable Whale Island Traversal Vertical Slice

## This release delivers an integrated GAMEPLAY slice

- Extracted the exact legacy Whale Island collision, coastline, pier and A* into the reusable `src/whale-navigation.js`; game and new vertical slice now share one implementation, not two incompatible maps.
- Verified 156 pairs of historical Pre8 routes, SHA256 matching every route exactly. Original quest, house interior and compatibility saves remain intact.
- Added real GLB root-motion-driven `TraversalController`: walk/run/turn contact clips, heading-aligned locomotion, fixed-step simulation, in-place 180-degree turns, radius-based collision, wall slide, A* click travel, duplicate-motion prevention and blocked-progress reporting.
- Added standalone, *playable* Whale Island chapter-1 functional lab: Mito promise → timed fishing challenge → Mito permission → dock worker → ship. Builds from existing game map/canon-status data and shares collision and A*; supports keyboard, touch controls, camera tracking and save-isolated progression.
- Uses existing skinned Gon frames from Pre8. Assets remain `PROXY_ONLY`. Not a final character art, Blender project or official geographic layout.
- Added deterministic offline HTML build, an evidence screenshot set, 156-route equivalence regression and three-viewport Chromium **full story** e2e.

## Compatibility and scope

- The original game HTML **is recompiled and its hash changes** because the navigation module is shared. No gameplay features are removed. The old save keys `gmzh.whale-island.v1` and `gmzh.tide-isle.v1` are never written by the new lab.
- Save key for the lab: `nenith.m2.whale-traversal-lab.v1` only.
- M2 camera and visual review remain open; **0 production art assets**, M3 gate closed; mobile real-hardware tests and native Blender review still required.
- This is one concrete integration milestone, not an M4 production-asset approval.
