# 鲸鱼岛 · 米特家室内参考场景规则（V1.26）

## 视觉与空间

- 本室内由 `data/whale-island-v1.25.json` 中的 `interiors.mito_home` 数据驱动，布局属于标记为 `G` 的**游戏化补充**；不存在经证实的原作户型坐标。
- 继续采用正交二维与脚底锚点。在房间里人物站立高度沿用 `reference_camera.character_atlas_draw_height`，不得通过“让模型变小”掩盖门窗比例错误。
- 木纹、墙脚、门帘、窗户、家具与阴影统一采用暖纸色和木材色；不增加黑色粗轮廓。物体平面占地和碰撞 AABB 应对应 `obstacles`。
- 人物站立点 `roomX/Y` 与绘制用像素坐标相同；任何可交互物体必须存在可到达的交互点，避免碰撞体内部设置不可到达目标。
- 房间里不得单独发明另一套任务 HUD。复用 `panel`、`faceBadge`、`medallion`、`miniButton`、`hit` 等公用绘制/交互组件。
- 竖屏至少 390×844、横屏至少 844×390、桌面至少 1280×720。互动按钮需要处在可点击屏幕边界内，不能遮挡移动摇杆。

## 开发验收

- 场景改动运行 `node test/whale-island.cjs`，防止家具占地堵住所有路线或旧存档数据失败。
- 地图或 UI 改动运行 `python3 test/browser_whale_home.py` 与 `python3 test/browser_whale.py`；审查不同视口的实际截图（缓存于忽略提交的 `captures/`）。
- 首个室内是可重复测试的黄金**候选**场景，不代表正式黄金场景已经冻结；后续需要把建筑立面、角色材质和镜头统一标准再集中验收。
