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
if (!Array.isArray(may.gio)) may.gio = []; if (may.diUng && !Array.isArray(may.diUng)) may.diUng = undefined; may.diUng = may.diUng?.filter(d => DI_UNG[d]);
export const luu = () => { try { localStorage.tokki2 = JSON.stringify(may); } catch { /* chế độ riêng tư: vẫn đặt được, chỉ không nhớ */ } };
let tat; export function toast(chu, nut, lam) {
  const t = $('toast'); if (t.matches(':popover-open')) t.hidePopover(); (document.querySelector('dialog[open]') ?? document.body).append(t); t.innerHTML = `<span>${esc(chu)}</span>`;
  if (nut) { const b = Object.assign(document.createElement('button'), { className: 'link', textContent: nut, onclick: () => { t.hidePopover(); lam(); } }); b.style.cssText = 'color:#ffd9a8;margin-left:12px'; t.append(b); } t.showPopover(); clearTimeout(tat); tat = setTimeout(() => t.matches(':popover-open') && t.hidePopover(), 4500);
}
/** Hỏi dị ứng. Trả về danh sách đã chọn, hoặc undefined nếu khách đóng mà không chọn. */
export function hoiDiUng() {
  const h = $('hopDiUng'), co = may.diUng ?? []; $('dsDiUng').innerHTML = Object.entries(DI_UNG).map(([k, v]) => `<label><input type="checkbox" value="${k}"${co.includes(k) ? ' checked' : ''}><span>${v}</span></label>`).join('');
  const ds = () => [...$('dsDiUng').querySelectorAll(':checked')].map(i => i.value), xet = () => { $('luuDiUng').disabled = !ds().length; }; $('dsDiUng').onchange = xet; xet(); h.returnValue = ''; h.showModal();
  return new Promise(xong => { h.onclose = () => { if (h.returnValue === 'co') may.diUng = ds(); else if (h.returnValue === 'khong') may.diUng = []; luu(); xong(h.returnValue ? may.diUng : undefined); }; });
}
