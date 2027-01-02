// Thứ dùng chung cho mọi trang khách: dữ liệu lưu trên máy, tiền, biểu tượng, thông báo.
import { DI_UNG } from './du-lieu.js';
export const $ = id => document.getElementById(id);
const vnd = new Intl.NumberFormat('vi-VN'); export const tien = n => `${vnd.format(n)}đ`;
export const icon = n => `<svg class="i" aria-hidden="true"><use href="assets/icons.svg#${n}"/></svg>`;
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const gio = d => new Date(d).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
export const tenChat = ds => ds.map(d => DI_UNG[d].toLowerCase()).join('; ');
const doc = () => { try { return JSON.parse(localStorage.tokki2) ?? {}; } catch { return {}; } };
/** Chỉ nằm trên máy khách. diUng: undefined = chưa hỏi, [] = không dị ứng. */
export const may = { gio: [], diUng: undefined, lienHe: { ten: '', sdt: '' }, diaChi: null, nhanh: false, ...doc() };
if (!Array.isArray(may.gio)) may.gio = []; if (may.diUng && !Array.isArray(may.diUng)) may.diUng = undefined; may.diUng = may.diUng?.filter(d => DI_UNG[d]); // lần khai gần nhất của chủ máy; mỗi phần trong giỏ có diUng riêng, thiếu nghĩa là chưa hỏi
export const luu = () => { try { localStorage.tokki2 = JSON.stringify(may); } catch { /* chế độ riêng tư: vẫn đặt được, chỉ không nhớ */ } };
let tat; export function toast(chu, nut, lam) {
  const t = $('toast'); if (t.matches(':popover-open')) t.hidePopover(); (document.querySelector('dialog[open]') ?? document.body).append(t); t.innerHTML = `<span>${esc(chu)}</span>`;
  if (nut) { const b = Object.assign(document.createElement('button'), { className: 'link', textContent: nut, onclick: () => { t.hidePopover(); lam(); } }); b.style.cssText = 'color:#ffd9a8;margin-left:12px'; t.append(b); } t.showPopover(); clearTimeout(tat); tat = setTimeout(() => t.matches(':popover-open') && t.hidePopover(), 4500);
}
/** Hỏi trước mỗi phần ăn: phần này cho ai, người đó dị ứng gì. Trả về { cho, phong, diUng }, hoặc undefined nếu khách đóng mà không trả lời. set: tên set, khi hỏi chung một lần cho cả set. */
export function hoiDiUng(cu = {}, set) {
  $('h-di-ung').textContent = set ? `Có ai ăn set ${set} bị dị ứng không?` : 'Người ăn phần này có dị ứng gì không?'; $('pDiUng').textContent = set ? 'Chọn đủ cho mọi người cùng ăn. Cả set sẽ tránh hết các chất này, kể cả dầu mè và sốt mà bếp tự cho vào.' : 'Tokki sẽ khóa các món có chất đó, kể cả dầu mè và sốt mà bếp tự cho vào.'; $('hopDiUng').querySelector('.ai').hidden = !!set;
  const h = $('hopDiUng'), dau = !cu.diUng && !may.gio.length, co = cu.diUng ?? (dau ? may.diUng ?? [] : []); // giỏ trống: thường là phần của chính mình, đánh dấu sẵn lần khai trước để đọc lại
  $('dsDiUng').innerHTML = Object.entries(DI_UNG).map(([k, v]) => `<label><input type="checkbox" value="${k}"${co.includes(k) ? ' checked' : ''}><span>${v}</span></label>`).join('');
  $('aiTen').value = cu.cho ?? ''; $('aiPhong').value = cu.phong ?? ''; $('dsPhong').innerHTML = [...new Set(may.gio.map(g => g.phong).filter(Boolean))].map(p => `<option value="${esc(p)}">`).join(''); $('oPhong').hidden = !may.gio.length && !cu.phong;
  const ds = () => [...$('dsDiUng').querySelectorAll(':checked')].map(i => i.value), xet = () => { $('luuDiUng').disabled = !ds().length; }; $('dsDiUng').onchange = xet; xet(); h.returnValue = '';
  h.querySelector('.ai').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } }; h.showModal(); h.scrollTop = 0; $('h-di-ung').focus(); // Enter trong ô tên không được tính là "Không dị ứng"
  return new Promise(xong => { h.onclose = () => { if (!h.returnValue) return xong(); const diUng = h.returnValue === 'co' ? ds() : [], cho = $('aiTen').value.trim(), phong = $('aiPhong').value.trim(); if (dau && !set) { may.diUng = diUng; luu(); } xong({ cho, phong, diUng }); }; });
}
/** Tên để gọi một dòng trong giỏ khi khách không ghi. */
export const tenNguoi = (g, i) => g.cho || (may.gio.length > 1 ? `Người ${i + 1}` : '');
