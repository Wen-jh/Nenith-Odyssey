# V2.0 pre2 / M2 QA 实测报告

日期：2026-12-15。源码基线：`de61a66`。本轮范围是资源自动化审计与 M3 准入规则，**不包含**原作地图扩建或已批准正式美术资产。

## 已执行并通过

| 验证 | 结果 | 复现命令 |
|---|---|---|
| 构建、原作资料、鲸鱼岛逻辑、世界系统 | 通过 | `npm run test:preproduction` |
| 黄金场景数据与 4 档镜头 24 组几何不变量 | 通过 | `npm run test:foundation` |
| 原有 7 类负例门禁拦截 | 通过 | `python3 test/foundation/validators.py` |
| 新增 7 类不当资产审批声明拦截 | 通过 | `python3 test/foundation/asset_pipeline.py` |
| 新增 4 类 GLB + 3 类 WebP 损坏文件样本 | 通过（拒绝损坏数据） | 同上 |
| 8 套 GLB、8 套 WebP、8 张转台图存在性与结构审计 | 通过（旧资产仍为原型） | `python3 tools/audit_asset_pipeline.py --check` |
| 正式资产伪造证据阻断 | 通过（多项证据要求不满足会阻断） | `npm run test:foundation` |
| 黄金参考场景 Chromium 桌面 + 手机横竖屏 | 通过（3 种布局 × 4 俯角、0 页错误） | `python3 test/browser_foundation.py` |
| 资源看板 Chromium 桌面 1280×800 + 手机 390×844 | 通过（0 页错误，8 模型行，5 生产需求） | `python3 test/browser_asset_readiness.py` |
| 鲸鱼岛室内任务 Chromium 桌面 + 手机横竖屏 | 通过（3 项记事、进出、碰撞、0 页错误） | `python3 test/browser_whale_home.py` |
| `git diff --check` | 通过 | `git diff --check` |
| 兼容游戏二进制重建对照 | 通过（字节相同） | `sha256sum gmzh-tide-isle.html` |

旧游戏构建结果 SHA256：`abd5e5afc9aa4ae90146e53e17a82d5674da93c10aa4c1796f0943fbd7f76d1a`；与迁移基线一致。黄金测试场景也保持同一 SHA256：`ef829766a13768089425601328f2cae2273fcb2cb47111eb7c0269fb013da572`。

## 符合预期的阻塞，不等于失败

- `python3 tools/validate_foundation.py --gate M2` 返回非零。缺视觉审核、正式镜头和审批记录。
- `python3 tools/validate_foundation.py --gate M3` 返回非零。除 M2 阻塞外，正式生产的角色、NPC、建筑、地形、道具尚无合格资产。
- GLB 有效不等于外观、拓扑、骨骼权重、脚底 IK、单位映射通过。

## 尚未验证（不可算通过）

- `node test/boot.cjs`：当前没有 `@napi-rs/canvas`，执行因 `MODULE_NOT_FOUND` 而终止；旧版全量 Node Canvas 套件本轮未跑完。
- 真实手机设备 FPS、交互手感、复杂场景视觉签核和 Blender 原生 `.blend` 制作流程。
- 远端 GitHub 推送（本环境 DNS 无法解析 `github.com`，未进行远端写入）。

## 本轮审计的真实资源结论

遗留的 8 个 GLB 均有 17 骨骼、3 段动作，但缺 `turn/interact/hurt`；模型尺寸属于未换算的旧美术坐标，不可直接当成真实物理米制。正式已验收资产数 0，不能宣布 M2 或 M3 完成。参见 `docs/ASSET_GAPS_V2.md`。

## 验收裁定

**当前只批准“资源审计与自动检查工具已经达到本阶段代码验收要求”，不批准 M2 艺术风格冻结、不批准 M3 正式资源生产完成。**
