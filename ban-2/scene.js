// Quán 3D: dãy quầy, khay nguyên liệu, tô trượt theo từng quầy, Tokki đứng bếp. Mọi thứ dựng từ dữ liệu quán nên quán khác dùng lại được.
import * as T from './vendor/three.js';
import * as K from './vatlieu.js';
import { maOf } from './logic.js';
import { Rabbit, Sparks } from './tokki.js';
import { mua } from './mua.js';
const TT = mua && await import('./trangtri.js'); // ngày thường thì không tải đồ trang trí

const V = (x, y, z) => new T.Vector3(x, y, z), { clamp, lerp } = T.MathUtils, any = a => a[Math.random() * a.length | 0];
const ease = { out: t => 1 - (1 - t) ** 3, inOut: t => t * t * (3 - 2 * t), back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2 };
let calm = false; const views = new Set(); // calm: máy bật giảm chuyển động hoặc khách chọn "Đi nhanh"
export function setCalm(v) { calm = v; views.forEach(w => w.wake()); }
const PHONE = matchMedia('(max-width: 899px)').matches;

const loader = new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder), kho = {}, aos = {}; let tokki;
/** Bỏ vật liệu nặng, chỉ giữ màu ở đỉnh. */
const nhe = g => { const plain = new Map(); g.scene.traverse(o => { if (o.isMesh) { if (!plain.has(o.material)) plain.set(o.material, new T.MeshStandardMaterial({ vertexColors: true, roughness: o.material.roughness, metalness: 0 })); o.material = plain.get(o.material); } }); return g; };
export const loadTokki = () => (tokki ??= loader.loadAsync('assets/3d/tokki.glb').then(nhe));
/** Trang phục theo mùa; không tải được thì Tokki mặc đồ bếp như thường. */
export const loadAo = (ma = mua?.id) => (ma ? (aos[ma] ??= loader.loadAsync(`assets/3d/ao/${ma}.glb`).then(nhe).catch(() => null)) : null);
/** Tải một miếng nguyên liệu, đưa về tâm, cạnh dài nhất bằng 1, đáy nằm ở y = 0. Mỗi mẫu chỉ tải một lần. */
export const mau = id => (kho[id] ??= loader.loadAsync(`assets/3d/mon/${id}.glb`).then(({ scene: g }) => { const b = new T.Box3().setFromObject(g), s = b.getSize(V(0, 0, 0)), c = b.getCenter(V(0, 0, 0)), k = 1 / Math.max(s.x, s.y, s.z), w = new T.Group(); g.position.set(-c.x * k, -b.min.y * k, -c.z * k); g.scale.setScalar(k); w.add(g); w.userData.d = [s.x * k, s.y * k, s.z * k]; return w; }));
export const taiMau = async looks => { const ids = [...new Set(looks.map(l => l?.m).filter(Boolean))], g = await Promise.all(ids.map(mau)); return Object.fromEntries(ids.map((id, i) => [id, g[i]])); };

/** Khung cảnh chung: ánh sáng, bóng, tự co theo khung chứa, chỉ vẽ khi đang nhìn thấy. */
class View {
  constructor(canvas) {
    this.canvas = canvas;
    this.r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true }); this.scale = 1;
    this.r.toneMapping = T.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.04;
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFShadowMap;
    this.scene = new T.Scene();
    const pm = new T.PMREMGenerator(this.r); this.scene.environment = pm.fromScene(new T.RoomEnvironment(), .04).texture; this.scene.environmentIntensity = .42; pm.dispose();
    this.scene.add(new T.HemisphereLight('#fff6ea', '#d9a48c', .5));
    const sun = this.sun = new T.DirectionalLight('#ffeacf', 3); sun.position.set(-4.5, 9, 4.5); sun.castShadow = true;
    sun.shadow.mapSize.setScalar(PHONE ? 1024 : 2048); sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true; sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
    Object.assign(sun.shadow.camera, { left: -5.6, right: 5.6, top: 6, bottom: -6, near: 1, far: 26 }); this.scene.add(sun, sun.target);
    this.cam = new T.PerspectiveCamera(27, 1, .5, 90); this.shot = { elev: 45, azim: 0, dist: 14, x: 0, y: 0, z: 0 };
    this.tweens = new Set(); this.count = 0; this.seen = true; this.last = 0; views.add(this);
    new IntersectionObserver(es => { this.seen = es.at(-1).isIntersecting; this.wake(); }).observe(canvas);
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(canvas);
    document.addEventListener('visibilitychange', () => this.wake());
  }
  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return;
    this.r.setPixelRatio(Math.max(Math.min(devicePixelRatio, 1.6), Math.min(devicePixelRatio, 2.4) * this.scale)); // không bao giờ thấp hơn 1.6 điểm ảnh, thấp hơn là nhìn mờ
    this.r.setSize(w, h, false); const [tren, duoi] = this.chua ?? [0, 0], H = Math.max(80, h - tren - duoi); this.cam.aspect = w / H; this.cam.setViewOffset(w, H, 0, -tren, w, h); this.cam.updateProjectionMatrix(); this.reframe?.(); this.aim(); this.wake();
  }
  /** Tìm khoảng cách và tâm nhìn để mọi điểm trong `pts` lọt khung, chừa lề. */
  frame(pts, elev, azim, margin = .94) {
    const e = elev * Math.PI / 180, a = azim * Math.PI / 180, back = V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
    const right = V(Math.cos(a), 0, -Math.sin(a)), up = back.clone().cross(right), tv = Math.tan(this.cam.fov * Math.PI / 360) * margin, th = tv * this.cam.aspect;
    const c = pts.reduce((s, p) => s.add(p), V(0, 0, 0)).divideScalar(pts.length); let dist = 10;
    for (let i = 0; i < 24; i++) {
      const q = pts.map(p => { const d = p.clone().sub(c); return [d.dot(right), d.dot(up), d.dot(back)]; });
      dist = Math.max(...q.map(([x, y, z]) => Math.max(Math.abs(x) / th, Math.abs(y) / tv) + z));
      const n = k => q.map(s => s[k] / (dist - s[2])), mid = v => (Math.max(...v) + Math.min(...v)) / 2;
      c.addScaledVector(right, mid(n(0)) * dist).addScaledVector(up, mid(n(1)) * dist);
    }
    return { elev, azim, dist, x: c.x, y: c.y, z: c.z };
  }
  aim(s = this.shot) {
    const e = s.elev * Math.PI / 180, a = s.azim * Math.PI / 180;
    this.cam.position.set(s.x + s.dist * Math.sin(a) * Math.cos(e), s.y + s.dist * Math.sin(e), s.z + s.dist * Math.cos(a) * Math.cos(e)); this.cam.lookAt(s.x, s.y, s.z); this.cam.updateMatrixWorld();
  }
  moveCam(to, d, fn = ease.inOut) { const from = { ...this.shot }; return this.tween(d, t => { for (const k in to) this.shot[k] = lerp(from[k], to[k], t); }, fn); }
  tween(d, fn, e = ease.out) {
    if (calm) { fn(1); this.wake(); return Promise.resolve(); }
    return new Promise(done => { this.tweens.add({ t: 0, d, fn, e, done }); this.wake(); });
  }
  /** Máy đuối thì giảm độ nét từng nấc; giảm mà không nhanh hơn (máy tự khóa 30 hình) thì trả lại. */
  pace(gap) {
    if (this.locked || gap > 250 || this.ranh?.()) return; this.lag = lerp(this.lag ?? 16, gap, .05); if (++this.count < 70) return;
    if (this.before) { if (this.lag > this.before * .92) { this.scale /= .82; this.locked = true; this.resize(); } this.before = 0; this.count = 0; }
    else if (this.lag > 36 && this.scale > .68) { this.before = this.lag; this.scale *= .82; this.count = 0; this.resize(); }
  }
  /** Chờ `d` giây nhưng dừng ngay khi `stop()` đúng. */
  async pause(d, stop) { for (let t = 0; t < d && !stop?.() && !calm; t += .1) await this.wait(.1); }
  wait(d) { return calm ? Promise.resolve() : this.tween(d, () => {}); }
  wake() { this.dirty = 3; if (!this.raf && this.seen && !document.hidden) { this.last = performance.now(); this.raf = requestAnimationFrame(t => this.tick(t)); } }
  tick(now) {
    this.raf = 0; if (!this.seen || document.hidden) return;
    const gap = now - this.last; if (gap < (this.ranh?.() ? 30 : 10)) { this.raf = requestAnimationFrame(t => this.tick(t)); return; } // màn 120 Hz: vẽ 60 hình là đủ; lúc đứng yên chỉ cần 30 hình, đỡ nóng máy
    const dt = Math.min(.05, gap / 1000); this.last = now; this.pace(gap);
    for (const w of [...this.tweens]) { w.t += dt; const k = Math.min(1, calm ? 1 : w.t / w.d); w.fn(w.e(k)); if (k === 1) { this.tweens.delete(w); w.done(); } }
    this.update(dt, now / 1000); this.aim(); this.r.render(this.scene, this.cam); this.dirty--;
    if (!calm || this.tweens.size || this.dirty > 0) this.raf = requestAnimationFrame(t => this.tick(t));
  }
}


/* ---------- quán ---------- */
/** Màu tường và mái hiên: ngày lễ lấy theo màu của trang (style.css). */
const mauTrang = k => getComputedStyle(document.documentElement).getPropertyValue(k).trim(), MAU = mua ? { gach: ['--kem', '--vien', '--giay'].map(mauTrang), soc: ['--sua', '--do'].map(mauTrang) } : { gach: ['#fbe3dc', '#f7d3ca', '#fdeae3'], soc: ['#fff6ec', '#b3202e'] };
// Từ gần tới xa: tủ kính, hai hàng khay, mặt bàn có tô, Tokki, tường quán. Đơn vị: tô rộng khoảng 4,7.
const COT = 1.84, SO_COT = 4, D = COT * SO_COT + .3, HANG = [3.12, 4.72], SAU = -3.5, SAN = -.72, CAO = 2.7, CO = .95; // CO: cỡ tô
const ve = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = 'srgb'; t.anisotropy = 4; return t; };
const lap = t => { t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
const vanGo = () => lap(ve(512, 512, (g, w, h) => { const r = K.rng(5); for (let i = 0; i < 5; i++) { g.fillStyle = ['#c48752', '#cf9562', '#bf814d', '#d09a68', '#c68b58'][i]; g.fillRect(0, i * h / 5, w, h / 5 - 2); } for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(${r() < .5 ? '92,48,20' : '236,188,140'},${.05 + r() * .12})`; g.lineWidth = .6 + r() * 1.8; g.beginPath(); let y = r() * h; g.moveTo(0, y); for (let x = 0; x <= w; x += 64) g.lineTo(x, y += (r() - .5) * 5); g.stroke(); } }));
const gach = mau => lap(ve(256, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = -1; x < 3; x++) { g.fillStyle = mau[(x + y * 2 + 4) % mau.length]; g.beginPath(); g.roundRect(x * 128 + (y % 2) * 64 + 3, y * 64 + 3, 122, 58, 5); g.fill(); } }));
const inox = new T.MeshStandardMaterial({ color: '#cfd2d4', metalness: .8, roughness: .32 }), the = {};
/** Thẻ tên cắm trước khay, như ở quầy thật. */
const theTen = ten => (the[ten] ??= new T.MeshBasicMaterial({ toneMapped: false, map: ve(256, 88, (g, w, h) => { g.fillStyle = '#fffdf8'; g.fillRect(0, 0, w, h); g.fillStyle = '#b3202e'; g.fillRect(0, 0, w, 10); g.fillStyle = '#3b1713'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 42px Nunito, sans-serif'; g.fillText(ten, w / 2, h / 2 + 7, w - 18); }) }));

/** Khói: đốm mềm nở to rồi tan, dùng khi Tokki phóng đi. */
class Khoi {
  constructor(scene) { const map = ve(64, 64, g => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.5, 'rgba(250,244,240,.92)'); r.addColorStop(.78, 'rgba(196,178,168,.55)'); r.addColorStop(1, 'rgba(180,160,150,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }); this.ds = Array.from({ length: 60 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false })); s.visible = false; scene.add(s); return s; }); this.i = 0; }
  phut(x, y, z, n = 1, to = .8, vx = 0) { for (let k = 0; k < n; k++) { const s = this.ds[this.i++ % this.ds.length]; s.t = 0; s.dai = .42 + Math.random() * .3; s.to = to * (.7 + Math.random() * .6); s.v = [vx + (Math.random() - .5) * 1.6, .5 + Math.random() * 1.1, (Math.random() - .5) * .8]; s.position.set(x + (Math.random() - .5) * .4, y + (Math.random() - .5) * .3, z + (Math.random() - .5) * .3); s.visible = true; } }
  update(dt) { for (const s of this.ds) if (s.visible) { s.t += dt; const k = s.t / s.dai; if (k >= 1) { s.visible = false; continue; } s.position.x += s.v[0] * dt; s.position.y += s.v[1] * dt; s.position.z += s.v[2] * dt; s.scale.setScalar(s.to * (.45 + .9 * k)); s.material.opacity = .95 * (1 - k) ** .9; } }
}

export class Quay extends View {
  static async mo(canvas, quan, mon) {
    const looks = [...mon.buoc.flatMap(b => b.chon), ...mon.kem].map(o => quan.nguyen_lieu[o.id].look).filter(Boolean), [g, lib, ao] = await Promise.all([loadTokki(), taiMau(looks), loadAo(), document.fonts?.ready]);
    const v = new Quay(canvas); Object.assign(v, { quan, mon, lib, i: 0, mieng: new Map(), khay: new Map(), quay: [], muon: [], lan: 0 }); v.cuon = mon.vat === 'cuon'; v.co = v.cuon ? 1.14 : CO; v.lanCuon = 0; v.dung(); v.tokki = new Rabbit(g, { tilt: -.2 }); if (ao) v.tokki.mac(ao); v.tokki.o.scale.setScalar(1.06); v.tokki.o.position.set(5, SAN, SAU); v.scene.add(v.tokki.o); v.sparks = new Sparks(v.scene); if (mua) new T.TextureLoader().loadAsync(`assets/img/mon/mua-${mua.id}-hoa.webp`).then(t => { t.colorSpace = 'srgb'; v.sparks.map.mua = t; }).catch(() => {}); v.khoi = new Khoi(v.scene); v.ray = new T.Raycaster();
    v.chua = [innerWidth < 900 ? 30 : 34, innerWidth < 900 && innerHeight > 460 ? 20 : 0]; v.reframe = () => { v.shot = v.goc(v.xong); }; v.resize(); v.vao(); return v;
  }
  them(geo, mat, x, y, z, bong, cha = this.scene) { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.receiveShadow = true; m.castShadow = !!bong; cha.add(m); return m; }
  dung() {
    const n = this.mon.buoc.length, dai = (n + 3) * D, x0 = (n - 1) * D / 2, H = (w, h, d) => new T.BoxGeometry(w, h, d), go = vanGo(); go.repeat.set(dai / 7, .8); this.quay = this.mon.buoc.map((_, i) => ({ x: i * D }));
    // mặt bàn gỗ, viền inox, lòng tủ
    this.them(H(dai, .4, 4.75), new T.MeshPhysicalMaterial({ map: go, roughness: .5, clearcoat: .35, clearcoatRoughness: .4 }), x0, -.2, -.2); this.them(H(dai, .3, .1), inox, x0, -.12, 2.22); this.them(H(dai, .1, 3.6), new T.MeshStandardMaterial({ color: '#777b7e', metalness: .6, roughness: .5 }), x0, -.52, 3.95);
    this.them(H(dai, 1.4, .16), new T.MeshStandardMaterial({ color: '#8f1d28', roughness: .6 }), x0, -.86, 5.72); this.them(H(dai, .1, .3), new T.MeshStandardMaterial({ color: '#e9b75f', metalness: .7, roughness: .35 }), x0, -.12, 5.72);
    // kính nghiêng che khay, nẹp inox trên và trụ ở ranh giới các quầy
    const nghieng = -.62, cao = 2.05, zk = 5.72, vet = lap(ve(512, 128, (g, w, h) => { g.clearRect(0, 0, w, h); for (const [x, r, a] of [[60, 44, .5], [130, 16, .35], [330, 70, .4], [430, 12, .3]]) { const l = g.createLinearGradient(x, 0, x + r, 0); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(.5, `rgba(255,255,255,${a})`); l.addColorStop(1, 'rgba(255,255,255,0)'); g.save(); g.transform(1, 0, -.6, 1, 40, 0); g.fillStyle = l; g.fillRect(x, 0, r, h); g.restore(); } })); vet.repeat.set(dai / 7, 1);
    const kinh = this.them(new T.PlaneGeometry(dai, cao), PHONE ? new T.MeshBasicMaterial({ color: '#eafaff', transparent: true, opacity: .1, depthWrite: false, side: T.DoubleSide }) : new T.MeshPhysicalMaterial({ color: '#eafaff', transparent: true, opacity: .17, roughness: .03, clearcoat: 1, depthWrite: false, side: T.DoubleSide }), x0, -.07 + Math.cos(nghieng) * cao / 2, zk + Math.sin(nghieng) * cao / 2); kinh.rotation.x = nghieng; kinh.receiveShadow = false; kinh.renderOrder = 6;
    const sang = kinh.clone(); sang.material = new T.MeshBasicMaterial({ map: vet, transparent: true, opacity: .8, depthWrite: false, toneMapped: false }); sang.renderOrder = 7; this.scene.add(sang); const yt = -.07 + Math.cos(nghieng) * cao, zt = zk + Math.sin(nghieng) * cao; this.them(new T.CylinderGeometry(.075, .075, dai, 12), inox, x0, yt, zt, true).rotation.z = Math.PI / 2;
    for (let i = -1; i <= n; i++) { const x = i * D + D / 2, t = this.them(H(.1, cao, .1), inox, x, -.07 + Math.cos(nghieng) * cao / 2, zk + Math.sin(nghieng) * cao / 2); t.rotation.x = nghieng; }
    // tường gạch, kệ gỗ, mái hiên sọc và đèn thả
    const t = gach(MAU.gach); t.repeat.set(dai / 5, 2.4); this.them(new T.PlaneGeometry(dai, 12), new T.MeshStandardMaterial({ map: t, roughness: .55 }), x0, 2, -7.4).receiveShadow = false; const ke = new T.MeshStandardMaterial({ color: '#8a5530', roughness: .6 }), soc = lap(ve(128, 32, (g, w, h) => { g.fillStyle = MAU.soc[0]; g.fillRect(0, 0, w, h); g.fillStyle = MAU.soc[1]; g.fillRect(0, 0, w / 2, h); })); soc.repeat.set(dai / 1.5, 1);
    this.them(H(dai, .14, .9), ke, x0, 1.55, -6.9, true); const hien = this.them(new T.PlaneGeometry(dai, 1.7), new T.MeshStandardMaterial({ map: soc, roughness: .8, side: T.DoubleSide }), x0, 4.85, -5.7); hien.rotation.x = -.7;
    const to = new T.LatheGeometry([[0, 0], [.2, 0], [.42, .22], [.46, .34], [.4, .3], [0, .06]].map(p => new T.Vector2(...p)), 22), lo = new T.CylinderGeometry(.24, .24, .62, 16), nap = new T.CylinderGeometry(.2, .2, .1, 16), mau = c => (this['m' + c] ??= new T.MeshPhysicalMaterial({ color: c, roughness: .35, clearcoat: .6 })), r = K.rng(9);
    for (let i = -1; i <= n; i++) for (let k = 0; k < 7; k++) { const x = i * D + (k - 3) * 1.02 + .25; if (i >= 0 && i < n && k > 3 && k < 7) continue; if (k % 3 === 0) for (let j = 0; j < 3; j++) this.them(to, mau(j % 2 ? '#fff3e4' : '#262220'), x, 1.63 + j * .15, -6.85); else { this.them(lo, mau(['#a3200f', '#d98e1f', '#5d7d2c', '#efe2c8', '#6b2f16'][r() * 5 | 0]), x, 1.94, -6.85); this.them(nap, mau('#262220'), x, 2.3, -6.85); } }
    for (let i = 0; i < n; i++) { // bảng tên quầy trên kệ, hai đèn thả mỗi quầy
      const b = this.mon.buoc[i], tex = ve(640, 200, (g, w, h) => { g.fillStyle = '#5a1219'; g.beginPath(); g.roundRect(0, 0, w, h, 40); g.fill(); g.strokeStyle = '#f3c886'; g.lineWidth = 9; g.beginPath(); g.roundRect(16, 16, w - 32, h - 32, 28); g.stroke(); g.fillStyle = '#fff3e4'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 92px Grandstander, sans-serif'; g.fillText(b.ten, w / 2, h / 2 + 8, w - 90); }); this.them(new T.PlaneGeometry(2.9, .91), new T.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }), i * D + 2.35, 2.15, -6.5);
      if (!mua) for (const dx of [-2.6, 2.6]) { this.them(new T.CylinderGeometry(.02, .02, 2.4, 6), mau('#262220'), i * D + dx, 5.1, -4.6); this.them(new T.SphereGeometry(.42, 20, 10, 0, 6.2832, 0, 1.5708), new T.MeshStandardMaterial({ color: '#b3202e', roughness: .4, side: T.DoubleSide }), i * D + dx, 3.75, -4.6); this.them(new T.SphereGeometry(.17, 14, 10), new T.MeshBasicMaterial({ color: '#ffe9b8' }), i * D + dx, 3.75, -4.6); }
    }
    if (mua) this.trangTri(n);
    // muôi inox Tokki dùng để múc
    this.muoi = new T.Group(); this.them(new T.LatheGeometry([[0, 0], [.34, .05], [.6, .3], [.66, .5], [.61, .5], [.54, .32], [.3, .1], [0, .06]].map(p => new T.Vector2(...p)), 26), new T.MeshStandardMaterial({ color: '#d9dbdc', metalness: .85, roughness: .25, side: T.DoubleSide }), 0, 0, 0, true, this.muoi); this.muoi.visible = false; this.scene.add(this.muoi);
  }
  /** Trang trí theo mùa: đồ treo thay đèn thả, cụm lớn trên kệ, đồ nhỏ trên bàn. Ảnh tải sau, thiếu ảnh thì quầy vẫn chạy. */
  trangTri(n) {
    const dat = (ten, rong, nghieng, x, y, z, treo) => TT.tam(`${mua.id}-${ten}`, rong, nghieng, treo).then(o => { o.position.set(x, y, z); this.scene.add(o); o.updateMatrixWorld(true); o.traverse(m => { m.matrixAutoUpdate = false; }); this.wake(); }).catch(() => {}); // đứng yên thì khỏi tính lại mỗi khung hình
    for (let i = 0; i < n; i++) { const x = i * D; dat('den', 1.35, 20, x - 3, 5.1, -4.6, true); dat('den', 1.05, 20, x + 4.25, 5.1, -4.6, true); dat('canh', 3.1, 25, x - 1.9, 1.62, -6.2); dat('ban', 1.5, 48, x - 3.5, .03, 1.5); dat('ban', 1.25, 48, x + 3.5, .03, 1); }
  }
  /** Bày khay cho quầy i. Quầy ở hai đầu chỉ để nhìn. Món ít thì bày thêm khay trùng cho đầy tủ, như quầy thật. */
  bay(i) {
    const n = this.mon.buoc.length; this.daBay ??= new Set(); if (i < -1 || i > n || this.daBay.has(i)) return; this.daBay.add(i); const that = i >= 0 && i < n, chon = this.mon.buoc[that ? i : i < 0 ? Math.min(2, n - 1) : Math.max(0, n - 3)].chon, g0 = new T.Group(), x0 = i * D, H = (w, h, d) => new T.BoxGeometry(w, h, d); this.scene.add(g0);
    for (let c = 0; c <= SO_COT; c++) this.them(H(.13, .07, 3.3), inox, x0 + (c - SO_COT / 2) * COT, -.05, 3.92, false, g0); for (const z of [2.33, 3.92, 5.52]) this.them(H(D, .07, .13), inox, x0, -.05, z, false, g0);
    const kho = {}; for (let k = 0; k < SO_COT * 2; k++) {
      const o = chon[(k < chon.length ? k : (k * 3 + 1)) % chon.length], ma = maOf(o), x = x0 + (k % SO_COT - (SO_COT - 1) / 2) * COT, z = HANG[k / SO_COT | 0], { o: g, area } = K.khay(1.7, 1.46); g.traverse(m => { m.castShadow = false; }); g.position.set(x, -.44, z); g0.add(g);
      const m = kho[ma] ? kho[ma].clone() : (kho[ma] = K.bayKhay(this.quan.nguyen_lieu[o.id].look, area, this.lib, k + 3)); if (m) { m.traverse(q => { q.castShadow = false; if (q.isMesh) q.frustumCulled = true; }); g.add(m); }
      const nhan = this.them(new T.PlaneGeometry(1.12, .385), theTen(o.ten ?? this.quan.nguyen_lieu[o.id].ten), x, .1, z + .74, false, g0); nhan.rotation.x = -.62; nhan.receiveShadow = false;
      if (that) { const key = `${i}:${ma}`, q = this.khay.get(key) ?? { o: [], ruot: m, het: false, look: this.quan.nguyen_lieu[o.id].look }; q.o.push({ x, z }); this.khay.set(key, q); }
    }
    this.sun.shadow.needsUpdate = true;
  }
  goc(gan) { const x = this.quay[this.i].x, hep = this.cam.aspect < 1.5, r = this.cuon ? 2.95 : 2.5, o = (a, e, m) => this.frame(a.map(p => p.add(V(x, 0, 0))), e, 0, m); return gan ? o([V(-r, .1, 2.4), V(r, .1, 2.4), V(-r, 1.7, -2.3), V(r, 1.7, -2.3)], this.cuon ? 47 : 52, .93) : o([V(-2.5, -.1, hep ? 5 : 5.6), V(2.5, -.1, hep ? 5 : 5.6), V(-2.7, 0, 0), V(2.7, 0, 0), V(-1, 3.75, SAU), V(1, 3.75, SAU)], hep ? 39 : 35, .99); }
  /** Mở màn: Tokki phóng ra, tay bưng tô, đặt lên bàn. */
  async vao() {
    const k = this.tokki, p = k.o.position; this.bay(0); this.shot = this.goc(); this.keo(0); this.to = new T.Group(); const { o, area, la } = this.cuon ? K.manh() : K.bowl(); this.area = area; this.la = la; this.ruot = new T.Group(); this.to.scale.setScalar(this.co); this.to.add(o, this.ruot); if (la) this.to.add(la); this.scene.add(this.to); this.to.position.set(6.5, .9, -1.2);
    k.feel('joy'); this.phong(0, .55); await this.tween(.55, t => { this.to.position.set(p.x, .9 + .25 * Math.sin(t * 9), lerp(-1.6, 0, t)); }, t => t); await this.tween(.2, t => { this.to.position.set(0, .9 * (1 - t), 0); }, t => t * t); this.dap(); this.khoi.phut(0, .15, 2, 6, .9); this.khoi.phut(0, .15, -1.4, 5, .9); k.play('cheer', true); k.feel('happy', 2); this.bay(1); this.bay(-1); if (k.act.mua) this.wait(1.5).then(() => this.phan('mua'));
  }
  dap() { this.tween(.32, t => { const s = 1 + .07 * Math.sin(t * Math.PI * 2) * (1 - t); this.to.scale.set(this.co / s ** .5, this.co * s, this.co / s ** .5); }, t => t); }
  keo(x) { this.sun.position.x = x - 4.5; this.sun.target.position.set(x, 0, .6); this.sun.shadow.needsUpdate = true; }
  /** Phóng ngang tới x, chân quay tít, khói phụt phía sau. */
  phong(x, giay) {
    const k = this.tokki, p = k.o.position, x0 = p.x, dx = x - x0; if (Math.abs(dx) < .25) return Promise.resolve(); const d = giay ?? clamp(Math.abs(dx) / 11, .17, .4), huong = Math.sign(dx); k.halt(); k.facing = huong * 1.15; k.play('run', false, 2.3); this.khoi.phut(x0 - huong * .4, .5, SAU + 1.3, 9, 2.2, -huong * 2.8); let ke = 0;
    return this.tween(d, t => { p.x = lerp(x0, x, t); if (t - ke > .13) { ke = t; this.khoi.phut(p.x - huong * 1.1, .45, SAU + 1.2, 3, 1.5, -huong * 2.2); } }, ease.inOut).then(() => { k.facing = 0; k.play(k.rest); });
  }
  /** Sang quầy i: tô trượt trên bàn, máy quay và Tokki phóng theo. */
  async toi(i) {
    if (i === this.i && !this.xong) return; this.xuong(); this.ganNgay(); this.i = i; this.xong = false; this.moRa(); this.bay(i); const x = this.quay[i].x, x0 = this.to.position.x, k = this.tokki; this.keo(x); if (Math.abs(x - x0) > D * 1.5) k.o.position.x = x + Math.sign(x0 - x) * D;
    k.feel('joy', 1); this.phong(x, .7); this.moveCam(this.goc(), .8); await this.tween(.8, t => { this.to.position.x = lerp(x0, x, t); this.to.rotation.z = Math.sin(t * Math.PI) * .06 * Math.sign(x0 - x); }, ease.inOut); this.to.rotation.z = 0; if (this.i === i) { this.sun.shadow.needsUpdate = true; this.bay(i + 1); this.bay(i - 1); }
  }

  /* ---- Tokki bỏ món vào, lấy món ra ---- */
  /** Khớp tô với lựa chọn. tay = khách vừa bấm thì Tokki chạy đi lấy; ngược lại (mở lại món, đổi dị ứng) thì xếp ngay. */
  dong(ds, tay) { this.muon = ds.filter(d => d.look); if (!tay || calm || this.xong) this.ganNgay(); else this.lam(); this.wake(); }
  khac() { const con = new Set(this.muon.map(d => d.ma)); for (const [ma, m] of this.mieng) if (!con.has(ma)) return { ra: ma, m }; const d = this.muon.find(q => !this.mieng.has(q.ma)); return d && { vao: d }; }
  ganNgay() { this.lan++; this.muoi.visible = false; this.dangLam = false; for (let v; (v = this.khac());) if (v.ra) { this.mieng.delete(v.ra); this.vut(v.m.k); } else this.tha(v.vao, calm || this.xong ? 9 : 0, true); this.xep(); if (this.xong && this.cuon) this.cuonLai(true); }
  async lam() { if (this.dangLam) return; this.dangLam = true; this.xuong(); const lan = this.lan; for (let v; lan === this.lan && (v = this.khac());) await (v.ra ? this.layRa(v, lan) : this.boVao(v.vao, lan)); if (lan === this.lan) { this.dangLam = false; await this.phong(this.quay[this.i].x); } }
  /** Gỡ khỏi tô và trả bộ nhớ hình. Mẫu glb dùng chung thì giữ lại. */
  vut(k) { this.ruot.remove(k.o); k.o.traverse(o => { if (o.isMesh && !o.material.map) { o.geometry.dispose(); o.dispose?.(); } }); }
  /** Cho món rơi vào tô. `gom` = còn món khác vào cùng lúc, để người gọi xếp chỗ một lần. */
  tha(d, t = 0, gom) { this.mieng.set(d.ma, { look: { ...(this.cuon ? K.lookCuon(d.look) : d.look), dam: d.buoc === 'dam' }, goc: d.look, buoc: d.buoc, nua: d.nua, ma: d.ma, t, moi: true }); if (!gom) this.xep(); }
  /** Chia lại mặt tô theo số món đang có rồi dựng lại món nào đổi chỗ. Món cũ trượt vòng sang chỗ mới. */
  xep() {
    const m = [...this.mieng.values()], ds = m.filter(q => K.canCho(q.look)).sort((a, b) => b.look.dam - a.look.dam), cho = this.cuon ? K.chiaHang(ds) : K.chia(ds.map(q => q.look), m.some(q => q.look.k === 'giua'));
    for (const q of m) {
      const i = ds.indexOf(q), c = i < 0 ? null : cho[i], key = c ? [c.a, c.w, c.r0, ...(c.hang ? [c.z, c.T] : [])].map(v => v.toFixed(2)).join() : '-'; if (q.key === key) continue; const cu = q.cho, look = { ...q.look }; if (look.k === 'hat') look.n = Math.round((PHONE ? 1500 : 2400) * (q.nua ? .62 : 1)); if (look.k === 'mi' && PHONE) look.n = 60;
      const k = K.bay(look, this.area, this.lib, c, q.ma.length * 7 + q.ma.charCodeAt(0)); if (q.k) this.vut(q.k); this.ruot.add(k.o); q.k = k; q.key = key; q.cho = c; if (q.moi) { q.moi = false; k.o.visible = false; continue; }
      q.t = 9; q.xong = false; if (cu && c?.hang && !calm) { const g = cu.z - c.z; k.o.position.z = g; this.tween(.32, t => { k.o.position.z = g * (1 - t); }, ease.inOut); } else if (cu && c && !calm) { let g = c.a - cu.a; g = Math.atan2(Math.sin(g), Math.cos(g)); k.o.rotation.y = g; this.tween(.38, t => { k.o.rotation.y = g * (1 - t); k.o.position.y = .12 * Math.sin(t * Math.PI); }, ease.inOut); }
    } this.sun.shadow.needsUpdate = true; this.wake();
  }
  /* ---- kimbap: cuộn lại, cắt khoanh, và trải ra khi khách quay lại sửa ---- */
  /** Trải cuộn ra như trước khi cuộn. */
  moRa() { this.lanCuon++; if (!this.la) return; for (const o of [this.dia, this.cay?.o, this.dao]) if (o) { this.to.remove(o); o.traverse(m => { if (m.isMesh) { m.geometry.dispose(); m.dispose?.(); } }); } this.dia = this.cay = this.dao = null; for (const o of [this.la, ...[...this.mieng.values()].map(m => m.k?.o)]) if (o) { o.visible = true; o.scale.z = 1; o.position.z = 0; } this.sun.shadow.needsUpdate = true; }
  /** Cuộn, cắt 8 khoanh, bày lên mành. ngay = bỏ qua hoạt cảnh (khách bớt món khi đang xem lại). */
  async cuonLai(ngay) {
    this.moRa(); const lan = this.lanCuon, dung = () => lan !== this.lanCuon, k = this.tokki, { so, r: R, day } = K.KHOANH, tat = () => { this.la.visible = false; for (const m of this.mieng.values()) if (m.k) m.k.o.visible = false; };
    if (!ngay && !calm) while (!dung() && [...this.mieng.values()].some(m => !m.xong)) await this.wait(.08); if (dung()) return;
    const mon = [...this.mieng.values()], nhan = mon.filter(m => K.canCho(m.goc)).sort((a, b) => b.look.dam - a.look.dam).map(m => m.goc), com = mon.find(m => m.look.k === 'hat')?.look, dia = this.dia = new T.Group(), ds = Array.from({ length: so }, (_, i) => { const g = i < 2 ? K.khoanh(nhan, com, i + 1) : dia.children[i % 2].clone(); dia.add(g); return g; }), dat = (g, i) => { const c = K.choKhoanh(i); g.position.set(...c.p); g.rotation.set(...c.e); }; ds.forEach((g, i) => { g.children[0].rotation.y = i * 1.7; });
    if (ngay || calm) { tat(); ds.forEach(dat); this.to.add(dia); this.sun.shadow.needsUpdate = true; return; }
    const cay = this.cay = K.cayCuon(), z0 = 1.62, L = day * so; this.to.add(cay.o); k.feel('joy'); k.play('nod', true); // lăn từ mép gần ra mép xa: lá và cơm thu vào, hàng nhân nào bị lăn qua thì nằm trong cuộn
    await this.tween(1.15, t => { if (dung()) return; const z = lerp(z0, K.MEP_XA + .3, t), r = lerp(.2, R, Math.min(1, t * 1.15) ** .6), s = Math.max(.001, (z - K.MEP_XA) / (z0 - K.MEP_XA)); cay.co(r, L); cay.o.position.set(0, .16 + r, z); cay.o.rotation.x = -t * 9; for (const o of [this.la, ...mon.filter(m => !m.cho).map(m => m.k.o)]) { o.scale.z = s; o.position.z = K.MEP_XA * (1 - s); } for (const m of mon) if (m.cho) m.k.o.visible = m.cho.z < z; }, ease.inOut); if (dung()) return; tat();
    await this.tween(.3, t => { cay.o.position.z = lerp(K.MEP_XA + .3, 0, t); cay.o.rotation.x = -9 + t * 3; }, ease.inOut); if (dung()) return; this.dap(); await this.wait(.12); if (dung()) return;
    this.to.remove(cay.o); this.to.add(dia); const nam = (i, kho) => { ds[i].position.set((i - (so - 1) / 2) * (day + kho), .16 + R, 0); ds[i].rotation.set(0, 0, -Math.PI / 2); }; ds.forEach((_, i) => nam(i, 0)); const dao = this.dao = K.dao(); this.to.add(dao); k.play('present');
    for (let c = 1; c < so; c++) { const x = (c - so / 2) * day; await this.tween(.1, t => { const y = Math.abs(1 - t * 2); dao.position.set(x + (t > .5 ? (t - .5) * day : 0), .55 + y * 1.35, .1); dao.rotation.x = y * .25; ds.forEach((_, i) => nam(i, .05 * (c - 1 + t) / so)); }, t => t); if (dung()) return; }
    this.to.remove(dao); k.play('cheer', true); this.sparks.emit('star', V(this.to.position.x, 1.8, 0), 7); const tu = ds.map(g => ({ p: g.position.clone(), q: g.quaternion.clone() })), den = ds.map((g, i) => { const o = new T.Object3D(); dat(o, i); return { p: o.position, q: o.quaternion }; });
    await this.tween(.75, t => { ds.forEach((g, i) => { const u = clamp(t * 1.6 - i * .085, 0, 1), e = u * u * (3 - 2 * u); g.position.lerpVectors(tu[i].p, den[i].p, e); g.position.y += Math.sin(e * Math.PI) * .7; g.quaternion.slerpQuaternions(tu[i].q, den[i].q, e); }); }, t => t); if (!dung()) this.sun.shadow.needsUpdate = true;
  }
  mucDay(q) { const u = this.muoi; if (u.children[1]) u.remove(u.children[1]); if (q?.ruot) { const m = q.ruot.clone(); m.scale.multiplyScalar(.52); m.position.y += .16; u.add(m); } u.rotation.set(0, 0, 0); u.scale.setScalar(1); u.visible = true; }
  /** Khay gần Tokki nhất có món này. */
  oGan(ma) { for (let j = this.i; j >= 0; j--) { const q = this.khay.get(`${j}:${ma}`); if (q) return j === this.i ? { q, ...q.o.reduce((a, b) => (Math.abs(b.x - this.tokki.o.position.x) < Math.abs(a.x - this.tokki.o.position.x) ? b : a)) } : { q, x: this.quay[this.i].x - 3, z: HANG[0], xa: true }; } return null; }
  async boVao(d, lan) {
    const o = this.oGan(d.ma), k = this.tokki, u = this.muoi, x0 = this.quay[this.i].x, dung = () => lan !== this.lan; if (!o) return this.tha(d); k.feel('joy');
    const xt = clamp(o.x, x0 - 3, x0 + 3); await this.phong(xt); if (dung()) return; k.play('present'); this.mucDay(o.q); u.position.set(o.x, .1, o.z); this.khoi.phut(o.x, .25, o.z, 3, .6); await this.tween(.17, t => u.position.set(lerp(o.x, xt, t), lerp(.1, 1.45, t), lerp(o.z, SAU + 1.9, t))); if (dung()) return;
    this.theo = true; await this.phong(x0); this.theo = false; if (dung()) return; const x1 = u.position.x, y1 = u.position.y, z1 = u.position.z; await this.tween(.15, t => { u.position.set(lerp(x1, x0, t), lerp(y1, CAO, t), lerp(z1, -.5, t)); u.rotation.x = 1.5 * t; }); if (dung()) return;
    this.tha(d); if (u.children[1]) u.remove(u.children[1]); k.play('nod', true); this.tween(.22, t => { if (!dung()) u.scale.setScalar(Math.max(.01, 1 - t)); }, t => t * t).then(() => { if (!dung() && !this.theo && u.scale.x < .1) u.visible = false; }); await this.wait(.16);
  }
  async layRa({ ra, m }, lan) {
    const o = this.oGan(ra), k = this.tokki, u = this.muoi, x0 = this.quay[this.i].x, g = m.k.o, dung = () => lan !== this.lan; this.mieng.delete(ra); k.feel('smug', 1.2); await this.phong(x0); m.k.set(9); const c = m.cho ?? { x: 0, z: 0 };
    await this.tween(.26, t => { const s = 1 - .72 * t; g.scale.setScalar(s); g.position.set(c.x * (1 - s) * (1 - t), 2.3 * t, c.z * (1 - s) * (1 - t) - .4 * t); }); this.vut(m.k); this.xep(); if (dung() || !o) return; this.mucDay(o.q); u.position.set(x0, 1.7, SAU + 1.9); const xt = clamp(o.x, x0 - 3, x0 + 3); this.theo = true; await this.phong(xt); this.theo = false; if (dung()) return;
    const y1 = u.position.y, z1 = u.position.z; await this.tween(.17, t => { u.position.set(lerp(xt, o.x, t), lerp(y1, .15, t), lerp(z1, o.z, t)); u.rotation.x = -1.2 * t; }, t => t * t); if (dung()) return; this.khoi.phut(o.x, .2, o.z, 4, .7); u.visible = false;
  }

  /** Nguyên liệu dính dị ứng hoặc hết: đậy nắp inox lên khay. */
  khoa(ds) {
    for (const [key, q] of this.khay) { const tat = ds.has(key.split(':')[1]); if (tat === q.het) continue; q.het = tat; q.nap ??= q.o.map(({ x, z }) => { const g = new T.Group(); this.them(new T.BoxGeometry(1.72, .09, 1.48), inox, 0, 0, 0, true, g); this.them(new T.BoxGeometry(.5, .12, .12), new T.MeshStandardMaterial({ color: '#2a2422', roughness: .5 }), 0, .1, 0, true, g); g.position.set(x, 1.4, z); g.visible = false; this.scene.add(g); return g; }); for (const g of q.nap) { g.visible = true; this.tween(.25, t => { g.position.y = tat ? lerp(1.4, .03, t * t) : lerp(.03, 1.8, t); }).then(() => { g.visible = q.het; }); } } this.sun.shadow.needsUpdate = true; this.wake();
  }
  /** Đang diễn trên bục mà có việc thì bước xuống ngay. */
  xuong() { const p = this.tokki.o.position, y = p.y; if (y <= SAN + .01) return; const lan = this.buc = (this.buc ?? 0) + 1; this.tween(.15, t => { if (lan === this.buc) p.y = lerp(y, SAN, t); }); }
  phan(what) {
    if (what === 'mua') { const k = this.tokki, p = k.o.position; if (!k.act.mua || this.dangLam || calm) return; k.feel({ 'tinh-nhan': 'love', halloween: 'shout', tet: 'happy', 'nha-giao': 'happy' }[mua.id] ?? 'joy', 2.8); const giay = k.play('mua', true), len = ++this.buc || (this.buc = 1), y = t => { if (len === this.buc) p.y = SAN + .68 * t; }; this.tween(.28, y).then(() => this.wait(giay - .45)).then(() => this.tween(.3, t => y(1 - t))); this.wait(giay * .42).then(() => this.sparks.emit(this.sparks.map.mua ? 'mua' : 'star', V(p.x + .2, p.y + 3.6, p.z + 1.2), 6, { spread: 2.3, size: .42, life: 1.7 })); return; }
    const k = this.tokki, p = k.o.position, R = { thich: ['love', 'nod', 'heart'], cay: ['hot', 'shake', 'drop'], khong: ['shock', 'shake', 'bang'], choc: [any(['joy', 'love', 'shock']), 'poke', 'heart'], moi: ['sell', 'present', 'star'] }[what]; if (!R || this.dangLam) return; k.feel(R[0], 1.8); k.play(R[1], true); this.sparks.emit(R[2], V(p.x + .3, p.y + 3.4, p.z + 1.2), 4); }
  noi(giay) { this.tokki.say(giay); }
  nong(n) { this.tokki.heatTo = [0, .08, .22, .5, 1][n]; this.wake(); }
  /** Màn cuối: máy quay lại gần, tô xoay chậm khoe món. */
  async khoe() { this.xuong(); this.ganNgay(); this.xong = true; if (this.cuon) this.cuonLai(); const k = this.tokki; this.phong(this.to.position.x); k.feel('wow'); k.play('cheer', true); this.sparks.emit('heart', V(this.to.position.x, 2.4, 0), 9); await this.moveCam(this.goc(true), .8); }
  cham(cx, cy) {
    const b = this.canvas.getBoundingClientRect(), p = this.tokki.o.position; this.ray.setFromCamera(new T.Vector2((cx - b.left) / b.width * 2 - 1, 1 - (cy - b.top) / b.height * 2), this.cam);
    for (const [key, q] of this.khay) if (+key.split(':')[0] === this.i && q.o.some(({ x, z }) => this.ray.ray.intersectsSphere(new T.Sphere(V(x, -.1, z), .8)))) return { ma: key.split(':')[1] };
    return this.ray.ray.intersectsSphere(new T.Sphere(V(p.x, p.y + 2.3, p.z), 1.4)) ? { tokki: true } : null;
  }
  /** Không có gì đang rơi, chạy hay trượt. */
  ranh() { return !this.tweens.size && !this.dangLam && !this.xong && ![...this.mieng.values()].some(m => !m.xong); }
  update(dt) {
    this.tokki.update(dt, calm); this.sparks.update(dt); this.khoi.update(dt); let roi = false; if (this.theo) { const p = this.tokki.o.position; this.muoi.position.set(p.x + this.tokki.facing * .75, 1.45 + .1 * Math.sin(performance.now() / 45), p.z + 1.9); }
    for (const m of this.mieng.values()) { if (!m.k) continue; const cuoi = m.k.time + .5; if (m.xong) continue; m.t += calm ? 9 : dt; m.k.o.visible = m.t > 0 && !this.dia?.parent; if (m.t > 0) m.k.set(Math.min(m.t, cuoi)); if (m.t >= cuoi) m.xong = true; roi = true; }
    if (roi || this.tweens.size) this.sun.shadow.needsUpdate = true; if (this.xong && this.cuon) this.to.rotation.y = 0; else if (this.xong && this.to && !calm) this.to.rotation.y += dt * .25; else if (this.to) this.to.rotation.y = lerp(this.to.rotation.y % 6.2832, 0, .12);
  }
  tat() { this.lan++; views.delete(this); this.ro.disconnect(); cancelAnimationFrame(this.raf); this.seen = false; this.r.dispose(); }
}
