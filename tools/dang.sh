#!/usr/bin/env bash
# Đăng bản hiện tại lên GitHub Pages, thư mục /ban-2/ của nhánh main. Trang cũ ở gốc giữ nguyên. Chạy: bash tools/dang.sh
set -euo pipefail
goc=$(git rev-parse --show-toplevel); cd "$goc"; node test.mjs
[ -z "$(git status --porcelain)" ] || { echo "Còn thay đổi chưa commit."; exit 1; }
tam=$(mktemp -d); trap 'git worktree remove --force "$tam/w" 2>/dev/null || true; rm -rf "$tam"' EXIT
git fetch -q origin main; git worktree add -q --detach "$tam/w" origin/main; ra="$tam/w/ban-2"; rm -rf "$ra"; mkdir -p "$ra"
git archive HEAD index.html style.css app.js chung.js phoi.js dat.js diachi.js bando.js cho.js danhgia.js danh-gia-mau.js du-lieu.js kho.js logic.js scene.js vatlieu.js dodung.js tokki.js account.js vendor assets/fonts assets/duong assets/icons.svg assets/NGUON.md assets/3d/mon assets/3d/tokki.glb assets/img/mon assets/img/logo.webp assets/img/xe.webp assets/img/vat-*.webp assets/img/danh-gia assets/img/favicon.png | tar -x -C "$ra"
# Thiếu một file là cả trang đứng, nên dò mọi file được nhắc tới trong code trước khi đăng.
node -e '
const fs = require("fs"), g = process.argv[1], thieu = new Set(), co = f => fs.existsSync(g + "/" + f) || thieu.add(f);
for (const f of fs.readdirSync(g).filter(f => /\.(js|css|html)$/.test(f))) { const s = fs.readFileSync(g + "/" + f, "utf8"); for (const m of s.matchAll(/(?:from\s*|import\s*\(?\s*)["\x27`]\.\/([^"\x27`$]+)["\x27`]/g)) co(m[1]); for (const m of s.matchAll(/(?:assets|vendor)\/[\w./-]+\.\w+/g)) co(m[0]); }
if (thieu.size) { console.error("THIẾU FILE, chưa đăng:", [...thieu].join(", ")); process.exit(1); }' "$ra"
cd "$tam/w"; git add -A ban-2; git diff --cached --quiet && { echo "Không có gì mới."; exit 0; }
git commit -q -m "Đăng bản thử Tokki Mix 2 ($(git -C "$goc" rev-parse --short HEAD))" -m "${1:-}"; git push -q origin HEAD:main; echo "Đã đăng $(git rev-parse --short HEAD)"
