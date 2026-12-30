// Tạo danh sách tên đường toàn TP.HCM để máy khách tự tìm địa chỉ, không gửi GPS đi đâu: node tools/duong.mjs [thư mục đã có hcm-duong.json, hcm-phuong.json]
// Ra: { goc: [lat, lng], khu: [tên], duong: [[tên, khu, nét, nét...]] }; nét là chuỗi số [lat, lng, dlat, dlng, ...], đơn vị 5e-5 độ (khoảng 5,5 m), hai số đầu so với goc, các cặp sau so với điểm trước.
import fs from 'fs'; import zlib from 'zlib'; import { QUAN } from '../du-lieu.js';
const [la, lo] = QUAN.vi_tri, DV = 5e-5, XA = QUAN.ship.toiDa / QUAN.ship.heSo * 1000, kho = process.argv[2];
const PHAN = { duong: 'way(area.a)[highway][name];out geom qt;', phuong: 'rel(area.a)[boundary=administrative][admin_level=6][name];out geom;' };
const lay = async k => { if (kho) return JSON.parse(fs.readFileSync(`${kho}/hcm-${k}.json`)).elements; const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', headers: { 'User-Agent': 'food-demo/1.0' }, body: new URLSearchParams({ data: `[out:json][timeout:170][maxsize:900000000];area["name"="Thành phố Hồ Chí Minh"]["admin_level"="4"]->.a;${PHAN[k]}` }) }); return (await r.json()).elements; };
const duongOSM = await lay('duong'), m = (a, b) => Math.hypot((a[0] - b[0]) * 111e3, (a[1] - b[1]) * 109e3);
/** Điểm nằm trong phường nào: đếm số lần tia ngang cắt ranh giới, chỉ xét phường có khung chữ nhật chứa điểm. */
const khuVuc = (await lay('phuong')).map(e => { const nets = e.members.filter(x => x.type === 'way' && x.role !== 'inner' && x.geometry).map(x => x.geometry.map(g => [g.lat, g.lon])), tat = nets.flat(); return { ten: e.tags.name.replace(/^(Phường|Xã|Đặc khu) /, x => x.toLowerCase()), nets, k: [0, 1].flatMap(i => tat.reduce(([a, b], p) => [Math.min(a, p[i]), Math.max(b, p[i])], [1e9, -1e9])) }; });
const trong = (w, [y, x]) => { if (y < w.k[0] || y > w.k[1] || x < w.k[2] || x > w.k[3]) return false; let c = false; for (const g of w.nets) for (let i = 1; i < g.length; i++) { const a = g[i - 1], b = g[i]; if ((a[0] > y) !== (b[0] > y) && x < (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]) + a[1]) c = !c; } return c; };
/** Bỏ điểm thừa trên đoạn gần thẳng (Douglas-Peucker, lệch tối đa 8 m). */
const gon = p => { if (p.length < 3) return p; const [a, b] = [p[0], p.at(-1)], cx = Math.cos(la * Math.PI / 180), dx = (b[1] - a[1]) * cx, dy = b[0] - a[0], l = Math.hypot(dx, dy) || 1e-12; let k = 0, xa = 0; for (let i = 1; i < p.length - 1; i++) { const d = l < 1e-9 ? m(p[i], a) : Math.abs((p[i][1] - a[1]) * cx * dy - (p[i][0] - a[0]) * dx) / l * 111e3; if (d > xa) { xa = d; k = i; } } return xa > 8 ? [...gon(p.slice(0, k + 1)), ...gon(p.slice(k)).slice(1)] : [a, b]; };
const nhom = new Map(); let bo = 0;
for (const w of duongOSM) { const p = w.geometry.filter(Boolean).map(g => [g.lat, g.lon]), giua = p[p.length >> 1]; if (m(giua, [la, lo]) > XA) { bo++; continue; } const k = khuVuc.find(x => trong(x, giua))?.ten ?? '', ma = w.tags.name.trim() + '\t' + k; if (!nhom.has(ma)) nhom.set(ma, []); nhom.get(ma).push(p); }
const khu = [], duong = [], bang = (a, b) => a[0] === b[0] && a[1] === b[1];
for (const [ma, nets] of nhom) {
  const [ten, k] = ma.split('\t'); for (let i = 0; i < nets.length; i++) for (let j = 0; j < nets.length; j++) if (i !== j && bang(nets[i].at(-1), nets[j][0])) { nets[i].push(...nets[j].slice(1)); nets.splice(j, 1); if (j < i) i--; j = -1; } // nối các đoạn liền nhau
  const cum = []; for (const n of nets) { const g = cum.filter(c => c.some(x => x.some(a => n.some(b => m(a, b) < 500)))), o = g.shift() ?? (cum.push([]), cum.at(-1)); for (const x of g) { o.push(...x); cum.splice(cum.indexOf(x), 1); } o.push(n); } // cùng tên, cùng phường mà cách xa nhau là hai đường (Đường số 5)
  let i = khu.indexOf(k); if (i < 0) i = khu.push(k) - 1;
  for (const c of cum) duong.push([ten, i, ...c.map(n => { let y = 0, x = 0; return gon(n).flatMap(p => { const Y = Math.round((p[0] - la) / DV), X = Math.round((p[1] - lo) / DV), r = [Y - y, X - x]; y = Y; x = X; return r; }); })]);
}
duong.sort((a, b) => a[0].localeCompare(b[0], 'vi') || a[1] - b[1]); const s = JSON.stringify({ goc: [la, lo], khu, duong }); fs.writeFileSync(new URL(`../assets/duong/${QUAN.id}.json`, import.meta.url), s);
console.log(duongOSM.length, 'đoạn, bỏ', bo, 'quá xa;', duong.length, 'đường,', khu.length, 'phường xã,', duong.filter(d => !khu[d[1]]).length, 'không rõ phường;', (s.length / 1024).toFixed(0), 'KB, gzip', (zlib.gzipSync(s).length / 1024).toFixed(0), 'KB, brotli', (zlib.brotliCompressSync(s).length / 1024).toFixed(0), 'KB');
