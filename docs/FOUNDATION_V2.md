# GMZH V2 / PREPRODUCTION FOUNDATION (M2)

## Decision

Stop expanding playable geography until a *single* metric art/camera profile is accepted. Whale Island v1.26 is preserved as a functional vertical-slice prototype, not an accepted production map. Tide Isle remains a non-canon isolated sandbox. This milestone changes the development **system**, not the story, map or the players' saves.

The noncommercial HUNTER x HUNTER fan prototype uses the canonical information hierarchy established in `docs/CANON_FIRST_MASTER_V1.24.md`. The calibration scene is explicitly generic gameplay-infill (`G`); it is *not* a canonical Whale Island building, cast depiction or geographical claim.

## Engineering baseline verified

- Existing built `gmzh-tide-isle.html` remains **byte-identical** after refactoring `build.py` (sha256 `abd5e5afc9aa4ae90146e53e17a82d5674da93c10aa4c1796f0943fbd7f76d1a`).
- The runtime's source order is now `data/foundation/build-modules-v2.json`; groups identify legacy exploration, canon/world services, Whale Island prototype and legacy UI. This is a manifest refactor, **not** yet a migration to an ECS or modern JS module loader.
- The two existing save keys (`gmzh.whale-island.v1` and `gmzh.tide-isle.v1`) are unchanged. Do not infer a metre conversion from either legacy coordinate system.
- `data/art-rules-v1.0.json` is **historical, proposed**; it is not an authority for new production dimensions. The V2 candidate is independent.

## Four distinct layers: never mix them

1. **Canon**: researched manga/official source facts and chronology. No fabricated world-map coordinates.
2. **Game infill**: paths, generic inhabitants and interior positions needed for gameplay, explicitly labelled G.
3. **Reference prototypes**: metric proxy figures, doors, structures and tests; no unreviewed art considered production-ready.
4. **Approved production assets**: editable source, exported runtime asset, provenance, dimensions, animations, QA evidence and explicit visual approval.

## M2 candidate (NOT FROZEN)

| Metric item | Proposed reference | Status |
|---|---|---|
| 3D basis | world X/Y on horizontal plane, Z up | Candidate |
| Unit | 1 world unit = 1 metre | Candidate, NEW scene only |
| Camera | single orthographic, azimuth 45 degrees | Candidate |
| Trial elevations | 35, 45, 55, 60 degrees | Under visual review |
| Initial elevation | 45 degrees | Starting trial, not approved |
| Adult / adolescent / child | 1.72 / 1.47 / 1.18 m | Reference proxies only |
| Clear door | 2.16 m tall, 0.94 m wide | Relative scale reference |
| Minimum door clearance | 1.18 x adult standing height | Machine-checked |
| Ground anchor | real foot contact | Machine-checked |
| Sorting | projected ground contact depth | Under art review |
| Building, vegetation, props | shared camera and metres | Machine-checked |
| Required QA viewports | 1280x720, 390x844, 844x390 | Browser validated |

The actual camera angle and dimensions shall only become authoritative after **comparing the four camera trials visually**, checking a canonical character silhouette in source references, examining the building doorway and movement on real devices, and recording approval in `data/foundation/acceptance-v2.json`. Do not change that file merely to make a gate pass.

## Golden reference laboratory

Open `tools/golden-scene.html` in a modern browser; no network or Blender is required. This is the *only* currently validated V2 calibration visualization. Its renderer reads the same data as the validators:

- `data/foundation/standards-v2.json`: candidates, physical units, camera/profile, QA thresholds.
- `data/foundation/golden-scene-v2.json`: nine placed reference objects with 3D positions.
- `data/foundation/assets-v2.json`: nine non-production proxy records, no invented Blender files.
- `src/foundation/geometry.js`: shared pure orthographic projection; also runs under Node.
- `tools/foundation/`: the HTML, CSS and Canvas renderer source.
- `tools/build_golden_scene.py`: deterministic self-contained offline HTML generator.

The scene contains a 1-metre grid, a building and attached doorway, three body sizes, tree, crate, fence and lamp. The world is rendered through *one* projection formula; changing camera pitch moves all assets together. Toggle contact anchors and height markers to inspect rather than guess.

## Blocked acceptance gates

Use `python3 tools/validate_foundation.py` for machine correctness. It must pass while the art remains *unfrozen*. Use `python3 tools/validate_foundation.py --gate M2` to ask whether M2 can be frozen: it intentionally **fails** until a reviewer approves visual evidence, candidate camera and physical standards. `--gate M3` additionally requires actual production files and reviewer evidence for at least a character, NPC, building, terrain and prop. These checks shall not be bypassed by adding model IDs.

`python3 tools/audit_legacy_rigs.py` checks old GLB structure without promotion. Eight models currently contain the expected 17 joints and idle/walk/run; **none** contain turn/interact/hurt, and no art, rig weights, IK, scale or silhouette review has been approved. Their runtime WebP sheets are prototype/compatibility assets.

## Safe upgrade sequence

1. Human review of pitch-angle comparison, dimension markers, overlaps and mobile crops, with reference screenshots.
2. Choose and record an approved projection (or revise candidate values); complete Golden Scene visual acceptance.
3. Create one production-quality canonical-era adolescent model, adult NPC, building, tree and prop under an approved art profile. Keep source `.blend` and exported `.glb` or WebP; verify joints and action coverage, model/door dimensions, texture and rendering quality. Do not invent art source files.
4. Adapt a **tiny** Whale Island playable blockout to metres using an explicit coordinate migration and a reversible mapping. Maintain v1.26 progress in the old save namespace until migration is validated.
5. Add collision, pathfinding, interior/exterior, HUD, save and phone testing to the approved art scene. Compare with the existing legacy prototype before any wider island production.
6. Only after M2/M3/M4 approval build additional map sections or story regions.

## Commands

```sh
python3 tools/validate_foundation.py
python3 test/foundation/validators.py
node test/foundation/projection.cjs
python3 build.py
python3 test/browser_foundation.py
python3 tools/audit_legacy_rigs.py
python3 tools/validate_foundation.py --gate M2   # expected BLOCKED now
```

Rendering screenshots in the current restricted Chromium environment uses `page.set_content()` because navigation to `file://` and localhost is blocked by browser administrator policy. This is a test infrastructure limitation, not a game networking dependency.

## V2.0 pre2 / 生产资源准入审计（2026-12-15）

M2 新增 `tools/audit_asset_pipeline.py` 及 `data/foundation/asset-pipeline-v2.json`，对 8 组历史 GLB/WebP 进行真实二进制检查。生成文件：`docs/asset-gap-report-v2.json`、`docs/ASSET_GAPS_V2.md`、`tools/asset-readiness.html`。`--check` 模式必须与已提交的报告完全匹配，否则 CI 拒绝（请先运行 `--write` 并审查改动）。

资源通过 GLB 结构检查，并不意味着通过尺寸、骨骼动作或版权出处验收；原始 POSITION 范围属于旧模型美术单位，不是米。正式生产需要统一的投影与尺寸审定、可编辑源文件、6 基础动作及视觉验收。当前 `M2`/`M3` 门禁仍然关闭。

操作：`npm run test:assets`、`npm run test:browser:assets`（后者需要本机 Playwright + Chromium）。状态总表：`docs/ROADMAP_AND_STATUS.md`。
