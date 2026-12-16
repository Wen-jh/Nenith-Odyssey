# Nenith Odyssey · 角色审模资产

这里存放静态角色审模稿、可编辑 Blender 源和对应的 GLB。鲸鱼岛用小杰 V03 全身稿烘焙角色图集，运行时加载 [WebP 和帧数据](../../art/whale_visuals/)。

| 角色 | 审模内容 | 复核 |
| --- | --- | --- |
| 小杰早期头肩与全身拼接 | 历史审模，源文件已归档 | [历史人身比例稿](gon/gon-full-review.webp) · [资产与归档索引](../../docs/ASSET_INVENTORY.md) |
| 小杰 V03 独立头部 | 历史头部候选，二进制源已归档 | [九视图](gon/gon-tripo-v03-head-nine-view.png) · [网格与任务记录](gon/gon-tripo-v03-head-metrics.json) |
| 小杰 V03 高精度全身候选 | 1,481,894 三角面；完整静态身体、服装与 4K 材质 | [九视图](gon/gon-tripo-v03-full-nine-view.png)、[15 张局部审稿](gon/gon-tripo-v03-full-closeups.png)、[缺陷与任务记录](../../docs/GON_TRIPO_V03_FULL_BODY_CANDIDATE.md) |
| 米特 | 全身、发带、围裙、五官 UV | Blender 正侧及斜侧渲染，GLB 回导 |
| 米特减面试验 | 59,749 三角面，前一次全身审模的静态减面 | 全身斜侧、头部斜侧和约 40° 俯视的轮廓比较 |

小杰 V03 全身是鲸鱼岛图集的当前烘焙输入，米特全身是静态烘焙输入。现有候选仍待美术审阅、生产重拓扑、蒙皮和动作验收。米特减面试验同时是普通 NPC 变体的生成输入。小杰独立头部的九视图和经验文档保留用于对照。

使用 [建模工作流](../../docs/CHARACTER_MODELING_WORKFLOW.md) 与 [CPU 复现包源码](../review_pipeline/README.md)。

## 猎人考试服装审模

[三名角色的同镜头审模](hunter-exam-review.webp)展示奇犽、酷拉皮卡和雷欧力全身、正脸及侧脸。实际回导尺寸和三角面记录见 [hunter-exam-metrics.json](hunter-exam-metrics.json)。三名角色沿同一地面线和灯光条件审查，服饰来源于项目保存的设定稿。当前为静态候选，发束、服装褶皱和动作仍待美术与制作验收。

## 全身比例和 NPC

[小杰 V03 全身候选](gon/gon-tripo-v03-full-review.glb)在图集和米制审模中采用 1.50 米的工作比例。审模脚本读取与烘焙一致的地面和朝向。早期全身拼接脚本及网格可从[归档索引](../../docs/ASSET_INVENTORY.md)所列版本恢复。

[普通 NPC 审模](npc-variants-review.webp)提供鲸鱼岛码头水手、村民和独立旧沙盒的四个模板。服饰、帽子和剪影用于审查，成人配色与比例测试借用了已建的角色体型。运行 character/review_pipeline/build_people_variants.py 可重建变体，character/review_pipeline/verify_people_review.py 可回导所有角色文件并计算地面和门洞尺寸。
