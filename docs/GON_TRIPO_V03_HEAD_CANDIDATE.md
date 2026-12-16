# 小杰 V03 · Tripo 高精度头部候选

## 状态与范围

这份从 V03 设定稿生成的独立头部候选用于检查脸型、五官、发型与材质。全身 V03 已成为鲸鱼岛烘焙输入，独立头部的模型和 Blender 审稿源已归档到 pre9 提交。此页保留生成记录和审模证据。

| 文件 | 内容 |
| --- | --- |
| [gon-tripo-v03-head-review.glb](https://github.com/Wen-jh/Nenith-Odyssey/blob/08e232dc800fc8e2797a547b1bdea1ada61bb1a7/character/review_assets/gon/gon-tripo-v03-head-review.glb) | 保留原始高面数的静态 GLB |
| [gon-tripo-v03-head-review.blend](https://github.com/Wen-jh/Nenith-Odyssey/blob/08e232dc800fc8e2797a547b1bdea1ada61bb1a7/character/review_assets/gon/gon-tripo-v03-head-review.blend) | Blender 5.2.1 审稿源文件，颜色、Normal GL 和 ORM 贴图已打包 |
| `character/review_assets/gon/gon-tripo-v03-head-nine-view.png` | 八向环绕加俯视的真实 Cycles 审稿图 |
| `character/review_assets/gon/gon-tripo-v03-head-metrics.json` | 任务、输入、哈希与网格诊断 |
| `character/review_pipeline/references/gon-tripo-v03/` | 本轮实际使用的四张生成参考 |

## 实测数据

- 750,264 个顶点，1,448,332 个三角面；1 个网格、1 个材质、3 张内嵌图像。
- GLB 为 47,683,512 字节，SHA256 为 `65ccad0f67ac7dfd26a4ac5ec7ca1b3400205ca66ddbde89841d7e315b49b8a1`。
- Blender 回导检测到 51,804 条边界边、0 条被两个以上面共用的边、0 个近零面积面，未发现负缩放。
- 无骨骼、无动作、无蒙皮；边界边可能来自头部裁切或贴图岛拆分，不能据此认定为封闭生产网格。
- 包围盒来自生成模型的美术单位，不是已核准的米制头高或人体比例。
- 本轮为满足高精度要求保留原始面数，没有自动减面，也没有把高面数当作美术或性能验收。

## 参考优先级与生成记录

1. 以 `character/review_pipeline/model-work/references/gon-final-master-visual-v03.png` 为主参考，分别裁出正面、左侧和背面；不把已否决的 S2 原型或其渲染图作为生产输入。
2. 缺少独立右侧设定，本轮右侧输入由左侧水平镜像得到，文件明确命名为 `right-mirrored-from-left.png`。这是对称假设，不是从原设定恢复的右侧事实；后续若取得独立右侧图，应重新检查不对称发束、五官和接缝。
3. 使用 Tripo `v3.1` 多视图生成，任务 ID 为 `0488deb3-418f-4928-bc77-4f73e501ebd9`；贴图质量选择 `detailed`（4K）。交付 GLB 含颜色、法线和 ORM 数据。
4. 生成结果先进入静态审稿，不直接接入游戏。参考裁切、镜像假设、任务 ID 和最终网格一起保存，避免只留一张无法追溯的效果图。

## 失败迭代与经验

### 不沿用 S2

既有 S2 已在脸的比例、眼睛、发型、服装和生产拓扑/UV 方面未通过审阅。继续在其上叠加细节不能解决底层形态与参考不一致，因此本轮从 V03 参考重新生成，而非把 S2 改头换面后入库。

### 不用局部修补掩盖错误参考

第一次生成结果的后脑出现额外发块。随后三种局部修补均未成为交付版本：

- 坐标钳制没有形成可用外形；一次零顶点调整还暴露了 NumPy 原数组与修改视图混用的问题。
- 平滑修改器只能柔化表面，无法删除错误的大形体。
- 删面补洞出现无效网格警告，并损害后脑轮廓。

这些试验说明：当错误来自整体结构或输入参考时，应修正参考并重新生成，不应连续堆叠钳制、平滑和补洞。所有失败修补版本均不入库。

### 先验证坐标轴，再比较造型

通用审稿脚本的正面方位角设为 `90°`。若沿用默认 `0°`，会把侧面误标成正面，之后的视觉判断全部失去意义。任何新角色都要先用已知正面特征验证坐标轴。

### 看真实渲染，不看面数下结论

先回导 GLB，再用相同尺度、镜头和灯光检查正面、左右斜侧、左右侧、背面及顶部。九视图使用 800×800、32 个 Cycles 采样、16° 环绕仰角；镜头裁切由模型实际包围盒计算。只有真实渲染和网格诊断同时留存，才可讨论下一轮修改。

## 复现审稿

Git 仓库须包含 pre9 提交。先把归档源提取到忽略的输出目录，再调用 Blender。

```sh
mkdir -p captures/archived-models
git show 08e232d:character/review_assets/gon/gon-tripo-v03-head-review.glb > captures/archived-models/gon-v03-head.glb
git show 08e232d:character/review_assets/gon/gon-tripo-v03-head-review.blend > captures/archived-models/gon-v03-head.blend
blender -b --python-exit-code 1 --python character/review_pipeline/review_candidate.py -- \
  captures/archived-models/gon-v03-head.glb captures/archived-models/head-review 90
blender -b --python-exit-code 1 --python character/review_pipeline/render_head_shotset.py -- \
  captures/archived-models/gon-v03-head.blend captures/archived-models/head-shotset
```

第一条 Blender 命令只做 GLB 回导、网格诊断、固定灯光渲染和审稿源保存，不修改输入模型。第二条 Blender 命令重新打开已保存的 `.blend`，输出八向环绕与俯视。两条命令产生的都是候选审稿证据，不会自动作出美术批准。

## 进入生产前仍需完成

1. 确定与高精度头部一致的全身参考和身体比例，完成全身造型，而不是把头部直接冒充全身资产。
2. 人工审核正侧、斜侧、背面、发束接缝、眼睑、口腔/颈部裁切与贴图。
3. 按关节和表情需要重拓扑，处理开放边界、UV、材质批次和米制尺度。
4. 绑定骨骼并覆盖 idle、walk、run、turn、interact、hurt，检查脚底、关节、服装穿插和动作过渡。
5. 另做性能版本，在实际目标镜头与设备上验证剪影、贴图、绘制批次和帧率。
6. 上述验收完成前，本资产始终保持 `RENDERED_CANDIDATE_NOT_APPROVED`。
