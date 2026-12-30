// Xưởng ảnh: chụp ảnh nhỏ của từng nguyên liệu và ảnh từng món từ mẫu 3D. Mở /thu-3d.html để xem mọi mẫu; ?gui=1 thì gửi ảnh về tools/nhan-anh.mjs để lưu.
import * as T from './vendor/three.js';
import * as K from './vatlieu.js';
import * as O from './dodung.js';
import { taiMau, loadTokki } from './scene.js';
import { Rabbit } from './tokki.js';
import { QUAN as Q } from './du-lieu.js';
import { maOf } from './logic.js';
const V = (x, y, z) => new T.Vector3(x, y, z), r = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.06; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
const pm = new T.PMREMGenerator(r), env = pm.fromScene(new T.RoomEnvironment(), .03).texture;
function chup(o, w, h, goc, tam, xa) {
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(26, w / h, .1, 60), s = new T.DirectionalLight('#ffeacf', 3.1); sc.environment = env; sc.environmentIntensity = .45; s.position.set(-4.5, 8, 3.5); s.castShadow = true; s.shadow.mapSize.setScalar(2048); s.shadow.normalBias = .02; s.shadow.bias = -.0004; s.shadow.radius = 4; Object.assign(s.shadow.camera, { left: -3.4, right: 3.4, top: 3.4, bottom: -3.4, near: 1, far: 18 }); sc.add(s, new T.HemisphereLight('#fff6ea', '#d9a48c', .45), o);
  const e = goc * Math.PI / 180; cam.position.set(0, tam + Math.sin(e) * xa, Math.cos(e) * xa); cam.lookAt(0, tam, 0); r.setPixelRatio(1); r.setSize(w, h, false); r.render(sc, cam); return r.domElement.toDataURL('image/webp', .9);
}
const Qs = new URLSearchParams(location.search), chi = Qs.get('chi')?.split(','), can = t => !chi || chi.includes(t); // ?chi=xe,cucai: chỉ chụp mấy ảnh này
/** Tokki lái xe máy chở thùng món, nhìn ngang, đầu xe về bên phải. Dùng làm hình xe trên bản đồ. */
async function xeMay() {
  const g = new T.Group(), son = (c, o = {}) => new T.MeshPhysicalMaterial({ color: c, roughness: .35, clearcoat: .7, clearcoatRoughness: .2, ...o }), them = (geo, mat, x, y, z = 0, rz = 0, s) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.z = rz; if (s) m.scale.set(...s); m.castShadow = m.receiveShadow = true; g.add(m); return m; }, do1 = son('#c22735'), kem = son('#fff3e6'), den = son('#2b2321', { roughness: .7, clearcoat: .1 }), bac = son('#cfc8c2', { metalness: .5 });
  const hop = K.hopTron;
  const vong = (R, r) => new T.LatheGeometry(Array.from({ length: 17 }, (_, i) => new T.Vector2(R + r * Math.cos(i / 16 * Math.PI * 2), r * Math.sin(i / 16 * Math.PI * 2))), 40);
  for (const x of [-1.05, 1.15]) { them(vong(.36, .13), den, x, .46).rotation.x = Math.PI / 2; them(new T.CylinderGeometry(.24, .24, .16, 28), bac, x, .46).rotation.x = Math.PI / 2; }
  them(hop(1.25, .2, .62, .09), den, .25, .55); them(hop(1.15, .62, .7, .28), do1, -.8, .86); them(hop(.95, .2, .56, .1), den, -.62, 1.24); them(hop(.24, 1.35, .74, .11), do1, .92, 1.08, 0, .3); them(hop(.62, .16, .34, .08), do1, 1.16, .92, 0, -.12); them(new T.CylinderGeometry(.07, .07, .95, 16), bac, .82, 1.75, 0, .3); them(hop(.34, .36, .5, .14), do1, .74, 1.98, 0, .2); them(new T.SphereGeometry(.13, 20, 16), son('#fff6d8', { emissive: '#ffe9a8', emissiveIntensity: .5 }), .92, 1.98); { const t = them(new T.CapsuleGeometry(.055, 1, 6, 14), den, .6, 2.14); t.rotation.set(Math.PI / 2, 0, 0); }
  them(hop(.98, .92, .98, .12), kem, -1.35, 1.82); them(hop(1, .18, 1, .08), do1, -1.35, 2.24); them(hop(.5, .3, .02, .01), do1, -1.35, 1.8, .5);
  const k = new Rabbit(await loadTokki(), { tilt: 0 }); k.update(.4, true); k.o.scale.setScalar(.92); k.o.rotation.y = .95; k.o.position.set(-.2, .62, 0); g.add(k.o); g.position.x = .05; return g;
}
const gui = Qs.has('gui'), ra = async (ten, url) => { document.getElementById('ra').insertAdjacentHTML('beforeend', `<figure><img src="${url}" alt=""><figcaption>${ten}</figcaption></figure>`); if (gui) await fetch('http://localhost:5199/' + ten, { method: 'POST', body: url }); };
const N = Q.nguyen_lieu, lib = await taiMau(Object.values(N).map(n => n.look)), looks = Object.fromEntries(Object.entries(N).map(([k, n]) => [k, n.look])); await document.fonts?.load('800 88px Grandstander').catch(() => {}); // nhãn ly vẽ bằng phông này
for (const [id, n] of Object.entries(N)) if (n.look && !O.NEN.includes(n.look.k) && can(id)) { if (n.look.k === 'nuoc') { await ra(id, chup(O.lyDay(n.look, 2), 390, 300, 18, 1.92, 9.2)); continue; } const { o, area } = K.khay(), m = O.bayKhay(n.look, area, lib, 4, looks); if (!m) continue; o.add(m); o.rotation.y = -.22; await ra(id, chup(o, 390, 300, 48, .2, 4.5)); }
for (const mon of Q.mon.filter(m => !m.sap_co && can('mon-' + m.id))) {
  if (mon.vat === 'cuon') { const { o } = K.manh(), g = new T.Group(), ds = [...['dam', 'rau', 'them'].flatMap(b => mon.goi_y[b]).map(ma => N[ma].look), N.trungcuon.look]; g.add(o); for (let i = 0; i < K.KHOANH.so; i++) { const k = K.khoanh(ds, N.com.look, i + 1), c = K.choKhoanh(i); k.children[0].rotation.y = i * 1.7; k.position.set(...c.p); k.rotation.set(...c.e); g.add(k); } await ra('mon-' + mon.id, chup(g, 900, 760, 50, .2, 10.2)); continue; }
  const { o, area, giua } = (O.DO[mon.vat] ?? O.DO.to)(mon), g = new T.Group(); g.add(o); const ds = [...mon.buoc.flatMap(b => mon.goi_y[b.id].map(ma => ({ ...N[b.chon.find(x => maOf(x) === ma).id].look, dam: b.id === 'dam' }))), ...mon.kem.map(k => N[k.id].look).filter(Boolean)], co = ds.filter(O.canCho).sort((a, b) => !!b.dam - !!a.dam), cho = K.chia(co, giua ?? true);
  ds.forEach((l, i) => { const k = O.bay(l, area, lib, co.includes(l) ? cho[co.indexOf(l)] : null, i + 11, looks); k.set(9); g.add(k.o); }); await ra('mon-' + mon.id, mon.vat === 'ly' ? chup(g, 900, 760, 18, 1.92, 9.2) : mon.vat === 'hop' ? chup(g, 900, 760, 46, .8, 10.4) : chup(g, 900, 760, 50, .78, 11.4));
}
// hình nhỏ cho trò chơi lúc chờ (cho.js)
for (const [t, m, e] of [['trung', 'trung', [.5, .3, 0]], ['tom', 'tom', [.5, .5, .2]], ['dualeo', 'dualeo', [1, .3, 0]], ['xucxich', 'xucxich', [1, .4, 0]], ['kimchi', 'kimchi', [.4, .4, 0]]]) if (can('vat-' + t)) { const g = new T.Group(), o = lib[m].clone(); o.scale.setScalar(2.6); o.rotation.set(...e); g.add(o); const b = new T.Box3().setFromObject(g), c = b.getCenter(V(0, 0, 0)); o.position.sub(c); await ra('vat-' + t, chup(g, 128, 128, 18, 0, 7.2)); }
if (can('vat-non')) { const g = new T.Group(), cam = new T.MeshPhysicalMaterial({ color: '#e8641b', roughness: .45, clearcoat: .4 }), tr = new T.MeshPhysicalMaterial({ color: '#fff7ee', roughness: .45 }), them = (geo, mat, y) => { const m = new T.Mesh(geo, mat); m.position.y = y; m.castShadow = true; g.add(m); }; them(K.hopTron(1.7, .2, 1.7, .09), cam, -.95); them(new T.CylinderGeometry(.13, .62, 1.9, 32), cam, .1); them(new T.CylinderGeometry(.3, .42, .42, 32), tr, .12); await ra('vat-non', chup(g, 128, 128, 14, 0, 6.2)); }
if (can('xe')) await ra('xe', chup(await xeMay(), 440, 440, 12, 1.92, 10.4));
document.getElementById('note').textContent = 'Xong ' + document.querySelectorAll('figure').length + ' ảnh'; window.xong = true;
