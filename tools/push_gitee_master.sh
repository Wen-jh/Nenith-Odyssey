#!/usr/bin/env bash
# Push only the checked-out master branch. Existing remote history is backed up
# before a deliberately confirmed replacement. Never stores authentication data.
set -euo pipefail
EXPECTED_REMOTE='git@gitee.com:wen-jh/gmzh.git'

if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo 'Error: run inside the cloned GMZH Git repository.' >&2
  exit 2
fi
if [[ "$(git branch --show-current)" != master ]]; then
  echo 'Error: please check out master before pushing.' >&2
  exit 2
fi
if [[ -n "$(git status --porcelain)" ]]; then
  echo 'Error: working tree is not clean. Commit or stash edits first.' >&2
  exit 2
fi
if ! git remote get-url origin >/dev/null 2>&1; then
  git remote add origin "$EXPECTED_REMOTE"
fi
remote_url="$(git remote get-url origin)"
case "$remote_url" in
  "$EXPECTED_REMOTE"|'https://gitee.com/wen-jh/gmzh.git') ;;
  *) echo "Error: origin points to another repository: $remote_url" >&2; exit 2 ;;
esac

remote_sha="$(git ls-remote --heads origin refs/heads/master | awk '{print $1}')"
if [[ -z "$remote_sha" ]]; then
  echo 'Remote master not found. Creating it without force.'
  git push -u origin master
  exit 0
fi

git fetch --no-tags origin master
if git merge-base --is-ancestor "$remote_sha" master; then
  echo 'Remote master is an ancestor of local master: fast-forward push.'
  git push -u origin master
  exit 0
fi

backup="backup/master-before-v1.25-$(date -u +%Y%m%d%H%M%S)"
echo 'Remote master has different history. Creating a remote backup first:'
echo "  $backup -> $remote_sha"
git push origin "$remote_sha:refs/heads/$backup"
if [[ ! -t 0 ]]; then
  echo 'Backup created. Interactive confirmation required to replace remote master.' >&2
  exit 3
fi
printf '%s' 'To REPLACE remote master history, type REPLACE and press Enter: '
read -r confirmation
if [[ "$confirmation" != 'REPLACE' ]]; then
  echo 'Replacement canceled. Remote backup retained.'
  exit 3
fi
# Exact expected remote object prevents overwriting anyone else\'s new push.
git push --force-with-lease="refs/heads/master:$remote_sha" -u origin master
