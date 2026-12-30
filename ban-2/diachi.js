// Tìm địa chỉ ngay trên máy khách. Tọa độ GPS chỉ nằm trong biến `gps` dưới đây, không lưu, không gửi, trừ khi khách tự bật cho đơn đó.
import { boDau, km } from './logic.js';
let kho, gps = null; const DV = 5e-5;
export const viTri = () => gps, quenViTri = () => { gps = null; };
/** Mở gói dữ liệu của tools/duong.mjs. Các nét chỉ giải khi cần tới, để điện thoại không phải dựng cả trăm nghìn điểm. */
export const moGoi = d => d.duong.map(([ten, k, ...net]) => ({ ten, khu: d.khu[k], tim: boDau(ten.replace(/^(Đường|Hẻm)\s+(?=\D)/i, '')), timKhu: boDau(d.khu[k]).replace(/^(phuong|xa) /, ''), net, goc: d.goc }));
export const taiDuong = id => (kho ??= fetch(`assets/duong/${id}.json`).then(r => { if (!r.ok) throw new Error('khong tai duoc duong'); return r.json(); }).then(moGoi).catch(e => { kho = null; throw e; }));
const giai = (d, n) => { let y = 0, x = 0; const p = []; for (let i = 0; i < n.length; i += 2) { y += n[i]; x += n[i + 1]; p.push([d.goc[0] + y * DV, d.goc[1] + x * DV]); } return p; };
const tron = p => p.map(v => Math.round(v * 1e5) / 1e5), ra = (d, p, m) => ({ ten: d.ten, khu: d.khu, diem: tron(p), m });
/** Đường gần một điểm nhất. `diem` trả về nằm trên ĐƯỜNG, làm tròn theo từng quãng 50 m, nên không phải chỗ khách đứng. */
export function ganNhat(ds, cho, n = 4) {
  const cx = Math.cos(cho[0] * Math.PI / 180), U = 111320, ket = [];
  for (const d of ds) {
    const f = d.net[0], dy = (d.goc[0] + f[0] * DV - cho[0]) * U, dx = (d.goc[1] + f[1] * DV - cho[1]) * U * cx; if (Math.abs(dy) > 9000 || Math.abs(dx) > 9000) continue; // đường nào bắt đầu cách hơn 9 km thì khỏi xét
    let hay = Infinity, o; for (const net of d.net) { const p = giai(d, net); let dai = 0; for (let i = 0; i < p.length - (p.length > 1); i++) { const a = p[i], b = p[i + 1] ?? a, ax = (a[1] - cho[1]) * U * cx, ay = (a[0] - cho[0]) * U, vx = (b[1] - a[1]) * U * cx, vy = (b[0] - a[0]) * U, l2 = vx * vx + vy * vy, l = Math.sqrt(l2), t = l2 ? Math.max(0, Math.min(1, -(ax * vx + ay * vy) / l2)) : 0, m = Math.hypot(ax + vx * t, ay + vy * t); if (m < hay) { hay = m; o = { p, s: dai + l * t }; } dai += l; } }
    if (hay < 5000) ket.push([hay, d, o]);
  }
  return ket.sort((a, b) => a[0] - b[0]).slice(0, n).map(([m, d, o]) => ra(d, tai(o.p, Math.round(o.s / 50) * 50, U, cx), Math.round(m)));
}
/** Điểm cách đầu nét s mét. */
function tai(p, s, U, cx) { for (let i = 1; i < p.length; i++) { const l = Math.hypot((p[i][0] - p[i - 1][0]) * U, (p[i][1] - p[i - 1][1]) * U * cx); if (s <= l) { const t = l ? s / l : 0; return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t]; } s -= l; } return p.at(-1); }
/** Gõ không dấu cũng ra, gõ kèm tên phường cũng được ("nguyen trai ben thanh"). Trùng tên thì đường gần quán lên trước. */
export function timDuong(ds, chu, n = 8) {
  const q = boDau(chu.trim()).replace(/[,.]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^(duong|d) (?=\D)/, ''); if (q.length < 2) return [];
  const diem = d => { if (d.tim === q) return 0; if (d.tim.startsWith(q)) return 1; if (q.startsWith(d.tim + ' ')) { const du = q.slice(d.tim.length + 1).replace(/^(phuong|xa|p) /, ''); return d.timKhu.startsWith(du) ? 0 : 9; } return d.tim.includes(' ' + q) ? 2 : 9; };
  const co = []; for (const d of ds) { const k = diem(d); if (k < 9) co.push([k, d]); } const giua = d => { const dai = d.net.reduce((a, b) => (b.length > a.length ? b : a)), p = giai(d, dai); return p[p.length >> 1]; };
  return co.map(([k, d]) => { const p = giua(d); return [k, km(p, d.goc), d, p]; }).sort((a, b) => a[0] - b[0] || (a[0] ? a[2].ten.length - b[2].ten.length : 0) || a[1] - b[1]).slice(0, n).map(([, , d, p]) => ra(d, p));
}
export const layGPS = () => new Promise((ok, hong) => { if (!navigator.geolocation) return hong(new Error('khong_ho_tro')); navigator.geolocation.getCurrentPosition(p => { gps = [p.coords.latitude, p.coords.longitude]; ok(gps); }, hong, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }); });
export const chuDiaChi = d => [d.loai === 'cc' && d.toa ? d.toa : '', `${d.so} ${d.duong}`, d.khu].filter(Boolean).join(', ');
