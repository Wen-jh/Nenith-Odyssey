# 鲸鱼岛 · 模型审查

环境与道具使用米制。建筑、家具、船和生物是用于审查的样板。原有鲸鱼岛地图的碰撞、旧世界坐标、门锚点、剧情和存档继续使用游戏数据。室内是原有玩法布局的米制研究版本。

[建筑与道具](../review_assets/whale_island/whale-props-review.webp) · [地貌、室内与生物](../review_assets/whale_island/whale-environment-review.webp)

## 本地重建

    blender -b --python-exit-code 5 -P art/review_pipeline/build_whale_props.py
    blender -b --python-exit-code 5 -P art/review_pipeline/build_whale_extensions.py
    blender -b --python-exit-code 5 -P art/review_pipeline/verify_whale_models.py

流程首先制作门窗、家具、房屋和其他可复用小件，再用这些模块拼装树林和室内。门锁底板由 Sculta 生成，Blender 使用仓库里附带的底板 GLB。改底板时可以运行：

    npx -y sculta-3d@0.4.7 eval --strict --out art/review_pipeline/door-hardware.glb art/review_pipeline/door-hardware.sculta

GLB 以各自的定位点导出，可编辑 Blender 总文件将模型按格子排布。实测尺寸见两个 dimensions 文件。门框净尺寸为 0.94 × 2.16 m。验证脚本将对实际导出的门洞发射九条测试射线，并重新导入 26 个 GLB 核对最大范围。

## 十张世界地图静态研究

`build_world_map_studies.py`、`render_world_map_studies.py` 和 `verify_world_map_studies.py` 分别负责构建、多视角审稿和回读验证。地图文件及原始审稿图统一放在 `../review_assets/world_maps/`；范围、原作边界、镜头参数、人工实检记录和文件哈希见各地图指标文件。

```sh
/usr/local/bin/3dpy art/review_pipeline/build_world_map_studies.py
/usr/local/bin/3dpy art/review_pipeline/render_world_map_studies.py
/usr/local/bin/3dpy art/review_pipeline/verify_world_map_studies.py
```

这些地图均为静态美术候选，不是官方地图、完整关卡或正式生产资产。详细清单见 [十张世界地图静态美术研究 V01](../../docs/WORLD_MAP_STUDIES_V01.md)。
