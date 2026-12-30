// Kiểu vật liệu của nguyên liệu: mỗi kiểu có cách dựng và cách rơi vào tô riêng. Món mới chỉ cần chọn kiểu, không viết hoạt cảnh.
import * as T from './vendor/three.js';
const { lerp, clamp } = T.MathUtils, V = (x, y, z) => new T.Vector3(x, y, z), TAU = Math.PI * 2;
const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = V(0, 0, 0), S = V(1, 1, 1);
const ramp = (a, b, t) => clamp((t - a) / (b - a), 0, 1), soft = t => t * t * (3 - 2 * t);

/** Số ngẫu nhiên có hạt giống: mở lại món cũ thì tô trông y như trước. */
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const TU = 3; // độ cao món bắt đầu rơi, ngang miệng muôi của Tokki
const wet = (o = {}) => new T.MeshPhysicalMaterial({ roughness: .42, clearcoat: .3, clearcoatRoughness: .35, ...o });
const shadow = m => { m.castShadow = m.receiveShadow = true; return m; };

/** Lớp nền dưới cơm, mì: nở ngang và nhô dần lên trong lòng tô, không lòi xuống đáy. */
const rise = (m, k) => { m.visible = k > 0; m.scale.set(Math.max(.001, k), 1, Math.max(.001, k)); m.position.y = (k - 1) * .75; };

/* ---------- HẠT: cơm, bắp. Đổ thành dòng rồi vun lên. ---------- */
export function grains({ color = '#f3e6cc', under = '#b39a6c', n = 2200, size = [.05, .046, .088], area, seed = 1 }) {
  const r = rng(seed), g = new T.Group(), geo = new T.SphereGeometry(1, 8, 6), m = shadow(new T.InstancedMesh(geo, wet({ color: '#fff', roughness: .48, clearcoat: .25, emissive: '#6b4a20', emissiveIntensity: .32 }), n)); m.frustumCulled = false;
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
export function strands({ color = '#f0c980', n = 46, r: rad = .042, len = 5, coil = .75, area, seed = 2, seg = 64, sides = 6, gloss = .5, rough = .36, tip, lay, vary = .13, under, flat = 1, cap = 1 }) {
  const r = rng(seed), pos = [], hang = [], nor = [], along = [], col = [], idx = [], A = new T.Color(color), B = new T.Color(tip ?? color), C = new T.Color();
  for (let i = 0; i < n; i++) {
    const c = area.pick(r), dir = (lay ?? 0) + (r() - .5) * .7, arc = (r() - .5) * .5, R0 = coil * (.45 + r() * .75), w = r() < .5 ? 1 : -1, a0 = r() * TAU, turns = len / (R0 * 5), lift = r() * area.depth, wob = r() * 9, pts = [];
    for (let k = 0, K = lay === undefined ? 22 : 4; k <= K; k++) { const u = k / K; if (lay !== undefined) { const q = (u - .5) * len * (.8 + .3 * r()), side = arc * (u - .5) ** 2 * 2.4 * len, x = c.x + Math.cos(dir) * q - Math.sin(dir) * side, z = c.z + Math.sin(dir) * q + Math.cos(dir) * side; pts.push(V(x, area.y(x, z) + lift, z)); continue; } const a = a0 + w * u * turns * TAU, q = R0 * (1 + .28 * Math.sin(u * 5 + wob)), lim = area.r * .97; let x = c.x * .72 + Math.cos(a) * q, z = c.z * .72 + Math.sin(a) * q; const h = Math.hypot(x, z); if (h > lim) { x *= lim / h; z *= lim / h; } pts.push(V(x, area.y(x, z) + lift - area.depth * .5 + .06 * Math.sin(u * 14 + wob), z)); }
    const cv = new T.CatmullRomCurve3(pts), fr = cv.computeFrenetFrames(seg, false), b = pos.length / 3, hx = (r() - .5) * .5, hz = (r() - .5) * .5, sh = 1 - vary * .55 + r() * vary, thick = .78 + r() * .44, fq = 9 + r() * 14;
    for (let j = 0; j <= seg; j++) {
      const u = j / seg, p = cv.getPointAt(u), taper = Math.min(1, Math.sin(Math.min(u, 1 - u) * Math.PI * 6) * .9 + .25 || .25), k = cap > 1 && u > .9 ? 1 + (cap - 1) * Math.sin(ramp(.9, 1, u) * Math.PI) ** .5 : u > .06 && u < .94 ? 1 : taper; C.copy(A).lerp(B, tip ? ramp(.86, 1, u) : 0).multiplyScalar(sh * (1 + vary * .5 * Math.sin(u * fq + wob)));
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
      a.o.visible = k > 0; a.o.position.set(a.p.x, lerp(TU, a.p.y, k * k) + hop, a.p.z); a.o.rotation.set(a.e[0] + (1 - k) * a.sp * .5, a.e[1] + (1 - k) * a.sp, a.e[2] + (1 - k) * a.sp * .4); a.o.scale.set(a.s * (1 + jig * .6), a.s * (1 - jig), a.s * (1 + jig * .6));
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
const rad = d => d * Math.PI / 180;
/** Chỗ trong tô: món chính nằm sau bên trái, các món khác lần lượt vòng quanh; trứng ở giữa; sốt phía trước. */
export const CHO = [235, 140, 40, 185, 350, 300, 95, 268].map(d => ({ a: rad(d), x: Math.cos(rad(d)) * 1.36, z: Math.sin(rad(d)) * 1.36 }));
const vongMuc = () => { const p = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * TAU, r = .34 + .04 * Math.sin(a * 3); return V(Math.cos(a) * r, .03 * Math.sin(a * 2), Math.sin(a) * r); }), g = new T.Group(); g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p, true), 40, .105, 9, true), wet({ color: '#f1e4d3', roughness: .4, clearcoat: .5, emissive: '#7a4a3a', emissiveIntensity: .12 }))); g.children[0].position.y = .1; return g; };
const thanhCua = () => { const geo = new T.CapsuleGeometry(.1, .62, 4, 12), p = geo.attributes.position, c = new Float32Array(p.count * 3), A = new T.Color('#c92f1c'), B = new T.Color('#fbeee4'), C = new T.Color(); for (let i = 0; i < p.count; i++) { C.copy(B).lerp(A, soft(ramp(-.01, .035, p.getZ(i) * .55 + p.getX(i) * .85)) * (Math.abs(p.getY(i)) < .33 ? 1 : 0)).multiplyScalar(.95 + .05 * Math.sin(p.getY(i) * 60)); c.set([C.r, C.g, C.b], i * 3); } geo.setAttribute('color', new T.BufferAttribute(c, 3)); geo.rotateX(-Math.PI / 2); const g = new T.Group(), m = new T.Mesh(geo, wet({ vertexColors: true, roughness: .5 })); m.position.y = .1; g.add(m); return g; };
/** lib: các mẫu glb đã tải. cho: { x, z, a }. Trả về { o, time, set(t) } như mọi kiểu ở trên. */
export function bay(look, area, lib, cho, seed = 1) {
  const { x, z, a } = cho, y = area.y, r = rng(seed * 97), local = (w = .42, up = .13) => ({ ...area, depth: .34, y: (X, Z) => y(X, Z) + up, pick: q => { const h = w * Math.sqrt(q()), b = q() * TAU; return { x: x + Math.cos(b) * h, z: z + Math.sin(b) * h }; } });
  const ring = (n, w, f) => Array.from({ length: n }, (_, i) => { const b = i / n * TAU + r(), h = i === n - 1 && n > 2 ? 0 : w; return f(x + Math.cos(b) * h, z + Math.sin(b) * h, i, i === n - 1 && n > 2); });
  switch (look.k) {
    case 'hat': return grains({ area, n: look.n ?? 2200, seed, ...look });
    case 'mi': return strands({ area, n: 84, len: 6, color: '#b8401a', tip: '#a83512', under: '#7a2409', coil: .85, r: .048, gloss: .75, rough: .28, vary: .2, seed, ...look });
    case 'rau': return strands({ area, n: 150, len: 1.5, seg: 12, sides: 5, r: .13, flat: .22, coil: .55, color: '#5f9a35', tip: '#cfe6a0', under: '#4c7a2b', gloss: .2, rough: .55, vary: .5, seed, ...look });
    case 'soi': return strands({ area: local(), len: .92, seg: 9, sides: 4, lay: a, seed, ...look });
    case 'bap': return grains({ area: local(.46, .16), n: 120, color: '#f2b51d', under: null, size: [.075, .06, .085], seed });
    case 'nhum': return pieces({ mesh: lib[look.m], at: [[x, y(x, z) - .09, z, -a + r(), look.s * .92]] });
    case 'lat': return pieces({ mesh: lib[look.m], at: Array.from({ length: look.n }, (_, i) => { const t = (i - (look.n - 1) / 2) * .27, X = x - Math.sin(a) * t, Z = z + Math.cos(a) * t; return [X, y(X, Z) + .07 + i * .016, Z, i * 1.1, look.s, Math.cos(a) * .3, -Math.sin(a) * .3]; }) });
    case 'con': return pieces({ mesh: lib[look.m], at: ring(look.n, .36, (X, Z, i, top) => [X, y(X, Z) + (top ? .2 : .03), Z, r() * TAU, look.s, 0, 0]) });
    case 'khoi': return pieces({ mesh: lib[look.m], wobble: .16, at: ring(look.n, .4, (X, Z, i, top) => [X, y(X, Z) + (top ? .26 : .02), Z, r() * TAU, look.s, 0, 0]) });
    case 'vong': return pieces({ mesh: vongMuc(), at: ring(look.n, .36, (X, Z, i, top) => [X, y(X, Z) + (top ? .2 : .05) + i * .012, Z, r() * TAU, .85, (r() - .5) * .5, (r() - .5) * .5]) });
    case 'thanh': return pieces({ mesh: thanhCua(), at: Array.from({ length: look.n }, (_, i) => { const t = (i % 3 - 1) * .23 + (i > 2 ? .11 : 0), X = x - Math.sin(a) * t, Z = z + Math.cos(a) * t; return [X, y(X, Z) + .06 + (i > 2 ? .19 : 0), Z, -a + Math.PI / 2 + (r() - .5) * .2, 1]; }) });
    case 'chay': return sauce({ color: '#f0b93e', at: [x, y(x, z) + .05, z], size: .62, h: .17, seed });
    case 'giua': return pieces({ mesh: lib[look.m], at: [[cho.pan ? x : .03, y(0, 0) + .1, cho.pan ? z : .02, .2, look.s]], wobble: .32 });
    case 'sot': return sauce({ color: look.color, at: cho.pan ? [x, y(0, 0) + .04, z] : [.02, y(0, 1.1) + .13, 1.12], size: cho.pan ? .66 : .4, h: .2, seed });
    case 'rac': return sprinkle({ color: look.color, size: look.size, n: look.n ?? 90, seed, spots: q => { const p = area.pick(q); return V(p.x * .86, y(p.x * .86, p.z * .86) + .15, p.z * .86); } });
  }
}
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
    case 'chay': return xong(sauce({ color: '#f0b93e', at: [0, .1, 0], size: .62, h: .2, seed }));
    case 'sot': return xong(sauce({ color: look.color, at: [0, .1, 0], size: .64, h: .2, seed }));
    case 'rac': return xong(sprinkle({ ...look, n: 420, seed, spots: q => { const p = hop.pick(q); return V(p.x * 1.9, .1 + q() * .14, p.z * 1.5); } }));
    case 'giua': return xong(pieces({ mesh: lib[look.m], at: [[0, .1, 0, .2, 1.3]] }));
  }
};
