# Nenith Odyssey · V2.0 pre6 — Reversible metric rig candidates

- **New actual GLB resource work:** 8 additional independently packaged metric-candidate GLBs. Each preserves the original binary buffer, mesh, skin, bone transforms and all six animation tracks, only adding a shared equal-axis scene-root scale and ground offset. Original GLBs and gameplay assets remain unchanged.
- **Actual mesh contact QA:** sampling 25+ time positions per clip from 8 × 6 GLB animations, using the vertex JOINTS_0/WEIGHTS_0, inverse bind matrix and animation curves. Ground slide flagged on all 8 walk/run/turn clips (24 clip instances). These are warnings, not automatic art decisions.
- **Real skinned visual atlas:** all 8 characters and 6 poses rendered using one constant candidate metric scale alongside the same 2.16 m doorway. Offline HTML selection, diagnostic values and desktop/mobile review.
- **Import bridge:** reproducible script to create editable Blender working files and a reference doorway in a Blender-equipped environment. Not executed or approved in CI.
- **Safety:** malformed profile guard, no per-frame height renormalization, legacy binary preservation tests, CI reproducibility checks, no auto promotion to production, saves and gameplay preserved.
- **Scope:** M2 remains unapproved, M3 formal models 0, canonical geography was not expanded.

See `docs/METRIC_RIG_CALIBRATION_V2.md`, `docs/QA_M2_PRE6.md`, and `docs/ROADMAP_AND_STATUS.md`.
