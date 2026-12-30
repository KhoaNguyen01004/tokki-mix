import assert from 'node:assert/strict';
import { QUAN as Q, DI_UNG } from './du-lieu.js';
import * as L from './logic.js';
const goi = id => { const m = L.monOf(Q, id); return { mon: id, chon: structuredClone(m.goi_y), bo: [], cay: 1 }; }, com = goi('com');

// giá và giá vốn khớp bảng của khách (ảnh 2)
assert.equal(L.giaMon(Q, com), 54000); assert.equal(L.vonMon(Q, com), 34875);
for (const [d, gia, von] of [['heo', 41000, 26955], ['ga', 38000, 24675], ['tom', 50000, 32475], ['dauhu', 32000, 21075]]) { const p = structuredClone(com); p.chon.dam = [d]; assert.equal(L.giaMon(Q, p), gia); assert.equal(L.vonMon(Q, p), von, d); }
{ const p = goi('mi'); p.chon.dam = ['bo']; p.chon.rau = ['carot', 'dualeo', 'bapcai', 'kimchi']; assert.equal(L.giaMon(Q, p), 73000); assert.equal(L.vonMon(Q, p), 47250); }
assert.equal(L.giaMon(Q, { ...com, chon: { ...com.chon, them: ['phomai', 'bap'] } }), 62000);
// nhiều món chính: cộng dồn, tối đa 3
{ const p = { ...com, chon: { ...com.chon, dam: ['bo', 'tom'] } }; assert.equal(L.giaMon(Q, p), 74000); assert.deepEqual(L.loi(Q, p), []); assert.equal(L.tenPhan(Q, p), 'Cơm trộn thịt bò, tôm'); assert(L.loi(Q, { ...com, chon: { ...com.chon, dam: ['bo', 'tom', 'ga', 'heo'] } }).length); }
assert.equal(L.giaTu(L.monOf(Q, 'com')), 32000); assert.equal(L.giaTu(L.monOf(Q, 'mi')), 60000);

// số lượng mỗi quầy, món lạ, món hết
assert.deepEqual(L.loi(Q, com), []); assert.equal(L.loi(Q, { ...com, chon: { ...com.chon, dam: [] } })[0].buoc, 'dam');
assert.equal(L.loi(Q, { ...com, chon: { ...com.chon, rau: ['carot', 'dualeo', 'boxoi', 'giado', 'bapcai', 'kimchi'] } }).length, 1); assert(L.loi(Q, { ...com, chon: { ...com.chon, dam: ['vang'] } }).length); assert(L.loi(Q, { ...com, chon: { ...com.chon, la: ['bo'] } }).length); assert(L.loi(Q, { mon: 'kimbap', chon: {} }).length);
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
assert.deepEqual(L.phiShip(Q, Q.vi_tri), { km: 0, phi: 15000 }); assert.equal(L.phiShip(Q, [10.6, 106.4]), null); { const s = L.phiShip(Q, [Q.vi_tri[0] + .02, Q.vi_tri[1]]); assert(s.km > 3 && s.km < 3.3 && s.phi === 21000, JSON.stringify(s)); }
assert(L.duKien(Q, 9, 1)[0] > L.duKien(Q, 0, 1)[0]); assert.equal(L.duKien(Q, 0, 1)[0] % 5, 0);
{ const t = L.tinhDon(Q, [{ pick: com, sl: 2 }], 'giao', Q.vi_tri); assert.deepEqual([t.tien, t.ship, t.tong, t.xa], [108000, 15000, 123000, false]); assert.equal(L.tinhDon(Q, [{ pick: com, sl: 1 }], 'lay').ship, 0); assert(L.tinhDon(Q, [{ pick: com, sl: 1 }], 'giao', [10.6, 106.4]).xa); }
// trạng thái
assert(L.duocChuyen('cho_tra', 'da_tra', 'giao')); assert(!L.duocChuyen('cho_tra', 'dang_lam', 'giao'), 'chưa trả tiền thì bếp không được làm'); assert(!L.duocChuyen('xong', 'hoan_tat', 'giao')); assert(L.duocChuyen('xong', 'hoan_tat', 'lay')); assert(!L.duocChuyen('hoan_tat', 'da_huy', 'giao')); assert(!L.duocChuyen('dang_giao', 'da_huy', 'giao'));
assert.equal(L.boDau('Đường Nguyễn Trãi'), 'duong nguyen trai');
{ const cu = crypto.randomUUID; Object.defineProperty(crypto, 'randomUUID', { value: undefined, configurable: true }); const a = L.uuid(), b = L.uuid(); Object.defineProperty(crypto, 'randomUUID', { value: cu, configurable: true }); assert.match(a, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/); assert.notEqual(a, b); }
console.log('OK');
