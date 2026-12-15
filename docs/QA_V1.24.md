# V1.24 原作优先版本：实现状态与验收口径

**已经实装**

- 原作资料目录：9 个篇章，11 处地点，官方来源和访问限制信息；快捷键 Y，触控按钮和手记入口。
- 禁止未经验收的正典地点直接跳转；地点坐标保持 null，不使用潮见岛伪坐标。
- 旧潮见岛地图（含此前八区域调查、天气潮汐、任务和角色资产）保留，标题和入口明确标为非原作技术测试区。
- 数据加载独立 `canon-world-v1.24.json`，离线 HTML 自带所有文本，不依赖网页请求。
- 旧存档兼容：老键值 `gmzh.tide-isle.v1` 与岛内世界坐标不变。

**尚未制作**

- 鲸鱼岛与其余所有原作地点的实际漫游场景。航图中都显示“场景待制作”。
- 正典故事进度、猎人考试正史事件/原作镜头复现、正式念训练与资格制度、跨区域世界地图加载。
- Golden Reference Scene 的视觉投影验收，真实手机测试，Blender 全角色生产级 QA。
- 避免把旧“非原作岛屿任务”当成猎人世界的主线。

**可运行的检查**

```bash
python3 tools/validate_project.py
python3 build.py
node test/canon-world.cjs
node test/world-director.cjs
node test/boot.cjs
node test/run.cjs geometry
node test/run.cjs routes
python3 test/browser_canon.py  # 需要本地 Playwright + Chromium
```

所有检查的实际结论在最终交付时应根据工具运行结果填写，不允许将“未测”写成“通过”。

## 本次实测结论（2026-12-15）

- 结构校验和原作单元测试：通过（9 篇章/11 地点/0 假传送）。
- Chromium 1280×720 / 390×844 / 844×390：原作航图及旧岛调查界面均通过，无页面脚本错误。
- `test/boot.cjs`：旧存档读取、演练隔离、角色切换通过。
- `test/run.cjs geometry`：182 组路线几何可达。
- `test/run.cjs routes`：182 组实际移动模拟均成功。
- `test/run.cjs trials`：202 项战斗相关断言通过。
- `test/gon.cjs`：原骨骼动画样板回归通过。
- 原作鲸鱼岛可行走地图、实时 NPC 日程、正式故事存档、真实移动设备和整套 Blender 生产验收：未完成/未测。
