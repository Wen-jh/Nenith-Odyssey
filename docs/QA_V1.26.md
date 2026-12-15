# V1.26 运行与回归验收报告

验收对象：本次提交的 `master`，鲸鱼岛新增米特家室内场景。**本报告只声明本次实际执行的检查**。

| 检查对象 | 执行命令 | 结果 |
| --- | --- | --- |
| 数据约束、原作/补全标签 | `python3 tools/validate_project.py` | 通过 |
| 构建单文件离线游戏 | `python3 build.py` | 通过 |
| 鲸鱼岛 20 组室外路线、5 个室内物件路线 | `node test/whale-island.cjs` | 通过 |
| 家具碰撞、三项记事去重、读取旧档与非法坐标重置 | `node test/whale-island.cjs` | 通过 |
| 9 个原作篇章、11 个地点数据 | `node test/canon-world.cjs` | 通过 |
| 世界区域与记录数据 | `node test/world-director.cjs` | 通过 |
| 鲸鱼岛室内真实浏览器场景 | `python3 test/browser_whale_home.py` | 3/3 视口通过，0 JS 错误 |
| 鲸鱼岛主线完整出发流程 | `python3 test/browser_whale.py` | 3/3 视口通过，0 JS 错误 |
| 鲸鱼岛既有 HUD 和手机热区 | `python3 test/browser_whale_ui.py` | 3/3 视口通过 |
| 原作世界航图浏览器功能 | `python3 test/browser_canon.py` | 3/3 视口通过 |
| 旧岛调查界面浏览器功能 | `python3 test/browser_world.py` | 3/3 视口通过 |

视口：**1280×720 / 390×844 / 844×390**，Chromium 无头浏览器。室内交互测试覆盖实际“进门 → 查看三项物品 → 出门 → 米特主线继续”。旧岛的本地存档键由 VM 比对确保未改写。

## 尚未通过验收的范围

- 本容器没有 `@napi-rs/canvas`：本轮**未执行**原旧岛整套 `node test/run.cjs` 与 `node test/boot.cjs`，不能把以前版本的 202 项结果当作本轮成绩。
- 手机真实硬件和不同浏览器的存档持久化没有实测；无网络环境下仅测试本地 Chromium。
- Blender 原生 `.blend` 编辑链、角色骨骼重新烘焙、正式黄金场景冻结均不是此次开发内容。
- Gitee 远端推送的成败见交付说明；本地 Git 提交与远端同步是两件不同的事。

## 兼容性保证

- 沿用鲸鱼岛本地存档键 `gmzh.whale-island.v1`，仅增加可选字段，老版本存档缺少字段也能恢复。
- 沿用旧岛存档键 `gmzh.tide-isle.v1`，房屋互动不会写入该键。
- 内部室内平面图被标注为 `G / GAMEPLAY_INFILL_NOT_CANON_FLOORPLAN`，不将未核实的官方地理当作原作事实。
