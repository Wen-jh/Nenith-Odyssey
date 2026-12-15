#!/usr/bin/env bash
# Safe one-shot push to the requested GitHub repository. Never force-push.
set -euo pipefail

REPO_HTTPS='https://github.com/Wen-jh/Nenith-Odyssey.git'
REPO_SSH='git@github.com:Wen-jh/Nenith-Odyssey.git'
cd "$(dirname "${BASH_SOURCE[0]}")/.."

git rev-parse --is-inside-work-tree >/dev/null
if ! git diff --quiet || ! git diff --cached --quiet; then
  echo 'ERROR: commit or stash local changes before pushing.' >&2
  exit 2
fi

transport="${GITHUB_TRANSPORT:-https}"
case "$transport" in
  https) remote_url="$REPO_HTTPS" ;;
  ssh) remote_url="$REPO_SSH" ;;
  *) echo 'ERROR: GITHUB_TRANSPORT must be https or ssh.' >&2; exit 2 ;;
esac

if git remote get-url origin >/dev/null 2>&1; then
  git remote set-url origin "$remote_url"
else
  git remote add origin "$remote_url"
fi

askpass=''
cleanup() { if [[ -n "$askpass" ]]; then rm -f -- "$askpass"; fi; }
trap cleanup EXIT

if [[ "$transport" == https ]]; then
  if [[ -z "${GITHUB_TOKEN:-}" && -t 0 ]]; then
    read -rsp 'New GitHub PAT (input hidden): ' GITHUB_TOKEN
    printf '\n'
    export GITHUB_TOKEN
  fi
  if [[ -n "${GITHUB_TOKEN:-}" ]]; then
    askpass="$(mktemp)"
    chmod 700 "$askpass"
    cat > "$askpass" <<'ASKPASS'
#!/bin/sh
case "$1" in
  *Username*) printf '%s\n' 'x-access-token' ;;
  *Password*) printf '%s\n' "${GITHUB_TOKEN:-}" ;;
  *) printf '\n' ;;
esac
ASKPASS
    export GIT_ASKPASS="$askpass"
    export GIT_TERMINAL_PROMPT=0
  fi
fi

printf 'Checking GitHub repository connectivity and permissions...\n'
if ! remote_branches="$(git ls-remote --heads origin)"; then
  echo 'ERROR: cannot reach/authenticate to GitHub. No push attempted.' >&2
  exit 3
fi

if printf '%s\n' "$remote_branches" | grep -q '[[:space:]]refs/heads/main$'; then
  git fetch origin refs/heads/main:refs/remotes/origin/main
  if git merge-base --is-ancestor refs/remotes/origin/main HEAD; then
    git push origin HEAD:refs/heads/main
    echo 'SUCCESS: main updated without force.'
  else
    branch="import/v2-foundation-$(git rev-parse --short HEAD)"
    git push origin "HEAD:refs/heads/$branch"
    echo "Remote main diverged. Preserved it; pushed $branch. Open a PR."
  fi
else
  git push origin HEAD:refs/heads/main
  echo 'SUCCESS: main created without force.'
fi
