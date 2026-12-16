# 鲸鱼岛试玩画面重构

试玩从离线 HTML 的鲸鱼岛入口启动。用方向键或 WASD 移动，按住 Shift 跑步，点地面寻路，按 E 互动。米特家的出入口、钓鱼、登船及旧岛入口沿用现有玩法。

小杰的待机、步行、跑步共用 Kimi/Tripo 的 V03 全身候选网格与贴图。烘焙副本移除了鞋跟后方七个完全脱离靴子的薄片网格。步态用两段式腿部 IK 生成，支撑期维持落点，依次经过脚跟着地、全掌承重和脚尖离地。十六个朝向各有一帧待机、三十二帧步行和三十二帧跑步。移动控制器按实际位移推进同一套步态相位。转向有角速度限制，按顺序经过中间朝向。起停和走跑切换混合对应相位的姿势，足底阴影随相同的权重更新。

米特、村民、水手、房屋、码头和室内家具由现有审模资产烘焙，镜头俯角为 46°。房屋按现有地图占地调整水平尺寸，门洞的高度在烘焙中保留。家具和角色按脚下位置处理遮挡。室内用更近的取景沿用同一角色图集。V03 网格绑定仅用于这段试玩的动画烘焙，源 GLB 和生产美术验收登记独立管理。

## 构建

运行 `python3 build.py` 生成自包含的 `gmzh-tide-isle.html`。改动作或替换资产时，在仓库根目录用 Blender 4.3 和 Pillow 重新生成图集。

```sh
blender -b --python-exit-code 1 --python tools/bake_whale_visuals.py -- captures/whale-bake gon 0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15
blender -b --python-exit-code 1 --python tools/bake_whale_visuals.py -- captures/whale-bake scenery
python3 tools/pack_whale_visuals.py captures/whale-bake
python3 build.py
```

从干净的仓库运行全套回归前，先用 `python3 tools/build_whale_traversal.py` 生成原有的路线实验页。 `npm test` 包含路线、存档和足底投影检查。安装 Playwright 和 Chromium 后，`npm run test:browser:whale` 可复测三个视窗尺寸下的出发任务、室内和界面。
