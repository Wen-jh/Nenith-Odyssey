# Nenith Odyssey V2.0 pre4 / M2 取景与 HUD 安全区审计

日期：2026-12-15。目标：减少“人物与建筑尺寸对，但进入地图才发现 HUD 遮挡和手机取景错误”的风险。严格保持 M2、M3 门禁关闭。

## 本轮实际开发

- `src/foundation/hud-occlusion.js`：使用共享正交投影计算 8 个灰盒物体的 3D 包围盒在屏幕上的投影；计算画面裁切率、HUD 区域遮挡率及实际可见面积比例，避免把单个脚底锚点当作完整物体可见。
- 对照 `src/whale-island.js` 的旧 HUD 几何构建探索与互动提示两种遮挡快照；检测脚本在源 HUD 几何发生变化时阻止报告继续被当作有效审计结果。
- `tools/hud-occlusion.html`：离线、只读的 4 档镜头视觉对比，看得见遮挡矩形及人物、建筑包围盒。
- `docs/hud-occlusion-v2.json`、`docs/HUD_SAFE_ZONE_V2.md`：通过 `node tools/generate_hud_occlusion.cjs --write` 从数据和共享算法确定性生成。
- `test/foundation/hud_occlusion.cjs`、`test/browser_hud_occlusion.py`：48 组组合、非法参数、矩形并集、HUD 快照变动、桌面与手机交互回归。
- `package.json`、GitHub Actions：新增检查并检测生成输出过期。
- `docs/ROADMAP_AND_STATUS.md`、`README.md`、`docs/QA_M2_PRE4.md`：状态与风险同步。

## 质量与使用边界

- 显示的“HUD 遮挡”是旧版 UI 的保守矩形快照，不是直接对未来正式 HUD 的像素级检测。
- 3D 代理模型的二维 AABB 会高估实际剪影面积，不能当作动画、材质、美术与真机审批。
- 新审计不直接修改 V1.26 可玩游戏代码、存档、角色或地图。旧版完整构建 SHA256 通过一致性检查。
- M2 最终相机、米制比例、美术和真机签核仍未完成；8 套旧 GLB 模型均不能自动转为生产资产。

## Git 和下一步

本轮创建本地 Git `main` 提交。GitHub 远端提交仅在实测成功后标记；当前执行环境访问 GitHub 受限制。下一步应进行 M2 人工视觉验收和角色剪影/门洞、移动端真实屏幕体验复核；通过后才冻结一套标准并进入 M3 正式 Blender 样板资产。
