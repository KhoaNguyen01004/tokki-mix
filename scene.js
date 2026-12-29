// Cảnh 3D: Hero (Tokki chạy giữa đồ ăn) và Kitchen (hộp xếp hình, Tokki phụ bếp, màn mở nắp).
import * as T from './vendor/three.js';
import { COLS, ROWS, shapeOf, occupied } from './logic.js';
import { Rabbit, Sparks, blob } from './tokki.js';

const V = (x, y, z) => new T.Vector3(x, y, z);
const clamp = T.MathUtils.clamp, lerp = T.MathUtils.lerp;
const ease = { out: t => 1 - (1 - t) ** 3, inOut: t => t * t * (3 - 2 * t), back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2 };

let calm = false; // true khi máy bật giảm chuyển động hoặc người dùng bấm tạm dừng
const views = new Set();
const waiting = new Set(), awake = () => (calm ? new Promise(r => waiting.add(r)) : null);
export function setCalm(v) { calm = v; if (!v) { waiting.forEach(r => r()); waiting.clear(); } views.forEach(w => w.wake()); }
const PHONE = matchMedia('(max-width: 899px)').matches, any = a => a[Math.random() * a.length | 0];
const deck = list => { let left = []; return () => { if (!left.length) left = [...list].sort(() => Math.random() - .5); return left.pop(); }; };

let assets;
const load = () => (assets ??= (async () => {
  const loader = new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder);
  const [tokki, food] = await Promise.all(['tokki', 'food'].map(n => loader.loadAsync(`assets/3d/${n}.glb`)));
  const plain = new Map(); // vật liệu thường thay cho loại có lớp phủ bóng: nhìn gần như nhau, nhẹ hơn hẳn
  const cheap = m => { if (!plain.has(m)) plain.set(m, new T.MeshStandardMaterial({ vertexColors: true, roughness: m.roughness, metalness: 0 })); return plain.get(m); };
  for (const g of [tokki, food]) g.scene.traverse(o => { if (o.isMesh) { o.material = cheap(o.material); o.castShadow = o.receiveShadow = true; } });
  return { tokki, food };
})());

/** Khung cảnh chung: ánh sáng, bóng, tự co theo khung chứa, chỉ vẽ khi đang nhìn thấy. */
class View {
  constructor(canvas) {
    this.canvas = canvas;
    this.r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true }); this.scale = 1;
    this.r.toneMapping = T.NeutralToneMapping; this.r.toneMappingExposure = 1.02;
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFShadowMap;
    this.scene = new T.Scene();
    const pm = new T.PMREMGenerator(this.r); this.scene.environment = pm.fromScene(new T.RoomEnvironment(), .04).texture; this.scene.environmentIntensity = .5; pm.dispose();
    this.scene.add(new T.HemisphereLight('#fff6f2', '#ffc9c4', 1.15));
    const sun = this.sun = new T.DirectionalLight('#fff3e8', 2.1); sun.position.set(-4, 9, 5); sun.castShadow = true;
    sun.shadow.mapSize.setScalar(PHONE ? 512 : 1024); sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true; sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
    Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 22 }); this.scene.add(sun);
    const floor = new T.Mesh(new T.PlaneGeometry(40, 40), new T.ShadowMaterial({ color: '#8c2b33', opacity: .16 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; this.floor = floor; this.scene.add(floor);
    this.cam = new T.PerspectiveCamera(28, 1, .5, 80); this.shot = { elev: 45, azim: 0, dist: 14, x: 0, y: 0, z: 0 };
    this.tweens = new Set(); this.count = 0; this.seen = true; this.last = 0; views.add(this);
    new IntersectionObserver(es => { this.seen = es.at(-1).isIntersecting; this.wake(); }).observe(canvas);
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(canvas);
    document.addEventListener('visibilitychange', () => this.wake());
  }
  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return;
    this.r.setPixelRatio(Math.max(.8, Math.min(devicePixelRatio, PHONE ? 1.75 : 2) * this.scale)); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.reframe?.(); this.aim(); this.wake();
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
    if (this.locked || gap > 250) return; this.lag = lerp(this.lag ?? 16, gap, .05); if (++this.count < 70) return;
    if (this.before) { if (this.lag > this.before * .92) { this.scale /= .75; this.locked = true; this.resize(); } this.before = 0; this.count = 0; }
    else if (this.lag > 25 && this.scale > .5) { this.before = this.lag; this.scale *= .75; this.count = 0; this.resize(); }
  }
  /** Chờ `d` giây nhưng dừng ngay khi `stop()` đúng. */
  async pause(d, stop) { for (let t = 0; t < d && !stop?.() && !calm; t += .1) await this.wait(.1); }
  wait(d) { return calm ? Promise.resolve() : this.tween(d, () => {}); }
  wake() { this.dirty = 3; if (!this.raf && this.seen && !document.hidden) { this.last = performance.now(); this.raf = requestAnimationFrame(t => this.tick(t)); } }
  tick(now) {
    this.raf = 0; if (!this.seen || document.hidden) return;
    const gap = now - this.last; if (gap < 10) { this.raf = requestAnimationFrame(t => this.tick(t)); return; } // màn 120 Hz: vẽ 60 hình là đủ, đỡ nóng máy
    const dt = Math.min(.05, gap / 1000); this.last = now; this.pace(gap);
    for (const w of [...this.tweens]) { w.t += dt; const k = Math.min(1, calm ? 1 : w.t / w.d); w.fn(w.e(k)); if (k === 1) { this.tweens.delete(w); w.done(); } }
    this.update(dt, now / 1000); this.aim(); this.r.render(this.scene, this.cam); this.dirty--;
    if (!calm || this.tweens.size || this.dirty > 0) this.raf = requestAnimationFrame(t => this.tick(t));
  }
}

const piece = (food, id) => { const g = new T.Group(), m = food.scene.getObjectByName(id).clone(true); m.position.set(0, 0, 0); g.add(m); return g; };


/** Sạp hàng đầu trang: món xoay vòng quanh, Tokki đi lại rao và mời từng món. */
export class Hero extends View {
  static async make(canvas, talk) {
    const { tokki, food } = await load(), v = new Hero(canvas); v.talk = talk; v.floor.visible = false; v.sun.castShadow = false;
    v.tokki = new Rabbit(tokki, { tilt: -.12 }); v.scene.add(v.tokki.o); v.sparks = new Sparks(v.scene); v.shade = blob(2.5, 1.7); v.scene.add(v.shade); v.ray = new T.Raycaster();
    v.dishes = (PHONE ? ['tok', 'gim', 'trung', 'bo', 'tom', 'mien'] : ['tok', 'gim', 'trung', 'bo', 'tom', 'mien', 'kimchi', 'bongcai']).map((id, i, all) => { const g = piece(food, id), s = { X: .72, XX: .5 }[{ trung: 'X', bongcai: 'X' }[id] ?? 'XX'] ?? .5; g.scale.setScalar(s); g.userData = { id, s, i, a: i / all.length * Math.PI * 2, mode: 'ring' }; const b = blob(1.3, .9, .22); g.userData.b = b; v.scene.add(b, g); return g; });
    v.t = 0; v.reframe = () => { v.shot = v.auth ? v.frame([V(-1.75, .7, .6), V(1.75, .7, .6), V(-1.4, 4.15, 0), V(1.4, 4.15, 0)], 7, 0) : v.frame([V(-2.75, .1, .2), V(2.75, .1, .2), V(0, -.1, 2.35), V(-1.4, 4.9, 0), V(1.4, 4.9, 0)], 17, 0, .98); };
    v.resize(); v.live(); return v;
  }
  point(x, y) { this.tokki.look.tx = clamp(x, -1, 1); this.tokki.look.ty = clamp(y, -1, 1); }
  hit(cx, cy) {
    const b = this.canvas.getBoundingClientRect(); this.ray.setFromCamera(new T.Vector2((cx - b.left) / b.width * 2 - 1, 1 - (cy - b.top) / b.height * 2), this.cam); const p = this.tokki.o.position;
    if (this.ray.ray.intersectsSphere(new T.Sphere(V(p.x, 1.9, p.z), 1.25))) return 'tokki'; return this.dishes.find(g => g.visible && this.ray.ray.intersectsSphere(new T.Sphere(g.position, .6)))?.userData.id;
  }
  tap(what) {
    const k = this.tokki; if (what !== 'tokki') { this.want = what; return; } this.pokes = (this.pokes ?? 0) + 1; const at = V(k.o.position.x, 3.2, .8);
    if (this.pokes % 5 === 0) { k.feel('dizzy', 2.4); this.sparks.emit('star', at, 6); this.talk('Ui chóng mặt quá! Đừng chọc Tokki nữa mà.', 2.6); } else { k.feel(any(['joy', 'love', 'shock']), 1.4); this.sparks.emit(any(['heart', 'note', 'star']), at, 5); this.talk(any(['Hí hí, nhột quá!', 'Bạn chọc Tokki hả?', 'Thích Tokki rồi đúng không?', 'Hông mua cũng được, vô chơi là vui rồi!']), 2); } k.play('poke', true);
  }
  say(text, secs, id) { this.tokki.say(Math.min(secs, 1 + text.length * .045)); this.talk(text, secs, id); }
  async live() {
    const k = this.tokki, cut = () => this.want || this.auth, act = deck(['pitch', 'pitch', 'pitch', 'pitch', 'shout', 'shout', 'dance', 'trip', 'knock', 'laps']), dish = deck(this.dishes.map(g => g.userData.id));
    k.o.position.set(0, 0, 0); k.feel('happy', 3); k.play('wave', true); this.say(this.hello ?? 'Xin chào! Tokki đây, hôm nay bạn ăn gì nè?', 3.4); await this.pause(3.2, cut);
    for (;;) { if (calm) { k.halt(); k.props(); k.play('idle'); this.talk(''); await awake(); } if (this.auth) { await this.wait(.2); continue; } const w = this.want; this.want = null; await (w ? this.pitch(w, cut) : this.acts[act()].call(this, cut, dish)); k.props(); k.feel(k.mood === 'dizzy' ? 'dizzy' : 'normal', .1); k.play('idle'); await this.pause(.7, cut); }
  }
  acts = {
    pitch(cut, dish) { return this.pitch(dish(), cut); },
    async shout(cut) { // bắc loa vừa đi vừa rao
      const k = this.tokki; k.props(['mega']); k.feel('shout'); for (const x of [any([-1, 1]), 0]) { await k.goTo(x, .5); if (cut()) return; k.play('call'); this.say(any(CRIES), 3); this.sparks.emit('note', V(x + .7, 2.6, 1.6), 4); await this.pause(3, cut); }
    },
    async dance(cut) { const k = this.tokki; await k.goTo(0, .3); k.feel('joy'); k.play('dance'); this.say(any(['Đói thì đầu gối hay bò, no thì Tokki hay nhảy!', 'Nhạc lên! Vừa nhảy vừa chọn món nha!']), 3.6); for (let i = 0; i < 4 && !cut(); i++) { this.sparks.emit('note', V(any([-1, 1]), 2.8, .8), 3); await this.pause(1, cut); } },
    async trip(cut) { const k = this.tokki; await k.goTo(-1.2, .1); k.feel('happy'); this.say('Tới liền, tới liền!', 1.5); const go = k.goTo(.7, .1, { run: true }); await this.pause(.75); k.halt(); await go; k.facing = .35; k.feel('shock'); const len = k.play('trip', true); await this.pause(.7); k.feel('dizzy'); this.sparks.emit('star', V(k.o.position.x, 1.2, 1.6), 7); this.say('Ui da! Không sao, đồ ăn còn nguyên nha!', 3); await this.pause(len - .9); k.facing = 0; k.feel('joy', 1.6); k.play('laugh'); await this.pause(1.4, cut); },
    async knock(cut) { const k = this.tokki; await k.goTo(.1, 1.5); k.feel('smug'); k.play('knock', true); this.say('Cốc cốc! Bạn ơi, bụng réo chưa?', 2.8); await this.pause(2.3, cut); k.feel('love', 2); this.sparks.emit('heart', V(.2, 3.1, 2.2), 6); await this.pause(1, cut); await k.goTo(0, 0); },
    async laps(cut) { const k = this.tokki; k.feel('joy'); this.say('Chạy quảng cáo đây! Tránh đường, tránh đường!', 3); for (const [x, z] of [[1.3, .2], [.5, -.9], [-1, -.8], [-1.3, .4], [0, .9], [1.2, .2], [0, 0]]) { if (cut()) return; await k.goTo(x, z, { run: true }); } k.play('cheer', true); this.sparks.emit('star', V(0, 3, .8), 6); await this.pause(1.5, cut); },
  };
  /** Chạy tới món, bưng lên, mời, rồi trả về vòng. */
  async pitch(id, cut) {
    const k = this.tokki, g = this.dishes.find(d => d.userData.id === id), u = g.userData, p = g.position; k.feel('shock', .5); await k.goTo(clamp(p.x * .55, -1.2, 1.2), clamp(p.z * .4, -.6, .8), { run: Math.random() < .5 }); if (this.auth) return;
    u.mode = 'hand'; u.k = 3; k.hold(g); k.feel('sell'); k.play('present'); await k.goTo(clamp(p.x * .2, -.4, .1), .35, { facing: 0 }); k.play('present'); k.feel(any(['wow', 'sell', 'love', 'shout'])); this.sparks.emit(any(['star', 'heart']), V(g.position.x, g.position.y + .3, g.position.z), 5); this.say(this.lines[id], 5.6, id); this.want = null; await this.pause(5.4, cut);
    k.hold(null); u.mode = 'ring'; u.back = 0; k.play('nod', true);
  }
  update(dt, t) {
    const k = this.tokki; if (!calm) this.t += dt; k.update(dt, calm); this.sparks.update(dt); const p = k.o.position; this.shade.position.set(p.x, .01, p.z); this.shade.visible = true;
    for (const g of this.dishes) {
      const u = g.userData, a = u.a + this.t * .13; u.back = Math.min(1, (u.back ?? 1) + dt * .9); const hop = calm ? 0 : Math.abs(Math.sin(this.t * 1.7 + u.i)) * .1, x = Math.sin(a) * 2.35, z = Math.cos(a) * 2.05; g.visible = u.b.visible = !this.auth; u.b.position.set(x, .005, z); u.b.scale.setScalar(u.mode === 'ring' ? 1 : .001);
      if (u.mode === 'ring') { const s = u.back < 1 ? .05 + .12 * u.back : 1; g.position.x = lerp(g.position.x, x, s); g.position.z = lerp(g.position.z, z, s); g.position.y = lerp(g.position.y, .08 + hop, s); g.rotation.x = lerp(g.rotation.x, .3, .1); g.rotation.y = lerp(g.rotation.y % 6.2832, Math.sin(this.t * .7 + u.i) * .35, .06); }
    }
    this.onMove?.(V(p.x, 4, p.z).project(this.cam).x);
  }
  /** Tokki làm bạn ở hộp đăng nhập: nhìn theo chữ đang gõ, quay lưng khi gõ mật khẩu. */
  setAuth(on) { this.auth = on; const k = this.tokki; k.halt(); k.hold(null); k.props(); this.dishes.forEach(g => { g.userData.mode = 'ring'; }); k.facing = 0; if (on) { k.o.position.set(0, 0, 0); k.feel('happy', 2); k.play('wave', true); } else { k.look.tx = k.look.ty = 0; } this.reframe(); this.wake(); }
}
const CRIES = ['Bà con cô bác ơi, đồ Hàn nóng hổi đây!', 'Mại dô, mại dô! Tự tay phối, no căng bụng!', 'Ghé Tokki Mix đi bạn ơi, thơm nức mũi luôn!', 'Hộp cơm tự xếp, ngon hết nấc đây!', 'Hôm nay ăn gì? Ăn Tokki Mix chớ gì!'];

const REST = .03, BOXTOP = [V(-2.4, .78, 1.9), V(2.4, .78, 1.9), V(-2.4, .78, -1.9), V(2.4, .78, -1.9), V(-2.35, -.14, 1.85), V(2.35, -.14, 1.85)];
export class Kitchen extends View {
  static async make(canvas, app) {
    const { tokki, food } = await load(), v = new Kitchen(canvas); v.app = app; v.touched = performance.now(); v.food = food; v.pieces = new Map(); v.floor.position.y = -.14;
    v.box = piece(food, 'box'); v.scene.add(v.box); v.lid = piece(food, 'lid'); v.lid.visible = false; v.scene.add(v.lid);
    v.tokki = new Rabbit(tokki, { tilt: -.42 }); v.scene.add(v.tokki.o); v.sparks = new Sparks(v.scene); v.shade = blob(2.6, 1.7); v.shade.position.y = -.13; v.scene.add(v.shade); // ngửa đầu nhìn lên người chơi
    v.ray = new T.Raycaster();
    v.ghost = Array.from({ length: 4 }, () => { const m = new T.Mesh(new T.PlaneGeometry(.9, .9), new T.MeshBasicMaterial({ transparent: true, opacity: .5, depthTest: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 5; m.visible = false; v.scene.add(m); return m; });
    v.glow = new T.PointLight('#ffd873', 0, 14, 1.4); v.glow.position.set(0, .9, 0); v.scene.add(v.glow);
    v.steam = Array.from({ length: 8 }, (_, i) => { const m = new T.Mesh(new T.SphereGeometry(.13, 14, 10), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, depthWrite: false })); m.userData.k = i / 8; v.scene.add(m); return m; });
    v.bits = new T.InstancedMesh(new T.BoxGeometry(.13, .02, .2), new T.MeshStandardMaterial({ roughness: .6 }), 130); v.bits.visible = false; v.bits.frustumCulled = false; v.scene.add(v.bits);
    v.reframe = () => { if (!v.show) { v.place(); v.shot = v.home(); } else v.shot = { ...v.shot, ...v.stageShot(v.shot.azim) }; };
    v.resize(); v.live(); return v;
  }
  /** Khung càng dẹt thì Tokki càng thụp xuống sau hộp, để hộp luôn to. */
  place() { const wide = clamp((1.45 - this.cam.aspect) / .5, 0, 1); this.sink = lerp(-1.02, -.35, wide); this.tokki.o.position.y = this.sink; this.tokki.o.position.z = -2.72; this.reach = lerp(.75, 1.35, clamp(this.cam.aspect - .7, 0, 1)); this.tokki.o.scale.setScalar(1.08); }
  home() { const y = this.sink; return this.frame([...BOXTOP, V(-1.6, 3.75 + y, -4.1), V(1.7, 3.6 + y, -4.1), V(.15, 4.7 + y, -4.3)], 50, 0, .97); }
  stageShot(azim = 0) { return this.frame([...BOXTOP, V(-1.8, 4.7, -2.6), V(1.8, 4.7, -2.6)], 34, azim, .9); }

  target(p) { const s = shapeOf(p.id, p.r); return { x: p.x + s.w / 2 - COLS / 2, z: p.y + s.h / 2 - ROWS / 2, a: -Math.PI / 2 * p.r }; }
  sync(box, chosen) {
    const live = new Set(box.map(p => p.uid));
    for (const [id, m] of this.pieces) if (!live.has(id)) { this.pieces.delete(id); const s = m.g.scale.x, y = m.g.position.y; this.tween(.22, t => { m.g.scale.setScalar(Math.max(.001, s * (1 - t))); m.g.position.y = y + t; }).then(() => this.scene.remove(m.g)); }
    let k = 0;
    for (const p of box) {
      const t = this.target(p); let m = this.pieces.get(p.uid);
      if (!m) { m = { g: piece(this.food, p.id), v: 0, s: 0, sv: 0, y: this.landing ?? 3 + 1.1 * k++, a: t.a }; this.landing = undefined; m.g.position.set(this.from?.x ?? t.x, this.from?.y ?? m.y, this.from?.z ?? t.z); if (this.from) { m.y = this.from.y; m.v = 7; this.from = null; } this.scene.add(m.g); this.pieces.set(p.uid, m); }
      Object.assign(m, { x: t.x, z: t.z, held: false, chosen: p.uid === chosen, r: p.r, id: p.id }); let d = t.a - m.a; m.to = m.a + Math.atan2(Math.sin(d), Math.cos(d));
    }
    this.box0 = box; this.stir(); this.wake();
  }
  toPlane(cx, cy, h) {
    const b = this.canvas.getBoundingClientRect(); this.ray.setFromCamera(new T.Vector2((cx - b.left) / b.width * 2 - 1, 1 - (cy - b.top) / b.height * 2), this.cam);
    return this.ray.ray.intersectPlane(new T.Plane(V(0, 1, 0), -h), V(0, 0, 0));
  }
  over(cx, cy) { const b = this.canvas.getBoundingClientRect(); return cx > b.left && cx < b.right && cy > b.top && cy < b.bottom; }
  pick(cx, cy) { const p = this.toPlane(cx, cy, .4); if (!p) return; const x = Math.floor(p.x + COLS / 2), y = Math.floor(p.z + ROWS / 2); if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return; return occupied(this.box0 ?? []).get(y * COLS + x); }
  /** Ô góc trên trái nếu thả món tại con trỏ; null khi ở ngoài hộp. */
  cell(cx, cy, id, r) { const p = this.toPlane(cx, cy, .4); if (!p || Math.abs(p.x) > 2.6 || Math.abs(p.z) > 2.1) return null; const s = shapeOf(id, r); return { x: Math.round(p.x + COLS / 2 - s.w / 2), y: Math.round(p.z + ROWS / 2 - s.h / 2) }; }
  hold(uid, id, r, cx, cy) {
    let m = uid ? this.pieces.get(uid) : this.held; const p = this.toPlane(cx, cy, .4) ?? V(0, 0, 0);
    if (!m) { m = this.held = { g: piece(this.food, id), a: -Math.PI / 2 * r }; m.to = m.a; m.g.position.set(p.x, 1.25, p.z); this.scene.add(m.g); }
    m.held = true; m.hx = p.x; m.hz = p.z; if (!uid) this.held = m; this.tokki.look.tx = clamp(p.x / 3, -1, 1); this.tokki.look.ty = .5; this.touch(); if (this.tokki.mood !== 'wow') this.tokki.feel('wow'); this.wake();
  }
  drop() { if (this.tokki.mood === 'wow') this.tokki.feel('normal'); if (this.held) { this.scene.remove(this.held.g); this.landing = this.held.g.position.y; this.held = null; } this.mark(); this.tokki.look.tx = this.tokki.look.ty = 0; }
  /** Ô gợi ý: đặt được thì sáng dưới món đang cầm; vướng thì báo đỏ, ô nhỏ lại (không chỉ dựa vào màu). */
  mark(at, id, ok, swap) {
    const cells = at ? shapeOf(id, at.r).cells : []; this.ghost.forEach((m, i) => { m.visible = !!cells[i]; if (cells[i]) { m.position.set(at.x + cells[i][0] + .5 - COLS / 2, ok && !swap ? .07 : .84, at.y + cells[i][1] + .5 - ROWS / 2); m.material.depthTest = !!ok; m.material.color.set(ok ? '#6fae3f' : '#d2343d'); m.scale.setScalar(ok ? 1 : .55); } }); this.wake();
  }
  nope() { const g = this.box; this.tween(.32, t => { const x = .1 * Math.sin(t * 19) * (1 - t); g.position.x = x; }, t => t); }
  spice(n) { this.tokki.heatTo = [0, .08, .22, .5, 1][n]; this.hot = n; this.wake(); }

  stir() { this.until = performance.now() + 1600; } // còn vật đang rơi thì mới vẽ lại bóng đổ
  /** Người dùng vừa thao tác: Tokki ngưng rao, quay lại phụ. */
  touch() { this.touched = performance.now(); if (this.tray) { this.scene.remove(this.tray); this.tokki.hold(null); this.tray = null; } if (this.asleep) this.nap(false); }
  nap(on) { const k = this.tokki; this.asleep = k.asleep = on; k.feel(on ? 'sleep' : 'shock', on ? 0 : .8); if (on) k.play('sleep'); else k.play('surprise', true); }
  /** Mỗi việc người dùng làm có một phản ứng riêng. */
  react(what, id, at) {
    const k = this.tokki, p = k.o.position, top = V(p.x + .2, p.y + 3.1, p.z + .9), spot = at ? V(at.x, 1, at.z) : top; this.touch(); k.halt(); k.facing = 0;
    const R = { hot: ['hot', 'shake', 'drop'], sea: ['love', 'cheer', 'heart'], veg: ['happy', 'nod', 'heart'], base: ['wow', 'cheer', 'star'], topping: [any(['happy', 'joy', 'love']), any(['nod', 'poke']), 'star'], out: ['sad', 'shake', 'drop'], turn: ['smug', 'nod', 'note'], undo: ['shock', 'surprise', 'bang'], clear: ['shock', 'surprise', 'puff'], nope: ['hurt', 'shake', 'bang'], full: ['joy', 'cheer', 'star'], auto: ['wow', 'cheer', 'star'], poke: [any(['joy', 'love', 'shock']), 'poke', any(['heart', 'note'])], hi: ['happy', 'wave', 'heart'] }[what]; if (!R) return;
    k.feel(R[0], what === 'full' ? 3 : 1.7); k.play(R[1], true); this.sparks.emit(R[2], spot, what === 'full' ? 9 : 4); if (what === 'poke') this.poked = (this.poked ?? 0) + 1; if (this.poked === 6) { this.poked = 0; k.feel('dizzy', 2.4); this.sparks.emit('star', top, 7); }
  }
  hitTokki(cx, cy) { const p = this.tokki.o.position; this.toPlane(cx, cy, 0); return this.ray.ray.intersectsSphere(new T.Sphere(V(p.x, p.y + 2.1, p.z - .7), 1.35)); }
  async live() {
    const k = this.tokki, idle = () => performance.now() - this.touched, act = deck(['offer', 'offer', 'offer', 'stroll', 'peek', 'dance', 'shout']);
    for (;;) {
      if (calm) { k.halt(); k.o.position.x = 0; k.play(k.rest); await awake(); } await this.wait(.4); if (this.show || this.held || this.asleep || idle() < 4500) continue; if (idle() > 75000) { this.nap(true); this.app.say('Khò khò… Chạm vào Tokki để gọi dậy nha.'); continue; }
      const from = this.touched, cut = () => this.touched !== from || this.show; await this[act()](cut); if (!cut()) { k.props(); k.feel('normal'); k.play(k.rest); } else { k.props(); if (!this.show) k.goTo(0, -2.72); } await this.pause(1.6, cut);
    }
  }
  async stroll(cut) { const k = this.tokki; k.feel('happy'); for (const x of [this.reach, -this.reach, 0]) if (!cut()) await k.goTo(x, -2.72); }
  async offer(cut) {
    const o = this.app.offer(), k = this.tokki; if (!o) return this.dance(cut); await k.goTo(any([-1, 1]) * this.reach * .7, -2.72); if (cut()) return;
    const g = this.tray = piece(this.food, o.id); g.userData.k = 40; g.scale.setScalar(.01); g.position.copy(k.handAt()); this.scene.add(g); this.tween(.4, t => g.scale.setScalar(.46 * t), ease.back); k.hold(g); k.feel(any(['sell', 'wow', 'shout'])); k.play('present'); this.sparks.emit('star', k.handAt(), 4); k.say(2.6); this.app.say(o.text, o.id); await this.pause(6.5, cut);
    if (this.tray === g) { this.tray = null; k.hold(null); this.tween(.25, t => g.scale.setScalar(.46 * (1 - t) + .001)).then(() => this.scene.remove(g)); }
  }
  /** Món đang bưng trên tay bay thẳng vào hộp. */
  give() { if (this.tray) this.from = this.tray.position.clone(); }
  async peek(cut) { const k = this.tokki, p = k.o.position, y = this.sink; await this.tween(.35, t => { p.y = y - 2.6 * t; }, ease.inOut); await this.pause(.7, cut); p.x = any([-1, 1]) * this.reach * .8; k.feel('joy', 2); await this.tween(.3, t => { p.y = y - 2.6 * (1 - t); }, ease.back); p.y = this.show ? p.y : this.sink; if (!cut()) { k.play('surprise', true); k.say(1); this.app.say('Ú òa! Bạn còn ở đó không?'); this.sparks.emit('bang', V(p.x, p.y + 3.2, p.z + 1), 3); await this.pause(2, cut); } if (!cut()) await k.goTo(0, -2.72); }
  async dance(cut) { const k = this.tokki; k.feel('joy'); k.play('dance'); for (let i = 0; i < 4 && !cut(); i++) { this.sparks.emit('note', V(k.o.position.x + any([-.8, .8]), k.o.position.y + 2.8, -1.9), 2); await this.pause(1, cut); } }
  async shout(cut) { const k = this.tokki; k.props(['mega']); k.feel('shout'); k.play('call'); k.say(2.4); this.app.say(any(CRIES)); await this.pause(3.4, cut); }

  move(m, dt) {
    const g = m.g, k = calm ? 1 : 1 - Math.exp(-16 * dt); m.a = lerp(m.a, m.to, k);
    if (m.held) { const px = g.position.x, pz = g.position.z; g.position.x = lerp(px, m.hx, calm ? 1 : 1 - Math.exp(-26 * dt)); g.position.z = lerp(pz, m.hz, calm ? 1 : 1 - Math.exp(-26 * dt)); g.position.y = lerp(g.position.y, 1.25, k); g.rotation.set(calm ? 0 : clamp((g.position.z - pz) * 1.6, -.4, .4), m.a, calm ? 0 : clamp((px - g.position.x) * 1.6, -.4, .4)); g.scale.setScalar(1.05); m.v = 0; m.y = g.position.y; m.s = 0; return; }
    g.position.x = lerp(g.position.x, m.x, k); g.position.z = lerp(g.position.z, m.z, k); g.rotation.set(0, m.a, 0);
    if (calm) { m.y = REST + (m.chosen ? .45 : 0); m.s = 0; } else if (m.chosen) { m.y = lerp(m.y, REST + .5, k); m.v = 0; } else {
      m.v -= 38 * dt; m.y += m.v * dt;
      if (m.y < REST) { m.y = REST; if (m.v < -2.4) { m.sv -= Math.min(5, -m.v * .34); for (const q of this.pieces.values()) if (q !== m && Math.hypot(q.x - m.x, q.z - m.z) < 2) q.sv += .9; m.v *= -.3; } else m.v = 0; }
      m.sv += (-190 * m.s - 13 * m.sv) * dt; m.s += m.sv * dt;
    }
    const s = clamp(m.s, -.4, .4); g.position.y = m.y; g.scale.set(1 - s * .4, 1 + s, 1 - s * .4);
  }
  update(dt, t) {
    const k = this.tokki; k.update(dt, calm); this.sparks.update(dt); for (const m of this.pieces.values()) this.move(m, dt); if (this.held) this.move(this.held, dt); const top = k.o.position;
    this.shade.position.x = top.x; this.shade.position.z = top.z + .3; if (this.held || this.show || performance.now() < this.until || calm) this.sun.shadow.needsUpdate = true;
    const hot = (this.hot ?? 0) >= 3 && !calm;
    for (const m of this.steam) { const q = (m.userData.k + t * .55) % 1, side = m.userData.k * 8 % 2 < 1 ? -1 : 1; m.visible = hot; if (hot) { m.position.set(top.x + side * (1.25 + q * .5), top.y + 2.35 + q * 1.3, top.z - .6); m.scale.setScalar(.6 + q * 1.5); m.material.opacity = (this.hot === 4 ? .75 : .4) * Math.sin(q * Math.PI); } }
    this.app.move?.(V(top.x, top.y + 3.9, top.z).project(this.cam).x);
    if (this.conf) {
      const M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(); this.conf.forEach((c, i) => { c.v.y -= 7 * dt; c.v.multiplyScalar(1 - .9 * dt); c.p.addScaledVector(c.v, dt); c.a += dt * c.w; e.set(c.a, c.a * .7, i); M.compose(c.p, q.setFromEuler(e), V(1, 1, 1)); this.bits.setMatrixAt(i, M); }); this.bits.instanceMatrix.needsUpdate = true;
    }
    if (this.show && !calm) this.shot.azim = 9 * Math.sin((t - this.t0) * .5);
  }
  burst() {
    if (calm) return; const cols = ['#f0545b', '#ffcc33', '#ffffff', '#ff9d9f', '#74b544', '#ff9233'].map(c => new T.Color(c));
    this.conf = Array.from({ length: 130 }, (_, i) => { this.bits.setColorAt(i, cols[i % 6]); const a = Math.random() * 6.28, s = 1 + Math.random() * 3.2; return { p: V((Math.random() - .5) * 2, .8, (Math.random() - .5) * 1.5), v: V(Math.cos(a) * s, 5.5 + Math.random() * 4.5, Math.sin(a) * s), a: Math.random() * 6, w: 4 + Math.random() * 8 }; });
    this.bits.instanceColor.needsUpdate = true; this.bits.visible = true;
  }
  /** Màn mở hộp: đậy nắp, rung, bật nắp, khoe món. */
  async magic() {
    this.touch(); this.show = true; this.t0 = performance.now() / 1000; const k = this.tokki; k.halt(); k.props(); k.facing = 0; k.o.position.x = 0; k.feel('wow'); k.play('idle'); const L = this.lid, ty = this.tokki.o, y0 = ty.position.y; L.visible = true; L.scale.setScalar(1); L.rotation.set(0, 0, 0); L.position.set(0, 5, 0); this.tokki.look.ty = .5;
    this.moveCam(this.stageShot(0), .7); this.tween(.7, t => { ty.position.y = lerp(y0, .1, t); });
    await this.tween(.5, t => { L.position.y = lerp(5, .79, t); }, t => t * t * t);
    const squash = (a, d) => this.tween(d, t => { const s = 1 + a * Math.sin(t * Math.PI) * (1 - t * .3); for (const g of [this.box, L]) g.scale.set(1 - (s - 1) * .4, s, 1 - (s - 1) * .4); }, t => t);
    k.play('poke', true); await squash(-.14, .22); k.feel('shock'); k.play('surprise', true);
    await this.tween(1.15, t => { const k = t * t; for (const g of [this.box, L]) { g.rotation.z = .035 * k * Math.sin(t * 58); g.position.x = .06 * k * Math.sin(t * 71); } L.position.y = .79 + .1 * k * Math.abs(Math.sin(t * 40)); this.glow.intensity = 40 * k; }, t => t);
    for (const g of [this.box, L]) { g.rotation.z = 0; g.position.x = 0; }
    await squash(-.2, .16); this.burst(); k.feel('love'); k.play('cheer', true); this.sparks.emit('heart', V(0, 3.4, -1.6), 8); if (!calm) for (const m of this.pieces.values()) { m.v = 5 + Math.random() * 2.5; m.y = REST + .01; }
    this.tween(.5, t => { this.glow.intensity = 90 * (1 - t); });
    this.tween(1.1, t => { L.position.set(1.4 * t, .79 + 6.5 * t, -2.4 * t); L.rotation.set(-2.6 * t, 1.2 * t, .8 * t); L.scale.setScalar(Math.max(.001, 1 - t ** 3)); }, ease.out).then(() => { L.visible = false; });
    await this.wait(.95); if (!calm && this.show) { setTimeout(() => { if (this.show) { k.feel('joy'); k.play('dance'); } }, 700); }
  }
  endMagic() { this.show = false; this.touched = performance.now(); this.tokki.feel('normal'); this.tokki.play(this.tokki.rest); this.stir(); this.conf = null; this.bits.visible = false; this.glow.intensity = 0; this.lid.visible = false; this.tokki.look.ty = 0; this.reframe(); this.wake(); }
}
