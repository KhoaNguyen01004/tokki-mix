// Khung trang khách: mở kho, đi giữa các màn theo địa chỉ sau dấu #, vẽ trang đầu.
import { NHOM } from './du-lieu.js';
import * as L from './logic.js';
import { moKho, TaiCho } from './kho.js';
import { moPhoi } from './phoi.js';
import { moGio, moTra, moDon, datLai, tomTatDon } from './dat.js';
import { moLichSu, moDanhGia, moViet, taiDanhGia, khoiBanChay, noiBanChay, tinh, veSao } from './danhgia.js';
import { taiDuong } from './diachi.js';
import { $, tien, icon, esc, tenChat, may, luu, toast } from './chung.js';
let kho, quan, dongMan = () => {}, dangMo = 0;

function veDau() { const n = may.gio.reduce((s, g) => s + g.sl, 0); $('soGio').textContent = n; $('nutGio').setAttribute('aria-label', `Giỏ, ${n} phần`); }
addEventListener('doi-gio', veDau);
async function veDonDangCho() { try { const ds = await kho.cuaToi(), d = ds.find(x => !['hoan_tat', 'da_huy'].includes(x.trang_thai)), b = $('nutDon'); b.hidden = !ds.length; if (!d) { b.href = '#/don'; b.innerHTML = `${icon('receipt')}Đơn`; b.setAttribute('aria-label', 'Đơn của bạn'); } else { b.href = `#/don/${d.id}`; b.innerHTML = `${icon('receipt')}${d.trang_thai === 'cho_tra' ? 'Chờ trả' : 'Đơn'}`; b.setAttribute('aria-label', `Đơn số ${d.so}: ${L.TRANG_THAI[d.trang_thai]}`); } } catch { /* không có mạng thì thôi */ } }

async function trangDau() {
  const dg = await Promise.race([taiDanhGia(kho), new Promise(r => setTimeout(() => r([]), 2500))]); let ruot; const nhom = Object.entries(NHOM).map(([k, ten]) => [k, ten, quan.mon.filter(m => (m.nhom ?? 'chinh') === k)]).filter(x => x[2].length); try { ruot = (await kho.cuaToi()).find(d => d.trang_thai === 'hoan_tat'); } catch { /* bỏ qua */ }
  $('chinh').innerHTML = `${kho.ten === 'tai_cho' ? '<p class="tb">Đang chạy tại chỗ trên máy này, đơn không gửi về quán.</p>' : ''}<section class="mo"><div><h1 tabindex="-1">Món Hàn, bạn tự phối từng quầy</h1><p class="phu">Chọn nền, món chính, rau và sốt. Tokki cho vào tô ngay trước mắt bạn, bếp làm đúng như vậy rồi giao tới.</p><div class="hai" style="max-width:420px"><a class="btn" href="#/phoi/com">Phối cơm trộn</a><a class="btn soft" href="#mon">Xem món</a></div></div><img src="assets/img/mon/mon-com.webp" width="900" height="760" alt="Tô cơm trộn có bò, trứng ốp la, cà rốt, cải bó xôi, kim chi và sốt gochujang" fetchpriority="high"></section>
    ${ruot ? `<section class="khoi"><div class="to" style="margin:0"><h2>Món ruột của bạn</h2><p class="phu">${esc(tomTatDon(quan, ruot))}, ${tien(ruot.tien)}</p><button class="btn" id="lai" style="margin-top:12px">Đặt lại một chạm</button></div></section>` : ''}
    <section class="khoi" id="mon"><h2>Hôm nay ăn gì?</h2>${nhom.length > 1 ? `<nav class="nhay cuon-ngang" aria-label="Nhóm món">${nhom.map(([k, ten]) => `<button class="mini" data-nhay="${k}">${ten}</button>`).join('')}</nav>` : ''}${nhom.map(([k, ten, ds]) => `${nhom.length > 1 ? `<h3 class="ten-nhom" id="nhom-${k}">${ten}</h3>` : ''}<div class="mon">${ds.map(m => { const chan = !m.sap_co && may.diUng?.length ? L.chanMon(quan, m, may.diUng) : null; return `<article><img src="assets/img/mon/mon-${m.sap_co ? 'com' : m.id}.webp" width="900" height="760" alt="" class="${m.sap_co ? 'mo-nhat' : ''}" loading="lazy"><div><h3>${m.ten}</h3><p class="phu">${m.mo_ta}</p>${m.sap_co ? '' : `<p class="gia so">Từ ${tien(L.giaTu(m))}</p>${(t => (t.n ? `<a class="diem" href="#/danh-gia/${m.id}">${veSao(t.tb)}<span class="so">${t.tb.toFixed(1).replace('.', ',')} (${t.n}${dg.some(d => d.mon === m.id && !d.mau) ? '' : ' mẫu'})</span></a>` : ''))(tinh(dg.filter(d => d.mon === m.id)))}`}</div>${m.sap_co ? '<p class="nho">Sắp mở quầy</p>' : `${chan ? `<p class="nho" style="grid-column:1/-1">Lần trước bạn khai dị ứng ${tenChat(chan.dinh)}, món này luôn có.</p>` : ''}<div class="hai">${m.vat === 'ly' ? `<a class="btn" href="#/phoi/${m.id}">Chọn vị</a>` : `<a class="btn" href="#/phoi/${m.id}">${m.vat === 'hop' ? `Chọn ${m.buoc[0].ten.toLowerCase()}` : 'Tự phối'}</a><a class="btn soft" href="#/phoi/${m.id}/goi-y">${m.vat === 'hop' ? 'Vị gợi ý' : 'Combo gợi ý'}</a>`}</div>`}</article>`; }).join('')}</div>`).join('')}</section>
    ${khoiBanChay(quan, dg)}
    <section class="khoi"><ul class="ba-dieu"><li>${icon('shield-check')}<span><b>Biết rõ mình ăn gì.</b> Mỗi phần đều ghi đủ thành phần, chất gây dị ứng và kcal ước tính.</span></li><li>${icon('receipt')}<span><b>Giá hiện đủ từ đầu.</b> Tiền món cộng phí giao, không có phí ẩn.</span></li><li>${icon('map-pin')}<span><b>Vị trí ở lại trên máy bạn.</b> Quán chỉ nhận địa chỉ bạn xác nhận.</span></li></ul></section>
    <footer class="chan-trang">Bản trình diễn cho bài thuyết trình môn Khởi nghiệp. Không thu tiền thật. Giá, kcal, số bán, đánh giá có nhãn “Mẫu” và thông tin dị ứng là số liệu mẫu. <a href="#/don">Đơn của bạn</a>. <a href="assets/NGUON.md">Nguồn hình</a>. Tên đường và bản đồ: © người đóng góp OpenStreetMap.</footer>`;
  for (const k of document.querySelectorAll('#chinh .khoi')) noiBanChay(k, quan, kho, dg); for (const b of document.querySelectorAll('[data-nhay]')) b.onclick = () => $(`nhom-${b.dataset.nhay}`).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); $('lai')?.addEventListener('click', () => datLai(quan, ruot)); return () => {};
}

async function di() {
  const lan = ++dangMo, [, man = '', a, b] = location.hash.split('/'); if (location.hash === '#mon') { if (!$('mon')) { location.replace('#/'); return; } $('mon').scrollIntoView({ behavior: 'smooth' }); return; }
  dongMan(); dongMan = () => {}; document.body.dataset.man = man || 'dau'; if (document.querySelector('dialog[open]')) document.querySelector('dialog[open]').close(); scrollTo(0, 0);
  let f; try {
    if (man === 'phoi') { const tam = b === 'tam' ? may.tam : null, g = b && b !== 'goi-y' && !tam ? may.gio.find(x => x.id === b) : null; f = await moPhoi(quan, a, { dau: g, tam, goiY: b === 'goi-y' }); }
    else if (man === 'danh-gia') f = await moDanhGia(quan, kho, a); else if (man === 'viet' && a) f = await moViet(quan, kho, a); else if (man === 'gio') f = moGio(quan, kho); else if (man === 'tra' && a) f = await moTra(quan, kho, a); else if (man === 'don') f = a ? await moDon(quan, kho, a) : await moLichSu(quan, kho); else f = await trangDau();
  } catch (e) { console.error(e); $('chinh').innerHTML = '<div class="trang giua"><h1>Tokki vấp chân rồi</h1><p class="phu" style="margin-bottom:18px">Trang này mở chưa được. Giỏ của bạn vẫn còn.</p><a class="btn" href="#/">Về trang đầu</a></div>'; }
  if (lan !== dangMo) return f?.(); dongMan = f ?? (() => {}); veDau(); veDonDangCho(); if (lan > 1) $('chinh').querySelector('h1')?.focus({ preventScroll: true });
}
kho = await moKho(); try { quan = await kho.quan(); } catch { kho = TaiCho; quan = await kho.quan(); } addEventListener('hashchange', di); di(); setTimeout(() => taiDuong(quan.id).catch(() => {}), 2500); // tải sẵn tên đường để bước địa chỉ không phải chờ
if (location.hostname === 'localhost') Object.assign(window, { tokki: { kho, quan, may } }); // để kiểm thử
