# V2.0 preproduction Git hand-off (new master commit)

This package keeps the history of v1.26 and adds one preproduction commit. The playable runtime is still v1.26. The new reference page is `tools/golden-scene.html`; its M2/M3 sign-offs are **not** completed. The target remote is `git@gitee.com:wen-jh/gmzh.git`. First inspect the remote with `git ls-remote origin refs/heads/master`; fast-forward only if the actual server history allows it. Never force-push based solely on this package, and never place access tokens into Git URLs or files. Previous generic instructions below refer to the older version and are retained for compatibility.

# 将 V1.26 本地 master 安全推送到 Gitee

目标仓库：`git@gitee.com:wen-jh/gmzh.git`，分支 `master`。

## 交付状态

本版本的代码已可在本地创建 `master` 根提交。交付的 `.bundle` 包含完整 Git commit 与文件内容，源码 `.zip` 包含不带 `.git` 的文件快照，均不包含任何访问令牌。

**本运行环境无法直接推送：没有 SSH 可执行文件，且 DNS 无法解析 `gitee.com`。请不要把本地提交误认为远端推送。**

## A. 使用 Git bundle（优先，保留本地提交）

```bash
# 在包含 bundle 的目录中执行（新建独立目录）
git clone gmzh-v1.26-master.bundle gmzh-v1.26
cd gmzh-v1.26
# bundle clone 的 origin 默认指向本地 bundle，改到指定 Gitee SSH 地址
git remote set-url origin git@gitee.com:wen-jh/gmzh.git
git branch --show-current  # 应输出 master
git log -1 --oneline
# 首先只查看远端，不覆盖：
git ls-remote origin refs/heads/master
```

你也可以使用 `bash tools/push_gitee_master.sh`，脚本会先检测分支与远端，若有不相关历史会先创建远端备份，再要求输入 `REPLACE` 才替换 `master`。以下为手动等价步骤。

如果远端 **没有** `master`：

```bash
git push -u origin master
```

如果远端 **已经有 master**：先备份现有分支，并自行检查历史是否允许重建：

```bash
git fetch origin master
# 把远端旧 master 备份成另一个远端分支（需要推送权限）
git push origin refs/remotes/origin/master:refs/heads/backup/master-before-v1.26
# 复核 git status / git log / 备份分支存在，然后若确需替换：
git push --force-with-lease -u origin master
```

注意：最后一条会替换远端主分支历史，只有在你确认备份和分支保护规则后才应执行。如果不希望替换历史，可将本地快照推到 `v1.26-whale-home` 新分支，再发起合并请求。

## B. HTTPS + 私人令牌（无 SSH 密钥时）

```bash
git remote set-url origin https://gitee.com/wen-jh/gmzh.git
git push -u origin master
```

当 Git 提示用户名／密码时，输入 Gitee 用户名与**新的**访问令牌作为密码。**不要把令牌拼进 URL、shell 脚本或 git config**，也不要提交 `~/.git-credentials`。如果远端已有 master，请先执行上面的远端检查与备份流程。

## C. 只使用源码 ZIP

解压 ZIP 后，进入源码根目录：

```bash
git init -b master
git add .
git commit -m "feat: Whale Island home interior exploration v1.26"
git remote add origin git@gitee.com:wen-jh/gmzh.git
git push -u origin master
```

如果远端已有不同历史，`git push` 会正常拒绝；不要在未备份前直接 `--force`。

## 安全

曾在聊天中分享的令牌建议到 Gitee 账号设置中撤销、重新生成；源代码、Git 历史、打包文件中均不应出现任何凭证。SSH 地址的身份认证依赖配置好的 SSH 密钥，私人令牌通常用于 HTTPS 输入密码时的认证。
