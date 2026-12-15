# Nenith Odyssey M2 Pre4 · 实际开发与测试记录

日期：2026-12-15。当前阶段仍是 **M2 / CANDIDATE_PENDING_VISUAL_ACCEPTANCE**；不能将本轮技术审计标为 M2 美术验收通过。

## 本轮交付

- `src/foundation/hud-occlusion.js`：同一正交投影下的 3D 代理对象八角投影、二维包围盒、裁切率、HUD 面板矩形交集与面积并集。
- `tools/generate_hud_occlusion.cjs`：生成 `docs/hud-occlusion-v2.json`（48 种镜头/UI 状态）、`docs/HUD_SAFE_ZONE_V2.md` 与 `tools/hud-occlusion.html`；`--check` 会发现任何未重新生成的文档漂移。
- `tools/foundation/hud-occlusion-*.{html,css,js}`：离线可用、四角度并列的可视化对照工具。允许切换 3 种目标屏幕、2 种取景、2 种 HUD 状态并显示/隐藏遮挡。
- `test/foundation/hud_occlusion.cjs`：48 组合、对象面积范围、矩形并集、失效参数、V1.26 源 HUD 几何快照漂移检查。
- `test/browser_hud_occlusion.py`：桌面、竖屏、横屏 Chromium 操作与真实截图，检查横向溢出、UI 状态和 JS 异常。
- 更新 `package.json`、`.github/workflows/preproduction.yml`、README、里程碑和上传说明。旧 Whale Island 游戏运行内容、存档、世界数据、人物 GLB 均未修改。

## 自测与实际结果

| 项目 | 结果 | 说明 |
|---|---|---|
| `npm run test:preproduction` | **PASS** | Foundation 24 不变量、7 错误配置拦截、M3 伪签核防护；摄像机 12 组合、HUD 48 组合、资产 8 组及 14 种不合格场景；原作、鲸鱼岛、旧岛数据与构建 |
| `npm run test:camera` | **PASS** | 报告生成物完全同步；不接受 6 类非法 HUD/镜头输入 |
| `python3 test/browser_hud_occlusion.py` | **PASS** | 1280×720、390×844、844×390，4 个角度、3 目标屏幕、2 模式、2 HUD 状态，操作真实有效且没有 JS 报错 |
| `python3 test/browser_foundation.py` | **PASS** | 3 布局 × 4 角度、标尺/锚点、复位 |
| `python3 test/browser_camera_matrix.py` | **PASS** | 3 布局、候选镜头与取景切换 |
| `python3 test/browser_whale_home.py` | **PASS** | 3 布局、进出米特家、障碍及调查 |
| `python3 test/browser_whale_ui.py` | **PASS** | 3 布局、HUD/小地图/航图/按钮 |
| `python3 test/browser_whale.py` | **PASS** | 3 布局、完整钓鱼启航主线、旧岛存档隔离 |
| `python3 test/browser_asset_readiness.py` | **PASS** | 桌面/手机资源审计看板 |
| 游戏 HTML 重新构建 SHA256 | **PASS，完全一致** | 本轮没有重写主游戏或存档逻辑 |
| `python3 tools/validate_foundation.py --gate M2` | **预期拦截** | 美术视觉验收和审核签名未完成；正确返回非零码 |
| `node test/boot.cjs` | **未运行成功** | 缺少 `@napi-rs/canvas`，不能标记通过 |
| Blender 实物模型、手机真机 | **未验证** | 未做实际编辑、设备性能或授权测试 |

## 定量发现（不是正式镜头评审结论）

- 45°、390×844：整场适配少年高度 **27.93px**，8/8 代理物件的 ≥50% 包围盒面积可见；跟随模式少年 **64.45px**，物件 **5/8** 可见。不能把所有道具都同时入镜作为沉浸感的必需条件。
- 45°、390×844 的**探索**状态，保守矩形 HUD 占屏幕约 **13.6%**；**互动**状态增加底部提示，约 **15.22%**。二者不是 HUD 像素精确渲染的可见占比。
- 45°、844×390 的跟随模式少年也是 **64.45px**，但部分房屋和树木超出镜头或与 HUD 包围盒相交；说明必须同时审查对象剪影和叙事取景，而非仅统计脚底锚点。
- 此次审计包围盒会高估实际轮廓区域，48px 是**候选预警阈值**，不应自动批准任何摄像机。

## 资源/阶段状态与风险

- M1：原作世界与剧情基础资料存在，未逐章核实完毕。
- M2：黄金参考场景、米制投影、12 组镜头、48 组 HUD 遮挡完成技术测试；**真人美术/真机审核未通过**。
- M3：8 个历史 GLB、8 组对应 WebP，仅支持 idle/walk/run 且米制与可编辑源未核实；正式审核资产 **0**，五类生产资产未开始。
- M4：鲸鱼岛 V1.26 可玩原型保留，但未用正式验收资源重建。
- M5/M6：未开始正式扩图/发布验收。
- 新增 HUD AABB 使用 V1.26 `whaleHUD()` 的**保守几何快照**，不能冒充对整个游戏 UI 的像素级自动审计。源码检查会提示几何规则变更，仍需人工重审。

## 下一步（遵守阶段门禁）

用户/美术审核者需在黄金参考场景与 HUD 审计工具中对 4 档候选摄像机做人物、门洞、室内外比例、遮挡和手机取景对照；待真机与视觉确认后记录唯一获准参数，再进行 M3 第一批正式 Blender 样板。**不能直接扩建新地图或为了通过测试填入虚假验收记录。**

## Git 与远端

本轮创建本地 `main` Git 提交；远端目标 `git@github.com:Wen-jh/Nenith-Odyssey.git`。当前工具环境没有 `ssh` 客户端，且解析不到 `github.com`，没有实际推送。交付为一个包含源码、数据、资源、测试、文档以及真实 `.git` 历史的 ZIP，可在有网络和 Git 的机器上解压后运行 `bash tools/push_github.sh`。
