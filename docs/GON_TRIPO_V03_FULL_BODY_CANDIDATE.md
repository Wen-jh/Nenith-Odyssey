# 小杰 V03 · Tripo 高精度全身候选

## 当前结论

本轮已从头部候选推进到**完整静态全身候选**。模型具有头发、头脸、躯干、双臂、双手、短裤、双腿和双靴，并使用同一套绿色鲸鱼岛服装与橙色镶边。它仍是 `RENDERED_CANDIDATE_NOT_APPROVED`：真实多视角检查发现了设定差异和多余薄片，且没有重拓扑、骨骼、动作、米制或性能验收，不能称为正式完成资产。

## 交付与证据

| 文件 | 内容 |
| --- | --- |
| `character/review_assets/gon/gon-tripo-v03-full-review.glb` | 原始高面数全身 GLB |
| `character/review_assets/gon/gon-tripo-v03-full-review.blend` | Blender 5.2.1 审稿源，贴图已打包 |
| `character/review_assets/gon/gon-tripo-v03-full-nine-view.png` | 八向环绕加俯视 |
| `character/review_assets/gon/gon-tripo-v03-full-closeups.png` | 头脸、服装/双手、靴子三区各五向近景 |
| `character/review_assets/gon/gon-tripo-v03-full-metrics.json` | 任务、输入、哈希、网格和缺陷记录 |
| `character/review_pipeline/references/gon-tripo-v03-full/` | 实际生成的四张全身参考 |

## 实测数据

- 763,787 个顶点，1,481,894 个三角面；1 个网格、1 个材质、3 张内嵌图像。
- GLB 为 51,056,212 字节，SHA256 为 `306a59ed0c901198e98493db5eb0f775e44423fc20b4f0db4b154b6229bb83f6`。
- Blender 回导检测到 45,326 条边界边、0 条被两个以上面共用的边、0 个近零面积面，未发现负缩放。
- 轻量索引分析得到 177 个连通体；常规整网格拆分因内存超限退出，没有据此作出安全删面的结论。
- 无骨骼、无动作、无蒙皮；包围盒仍是生成模型的美术单位，不是已核准的 1.54 米或 1.50 米实体身高。
- 为满足高精度要求保留原始面数，没有自动减面。

## 输入与生成

1. 主参考仍为 `gon-final-master-visual-v03.png`，裁出完整正面、左侧和背面 A-pose。裁切后清除比例尺、文字和杂散标线，保留发尖、手指、鞋底与足够边距。
2. 右侧由清理后的左侧水平镜像，文件名明确记录该假设；没有独立右侧设定可供核验。
3. 使用 Tripo API `v3.1` 多视图生成，任务 ID 为 `fe707d28-f76e-437c-ba81-e12e051cd03c`，`detailed` 4K 贴图。
4. 正面方位角为 `90°`。除服务预览外，另用 Blender 回导完成六视图、九视图和 15 张局部近景。

## 多视角发现的问题

### 前额中央发束

正面和近景可见中央发束出现设定外的环状镂空，V03 主参考此处是实心尖发束。该差异涉及主体造型，不用贴图遮盖，也不宣称与设定一致。下一轮应针对发束结构修正或改进参考后重新生成。

### 鞋底附近薄片

若干斜侧、背面和靴子近景中可见灰白小薄片。参考图保留的地面阴影可能影响了生成，但仅凭视觉不能证明成因。连通体诊断未找到可无条件安全删除的独立地面片，因此本轮不贸然删面，避免损伤鞋底。后续应在无阴影参考和实际网格截面上定位来源。

### 后袋与局部材质

后袋更接近矩形翻盖，和 V03 的大贴袋形状有差异；发色的黄绿亮部、衣料高光和手指细节也需要与设定逐项比较。它们不是由三角面数量自动解决的问题。

### 与独立头部候选的关系

独立头部候选和全身候选是两次生成，不能直接视为同一拓扑或已完成拼接。全身版用于评估整体比例与服装，头部版用于评估头脸细节；是否合并必须另行检查尺度、颈部接缝、材质与拓扑。

## 复现审稿

```bash
/usr/local/bin/3dpy character/review_pipeline/review_candidate.py -- \
  character/review_assets/gon/gon-tripo-v03-full-review.glb \
  /tmp/gon-tripo-v03-full-review 90

/usr/local/bin/3dpy character/review_pipeline/render_head_shotset.py -- \
  character/review_assets/gon/gon-tripo-v03-full-review.blend \
  /tmp/gon-tripo-v03-full-shotset

/usr/local/bin/3dpy character/review_pipeline/render_full_body_closeups.py -- \
  character/review_assets/gon/gon-tripo-v03-full-review.blend \
  /tmp/gon-tripo-v03-full-closeups
```

局部脚本按全身高度划分头脸、服装和靴子区域，适用于本轮静态候选；用于其他体型时应检查区域比例，不应盲用。

## 下一轮顺序

1. 先修正前额发束和鞋底薄片的实际几何，再复核后袋、手指和材质。
2. 获取或绘制独立右侧参考；需要重生成时去除参考地面阴影，而不是重复提交相同输入。
3. 完成全身重拓扑、生产 UV、真实米制尺度和颈部/服装接缝。
4. 绑定并验收 idle、walk、run、turn、interact、hurt，检查脚底接触、关节与服装穿插。
5. 另做性能候选并在目标镜头、设备上验证。上述事项完成前，M3 正式资产计数保持为 0。
