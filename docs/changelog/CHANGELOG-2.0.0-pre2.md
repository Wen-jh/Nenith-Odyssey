# V2.0 pre2 · 资源管线审计与生产准入加固

开发日期：2026-12-15。阶段：M2 尚未冻结；现有游戏逻辑依旧作为 v1.26 兼容层。

## 新增
- `data/foundation/asset-pipeline-v2.json`：遗留八角色与五类正式生产槽位的事实性资产清单。
- `tools/audit_asset_pipeline.py`：读取实际二进制 GLB 和 WebP，对动画、骨骼、原始网格包围盒、图片尺寸与哈希进行自动化审计。支持 `--write`、`--check`；不猜测旧模型实际米数。
- `docs/asset-gap-report-v2.json` 与 `docs/ASSET_GAPS_V2.md`：可重复生成、可审计的资源缺口报告。
- `tools/asset-readiness.html` 与 `docs/asset-readiness-v2-{desktop,mobile}.png`：无网络资源看板与屏幕 QA 截图。
- `test/foundation/asset_pipeline.py` 和 `test/browser_asset_readiness.py`：覆盖资源数据、7 种非法生产宣称、7 种二进制破坏、桌面和手机布局。
- `docs/ROADMAP_AND_STATUS.md`：项目总目标、M1–M6 进度、资源真实数量、下一步安排。

## 改进
- `tools/validate_foundation.py`：M3 不再仅靠写文件路径和审核人就自动通过；正式资产必须附实际可编辑源文件与校验哈希、明确米制尺寸、来源等级、统一摄像机、脚底锚点、合格动画、视觉证据及时间。
- `package.json`：新增 `test:assets` 和 `test:browser:assets`，资源检查纳入 `test:preproduction`。
- GitHub Actions：检查自动审计文件漂移并执行新的测试。

## 未做的事
- 没有扩建鲸鱼岛正式地图，没有增加新的正式人物模型或故事。
- 没有冻结 35/45/55/60° 候选相机，M2 与 M3 仍刻意处于阻塞状态。
- 没有改变 `gmzh.whale-island.v1` 和 `gmzh.tide-isle.v1` 存档格式。
- 没有声称旧 GLB 3 个模型单位等于 3 米身高。

具体测试报告参见 `docs/QA_M2_PRE2.md`；实时资源明细参见 `docs/ASSET_GAPS_V2.md`。
