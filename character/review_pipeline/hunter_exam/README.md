# 猎人考试 · 三人审模

奇犽、酷拉皮卡和雷欧力的模型沿用项目四视图。发型由正侧轮廓与逐束导向共同约束。蓝金罩袍、便装和西服分别建模。这里的身高用于同镜头审模，是工程候选值。

在 character/review_pipeline/hunter_exam 中运行：

    python -m pip install -r ../requirements.txt
    python reconstruct.py
    blender -b --python-exit-code 5 -P build_review.py -- killua
    blender -b --python-exit-code 5 -P build_review.py -- kurapika
    blender -b --python-exit-code 5 -P build_review.py -- leorio
    blender -b --python-exit-code 5 -P verify_review.py

各自的 Blender 源文件、GLB 和共用审模图位于 character/review_assets。模型使用米、Z 向上和脚底锚点。雕刻候选用于检查身材、服装和发型。正式关节拓扑、蒙皮、碰撞及游戏接入需独立验证。
