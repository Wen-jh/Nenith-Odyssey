# V2.0 pre5 — Reversible human rig animation prototyping

- Added 3 actual GLB skeletal clips (turn, interact, hurt) to **separate motion-prototype copies of all 8 legacy 17-bone models**. 24 clips / 136 quaternion channels; original GLB, WebP and game runtime unchanged.
- New deterministic source generator and binary GLB regression tests (original meshes, skeleton, clip payloads and BIN bytes preserved; new animation quaternion keys verified).
- Added a standalone offline motion-review lab with 8 model selectors, 6 clips, timeline, play/pause, restart and real GLB-joint hierarchy; desktop/mobile Chromium tests and screenshots.
- Generated optional CPU-rendered Gon pose comparison using actual GLB skinned mesh weights and inverse bind matrices; not a Blender-quality art review.
- Added optional Blender import bridge and clear M2/M3 promotion restrictions; added checks to preproduction CI. No camera freeze and no production asset promotion.
- Existing Whale Island, save compatibility, canon world and non-canon sandbox unchanged.
