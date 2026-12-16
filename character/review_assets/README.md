# Nenith Odyssey · 角色审模资产

这里存放鲸鱼岛静态角色审模稿、可编辑 Blender 源文件和对应的 GLB。游戏运行时继续从现有资源表载入。

| 角色 | 审模内容 | 复核 |
| --- | --- | --- |
| 小杰 | 头肩、发际线、五官 UV、衣领和拉链 | Blender 正侧及斜侧渲染，GLB 回导 |
| 小杰 V03 高精度头部候选 | 1,448,332 三角面；Tripo 多视图静态头部、4K 材质 | [八向环绕及俯视](gon/gon-tripo-v03-head-nine-view.png)、[网格与任务记录](gon/gon-tripo-v03-head-metrics.json)、[建模经验](../../docs/GON_TRIPO_V03_HEAD_CANDIDATE.md) |
| 小杰 V03 高精度全身候选 | 1,481,894 三角面；完整静态身体、服装与 4K 材质 | [九视图](gon/gon-tripo-v03-full-nine-view.png)、[15 张局部审稿](gon/gon-tripo-v03-full-closeups.png)、[缺陷与任务记录](../../docs/GON_TRIPO_V03_FULL_BODY_CANDIDATE.md) |
| 米特 | 全身、发带、围裙、五官 UV | Blender 正侧及斜侧渲染，GLB 回导 |
| 米特减面试验 | 59,749 三角面，前一次全身审模的静态减面 | 全身斜侧、头部斜侧和约 40° 俯视的轮廓比较 |

既有小杰与米特近景资产已验证贴图内嵌和浏览器放大。它们仍待美术审阅、生产重拓扑、蒙皮与动作验收。减面试验用于比较绘制轮廓。新增 V03 高精度头部候选保留了独立 GLB、打包贴图的 Blender 源和真实九视图，但同样不是正式资产；其 51,804 条边界边、开放裁切、重拓扑、比例和性能仍须后续处理。全身候选完成了真实多视角与局部检查，已记录前额发束镂空、鞋底附近薄片和后袋差异，未将这些缺陷隐藏为“验收通过”。

使用 [建模工作流](../../docs/CHARACTER_MODELING_WORKFLOW.md) 与 [CPU 复现包源码](../review_pipeline/README.md)。

## 猎人考试服装审模

[三名角色的同镜头审模](hunter-exam-review.webp)展示奇犽、酷拉皮卡和雷欧力全身、正脸及侧脸。实际回导尺寸和三角面记录见 [hunter-exam-metrics.json](hunter-exam-metrics.json)。三名角色沿同一地面线和灯光条件审查，服饰来源于项目保存的设定稿。当前为静态候选，发束、服装褶皱和动作仍待美术与制作验收。

## 全身比例和 NPC

[小杰全身体型](gon/gon-full-review.webp)把精修头肩试接到此前的静态身体壳，统一到约 1.50 米。衣服的关节折线和蒙皮仍待生产版制作。用先前的全身静态候选打开 Blender 后，可以运行 character/review_pipeline/fit_gon_full_review.py 复现这一轮的配合与尺寸。

[普通 NPC 审模](npc-variants-review.webp)提供鲸鱼岛码头水手、村民和独立旧沙盒的四个模板。服饰、帽子和剪影用于审查，成人配色与比例测试借用了已建的角色体型。运行 character/review_pipeline/build_people_variants.py 可重建变体，character/review_pipeline/verify_people_review.py 可回导所有角色文件并计算地面和门洞尺寸。
