# Nenith Odyssey - GitHub migration guide

Canonical repository: https://github.com/Wen-jh/Nenith-Odyssey
SSH URL: git@github.com:Wen-jh/Nenith-Odyssey.git
Default target branch: main (legacy master history is preserved).

## What is in the repository

- All tracked source and data from the V2.0 preproduction project and its six historical Git commits.
- Offline playable game, Whale Island scene and Mito home, archived original-island sandbox.
- Art / rig pipeline, 8 GLB prototypes and animation atlases, tool scripts, development data.
- Golden Scene comparison, staged geometry rules and quality acceptance gates.
- Project charter, lore and art rulebooks, QA notes, regression tests and migration records.
- Earlier editable and printable design bible snapshots under docs/references/.

The historical downloadable ZIP/bundle files are not copied into Git, as those duplicate
source/assets already in the working tree or version history. The original user chat export
is not put in the repository. These omissions prevent duplicate binary history and avoid
accidentally publishing conversation data.

The current phase is M2 (camera/metric/art system under review), not a finished game.
Do not mark GLB assets M3-approved or assume any canonical map beyond Whale Island exists.

## Restore and push from the downloadable bundle

You need Git, working access to GitHub, and permission to write the target repository.

1. Download Nenith-Odyssey-github-ready.bundle.
2. Run:

```bash
git clone Nenith-Odyssey-github-ready.bundle Nenith-Odyssey
cd Nenith-Odyssey
# Uses HTTPS and securely prompts for a newly issued fine-grained PAT
bash tools/push_github.sh
```

The script defaults to HTTPS with a new PAT, configures the remote without credentials
in the URL, checks the existing main branch and refuses to force-push. If the main
branch has diverged, it pushes an import branch instead for review/merge.

### HTTPS token safety

A credential posted in a chat should be revoked and replaced. Create a new fine-grained
GitHub PAT authorized for only `Wen-jh/Nenith-Odyssey`, with Contents read/write.
The script securely prompts for a token in an interactive terminal (input not echoed)
or accepts `GITHUB_TOKEN` as an environment variable. It uses an ephemeral askpass
script and does NOT write the token to the repository, a Git remote URL or a file.
After pushing, revoke/unset secrets according to your own security practice.

To use existing SSH credentials instead of a token:

```bash
GITHUB_TRANSPORT=ssh bash tools/push_github.sh
```

### How to confirm a successful upload

```bash
git ls-remote https://github.com/Wen-jh/Nenith-Odyssey.git refs/heads/main
git rev-parse HEAD
```

The two commit hashes must match for an immediately updated `main`. If a conflicting
remote branch exists, use the import branch and a GitHub pull request instead.

## Local pre-push quality checks

```bash
npm run test:preproduction
python3 tools/validate_foundation.py --gate M2
```

The first command must pass. The M2 gate is intentionally expected to reject until
real art and camera reviews have been signed off; do not misreport that as a bug.

## Publishing caution

This is an unofficial HUNTER x HUNTER fan prototype involving third-party names,
characters and designs. Prefer a private GitHub repository until rights and release
permissions have been reviewed. This repository does not grant third-party IP rights.
