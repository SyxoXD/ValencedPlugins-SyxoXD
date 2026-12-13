#!/usr/bin/env bash
set -euo pipefail
REMOTE="https://github.com/SyxoXD/ValencedPlugins-SyxoXD.git"

command -v git >/dev/null 2>&1 || { echo "Git is required." >&2; exit 1; }
if [ ! -d .git ]; then git init; fi
git branch -M main
git add .
if ! git diff --cached --quiet; then
  git commit -m "Add Profile Vault Valenced plugin"
fi
if git remote get-url origin >/dev/null 2>&1; then
  git remote set-url origin "$REMOTE"
else
  git remote add origin "$REMOTE"
fi
git push -u origin main
