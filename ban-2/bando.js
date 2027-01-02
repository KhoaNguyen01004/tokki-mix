// Bản đồ theo dõi đơn: hỏi đường cho xe máy (Valhalla, tránh cao tốc), vẽ bằng MapLibre, cho xe chạy giả lập đúng theo đường đó.
// Chỉ gửi ra ngoài điểm của quán và một điểm trên đoạn đường nhận hàng; không gửi vị trí, tên hay số nhà của khách.
import { mua } from './mua.js';
import { km } from './logic.js';
/** Giải chuỗi nén polyline (6 số lẻ của Valhalla) thành [[lng, lat]]. */
export function giaiNen(s, le = 1e6) { const ra = []; let i = 0, y = 0, x = 0; const so = () => { let b, k = 0, v = 0; do { b = s.charCodeAt(i++) - 63; v |= (b & 31) << k; k += 5; } while (b >= 32); return v & 1 ? ~(v >> 1) : v >> 1; }; while (i < s.length) { y += so(); x += so(); ra.push([x / le, y / le]); } return ra; }
const xa = (a, b) => km([a[1], a[0]], [b[1], b[0]]);
/** toa: các điểm; chang: [{ tu, den, giay, ten }] theo chỉ số điểm. Trả về tuyến có mốc km và mốc giây ở từng điểm. */
export function duongDi(toa, chang) {
  const dai = [0], luc = [0]; for (let i = 1; i < toa.length; i++) dai.push(dai[i - 1] + xa(toa[i - 1], toa[i]));
  for (const c of chang) { const d = dai[c.den] - dai[c.tu] || 1e-9; for (let i = c.tu + 1; i <= c.den; i++) luc[i] = luc[c.tu] + c.giay * (dai[i] - dai[c.tu]) / d; }
  return { toa, dai, luc, chang, km: dai.at(-1), giay: luc.at(-1) };
}
/** Xe đang ở đâu sau `giay` giây chạy thật. */
export function choXe(t, giay) {
  const g = Math.max(0, Math.min(t.giay, giay)); let a = 0, b = t.luc.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (t.luc[m] <= g) a = m; else b = m; }
  const k = t.luc[b] > t.luc[a] ? (g - t.luc[a]) / (t.luc[b] - t.luc[a]) : 1, p = t.toa[a], q = t.toa[b], toa = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k], di = t.dai[a] + (t.dai[b] - t.dai[a]) * k;
  return { toa, i: a, di, conKm: t.km - di, conGiay: t.giay - g, dong: q[0] - p[0], ten: t.chang.find(c => a >= c.tu && a < c.den)?.ten ?? '' };
}
const nho = new Map(), hoi = async (u, ms) => { const r = await fetch(u, { signal: AbortSignal.timeout(ms) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); };
const gonTen = ds => (ds ?? []).map(t => t.replace(/^Đường (?=\D)/, ''))[0] ?? '';
/** Đường xe máy từ quán tới điểm nhận. Máy chủ chính hỏng thì hỏi máy chủ dự phòng (đường xe đạp, cũng tránh cao tốc). */
export function timTuyen(tu, den) {
  const ma = [tu, den].flat().map(v => v.toFixed(5)).join(); if (nho.has(ma)) return nho.get(ma);
  const p = (async () => {
    try { const j = await hoi('https://valhalla1.openstreetmap.de/route?json=' + encodeURIComponent(JSON.stringify({ locations: [tu, den].map(([lat, lon]) => ({ lat, lon })), costing: 'motor_scooter', costing_options: { motor_scooter: { top_speed: 45, use_highways: .3 } }, language: 'vi-VN', units: 'kilometers' })), 9000), l = j.trip.legs[0]; return duongDi(giaiNen(l.shape), l.maneuvers.filter(m => m.end_shape_index > m.begin_shape_index).map(m => ({ tu: m.begin_shape_index, den: m.end_shape_index, giay: m.time, ten: gonTen(m.street_names) }))); }
    catch (e) { console.warn('Valhalla:', e.message); const j = await hoi(`https://routing.openstreetmap.de/routed-bike/route/v1/driving/${tu[1]},${tu[0]};${den[1]},${den[0]}?overview=full&geometries=geojson`, 9000), r = j.routes[0], toa = r.geometry.coordinates; return duongDi(toa, [{ tu: 0, den: toa.length - 1, giay: r.distance / 1000 / 24 * 3600, ten: '' }]); }
  })(); nho.set(ma, p); p.catch(() => nho.delete(ma)); return p;
}
/** Giả lập: cả chuyến gói trong 25 đến 75 giây. Trả về số lần nhanh hơn thật. */
export const tocDo = t => t.giay / Math.max(25, Math.min(75, t.giay / 40));

let ML; const nap = () => (ML ??= (async () => { document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'vendor/maplibre-gl.css' })); return import('./vendor/maplibre-gl.js'); })().catch(e => { ML = null; throw e; }));
/** Tải sẵn thư viện bản đồ từ lúc thanh toán, để lúc xe chạy là bản đồ đã có. */
export const napSan = () => { nap().catch(() => {}); fetch('https://tiles.openfreemap.org/styles/liberty').catch(() => {}); };
const the = (lop, trong) => Object.assign(document.createElement('div'), { className: lop, innerHTML: trong });
/** Vẽ bản đồ vào khung. Trả về { xe(viTri[]), khung(), bam(bool), tat() }. */
export async function veBanDo(khung, tu, den, tuyen, chu) {
  const M = await nap(), hop = new M.LngLatBounds(); for (const p of tuyen?.toa ?? [[tu[1], tu[0]], [den[1], den[0]]]) hop.extend(p);
  const le = { top: 74, bottom: 52, left: 48, right: 66 }, map = new M.Map({ container: khung, style: 'https://tiles.openfreemap.org/styles/liberty', bounds: hop, fitBoundsOptions: { padding: le, maxZoom: 16 }, cooperativeGestures: true, attributionControl: { compact: true, customAttribution: 'Đường đi: Valhalla, FOSSGIS' }, dragRotate: false, pitchWithRotate: false, locale: { 'CooperativeGesturesHandler.WindowsHelpText': 'Giữ Ctrl và cuộn để phóng to', 'CooperativeGesturesHandler.MacHelpText': 'Giữ ⌘ và cuộn để phóng to', 'CooperativeGesturesHandler.MobileHelpText': 'Dùng hai ngón để kéo bản đồ' } });
  map.addControl(new M.NavigationControl({ showCompass: false }), 'top-right'); map.touchZoomRotate.disableRotation();
  const ghim = (lop, bt, ten, p) => new M.Marker({ element: the(`ghim ${lop}`, `<span><svg aria-hidden="true"><use href="assets/icons.svg#${bt}"/></svg></span><b>${ten}</b>`), anchor: 'bottom' }).setLngLat(p).addTo(map); ghim('quan', 'storefront', chu.quan, [tu[1], tu[0]]); ghim('nha', 'map-pin', chu.nha, [den[1], den[0]]);
  const net = c => ({ type: 'Feature', geometry: { type: 'LineString', coordinates: c } }), sanSang = new Promise((ok, hong) => { map.once('load', ok); setTimeout(() => hong(new Error('ban do cham')), 15000); }).then(() => {
    for (const l of map.getStyle().layers) if (l.type === 'symbol' && /"name/.test(JSON.stringify(l.layout?.['text-field'] ?? ''))) map.setLayoutProperty(l.id, 'text-field', ['get', 'name']); // tên tiếng Việt thay cho tên quốc tế
    map.addSource('tuyen', { type: 'geojson', data: net(tuyen?.toa ?? [[tu[1], tu[0]], [den[1], den[0]]]) }); map.addSource('qua', { type: 'geojson', data: net([]) }); const kieu = { layout: { 'line-cap': 'round', 'line-join': 'round' } };
    map.addLayer({ id: 'vien', type: 'line', source: 'tuyen', ...kieu, paint: { 'line-color': '#fff', 'line-width': 9 } }); map.addLayer({ id: 'tuyen', type: 'line', source: 'tuyen', ...kieu, paint: { 'line-color': tuyen ? '#b3202e' : '#75443a', 'line-width': 5, ...(tuyen ? {} : { 'line-dasharray': [1, 2] }) } }); map.addLayer({ id: 'qua', type: 'line', source: 'qua', ...kieu, paint: { 'line-color': '#c9a99c', 'line-width': 5 } });
  }); sanSang.catch(e => console.warn(e.message));
  const xe = []; let bam = false, ve = 0;
  return {
    map, sanSang,
    /** ds: kết quả choXe của từng xe, xe đầu tiên trước. */
    xe(ds) { ds.forEach((v, i) => { xe[i] ??= new M.Marker({ element: the('xe', `<img src="assets/img/${mua ? `mon/mua-${mua.id}-xe` : 'xe'}.webp" width="124" height="124" alt="">`), anchor: 'bottom', offset: [0, 8] }).setLngLat(v.toa).addTo(map); xe[i].setLngLat(v.toa); if (Math.abs(v.dong) > 1e-6) xe[i].getElement().classList.toggle('trai', v.dong < 0); }); const v = ds[0]; if (performance.now() - ve > 200 && map.getSource('qua')) { ve = performance.now(); map.getSource('qua').setData(net([...tuyen.toa.slice(0, v.i + 1), v.toa])); } if (bam) map.jumpTo({ center: v.toa, zoom: map.getZoom() + (15.6 - map.getZoom()) * .07 }); },
    bam(b) { bam = b; if (!b) map.fitBounds(hop, { padding: le, maxZoom: 16, duration: 500 }); }, tat() { map.remove(); },
  };
}
