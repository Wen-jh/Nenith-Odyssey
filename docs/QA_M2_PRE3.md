# M2 Pre3 test evidence (2026-12-15)

## Code and generated data

- `npm run test:preproduction` — PASS: scene validations, rejected invalid configurations, 24 geometric invariants, 12 camera cases + 6 negative tests, assets, world data, game rebuild, legacy rig structure, canon, Whale Island routes/chapters, director state.
- `npm run test:camera` — PASS: 12 combinations, two modes, generated output drift check.
- `python3 test/browser_foundation.py` — PASS: 3 viewports, 4 angle controls, overlays, reset, no JS errors.
- `python3 test/browser_asset_readiness.py` — PASS: desktop/mobile UI with 8 legacy assets.
- `python3 test/browser_camera_matrix.py` — PASS: 3 viewports, 4 candidate controls, full-lot/hero-follow selector, horizontal overflow guard, no JS errors.
- `python3 test/browser_whale_home.py` — PASS: 3 viewports and interior flow.
- `python3 test/browser_whale_ui.py` — PASS: 3 viewports and HUD/map/UI interactions.
- `python3 test/browser_whale.py` — PASS: 3 viewports and full Whale Island story (movement, fishing, departure, legacy separation), no JS errors.
- `gmzh-tide-isle.html` SHA256 before/after unchanged, no gameplay runtime modification.
- Generated camera reference screenshots: `docs/camera-matrix-pre3-{desktop,portrait,landscape}.png`; these are **visual inspection evidence only**.

## Limitations and blocked stages

- Human visual approval for one camera angle has **not** occurred; current default 45 degrees is merely a candidate.
- 48 px warning threshold is provisional and not a finished accessibility/UX standard.
- Tests do not check character facial recognizability, actual phone frame-rate, GPU performance or character-specific art silhouettes.
- Old 8 GLB models have only idle, walk and run; metric scale and editable per-character source remain unverified; approved assets = 0.
- M2/M3 gates intentionally remain closed. Do not unfreeze them in order to pass automated tests.
- `node test/boot.cjs` was attempted but **did not run to completion**: `Cannot find module @napi-rs/canvas`. This is an environment dependency gap, not a passed test or a detected gameplay failure.

## Exact reproduction

```sh
npm run test:preproduction
python3 test/browser_camera_matrix.py
python3 test/browser_foundation.py
python3 test/browser_whale_home.py
python3 test/browser_whale_ui.py
node tools/generate_camera_matrix.cjs --check
```
