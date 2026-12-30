// Kiểu vật liệu của nguyên liệu: mỗi kiểu có cách dựng và cách rơi vào tô riêng. Món mới chỉ cần chọn kiểu, không viết hoạt cảnh.
import * as T from './vendor/three.js';
const { lerp, clamp } = T.MathUtils, V = (x, y, z) => new T.Vector3(x, y, z), TAU = Math.PI * 2;
const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = V(0, 0, 0), S = V(1, 1, 1);
export const ramp = (a, b, t) => clamp((t - a) / (b - a), 0, 1), soft = t => t * t * (3 - 2 * t);

/** Số ngẫu nhiên có hạt giống: mở lại món cũ thì tô trông y như trước. */
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const TU = 3; // độ cao món bắt đầu rơi, ngang miệng muôi của Tokki
export const NHE = matchMedia('(max-width: 899px)').matches; // điện thoại: bỏ lớp phủ bóng tốn sức, để dành cho độ nét
export const wet = ({ clearcoat = .3, clearcoatRoughness = .35, ...o } = {}) => (NHE ? new T.MeshStandardMaterial({ ...o, roughness: (o.roughness ?? .42) * (1 - clearcoat * .35) }) : new T.MeshPhysicalMaterial({ roughness: .42, clearcoat, clearcoatRoughness, ...o }));
export const shadow = m => { m.castShadow = m.receiveShadow = true; return m; };

/** Lớp nền dưới cơm, mì: nở ngang và nhô dần lên trong lòng tô, không lòi xuống đáy. */
const rise = (m, k) => { m.visible = k > 0; m.scale.set(Math.max(.001, k), 1, Math.max(.001, k)); m.position.y = (k - 1) * .75; };

/** Hộp bo góc: kéo từng đỉnh về lõi hộp rồi đẩy ra một khoảng r. */
export function hopTron(w, h, d, r, n = 14) { const o = new T.BoxGeometry(w, h, d, n, n, n), p = o.attributes.position, nn = o.attributes.normal, v = V(0, 0, 0), c = V(0, 0, 0), k = (x, m) => clamp(x, -m, m); r = Math.min(r, w / 2, h / 2, d / 2) * .999; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(k(v.x, w / 2 - r), k(v.y, h / 2 - r), k(v.z, d / 2 - r)); v.sub(c); if (v.lengthSq() < 1e-12) v.fromBufferAttribute(nn, i); v.normalize(); nn.setXYZ(i, v.x, v.y, v.z); c.addScaledVector(v, r); p.setXYZ(i, c.x, c.y, c.z); } return o; }
/** Gộp nhiều khối nhỏ khác màu thành một lưới, đỡ số lần vẽ. ds: [{ geo, mau, p, s, e }] */
export const gop = ds => { const pos = [], nor = [], col = [], idx = [], c = new T.Color(), v = V(0, 0, 0), m = new T.Matrix4(), q = new T.Quaternion(); for (const { geo, mau, p = [0, 0, 0], s = [1, 1, 1], e = [0, 0, 0] } of ds) { const b = pos.length / 3, P0 = geo.attributes.position, N0 = geo.attributes.normal; m.compose(V(...p), q.setFromEuler(E.set(...e)), V(...s)); c.set(mau); for (let i = 0; i < P0.count; i++) { v.fromBufferAttribute(P0, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(N0, i); v.set(v.x / s[0], v.y / s[1], v.z / s[2]).applyQuaternion(q).normalize(); nor.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); } for (const i of geo.index.array) idx.push(b + i); } const g = new T.BufferGeometry(); for (const [k, a] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(a), 3)); g.setIndex(idx); return g; };

/* ---------- HẠT: cơm, bắp. Đổ thành dòng rồi vun lên. ---------- */
export function grains({ color = '#f3e6cc', under = '#b39a6c', n = 2200, size = [.05, .046, .088], area, seed = 1 }) {
  const r = rng(seed), g = new T.Group(), geo = new T.SphereGeometry(1, NHE ? 6 : 8, NHE ? 5 : 6), m = shadow(new T.InstancedMesh(geo, wet({ color: '#fff', roughness: .48, clearcoat: .25, emissive: '#6b4a20', emissiveIntensity: .32 }), n)); m.frustumCulled = false; m.castShadow = !NHE;
  const base = under && shadow(new T.Mesh(area.dome(-.05), new T.MeshStandardMaterial({ color: under, roughness: .95 }))); g.add(m); if (base) g.add(base);
  const c0 = new T.Color(color), c = new T.Color(), at = Array.from({ length: n }, (_, i) => {
    const p = area.pick(r), tilt = .9, deep = r(); c.copy(c0).multiplyScalar(.74 + .26 * deep + r() * .06); m.setColorAt(i, c);
    return { p: V(p.x, area.y(p.x, p.z) + (deep - .55) * .11, p.z), q: new T.Quaternion().setFromEuler(new T.Euler((r() - .5) * tilt, r() * TAU, (r() - .5) * tilt)), s: .86 + r() * .28, d: r() ** .8 * .62, jx: (r() - .5) * .35, jz: (r() - .5) * .35 };
  });
  return { o: g, time: 1.15, set(t) {
    if (base) rise(base, soft(ramp(.2, .9, t)));
    for (let i = 0; i < n; i++) { const a = at[i], k = ramp(a.d, a.d + .36, t), f = k * k; P.set(lerp(a.jx, a.p.x, soft(k)), lerp(TU, a.p.y, f), lerp(a.jz, a.p.z, soft(k))); S.set(size[0], size[1], size[2]).multiplyScalar(k ? a.s : 0); m.setMatrixAt(i, M.compose(P, a.q, S)); }
    m.instanceMatrix.needsUpdate = true;
  } };
}

/* ---------- SỢI: mì, giá, cà rốt sợi. Thả xuống, cuộn và rũ. ---------- */
export function strands({ color = '#f0c980', n = 46, r: rad = .042, len = 5, coil = .75, area, seed = 2, seg = 64, sides = 6, gloss = .5, rough = .36, tip, lay, vary = .13, under, flat = 1, cap = 1, mau2 }) {
  const r = rng(seed), pos = [], hang = [], nor = [], along = [], col = [], idx = [], A = new T.Color(color), B = new T.Color(tip ?? color), D2 = new T.Color(mau2 ?? color), C = new T.Color();
  for (let i = 0; i < n; i++) {
    const c = area.pick(r), dir = (lay ?? 0) + (r() - .5) * .7, arc = (r() - .5) * .5, R0 = coil * (.45 + r() * .75), w = r() < .5 ? 1 : -1, a0 = r() * TAU, turns = len / (R0 * 5), lift = r() * area.depth, wob = r() * 9, pts = [];
    for (let k = 0, K = lay === undefined ? 22 : 4; k <= K; k++) { const u = k / K; if (lay !== undefined) { const q = (u - .5) * len * (.8 + .3 * r()), side = arc * (u - .5) ** 2 * 2.4 * len, x = c.x + Math.cos(dir) * q - Math.sin(dir) * side, z = c.z + Math.sin(dir) * q + Math.cos(dir) * side; pts.push(V(x, area.y(x, z) + lift, z)); continue; } const a = a0 + w * u * turns * TAU, q = R0 * (1 + .28 * Math.sin(u * 5 + wob)), lim = area.r * .97; let x = c.x * .72 + Math.cos(a) * q, z = c.z * .72 + Math.sin(a) * q; const h = Math.hypot(x, z); if (h > lim) { x *= lim / h; z *= lim / h; } pts.push(V(x, area.y(x, z) + lift - area.depth * .5 + .06 * Math.sin(u * 14 + wob), z)); }
    const cv = new T.CatmullRomCurve3(pts), fr = cv.computeFrenetFrames(seg, false), b = pos.length / 3, hx = (r() - .5) * .5, hz = (r() - .5) * .5, sh = 1 - vary * .55 + r() * vary, thick = .78 + r() * .44, pha = mau2 ? (r() < .5 ? r() * .25 : .7 + r() * .3) : 0, fq = 9 + r() * 14;
    for (let j = 0; j <= seg; j++) {
      const u = j / seg, p = cv.getPointAt(u), taper = Math.min(1, Math.sin(Math.min(u, 1 - u) * Math.PI * 6) * .9 + .25 || .25), k = cap > 1 && u > .9 ? 1 + (cap - 1) * Math.sin(ramp(.9, 1, u) * Math.PI) ** .5 : u > .06 && u < .94 ? 1 : taper; C.copy(A).lerp(D2, pha).lerp(B, tip ? ramp(.86, 1, u) : 0).multiplyScalar(sh * (1 + vary * .5 * Math.sin(u * fq + wob)));
      for (let s = 0; s < sides; s++) { const a = s / sides * TAU, nx = fr.normals[j], bx = fr.binormals[j], cs = Math.cos(a), sn = Math.sin(a), x = nx.x * cs + bx.x * sn, y = nx.y * cs + bx.y * sn, z = nx.z * cs + bx.z * sn; pos.push(p.x + x * rad * k * thick, p.y + y * rad * k * thick * flat, p.z + z * rad * k * thick); nor.push(x, y, z); hang.push(hx + cs * rad, 1.6 + u * len, hz + sn * rad); along.push(u, i / n); col.push(C.r, C.g, C.b); }
      if (j < seg) for (let s = 0; s < sides; s++) { const p0 = b + j * sides + s, p1 = b + j * sides + (s + 1) % sides; idx.push(p0, p1, p0 + sides, p1, p1 + sides, p0 + sides); }
    }
  }
  const geo = new T.BufferGeometry(); for (const [k, a, s] of [['position', pos, 3], ['normal', nor, 3], ['hang', hang, 3], ['along', along, 2], ['color', col, 3]]) geo.setAttribute(k, new T.BufferAttribute(new Float32Array(a), s)); geo.setIndex(idx);
  const uT = { value: 1 }, bend = mat => { mat.onBeforeCompile = sh => { sh.uniforms.uT = uT; sh.vertexShader = 'uniform float uT; attribute vec3 hang; attribute vec2 along;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'float d = along.y * .3 + along.x * .38; float k = clamp((uT - d) / .32, 0., 1.); k = k * k * (3. - 2. * k); vec3 h = hang; h.y -= min(uT / .35, 1.) * 1.2 + max(uT - .25, 0.) * 5.; vec3 transformed = mix(h, position, k); transformed.y += sin(k * 3.1416) * .12;'); }; return mat; };
  const m = shadow(new T.Mesh(geo, bend(wet({ vertexColors: true, roughness: rough, clearcoat: gloss })))); m.customDepthMaterial = undefined; m.frustumCulled = false;
  const g = new T.Group(); g.add(m); let base; if (under) { base = shadow(new T.Mesh(area.dome(-.16), new T.MeshStandardMaterial({ color: under, roughness: .8 }))); g.add(base); }
  return { o: g, time: 1.1, set(t) { uT.value = t; if (base) rise(base, soft(ramp(.35, .9, t))); } };
}

/* ---------- MIẾNG ĐẶC: bò, gà, tôm. Rơi, va nhau, nảy nhẹ. MỀM: trứng, đậu hũ. Lún rồi rung. ---------- */
export function pieces({ mesh, at, wobble = 0, seed = 3 }) {
  const r = rng(seed), g = new T.Group(), L = at.map(([x, y, z, ry = 0, s = 1, rx = 0, rz = 0], i) => { const o = mesh.clone(); g.add(o); return { o, p: V(x, y, z), e: [rx, ry, rz], s, d: at.length > 1 ? i / at.length * .45 : 0, sp: (r() - .5) * 5 }; });
  g.traverse(o => o.isMesh && shadow(o));
  return { o: g, time: .95, set(t) {
    for (const a of L) {
      const k = ramp(a.d, a.d + .3, t), after = Math.max(0, t - a.d - .3), hop = wobble ? 0 : Math.abs(Math.sin(after * 15)) * .16 * Math.exp(-after * 9), jig = (wobble || .1) * Math.exp(-after * 5.5) * Math.sin(after * 30) * (k === 1 ? 1 : 0);
      a.o.visible = k > 0; a.o.position.set(a.p.x, lerp(TU, a.p.y, k * k) + hop, a.p.z); a.o.rotation.set(a.e[0] + (1 - k) * a.sp * .5, a.e[1] + (1 - k) * a.sp, a.e[2] + (1 - k) * a.sp * .4); const [X, Y, Z] = Array.isArray(a.s) ? a.s : [a.s, a.s, a.s]; a.o.scale.set(X * (1 + jig * .6), Y * (1 - jig), Z * (1 + jig * .6));
    }
  } };
}

/* ---------- SỐT: rót thành dòng, loang ra. ---------- */
export function sauce({ color = '#7c0f08', at = [0, 0, 0], size = .55, h = .2, seed = 4 }) {
  const r = rng(seed), g = new T.Group(), geo = new T.SphereGeometry(1, 48, 24, 0, TAU, 0, Math.PI / 2), p = geo.attributes.position, ph = [r() * 6, r() * 6, r() * 6];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), q = Math.hypot(x, z), k = 1 + (.1 * Math.sin(a * 3 + ph[0]) + .07 * Math.sin(a * 5 + ph[1])) * q; p.setXYZ(i, x * k, y ** .8 * (1 + .1 * Math.sin(q * 11 + a + ph[2])), z * k); } geo.computeVertexNormals();
  const mat = wet({ color, roughness: .38, clearcoat: .7, clearcoatRoughness: .18 }), m = shadow(new T.Mesh(geo, mat)), pour = new T.Mesh(new T.CylinderGeometry(.05, .035, 1, 10), mat); m.position.set(...at); g.add(m, pour);
  return { o: g, time: 1, set(t) { const k = soft(ramp(.18, .9, t)), b = 1 + .05 * Math.sin(t * 20) * (1 - k); m.visible = k > 0; m.scale.set(size * (.25 + .75 * k) * b, h * (.35 + .65 * k), size * (.25 + .75 * k) / b); const top = TU, y0 = lerp(top, at[1], ramp(0, .2, t)), y1 = lerp(top, at[1], ramp(.72, .92, t)); pour.visible = y1 - y0 > .05; pour.scale.y = Math.max(.01, y1 - y0); pour.position.set(at[0], (y0 + y1) / 2, at[2]); } };
}

/* ---------- RẮC: mè, rong biển vụn. Rơi lất phất. ---------- */
export function sprinkle({ color = '#f3dfae', n = 90, size = [.026, .014, .045], spots, seed = 5 }) {
  const r = rng(seed), m = shadow(new T.InstancedMesh(new T.SphereGeometry(1, 7, 5), wet({ color, roughness: .5 }), n)); m.frustumCulled = false; const at = Array.from({ length: n }, () => { const p = spots(r); return { p, q: new T.Quaternion().setFromEuler(new T.Euler((r() - .5) * .9, r() * TAU, (r() - .5) * .9)), d: r() * .6, w: r() * 6 }; });
  return { o: m, time: 1, set(t) { for (let i = 0; i < n; i++) { const a = at[i], k = ramp(a.d, a.d + .4, t); P.set(a.p.x + Math.sin(k * 7 + a.w) * .2 * (1 - k), lerp(TU, a.p.y, k), a.p.z); S.set(...size).multiplyScalar(k ? 1 : 0); m.setMatrixAt(i, M.compose(P, a.q, S)); } m.instanceMatrix.needsUpdate = true; } };
}

/** Tô đá và mặt vun bên trong. `area` cho các kiểu trên biết chỗ nào đặt được và cao bao nhiêu. */
export function bowl({ r = 2.15, color = '#1b1918' } = {}) {
  const pts = [[0, 0], [1.1, 0], [1.25, .06], [1.7, .35], [2.12, .85], [2.3, 1.35], [2.36, 1.5], [2.3, 1.56], [2.2, 1.5], [2.12, 1.3], [1.9, .8], [1.4, .35], [0, .22]].map(p => new T.Vector2(...p)), geo = new T.LatheGeometry(new T.CatmullRomCurve3(pts.map(p => V(p.x, p.y, 0))).getPoints(70).map(p => new T.Vector2(Math.max(0, p.x), p.y)), 72);
  const m = shadow(new T.Mesh(geo, new T.MeshPhysicalMaterial({ color, roughness: .55, clearcoat: .25, clearcoatRoughness: .5, side: T.DoubleSide }))), R = r * .95;
  const y = (x, z) => 1.14 + .4 * (1 - (x * x + z * z) / (R * R)) + .035 * Math.sin(x * 3.1 + 1) * Math.cos(z * 2.7);
  const dome = (dy = 0) => { const d = new T.CircleGeometry(R, 56, 0, TAU), q = []; const RN = 14, SG = 56, ix = []; d.dispose(); for (let i = 0; i <= RN; i++) for (let j = 0; j < SG; j++) { const h = i / RN * R, a = j / SG * TAU, X = Math.cos(a) * h, Z = Math.sin(a) * h; q.push(X, y(X, Z) + dy, Z); if (i < RN) { const p = i * SG + j, n = i * SG + (j + 1) % SG; ix.push(p, n, p + SG, n, n + SG, p + SG); } } const b = new T.BufferGeometry(); b.setAttribute('position', new T.BufferAttribute(new Float32Array(q), 3)); b.setIndex(ix); b.computeVertexNormals(); return b; };
  return { o: m, area: { r: R, depth: .34, y, dome, pick: q => { const h = R * Math.sqrt(q()), a = q() * TAU; return { x: Math.cos(a) * h, z: Math.sin(a) * h }; } } };
}

/* ---------- XẾP MÓN: từ `look` trong dữ liệu quán ra đúng kiểu vật liệu, đúng chỗ. ---------- */
const TRONG = 1.88; // món không vượt vòng này (lòng tô rộng 2.04) nên không bao giờ trào
/** Món cần một chỗ riêng trong tô; các kiểu còn lại phủ cả tô hoặc nằm giữa. */
export const canCho = look => !['hat', 'mi', 'rau', 'giua'].includes(look.k) && !(look.k === 'rac' && !look.color);
/** Chia mặt tô cho các món đang có: ít món thì mỗi món trải rộng, nhiều món thì tự thu lại. Trả về chỗ của từng món theo đúng thứ tự.
    ds: [look]; coTrung: chừa giữa cho trứng. */
export function chia(ds, coTrung) {
  const nang = ds.map(l => (l.k === 'sot' ? .5 : l.k === 'rac' ? .7 : l.dam ? 1.25 : 1)), tong = Math.max(nang.reduce((a, b) => a + b, 0), 1.45), r0 = coTrung ? .74 : ds.length < 3 ? .12 : .3; let a = (235 * Math.PI / 180) - nang[0] / tong * Math.PI;
  return ds.map((l, i) => { const w = nang[i] / tong * TAU, g = a + w / 2, sot = l.k === 'sot'; a += w; if (ds.length === 1 && !coTrung) return { a: g, w: TAU, r0: 0, r1: 1.3, x: 0, z: 0, W: 2.5, T: 2.2 }; const r1 = TRONG, rc = (r0 + r1) / 2 + (sot ? -.05 : .04); return { a: g, w, r0, r1, x: Math.cos(g) * rc, z: Math.sin(g) * rc, W: Math.min(2 * rc * Math.sin(Math.min(w, Math.PI) / 2), 2.7) * .98, T: r1 - r0 }; });
}
const vongMuc = () => { const p = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * TAU, r = .34 + .04 * Math.sin(a * 3); return V(Math.cos(a) * r, .03 * Math.sin(a * 2), Math.sin(a) * r); }), g = new T.Group(); g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p, true), 40, .105, 9, true), wet({ color: '#f1e4d3', roughness: .4, clearcoat: .5, emissive: '#7a4a3a', emissiveIntensity: .12 }))); g.children[0].position.y = .1; return g; };
const thanhCua = () => { const geo = new T.CapsuleGeometry(.1, .62, 4, 12), p = geo.attributes.position, c = new Float32Array(p.count * 3), A = new T.Color('#c92f1c'), B = new T.Color('#fbeee4'), C = new T.Color(); for (let i = 0; i < p.count; i++) { C.copy(B).lerp(A, soft(ramp(-.01, .035, p.getZ(i) * .55 + p.getX(i) * .85)) * (Math.abs(p.getY(i)) < .33 ? 1 : 0)).multiplyScalar(.95 + .05 * Math.sin(p.getY(i) * 60)); c.set([C.r, C.g, C.b], i * 3); } geo.setAttribute('color', new T.BufferAttribute(c, 3)); geo.rotateX(-Math.PI / 2); const g = new T.Group(), m = new T.Mesh(geo, wet({ vertexColors: true, roughness: .5 })); m.position.y = .1; g.add(m); return g; };
/** Phô mai bào: sợi hai màu rơi xuống rồi lớp dưới tan chảy, loang ra. */
function phoMai({ area, x, z, W, T: sau, a, n, seed, chay = true }) {
  const g = new T.Group(), soi = strands({ area, n, len: .46, seg: 4, sides: 4, r: .046, flat: .8, lay: a + .8, color: '#fff0bd', mau2: '#f2a51e', gloss: .25, rough: .42, vary: .12, seed }); g.add(soi.o); if (!chay) return { o: g, time: 1, set: soi.set };
  const tan = sauce({ color: '#f6c552', at: [0, 0, 0], size: 1, h: .085, seed, rot: false }); tan.o.position.set(x, area.y(x, z) - .1, z); tan.o.rotation.y = -a + Math.PI / 2; tan.o.scale.set(W * .52, 1, sau * .54); g.add(tan.o);
  return { o: g, time: 1.5, set(t) { soi.set(t); tan.o.visible = t > .55; if (t > .55) tan.set(t - .55); } };
}
/** lib: các mẫu glb đã tải. cho: một chỗ từ chia(), hoặc null với món phủ cả tô. Trả về { o, time, set(t) }. */
export function bay(look, area, lib, cho, seed = 1) {
  const y = area.y, r = rng(seed * 97), c = cho ?? { x: 0, z: 0, a: 0, w: TAU, r0: 0, r1: TRONG, W: 2.6, T: 2.6 }, { x, z, a, W, T: sau } = c, S0 = W * sau, k = (n, lo, hi) => Math.round(clamp(n, lo, hi));
  /** Vùng đặt món đúng hình múi của chỗ này, vun cao ở giữa. */
  const hang = c.hang, mui = (up = .1, vun = .1, bien = .1) => { if (hang) { const b = Math.min(bien, sau * .3); return { ...area, depth: .22, y: (X, Z) => y(X, Z) + up + vun * Math.max(0, 1 - ((Z - z) / (sau * .6)) ** 2), pick: q => ({ x: (q() - .5) * (W - .9), z: z + (q() - .5) * (sau - b * 2) }) }; } const tron = c.w >= TAU - .01, dw = Math.max(.12, c.w - bien * 2 / ((c.r0 + c.r1) / 2 || 1)); return { ...area, depth: .3, y: (X, Z) => { const d = Math.hypot(X - x, Z - z) / Math.max(.5, Math.min(W, sau) * .6); return y(X, Z) + up + vun * Math.max(0, 1 - d * d); }, pick: q => { const lo = c.r0 + bien * .6, hi = c.r1 - bien, h = Math.sqrt(q() * (hi * hi - lo * lo) + lo * lo), b = tron ? q() * TAU : a + (q() - .5) * dw; return { x: Math.cos(b) * h, z: Math.sin(b) * h }; } }; };
  /** Rải miếng rời: cách đều nhau, dư thì chồng lên lớp trên. */
  const rai = (n, d, f) => { const v = mui(0, 0, d * .42), ds = [], ra = []; for (let i = 0; i < n; i++) { let t, m = -1; for (let j = 0; j < 14; j++) { const p = v.pick(r), g = ds.length ? Math.min(...ds.map(o => Math.hypot(o.x - p.x, o.z - p.z))) : 9; if (g > m) { m = g; t = p; } } const tang = ds.filter(o => Math.hypot(o.x - t.x, o.z - t.z) < d * .62).length; ds.push(t); ra.push(f(t.x, t.z, Math.min(tang, 2), i)); } return ra; };
  switch (look.k) {
    case 'hat': return grains({ area, n: look.n ?? 2200, seed, ...look });
    case 'mi': return strands({ area, n: 84, len: 6, color: '#b8401a', tip: '#a83512', under: '#7a2409', coil: .85, r: .048, gloss: .75, rough: .28, vary: .2, seed, ...look });
    case 'rau': return strands({ area, n: 150, len: 1.5, seg: 12, sides: 5, r: .13, flat: .22, coil: .55, color: '#5f9a35', tip: '#cfe6a0', under: '#4c7a2b', gloss: .2, rough: .55, vary: .5, seed, ...look });
    case 'soi': return strands({ seg: 9, sides: 4, seed, ...look, area: mui(.08, .16, .16), n: k(look.n * S0 / 1.15, 26, NHE ? 150 : 230), len: hang ? 1.1 : clamp(sau * .78, .7, 1.15), lay: hang ? 0 : a });
    case 'que': { const da = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .42, clearcoat: .35, clearcoatRoughness: .3 }), day = k(sau / .24, 1, 3), b = clamp(sau / day * .92, .13, .24), g = hopTron(W, b, b, b * (look.d === 'tron' ? .5 : .24), 6), m = new T.Mesh(gop([{ geo: g, mau: look.c }, ...(look.c2 ? [{ geo: g, mau: look.c2, s: [.998, .5, .98], p: [0, look.d === 'tron' ? .02 : -b * .3, 0] }] : [])]), da), n = day * (sau > .4 ? 2 : 1); return pieces({ mesh: m, at: Array.from({ length: n }, (_, i) => { const t = i / day | 0, Z = z + ((i % day) - (day - 1) / 2 + t * .1) * b * 1.06; return [(r() - .5) * .16, y(x, Z) + b * (.5 + t * .9), Z, (r() - .5) * .02, [1 - r() * .04, 1, 1]]; }) }); }
    case 'bap': return grains({ area: mui(.1, .14, .1), n: k(150 * S0, 90, 460), color: '#f2b51d', under: null, size: [.075, .06, .085], seed });
    case 'nhum': { const m = lib[look.m], d = m.userData.d ?? [1, .4, .8], n = k(W / 1.35, 1, hang ? 4 : 2), w = W / n * 1.1, t = Math.min(sau * (hang ? 1.2 : 1.04), w * 1.7); return pieces({ mesh: m, at: Array.from({ length: n }, (_, i) => { const e = (i - (n - 1) / 2) * W / n, X = x - Math.sin(a) * e, Z = z + Math.cos(a) * e; return [X, y(X, Z) - .08, Z, -a + Math.PI / 2 + (i ? Math.PI : 0), [w / d[0], clamp(Math.min(w / d[0], t / d[2]), hang ? .4 : .8, 1.35), t / d[2]]]; }) }); }
    case 'lat': { const s = hang ? clamp(sau * 1.35, .34, look.s) : look.s * .94; return pieces({ mesh: lib[look.m], at: rai(k(S0 / (s * s) * 1.7, 3, 18), s, (X, Z, tang, i) => [X, y(X, Z) + .07 + tang * .075 + i * .003, Z, r() * TAU, s, (r() - .5) * .34, (r() - .5) * .34]) }); }
    case 'con': { const s = look.s * .92; return pieces({ mesh: lib[look.m], at: rai(k(S0 / (s * s) * 1.5, 2, 18), s, (X, Z, tang) => [X, y(X, Z) + .03 + tang * .17, Z, r() * TAU, s, (r() - .5) * .3, (r() - .5) * .3]) }); }
    case 'khoi': return pieces({ mesh: lib[look.m], wobble: .16, at: rai(k(S0 / .17, 3, 22), .46, (X, Z, tang) => [X, y(X, Z) + .02 + tang * .25, Z, r() * TAU, look.s * .9]) });
    case 'vong': return pieces({ mesh: vongMuc(), at: rai(k(S0 / .22, 3, 18), .55, (X, Z, tang) => [X, y(X, Z) + .05 + tang * .1, Z, r() * TAU, clamp(Math.min(W, sau) * .85, .6, .82), (r() - .5) * .5, (r() - .5) * .5]) });
    case 'thanh': return pieces({ mesh: thanhCua(), at: Array.from({ length: k(W / .235, 3, 10) }, (_, i, m) => { const e = (i - (k(W / .235, 3, 10) - 1) / 2) * .235, X = x - Math.sin(a) * e, Z = z + Math.cos(a) * e; return [X, y(X, Z) + .07 + (i % 2) * .05, Z, -a + Math.PI / 2 + (r() - .5) * .16, clamp(sau * .95, .8, 1.25)]; }) });
    case 'chay': return phoMai({ area: mui(.05, .1, .14), x, z, W, T: sau, a, n: k(95 * S0, 60, NHE ? 190 : 280), seed });
    case 'giua': return pieces({ mesh: lib[look.m], at: [[.03, y(0, 0) + .12, .02, .2, look.s]], wobble: .32 });
    case 'sot': if (hang) { const v = sauce({ color: look.color, at: [0, 0, 0], size: 1, h: .16, seed }); v.o.position.set(x, y(x, z) + .02, z); v.o.scale.set(W * .46, 1, sau * .42); return v; } return sauce({ color: look.color, at: [x, y(x, z) + .03, z], size: clamp(Math.min(W, sau) * .5, .3, .62), h: .2, seed });
    case 'rac': return look.color ? sprinkle({ color: look.color, size: look.size, n: k(150 * S0, 90, 420), seed, spots: q => { const v = mui(.05, .05, .08), p = v.pick(q); return V(p.x, v.y(p.x, p.z) + q() * .1, p.z); } }) : sprinkle({ n: 90, seed, spots: q => { const p = area.pick(q); return V(p.x * .86, y(p.x * .86, p.z * .86) + .16 + q() * .1, p.z * .86); } });
  }
}
/* ---------- CUỘN KIMBAP: mành tre, lá rong biển, nhân nằm hàng ngang, rồi cuộn và cắt khoanh. ---------- */
const XA = -1.6, NGANG = 4.1; // mép xa của lá rong biển, chiều dài cuộn
/** Mành tre và lá rong biển. area là lớp cơm: chừa một dải ở mép xa để dán cuộn. */
export function manh() {
  const g = new T.Group(), tre = wet({ color: '#d8b878', roughness: .55, clearcoat: .2 }), n = 33, m = shadow(new T.InstancedMesh(new T.CylinderGeometry(.055, .055, 4.75, 8), tre, n)); for (let i = 0; i < n; i++) { Q.setFromEuler(E.set(0, 0, Math.PI / 2)); m.setMatrixAt(i, M.compose(P.set(0, .055, (i - (n - 1) / 2) * .116), Q, S.set(1, 1, 1))); m.setColorAt(i, new T.Color('#fff').multiplyScalar(.82 + .18 * Math.abs(Math.sin(i * 7.3)))); } g.add(m);
  for (const x of [-1.75, 0, 1.75]) { const s = shadow(new T.Mesh(new T.BoxGeometry(.05, .02, 3.8), new T.MeshStandardMaterial({ color: '#f1e4c8', roughness: .9 }))); s.position.set(x, .115, 0); g.add(s); }
  const la = shadow(new T.Mesh(new T.BoxGeometry(NGANG + .1, .03, 3.25, 40, 1, 30), vo())), p = la.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + .012 * Math.sin(p.getX(i) * 5 + 1) * Math.cos(p.getZ(i) * 4)); la.geometry.computeVertexNormals(); la.position.y = .15;
  const z0 = -1.02, z1 = 1.56, mat = .25; return { o: g, la, area: { r: 2, depth: .2, y: () => mat, dome: dy => { const q = new T.PlaneGeometry(NGANG - .05, z1 - z0 + .06); q.rotateX(-Math.PI / 2); q.translate(0, mat + .01 + dy, (z0 + z1) / 2); return q; }, pick: q => ({ x: (q() - .5) * (NGANG - .1), z: z0 + q() * (z1 - z0) }) } };
}
let anhVo; /** Vỏ rong biển: xanh đen, lốm đốm và có thớ, hơi nhám. */
const vo = () => { anhVo ??= (() => { const c = document.createElement('canvas'), n = 256, r = rng(41); c.width = c.height = n; const g = c.getContext('2d'); g.fillStyle = '#17241a'; g.fillRect(0, 0, n, n); for (let i = 0; i < 2600; i++) { g.fillStyle = ['rgba(6,12,8,.5)', 'rgba(52,78,48,.35)', 'rgba(30,48,32,.5)', 'rgba(84,104,66,.18)'][r() * 4 | 0]; g.fillRect(r() * n, r() * n, 1 + r() * 7, 1 + r() * 2.4); } const t = new T.CanvasTexture(c); t.colorSpace = 'srgb'; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 3); return t; })(); return new T.MeshStandardMaterial({ map: anhVo, roughness: .62 }); };
/** Chia nhân thành hàng ngang, nằm gọn phía gần khách; càng nhiều nhân thì mỗi hàng càng hẹp. */
export function chiaHang(ds) { const n = ds.length, sau = Math.min(.6, 2.3 / Math.max(n, 1)); return ds.map((_, i) => ({ hang: true, x: 0, z: .34 + (i - (n - 1) / 2) * sau, a: -Math.PI / 2, w: .1, r0: 0, r1: 1, W: NGANG - .2, T: sau })); }
/** Nhân cắt dài (dưa leo, trứng, xúc xích...) thành que khi vào cuộn; thịt và rau lá giữ nguyên. */
export const lookCuon = l => (['que', 'tron'].includes(l.q?.d) ? { ...l.q, k: 'que' } : l);
/** Tâm và bán kính của n phần nhân xếp khít trong vòng tròn bán kính B. */
const xepTron = (n, B) => { if (n < 2) return { s: B * .72, at: [[0, 0]] }; const trong = n < 6 ? 0 : n < 9 ? 1 : 2, ngoai = n - trong, h = Math.sin(Math.PI / ngoai), s = Math.min(B * h / (1 + h), B * .56), at = []; for (let i = 0; i < ngoai; i++) { const a = i / ngoai * TAU - Math.PI / 2; at.push([Math.cos(a) * (B - s), Math.sin(a) * (B - s)]); } if (trong === 1) at.push([0, 0]); if (trong === 2) at.push([-s * .8, 0], [s * .8, 0]); return { s, at }; };
export const KHOANH = { so: 8, r: .6, day: .5 };
/** Một khoanh kimbap, trục dọc, mặt cắt hướng lên. ds: look của từng nhân; com: look của cơm. Mặt cắt có đúng những nhân khách chọn. */
export function khoanh(ds, com, seed = 1) {
  const { r: R, day: H } = KHOANH, r = rng(seed * 53), goc = new T.Group(), g = new T.Group(), n = ds.length, B = n ? Math.min(.5, .3 + n * .035) : 0, { s, at } = xepTron(n, B), cau = new T.SphereGeometry(1, 9, 7), tru = new T.CylinderGeometry(1, 1, 1, 18), hop = hopTron(1, 1, 1, .2, 4), ben = [];
  const vong = new T.LatheGeometry([[R - .03, -H / 2], [R, -H / 2 + .02], [R, H / 2 - .02], [R - .03, H / 2], [R - .045, H / 2 - .03], [R - .045, -H / 2]].map(p => new T.Vector2(...p)), 44), rong = shadow(new T.Mesh(vong, vo())); rong.material.side = T.DoubleSide; g.add(rong);
  const mau = com?.color ?? '#f3e6cc', nen = shadow(new T.Mesh(new T.CylinderGeometry(R - .04, R - .04, H - .03, 36), new T.MeshStandardMaterial({ color: new T.Color(mau).multiplyScalar(.8), roughness: .9 }))); g.add(nen);
  const hat = NHE ? 120 : 190, m = new T.InstancedMesh(new T.SphereGeometry(1, 6, 5), wet({ color: '#fff', roughness: .48, clearcoat: .25, emissive: '#6b4a20', emissiveIntensity: .25 }), hat), c = new T.Color(); m.receiveShadow = true; m.frustumCulled = false;
  for (let i = 0; i < hat; i++) { let x, z; for (let k = 0; k < 9; k++) { const a = r() * TAU, q = Math.sqrt(r()) * (R - .08); x = Math.cos(a) * q; z = Math.sin(a) * q; if (!at.some((p, j) => j < n && Math.hypot(p[0] - x, p[1] - z) < s * .86)) break; } Q.setFromEuler(E.set((r() - .5) * .8, r() * TAU, (r() - .5) * .8)); m.setMatrixAt(i, M.compose(P.set(x, H / 2 - .005 + r() * .02, z), Q, S.set(.046, .038, .075).multiplyScalar(.85 + r() * .3))); m.setColorAt(i, c.set(mau).multiplyScalar(.82 + r() * .2)); } g.add(m);
  ds.forEach((l, i) => {
    const q = l.q ?? { d: 'thit', c: l.color ?? '#b98663' }, [x, z] = at[i], y = H / 2, xoay = r() * TAU, them = (geo, mau, p, s, e) => ben.push({ geo, mau, p: [x + p[0], y + p[1], z + p[2]], s, e }), c2 = q.c2 ?? q.c;
    if (q.d === 'que') { const a = s * 1.66; them(hop, q.c, [0, -.05, 0], [a, .2, a], [0, xoay, 0]); if (q.c2) them(hop, c2, [Math.cos(xoay) * a * .5, -.045, -Math.sin(xoay) * a * .5], [a * .16, .205, a * .96], [0, xoay, 0]); }
    else if (q.d === 'tron') { them(tru, c2, [0, -.05, 0], [s * .92, .2, s * .92]); them(tru, q.c, [0, -.045, 0], [s * .82, .205, s * .82]); }
    else if (q.d === 'soi') for (let k = 0; k < 20; k++) { const a = r() * TAU, d = Math.sqrt(r()) * s * .84; them(tru, k % 3 ? q.c : c2, [Math.cos(a) * d, -.03 + r() * .03, Math.sin(a) * d], [s * .19, .16, s * .19], [(r() - .5) * .5, 0, (r() - .5) * .5]); }
    else if (q.d === 'sot') them(cau, q.c, [0, 0, 0], [s * .95, .045, s * .8], [0, xoay, 0]);
    else for (let k = 0; k < (q.d === 'la' ? 26 : 20); k++) { const a = r() * TAU, d = Math.sqrt(r()) * s * .76, la = q.d === 'la'; them(cau, r() < .62 ? q.c : c2, [Math.cos(a) * d, -.02 + r() * .035, Math.sin(a) * d], la ? [s * .46, .04, s * .17] : [s * .38, .055, s * .3], [(r() - .5) * .5, r() * TAU, (r() - .5) * .5]); }
  });
  if (ben.length) { const nh = shadow(new T.Mesh(gop(ben), wet({ vertexColors: true, roughness: .45, clearcoat: .4 }))); g.add(nh); } for (const q of [cau, tru, hop]) q.dispose(); goc.add(g); return goc; // xoay g quanh trục để mỗi khoanh mỗi khác
}
/** Chỗ của khoanh thứ i trên mành: hàng sau dựng nghiêng, hàng trước nằm. */
export const choKhoanh = i => { const h = i / 4 | 0, c = i % 4; return { p: [(c - 1.5) * 1.17, h ? .5 : .78, h ? .82 : -.62], e: [h ? .34 : .86, 0, (c - 1.5) * -.03] }; };
/** Cây kimbap nguyên và con dao, dùng lúc cuộn và cắt. Cuộn nằm theo trục x. */
export function cayCuon() { const g = shadow(new T.Mesh(new T.CylinderGeometry(1, 1, 1, 36, 1), vo())); g.rotation.z = Math.PI / 2; const o = new T.Group(); o.add(g); return { o, co: (r, dai) => g.scale.set(r, dai, r) }; }
export function dao() { const g = new T.Group(), l = shadow(new T.Mesh(hopTron(.035, .62, 1.75, .015, 4), new T.MeshStandardMaterial({ color: '#dfe3e5', metalness: .9, roughness: .18 }))), c = shadow(new T.Mesh(hopTron(.16, .24, .95, .08, 6), wet({ color: '#5a2c18', roughness: .5 }))); l.position.z = -.3; c.position.set(0, .12, 1.02); g.add(l, c); return g; }
export { XA as MEP_XA };

/** Khay inox ở quầy và vùng đặt món bên trong. */
export function khay(w = 1.72, d = 1.42) {
  const g = new T.Group(), inox = new T.MeshStandardMaterial({ color: '#d9dadb', metalness: .85, roughness: .28 }), b = (x, y, z, X, Y, Z) => { const m = shadow(new T.Mesh(new T.BoxGeometry(X, Y, Z), inox)); m.position.set(x, y, z); g.add(m); };
  b(0, .02, 0, w, .04, d); b(-w / 2, .2, 0, .06, .4, d); b(w / 2, .2, 0, .06, .4, d); b(0, .2, -d / 2, w, .4, .06); b(0, .2, d / 2, w, .4, .06);
  const area = { r: Math.min(w, d) * .46, depth: .2, y: () => .16, dome: dy => { const p = new T.PlaneGeometry(w * .95, d * .95); p.rotateX(-Math.PI / 2); p.translate(0, .2 + dy, 0); return p; }, pick: q => ({ x: (q() - .5) * w * .86, z: (q() - .5) * d * .84 }) };
  return { o: g, area };
}
/** Khay bày đầy hơn phần trong tô, và không món nào thò ra ngoài khay. */
export const bayKhay = (look, area, lib, seed) => {
  const s = { ...look }, r = rng(seed * 31), hop = { ...area, pick: q => ({ x: (q() - .5) * .72, z: (q() - .5) * .78 }) }, xong = k => { k.set(9); return k.o; }, rai = (n, w, h, f) => Array.from({ length: n }, (_, i) => f((r() - .5) * w, (r() - .5) * h, i));
  switch (look.k) {
    case 'hat': return xong(grains({ area, n: 460, seed, ...look }));
    case 'mi': return xong(strands({ color: '#b8401a', tip: '#a83512', under: '#7a2409', gloss: .75, rough: .28, vary: .2, r: .048, seed, ...look, area: { ...area, r: .7, depth: .3 }, n: 34, len: 2.6, coil: .34, seg: 40 }));
    case 'rau': return xong(strands({ area: { ...hop, r: .62, depth: .34 }, n: 60, len: .8, seg: 10, sides: 5, r: .12, flat: .22, coil: .24, color: '#5f9a35', tip: '#cfe6a0', under: '#4c7a2b', gloss: .2, rough: .55, vary: .5, seed }));
    case 'soi': return xong(strands({ seg: 9, sides: 4, seed, ...look, n: Math.round(look.n * 1.5), len: .78, lay: .25, area: { ...hop, depth: .3, y: () => .2 } }));
    case 'bap': return xong(grains({ area: { ...area, y: () => .24 }, n: 260, color: '#f2b51d', under: '#c98f10', size: [.075, .06, .085], seed }));
    case 'nhum': return xong(pieces({ mesh: lib[look.m], at: [[-.33, .08, .06, .3, 1.08], [.35, .1, -.05, 2.6, 1.08]] }));
    case 'lat': return xong(pieces({ mesh: lib[look.m], at: rai(9, .85, .55, (x, z, i) => [x, .08 + i * .022, z, r() * TAU, Math.min(.6, look.s * .8), (r() - .5) * .25, (r() - .5) * .25]) }));
    case 'con': return xong(pieces({ mesh: lib[look.m], at: rai(8, .95, .6, (x, z, i) => [x, .06 + (i > 4 ? .2 : 0), z, r() * TAU, .56]) }));
    case 'khoi': return xong(pieces({ mesh: lib[look.m], at: rai(9, .95, .62, (x, z, i) => [x, .06 + (i > 5 ? .26 : 0), z, r() * TAU, .42]) }));
    case 'vong': return xong(pieces({ mesh: vongMuc(), at: rai(10, .8, .5, (x, z, i) => [x, .08 + i * .03, z, r() * TAU, .7, (r() - .5) * .4, (r() - .5) * .4]) }));
    case 'thanh': return xong(pieces({ mesh: thanhCua(), at: Array.from({ length: 9 }, (_, i) => [((i % 5) - 2) * .27 + (i > 4 ? .14 : 0), .06 + (i > 4 ? .18 : 0), 0, (r() - .5) * .12, 1.15]) }));
    case 'chay': return xong(phoMai({ area: { ...hop, depth: .34, y: () => .22 }, n: 170, a: 0, seed, chay: false }));
    case 'sot': return xong(sauce({ color: look.color, at: [0, .1, 0], size: .64, h: .2, seed }));
    case 'rac': return xong(sprinkle({ ...look, n: 420, seed, spots: q => { const p = hop.pick(q); return V(p.x * 1.9, .1 + q() * .14, p.z * 1.5); } }));
    case 'giua': return xong(pieces({ mesh: lib[look.m], at: [[0, .1, 0, .2, 1.3]] }));
    case 'que': { const g = hopTron(1.2, .17, .17, .04, 6), m = new T.Mesh(gop([{ geo: g, mau: look.q.c }, { geo: g, mau: look.q.c2 ?? look.q.c, s: [.998, .5, .98], p: [0, -.05, 0] }]), wet({ vertexColors: true, roughness: .42 })); return xong(pieces({ mesh: m, at: Array.from({ length: 13 }, (_, i) => [(r() - .5) * .12, .12 + (i / 5 | 0) * .16, ((i % 5) - 2) * .19 + (i > 4 ? .09 : 0), (r() - .5) * .1]) })); }
  }
};
