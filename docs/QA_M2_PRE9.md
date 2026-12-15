# V2.0 Pre9 - Real gameplay integration and QA evidence

## Meaningful deliverable

The project now includes **a playable offline Whale Island traversal slice**, using real experimental GLB root-motion records, an existing game map and the original V1.26 collision/path topology. It can be played with WASD/arrows, touch buttons and click-to-route; Mito → fishing timing → Mito permission → dock worker → departure is executable. A new standalone save key isolates the lab from the original game and all existing history.

## Regressions that PASSED during this release

| Test | Grounded result |
| --- | --- |
| `node test/foundation/whale_traversal.cjs` | **PASS:** 156 exact old-vs-new A* route digests, 8 real GLB root-motion actor records, frame-step determinism, collision, turn clip, four story gates, and isolated save restore (no debug teleport in full flow). |
| `python3 tools/build_whale_traversal.py --check` | **PASS:** offline HTML is deterministically derived from committed source/data/PNG assets. |
| `python3 tools/traversal/capture_map.py --check` | **PASS locally:** derived raster agrees byte-for-byte with actual old game canvas on installed Chromium. Platform-specific renderer differences are possible. |
| `python3 test/browser_whale_traversal.py` | **PASS on Chromium:** 1280x800 desktop, 390x844 portrait, 844x390 landscape: complete objective progression and interaction, early reel failure, keyboard movement, responsive dimensions, full completion, no JavaScript errors. |
| `node test/whale-island.cjs` | **PASS:** existing 20 outdoor/5 indoor routes, Mito home notes, save isolation, quest stages. |
| `python3 test/browser_whale.py` | **PASS on 3 viewports:** original Whale Island full story, fishing, ship, canon atlas, legacy mode isolation. This is a genuine gameplay regression after changing `src/whale-island.js`. |
| `python3 test/browser_whale_home.py` | **PASS on 3 viewports:** old indoor transitions, obstacles, three optional notes, HUD, exit and story. |
| `python3 test/browser_whale_ui.py` | **PASS on 3 viewports:** HUD/minimap/journal/atlas/controls. |
| Foundation, camera/HUD, asset, rig, metric, contact, root-motion groups | **PASS independently in the full-suite log** until the parent process time limit interrupted the combined command after the new traversal Node test. |
| `python3 tools/validate_project.py`, `python3 build.py`, `node test/canon-world.cjs`, `node test/world-director.cjs`, `node test/foundation/projection.cjs`, `node test/foundation/whale_traversal.cjs` | **PASS separately after combination timeout.** |
| M2/M3 gate checks | **BLOCKED BY DESIGN:** native art review and camera sign-off absent; zero formally approved assets. |

## Not claimed as passed

- The **single uninterrupted** `npm run test:preproduction` run hit the execution limit after most subtests, including the new Node traversal assertions, reported PASS. The remaining build/world checks were then rerun separately and passed. This is **not** a claim that the combined command exited successfully in that attempt.
- The old optional Node Canvas suite depends on `@napi-rs/canvas`, which is not present here. We did not claim full historical Canvas regression coverage.
- Native Blender rigging/footroll/art approval, physical mobile phones, FPS/memory, legal rights or official original map coordinates were **not verified**.
- The **generated original game HTML SHA256 changes intentionally** because it now includes `whale-navigation.js`. Unlike previous releases this update cannot use old/new byte equality as its compatibility proof; real browser story regressions and route parity were performed instead.

## Source and production status

- Source art: eight legacy GLBs / eight legacy WebP atlases preserved; 8 motion trials, 8 metric trials and 8 IK-contact trial GLBs unchanged.
- New: no additional unique playable character models, one derived Whale Island background PNG from original canvas, one offline playable integration scene, a reusable navigation module and locomotion/quest controller.
- `sceneUnitsPerMeter=52` and `walkTempo=3` / `runTempo=3.75` are gameplay calibration candidates only, **NOT** final human proportions or canon geographical measurements.
- Production-art approval remains **0**, M2/M3 visual gates closed. This is a technical/gameplay milestone, not a polished island release.

## Remaining work

1. Benchmark input, collisions and root-motion cycles on actual phones with the same viewport sizes.
2. Integrate a directionally correct art asset into the actual Whale Island game runtime behind a safely reversible flag, after camera/metric visual review. Add root-motion interaction with saving and the original collision HUD, rather than duplicating a second story layer.
3. Make a truly editable Blender pilot for Gon and one adult NPC and use it with the validated building/door scale; artist-review the camera, anatomy and movement. Do not start mass map production first.
