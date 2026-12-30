#!/usr/bin/env bash
# Đăng bản hiện tại lên GitHub Pages, thư mục /ban-2/ của nhánh main. Trang cũ ở gốc giữ nguyên. Chạy: bash tools/dang.sh
set -euo pipefail
goc=$(git rev-parse --show-toplevel); cd "$goc"; node test.mjs
[ -z "$(git status --porcelain)" ] || { echo "Còn thay đổi chưa commit."; exit 1; }
tam=$(mktemp -d); trap 'git worktree remove --force "$tam/w" 2>/dev/null || true; rm -rf "$tam"' EXIT
git fetch -q origin main; git worktree add -q --detach "$tam/w" origin/main; ra="$tam/w/ban-2"; rm -rf "$ra"; mkdir -p "$ra"
git archive HEAD index.html style.css app.js chung.js phoi.js dat.js diachi.js du-lieu.js kho.js logic.js scene.js vatlieu.js tokki.js account.js vendor assets/fonts assets/duong assets/icons.svg assets/NGUON.md assets/3d/mon assets/3d/tokki.glb assets/img/mon assets/img/logo.webp assets/img/favicon.png | tar -x -C "$ra"
cd "$tam/w"; git add -A ban-2; git diff --cached --quiet && { echo "Không có gì mới."; exit 0; }
git commit -q -m "Đăng bản thử Tokki Mix 2 ($(git -C "$goc" rev-parse --short HEAD))" -m "${1:-}"; git push -q origin HEAD:main; echo "Đã đăng $(git rev-parse --short HEAD)"
