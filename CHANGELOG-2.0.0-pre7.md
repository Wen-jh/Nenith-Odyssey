# V2.0 pre7 · Real planted-foot IK motion trials

- Authored 8 **independent experimental contact GLBs**, preserving original mesh/skin/first 6 clips and existing game data. Appended 3 real clips per character (24): planted-foot `walk_contact`, `run_contact`, `turn_contact`.
- Added exact two-bone analytic IK for each leg; alternating stance and foot lift; fixed candidate sole height, world-anchored planted foot, pelvis correction and loop-extracted Root stride metadata. No stretched foot-bone tracks.
- Added true-weighted-vertex numeric regression against 24 baseline foot-slide warnings; 24 new clip instances have no threshold warnings in this constrained evaluation, but remain experimental. Negative IK reachability and cycle/limb-length tests.
- Added fixed-metric before/after CPU-skinned mesh 48-panel atlas and fully offline review page with desktop/portrait/landscape browser checks.
- Added optional native Blender import bridge for manual review, not executed in this environment.
- CI now checks contact GLB and review data without running the expensive full atlas rasterizer each commit. Full deterministic rendering has a separate explicit validation command.
- Old HTML playable game output and save keys unchanged; new clips not integrated with the 2D game. M2/M3 acceptance gates remain CLOSED.
