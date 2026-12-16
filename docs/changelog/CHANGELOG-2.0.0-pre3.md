# Nenith Odyssey V2.0 pre3 · Camera Framing Audit (M2)

2026-12-15 · No new canon story geography; **M2 visual approval remains blocked**.

## Code delivered

- `src/foundation/camera-audit.js`: shared pure projection QA. Computes volume-corner bounds and the entire reference ground for 4 candidate elevations and 3 target viewports. Separately calculates full-lot fitting versus character-follow, including ground-anchor visibility.
- `tools/generate_camera_matrix.cjs`: deterministic generator and drift check for the 12-case JSON/Markdown/browser comparison. Uses the same `geometry.js` as the Golden Scene.
- `tools/camera-matrix.html`: offline interactive comparison with desktop/portrait/landscape and full-lot/follow-hero switching, legibility warnings, and an explicit NOT-FROZEN label.
- `test/foundation/camera_audit.cjs`: 12-case invariants, six bad-input rejections, and explicit confirmation that M2 acceptance has not been forged.
- `test/browser_camera_matrix.py`: Chromium interactions/screenshots on three viewport sizes, all camera combinations, and browser error assertions.
- Integrated new checks into `npm run test:preproduction` and GitHub Actions generated-drift checking.
- Added screenshots and acceptance notes without promoting the existing eight GLB characters.

## Findings, not design decisions

- At candidate 45 degrees, a 390x844 full-lot view reduces the 1.47 m adolescent to about 27.93 screen pixels; at 62 px/m hero-follow the same adolescent projects to about 64.45 px.
- The temporary 48 px readability alert is an **engineering warning only**, not the formally approved art standard. At 60 degrees the hero-follow adolescent is about 45.57 px and triggers review.
- The full-lot view and hero-follow view are **alternative framing goals**, not two art styles. Camera pitch, rendering detail, occlusion, and device testing still need human art approval.

## Compatibility

- Did not change world tasks, map coordinates, save keys, rig files or runtime module order.
- Rebuilt `gmzh-tide-isle.html` remains bit-identical to previous V2 baseline SHA256 `abd5e5afc9aa4ae90146e53e17a82d5674da93c10aa4c1796f0943fbd7f76d1a`.
- Still 8 old GLB + 8 WebP atlases, 9 greybox proxies, zero M3-approved production assets.

See `docs/QA_M2_PRE3.md` and `docs/CAMERA_MATRIX_V2.md` for test details and measurements.
