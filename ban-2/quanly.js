// Trang quản lý (#/quan-ly): bật tắt giao diện mùa và set mùa cho mọi khách. Có máy chủ thì phải nhập mã; chạy tại chỗ thì chỉ đổi trên máy này.
import { MUA, chuan, tinhMua, lanToi, apDung } from './mua.js';
import * as L from './logic.js';
import { giaiThich } from './kho.js';
import { $, tien, icon, esc, toast } from './chung.js';
const ngay = t => new Date(t).toLocaleDateString('vi-VN', { timeZone: 'UTC', day: 'numeric', month: 'numeric', year: 'numeric' });
const gat = (k, bat, chu, phu = '', tat = false) => `<label class="gat"><input type="checkbox" role="switch" data-k="${k}"${bat ? ' checked' : ''}${tat ? ' disabled' : ''}><i aria-hidden="true"></i><span>${chu}${phu ? `<small>${phu}</small>` : ''}</span></label>`;

export async function moQuanLy(quan, kho) {
  const m = $('chinh'), taiCho = kho.ten === 'tai_cho'; let song = true, ban = false, c = chuan(quan.giao_dien), duoc = await kho.laQuanLy();
  const dong = () => { song = false; m.onclick = m.onchange = m.onsubmit = null; };
  const tenMua = x => MUA.find(y => y.id === x)?.ten, hoa = s => s[0].toUpperCase() + s.slice(1);
  function veCua() {
    m.innerHTML = `<div class="trang"><h1 tabindex="-1">Quản lý quán</h1><form class="to" id="cua"><h2>Nhập mã quản lý</h2><p class="phu">Chỉ người giữ mã mới đổi được giao diện và set cho mọi khách.</p><label class="o">Mã quản lý<input id="ma" type="password" autocomplete="current-password" maxlength="72" required></label><p class="loi" id="loiMa" role="alert"></p><button class="btn rong">Vào trang quản lý</button></form></div>`;
  }
  function ve() {
    const t = tinhMua(c), nay = t.mua ?? t.suKien ?? (c.che_do === 'tat' ? null : tinhMua({ ...c, giao_dien: true, set: true }).mua), giu = !['tu_dong', 'tat'].includes(c.che_do);
    m.innerHTML = `<div class="trang rong quan-ly"><h1 tabindex="-1">Quản lý mùa lễ</h1>
      ${taiCho ? '<p class="cb" style="margin:0 0 14px"><span>Đang chạy tại chỗ: thay đổi chỉ có tác dụng trên máy này, không tới khách.</span></p>' : ''}
      <section class="to"><h2>Khách đang thấy gì?</h2><p class="ql-nay"><b>${nay ? hoa(nay.ten) : 'Ngày thường'}</b><span>${[`Giao diện mùa: ${t.mua ? `đang bật${c.hieu_ung ? ', có hiệu ứng' : ''}` : 'đang tắt'}`, `Set mùa: ${t.suKien ? `đang bán ${t.suKien.set.length} set` : 'không bán'}`].join('. ')}.</span></p><a class="mini" href="./" target="_blank" rel="noopener">${icon('storefront')}Mở trang khách</a></section>
      <section class="to"><h2>Chọn mùa</h2><fieldset class="doan"><legend class="an-chu">Chế độ</legend>${[['tu_dong', 'Tự động theo ngày'], ['giu', 'Giữ một mùa'], ['tat', 'Tắt hết']].map(([k, x]) => `<label><input type="radio" name="cheDo" value="${k}"${(giu ? 'giu' : c.che_do) === k ? ' checked' : ''}><span>${x}</span></label>`).join('')}</fieldset>
        ${giu ? `<p class="nho" style="margin:12px 0 0">Đang giữ mùa <b>${tenMua(c.che_do)}</b> cho tới khi bạn đổi. Bấm “Bật ngay” ở mùa khác bên dưới để chuyển.</p>` : ''}
        <div class="ql-gat">${gat('giao_dien', c.giao_dien, 'Giao diện mùa', 'Màu, hình trang trí, trang phục và lời nói của Tokki', c.che_do === 'tat')}${gat('hieu_ung', c.hieu_ung, 'Hiệu ứng rơi', 'Vài bông hoa, sao hoặc tuyết rơi nhẹ ở trang đầu', c.che_do === 'tat' || !c.giao_dien)}${gat('set', c.set, 'Set mùa', 'Khối set ở trang chủ', c.che_do === 'tat')}</div></section>
      <h2 style="margin:22px 0 12px">Từng mùa</h2><div class="ql-mua">${MUA.map(x => { const l = lanToi(x), dang = nay?.id === x.id, tatNay = c.tat_mua.includes(x.id); return `<article class="to${dang ? ' dang' : ''}"><div class="ql-dau"><img src="assets/img/mon/mua-${x.id}-tokki-tinh.webp" width="250" height="300" alt="" loading="lazy"><div><h3>${hoa(x.ten)}${dang ? ' <span class="nhan that">Đang bật</span>' : ''}</h3><p class="nho">${l ? `${ngay(l.tu)} tới ${ngay(l.den)}` : 'Chưa có ngày cho năm sau, cần thêm trong mua.js'}</p></div></div>
          ${gat(`mua:${x.id}`, !tatNay, 'Tự bật khi tới ngày')}${x.set.map(s => gat(`set:${s.id}`, !c.tat_set.includes(s.id), `Set ${esc(s.ten)}`, `${s.mon.length} món, ${s.mon.every(p => !L.loi(quan, p).length) ? tien(s.mon.reduce((g, p) => g + L.giaMon(quan, p), 0)) : 'đang thiếu món nên không bán'}`)).join('')}
          <div class="hai"><button class="mini" data-bat="${x.id}"${c.che_do === x.id ? ' disabled' : ''}>${c.che_do === x.id ? 'Đang giữ mùa này' : 'Bật ngay'}</button><a class="mini" href="?${taiCho ? 'tai-cho=1&' : ''}mua=${x.id}" target="_blank" rel="noopener">Xem thử</a></div></article>`; }).join('')}</div>
      <p class="nho" style="margin-top:12px">“Bật ngay” đổi cho mọi khách. “Xem thử” chỉ mở cho riêng bạn.</p>
      ${taiCho ? '' : `<section class="to" style="margin-top:22px"><h2>Mã quản lý</h2><form id="doiMa"><label class="o">Mã mới, ít nhất 8 ký tự<input id="maMoi" type="password" autocomplete="new-password" minlength="8" maxlength="72" required></label><p class="nho">Đổi mã xong, các máy khác đang vào trang này sẽ phải nhập mã mới.</p><div class="hai" style="margin-top:12px"><button class="btn soft">Đổi mã</button><button class="btn soft" type="button" data-k="roi">Thoát khỏi máy này</button></div></form></section>`}</div>`;
  }
  /** Lưu ngay. Hỏng thì trả công tắc về chỗ cũ. */
  async function luu(moi, chu) {
    if (ban) return ve(); ban = true; const cu = c, y = scrollY, f = document.activeElement?.dataset, tim = f?.k ? `[data-k="${f.k}"]` : f?.bat ? `[data-bat="${f.bat}"]` : document.activeElement?.name ? `[name="${document.activeElement.name}"]:checked` : null; c = chuan(moi); ve(); scrollTo(0, y); if (tim) m.querySelector(tim)?.focus({ preventScroll: true });
    try { await kho.luuGiaoDien(c); quan.giao_dien = c; apDung(c); toast(chu); } catch (e) { console.warn(e); c = cu; toast(giaiThich(e)); if (/khong_duoc/.test(e?.message)) duoc = false; } ban = false; if (song) { duoc ? ve() : veCua(); scrollTo(0, y); if (tim) m.querySelector(tim)?.focus({ preventScroll: true }); }
  }
  const doi = (ds, k, bat) => (bat ? ds.filter(x => x !== k) : [...new Set([...ds, k])]);
  m.onchange = e => {
    const t = e.target, [loai, k] = (t.dataset.k ?? '').split(':');
    if (t.name === 'cheDo') { const d = t.value === 'giu' ? (tinhMua({ ...c, che_do: 'tu_dong', giao_dien: true }).mua ?? MUA.map(x => [x, lanToi(x)]).filter(x => x[1]).sort((a, b) => a[1].tu - b[1].tu)[0][0]).id : t.value; return luu({ ...c, che_do: d }, { tu_dong: 'Đã để tự động theo ngày.', tat: 'Đã tắt mùa lễ cho mọi khách.' }[d] ?? `Đang giữ mùa ${tenMua(d)}.`); }
    if (loai === 'giao_dien') luu({ ...c, giao_dien: t.checked }, `Đã ${t.checked ? 'bật' : 'tắt'} giao diện mùa.`); if (loai === 'hieu_ung') luu({ ...c, hieu_ung: t.checked }, `Đã ${t.checked ? 'bật' : 'tắt'} hiệu ứng.`); if (loai === 'set' && !k) luu({ ...c, set: t.checked }, `Đã ${t.checked ? 'bật' : 'tắt'} set mùa.`);
    if (loai === 'set' && k) luu({ ...c, tat_set: doi(c.tat_set, k, t.checked) }, `Đã ${t.checked ? 'mở bán' : 'ngừng bán'} set này.`); if (loai === 'mua') luu({ ...c, tat_mua: doi(c.tat_mua, k, t.checked) }, t.checked ? `Mùa ${tenMua(k)} sẽ tự bật khi tới ngày.` : `Mùa ${tenMua(k)} sẽ không tự bật nữa.`);
  };
  m.onclick = async e => { const b = e.target.closest('button'); if (b?.dataset.bat) luu({ ...c, che_do: b.dataset.bat }, `Đã bật mùa ${tenMua(b.dataset.bat)} cho mọi khách.`); if (b?.dataset.k === 'roi') { try { await kho.roiQuanLy(); duoc = false; veCua(); } catch (x) { toast(giaiThich(x)); } } };
  m.onsubmit = async e => {
    e.preventDefault(); const nut = e.target.querySelector('button'); nut.disabled = true;
    try { if (e.target.id === 'cua') { duoc = await kho.vaoQuanLy($('ma').value); if (!song) return; if (duoc) ve(); else { $('loiMa').textContent = 'Mã chưa đúng. Bạn kiểm tra lại nha.'; $('ma').select(); } } else { await kho.doiMa($('maMoi').value); $('maMoi').value = ''; toast('Đã đổi mã quản lý.'); } } catch (x) { console.warn(x); if (e.target.id === 'cua' && $('loiMa')) $('loiMa').textContent = giaiThich(x); else toast(giaiThich(x)); } nut.disabled = false;
  };
  duoc ? ve() : veCua(); return dong;
}
