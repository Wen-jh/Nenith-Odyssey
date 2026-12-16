# 1.21 QA 快速复现

在 `tide-isle` 目录：

```bash
python3 build.py
npm install
npm test
```

如另有 Chromium 与 Playwright，可运行 `node test/browser.cjs` 检查桌面与手机模拟操作。

`test/field-characters.js` 检查新 2D 野外人物的比例、八方向步相、落地稳定性与发射点；`test/motion.js`、`test/skin.js` 保留原高精度关节模型和近景动作回归，`test/gon.cjs` 使用源码中的 Blender 旧版 atlas 元数据单独验证，不会让默认 HTML 重新膨胀到 30 MB。

**验收结果和当前环境局限见 [CHANGELOG-1.21.md](../docs/changelog/CHANGELOG-1.21.md)**。[旧测试报告](../docs/archive/TESTS.md) 是历史验证记录，不应把旧数字当成 1.21 新测报告。
