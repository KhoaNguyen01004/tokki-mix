// Tạo danh sách tên đường quanh quán để máy khách tự tìm địa chỉ, không gửi GPS đi đâu: node tools/duong.mjs
// Ra: { goc: [lat, lng], khu: [tên], duong: [[tên, khu, dlat, dlng, ...]] } với dlat/dlng tính bằng 1e-4 độ (khoảng 11 m) so với goc.
import fs from 'fs'; import zlib from 'zlib'; import { QUAN } from '../du-lieu.js';
const [la, lo] = QUAN.vi_tri, R = Math.round(QUAN.ship.toiDa / QUAN.ship.heSo * 1000 + 200), q = `[out:json][timeout:60];way(around:${R},${la},${lo})[highway][name];out geom;rel(around:${R},${la},${lo})[boundary=administrative][admin_level=6][name];out geom;`;
const j = await (await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', headers: { 'User-Agent': 'food-demo/1.0' }, body: new URLSearchParams({ data: q }) })).json();
const m = (a, b) => Math.hypot((a[0] - b[0]) * 111e3, (a[1] - b[1]) * 109e3), noi = j.elements.filter(e => e.type === 'relation').map(e => [e.tags.name.replace(/^Phường /, 'phường '), e.members.filter(x => x.type === 'way' && x.role !== 'inner').map(x => x.geometry)]), ten = {};
/** Điểm nằm trong phường nào: đếm số lần tia ngang cắt ranh giới. */
const phuong = ([y, x]) => noi.find(([, w]) => { let c = false; for (const g of w) for (let i = 1; i < g.length; i++) { const a = g[i - 1], b = g[i]; if ((a.lat > y) !== (b.lat > y) && x < (b.lon - a.lon) * (y - a.lat) / (b.lat - a.lat) + a.lon) c = !c; } return c; })?.[0] ?? '';
for (const w of j.elements) if (w.type === 'way') { const a = ten[w.tags.name] ??= []; let l; for (const g of w.geometry) { const p = [g.lat, g.lon]; if (m(p, [la, lo]) <= R && (!l || m(p, l) > 70)) { a.push(p); l = p; } } }
const khu = [], duong = [];
for (const n in ten) { // cùng tên mà cách xa nhau thì là hai đường khác nhau (Đường số 5 có ở nhiều phường)
  const nhom = []; for (const p of ten[n]) { const g = nhom.filter(x => x.some(k => m(k, p) < 500)); const o = g.shift() ?? (nhom.push([]), nhom.at(-1)); for (const x of g) { o.push(...x); nhom.splice(nhom.indexOf(x), 1); } if (!o.some(k => m(k, p) < 45)) o.push(p); }
  for (const g of nhom) { const c = g[g.length >> 1], k = phuong(c); let i = khu.indexOf(k); if (i < 0) i = khu.push(k) - 1; duong.push([n, i, ...g.flatMap(p => [Math.round((p[0] - la) * 1e4), Math.round((p[1] - lo) * 1e4)])]); }
}
duong.sort((a, b) => a[0].localeCompare(b[0], 'vi')); const s = JSON.stringify({ goc: [la, lo], khu, duong }); fs.writeFileSync(new URL(`../assets/duong/${QUAN.id}.json`, import.meta.url), s);
console.log(duong.length, 'đường,', khu.length, 'khu,', (s.length / 1024).toFixed(0), 'KB, nén', (zlib.gzipSync(s).length / 1024).toFixed(0), 'KB'); console.log(khu.slice(0, 12).join(' | '));
