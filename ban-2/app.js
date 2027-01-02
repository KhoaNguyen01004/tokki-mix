// Khung trang khách: mở kho, đi giữa các màn theo địa chỉ sau dấu #, vẽ trang đầu.
import * as L from './logic.js';
import { moKho, TaiCho } from './kho.js';
import { moPhoi } from './phoi.js';
import { moGio, moTra, moDon, datLai, tomTatDon } from './dat.js';
import { moLichSu, moDanhGia, moViet, taiDanhGia, khoiBanChay, noiBanChay, tinh, veSao } from './danhgia.js';
import { taiDuong } from './diachi.js';
import { mua, suKien, apDung, khac as apDungKhac } from './mua.js';
import { moQuanLy } from './quanly.js';
import { hieuUng, no } from './hieuung.js';
import { $, tien, icon, esc, tenChat, may, luu, toast, hoiDiUng } from './chung.js';
let canTai = false; // quản lý vừa đổi mùa: về trang đầu thì tải lại, không cắt ngang khách đang phối món
let kho, quan, dongMan = () => {}, dangMo = 0;

function veDau() { const n = may.gio.reduce((s, g) => s + g.sl, 0); $('soGio').textContent = n; $('nutGio').setAttribute('aria-label', `Giỏ, ${n} phần`); }
addEventListener('doi-gio', veDau);
async function veDonDangCho() { try { const ds = await kho.cuaToi(), d = ds.find(x => !['hoan_tat', 'da_huy'].includes(x.trang_thai)), b = $('nutDon'); b.hidden = !ds.length; if (!d) { b.href = '#/don'; b.innerHTML = `${icon('receipt')}Đơn`; b.setAttribute('aria-label', 'Đơn của bạn'); } else { b.href = `#/don/${d.id}`; b.innerHTML = `${icon('receipt')}${d.trang_thai === 'cho_tra' ? 'Chờ trả' : 'Đơn'}`; b.setAttribute('aria-label', `Đơn số ${d.so}: ${L.TRANG_THAI[d.trang_thai]}`); } } catch { /* không có mạng thì thôi */ } }

/* ---------- set theo mùa ---------- */
const anhMua = (t, w, h, l) => `<img src="assets/img/mon/mua-${mua.id}-${t}.webp" width="${w}" height="${h}" alt="" class="${l}">`;
const setBan = () => (suKien?.set ?? []).filter(s => s.mon.every(p => !L.loi(quan, p).length));
const khoiSet = () => { const ds = setBan(); return ds.length ? `<section class="khoi" id="set"><h2>${suKien.h2}</h2><div class="set">${ds.map(s => `<article><img src="assets/img/mon/set-${s.id}.webp" width="1200" height="${s.mon.length > 2 ? 940 : 640}" alt="" loading="lazy"><div><p class="nhan">${s.mon.length} món, cho ${s.nguoi} người</p><h3>${s.ten}</h3><p class="phu">${s.vi}</p><ul>${s.mon.map(p => `<li><span>${esc(L.tenPhan(quan, p))}</span><span class="so">${tien(L.giaMon(quan, p))}</span></li>`).join('')}</ul></div><div class="mua-set"><p class="gia so">${tien(s.mon.reduce((t, p) => t + L.giaMon(quan, p), 0))}</p><button class="btn" data-set="${s.id}">Lấy set này</button></div></article>`).join('')}</div><p class="nho" style="margin-top:12px">Vào giỏ rồi vẫn sửa được từng món. Set chỉ bán trong mùa này. Hoa, bánh và đồ trang trí trong ảnh không kèm theo.</p></section>` : ''; };
/** Hỏi dị ứng một lần cho cả set, sửa từng món cho vừa rồi cho hết vào giỏ. */
async function laySet(id) {
  const s = setBan().find(x => x.id === id); if (!s) return; const ai = await hoiDiUng({}, s.ten); if (!ai) return;
  const chan = s.mon.map(p => [L.monOf(quan, p.mon).ten, L.chanMon(quan, L.monOf(quan, p.mon), ai.diUng)]).find(x => x[1]); if (chan) return toast(`${chan[0]} trong set luôn có ${tenChat(chan[1].dinh)}, không bỏ ra được. Bạn chọn set khác hoặc tự phối nha.`);
  const ds = s.mon.map(p => L.vuaNguoi(quan, structuredClone(p), ai.diUng)), doi = [...new Set(ds.flatMap(d => d.doi))]; for (const d of ds) may.gio.push({ id: L.uuid(), pick: d.pick, sl: 1, cho: '', phong: '', diUng: ai.diUng, set: s.ten }); luu(); dispatchEvent(new Event('doi-gio')); location.hash = '#/gio';
  toast(doi.length ? `Tokki đã bỏ ${doi.map(t => t[0].toLowerCase() + t.slice(1)).join(', ')} vì có chất bạn tránh. Bạn xem lại từng món nha.` : `Đã cho set ${s.ten} vào giỏ.`);
}

async function trangDau() {
  const dg = await Promise.race([taiDanhGia(kho), new Promise(r => setTimeout(() => r([]), 2500))]); let ruot; try { ruot = (await kho.cuaToi()).find(d => d.trang_thai === 'hoan_tat'); } catch { /* bỏ qua */ }
  $('chinh').innerHTML = `${kho.ten === 'tai_cho' ? '<p class="tb">Đang chạy tại chỗ trên máy này, đơn không gửi về quán.</p>' : ''}<section class="mo">${mua ? anhMua('canh', 860, 560, 'canh') + `<button class="tokki-mua" id="tokkiMua" aria-label="Chạm vào Tokki"><span id="loiMua" role="status">${mua.noi.chao}</span><picture><source media="(prefers-reduced-motion: reduce)" srcset="assets/img/mon/mua-${mua.id}-tokki-tinh.webp"><img src="assets/img/mon/mua-${mua.id}-tokki.webp" width="250" height="300" alt="Tokki mặc đồ ${mua.ten}"></picture></button>` : ''}<div><h1 tabindex="-1">${mua?.h1 ?? 'Món Hàn, bạn tự phối từng quầy'}</h1><p class="phu">${mua?.phu ?? 'Chọn nền, món chính, rau và sốt. Tokki cho vào tô ngay trước mắt bạn, bếp làm đúng như vậy rồi giao tới.'}</p><div class="hai" style="max-width:420px">${setBan().length ? `<button class="btn" data-toi="set">Xem set ${suKien.ten}</button><button class="btn soft" data-toi="mon">Tự phối món</button>` : '<a class="btn" href="#/phoi/com">Phối cơm trộn</a><a class="btn soft" href="#mon">Xem món</a>'}</div></div><img src="assets/img/mon/mon-com.webp" width="900" height="760" alt="Tô cơm trộn có bò, trứng ốp la, cà rốt, cải bó xôi, kim chi và sốt gochujang" fetchpriority="high"></section>
    ${ruot ? `<section class="khoi"><div class="to" style="margin:0"><h2>Món ruột của bạn</h2><p class="phu">${esc(tomTatDon(ruot))}, ${tien(ruot.tien)}</p><button class="btn" id="lai" style="margin-top:12px">Đặt lại một chạm</button></div></section>` : ''}
    ${khoiSet()}
    <section class="khoi" id="mon"><h2>Hôm nay ăn gì?</h2><div class="mon">${quan.mon.map(m => { const chan = !m.sap_co && may.diUng?.length ? L.chanMon(quan, m, may.diUng) : null; return `<article><img src="assets/img/mon/mon-${m.sap_co ? 'com' : m.id}.webp" width="900" height="760" alt="" class="${m.sap_co ? 'mo-nhat' : ''}" loading="lazy"><div><h3>${m.ten}</h3><p class="phu">${m.mo_ta}</p>${m.sap_co ? '' : `<p class="gia so">Từ ${tien(L.giaTu(m))}</p>${(t => (t.n ? `<a class="diem" href="#/danh-gia/${m.id}">${veSao(t.tb)}<span class="so">${t.tb.toFixed(1).replace('.', ',')} (${t.n}${dg.some(d => d.mon === m.id && !d.mau) ? '' : ' mẫu'})</span></a>` : ''))(tinh(dg.filter(d => d.mon === m.id)))}`}</div>${m.sap_co ? '<p class="nho">Sắp mở quầy</p>' : `${chan ? `<p class="nho" style="grid-column:1/-1">Lần trước bạn khai dị ứng ${tenChat(chan.dinh)}, món này luôn có.</p>` : ''}<div class="hai"><a class="btn" href="#/phoi/${m.id}">Tự phối</a><a class="btn soft" href="#/phoi/${m.id}/goi-y">Combo gợi ý</a></div>`}</article>`; }).join('')}</div></section>
    ${khoiBanChay(quan, dg)}
    <section class="khoi"><ul class="ba-dieu"><li>${icon('shield-check')}<span><b>Biết rõ mình ăn gì.</b> Mỗi phần đều ghi đủ thành phần, chất gây dị ứng và kcal ước tính.</span></li><li>${icon('receipt')}<span><b>Giá hiện đủ từ đầu.</b> Tiền món cộng phí giao, không có phí ẩn.</span></li><li>${icon('map-pin')}<span><b>Vị trí ở lại trên máy bạn.</b> Quán chỉ nhận địa chỉ bạn xác nhận.</span></li></ul></section>
    <footer class="chan-trang"><b>${esc(quan.ten)}</b>, ${esc(quan.dia_chi)}.${quan.gio ? ` Mở cửa ${quan.gio.join(' đến ')}.` : ''}${quan.lay === false ? ' Chỉ giao tận nơi.' : ''}<br>Bản trình diễn cho bài thuyết trình môn Khởi nghiệp. Không thu tiền thật. Giá, kcal, số bán, đánh giá có nhãn “Mẫu” và thông tin dị ứng là số liệu mẫu. <a href="#/don">Đơn của bạn</a>. <a href="#/quan-ly">Quản lý</a>. <a href="assets/NGUON.md">Nguồn hình</a>. Tên đường và bản đồ: © người đóng góp OpenStreetMap.</footer>`;
  for (const k of document.querySelectorAll('#chinh .khoi')) noiBanChay(k, quan, kho, dg); $('lai')?.addEventListener('click', () => datLai(quan, ruot)); $('chinh').onclick = e => { const d = e.target.closest('button')?.dataset; if (e.target.closest('#tokkiMua')) { const o = $('tokkiMua'), ds = mua.noi.choc; $('loiMua').textContent = ds[(o.lan = (o.lan ?? -1) + 1) % ds.length]; o.classList.remove('nhun'); void o.offsetWidth; o.classList.add('nhun'); const b = o.querySelector('img').getBoundingClientRect(); no(b.x + b.width / 2, b.y + b.height * .35, 20); } if (d?.set) { no(e.clientX, e.clientY); laySet(d.set); } if (d?.toi) $(d.toi).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }; return () => { $('chinh').onclick = null; };
}

async function di() {
  const lan = ++dangMo, [, man = '', a, b] = location.hash.split('/'); if (location.hash === '#mon') { if (!$('mon')) { location.replace('#/'); return; } $('mon').scrollIntoView({ behavior: 'smooth' }); return; }
  if (!man && canTai) return location.reload(); dongMan(); dongMan = () => {}; document.body.dataset.man = man || 'dau'; if (document.querySelector('dialog[open]')) document.querySelector('dialog[open]').close(); scrollTo(0, 0);
  let f; try {
    if (man === 'phoi') { const tam = b === 'tam' ? may.tam : null, g = b && b !== 'goi-y' && !tam ? may.gio.find(x => x.id === b) : null; f = await moPhoi(quan, a, { dau: g, tam, goiY: b === 'goi-y' }); }
    else if (man === 'quan-ly') f = await moQuanLy(quan, kho); else if (man === 'danh-gia') f = await moDanhGia(quan, kho, a); else if (man === 'viet' && a) f = await moViet(quan, kho, a); else if (man === 'gio') f = moGio(quan, kho); else if (man === 'tra' && a) f = await moTra(quan, kho, a); else if (man === 'don') f = a ? await moDon(quan, kho, a) : await moLichSu(quan, kho); else f = await trangDau();
  } catch (e) { console.error(e); $('chinh').innerHTML = '<div class="trang giua"><h1>Tokki vấp chân rồi</h1><p class="phu" style="margin-bottom:18px">Trang này mở chưa được. Giỏ của bạn vẫn còn.</p><a class="btn" href="#/">Về trang đầu</a></div>'; }
  if (lan !== dangMo) return f?.(); dongMan = f ?? (() => {}); hieuUng(man === 'phoi' ? 'phoi' : man ? 'nhe' : 'dau'); veDau(); veDonDangCho(); if (lan > 1) $('chinh').querySelector('h1')?.focus({ preventScroll: true });
}
kho = await moKho(); try { quan = await kho.quan(); } catch { kho = TaiCho; quan = await kho.quan(); } apDung(quan.giao_dien); kho.ngheQuan?.(c => { if (!apDungKhac(c)) return; canTai = true; if (document.body.dataset.man === 'dau') location.reload(); }); addEventListener('hashchange', di); di(); setTimeout(() => taiDuong(quan.id).catch(() => {}), 2500); // tải sẵn tên đường để bước địa chỉ không phải chờ
if (location.hostname === 'localhost') Object.assign(window, { tokki: { kho, quan, may } }); // để kiểm thử
