# Nenith Odyssey / V2.0 M2 resource audit

> Automatically generated. This is an inventory, **not** an art-quality sign-off.

## Resource status

| Check | Actual state |
|---|---|
| Existing GLB / WebP / turntable previews | 8 / 8 / 8 |
| Models with all 6 target clips | 0 / 8 |
| Per-character editable .blend sources verified | 0 / 8 |
| Verified old-model-unit to metre mapping | 0 / 8 |
| Approved M3 assets | 0 |
| Planned M3 categories | 5 |
| Structural file errors | 0 |

## GLB structural diagnostics

Raw POSITION-Z data below is measured in **unverified model authoring units**. It is not a Blender height or a world-space human height.

| Model | Bones | Available | Missing | Raw Z extent (art units) | Status |
|---|---:|---|---|---:|---|
| LEGACY_GON | 17 | idle, walk, run | hurt, interact, turn | 3.176 | PROTOTYPE_ONLY |
| LEGACY_KILLUA | 17 | idle, walk, run | hurt, interact, turn | 3.076 | PROTOTYPE_ONLY |
| LEGACY_KURAPIKA | 17 | idle, walk, run | hurt, interact, turn | 3.104 | PROTOTYPE_ONLY |
| LEGACY_LEORIO | 17 | idle, walk, run | hurt, interact, turn | 3.069 | PROTOTYPE_ONLY |
| LEGACY_RESIDENT | 17 | idle, walk, run | hurt, interact, turn | 3.104 | PROTOTYPE_ONLY |
| LEGACY_COURIER | 17 | idle, walk, run | hurt, interact, turn | 3.104 | PROTOTYPE_ONLY |
| LEGACY_WALKER | 17 | idle, walk, run | hurt, interact, turn | 3.069 | PROTOTYPE_ONLY |
| LEGACY_STRETCHER | 17 | idle, walk, run | hurt, interact, turn | 3.104 | PROTOTYPE_ONLY |

## Planned production slots (not released)

| ID | Category | State | Mandatory evidence |
|---|---|---|---|
| PROD_GON_WHALE | character | PLANNED_BLOCKED_BY_M2 | source_blend, metric_scale, rig, six_clips, canon_reference, visual_qa |
| PROD_WHALE_NPC | npc | PLANNED_BLOCKED_BY_M2 | source_blend, metric_scale, rig, six_clips, visual_qa |
| PROD_WHALE_HOUSE | building | PLANNED_BLOCKED_BY_M2 | source_blend, metric_scale, single_camera, door_clearance, visual_qa |
| PROD_WHALE_COAST | terrain | PLANNED_BLOCKED_BY_M2 | editable_source, metric_grid, seam_checks, visual_qa |
| PROD_WHALE_PROP | prop | PLANNED_BLOCKED_BY_M2 | editable_source, metric_scale, ground_pivot, visual_qa |

## Blockers before beginning production

1. M2 camera/elevation and human-scale candidate await visual acceptance.
2. No verified mapping from old GLB authoring units to metres.
3. All eight old rigs lack required turn/interact/hurt clips.
4. No per-character editable .blend source verified for the eight studio GLBs.
5. No production character, NPC, building, terrain or prop approved.

## Repeatable commands

```bash
python3 tools/audit_asset_pipeline.py --check
python3 tools/validate_foundation.py --gate M2  # expected BLOCKED until art approval
python3 tools/validate_foundation.py --gate M3  # expected BLOCKED until production QA
```

Do not multiply model vertices by a guessed scale, rename proxy files to production, or count structural GLB inspection as manual visual approval.
