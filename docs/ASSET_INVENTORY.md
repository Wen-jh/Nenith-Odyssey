# 资产与归档索引

| 资产 | 当前用途 |
| --- | --- |
| 小杰 V03 全身 GLB 和 Blender 源 | 鲸鱼岛移动图集的母版。用 [全身候选记录](GON_TRIPO_V03_FULL_BODY_CANDIDATE.md) 追溯输入和审模结果 |
| 米特、码头水手、村民和鲸鱼岛场景 | 角色和场景烘焙从 [审模目录](../art/review_assets/README.md) 取源。米特减面样板仍用于生成 NPC 变体 |
| 奇犽、酷拉皮卡、雷欧力和环境静态候选 | 后续制作输入，文件由 [审模清单](../art/review_assets/review-catalog.json) 指向 |
| 潮见岛旧角色和图集 | 旧岛沙盒、离线演练和兼容构建仍使用 `character/studio/output/`、`character/atlas*/` 中的模型或 WebP |
| 根运动、米制、绑定和脚底接触实验 | M2 回归读入 `character/rig_trials/`、`metric_trials/` 和 `contact_trials/`。各实验输入和测试见 [项目进度](ROADMAP_AND_STATUS.md) |
| 当前鲸鱼岛图集 | `art/whale_visuals/` 内的 WebP 和帧数据由离线游戏加载。重建方式见 [鲸鱼岛画面与步态](WHALE_VISUAL_REBUILD.md) |

## 退役稿

- 小杰早期人工头肩稿和临时全身拼接稿，包含 `gon-close-review`、`gon-full-review` 各自的 GLB、Blender 文件及全身拼接脚本。现行全身入口使用 V03。
- 小杰 V03 独立头部候选的 GLB 和 Blender 文件。保留 [头部审模九视图](../character/review_assets/gon/gon-tripo-v03-head-nine-view.png)、参考图和指标。这个头部作为独立研究留档。
- 旧岛生成的角色审查台、转台汇总、行走 GIF 和浏览器截图。审查台可用 `python3 character/studio/make_preview.py` 重建。截图脚本见 `character/studio/browser_smoke.py`、`test_preview_browser.py`。
- 早期 GitHub ZIP 上传指南和各历史版本试玩说明可在 [pre9 README](https://github.com/Wen-jh/Nenith-Odyssey/blob/08e232dc800fc8e2797a547b1bdea1ada61bb1a7/README.md) 对照。

退役稿保存在 [GitHub 的 pre9 源码快照](https://github.com/Wen-jh/Nenith-Odyssey/tree/08e232dc800fc8e2797a547b1bdea1ada61bb1a7)。例如，把旧头部 GLB 提取到 Git 忽略的输出目录。

```sh
mkdir -p captures/archived-models
git show 08e232dc800fc8e2797a547b1bdea1ada61bb1a7:character/review_assets/gon/gon-tripo-v03-head-review.glb > captures/archived-models/gon-v03-head-archive.glb
```
