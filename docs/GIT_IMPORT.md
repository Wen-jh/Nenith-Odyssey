# 上传到 Git / Gitee 的操作说明

本完整交付目录 **不包含 `.git` 历史，也没有代替你向远程仓库推送**。请先备份远端当前版本、确认分支，再按以下步骤执行。

## 推荐：完整工程目录替换（最容易审核）

1. 将 `gmzh-tide-isle-v1.23-full-source-and-data.zip` 解压得到 `tide-isle/`，**不要直接用 ZIP 覆盖整个 Git 仓库根目录**。
2. 如果远端仓库已有 `tide-isle/`，先在自己的 Git 工作树中备份该目录。对比 `git diff --stat`，确认本次新增文件和游戏逻辑更改。
3. 将新 ZIP 中的 `tide-isle/` 文件夹内容合并到仓库的 `tide-isle/`。如果你原来有个人更改，先用 `git diff` 审核冲突。不要删除其他目录中的游戏。
4. 运行项目校验、构建及必要测试；成功后执行 Git 命令。

```bash
cd /path/to/your-repository
# 解压文件并合并 tide-isle 目录（具体命令视本机操作系统而定）
cd tide-isle
python3 tools/validate_project.py
python3 build.py
node test/world-director.cjs
node test/boot.cjs
node test/run.cjs geometry
node test/run.cjs routes
cd ..
git status --short
git diff --check
git add tide-isle
git commit -m "feat(tide-isle): world field journal and design baseline 1.23"
git push origin YOUR_BRANCH_NAME
```

### 注意事项

- 下载包内包含 `src/`, `data/`, `test/`, `character/`, `tools/`, `docs/`, `build.py` 和项目配置文件。`node_modules/`、测试截图和缓存不会进入可提交的 Git 内容。构建前请自行安装必要开发依赖：`npm install`。
- 游戏原始存档键 `gmzh.tide-isle.v1` 没有变化。**保留原 URL 或原文件路径**才能让浏览器自动读取旧的 localStorage；修改 URL 的源同一用户的浏览器可能显示新档。
- 如果项目根目录有同名 `package.json`、`vite.config.js` 或其他工程，这个 ZIP 只覆盖 `tide-isle/`，不要混入原根目录。
- `.github` CI 工作流没有自动连接你的 Git 托管服务，不会自行提交或推送。
- 如执行 `npm test`，可能会在某些无本地原生 Canvas 的环境中失败，见 `docs/QA_V1.23.md`。此时至少运行上述独立测试，并自行在 CI 里安装对应 Node 依赖。

## 文件版本边界

- V1.22 原有 `.glb` 和 `.webp` 的素材由原包完整继承，本轮未重新跑 Blender。
- `gmzh-tide-isle.html` 是由 `build.py` 自动生成的离线成品，ZIP 中也包含；可直接打开试玩。
- 旧的 `character/gon.blend` 仍保留；Blender 4.2+ 的新角色资产是 `.glb`，不假装所有 GLB 都已转存为 `.blend`。
