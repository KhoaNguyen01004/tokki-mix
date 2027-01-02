// Đồ trang trí theo mùa cho quầy 3D và ảnh set: dựng, chụp sẵn bằng Blender (tools/trangtri.py), ở đây chỉ dựng thành tấm cho nhẹ máy.
import * as T from './vendor/three.js';
const kho = {};
/** Tấm quay về máy quay. ten: mã hình, ví dụ 'tet-ban'. Chân tấm ở (0,0,0), treo = true thì đỉnh ở (0,0,0). nghieng: góc nhìn xuống của máy quay, tính bằng độ. */
export async function tam(ten, rong, nghieng = 0, treo) {
  const t = await (kho[ten] ??= new T.TextureLoader().loadAsync(`assets/img/mon/mua-${ten}.webp`)); t.colorSpace = 'srgb'; t.anisotropy = 4; const cao = rong * t.image.height / t.image.width, o = new T.PlaneGeometry(rong, cao); o.translate(0, treo ? -cao / 2 : cao / 2, 0);
  const m = new T.Mesh(o, new T.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, alphaTest: .02, depthWrite: false })), g = new T.Group(); m.rotation.x = -nghieng * Math.PI / 180; g.add(m); return g;
}
