# V2.0 pre8: Continuous cycle-safe root-motion player (M2)

## Delivered

- Implemented independent source-driven root-motion runtime that extracts exact per-cycle translation without loop snapping or double-counting, supports deterministic seeking, speed changes, and clip transitions preserving location.
- Added actual GLB Root sampler extraction for 8 actors x 3 Pre7 contact clips, all 33 keys per clip. Source GLBs are unchanged and SHA-verified against existing contact audits.
- Added responsive, offline HTML player with a deliberately small 2-actor/3-clip real GLB CPU-skinned sprite demonstration, 12-cycle seek and visible distance/offset readings.
- Added Node/Python real-source tests, Chromium desktop/mobile browser checks and CI validation. Full true-mesh atlas rerender is optional to avoid excessively slow CI.
- Original game output, prior GLBs/WebP and save keys are intentionally unchanged. M2/M3 admission remains closed (0 approved assets).

## Important limitations

This is not final animation art. No native Blender review, actual hardware test, general 3D renderer, or gameplay integration is claimed. Real movement heading/collision management and knee/footroll cleanup remain outstanding. Source root action `turn_contact` is a turn-and-return gesture, not a persistent facing change.

See `docs/ROOT_MOTION_PLAYBACK_V2.md` and `docs/QA_M2_PRE8.md` for details and tests.
