import assert from 'node:assert/strict';
import { QUAN as Q, DI_UNG } from './du-lieu.js';
import * as L from './logic.js';
const goi = id => { const m = L.monOf(Q, id); return { mon: id, chon: structuredClone(m.goi_y), bo: [], cay: 1 }; }, com = goi('com');

// giá và giá vốn khớp bảng của khách (ảnh 2)
assert.equal(L.giaMon(Q, com), 54000); assert.equal(L.vonMon(Q, com), 34875);
for (const [d, gia, von] of [['heo', 41000, 26955], ['ga', 38000, 24675], ['tom', 50000, 32475], ['dauhu', 32000, 21075]]) { const p = structuredClone(com); p.chon.dam = [d]; assert.equal(L.giaMon(Q, p), gia); assert.equal(L.vonMon(Q, p), von, d); }
{ const p = goi('mi'); p.chon.dam = ['bo']; p.chon.rau = ['carot', 'dualeo', 'bapcai', 'kimchi']; assert.equal(L.giaMon(Q, p), 73000); assert.equal(L.vonMon(Q, p), 47250); }
for (const [d, gia, von] of [['bo', 43000, 27980], ['heo', 35000, 22700], ['ga', 33000, 21180], ['thanhcua', 34000, 22380], ['cangu', 40000, 25980]]) { const p = goi('kimbap'); p.chon.dam = [d]; assert.equal(L.giaMon(Q, p), gia); assert.equal(L.vonMon(Q, p), von, d); assert.deepEqual(L.loi(Q, p), []); }
assert.equal(L.giaMon(Q, { ...com, chon: { ...com.chon, them: ['phomai', 'bap'] } }), 62000);
// nhiều món chính: cộng dồn, tối đa 3
{ const p = { ...com, chon: { ...com.chon, dam: ['bo', 'tom'] } }; assert.equal(L.giaMon(Q, p), 74000); assert.deepEqual(L.loi(Q, p), []); assert.equal(L.tenPhan(Q, p), 'Cơm trộn thịt bò, tôm'); assert(L.loi(Q, { ...com, chon: { ...com.chon, dam: ['bo', 'tom', 'ga', 'heo'] } }).length); }
assert.equal(L.giaTu(L.monOf(Q, 'com')), 32000); assert.equal(L.giaTu(L.monOf(Q, 'mi')), 60000);

// số lượng mỗi quầy, món lạ, món hết
assert.deepEqual(L.loi(Q, com), []); assert.equal(L.loi(Q, { ...com, chon: { ...com.chon, dam: [] } })[0].buoc, 'dam');
assert.equal(L.loi(Q, { ...com, chon: { ...com.chon, rau: ['carot', 'dualeo', 'boxoi', 'giado', 'bapcai', 'kimchi'] } }).length, 1); assert(L.loi(Q, { ...com, chon: { ...com.chon, dam: ['vang'] } }).length); assert(L.loi(Q, { ...com, chon: { ...com.chon, la: ['bo'] } }).length); assert(L.loi(Q, { mon: 'kimbap', chon: {} }).length); assert(L.loi(Q, { mon: 'pho', chon: {} }).length);
{ const q = structuredClone(Q); q.nguyen_lieu.bo.het = true; assert.match(L.loi(q, com)[0].chu, /vừa hết/); q.nguyen_lieu.bo.het = false; q.nguyen_lieu.bo.di = null; assert(L.loi(q, com).length, 'chưa khai dị ứng thì không bán'); assert(L.dinh(q.nguyen_lieu.bo, ['me']).length, 'chưa khai thì coi như dính'); }

// mọi nguyên liệu trong thực đơn đều có thật, đã khai dị ứng bằng mã hợp lệ
for (const m of Q.mon) for (const o of [...m.buoc.flatMap(b => b.chon), ...m.kem]) { const n = Q.nguyen_lieu[o.id]; assert(n, o.id); assert(Array.isArray(n.di) && n.di.every(d => DI_UNG[d]), o.id); assert(n.khongAn || (n.dd?.length === 4 && o.g > 0), `${o.id} thiếu dinh dưỡng`); }
// dị ứng: chỉ lấy món không bị khóa + tự bỏ phần bếp cho thì không bao giờ còn sót chất đó
for (const d of Object.keys(DI_UNG)) for (const m of Q.mon.filter(x => !x.sap_co)) {
  const chan = L.chanMon(Q, m, [d]); if (chan) { assert(chan.dinh.includes(d)); continue; }
  const chon = Object.fromEntries(m.buoc.map(b => [b.id, b.chon.filter(o => !L.dinh(Q.nguyen_lieu[o.id], [d]).length).slice(0, b.nhieu).map(L.maOf)])), p = L.tuBo(Q, { mon: m.id, chon, bo: [], cay: 0 }, [d]);
  assert.deepEqual(L.loi(Q, p), []); assert.deepEqual(L.xungDot(Q, p, [d]), [], `${m.id} còn ${d}`); assert(!L.chatTrong(Q, p).includes(d));
}
assert(L.chanMon(Q, L.monOf(Q, 'mi'), ['gluten']), 'dị ứng lúa mì thì không đặt được mì trộn'); assert.equal(L.chanMon(Q, L.monOf(Q, 'com'), ['gluten']), null);
assert(L.xungDot(Q, com, ['me']).some(p => p.id === 'daume'), 'dầu mè bếp tự cho cũng phải bị phát hiện'); assert.deepEqual(L.tuBo(Q, com, ['me']).bo.sort(), ['daume', 'me']);

// kcal: gạo tính theo cân sống
const cao = L.dinhDuong(Q, { ...com, chon: { ...com.chon, nen: ['com'] } }).kcal, nua = L.dinhDuong(Q, { ...com, chon: { ...com.chon, nen: ['nuacom'] } }).kcal; assert(Math.abs(cao - nua - 179) <= 10); assert(cao > 500 && cao < 800, `kcal ${cao}`); assert.equal(cao % 10, 0);

// phí ship, giờ tới
assert.deepEqual(L.phiShip(Q, Q.vi_tri), { km: 0, phi: 15000, mot: 15000, xe: 1 }); assert.equal(L.phiShip(Q, [12.2, 109.1]), null); for (const p of [[10.9732, 106.4933], [10.4114, 106.9547], [10.346, 107.0843], [10.98, 106.65]]) assert(L.phiShip(Q, p), 'Củ Chi, Cần Giờ, Vũng Tàu, Thủ Dầu Một đều giao được');
// thêm xe thì thêm phí: 10 phần một xe, 11 phần hai xe
assert.deepEqual([1, 10, 11, 20, 21, 100].map(n => L.phiShip(Q, Q.vi_tri, n).phi), [15000, 15000, 30000, 30000, 45000, 150000]); { const s = L.phiShip(Q, [Q.vi_tri[0] + .02, Q.vi_tri[1]]); assert(s.km > 3 && s.km < 3.3 && s.phi === 21000, JSON.stringify(s)); }
assert(L.duKien(Q, 9, 1)[0] > L.duKien(Q, 0, 1)[0]); assert.equal(L.duKien(Q, 0, 1)[0] % 5, 0);
{ const t = L.tinhDon(Q, [{ pick: com, sl: 2 }], 'giao', Q.vi_tri); assert.deepEqual([t.tien, t.ship, t.tong, t.xa], [108000, 15000, 123000, false]); assert.equal(L.tinhDon(Q, [{ pick: com, sl: 1 }], 'lay').ship, 0); assert(L.tinhDon(Q, [{ pick: com, sl: 1 }], 'giao', [12.2, 109.1]).xa); }
// trạng thái
assert(L.duocChuyen('cho_tra', 'da_tra', 'giao')); assert(!L.duocChuyen('cho_tra', 'dang_lam', 'giao'), 'chưa trả tiền thì bếp không được làm'); assert(!L.duocChuyen('xong', 'hoan_tat', 'giao')); assert(L.duocChuyen('xong', 'hoan_tat', 'lay')); assert(!L.duocChuyen('hoan_tat', 'da_huy', 'giao')); assert(!L.duocChuyen('dang_giao', 'da_huy', 'giao'));
assert.equal(L.boDau('Đường Nguyễn Trãi'), 'duong nguyen trai');
{ const cu = crypto.randomUUID; Object.defineProperty(crypto, 'randomUUID', { value: undefined, configurable: true }); const a = L.uuid(), b = L.uuid(); Object.defineProperty(crypto, 'randomUUID', { value: cu, configurable: true }); assert.match(a, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/); assert.notEqual(a, b); }
// đơn nhóm chạy tại chỗ: dị ứng tính riêng từng người, 100 phần là tối đa
{ const kho = {}; globalThis.localStorage = kho; globalThis.dispatchEvent = () => {}; const { TaiCho } = await import('./kho.js'), p = m => ({ khoa: L.uuid(), kieu: 'giao', mon: m, ten: 'An', sdt: '0900000000', dia_chi: { chu: '12 Đường mẫu', diem: Q.vi_tri } }), an = { pick: com, sl: 11, cho: 'An', phong: 'Kế toán' };
  const d = await TaiCho.dat(p([an, { pick: L.tuBo(Q, com, ['trung']), sl: 1, cho: 'Hà', di_ung: ['trung'] }])); assert.equal(d.ship, 30000); assert.deepEqual(d.di_ung, ['trung']); assert.equal(d.mon[1].cho, 'Hà'); assert.equal(d.mon[0].di_ung, null);
  await assert.rejects(TaiCho.dat(p([an, { pick: com, sl: 1, di_ung: ['me'] }])), /dinh_di_ung/); await assert.rejects(TaiCho.dat(p([{ pick: com, sl: 50 }, { pick: com, sl: 50 }, { pick: com, sl: 1 }])), /qua_nhieu/); }
// đường đi: giải nén đúng, xe đi hết đường, không lùi, không nhảy
{ const B = await import('./bando.js'); assert.deepEqual(B.giaiNen('_p~iF~ps|U_ulLnnqC_mqNvxq`@', 1e5), [[-120.2, 38.5], [-120.95, 40.7], [-126.453, 43.252]]);
  const t = B.duongDi([[106.7, 10.8], [106.71, 10.8], [106.71, 10.82], [106.72, 10.82]], [{ tu: 0, den: 1, giay: 100, ten: 'A' }, { tu: 1, den: 3, giay: 300, ten: 'B' }]); assert.equal(Math.round(t.giay), 400); assert(Math.abs(t.km - 4.41) < .03, t.km); let di = -1; for (let g = 0; g <= 400; g += 5) { const v = B.choXe(t, g); assert(v.di >= di && v.di - di < 1.01 + (di < 0)); di = v.di; }
  assert.deepEqual(B.choXe(t, -50).toa, [106.7, 10.8]); assert.deepEqual(B.choXe(t, 9e9).toa, [106.72, 10.82]); assert.equal(B.choXe(t, 9e9).conKm, 0); assert.equal(B.choXe(t, 50).ten, 'A'); assert.equal(B.choXe(t, 200).ten, 'B'); for (const giay of [60, 1400, 13000]) { const s = giay / B.tocDo({ giay }); assert(s >= 25 && s <= 75); } }
// địa chỉ: tìm không dấu, kèm phường; GPS chỉ ra điểm trên đường
{ const D = await import('./diachi.js'), fs = await import('fs'), ds = D.moGoi(JSON.parse(fs.readFileSync(new URL('./assets/duong/tokki.json', import.meta.url)))); assert(ds.length > 30000); assert.equal(D.timDuong(ds, 'nguyen trai ben thanh')[0].khu, 'phường Bến Thành'); assert.equal(D.timDuong(ds, 'Đường Xuân Thủy')[0].khu, 'phường An Khánh'); assert.equal(D.timDuong(ds, 'zzzz').length, 0);
  for (const cho of [[10.7721, 106.6983], [10.9732, 106.4933], [10.3395, 107.0935], [10.9805, 106.6519], [10.4114, 106.9547]]) { const r = D.ganNhat(ds, cho); assert(r[0].m < 500 && L.phiShip(Q, r[0].diem), String(cho)); assert.notDeepEqual(r[0].diem, cho); } assert.equal(D.ganNhat(ds, [21.03, 105.85]).length, 0); }
// đánh giá mẫu: phần nào cũng phối lại được, có nhãn mẫu, ảnh có thật, đủ khen chê
{ const { MAU, BAN_CHAY, GU } = await import('./danh-gia-mau.js'), fs = await import('fs'); assert(MAU.length >= 30); assert.equal(new Set(MAU.map(d => d.chu)).size, MAU.length, 'đánh giá trùng lời'); for (const m of Q.mon) assert(MAU.filter(d => d.mon === m.id).length >= 10, `${m.id} ít đánh giá`); for (const d of [...MAU, ...BAN_CHAY]) assert.deepEqual(L.loi(Q, d.pick), [], d.ten); for (const d of MAU) { assert(d.mau && d.sao >= 1 && d.sao <= 5 && d.gu.every(g => GU[g]) && d.chu.length <= 400, d.ten); if (d.anh) assert(fs.existsSync(new URL('./' + d.anh, import.meta.url)), d.anh); } for (const m of Q.mon.filter(x => !x.sap_co)) assert(MAU.some(d => d.mon === m.id && d.sao <= 3) && (m.nhom || MAU.some(d => d.mon === m.id && d.anh)), m.id); }
// gà, canh, nước: giá bán khớp bảng của khách (ảnh 3); vốn khớp ở những món mà bảng cộng đúng
{ const p = (mon, chon) => ({ mon, chon, bo: [], cay: 0 }), gia = (mon, buoc, bang) => { for (const [ma, g] of Object.entries(bang)) { const x = p(mon, { [buoc]: ma === '-' ? [] : [ma] }); assert.equal(L.giaMon(Q, x), g * 1000, `${mon} ${ma}`); assert.deepEqual(L.loi(Q, x), [], `${mon} ${ma}`); } };
  gia('gavien', 'sot', { '-': 35, sotcay: 39, sotmatong: 39, sotbbq: 39, sotphomaiga: 42 }); gia('gamieng', 'sot', { '-': 39, sotcay: 45, sotmatong: 45, sotphomaiga: 49 }); gia('galac', 'bot', { botphomai: 32, botrongbien: 29, bottrungmuoi: 35 });
  gia('canhrong', 'dam', { '-': 18, trungcanh: 22, heobam: 29, bo: 25, tom: 25, thapcam: 29 }); gia('canhkimchi', 'dam', { '-': 22, bachi: 25, bo: 29, xucxich: 27, thapcam: 35 }); assert.equal(L.giaMon(Q, p('canhkimchi', { them: ['phomai'] })), 27000);
  gia('tra', 'dam', { tradao: 20, travai: 20, tradau: 20, trachanhday: 20, tratac: 18, tracamsa: 20, tradautam: 20, trakiwi: 22 }); gia('soda', 'dam', { sodadau: 22, sodavietquat: 22, sodadao: 22, sodatao: 20, sodachanh: 20, sodavai: 22, sodakiwi: 24 });
  gia('trasua', 'dam', { trasuatt: 25, trasuamatcha: 27, trasuasocola: 27, trasuakhoaimon: 27, trasuadau: 27, trasuacaramel: 27 }); gia('nuochan', 'dam', { nuocgao: 25, suachuoi: 25, traluamach: 15, nuocmo: 22, traque: 22, suadau: 27, nuocchanh: 18 });
  assert.equal(L.vonMon(Q, p('gamieng', {})), 25120); assert.equal(L.vonMon(Q, p('galac', {})), 17000); assert.equal(L.vonMon(Q, p('canhrong', {})), 10370); assert.equal(L.vonMon(Q, p('tra', { dam: ['tradao'] })), 7500);
  assert(L.loi(Q, p('galac', {})).length, 'gà lắc phải có bột'); assert(L.loi(Q, p('tra', {})).length); assert(L.loi(Q, p('tra', { dam: ['tradao', 'travai'] })).length);
  // tên món và độ cay
  assert.equal(L.tenPhan(Q, p('gavien', { sot: ['sotcay'] })), 'Gà popcorn sốt cay Hàn Quốc'); assert.equal(L.tenPhan(Q, p('gavien', { sot: [] })), 'Gà popcorn truyền thống'); assert.equal(L.tenPhan(Q, p('tra', { dam: ['tradao'] })), 'Trà đào'); assert.equal(L.tenPhan(Q, p('canhrong', { dam: ['bo', 'tom'] })), 'Canh rong biển thịt bò, tôm');
  assert.equal(L.chuCay(Q, p('tra', { dam: ['tradao'] })), ''); assert.equal(L.chuCay(Q, { ...p('gavien', { sot: ['sotcay'] }), cay: 3 }), 'Cay nồng'); assert.equal(L.chuCay(Q, p('gavien', { sot: ['sotmatong'] })), ''); assert.equal(L.chuCay(Q, com), 'Cay nhẹ');
  // món gộp phải khai đủ chất gây dị ứng của từng món bên trong, và tra được hình của chúng
  for (const [id, n] of Object.entries(Q.nguyen_lieu)) for (const k of n.look?.gom ?? []) { assert(Q.nguyen_lieu[k].look, k); for (const d of Q.nguyen_lieu[k].di) assert(n.di.includes(d), `${id} thiếu ${d}`); }
  // mỗi quầy bày tối đa 8 khay; món nào cũng thuộc một nhóm trên trang đầu và có ảnh thẻ
  const { NHOM } = await import('./du-lieu.js'), fs = await import('fs'), anh = id => assert(fs.existsSync(new URL(`./assets/img/mon/${id}.webp`, import.meta.url)), `thiếu ảnh ${id}`); for (const m of Q.mon) { assert(NHOM[m.nhom ?? 'chinh'], m.id); anh(`mon-${m.id}`); for (const b of m.buoc) { assert(b.chon.length <= 8, `${m.id} ${b.id}`); for (const o of b.chon) anh(o.id); } } }
console.log('OK');
