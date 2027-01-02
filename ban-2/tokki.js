// Diễn viên Tokki: khung xương, biểu cảm, đi lại, cầm món, nói chuyện. Không biết gì về giao diện.
import * as T from './vendor/three.js';
const { clamp, lerp } = T.MathUtils, V = (x, y, z) => new T.Vector3(x, y, z), near = (k, dt) => 1 - Math.exp(-k * dt);

// tâm trạng -> [mắt, miệng, nhướn mày (null = ẩn), nghiêng mày, nước mắt, độ mở mắt]
const MOODS = {
  normal: ['eye', 'mouth'], happy: ['happy', 'mouth'], joy: ['squint', 'laugh'], shout: ['happy', 'laugh'], sell: ['eye', 'laugh', .05, 0], wow: ['star', 'laugh'], love: ['heart', 'laugh'],
  shock: ['eye', 'oh', .12, 0, 0, 1.18], sad: ['eye', 'pout', .02, .35, 1], hurt: ['squint', 'pout', 0, .3, 1], dizzy: ['dizzy', 'oh'], hot: ['squint', 'oh', 0, .2, 1], smug: ['eye', 'mouth', -.03, -.25, 0, .55], think: ['eye', 'pout', .07, -.12], sleep: ['sleep', null],
};
const SHOW = { bep: ['idle'], hauan: ['hold', 'fork', 'spoon'], yeudoi: ['hold', 'heart'], cayxe: ['hold', 'chili'], ngunuong: ['idle', 'carrot'] };
const PROPS = ['fork', 'spoon', 'heart', 'carrot', 'chili', 'phone', 'bento', 'mega'], EYES = ['eye', 'happy', 'sleep', 'squint', 'star', 'heart', 'dizzy'], MOUTHS = ['mouth', 'laugh', 'oh', 'pout'];

export class Rabbit {
  constructor(gltf, { tilt = 0 } = {}) {
    this.o = new T.Group(); const lean = new T.Group(); this.turn = new T.Group(); this.body = gltf.scene.clone(true); lean.rotation.x = tilt; this.o.add(lean); lean.add(this.turn); this.turn.add(this.body);
    const by = {}; this.body.traverse(o => { if (o.name) by[o.name] ??= o; o.castShadow = false; }); this.n = k => by[k];
    // Khớp cổ riêng cho việc "nhìn theo": hoạt cảnh xoay đầu, khớp này xoay thêm, hai bên không cộng dồn vào nhau.
    const head = by.head, at = head.position.clone(), inner = new T.Group(); this.neck = new T.Group(); this.neck.position.copy(at); inner.position.copy(at).negate(); head.parent.add(this.neck); this.neck.add(inner); inner.add(head);
    this.hand = new T.Object3D(); this.hand.position.set(.42, -.5, .2); by.armR.add(this.hand);
    this.mix = new T.AnimationMixer(this.body); this.act = {}; this.all = []; // mỗi hoạt cảnh có bản đôi: diễn lại khi đang diễn dở thì bản mới hòa dần vào bản cũ
    for (const c of gltf.animations) { const [a, z] = [c, c.clone()].map(k => { const x = this.mix.clipAction(k); x.w = 0; x.len = c.duration; this.all.push(x); return x; }); a.twin = z; z.twin = a; this.act[c.name] = a; }
    this.skin = []; for (const p of ['head', 'earL', 'earR']) by[p].children.forEach(c => c.traverse(m => { if (m.isMesh && !Object.values(by).some(b => b !== by[p] && b !== c && b.isObject3D && b.parent === by[p] && b === m)) { m.material = m.material.clone(); this.skin.push(m.material); } }));
    this.look = { x: 0, y: 0, tx: 0, ty: 0 }; this.heading = this.facing = 0; this.speed = 0; this.heat = this.heatTo = 0; this.blink = 2; this.talk = 0; this.clock = 0; this.brow0 = { L: by.browL.position.y, R: by.browR.position.y };
    this.mix.addEventListener('finished', e => { if (e.action === this.cur) this.play(this.rest); });
    this.wear('bep'); this.cur.w = 1;
  }
  wear(who) { const [rest, ...props] = SHOW[who]; this.who = who; this.rest = rest; this.own = props; this.props(props); this.feel('normal'); this.play(rest); }
  /** Mặc đồ theo mùa: giấu mũ bếp và tạp dề, gắn đồ vào đúng khớp, thêm hành động "mua". Đồ cầm tay (c_) chỉ hiện lúc diễn. */
  mac(gltf) {
    for (const k of ['hat', 'body']) for (const c of this.n(k).children) if (!Object.values(this.khop ??= Object.fromEntries(['head', 'armL', 'armR', 'hat', 'earL', 'earR'].map(x => [x, this.n(x)]))).includes(c) && c !== this.neck) c.visible = false;
    const ds = []; gltf.scene.clone(true).traverse(o => { if (/^(ao|c)_/.test(o.name)) ds.push(o); }); this.cam = [];
    for (const o of ds) { const x = this.n(o.parent.name) ?? this.n(o.name.slice(3)); x.add(o); o.traverse(m => { m.castShadow = false; }); if (o.name[0] === 'c') { o.visible = false; this.cam.push(o); } }
    for (const c of gltf.animations.filter(a => a.name === 'mua')) { const [a, z] = [c, c.clone()].map(k => { const x = this.mix.clipAction(k); x.w = 0; x.len = c.duration; this.all.push(x); return x; }); a.twin = z; z.twin = a; this.act.mua = a; }
  }
  props(list = this.own) { for (const p of PROPS) this.n('p_' + p).visible = list.includes(p); }
  /** Đổi tâm trạng; có `secs` thì tự về bình thường. */
  feel(mood, secs = 0) {
    const [eyes, mouth, up = null, slant = 0, tears = 0, open = 1] = MOODS[mood]; this.mood = mood; this.moodEnd = secs ? this.clock + secs : 0; this.eyes = eyes; this.open = open; this.lips = mouth && this.n(mouth);
    for (const k of EYES) for (const s of 'LR') this.n(k + s).visible = k === eyes; for (const k of MOUTHS) this.n(k).visible = k === mouth; this.n('lip').visible = !['oh', 'pout'].includes(mouth);
    for (const s of 'LR') { const b = this.n('brow' + s); b.visible = up !== null; b.position.y = this.brow0[s] + (up ?? 0); b.rotation.z = (s === 'L' ? 1 : -1) * slant; this.n('tear' + s).visible = !!tears; }
  }
  /** Chuyển hoạt cảnh. Trọng số do update() kéo dần nên đổi liên tục cũng không giật. */
  play(name, once = false, speed = 1) {
    let a = this.act[name]; if (once && a.w && !(this.cur === a && a.time < a.len * .6)) a = this.act[name] = a.twin; a.timeScale = speed; if (this.cur === a && (!once || a.time < a.len * .6)) return a.len / speed; if (once || !a.w) { a.reset(); a.timeScale = speed; } // còn đang phát dở thì đi tiếp, không tua về đầu
    a.setLoop(once ? T.LoopOnce : T.LoopRepeat, once ? 1 : Infinity); a.clampWhenFinished = once; a.paused = false; a.play(); this.cur = a; this.once = once; return a.len / speed;
  }
  say(secs) { this.talk = secs; }
  /** Đi tới (x, z) rồi quay mặt theo `facing`. Trả về Promise khi tới nơi. */
  goTo(x, z, { run = false, facing = 0 } = {}) { this.goal?.done(); return new Promise(done => { this.goal = { x, z, run, done }; this.facing = facing; }); }
  halt() { this.goal?.done(); this.goal = null; }
  hold(g) { this.item = g; }
  handAt(v = V(0, 0, 0)) { return this.hand.getWorldPosition(v); }
  update(dt, still) {
    this.clock += dt; if (this.moodEnd && this.clock > this.moodEnd) this.feel(this.asleep ? 'sleep' : 'normal');
    const p = this.o.position, g = this.goal;
    if (g && still) { p.x = g.x; p.z = g.z; this.heading = this.facing; this.goal = null; g.done(); }
    else if (g) {
      const dx = g.x - p.x, dz = g.z - p.z, dist = Math.hypot(dx, dz), want = Math.atan2(dx, dz); let d = want - this.heading; d = Math.atan2(Math.sin(d), Math.cos(d)); this.heading += d * near(9, dt);
      const top = g.run ? 3.4 : 1.55; this.speed = lerp(this.speed, Math.min(top, .25 + dist * 3) * Math.max(0, Math.cos(d)) ** 2, near(8, dt)); const step = Math.min(dist, this.speed * dt); if (dist > 1e-4) { p.x += dx / dist * step; p.z += dz / dist * step; }
      this.play(g.run ? 'run' : 'walk', false, clamp(this.speed / (g.run ? 2.5 : 1.15), .55, 1.6)); if (dist < .04) { this.goal = null; this.speed = 0; this.play(this.rest); g.done(); }
    } else { let d = this.facing - this.heading; d = Math.atan2(Math.sin(d), Math.cos(d)); this.heading += d * near(8, dt); }
    if (this.cam) { const dien = this.cur === this.act.mua || this.cur === this.act.mua?.twin; for (const c of this.cam) c.visible = dien; }
    this.turn.rotation.y = this.heading;
    let sum = 0; for (const a of this.all) { if (a === this.cur) a.w += (1 - a.w) * near(10, dt); else if (a.w) { a.w *= 1 - near(10, dt); if (a.w < .005) { a.w = 0; a.stop(); } } sum += a.w; } for (const a of this.all) if (a.w) a.setEffectiveWeight(a.w / sum);
    // Hai tư thế tay cách nhau gần nửa vòng thì phép hòa có thể đổi chiều đột ngột: giới hạn tốc độ xoay (chạy nhanh nhất cũng chỉ ~740 độ/giây).
    this.arms ??= ['armL', 'armR'].map(k => ({ o: this.n(k), raw: this.n(k).quaternion.clone(), out: this.n(k).quaternion.clone() })); for (const m of this.arms) m.o.quaternion.copy(m.raw);
    if (!still) this.mix.update(dt); else if (!this.posed) { this.posed = true; this.mix.update(.01); }
    for (const m of this.arms) { m.raw.copy(m.o.quaternion); if (still) m.out.copy(m.raw); else m.out.rotateTowards(m.raw, 15 * dt); m.o.quaternion.copy(m.out); }
    const L = this.look, k = near(6, dt), free = this.asleep || still ? 0 : 1; L.x += (L.tx * free - L.x) * k; L.y += (L.ty * free - L.y) * k; this.neck.rotation.set(L.y * .32, clamp(L.x * .55 - Math.sin(this.heading) * .25, -.7, .7), 0);
    this.blink -= dt; if (this.blink < 0) this.blink = 1.4 + Math.random() * 3.2; const lid = still || this.eyes !== 'eye' ? 1 : this.blink < .16 ? clamp(Math.abs(this.blink / .08 - 1), .08, 1) : 1; for (const s of 'LR') this.n('eye' + s).scale.y = lid * this.open;
    if (this.talk > 0) this.talk -= dt; if (this.lips) this.lips.scale.y = this.talk > 0 && !still ? .5 + .6 * Math.abs(Math.sin(this.clock * 15) * Math.cos(this.clock * 6.3)) : 1;
    if (this.n('tearL').visible) for (const s of 'LR') this.n('tear' + s).scale.setScalar(.8 + .35 * Math.sin(this.clock * 5 + (s === 'L' ? 0 : 2)));
    this.heat += (this.heatTo - this.heat) * near(5, dt); for (const m of this.skin) m.color.setRGB(1, 1 - .42 * this.heat, 1 - .5 * this.heat);
    if (this.item) { this.o.updateMatrixWorld(true); const h = this.handAt(), it = this.item; h.y += .34; h.z += .22; h.x += .4; it.position.lerp(h, still ? 1 : near(it.userData.k = Math.min(30, (it.userData.k ?? 4) + 26 * dt), dt)); it.rotation.y += still ? 0 : dt * 1.1; it.rotation.x = lerp(it.rotation.x, .5, near(6, dt)); }
  }
}

/* ---------- bóng mềm và biểu tượng bay: rẻ hơn bóng đổ thật rất nhiều ---------- */
const paint = (size, draw) => { const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); const t = new T.CanvasTexture(c); t.colorSpace = 'srgb'; return t; };
export function blob(w, d, strength = .3) {
  const map = paint(128, (g, s) => { const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); r.addColorStop(0, `rgba(140,43,51,${strength})`); r.addColorStop(.55, `rgba(140,43,51,${strength * .6})`); r.addColorStop(1, 'rgba(140,43,51,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); });
  const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = -1; return m;
}
const ICON = {
  heart: ['#f0454d', 'M32 54C8 38 6 26 8 18c3-10 17-12 24 0 7-12 21-10 24 0 2 8 0 20-24 36z'], star: ['#ffb52e', 'M32 6l8 17 19 2-14 13 4 19-17-10-17 10 4-19L5 25l19-2z'],
  note: ['#5b2a24', 'M24 12l28-6v32a8 8 0 1 1-6-7.700V20l-16 3.500V46a8 8 0 1 1-6-7.700z'], drop: ['#7cc8f2', 'M32 6c12 18 18 26 18 34a18 18 0 0 1-36 0c0-8 6-16 18-34z'], puff: ['#ffffff', 'M32 10a22 22 0 1 0 .1 0z'], bang: ['#cf2f3a', 'M26 6h12l-3 34h-6zM32 46a6 6 0 1 0 .1 0z'],
};
export class Sparks {
  constructor(scene) {
    this.map = Object.fromEntries(Object.entries(ICON).map(([k, [fill, d]]) => [k, paint(72, g => { const p = new Path2D(d); g.translate(4, 4); g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = '#fff'; if (k !== 'puff') g.stroke(p); g.fillStyle = fill; g.fill(p); })]));
    this.pool = Array.from({ length: 26 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthWrite: false })); s.visible = false; s.t = 9; scene.add(s); return s; }); this.i = 0;
  }
  emit(kind, at, n = 5, { spread = .7, size = .34, life = 1.3 } = {}) {
    for (let k = 0; k < n; k++) { const s = this.pool[this.i++ % this.pool.length], a = Math.random() * 6.28; s.material.map = this.map[kind]; s.material.needsUpdate = true; s.visible = true; s.t = -k * .07; s.life = life * (.8 + Math.random() * .4); s.size = size * (.75 + Math.random() * .5); s.position.copy(at); s.v = V(Math.cos(a) * spread, 1.1 + Math.random() * .9, Math.sin(a) * spread * .4); s.w = Math.random() * 6; }
  }
  update(dt) { for (const s of this.pool) if (s.visible) { s.t += dt; if (s.t < 0) { s.scale.setScalar(.001); continue; } const k = s.t / s.life; if (k >= 1) { s.visible = false; continue; } s.v.multiplyScalar(1 - 1.1 * dt); s.position.addScaledVector(s.v, dt); s.position.x += Math.sin(s.t * 5 + s.w) * .25 * dt; s.scale.setScalar(s.size * Math.min(1, k * 7) * (k > .7 ? (1 - k) / .3 : 1) + .001); s.material.rotation = Math.sin(s.t * 4 + s.w) * .3; } }
}
