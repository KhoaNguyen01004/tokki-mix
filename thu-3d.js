// Xưởng ảnh: chụp ảnh nhỏ của từng nguyên liệu và ảnh từng món từ mẫu 3D. Mở /thu-3d.html để xem mọi mẫu; ?gui=1 thì gửi ảnh về tools/nhan-anh.mjs để lưu.
import * as T from './vendor/three.js';
import * as K from './vatlieu.js';
import { taiMau } from './scene.js';
import { QUAN as Q } from './du-lieu.js';
import { maOf } from './logic.js';
const V = (x, y, z) => new T.Vector3(x, y, z), r = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.06; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
const pm = new T.PMREMGenerator(r), env = pm.fromScene(new T.RoomEnvironment(), .03).texture;
function chup(o, w, h, goc, tam, xa) {
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(26, w / h, .1, 60), s = new T.DirectionalLight('#ffeacf', 3.1); sc.environment = env; sc.environmentIntensity = .45; s.position.set(-4.5, 8, 3.5); s.castShadow = true; s.shadow.mapSize.setScalar(2048); s.shadow.normalBias = .02; s.shadow.bias = -.0004; s.shadow.radius = 4; Object.assign(s.shadow.camera, { left: -3.4, right: 3.4, top: 3.4, bottom: -3.4, near: 1, far: 18 }); sc.add(s, new T.HemisphereLight('#fff6ea', '#d9a48c', .45), o);
  const e = goc * Math.PI / 180; cam.position.set(0, tam + Math.sin(e) * xa, Math.cos(e) * xa); cam.lookAt(0, tam, 0); r.setPixelRatio(1); r.setSize(w, h, false); r.render(sc, cam); return r.domElement.toDataURL('image/webp', .9);
}
const gui = new URLSearchParams(location.search).has('gui'), ra = async (ten, url) => { document.getElementById('ra').insertAdjacentHTML('beforeend', `<figure><img src="${url}" alt=""><figcaption>${ten}</figcaption></figure>`); if (gui) await fetch('http://localhost:5199/' + ten, { method: 'POST', body: url }); };
const N = Q.nguyen_lieu, lib = await taiMau(Object.values(N).map(n => n.look));
for (const [id, n] of Object.entries(N)) if (n.look) { const { o, area } = K.khay(), m = K.bayKhay(n.look, area, lib, 4); if (!m) continue; o.add(m); o.rotation.y = -.22; await ra(id, chup(o, 260, 200, 48, .2, 5)); }
for (const mon of Q.mon.filter(m => !m.sap_co)) {
  const { o, area } = K.bowl(), g = new T.Group(); g.add(o); let c = 1; const them = (look, cho) => { const k = K.bay(look, area, lib, cho, c + 11); if (k) { k.set(9); g.add(k.o); } };
  for (const b of mon.buoc) for (const ma of mon.goi_y[b.id]) { const l = N[b.chon.find(x => maOf(x) === ma).id].look; them(l, ['hat', 'mi', 'rau', 'sot', 'rac'].includes(l.k) ? { x: 0, z: 0, a: 0 } : b.id === 'dam' ? K.CHO[0] : K.CHO[c++]); }
  for (const k of mon.kem) if (N[k.id].look) them(N[k.id].look, { x: 0, z: 0, a: 0 }); await ra('mon-' + mon.id, chup(g, 900, 760, 50, .78, 11.4));
}
document.getElementById('note').textContent = 'Xong ' + document.querySelectorAll('figure').length + ' ảnh'; window.xong = true;
