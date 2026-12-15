# V1.25 质量验收与已知限制

## 已验证（本地）

| 检查 | 结果 |
| --- | --- |
| 静态数据、原作资料与美术状态校验 | PASS |
| 鲸鱼岛单元回归：20 条地标定向路线、剧情四道关卡、钓鱼窗口、碰撞、存档隔离 | PASS |
| Chromium 1280×720 / 390×844 / 844×390，完整出发篇交互 | PASS，0 JS 错误 |
| Chromium 三尺寸：原作航图、资料分页与返回 | PASS，0 JS 错误 |
| Chromium 三尺寸：切换旧岛并使用调查手记、报告 UI | PASS，0 JS 错误 |
| 旧岛地形几何、无水面非法建筑、182 组路线模拟 | PASS |
| 旧岛野外人物 2048 姿态 / 1120 落脚，动作骨长及支撑脚误差 | PASS |
| 旧岛战斗 92、考试 147、白鹿案 224、双印 129 | PASS |
| 旧岛持照 51、回访 90、北道 120、雾班救援 235 | PASS |
| 旧版触控控制 115（共 8 份窗口样本），角色 skin 52,096 采样 | PASS |
| 旧版 HTML 启动、战斗对练、刷新存档、猎人切换 | PASS |
| 小杰旧图集 3,648 帧及出招、支撑脚检查 | PASS |
| 试炼 `trials` 8 个独立批次（索引 0–7） | PASS，共 202 项；0–6 各 4 项，7 为 174 项 |

测试环境：Chromium headless、Python Playwright、Node.js 22。原始 `@napi-rs/canvas` 本机未预装，Node 栅格回归使用仅供本地 QA 的 `skia-canvas` 兼容适配器（不作为仓库运行时依赖）。

## 仍未完整完成

- 一次性运行 `node test/run.cjs trials` 在当前 Canvas 适配环境中曾超时；**拆分索引 0–7 执行已全部通过 202 项**，不能据此宣称单命令在任意设备上都能按时完成。
- 手机真机触控、GPU/CPU 帧率预算、弱网及低内存设备验证。
- 原生 Blender `.blend` 角色项目导入和资产一致性人工验收。
- 官网原作素材授权和最终统一 Golden Scene 美术审查。
- 远端 Gitee push：未连通，不声称完成。

## 回归复现命令

```bash
python3 tools/validate_project.py
python3 build.py
node test/whale-island.cjs
node test/canon-world.cjs
node test/world-director.cjs
# 旧岛试炼可拆分避免低内存多进程耗时：
for i in 0 1 2 3 4 5 6 7; do node test/run.cjs trials "$i"; done
python3 test/browser_whale.py
python3 test/browser_canon.py
python3 test/browser_world.py
# 如已安装 npm test 所需依赖：
npm test
```
