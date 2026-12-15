# Latest: V2.0 Pre9 — playable Whale Island traversal integration (M2/M4 experimental)

**This is a gameplay milestone, not merely a QA dashboard.** The shared island collision + A* source was extracted from V1.26 without changing any of 156 audited historical routes. A new offline playable `tools/whale-traversal.html` combines the EXISTING island map and quest data with Gon’s real GLB-derived, cycle-safe root motion, heading-coupled movement, in-place turning, walk/run, wall blocking/sliding, click-to-path, keyboard/touch controls, moving camera, task interaction, fishing timing, departure, and a separate save namespace.

- Open `tools/whale-traversal.html` after unpacking the project; no server or internet needed.
- `npm run test:traversal` verifies the exact original route results, 8 experimental GLB actors, movement determinism, collision, 4 story gates, save isolation, and the generated standalone HTML.
- `npm run test:browser:traversal` exercises all stages in desktop, phone portrait and landscape Chromium.
- The original playable game `gmzh-tide-isle.html` now invokes the same shared navigation module. Its generated HTML hash **changes because of the code refactor**; it must be judged by actual game regressions, not by pretending the file is identical.
- **Still not approved:** the old art, GLB animation quality, camera metres, native Blender inspection, mobile device performance and original Hunter Exam map. The new lab has its own `nenith.m2.whale-traversal-lab.v1` save and does NOT write old Whale Island or legacy saves. This existing game map remains a gameplay adaptation, not official canon coordinates.

## How to play the new integrated slice

Move with **WASD / arrows**, hold **Shift** or select run, click map to auto-route, press **E** to interact. Follow the objective card through Mito → Swamp Master (reel when the water splashes) → Mito → dock worker → ship. Mobile direction buttons and action buttons are included. The route/collider is exactly the same as the legacy Whale Island map. Visit the original `gmzh-tide-isle.html` for the existing house interior and the original gameplay.

# V2.0 Pre8 - continuous root-motion playback (experimental)

An independent M2 player now consumes actual GLB Root sampler keyframes from eight contact-motion prototype rigs and accumulates completed-cycle translation without teleporting. **Open `tools/root-motion-player.html` offline** to play/pause, seek 12 cycles, adjust speed and inspect genuine skinned mesh snapshots for Gon and Killua. The original game is untouched. Run `npm run test:root-motion`, `npm run test:browser:root-motion`; see `docs/ROOT_MOTION_PLAYBACK_V2.md`. **M2 is not frozen, M3 production assets approved: 0.**

---

# V2.0 Pre7 · 实验性双腿 IK 脚底接触动作（新增）

已为 8 套米制候选 GLB 各追加行走/跑步/转身三段带真实骨骼轨道的脚底接触动作（共 24 段）；保留原始六段。相同真实蒙皮 QA 下旧版 24 个滑步风险，新实验 0 个阈值警告，但不代表经过 Blender 美术验收。新动作包含须由未来运行时提取的根运动，不得直接放进现有 2D 游戏。详情见 `docs/FOOT_CONTACT_IK_V2.md`；离线对照工具：`tools/contact-motion-review.html`。当前 M2 未冻结、M3 正式资源 0。


## V2.0 Pre6: fixed-scale GLB model trials and real mesh ground contacts

Current technical phase remains **M2 / NOT APPROVED**. Eight experimental metric-candidate GLBs in `character/metric_trials/` use **one fixed uniform scene scale** per character, rather than re-sizing every animation frame. They preserve legacy source meshes/bones/animations exactly. The measurements are based on game-side candidate height classes, not claimed official character heights. The new `tools/metric-rig-review.html` is a self-contained visual review of actual skinned poses (8 actors × 6 actions) against one reference doorway. `data/foundation/rig-metric-audit-v2.json` records 24 foot-slide warnings for walk/run/turn clips. No visual approval or Blender-native review occurred; production acceptance stays zero.

Run `npm run test:metric` and optional browser review `npm run test:browser:metric`. See `docs/METRIC_RIG_CALIBRATION_V2.md` and `CHANGELOG-2.0.0-pre6.md`.

## V2.0 pre5 · M2 rig animation feasibility (2026-12-15)

8 character rigs now have **separate M2 trial GLBs** with real `turn/interact/hurt` skeletal animation channels (six clips total per trial). The original GLBs/WebP and game remain unchanged; these are **unapproved rig experiments**, not final characters. Open `tools/rig-motion-lab.html` and inspect `docs/rig-motion-mesh-contact-sheet-v2.png`; run `npm run test:rig-trials` and `npm run test:browser:rigs`. Details: `docs/RIG_MOTION_TRIAL_V2.md`. M2 camera/scale sign-off remains pending; M3 approved models: 0.

> **当前最新：V2.0 pre4 / M2（未冻结）。** 新增 `tools/hud-occlusion.html`，可在 4 档俯角、3 种分辨率、2 种取景和 2 种 UI 状态之间检查投影物件裁切与旧鲸鱼岛 HUD 面板遮挡。`npm run test:camera` 包含 48 组新检查；`npm run test:browser:hud` 执行 Chromium 实测。未通过人工美术验收，不得进入正式资产批量生产。具体见 `docs/HUD_SAFE_ZONE_V2.md`。

# Nenith Odyssey V2.0 pre3 / Camera comparison under M2

**NEW:** Open [`tools/camera-matrix.html`](tools/camera-matrix.html) to compare 4 camera angles, 3 screen layouts and 2 framing choices. Machine-generated figures: [`docs/CAMERA_MATRIX_V2.md`](docs/CAMERA_MATRIX_V2.md). They expose mobile legibility risks **without approving or freezing art**. Run `npm run test:camera`; full QA: [`docs/QA_M2_PRE3.md`](docs/QA_M2_PRE3.md). For the one-ZIP GitHub workflow: [`UPLOAD_TO_GITHUB.md`](UPLOAD_TO_GITHUB.md).

---

# Nenith Odyssey | HUNTER x HUNTER Open-world Fan Game

**NEW · V2.0 pre2：资源标准门禁持续开发（不扩图）**。先打开 [`tools/asset-readiness.html`](tools/asset-readiness.html) 查看 8 套旧角色、缺少的动画和 5 类正式资产缺口。机器审计：`npm run test:assets`；总体进度：[`docs/ROADMAP_AND_STATUS.md`](docs/ROADMAP_AND_STATUS.md)；修改与质量报告：[`CHANGELOG-2.0.0-pre2.md`](CHANGELOG-2.0.0-pre2.md)。旧游戏仍可在原 `gmzh-tide-isle.html` 试玩，世界观/存档没有改变。M2/M3 仍未通过艺术验收。


**GitHub migration:** [Wen-jh/Nenith-Odyssey](https://github.com/Wen-jh/Nenith-Odyssey). The latest working project is the **V2.0 preproduction foundation**; M2 visual and camera acceptance is pending. The code, earlier story prototypes, tests and model sources are preserved. See [GitHub migration instructions](docs/GITHUB_MIGRATION.md) and run `npm run test:preproduction` before further changes. This project is an unofficial fan prototype; review IP permissions before any public release.

---

# HUNTER x HUNTER Game Prototype / V2.0 Foundation Preview

![Golden reference stage preview](docs/golden-scene-v2-desktop.png)

- Chinese persistent project charter: [docs/PROJECT_CHARTER_V2.md](docs/PROJECT_CHARTER_V2.md) (read at the beginning of every development session).

**Current phase: M2 scale, camera and art production rules (NOT FROZEN).** Do not extend the official Whale Island map until the Golden Scene art standard is reviewed. V1.26 remains a working prototype; existing stories, old maps and saves are retained. This milestone deliberately changes the development pipeline before further world production.

- **NEW: Open `tools/golden-scene.html`** to compare one orthographic camera at 35/45/55/60 degrees with door/human/tree/building scale, ground-grid and foot anchors. It is a **non-canon test lot**, not the finished game.
- **Existing playable:** open `gmzh-tide-isle.html`; the bundled gameplay HTML is byte-for-byte identical to v1.26 after the safe build refactor.
- **Rules & gate:** `docs/FOUNDATION_V2.md`, `docs/FOUNDATION_ADR_001.md`, `data/foundation/` and `tools/validate_foundation.py`.
- **Tests:** `npm run test:preproduction`; browser: `python3 test/browser_foundation.py`. M2/M3 human acceptance is **not** passed.
- **Character audit:** `docs/legacy-rig-audit-v2.json` - all 8 old models are prototype-only and lack some required clips.
- **Current design change:** `CHANGELOG-2.0.0-pre.md`.

---

# HUNTER×HUNTER · 原作优先开放世界原型 V1.26

![米特家室内场景 · 1280×720](docs/preview-whale-home-v1.26-desktop.png)

**本轮新增：鲸鱼岛「米特家」可进入室内场景与出发记事。** 在室外靠近米特家木门按 `E` 进入，沿房间木地板移动，查看旅行背包、餐桌热茶、旧相框（3 项可选记录）和面海的窗户，再从门口回到村庄。**主线不变**：米特的出发约定 → 沼泽之主 → 取得许可 → 港口登船。室内布局为明确标记的游戏化补充，非原作官方户型。

- **离线运行**：打开 `gmzh-tide-isle.html`；需要长期存档，建议固定在相同来源地址使用本地服务器 `python3 -m http.server 8000`。
- **室内操作**：`WASD` / 方向键 / 触控摇杆；点地寻路；`E` 查看；`T` 追踪门口；`I` 手记；`Y` 原作航图；`H` 暂停。房间内不开放念能力。
- **测试**：`python3 tools/validate_project.py && python3 build.py && node test/whale-island.cjs && python3 test/browser_whale_home.py`；完整浏览器回归另见 `CHANGELOG-1.26.md`。
- **新模块**：`src/whale-interior.js`，室内物件和碰撞数据位于 `data/whale-island-v1.25.json` 的 `interiors.mito_home`；存档键仍是 `gmzh.whale-island.v1`，旧数据可以直接恢复。
- **Git/Gitee**：本地完成版本提交后，按 `docs/GIT_PUSH_MASTER.md` 检查远端分支。远端网络如不可用，不视为已推送。
- **美术验收**：`docs/WHALE_HOME_ART_RULES_V1.26.md`；本版是首个室内**黄金参考候选场景**，投影标准尚未冻结。

---

# HUNTER×HUNTER · 原作优先开放世界原型 V1.25

**可玩内容：鲸鱼岛出发篇。** 默认进入鲸鱼岛：与米特对话 → 沿林间小路前往沼泽 → 在咬钩窗口按 `F` 钓到沼泽之主 → 回家取得许可 → 港口登船完成本章。本章包含独立的寻路、地图、环境和存档；**尚未制作海上旅程或猎人考试正式地图**。

- **立即试玩：** 双击 `gmzh-tide-isle.html`，无需联网。稳定的存档建议使用 `python3 -m http.server 8000` 并固定同一网址。
- **鲸鱼岛操作：** WASD/方向键或触控摇杆移动；点地面寻路；`E` 与 NPC 互动；沼泽按 `F` 抛竿／收线；`T` 追踪目标；`M` 地图；`I` 手记；`Y` 原作航图；`H` 暂停／切换旧岛。
- **原作资料边界：** 原作地点与出发条件来自参考资料；场景的具体房屋位置、道路、村民和小游戏属于明确标注的游戏化补全，并非官方地理数据。鲸鱼岛之后的 10 个原作地点仍是档案入口，未被虚报为可玩地图。
- **旧版内容：** 潮见岛原地图、战斗、救援与调查任务仍在，从鲸鱼岛暂停菜单选择「进入旧岛沙盒」。它是非原作技术演示区，独立保存，不作为正史地理。
- **数据/设计：** `data/whale-island-v1.25.json`、`data/canon-world-v1.24.json`、`docs/CANON_FIRST_MASTER_V1.24.md`。任务实现位于 `src/whale-island.js`，构建入口 `build.py`。
- **自测：** `python3 tools/validate_project.py && python3 build.py && node test/whale-island.cjs && python3 test/browser_whale.py`。旧版栅格测试需安装 `@napi-rs/canvas`（`npm install`）。完整结果与限制见 `docs/QA_V1.25.md`。
- **Git / Gitee：** 若需要将本版作为全新 `master`，阅读 `docs/GIT_PUSH_MASTER.md`，或在核对远端后运行 `bash tools/push_gitee_master.sh`。可以使用交付的 Git bundle 还原本地提交；本环境未成功连接 Gitee，因此不声称远端已推送。

本项目为非官方、非商业同人技术原型。《HUNTER×HUNTER》相关名称、角色和世界观归其权利人所有；公开发行前应自行评估并获得必要授权。

---

# 潮见岛 · V1.23 猎人式开放世界调查版

**可以直接玩：** 打开 [`gmzh-tide-isle.html`](gmzh-tide-isle.html)。本版在 V1.22 的完整地图、原任务、角色骨骼和念兽战斗之上，新增八区域调查、16 条现场观察、`G` 凝 / `Z` 绝的现场条件、六势力信任、确定性天气与潮汐、可保存的报告分流。

**第一步：按 `U` 查看「猎人调查档案」。** 根据提示靠近现场后按 `F` 归档。记录至少 5 条且包含实物事实与口述，就能选择提交港务公所或林野守护者。按 `I` 打开旧手记，原有故事任务照常进行。时间/天气目前属于视觉与档案原型，不会改变道路通行或怪物刷新。

**游戏定调：** 面向非官方《全职猎人》同人开放区域 RPG，不盲目照搬战斗刷怪体系；强调自由探索、念能力调查、环境生态、知识驱动进展和交涉后果。详细设计、原作/原创边界、五款参考作品和严格美术准入状态见 [`docs/MASTER_DESIGN_V1.23.md`](docs/MASTER_DESIGN_V1.23.md)。

**目录：** `src/` 游戏代码；`data/` 八区域数据和设计规则；`character/` GLB、WebP 与制作脚本；`test/` 回归；`tools/` 生成、检查工具；`docs/` 设计圣经与 Git 导入说明。

**本地构建 / 检查**（需要 Python 3；可选 Node.js 测试依赖）

```bash
python3 tools/validate_project.py
python3 build.py
node test/world-director.cjs
node test/boot.cjs
node test/run.cjs routes
```

如需安装完整测试依赖，可执行 `npm install`，随后运行 `npm test`。从 ZIP 中还原工程时不需要联网即可打开随包的离线 HTML。

**质量边界：** 黄金参考场景、统一投影最终数值、NPC 真正日程、生态 AI、灯塔终幕、手机真机性能和新原生 `.blend` 文件尚未验收/制作；不能把预研数据误认为已实现。设计中的 `60°` 镜头仍是待测试候选。参见 [`docs/QA_V1.23.md`](docs/QA_V1.23.md)。

---

# 潮见岛 · V1.22 三维骨骼动画上线

**新增：八名角色的可编辑 GLB 骨骼模型，统一 17 关节、3 段动作、8 方向图集，已接入离线游戏的野外探索。** 详细使用说明、验收、已知限制见 [`CHANGELOG-1.22.md`](CHANGELOG-1.22.md)。

快速试玩：直接打开 `gmzh-tide-isle.html`。动作预览：打开 `character/studio/output/character-studio-preview.html`。Blender 批量导入请看 `character/studio/blender_import.py`。

---

# 潮见岛 · 晴帆港人物重构 1.21

一张连续行走的原创岛屿地图。以固定俯视镜头、分层二维绘制和遮挡排序验证 2.5D 探索体验。出战猎人和小狐从晴帆港出发，调查磨坊西桥的白鹿失踪案。可直接游玩，也可以把这个目录作为独立模块放进已有项目。

## 这一版怎样看动作

野外探索默认使用统一的二维角色模型：四位猎人都采用更紧凑的头身比例、可读的四肢与同一脚底锚点，晴帆港的 NPC、接货人、陪行队伍也已重新校准尺寸。Blender 蒙皮样板留在源码资产中，不参与正式构建；避免 30 MB 以上旧图集导致首次加载和解码卡顿。按住 D 跑动，松开收步；跑动时从 D 换成 W 可看到 90° 换向。按 B 进入演练，按 P 切换原速、0.5 倍和 0.25 倍速，再按 K 体验「猜猜拳 · 石头」，蓄力中再次按 K 变为「剪刀」，按 L 施放「布」。正式版仅使用统一二维角色，不加载蒙皮图集。旧版样板需要开发者执行 `python3 build.py --legacy-atlas` 构建对照版；普通玩家无需下载安装旧资源。

样板包含站姿、跑步、按当前步相收步、转身、四段普攻和猜猜拳三式。按住 J 可依次打出左拳、右拳、左上挑和右重拳。第三拳收势后可接强化猜猜拳。疾行会从当前动作接入低身跨步，移动中沿用当前支撑脚起步。非默认旅装、其他猎人和普通探索行动统一使用新的野外角色绘制；近景演练继续保留原有关节驱动的战斗动作。跑步动画按实际位移采样。石头命中时在拳头挂点播放冲击，剪刀从当前蓄力姿势变招，念刃从指尖伸出，布在出掌帧发射念弹。四分之一速演练使用同一技能时钟。

## 从晴帆港直接试打

双击 `gmzh-tide-isle.html` 打开游戏。离开战斗、收招完毕后，点左上角「念兽图鉴」或按 V。用左右键选择对手，回车进入强化对练。点「前往」或按 T 会从当前地点沿路走向岛上的正式试炼。V 或 Esc 可退出对练。对练中可以用数字键 1 至 4 或点左上头像换人。

| 念兽 | 地标 | 野外体力 | 如何避开 |
| --- | --- | ---: | --- |
| 双尾星狐 | 落星遗迹 | 140 | 等红圈锁定，离开圆形落点 |
| 丹枫隼 | 赤枫台地 | 168 | 垂直于红色长带移动，或用奇犽的落雷打断 |
| 鸣晶玄龟 | 回声石阵 | 192 | 靠近龟壳进入内圈，或跑出外圈 |

野外胜利会记录进度。集齐三场胜利可得金麦旅装，返回同一地点不会重领。野外体力耗尽会跪倒，随后在最近的已发现安全地标恢复。

对练中念兽体力为野外的三倍，猎人满体力、满念量入场。小杰穿默认旅装时，按住方向键再按 Shift 或点「疾」即可看新闪避。红色预警快要结算时疾行，并在疾行中按 K，可提前输入强化石头。即使已完成岛上试炼，也能反复对练。退出时保留所选猎人，恢复原来的位置、体力、念量、任务与收集状态。对练会停止原有寻路，不发奖励，也不会写入岛上胜场。

## 打出强化追击

长按 J 或触屏的「击」。每次普攻命中会点亮一格，每次续击的限时为 1.55 秒。点亮三格后按 K 或 L，能提前接上专属能力。站在危险范围内，在攻击落下前的最后 0.18 秒按 Shift 或点「疾」，精准闪避也会直接点亮三格。受伤、换人或超时会清空蓄念。

强化时技能少消耗 10 点念量，起手时间缩短 30%，伤害乘 1.25 后取整。治疗保留原有回复上限。以小杰为例，前三拳每次 22 点，接石头可打出 135 点，总计 201 点。强化石头可在起手后约 0.48 秒内再次按 K 变为剪刀，普通石头的变招窗口为 0.62 秒。命中后无法再次变招。

## 近景演练

打开随包的 `gmzh-tide-isle.html`。点左上「念能力演练」或按 B 可以放大查看动作。按数字键 1 至 4 或点顶部头像切换。演练期间念兽原地防守，体力从 62 开始，方便试治疗。切换猎人时会重置演练状态，按 B 或退出按钮恢复入场时的岛上位置、任务、体力和念量，保留选定的猎人。演练不会掉落物品或清除试炼。

| 选人 | J 普攻 | K | L |
| --- | --- | --- | --- |
| 1 小杰 | 四连拳 | 猜猜拳 · 石头，起手后 0.62 秒内再按一次变剪刀 | 猜猜拳 · 布 |
| 2 奇犽 | 疾爪 | 神速 · 电光石火，向前突进 | 落雷，打断蓄力 |
| 3 酷拉皮卡 | 链击 | 导向之链，链球击打 | 治愈之链，回复最多 38 点体力 |
| 4 雷欧力 | 直拳 | 远隔拳，拳劲从目标脚下出现 | 脉冲探查，标记持续 4.5 秒，后续伤害提高 35% |

普通念兽不适用中指束缚链。选择酷拉皮卡后，按 M 打开地图，再按 K 让链球定位最近的未领取藏印。回车或点「前往此处」，抵达后按 G。手动选择其他地标会取消定位。

## 连续探索

打开 `gmzh-tide-isle.html`，支持鼠标、键盘及触控。游戏不需要联网。若浏览器对本地文件的存储有限制，暂停页会显示无法存档。要稳定使用同一份进度，可在本目录运行 `python3 -m http.server 8000`，打开 `http://localhost:8000/gmzh-tide-isle.html`，后续继续使用同一地址与浏览器。

- 在晴帆港按 R 向澄接委托，按 T 或点左上角委托前往磨坊西桥。再按一次 T 可以停止寻路。
- 用「凝」查看桥铃，或调查车辙并向麦婆婆打听。按 I 打开手记，查看已收集的证据。
- 查到篷车后自行选择如何处理，回港向澄交付。首次交付可领取「白鹿之约」并解锁靛蓝旅装。正在进行的旧版白鹿委托可继续原流程。
- 结案后，从手记选择「前往回访」。两种结局分别接到驿站的过秤副联和用「凝」查验的青蜡。与卸货台的三张货签比对后，去货签所指的地点取得物证。
- 把物证带回晴帆港交给澄。芦行凭单打开中栈桥跟踪，靠「绝」跟上接货人并保持距离。蜡印压模打开东栈桥验灯，用「凝」查连亮两次的灯，等暗下来再用「绝」拆线。
- 港务案结案后可找澄报名猎人考试预选。按 I 打开「预选考试手记」。辨痕线去风铃坡用「凝」查石碑。守约线从系铃柱起步，保持「绝」、经过中途旗再取印。两条线任选其一，带考印回港交卷。
- 通过预选后，从「猎人考试手记」前往出港北路报到。到东路领签处选「原封直送」或「北路换封」。直送要在 6 秒内沿东南小路到南桥西桥头交签，可重试。换封要先去北路换封台验印，无时限。名册会记下两场各自的路线。
- 通过南桥送签后，从手记前往回声石阵西坪。调查听石牌，再到阵心开始。三道震波落下时都要避开红区，始终留在金线内。可以先在听石牌旁用「凝」查出震波顺序。踩中或出界可以回阵心重试，刷新会保留勘察和已通过的成绩。
- 通过听石过阵后，从手记前往白桦驿站的双印坪。在号旗旁和阿禾约位，自己踩青印。第二组要保持「绝」直至验记。两组通过后向南去验门交卷，再回晴帆港北路考务牌领照。
- 猎人执照开放持照委托。第一单在协会告示领取，到苔光林调查倒挂的路签。可以当场扶正，也可以先用「凝」取证，再封存假签。回协会交付后，手记保留处置方式，岔口会保留结果。
- 路签结案后，从「持照委托」继续回访。扶正路签的玩家跟榆回巡北道，核对两处标记；封存假签的玩家去琥珀市集旋转拓片、比对三个刻槽。两种线索都指向旧便道。实地核对料账和地桩后，回协会提交复查，现场会张贴停用公告。
- 便道复查归档后，从「持照委托」前往北道找榆。用「凝」确认苔阶哪一侧能承重，调查土路车辙，再找榆交付。两个发现可以按任意顺序记入存档。
- 勘测归档后，再找榆选择护送。苔阶线先把随身药箱送到医棚，整车补给留在坡脚。土路线随车送齐三类物资。队伍走远前会停下，靠近就会继续。过了中途验点可以从验点读档，在终点向医师交接。
- 随车送齐物资后，北道医棚立即成为休整点。苔阶送药后可以在急救牌旁找棠，额外跑一趟把棉布和药瓶带回来。开放后可在急救牌休整，野外力竭时，如果医棚比其他安全地标近，会在医棚醒来。
- 持照委托手记的「追踪救援」可带你去医棚求援单。辨认拖痕、找到岚，再按约定灯号调来担架队。担架队沿主路去接岚，也可在医棚等他们。队伍送回伤员后才能交接，接到伤员时会保存进度。
- 岚也能沿南坡扶行。包扎后，从救援手记前往查验安全绳，用「凝」看清锚点，再回岚身边出发。保持在他附近，过避风木桩会自动保存。回执会记录他是由担架送回，还是沿南坡步行回来。
- 救援归档后，从手记前往石台复检灯号。用「凝」检查遮片，校正后到主路岔口看完三次亮灭，选择读数，再回医棚登记。可以重看灯号。医棚会保留原救援回执和复检结果。
- 信标复检归档后，可以去医棚东边的值夜桌接「雾班交接」。到主路查验路面，在南坡用「凝」查看绳桩，再回值夜桌选择挂牌绕行或带楔钉加固。做完现场处置后回值夜桌登记。
- 处置登记后，可到潭边陪川试走。跟在他身边，到绕行牌或新绳桩旁共同确认。南坡试拉要保持「绝」。通过中途验点会保存进度，最后回值夜桌登记。
- 镜湖西岸、雾松祠、望潮灯塔附近有藏印。在落星遗迹、赤枫台地、回声石阵挑战念兽。找到所有藏印和完成所有试炼可分别解锁朱红和金麦旅装。

| 控制 | 功能 |
| --- | --- |
| WASD、方向键、触屏左下摇杆 | 连续移动 |
| 点地面或旅人 | 寻路到附近 |
| M、Q 或右上角小地图 | 选择地标，确认前往 |
| G、Z | 凝与绝，互斥 |
| J、K、L | 长按 J 普攻连击，K 与 L 施放专属技能 |
| 1 至 4、B | 选择出战猎人，非战斗时进入或退出近景演练 |
| P | 演练中循环切换慢放倍率 |
| O | 正式版提示旧蒙皮已归档（开发构建中可切换） |
| V | 打开念兽图鉴，或退出对练 |
| Shift 或空格 | 疾行避开红圈 |
| R、E | 调查、交谈 |
| I | 手记、旅装和进度 |
| Esc、H | 暂停、音效、视距、重开 |

## 工程结构

| 文件 | 内容 |
| --- | --- |
| src/island.js | 海岸、湖、双河、桥、道路、地标、建筑、植被种子 |
| src/navigation.js | 可通行格、带路面偏好的 A*、路径平滑、线段穿格检测 |
| src/terrain.js | 地表绘制、距离场着色、地块缓存、空间分桶 |
| src/artwork.js、src/actors.js | 景物、原有 NPC 与动物基础绘制 |
| src/field-characters.js | 四名猎人的紧凑野外角色、落脚动作和 NPC 统一缩放 |
| src/hunters.js、src/party-ui.js | 角色外观、关节动作、切换与演练界面 |
| character/gon.blend、src/gon.js | 小杰样板的蒙皮、动作和 Canvas 图集播放 |
| src/nen.js、src/effects.js | 招式时序、连击与伤害、近景演练、角色特效 |
| src/trials.js、src/spirits.js、src/bestiary.js | 对练与野外试炼、预警判定、念兽绘制、图鉴和结算 |
| src/deer-case.js | 白鹿案的线索、两种结局和旧档迁移 |
| src/deer-freight.js | 驿站货签比对与查验记录 |
| src/harbor-case.js | 港务公告、码头跟踪与放行灯查验 |
| src/game.js | 移动、跟随、任务、试炼、存档、音效 |
| src/render.js | 摄像机、深度排序、遮挡淡出、战斗及探索特效 |
| src/shell.html、src/style.css、src/ui.js | 单页容器、交互、地图、手记和触控 |
| build.py | 使用 Python 标准库生成离线 HTML |

世界范围为 1440 × 960 个逻辑单位，含四周的海面。在默认设计坐标下 1 个单位对应 10 像素。HUD 距离是游戏中的直线距离，路线实际长度会因障碍增加。大地图使用同一份地形和道路数据。桥梁是实体可行走的桥面。移动过程没有场景切换、坐标跳转或跨区传送。体力归零时会在已发现的安全地标恢复。可见地面按 32 × 32 单位绘制，最多保留 68 块缓存。全岛碰撞、寻路数组和静态对象索引常驻内存。

存档键仍为 `gmzh.tide-isle.v1`（本次不改变存档结构）。兼容上一版潮见岛数据，缺少出战猎人编号时默认选择小杰。浏览器对不同本地文件可能分配不同存储区，延续进度请保留原地址和浏览器。刷新后清除临时寻路、战斗和潜行状态。旅装改变外观。音效默认关闭。同一时间只能控制一名猎人，四人共用旅程、体力和念量，技能各自冷却。旧章节的三维冒险存档、联机和后端均未接入。

## 角色资产

在 Blender 4.3 中打开 `character/gon.blend`，用动作编辑器选 `Run`、`Brake 1` 至 `Brake 8`、`Pivot` 、`Rock`、`Paper`、`Scissors` 、`Jab 1` 至 `4` 或 `Dodge`。`Scissors from Rock 1` 至 `10` 是不同蓄力时机的变招动作。网格有身体蒙皮权重、骨架和单独蒙皮的右手手指。运行时从 24 个摄影视角中选取画面和随帧挂点。

用于调试与再现的模型在 `character/model.py`，姿势和路径在 `character/motion.py`。重新生成当前代码版本的 Blender 资产和图集时，在本目录运行 `blender -b -t 4 --python-exit-code 1 --python character/bake.py`。需要 Blender Python 中的 Pillow、NumPy 和可用的 C++ 编译器。重跑命令会覆盖导出的 Blender 文件和图集。只改普攻或闪避时，在命令末尾分别加 `-- --jabs-only` 或 `-- --dodge-only`。正式试玩和默认网页打包不包含这些图集。只有在执行 `python3 build.py --legacy-atlas` 后，才会生成更大的 `gmzh-tide-isle-legacy.html` 供原动画技术对照；该大包不作为普通用户的推荐试玩文件。若在 Blender 内编辑动作，先保存场景，再运行 `blender -b character/gon.blend -t 4 --python-exit-code 1 --python character/bake.py -- --from-blend`，从动作编辑器的时间线重新烘焙图集。

猎人世界的地理参考采用 [MEOOGO 世界观](https://meoogo.com/worldview/info/0255dc209a6b90f0)。样板的近身石头动作参考日本电视台第 [65 话](https://www.ntv.co.jp/hunterhunter/story/065.html) 和第 [89 话](https://www.ntv.co.jp/hunterhunter/story/089.html) 对猜猜拳与手部聚念的说明。

## 构建和测试

解压后无需安装依赖就能运行 HTML。只重建轻量 HTML 时，在本目录执行 `python3 build.py`，不打包旧版蒙皮图集。测试另需 Node.js、npm 和本机可用的中文字体。

```sh
npm install
npm test
npm run capture
```

- `test/field-characters.js` 检查四位猎人的八方向连续步相、支撑脚与 NPC 尺寸区间。
- `test/gon.cjs` 检查可选样板图集、支撑脚、转向、收步、三式战斗时序、变招衔接和手部挂点。
- `test/motion.js` 检查步态、骨长、足底停留、挥拳接技、举手和触地。单独运行用 `node test/run.cjs motion`。
- `test/skin.js` 检查八个朝向的跑步、出招、受击和倒地中，轮廓是否覆盖膝肘。单独运行用 `node test/run.cjs skin`。
- `test/browser.cjs` 是可选的本地 Chromium 测试。安装 Playwright 与 Chromium 后运行 `node test/browser.cjs`，可通过环境变量 CHROME_BIN 指定浏览器路径。
- `test/motion-reel.cjs` 从新旧两份 HTML 提取角色绘制和模拟代码。文件首行给出了 FFmpeg 导出命令。
- `test/boot.cjs` 在 Node VM 内运行打包后的脚本，使用轻量的事件和本地存储替身。
- `test/geometry.js` 检查桥头、河面、道路、角色及建筑占地，并核对所有地标对的路线。
- `test/journey.js` 端到端模拟委托、过桥、探索、藏印、战斗与读档。
- `test/routes.js` 按每秒 60 步模拟地标间的所有有向路线，检查主角与小狐的每步落点。
- `test/controls.js` 检查不同画布尺寸下的控制区、触控逻辑、技能、换装和暂停恢复。
- `test/combat.js` 验证变招、击中时间、打断、标记、障碍物、换人、演练隔离以及导向链的三处地图定位。
- `test/trials.js` 验证八向动作、连招窗口、闪避、三种预警边缘、受击、倒地、结算、读档和 24 场战斗。
- `test/capture.cjs` 读取打包后的游戏脚本，用同一份逻辑和绘制函数生成旅程画面。输出位于 `captures`。复现无声视频需要 FFmpeg。

```sh
node test/capture.cjs --poses
node test/capture.cjs --proof
node test/capture.cjs --duels --video | ffmpeg -f rawvideo -pix_fmt rgba -s 1280x720 -framerate 24 -i - -c:v libx264 -preset veryfast -crf 18 -pix_fmt yuv420p -movflags +faststart gmzh-trials-demo.mp4
```

默认测试在离线 Canvas 中执行。浏览器检查单独运行，触摸事件使用模拟视窗。尚未实测手机帧率和音频。

## 接回已有仓库

完整源码包包含此独立目录，解压后即可运行。本次增量补丁以用户上传的 `gmzh-feature-tide-motion.zip` 为基线生成，应用前应确认仓库的对应文件与上传版本一致（不能假定远端分支 HEAD 未改变）。在仓库根目录执行以下命令。

```sh
git apply --check gmzh-v1.21-refactor.patch
git apply gmzh-v1.21-refactor.patch
python3 tide-isle/build.py
```

构建输出为 `tide-isle/gmzh-tide-isle.html`。要延续浏览器中的既有存档，先备份旧文件，再让新 HTML 沿用原文件路径和文件名，或在原本的站点地址更新。不同浏览器对本地文件的存储规则可能不同。

## 设定与改编

四名猎人的外观与专属能力沿用随项目提供的源码和原有素材。本轮的三只念兽、地点、招式数值和强化追击规则为潮见岛的原创游戏设计。本版保留单人出战和切换机制，尚无大陆间旅行。

## 1.21 美术与存档兼容说明

野外角色画法从 3D 烘焙帧切换成共享的 Canvas 2D 纸偶，消除细长手脚的视觉问题。大地图仍是按 32×32 单位绘制、统一世界坐标的连续地形；这次不重写已验证的地形和任务数据。正式版使用新的二维野外角色，不打包旧 atlas；可选开发构建保存旧蒙皮验证能力。

恢复旧存档不需要迁移；旧任务和地标坐标保持不变。**需要在相同浏览器和同一文件路径/站点地址运行**，不同文件地址下浏览器可能看不到原 localStorage。源代码压缩包不包括原始 GBA ROM 文件，原有 ROM 如需使用请从旧项目原位复制。


## V1.25.1 鲸鱼岛视觉回归修复

请见 `CHANGELOG-1.25.1.md`、`docs/UI_CONSISTENCY.md`。新版保留 V1.25 的地图、任务和存档状态，并恢复头像、圆形小地图、主线 HUD 等统一视觉组件。新增 UI 回归测试 `python3 test/browser_whale_ui.py`。
