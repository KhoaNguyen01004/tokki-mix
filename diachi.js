// Tìm địa chỉ ngay trên máy khách. Tọa độ GPS chỉ nằm trong biến `gps` dưới đây, không lưu, không gửi, trừ khi khách tự bật cho đơn đó.
import { boDau, km } from './logic.js';
let kho, gps = null;
export const viTri = () => gps, quenViTri = () => { gps = null; };
export const taiDuong = id => (kho ??= fetch(`assets/duong/${id}.json`).then(r => r.json()).then(d => d.duong.map(([ten, k, ...p]) => ({ ten, khu: d.khu[k], tim: boDau(ten), p: Array.from({ length: p.length / 2 }, (_, i) => [d.goc[0] + p[i * 2] / 1e4, d.goc[1] + p[i * 2 + 1] / 1e4]) }))).catch(e => { kho = null; throw e; }));
const tron = p => [Math.round(p[0] * 1e4) / 1e4, Math.round(p[1] * 1e4) / 1e4], ra = (d, p, m) => ({ ten: d.ten, khu: d.khu, diem: tron(p), m });
/** Đường gần một điểm nhất. `diem` trả về là điểm trên ĐƯỜNG (cách nhau khoảng 45 m), không phải chỗ khách đứng. */
export function ganNhat(ds, cho, n = 4) { return ds.map(d => { let b = d.p[0], m = Infinity; for (const p of d.p) { const x = km(p, cho) * 1000; if (x < m) { m = x; b = p; } } return ra(d, b, Math.round(m)); }).sort((a, b) => a.m - b.m).slice(0, n); }
/** Gõ không dấu cũng ra; ưu tiên tên bắt đầu bằng chữ đã gõ. */
export function timDuong(ds, chu, n = 6) { const q = boDau(chu.trim()).replace(/^(duong|d\.)\s+/, ''); if (q.length < 2) return []; const diem = d => { const t = d.tim.replace(/^duong\s+/, ''); return t === q ? 0 : t.startsWith(q) ? 1 : t.includes(' ' + q) ? 2 : d.tim.includes(q) ? 3 : 9; }; return ds.map(d => [diem(d), d]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0] || a[1].ten.length - b[1].ten.length).slice(0, n).map(([, d]) => ra(d, d.p[d.p.length >> 1])); }
export const layGPS = () => new Promise((ok, hong) => { if (!navigator.geolocation) return hong(new Error('khong_ho_tro')); navigator.geolocation.getCurrentPosition(p => { gps = [p.coords.latitude, p.coords.longitude]; ok(gps); }, hong, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }); });
export const chuDiaChi = d => [d.loai === 'cc' && d.toa ? d.toa : '', `${d.so} ${d.duong}`, d.khu].filter(Boolean).join(', ');
