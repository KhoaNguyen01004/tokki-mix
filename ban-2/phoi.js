// Màn phối món: đi qua từng quầy, chọn nguyên liệu, xem thành phần rồi cho vào giỏ.
import { CAY } from './du-lieu.js';
import * as L from './logic.js';
import { choiCho } from './cho.js';
import { $, tien, icon, esc, tenChat, may, luu, toast, hoiDiUng } from './chung.js';

let ai = { cho: '', phong: '', diUng: [] }; // phần đang phối là của ai
let quan, mon, pick, i, sl, sua, canh, hen, cham = 0, xacNhan = false;
const cuoi = () => i === mon.buoc.length, buoc = () => mon.buoc[i], n = id => quan.nguyen_lieu[id], optOf = ma => mon.buoc.flatMap(b => b.chon).find(o => L.maOf(o) === ma), tenOf = o => o.ten ?? n(o.id).ten, ha = t => t[0].toLowerCase() + t.slice(1); // chỉ hạ chữ đầu, giữ tên riêng như Đà Lạt
const khoaVi = o => { const d = L.dinh(n(o.id), ai.diUng); return !L.banDuoc(quan, o.id) ? { het: true, chu: 'Vừa hết' } : d.length ? { chu: `Có ${tenChat(d)}` } : null; };

/** Mở màn phối. dau: { pick, sl, id, cho, phong, diUng } khi sửa món trong giỏ; tam: giống dau nhưng là phần mới, người ăn đã trả lời dị ứng; goiY: mở sẵn combo gợi ý. */
export async function moPhoi(q, id, { dau, goiY, tam } = {}) {
  quan = q; mon = L.monOf(quan, id); if (!mon) { location.hash = '#/'; return () => {}; }
  sua = tam ? null : dau?.id; dau ??= tam; sl = dau?.sl ?? 1; pick = dau ? structuredClone(dau.pick) : { mon: id, chon: Object.fromEntries(mon.buoc.map(b => [b.id, []])), bo: [], cay: mon.buoc.some(b => b.cay === true) ? 1 : 0 }; i = 0; xacNhan = false;
  $('chinh').innerHTML = `<section class="phoi"><div class="san" id="san"><button class="tron goc dong" id="dong" aria-label="Thoát, về trang đầu">${icon('x')}</button><button class="mini goc nhanh" id="nhanh" aria-pressed="${may.nhanh}">${icon('lightning')}Đi nhanh</button><canvas id="cv" aria-hidden="true"></canvas><div class="noi" id="noi"><p aria-live="polite"></p><button class="mini" hidden></button></div></div>
    <div class="bang"><ol class="buoc" id="buoc"></ol><div class="cuon" id="cuon"></div><div class="chan" id="chan"></div></div></section>`;
  const tra = dau?.diUng ? { cho: dau.cho ?? '', phong: dau.phong ?? '', diUng: dau.diUng } : await hoiDiUng(dau ?? {}); if (!tra) { location.hash = may.gio.length ? '#/gio' : '#/'; return () => {}; } ai = tra; // phần mới thì lần nào cũng hỏi
  const chan = L.chanMon(quan, mon, ai.diUng); if (chan) { toast(`${mon.ten} luôn có ${tenChat(chan.dinh)} (${chan.ten.toLowerCase()}), không bỏ ra được. Bạn chọn món khác nha.`); location.hash = may.gio.length ? '#/gio' : '#/'; return () => {}; }
  if (goiY) { for (const b of mon.buoc) pick.chon[b.id] = mon.goi_y[b.id].filter(ma => !khoaVi(optOf(ma))); for (const b of mon.buoc) if (b.it && !pick.chon[b.id].length) { const o = b.chon.find(x => !khoaVi(x)); if (o) pick.chon[b.id] = [L.maOf(o)]; } } khopCay();
  locDiUng(); if (goiY || dau) { const e = L.loi(quan, pick)[0], j = e ? mon.buoc.findIndex(b => b.id === e.buoc) : -1; i = j < 0 ? mon.buoc.length : j; }
  $('dong').onclick = () => { location.hash = sua ? '#/gio' : '#/'; }; $('nhanh').onclick = () => { may.nhanh = !may.nhanh; luu(); $('nhanh').setAttribute('aria-pressed', may.nhanh); S?.setCalm(yen()); };
  $('buoc').onclick = e => { const b = e.target.closest('button'); if (b) toi(+b.dataset.i); }; $('cuon').onclick = bam; $('cuon').onchange = doi; $('chan').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (k === 'lui') toi(i - 1); if (k === 'toi') toi(i + 1); if (k === 'xong') choVaoGio(); };
  ve(); noi(cuoi() ? 'Xem kỹ thành phần rồi cho vào giỏ nha.' : buoc().hoi); mo3D(); const nhip = setInterval(moiMon, 1000), wake = () => { cham = Date.now(); }; addEventListener('pointerdown', wake); addEventListener('keydown', wake); wake();
  return () => { clearInterval(nhip); clearTimeout(hen); removeEventListener('pointerdown', wake); removeEventListener('keydown', wake); canh?.tat(); canh = null; phien++; };
}

/* ---------- 3D: tải sau, không có cũng đặt được ---------- */
let S, phien = 0; const giam = matchMedia('(prefers-reduced-motion: reduce)'), yen = () => may.nhanh || giam.matches;
async function mo3D() {
  const p = ++phien, choi = choiCho($('san'), { chu: 'Tokki đang mở quầy…' }); try {
    S ??= await import('./scene.js'); S.setCalm(yen()); const c = await S.Quay.mo($('cv'), quan, mon); if (p !== phien) { choi.tat(); return c.tat(); } canh = c; choi.xong(); if (location.hostname === 'localhost') window.canh = c;
    $('cv').addEventListener('click', e => { const h = c.cham(e.clientX, e.clientY); if (h?.tokki) { c.phan('choc'); noi(['Hí hí, nhột quá!', 'Tokki đang phụ bếp nè!', 'Chọn tiếp đi bạn ơi!'][Math.random() * 3 | 0]); } else if (h?.ma && !cuoi()) chon(h.ma); }); if (i) await c.toi(Math.min(i, mon.buoc.length - 1)); c.nong(pick.cay); dong(); if (cuoi()) c.khoe();
  } catch (e) { console.error(e); choi.tat(); if (p === phien) { $('cv').remove(); $('san').insertAdjacentHTML('beforeend', `<img class="anh" src="assets/img/mon/mon-${mon.id}.webp" width="900" height="760" alt="">`); } }
}
function dong(moi) { if (!canh) return; const ds = L.thanhPhan(quan, pick).filter(p => p.n.look && (p.buoc !== 'kem' || i >= mon.buoc.length - 1 || !['to', 'cuon'].includes(mon.vat))).map(p => ({ ma: p.ma, id: p.id, look: p.n.look, buoc: p.buoc, nua: p.ma === 'nuacom' })); canh.dong(ds, moi && i < mon.buoc.length); canh.khoa(new Set(mon.buoc.flatMap(b => b.chon).filter(khoaVi).map(L.maOf))); }

/* ---------- Tokki nói và mời ---------- */
function noi(chu, nut, lam) { const h = $('noi'); if (!h) return; h.firstElementChild.textContent = chu; const b = h.lastElementChild; b.hidden = !nut; if (nut) { b.textContent = nut; b.onclick = lam; } canh?.noi(Math.min(2.6, chu.length * .045)); clearTimeout(hen); h.classList.remove('an'); hen = setTimeout(() => $('noi')?.classList.add('an'), nut ? 9000 : 3600); }
/** Khách đứng yên 8 giây: mời một món hợp, còn hàng, không dính dị ứng. */
function moiMon() {
  if (cuoi() || Date.now() - cham < 8000 || document.hidden || document.querySelector('dialog[open]')) return; cham = Date.now() + 6000; const b = buoc(), co = pick.chon[b.id]; if (co.length >= b.nhieu) return noi(`Xong quầy ${b.ten.toLowerCase()} rồi, đi tiếp nha?`, 'Đi tiếp', () => toi(i + 1));
  const con = b.chon.filter(o => !co.includes(L.maOf(o)) && !khoaVi(o)), uu = con.filter(o => mon.goi_y[b.id].includes(L.maOf(o))), o = (uu.length ? uu : con)[Math.random() * (uu.length || con.length) | 0]; if (!o) return;
  canh?.phan('moi'); noi(n(o.id).moi ?? `${tenOf(o)} hợp với món này lắm nha.`, `Lấy ${ha(tenOf(o))}`, () => chon(L.maOf(o)));
}

/* ---------- chọn ---------- */
/** Độ cay chỉ có nghĩa khi món đang hỏi độ cay: bỏ sốt cay ra thì về không cay, lấy vào thì bắt đầu ở cay vừa. */
function khopCay() { const b = L.hoiCay(mon, pick), cu = pick.cay; if (!b) pick.cay = 0; else if (Array.isArray(b.cay)) pick.cay ||= 2; else pick.cay = Math.max(pick.cay, b.cayTu ?? 0); if (cu !== pick.cay) canh?.nong(pick.cay); }
function chon(ma) {
  const b = buoc(), o = b.chon.find(x => L.maOf(x) === ma), co = pick.chon[b.id], k = khoaVi(o); if (!o) return;
  if (k && !co.includes(ma)) { canh?.phan('khong'); return noi(k.het ? `${tenOf(o)} vừa hết rồi, bạn chọn món khác nha.` : `${tenOf(o)} có chất bạn dị ứng (${k.chu.slice(3)}), Tokki khóa lại rồi.`); }
  if (co.includes(ma)) { pick.chon[b.id] = co.filter(x => x !== ma); khopCay(); noi(`Để Tokki lấy ${ha(tenOf(o))} ra nha.`); dong(true); return ve(true); }
  if (b.nhieu > 1 && co.length >= b.nhieu) { canh?.phan('khong'); return noi(`Đủ ${b.nhieu} loại rồi. Bỏ bớt một loại để đổi nha.`); }
  pick.chon[b.id] = b.nhieu === 1 ? [ma] : [...co, ma]; khopCay(); navigator.vibrate?.(8); noi(b.nhieu > 1 && co.length + 1 < b.nhieu ? `Thêm ${ha(tenOf(o))}! Còn chọn được ${b.nhieu - co.length - 1} loại nữa.` : `${tenOf(o)}, có liền!`); dong(true); ve(true);
}
function bam(e) {
  const t = e.target.closest('button'); if (!t) return; if (t.dataset.ma) return chon(t.dataset.ma); if (t.id === 'doiDiUng') return hoiDiUng(ai).then(tra => { if (!tra) return; ai = tra; xacNhan = false; const bo = locDiUng(); if (L.chanMon(quan, mon, ai.diUng)) { toast(`${mon.ten} không làm được cho lựa chọn dị ứng này.`); location.hash = '#/'; return; } if (bo.length) noi(`Tokki đã bỏ ${bo.map(ha).join(', ')} vì có chất bạn dị ứng.`); dong(); ve(); });
  if (t.dataset.bo) { const id = t.dataset.bo; if (pick.bo.includes(id)) { if (L.dinh(n(id), ai.diUng).length) return noi(`${n(id).ten} có chất bạn dị ứng nên phải bỏ ra.`); pick.bo = pick.bo.filter(x => x !== id); } else pick.bo = [...pick.bo, id]; dong(); return ve(true); }
  if (t.dataset.sl) { sl = Math.min(50, Math.max(1, sl + +t.dataset.sl)); ve(true); }
}
function doi(e) { if (e.target.name === 'cay') { pick.cay = +e.target.value; canh?.nong(pick.cay); if (pick.cay > 2) canh?.phan('cay'); noi(['Không cay chút nào, bé cũng ăn được.', 'Cay nhẹ, vừa ấm miệng.', 'Cay vừa, ăn đã miệng.', 'Cay nồng! Tai Tokki nóng ran rồi nè.', 'Cay xè! Nhớ chuẩn bị ly nước nha.'][pick.cay]); } if (e.target.id === 'daXem') { xacNhan = e.target.checked; veChan(); } }
/** Bỏ mọi thứ dính dị ứng, kể cả phần bếp tự cho. Trả về tên các món vừa bỏ. */
function locDiUng() { const bo = []; for (const b of mon.buoc) pick.chon[b.id] = pick.chon[b.id].filter(ma => { const o = optOf(ma), d = L.dinh(n(o.id), ai.diUng).length; if (d) bo.push(tenOf(o)); return !d; }); const cu = pick.bo; pick = L.tuBo(quan, pick, ai.diUng); khopCay(); return [...bo, ...pick.bo.filter(x => !cu.includes(x)).map(x => n(x).ten)]; }
function toi(k) {
  if (k < 0 || k > mon.buoc.length || k === i) return; if (k > i) { const e = L.loi(quan, pick).find(x => x.buoc && mon.buoc.findIndex(b => b.id === x.buoc) < k); if (e) { const j = mon.buoc.findIndex(b => b.id === e.buoc); if (j !== i) i = j; canh?.phan('khong'); canh?.toi(j); ve(); return noi(e.chu); } }
  i = k; ve(); $('cuon').scrollTop = 0; if (cuoi()) { dong(); canh?.khoe(); noi('Xem kỹ thành phần rồi cho vào giỏ nha.'); } else { canh?.toi(i).then(() => dong()); noi(buoc().hoi); } $('cuon').querySelector('h1')?.focus({ preventScroll: true });
}

/* ---------- vẽ ---------- */
function ve(giu) {
  const cu = $('cuon').scrollTop, f = document.activeElement, khoa = f?.dataset?.ma ? `[data-ma="${f.dataset.ma}"]` : f?.dataset?.bo ? `[data-bo="${f.dataset.bo}"]` : f?.dataset?.sl ? `[data-sl="${f.dataset.sl}"]` : null;
  $('buoc').innerHTML = [...mon.buoc, { ten: 'Xem lại' }].map((b, k) => `<li><button data-i="${k}"${k === i ? ' aria-current="step"' : ''}${b.id && pick.chon[b.id].length ? ' class="roi"' : ''}>${b.ten}</button></li>`).join('');
  $('cuon').innerHTML = cuoi() ? xemLai() : quay(); veChan(); if (giu) { $('cuon').scrollTop = cu; if (khoa) $('cuon').querySelector(khoa)?.focus({ preventScroll: true }); }
}
const nutDiUng = () => `<button class="mini di-ung-btn" id="doiDiUng">${icon('shield-check')}<span>${ai.cho ? `${esc(ai.cho)}: ` : ''}${ai.diUng.length ? `${ai.cho ? 'tránh' : 'Tránh'} ${tenChat(ai.diUng)}` : ai.cho ? 'không dị ứng' : 'Không dị ứng'}</span></button>`;
function quay() {
  const b = buoc(), co = pick.chon[b.id]; return `<div class="dau-buoc"><h1 tabindex="-1">${b.hoi}</h1>${nutDiUng()}</div><div class="chon" role="group" aria-label="${b.ten}">${b.chon.map(o => { const ma = L.maOf(o), k = khoaVi(o), x = n(o.id); return `<button class="the" data-ma="${ma}" aria-pressed="${co.includes(ma)}"${k ? ' aria-disabled="true"' : ''}><img src="assets/img/mon/${o.id}.webp" width="260" height="200" alt=""><b>${tenOf(o)}</b>${k ? `<small class="khoa">${k.chu}</small>` : `<small>${o.gia ? (mon.gia ? '+' : '') + tien(o.gia) : mon.gom && !mon.buoc[0].it ? 'Đã gồm' : `${o.g}g`}</small>`}</button>`; }).join('')}</div>
    ${mon.gom && !i ? `<p class="nho" style="margin-top:12px">${mon.gom} ${tien(mon.gia)}, ${mon.gom2}</p>` : b.id === 'dam' && mon.gia ? `<p class="nho" style="margin-top:12px">${mon.vat === 'cuon' ? `Giá một cuộn ${tien(mon.gia)}, đã gồm cơm, rong biển, rau và trứng.` : `Giá tô ${tien(mon.gia)}, đã gồm nền, rau, trứng và sốt.`} Mỗi món chính cộng thêm như trên.</p>` : ''}${b === L.hoiCay(mon, pick) ? `<fieldset class="cay"><legend>Độ cay</legend><div class="doan">${CAY.map((t, k) => k < (b.cayTu ?? 0) ? '' : `<label><input type="radio" name="cay" value="${k}"${k === pick.cay ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>` : ''}${co.some(ma => n(optOf(ma).id).moi) && b.nhieu === 1 ? `<p class="nho" style="margin-top:12px">${n(optOf(co[0]).id).moi}</p>` : ''}`;
}
function xemLai() {
  const tp = L.thanhPhan(quan, pick), dd = L.dinhDuong(quan, pick), chat = L.chatTrong(quan, pick), dong1 = p => { const bo = p.bo; return `<li class="${bo ? 'da-bo' : ''}"><div><b>${p.ten}</b>${!bo && p.n.di?.length ? `<small>Có ${tenChat(p.n.di)}</small>` : ''}${bo && L.dinh(p.n, ai.diUng).length ? `<small>Đã bỏ vì có ${tenChat(L.dinh(p.n, ai.diUng))}</small>` : ''}</div>${p.g && !bo ? `<span class="g so">${p.g}${p.n.ml ? ' ml' : 'g'}</span>` : ''}${p.bo_duoc ? `<button class="mini" data-bo="${p.id}" aria-label="${bo ? 'Lấy lại' : 'Bỏ'} ${ha(p.ten)}">${bo ? 'Lấy lại' : 'Bỏ ra'}</button>` : ''}</li>`; };
  const boRa = mon.kem.filter(k => pick.bo.includes(k.id)).map(k => ({ id: k.id, ten: n(k.id).ten, n: n(k.id), bo: true, bo_duoc: true })), chinh = tp.filter(p => p.buoc !== 'kem'), kem = [...tp.filter(p => p.buoc === 'kem' && !p.n.khongAn), ...boRa];
  return `<div class="dau-buoc"><h1 tabindex="-1">Trong phần ${ai.cho ? `của ${esc(ai.cho)}` : mon.vat === 'ly' ? 'nước này' : 'ăn này'} có</h1>${nutDiUng()}</div>
    <ul class="dd so"><li><b>${dd.kcal}</b>kcal</li><li><b>${dd.dam}g</b>đạm</li><li><b>${dd.bot}g</b>tinh bột</li><li><b>${dd.beo}g</b>béo</li></ul>
    ${chinh.length ? `<ul class="tp">${chinh.map(dong1).join('')}</ul>` : ''}${kem.length ? `<p class="tieu">${mon.gom ? 'Công thức của món' : 'Bếp cho thêm theo công thức'}</p><ul class="tp">${kem.map(dong1).join('')}</ul>` : ''}
    <div class="cb">${icon('warning')}<span>${chat.length ? `Phần này có: <b>${tenChat(chat)}</b>.` : 'Chưa thấy chất gây dị ứng nào trong 10 nhóm đang theo dõi.'} Bếp dùng chung dụng cụ nên có thể lẫn vết nhỏ của chất khác.</span></div>
    ${ai.diUng.length ? `<label class="tick"><input type="checkbox" id="daXem"${xacNhan ? ' checked' : ''}><span>Đã đọc thành phần, ${ai.cho ? esc(ai.cho) : 'người ăn'} ăn được phần này.<small>Dị ứng: ${tenChat(ai.diUng)}.</small></span></label>` : ''}
    <div class="dieu"><b>Số phần y chang<small style="display:block;font-weight:600;color:var(--muc-2)">${ai.diUng.length ? 'Cho những người cùng dị ứng như trên' : 'Cho những người cũng không dị ứng'}</small></b><div class="sl" style="margin-left:auto;margin-right:0"><button class="tron" data-sl="-1" aria-label="Bớt một phần"${sl < 2 ? ' disabled' : ''}>${icon('minus')}</button><b class="so">${sl}</b><button class="tron" data-sl="1" aria-label="Thêm một phần">${icon('plus')}</button></div></div>
    <p class="nho" style="margin-top:12px">Dinh dưỡng là số ước tính. Thông tin dị ứng trong bản demo là dữ liệu mẫu, chưa đối chiếu nhãn sản phẩm thật.</p>`;
}
function veChan() {
  const gia = L.giaMon(quan, pick), dd = L.dinhDuong(quan, pick), co = L.duGia(mon, pick); $('chan').innerHTML = `${i && !cuoi() ? `<button class="tron" data-k="lui" aria-label="Về quầy trước" style="background:var(--kem)">${icon('arrow-left')}</button>` : ''}<p class="so"><b>${co ? tien(gia * (cuoi() ? sl : 1)) : `Từ ${tien(L.giaTu(mon))}`}</b><small>${dd.kcal ? `khoảng ${dd.kcal} kcal` : 'chưa chọn món'}</small></p>${cuoi() ? `<button class="btn" data-k="xong"${ai.diUng.length && !xacNhan ? ' disabled' : ''}>${sua ? 'Cập nhật giỏ' : 'Cho vào giỏ'}</button>` : `<button class="btn" data-k="toi">${i === mon.buoc.length - 1 ? 'Xem lại' : 'Quầy tiếp'}</button>`}`;
}
function choVaoGio() {
  const e = L.loi(quan, pick)[0]; if (e) { const j = mon.buoc.findIndex(b => b.id === e.buoc); if (j >= 0) { i = j; ve(); canh?.toi(j); } return noi(e.chu); } if (L.xungDot(quan, pick, ai.diUng).length) { locDiUng(); ve(); return; }
  const cu = may.gio.find(g => g.id === sua), moi = { pick, sl, ...ai }; if (cu) Object.assign(cu, moi); else may.gio.push({ id: L.uuid(), ...moi }); luu(); location.hash = '#/gio';
}
