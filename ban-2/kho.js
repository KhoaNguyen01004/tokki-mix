// Kho đơn hàng. Có máy chủ thì dùng Supabase; không vào được thì chạy tại chỗ trong trình duyệt này để buổi thuyết trình không đứt.
// Bản tại chỗ dùng chung logic.js, và các tab trên cùng máy vẫn thấy nhau qua localStorage.
import { QUAN } from './du-lieu.js';
import * as L from './logic.js';
import { chuan, daNho } from './mua.js';
const LOI = { khong_duoc: 'Bạn chưa có quyền quản lý. Nhập mã quản lý rồi thử lại.', ma_ngan: 'Mã mới cần ít nhất 8 ký tự.', thu_nhieu: 'Nhập sai nhiều lần quá. Chờ 10 phút rồi thử lại.', chua_vao: 'Chưa vào được phiên khách. Bạn tải lại trang nha.', quan_la: 'Không tìm thấy quán này.', tam_ngung: 'Quán đang tạm ngưng nhận đơn. Bạn quay lại sau ít phút nha.', dat_nhanh_qua: 'Bạn đặt hơi nhanh. Chờ vài phút rồi thử lại nha.', gio_trong: 'Giỏ đang trống.', sai_so_luong: 'Có phần ăn chọn sai số lượng. Bạn mở lại phần đó giúp mình.', mon_la: 'Thực đơn vừa đổi. Bạn mở lại phần ăn để chọn lại nha.', dinh_di_ung: 'Có phần ăn chứa chất bạn dị ứng. Đơn chưa được gửi.', thieu_lien_he: 'Bạn điền tên và số điện thoại 10 số nha.', kieu_la: 'Quán chỉ giao tận nơi, chưa nhận khách tới lấy.', thieu_dia_chi: 'Bạn chọn đường và nhập số nhà nha.', xa_qua: 'Chỗ này nằm ngoài TP.HCM, quán chưa giao tới được.', qua_nhieu: 'Một đơn nhận tối đa 100 phần. Bạn chia làm nhiều đơn, hoặc gọi quán để đặt trước nha.', khong_co_don: 'Không tìm thấy đơn này.', chuyen_sai: 'Đơn đã sang bước khác rồi.', chua_nhan: 'Bạn đánh giá được sau khi đã nhận món nha.', danh_gia_sai: 'Đánh giá chưa đủ. Bạn kiểm tra số sao và ảnh giúp mình nha.', sai_ma: 'Mã nhận hàng chưa đúng.' };
export const giaiThich = e => { const m = String(e?.message ?? e); if (m.startsWith('het_mon:')) return `${m.slice(8)} vừa hết. Bạn đổi món khác giúp mình nha.`; return LOI[m] ?? (/fetch|network|Failed/i.test(m) ? 'Mất kết nối. Giỏ của bạn vẫn còn, thử lại nha.' : 'Có lỗi khi gửi đơn. Bạn thử lại nha.'); };
const loi = m => { throw new Error(m); };

/* ---------- tại chỗ ---------- */
const KHOA = 'tokki2.don', doc = () => { try { return JSON.parse(localStorage[KHOA]) ?? []; } catch { return []; } }, ghi = d => { localStorage[KHOA] = JSON.stringify(d.slice(-60)); dispatchEvent(new Event('tokki-don')); };
const KHOA_DG = 'tokki2.danhgia', docDg = () => { try { return JSON.parse(localStorage[KHOA_DG]) ?? []; } catch { return []; } }, ghiDg = d => { localStorage[KHOA_DG] = JSON.stringify(d.slice(0, 12)); };
const sua = (id, f) => { const d = doc(), i = d.findIndex(x => x.id === id); if (i < 0) loi('khong_co_don'); d[i] = f(d[i]) ?? d[i]; d[i].cap_nhat = new Date().toISOString(); ghi(d); return d[i]; };
const sang = (r, den) => { r.trang_thai = den; r.nhat_ky.push({ trang_thai: den, luc: new Date().toISOString() }); if (den === 'hoan_tat' || den === 'da_huy') r.ghim = null; return r; };
const hoan = r => { const c = r.thanh_toan.reduce((s, t) => s + (t.ket_qua === 'thu' ? t.so_tien : t.ket_qua === 'hoan' ? -t.so_tien : 0), 0); if (c > 0) r.thanh_toan.push({ tinh_huong: 'huy_don', ket_qua: 'hoan', so_tien: c }); };
export const TaiCho = {
  ten: 'tai_cho', quan: async () => ({ ...QUAN, giao_dien: chuan(daNho()) }), laQuanLy: async () => true, luuGiaoDien: async c => { localStorage['tokki2.giaodien'] = JSON.stringify(chuan(c)); },
  ngheQuan(f) { addEventListener('storage', e => { if (e.key === 'tokki2.giaodien') f(daNho()); }); },
  async dat(p, q = QUAN) {
    const cu = doc().find(r => r.khoa === p.khoa); if (cu) return cu; if (!p.mon.length) loi('gio_trong');
    for (const i of p.mon) { const e = L.loi(q, i.pick); if (e.length) loi(e[0].ma ? `het_mon:${q.nguyen_lieu[i.pick.chon[e[0].buoc].find(m => m === e[0].ma)]?.ten ?? 'Một món'}` : e[0].chu.includes('thực đơn') ? 'mon_la' : 'sai_so_luong'); if (i.di_ung && L.xungDot(q, i.pick, i.di_ung).length) loi('dinh_di_ung'); if (!(i.sl >= 1 && i.sl <= 50)) loi('sai_so_luong'); } if (L.demPhan(p.mon) > L.TOI_DA_PHAN) loi('qua_nhieu');
    if (!p.ten?.trim() || !/^0\d{9}$/.test(p.sdt)) loi('thieu_lien_he'); if (p.kieu !== 'giao' && q.lay === false) loi('kieu_la'); if (p.kieu === 'giao' && !(p.dia_chi?.chu?.trim().length >= 5 && p.dia_chi.diem)) loi('thieu_dia_chi'); const t = L.tinhDon(q, p.mon, p.kieu, p.dia_chi?.diem); if (t.xa) loi('xa_qua');
    const nay = new Date(), r = { id: L.uuid(), khoa: p.khoa, so: doc().filter(d => new Date(d.tao_luc).toDateString() === nay.toDateString()).length + 1, quan_id: q.id, kieu: p.kieu, trang_thai: 'cho_tra', ...t, ten: p.ten.trim(), sdt: p.sdt, dia_chi: p.kieu === 'giao' ? p.dia_chi : null, ghim: p.ghim ?? null, di_ung: p.mon.some(i => i.di_ung) ? [...new Set(p.mon.flatMap(i => i.di_ung ?? []))] : null, ghi_chu: p.ghi_chu ?? '', tao_luc: nay.toISOString(), ma: String(Math.random() * 1e4 | 0).padStart(4, '0'), thanh_toan: [], nhat_ky: [{ trang_thai: 'cho_tra', luc: nay.toISOString() }],
      mon: p.mon.map(i => ({ mon: i.pick.mon, ten: L.monOf(q, i.pick.mon).ten, gia: L.giaMon(q, i.pick), sl: i.sl, cho: i.cho || null, phong: i.phong || null, di_ung: i.di_ung ?? null, cay: i.pick.cay, pick: i.pick, tp: L.thanhPhan(q, i.pick).map(x => ({ id: x.id, ten: x.ten, buoc: x.buoc, g: x.g, sl: x.sl, di: x.n.di })), bo: L.monOf(q, i.pick.mon).kem.filter(k => i.pick.bo.includes(k.id)).map(k => q.nguyen_lieu[k.id].ten) })) };
    ghi([...doc(), r]); return r;
  },
  async tra(id, th, khoa) {
    return sua(id, r => { if (r.trang_thai !== 'cho_tra') return r; const t = L.TINH_HUONG[th] ?? loi('mon_la'); if (!t.thu) { r.thanh_toan.push({ khoa, tinh_huong: th, ket_qua: 'loi', so_tien: r.tong }); return r; }
      r.thanh_toan.push({ khoa, tinh_huong: th, ket_qua: 'thu', so_tien: r.tong }); if (t.du) r.thanh_toan.push({ tinh_huong: th, ket_qua: 'thu', so_tien: r.tong }, { tinh_huong: th, ket_qua: 'hoan', so_tien: r.tong });
      const dem = d => d.mon.reduce((s, m) => s + m.sl, 0), cho = doc().filter(d => ['da_tra', 'dang_lam'].includes(d.trang_thai)).reduce((s, d) => s + dem(d), 0), [a, b] = L.duKien(QUAN, cho, dem(r), r.km, 0, L.phutLam(QUAN, r.mon.map(m => m.mon))), n = Date.now(); r.tra_luc = new Date(n).toISOString(); r.du_kien_tu = new Date(n + a * 6e4).toISOString(); r.du_kien_den = new Date(n + b * 6e4).toISOString(); return sang(r, 'da_tra'); });
  },
  async chuyen(id, den, ma, ly_do) { return sua(id, r => { if (r.trang_thai === den) return r; if (!L.duocChuyen(r.trang_thai, den, r.kieu)) loi('chuyen_sai'); if (den === 'hoan_tat' && ma !== r.ma) loi('sai_ma'); if (den === 'da_huy') { hoan(r); r.ly_do = ly_do ?? 'Khách hủy'; } return sang(r, den); }); },
  async lay(id) { return doc().find(r => r.id === id) ?? null; }, async cuaToi() { return doc().reverse(); },
  async danhGia() { return docDg().map(({ anh, ...d }) => ({ ...d, anh })); }, async anhDanhGia(id) { return docDg().find(d => d.id === id)?.anh; }, async daDanhGia() { return docDg().map(({ id, don_id, mon }) => ({ id, don_id, mon })); },
  async guiDanhGia(p) { const d = doc().find(r => r.id === p.don), x = d?.mon.find(y => y.mon === p.mon); if (!x || d.trang_thai !== 'hoan_tat') loi('chua_nhan'); if (!(p.sao >= 1 && p.sao <= 5)) loi('danh_gia_sai'); ghiDg([{ id: L.uuid(), don_id: p.don, mon: p.mon, sao: p.sao, hop: p.hop, gu: p.gu, chu: p.chu, ten: p.ten, anh: p.anh, pick: x.pick, luc: new Date().toISOString(), duyet: false }, ...docDg().filter(y => !(y.don_id === p.don && y.mon === p.mon))]); },
  async xoaDanhGia(id) { ghiDg(docDg().filter(d => d.id !== id)); },
  nghe(id, f) { const g = e => { if (e.type !== 'storage' || e.key === KHOA) f(); }; addEventListener('storage', g); addEventListener('tokki-don', g); return () => { removeEventListener('storage', g); removeEventListener('tokki-don', g); }; },
};

/* ---------- máy chủ ---------- */
const may = (db, uid) => { const goi = async (f, a) => { const { data, error } = await db.rpc(f, a); if (error) throw error; return data; }; const COT = '*, thanh_toan(tinh_huong, ket_qua, so_tien, luc), nhat_ky(trang_thai, luc)'; const mot = async q => { const { data, error } = await q; if (error) throw error; return data; }; return {
  ten: 'may_chu',
  async quan(id = 'tokki') { const r = await mot(db.from('quan').select('*').eq('id', id).single()), q = structuredClone(r.data); for (const k in q.nguyen_lieu) { const g = QUAN.nguyen_lieu[k]; Object.assign(q.nguyen_lieu[k], { look: g?.look, moi: g?.moi, uoc: g?.uoc, het: r.het.includes(k) }); } q.tam_ngung = r.tam_ngung; q.giao_dien = r.giao_dien; return q; }, // hình dạng 3D và lời mời nằm ở trình duyệt, máy chủ không cần biết
  dat: p => goi('dat_don', { p }), tra: (id, th, khoa) => goi('tra_tien_thu', { p_don: id, p_tinh_huong: th, p_khoa: khoa }), chuyen: (id, den, ma, ly_do) => goi('chuyen_don', { p_don: id, p_den: den, p_ma: ma ?? null, p_ly_do: ly_do ?? null }),
  async lay(id) { const [d, m] = await Promise.all([mot(db.from('don').select(COT).eq('id', id).maybeSingle()), mot(db.from('ma_nhan').select('ma').eq('don_id', id).maybeSingle())]); return d && { ...d, ma: m?.ma }; },
  /* quản lý: mã kiểm trên máy chủ, trình duyệt không giữ mã */
  async laQuanLy(q = 'tokki') { return (await mot(db.from('nhan_vien').select('vai').eq('quan_id', q).eq('vai', 'quan_ly'))).length > 0; }, vaoQuanLy: (ma, q = 'tokki') => goi('vao_quan_ly', { p_quan: q, p_ma: ma }), roiQuanLy: (q = 'tokki') => goi('roi_quan_ly', { p_quan: q }), doiMa: (ma, q = 'tokki') => goi('doi_ma_quan_ly', { p_quan: q, p_ma: ma }),
  luuGiaoDien: (c, q = 'tokki') => goi('dat_giao_dien', { p_quan: q, p: chuan(c) }),
  ngheQuan(f, q = 'tokki') { db.channel(`quan-${q}`).on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'quan', filter: `id=eq.${q}` }, e => f(e.new.giao_dien)).subscribe(); },
  vai: (v, q = 'tokki') => goi('vao_vai_thu', { p_quan: q, p_vai: v }),
  cuaToi: () => mot(db.from('don').select(COT).eq('user_id', uid).order('tao_luc', { ascending: false }).limit(20)),
  /** Chỉ bài đã duyệt và bài của mình. Phải lọc ở đây vì ở quán demo ai chạy thử đơn cũng có vai quán, đọc được cả bài chờ duyệt. */
  async danhGia() { const toi = (await goi('danh_gia_cua_toi')).map(r => r.id), q = db.from('danh_gia').select('id, mon, sao, hop, gu, chu, ten, co_anh, pick, duyet, luc').order('luc', { ascending: false }).limit(60); return mot(toi.length ? q.or(`duyet.eq.true,id.in.(${toi})`) : q.eq('duyet', true)); }, anhDanhGia: async id => (await mot(db.from('danh_gia').select('anh').eq('id', id).maybeSingle()))?.anh,
  daDanhGia: () => goi('danh_gia_cua_toi'), guiDanhGia: p => goi('gui_danh_gia', { p }), xoaDanhGia: id => goi('xoa_danh_gia', { p_id: id }),
  /** Nhận thay đổi tức thì; thêm nhịp hỏi lại 8 giây phòng khi kết nối tức thì bị chặn. */
  nghe(id, f) { const c = db.channel(`don-${id}`).on('postgres_changes', { event: '*', schema: 'public', table: 'don', filter: `id=eq.${id}` }, f).subscribe(), t = setInterval(() => document.hidden || f(), 8000); return () => { clearInterval(t); db.removeChannel(c); }; },
}; };
/** Chọn kho: thử vào phiên khách ẩn danh; không được thì chạy tại chỗ. ?tai-cho=1 để ép chạy tại chỗ. */
export async function moKho() {
  if (new URLSearchParams(location.search).has('tai-cho')) return TaiCho;
  try {
    const { db } = await import('./account.js'), het = new Promise((_, x) => setTimeout(() => x(new Error('qua lau')), 6000));
    return await Promise.race([het, (async () => { let { data: { session } } = await db.auth.getSession(); if (!session) { const { data, error } = await db.auth.signInAnonymously(); if (error) throw error; session = data.session; } const k = may(db, session.user.id); await k.quan(); return k; })()]);
  } catch (e) { console.warn('Chạy tại chỗ:', e.message); return TaiCho; }
}
