// Luật của quán: giá, thành phần, dị ứng, kcal, phí ship, trạng thái đơn. Không đụng giao diện. Kiểm tra: node test.mjs
// Máy chủ (supabase/schema.sql) tính lại y hệt; trình duyệt chỉ dùng để hiển thị trước.
import { DI_UNG } from './du-lieu.js';
export const maOf = o => o.ma ?? o.id;
export const monOf = (quan, id) => quan.mon.find(m => m.id === id && !m.sap_co);
const lam1000 = n => Math.round(n / 1000) * 1000;

/** pick = { mon, chon: { buoc: [ma] }, bo: [id], cay } -> danh sách thành phần thật sự có trong phần ăn, kể cả phần bếp tự cho. */
export function thanhPhan(quan, pick) {
  const mon = monOf(quan, pick.mon), out = [];
  for (const b of mon.buoc) for (const ma of pick.chon[b.id] ?? []) { const o = b.chon.find(c => maOf(c) === ma), n = o && quan.nguyen_lieu[o.id]; if (n) out.push({ id: o.id, ma, buoc: b.id, ten: o.ten ?? n.ten, g: o.g, sl: o.sl, gia: o.gia ?? 0, n }); }
  for (const k of mon.kem) if (!(k.bo_duoc && pick.bo?.includes(k.id))) out.push({ id: k.id, ma: k.id, buoc: 'kem', ten: quan.nguyen_lieu[k.id].ten, g: k.g, sl: k.sl, gia: 0, bo_duoc: k.bo_duoc, n: quan.nguyen_lieu[k.id] });
  return out;
}
export const giaMon = (quan, pick) => thanhPhan(quan, pick).reduce((s, p) => s + p.gia, monOf(quan, pick.mon).gia ?? 0);
export const vonMon = (quan, pick) => Math.round(thanhPhan(quan, pick).reduce((s, p) => s + (p.n.donvi ? p.n.von * (p.sl ?? 1) : p.n.von * p.g / 1000), 0));
/** Giá thấp nhất mua được: giá nền cộng lựa chọn rẻ nhất ở mỗi quầy bắt buộc. */
export const giaTu = mon => mon.buoc.filter(b => b.it).reduce((s, b) => s + Math.min(...b.chon.map(o => o.gia ?? 0)), mon.gia ?? 0);

/** Lỗi khiến phần ăn chưa bán được; mảng rỗng là hợp lệ. */
export function loi(quan, pick) {
  const mon = monOf(quan, pick.mon), e = []; if (!mon) return [{ buoc: null, chu: 'Món này chưa bán.' }];
  for (const b of mon.buoc) {
    const c = pick.chon[b.id] ?? []; if (new Set(c).size !== c.length) e.push({ buoc: b.id, chu: 'Một món bị chọn hai lần.' });
    if (c.length < b.it) e.push({ buoc: b.id, chu: `Bạn chưa chọn ${b.ten.toLowerCase()}.` }); if (c.length > b.nhieu) e.push({ buoc: b.id, chu: `Chỉ chọn tối đa ${b.nhieu} loại ${b.ten.toLowerCase()}.` });
    for (const ma of c) { const o = b.chon.find(x => maOf(x) === ma); if (!o) e.push({ buoc: b.id, chu: 'Có món không nằm trong thực đơn.' }); else if (!banDuoc(quan, o.id)) e.push({ buoc: b.id, ma, chu: `${quan.nguyen_lieu[o.id].ten} vừa hết.` }); }
  }
  for (const id of Object.keys(pick.chon)) if (!mon.buoc.some(b => b.id === id)) e.push({ buoc: null, chu: 'Có bước không nằm trong thực đơn.' });
  for (const k of mon.kem) if (!k.bo_duoc && !banDuoc(quan, k.id)) e.push({ buoc: null, chu: `${quan.nguyen_lieu[k.id].ten} vừa hết.` });
  return e;
}
/** Chưa khai chất gây dị ứng (di = null) thì không được bán. */
export const banDuoc = (quan, id) => { const n = quan.nguyen_lieu[id]; return !!n && Array.isArray(n.di) && !n.het; };

/* ---------- dị ứng ---------- */
export const dinh = (n, diUng) => (n?.di ?? Object.keys(DI_UNG)).filter(d => diUng.includes(d));
/** Các thành phần đang có mà người ăn dị ứng. */
export const xungDot = (quan, pick, diUng) => thanhPhan(quan, pick).map(p => ({ ...p, dinh: dinh(p.n, diUng) })).filter(p => p.dinh.length);
/** Phần bếp tự cho mà dính dị ứng thì tự bỏ ra nếu bỏ được. */
export function tuBo(quan, pick, diUng) { const mon = monOf(quan, pick.mon), them = mon.kem.filter(k => k.bo_duoc && dinh(quan.nguyen_lieu[k.id], diUng).length).map(k => k.id); return { ...pick, bo: [...new Set([...(pick.bo ?? []), ...them])] }; }
/** Sửa một phần có sẵn (combo, set) cho vừa người ăn: bỏ món hết hoặc dính dị ứng, quầy bắt buộc mà trống thì lấy món đầu tiên còn dùng được. doi: tên những thứ đã bỏ. */
export function vuaNguoi(quan, pick, diUng) {
  const mon = monOf(quan, pick.mon), ok = o => banDuoc(quan, o.id) && !dinh(quan.nguyen_lieu[o.id], diUng).length, chon = {}, doi = [];
  for (const b of mon.buoc) { chon[b.id] = (pick.chon[b.id] ?? []).filter(ma => { const o = b.chon.find(x => maOf(x) === ma); if (o && ok(o)) return true; if (o) doi.push(o.ten ?? quan.nguyen_lieu[o.id].ten); return false; }); if (chon[b.id].length < b.it) { const o = b.chon.find(x => ok(x) && !chon[b.id].includes(maOf(x))); if (o) chon[b.id].push(maOf(o)); } }
  const moi = tuBo(quan, { ...pick, chon }, diUng); return { pick: moi, doi: [...doi, ...moi.bo.filter(x => !pick.bo?.includes(x)).map(x => quan.nguyen_lieu[x].ten)] };
}
/** Món không thể làm cho người dị ứng này: trả về lý do, hoặc null nếu làm được. */
export function chanMon(quan, mon, diUng) {
  for (const k of mon.kem) { const d = dinh(quan.nguyen_lieu[k.id], diUng); if (!k.bo_duoc && d.length) return { ten: quan.nguyen_lieu[k.id].ten, dinh: d }; }
  for (const b of mon.buoc) if (b.it && !b.chon.some(o => !dinh(quan.nguyen_lieu[o.id], diUng).length)) return { ten: b.ten, dinh: [...new Set(b.chon.flatMap(o => dinh(quan.nguyen_lieu[o.id], diUng)))] };
  return null;
}
export const chatTrong = (quan, pick) => [...new Set(thanhPhan(quan, pick).flatMap(p => p.n.di ?? []))];
export const chay = (quan, pick) => thanhPhan(quan, pick).every(p => p.n.chay || p.n.khongAn || p.id === 'trung' || p.id === 'trungcuon');

/** Ước tính dinh dưỡng, làm tròn: kcal tới 10, còn lại tới gam. */
export function dinhDuong(quan, pick) { const t = [0, 0, 0, 0]; for (const p of thanhPhan(quan, pick)) if (p.n.dd && p.g) p.n.dd.forEach((v, i) => { t[i] += v * p.g / 100; }); return { kcal: Math.round(t[0] / 10) * 10, dam: Math.round(t[1]), bot: Math.round(t[2]), beo: Math.round(t[3]) }; }

/* ---------- giao hàng ---------- */
export function km([a, b], [c, d]) { const R = 6371, r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); }
export const TOI_DA_PHAN = 100; // một đơn
export const demPhan = items => items.reduce((s, i) => s + i.sl, 0), soXe = (quan, phan) => Math.ceil(phan / (quan.ship.moiXe ?? 10));
/** Phí ship theo đường chim bay x hệ số, nhân số xe; null khi quá xa. mot: phí của một xe. */
export function phiShip(quan, diem, phan = 1) { const s = quan.ship, d = km(quan.vi_tri, diem) * s.heSo, xe = soXe(quan, phan), mot = lam1000(s.dau + Math.max(0, d - s.kmDau) * s.moiKm); return d > s.toiDa ? null : { km: Math.round(d * 10) / 10, phi: mot * xe, mot, xe }; }
/** Phút làm của một đơn: theo món lâu nhất. ids: mã các món trong đơn. */
export const phutLam = (quan, ids) => Math.max(0, ...ids.map(id => monOf(quan, id)?.phut ?? 0)) || quan.lam.phut;
/** Khoảng phút dự kiến: chờ bếp + làm + chạy xe 20 km/giờ, chừa 10 phút dao động. */
export function duKien(quan, dangCho, soPhan, quangDuong = 0, ban = 0, phut = quan.lam.phut) { const { song_song } = quan.lam, t = Math.ceil((dangCho + soPhan) / song_song) * phut + quangDuong / 20 * 60 + ban, a = Math.max(10, Math.round(t / 5) * 5); return [a, a + 10]; }
/** Quán có đang mở cửa không, theo giờ Việt Nam. */
export const dangMo = (quan, luc = new Date()) => { if (!quan.gio) return true; const g = luc.toLocaleTimeString('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' }); return g >= quan.gio[0] && g < quan.gio[1]; };

/* ---------- đơn ---------- */
export const TRANG_THAI = { cho_tra: 'Chờ thanh toán', da_tra: 'Đã trả, chờ bếp nhận', dang_lam: 'Bếp đang làm', xong: 'Đã đóng gói', dang_giao: 'Đang giao', hoan_tat: 'Hoàn tất', da_huy: 'Đã hủy' };
const DI = { cho_tra: ['da_tra', 'da_huy'], da_tra: ['dang_lam', 'da_huy'], dang_lam: ['xong', 'da_huy'], xong: ['dang_giao', 'hoan_tat'], dang_giao: ['hoan_tat'], hoan_tat: [], da_huy: [] };
export const duocChuyen = (tu, den, kieu) => DI[tu]?.includes(den) && !(tu === 'xong' && (kieu === 'giao' ? den === 'hoan_tat' : den === 'dang_giao'));
export const cacBuoc = kieu => ['da_tra', 'dang_lam', 'xong', ...(kieu === 'giao' ? ['dang_giao'] : []), 'hoan_tat'];

/** Các tình huống thanh toán giả lập. `thu` = tiền có vào quán hay không. */
export const TINH_HUONG = {
  thanh_cong: { ten: 'Trả thành công', thu: true }, khong_du: { ten: 'Không đủ số dư', loi: 'Tài khoản không đủ số dư. Giỏ của bạn vẫn còn nguyên.' }, tu_choi: { ten: 'Ngân hàng từ chối', loi: 'Ngân hàng từ chối giao dịch. Bạn thử lại hoặc đổi cách trả nha.' },
  het_han: { ten: 'Mã QR hết hạn', loi: 'Mã QR đã hết hạn. Bấm tạo mã mới để trả tiếp.' }, rot_mang: { ten: 'Trả xong thì rớt mạng', thu: true, mat_mang: true }, hai_lan: { ten: 'Lỡ trả hai lần', thu: true, du: true },
};
/** Tính cả giỏ. items: [{ pick, sl }] */
export function tinhDon(quan, items, kieu, diem) {
  const tien = items.reduce((s, i) => s + giaMon(quan, i.pick) * i.sl, 0), s = kieu === 'giao' && diem ? phiShip(quan, diem, demPhan(items)) : null;
  return { tien, ship: s?.phi ?? 0, km: s?.km ?? 0, tong: tien + (s?.phi ?? 0), xa: kieu === 'giao' && !!diem && !s };
}
/** Tên ngắn cho phần ăn: "Cơm trộn thịt bò, tôm". */
export const tenPhan = (quan, pick) => { return [monOf(quan, pick.mon).ten, (pick.chon.dam ?? []).map(d => quan.nguyen_lieu[d].ten.toLowerCase()).join(', ')].filter(Boolean).join(' '); };
export const boDau = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
/** Mã ngẫu nhiên. crypto.randomUUID chỉ có trên https và localhost, còn mở qua địa chỉ Wi-Fi thì phải tự ghép. */
export const uuid = () => crypto.randomUUID?.() ?? '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
