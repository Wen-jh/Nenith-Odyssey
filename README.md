# Nenith Odyssey

《全职猎人》非官方同人游戏原型。默认进入**鲸鱼岛 · 出发篇**，可以拜访米特、进出屋子、钓鱼并前往码头登船。潮见岛的战斗与探索由暂停菜单里的「进入旧岛沙盒」进入，使用独立存档。

## 启动试玩

在仓库根目录运行 `python3 build.py`，然后用浏览器打开生成的 `gmzh-tide-isle.html`。试玩内嵌资源，可离线打开。

| 操作 | 输入 |
| --- | --- |
| 移动 | WASD、方向键、触控摇杆，或点击地面寻路 |
| 奔跑 | 按住 Shift |
| 互动和钓鱼 | E 互动，F 抛竿或收线 |
| 导航 | M 地图、T 追踪、I 手记、Y 原作航图 |
| 暂停和切换场景 | H |

鲸鱼岛试玩使用小杰 V03 的十六方向图集和 46° 正交镜头。具体制作、已测范围和复现命令见[鲸鱼岛画面与步态](docs/WHALE_VISUAL_REBUILD.md)。

## 项目入口

| 路径 | 用途 |
| --- | --- |
| [src/](src/) 和 [data/](data/) | 游戏逻辑、地图、任务、资源和构建清单 |
| [art/whale_visuals/](art/whale_visuals/) | 当前鲸鱼岛播放的图集、脚底数据和场景资源 |
| [art/review_assets/](art/review_assets/) 和 [character/review_assets/](character/review_assets/) | Blender 源稿、GLB 候选、尺寸和审模材料 |
| [character/studio/](character/studio/) | 潮见岛模型与图集，以及可重建的角色审查台 |
| [tools/](tools/) 和 [test/](test/) | 构建、离线实验与自动回归 |
| [docs/](docs/) | 项目公约、设定、阶段状态和制作流程 |

当前资产、仍有依赖的实验稿、已经退役的模型与恢复方法见[资产与归档索引](docs/ASSET_INVENTORY.md)。正式美术与镜头验收状态见[项目进度](docs/ROADMAP_AND_STATUS.md)和[正式资产登记](data/foundation/production-assets-v2.json)。[历史版本记录](docs/changelog/)提供各版改动。

## 验证

```sh
python3 -m pip install "numpy>=2,<3" "pillow>=11,<13"
npm install
npm test
```

用 Playwright 和 Chromium 运行 `npm run test:browser:whale` 可复测桌面、手机竖屏和横屏。可以用 `python3 tools/build_whale_traversal.py` 单独生成根运动实验页，用 `python3 character/studio/make_preview.py` 生成旧岛角色审查台。

项目是非商业同人技术原型。《全职猎人》相关名称、角色与世界观归其权利人所有。
