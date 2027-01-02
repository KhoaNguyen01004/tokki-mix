// Hiệu ứng theo mùa vẽ trên canvas: tuyết, cánh hoa, pháo hoa, bong bóng, đom đóm, dơi... Không bắt chuột, tự nghỉ khi trang ẩn, tự bớt hạt khi máy đuối.
import { mua, hieuUngBat } from './mua.js';
import { may } from './chung.js';
const TAU = Math.PI * 2, ng = (a, b) => a + Math.random() * (b - a), mot = a => a[Math.random() * a.length | 0], giam = matchMedia('(prefers-reduced-motion: reduce)');
/** Mỗi mùa: [kiểu bay, tỉ lệ số hạt, các hình]. Hình là tên ảnh, hoặc màu cho hạt tự vẽ. phao: bắn pháo hoa với các màu này. suong: màu sương là là dưới đáy. */
const MUA_HU = {
  'nam-moi': { hat: [['vun', .8, '#f5b93a', '#5b59c9', '#ff6f7f', '#8f8bea', '#37b3a4']], phao: ['#e89a10', '#5250c8', '#e8466a', '#1f9f8f'] },
  tet: { hat: [['canh', .8, 'roi0', 'roi1'], ['canh', .14, 'hoa'], ['bui', .4, '#e9a51c']] },
  'tinh-nhan': { hat: [['canh', .5, 'roi0', 'roi1'], ['len', .4, 'hoa'], ['bui', .3, '#f2557f']] },
  'phu-nu': { hat: [['canh', .85, 'roi0', 'roi1'], ['bui', .35, '#c86ad8']] },
  'dai-le': { hat: [['canh', .3, 'hoa'], ['bui', .45, '#f0a818']], phao: ['#d8141f', '#f0a010', '#e8502a'] },
  'thieu-nhi': { hat: [['bong', .5, '#2ea8e6', '#ff8ab0', '#7ccf6a'], ['vun', .35, '#ff5a5f', '#ffc42e', '#2ea8e6', '#4cc36a'], ['canh', .1, 'hoa']] },
  'trung-thu': { hat: [['dom', .75, '#f0960a', '#ffc23a'], ['canh', .2, 'hoa']] },
  halloween: { hat: [['doi', .13, 'hoa'], ['bui', .6, '#f07814', '#7a3fb0']], suong: '122,72,160' },
  'nha-giao': { hat: [['canh', .85, 'roi0', 'roi1'], ['bui', .25, '#9cbc3a']] },
  noel: { hat: [['tuyet', 1.7, '#ffffff'], ['canh', .16, 'hoa']] },
};
const kho = {};
const anh = ten => (kho[ten] ??= Object.assign(new Image(), { src: `assets/img/mon/mua-${mua.id}-${ten}.webp` }));
/** Đốm sáng mềm, tạo một lần cho mỗi màu. Đây là phần "phát sáng". */
function dom(mau, loi = .25) {
  return (kho[mau + loi] ??= (() => { const c = document.createElement('canvas'), n = c.width = c.height = 64, g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, mau); r.addColorStop(loi, mau); r.addColorStop(Math.min(.98, loi + .12), mau + '66'); r.addColorStop(1, mau + '00'); g.fillStyle = r; g.fillRect(0, 0, n, n); return c; })());
}
/** Bông tuyết tròn, mép mềm ngả xanh rất nhạt để còn thấy trên nền sáng. */
const tuyet = () => (kho.tuyet ??= (() => { const c = document.createElement('canvas'), n = c.width = c.height = 64, g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#ffffff'); r.addColorStop(.42, '#ffffff'); r.addColorStop(.62, 'rgba(240,248,253,.85)'); r.addColorStop(.8, 'rgba(178,208,228,.3)'); r.addColorStop(1, 'rgba(150,190,216,0)'); g.fillStyle = r; g.fillRect(0, 0, n, n); return c; })());
const bong = mau => (kho['b' + mau] ??= (() => { const c = document.createElement('canvas'), n = c.width = c.height = 96, g = c.getContext('2d'), r = g.createRadialGradient(48, 48, 20, 48, 48, 46); r.addColorStop(0, mau + '00'); r.addColorStop(.75, mau + '22'); r.addColorStop(.94, mau + 'aa'); r.addColorStop(1, mau + '00'); g.fillStyle = r; g.fillRect(0, 0, n, n); g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(32, 28, 9, 5, -.7, 0, TAU); g.fill(); g.beginPath(); g.arc(66, 68, 3, 0, TAU); g.fill(); return c; })());

let lop = [], W = 0, H = 0, D = 1, hat = [], tia = [], cho = '', khung = 0, truoc = 0, gio = 0, kePhao = 0, suc = 1, cham = 16, dem = 0, cong = 0;
const cf = () => MUA_HU[mua?.id];
function tao(o, dau) {
  const [k, , ...h] = o, z = ng(.45, 1.35), p = { k, h: mot(h), z, x: ng(-.05, 1.05) * W, y: dau ? ng(-.1, 1) * H : -40, r: ng(0, TAU), q: ng(0, TAU), v: ng(.7, 1.3), t: ng(0, 9), truoc: cho === 'dau' && z > 1.2 };
  if (k === 'len' || k === 'bong' || k === 'bui') p.y = dau ? ng(0, 1.1) * H : H + 40; if (k === 'dom') p.y = ng(.05, .98) * H; if (k === 'doi') { p.d = Math.random() < .5 ? 1 : -1; p.x = dau ? ng(0, 1) * W : p.d > 0 ? -60 : W + 60; p.y = ng(.02, cho === 'phoi' ? .4 : .17) * H; } return p;
}
const soHat = () => Math.round(Math.min(cho === 'phoi' ? 46 : 92, Math.max(cho === 'phoi' ? 18 : 30, W * H / (cho === 'phoi' ? 17000 : 13500))) * suc * (cho === 'nhe' ? .5 : 1));
function raiHat() { const n = soHat(); hat = (cf()?.hat ?? []).flatMap(o => Array.from({ length: Math.max(1, Math.round(n * o[1])) }, () => Object.assign(tao(o, true), { o }))); }
function co() { const el = lop[0]; if (!el) return; const w = el.clientWidth, h = el.clientHeight; if (w === W && h === H) return; W = w; H = h; D = Math.min(devicePixelRatio || 1, 1.6); for (const c of lop) { c.width = W * D; c.height = H * D; } raiHat(); }

/** Nổ một chùm hạt của mùa này tại (x, y) trên màn hình: chạm Tokki, lấy set. */
export function no(x, y, n = 16) { if (!lop.length || !cf()) return; const b = lop[0].getBoundingClientRect(), h = cf().hat[0], dung = h[0] === 'tuyet' ? ['canh', 0, 'hoa'] : h; for (let i = 0; i < n; i++) { const a = ng(0, TAU), v = ng(90, 300); tia.push({ hinh: mot(dung.slice(2)), k: dung[0], x: x - b.left, y: y - b.top, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 130, t: 0, l: ng(.9, 1.5), r: ng(0, TAU), s: ng(13, 24) }); } }
function phao() { const x = ng(.12, .9) * W, y = ng(.1, cho === 'phoi' ? .34 : .42) * H, mau = mot(cf().phao), m2 = mot(cf().phao), n = W < 700 ? 26 : 40, to = ng(.75, 1.15) * Math.min(1, W / 900 + .35); for (let i = 0; i < n; i++) { const a = i / n * TAU + ng(-.05, .05), v = (i % 3 ? ng(170, 200) : ng(90, 115)) * to; tia.push({ phao: 1, mau: i % 3 ? mau : m2, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, l: ng(1.1, 1.6), s: ng(1.6, 2.6) }); } tia.push({ chop: 1, mau, x, y, vx: 0, vy: 0, t: 0, l: .45, s: 90 * to }); }

const veAnh = (g, im, x, y, s, r, lat = 1) => { const w = im.naturalWidth ?? im.width; if (!w || im.complete === false) return; const h = (im.naturalHeight ?? im.height) / w * s; g.translate(x, y); g.rotate(r); g.scale(lat, 1); g.drawImage(im, -s / 2, -h / 2, s, h); g.setTransform(D, 0, 0, D, 0, 0); };
function veHat(g, p, dt) {
  const z = p.z; p.t += dt; g.globalAlpha = 1;
  switch (p.k) {
    case 'tuyet': { p.y += (26 + 46 * z) * p.v * dt; p.x += (gio * 26 * z + Math.sin(p.t * .9 + p.q) * 12) * dt; const s = (z > 1.2 ? 20 : 5 + 9 * z) * (.7 + .4 * p.v); g.globalAlpha = z > 1.2 ? .8 : .55 + .4 * z / 1.3; g.drawImage(tuyet(), p.x - s / 2, p.y - s / 2, s, s); break; }
    case 'canh': { p.y += (30 + 30 * z) * p.v * dt; p.x += (gio * 34 * z + Math.sin(p.t * 1.3 + p.q) * 30) * dt; p.r += (.5 + .5 * Math.sin(p.t * .7 + p.q)) * p.v * dt; g.globalAlpha = Math.min(.95, .6 + .35 * z); const l = p.h.startsWith('roi') ? Math.cos(p.t * 1.5 * p.v + p.q) : 1; veAnh(g, anh(p.h), p.x, p.y, 15 + 13 * z, p.r + Math.sin(p.t + p.q) * .4, Math.abs(l) < .16 ? .16 : l); break; }
    case 'len': p.y -= (20 + 26 * z) * p.v * dt; p.x += Math.sin(p.t * 1.1 + p.q) * 16 * dt; g.globalAlpha = .75; veAnh(g, anh(p.h), p.x, p.y, 10 + 14 * z, Math.sin(p.t + p.q) * .25); break;
    case 'bong': { p.y -= (24 + 24 * z) * p.v * dt; p.x += (Math.sin(p.t * .9 + p.q) * 18 + gio * 12) * dt; const s = 14 + 32 * z * p.v; g.globalAlpha = .85; g.drawImage(bong(p.h), p.x - s / 2, p.y - s / 2, s, s); break; }
    case 'bui': { p.y -= (8 + 14 * z) * p.v * dt; p.x += (Math.sin(p.t * .8 + p.q) * 14 + gio * 10) * dt; const s = 5 + 9 * z; g.globalAlpha = (.35 + .35 * Math.sin(p.t * 2.2 + p.q)) * .9; g.drawImage(dom(p.h, .12), p.x - s / 2, p.y - s / 2, s, s); break; }
    case 'dom': { p.x += Math.sin(p.t * .5 + p.q) * 22 * dt; p.y += Math.cos(p.t * .43 + p.q * 2) * 18 * dt; const a = Math.max(0, Math.sin(p.t * 1.3 * p.v + p.q)), s = (16 + 20 * z) * (.7 + .3 * a); g.globalAlpha = a * .5; g.drawImage(dom(p.h, .02), p.x - s, p.y - s, s * 2, s * 2); g.globalAlpha = a; const u = 3 + 3 * z; g.drawImage(dom(p.h, .5), p.x - u, p.y - u, u * 2, u * 2); break; }
    case 'vun': { p.y += (38 + 34 * z) * p.v * dt; p.x += (Math.sin(p.t * 1.6 + p.q) * 26 + gio * 20) * dt; const a = 5 + 4 * z; g.globalAlpha = .9; g.translate(p.x, p.y); g.rotate(p.r + p.t * p.v * 1.4); g.scale(1, Math.cos(p.t * 4 * p.v + p.q)); g.fillStyle = p.h; g.fillRect(-a / 2, -a * .8, a, a * 1.6); g.setTransform(D, 0, 0, D, 0, 0); break; }
    case 'doi': { p.x += p.d * (60 + 50 * z) * p.v * dt; p.y += Math.sin(p.t * 1.7 + p.q) * 20 * dt; g.globalAlpha = .8; const s = 24 + 26 * z, im = anh(p.h), w = im.naturalWidth; if (w) { const h = im.naturalHeight / w * s, v = .55 + .45 * Math.abs(Math.sin(p.t * 9 * p.v)); g.drawImage(im, p.x - s / 2, p.y - h * v / 2, s, h * v); } if (p.x < -70 || p.x > W + 70) Object.assign(p, tao(p.o), { o: p.o }); return; }
  }
  if (p.y > H + 45 || p.y < -60 || p.x < -70 || p.x > W + 70) { const m = tao(p.o); if (p.k === 'dom' || p.x < -70 || p.x > W + 70) { m.x = p.x < 0 ? W + 40 : p.x > W ? -40 : m.x; m.y = p.k === 'dom' ? ng(.05, .95) * H : Math.min(H, Math.max(0, p.y)); } Object.assign(p, m, { o: p.o }); }
}
function veTia(g, p, dt) {
  p.t += dt; const k = p.t / p.l; if (k >= 1) return false; if (p.chop) { const s = p.s * (1 + k); g.globalAlpha = .55 * (1 - k); g.drawImage(dom(p.mau, .02), p.x - s, p.y - s, s * 2, s * 2); return true; }
  const c = Math.exp(-(p.phao ? 1.5 : 1.9) * dt); p.vx *= c; p.vy = p.vy * c + (p.phao ? 62 : 210) * dt; p.x += p.vx * dt; p.y += p.vy * dt;
  if (p.phao) { const a = 1 - k ** 2; g.globalAlpha = a * .4; g.drawImage(dom(p.mau, .05), p.x - 11, p.y - 11, 22, 22); g.globalAlpha = a; g.strokeStyle = p.mau; g.lineWidth = p.s; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .07, p.y - p.vy * .07); g.stroke(); return true; }
  g.globalAlpha = Math.min(1, (1 - k) * 2.5); if (p.hinh[0] === '#') { g.drawImage(p.k === 'bong' ? bong(p.hinh) : dom(p.hinh, .5), p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); } else veAnh(g, anh(p.hinh), p.x, p.y, p.s, p.r + p.t * 3); return true;
}
function ve(t) {
  khung = 0; const t0 = performance.now(); if (!lop.length || document.hidden) return; if (!lop[0].isConnected) return tat(); const dt = Math.min(.05, (t - truoc) / 1000); cham += (t - truoc - cham) * .04; truoc = t; co(); const C = cf(), nghi = cho === 'phoi' && may.nhanh;
  if (++dem > 90 && (cham > 45 || cong > 6) && suc > .4) { suc *= .65; dem = 0; raiHat(); } // dưới khoảng 22 hình một giây, hoặc vẽ tốn quá 6 ms, thì bớt hạt
  gio = Math.sin(t / 5200) * .7 + Math.sin(t / 1900) * .3; const g = lop.map(c => { const x = c.getContext('2d'); x.setTransform(D, 0, 0, D, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, W, H); return x; });
  if (!nghi && C) {
    if (C.suong) for (let i = 0; i < 5; i++) { const x = ((i / 5 * W * 1.5 + t * (.012 + i * .004)) % (W * 1.5)) - W * .25, y = H - 12 + Math.sin(t / 2600 + i) * 10, R = Math.max(150, W * .24), r = g[0].createRadialGradient(x, y, 0, x, y, R); r.addColorStop(0, `rgba(${C.suong},.26)`); r.addColorStop(1, `rgba(${C.suong},0)`); g[0].fillStyle = r; g[0].fillRect(x - R, y - R, R * 2, R * 2); }
    for (const p of hat) veHat(g[p.truoc ? 1 : 0] ?? g[0], p, dt); if (C.phao && cho !== 'nhe' && t > kePhao) { if (kePhao) phao(); kePhao = t + ng(1700, 3600); }
  }
  tia = tia.filter(p => veTia(g[1] ?? g[0], p, dt)); cong += (performance.now() - t0 - cong) * .05; khung = requestAnimationFrame(ve);
}
function tat() { cancelAnimationFrame(khung); khung = 0; for (const c of lop) c.remove(); lop = []; tia = []; W = H = 0; }
/** Đặt hiệu ứng cho một màn: 'dau' trang đầu (một lớp sau chữ, vài hạt bay phía trước), 'phoi' nằm trên quầy 3D, 'nhe' các trang giỏ, đơn: chỉ sau chữ và ít hạt. */
export function hieuUng(kieu = cho) {
  tat(); cho = kieu; if (!mua || !cf() || !hieuUngBat || giam.matches) return; for (const k in kho) if (!/^[#b]|tuyet/.test(k)) delete kho[k]; const cha = kieu === 'phoi' ? document.getElementById('san') : document.body; if (!cha) return;
  lop = (kieu === 'dau' ? ['sau', 'truoc'] : [kieu === 'phoi' ? 'san' : 'sau']).map(k => { const c = document.createElement('canvas'); c.className = `hu hu-${k}`; c.setAttribute('aria-hidden', 'true'); cha.append(c); return c; }); truoc = performance.now(); dem = 0; kePhao = truoc + 700; co(); khung = requestAnimationFrame(ve);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && lop.length && !khung) { truoc = performance.now(); cham = 16; khung = requestAnimationFrame(ve); } });
addEventListener('doi-mua', () => hieuUng()); giam.addEventListener('change', () => hieuUng());
export const doHieuUng = () => ({ hat: hat.length, tia: tia.length, cham: Math.round(cham), cong: +cong.toFixed(2), suc, lop: lop.length }); // để kiểm thử
