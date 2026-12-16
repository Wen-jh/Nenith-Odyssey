# Nenith 角色建模复现包

本包复现此次小杰和米特的审模路线，包含两张输入设定稿、轮廓重建、Blender 场景构建、五官贴图、布纹和近景精修脚本。使用 CPU，案例已在 Blender 4.3.2 和 Python 3.12 中运行。

## 运行

在解压后的目录安装依赖，再运行入口。Windows 可用 Blender 的完整安装路径。

```text
python -m pip install -r requirements.txt
python run.py --blender blender
```

只生成可编辑文件和 GLB 时执行 `python run.py --blender blender --models-only`。有近景渲染时，PNG 位于 `macro-work`，模型位于 `delivery`。重新导入任一 GLB 可检查贴图与网格。

## 更换角色

1. 在 `run.py` 和对应的轮廓脚本中改参考图裁切、像素定位和尺度。
2. 校准头部正侧轮廓，修改发束导向，检查眼位置和脸颊深度。对应脚本为 `character-method/gon/reconstruct.py` 与 `character-method/reconstruct_mito.py`。
3. 在 Blender 构建脚本中按新体型修改服装表面、手脚和配饰定位。
4. 在 `macro-work/textures.py` 修改眼位、虹膜和眉毛定位，然后在 `macro-work/refine.py` 用相同眼位驱动眼睑微形和近景相机。
5. 看正面、斜侧、侧面与俯视，再决定是否进入重拓扑和动画。本文所述样板均为静态资产。

与其它助手交流时，可直接使用 `character-modeling-prompt.md`，并附上生成的真实模型或渲染图。

## 外部多视图候选的审稿

`review_candidate.py` 可回导外部 GLB、计算边界边和近零面积面，并在固定灯光下输出六视图及审稿 `.blend`。`render_head_shotset.py` 可从保存的审稿源继续输出八向环绕和俯视。两者都不修改输入模型，也不会自动批准资产。

小杰 V03 的实际四视图输入位于 `references/gon-tripo-v03/`。独立头部源文件已归档，生成参数、任务 ID、失败修补经验和恢复命令见 [小杰高精度头部候选文档](../../docs/GON_TRIPO_V03_HEAD_CANDIDATE.md)。全身输入位于 `references/gon-tripo-v03-full/`，另有 `render_full_body_closeups.py` 和 [全身候选缺陷记录](../../docs/GON_TRIPO_V03_FULL_BODY_CANDIDATE.md)。
