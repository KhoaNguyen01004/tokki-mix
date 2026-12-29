import assert from 'node:assert/strict';
import * as L from './logic.js';

// xoay chữ L theo chiều kim đồng hồ
assert.deepEqual(L.shapeOf('bo', 1).cells.map(String).sort(), ['0,0', '1,0', '1,1']);
assert.equal(L.shapeOf('ga', 1).h, 2);
// không cho chồng hay tràn hộp
const one = [{ uid: 'a', id: 'com', x: 0, y: 0, r: 0 }];
assert.equal(L.fits(one, 'trung', 1, 1, 0), false);
assert.equal(L.fits(one, 'ga', 3, 0, 0), false);
assert.equal(L.fits(one, 'ga', 3, 0, 1), true);
assert.deepEqual(L.dropAt(one, 'ga', 3, 2, 0), { x: 2, y: 2, r: 0 });
// combo mẫu phải kín hộp, không chồng nhau
for (const c of L.COMBOS) {
  const box = []; for (const p of L.fromCombo(c)) { assert(L.fits(box, p.id, p.x, p.y, p.r), `${c.id}: ${p.id} bị chồng`); box.push(p); }
  assert.equal(L.filled(box), L.FULL, c.id); assert.equal(L.nameOf(box, 0), c.name);
}
// Tokki phối giúp: luôn kín hộp, đúng 1 món nền
for (let i = 0; i < 300; i++) {
  const box = L.autofill(i % 2 ? [] : [{ uid: 'k', id: 'kimchi', x: i % 3, y: i % 2, r: 0 }]);
  assert.equal(L.filled(box), L.FULL); assert.equal(box.filter(p => L.ITEMS[p.id].group === 'nen').length, 1);
}
// điểm và huy hiệu: làm lại combo cũ không được cộng
const seoul = L.fromCombo(L.COMBOS[0]), a = L.finish(L.newcomer(), seoul, 4);
assert.equal(a.me.points, 24 + 15 + 30); assert.deepEqual(a.badges.map(b => b.id), ['dau', 'khit', 'cay']); assert.deepEqual(a.friends.map(f => f.id), ['hauan', 'cayxe']);
const again = L.finish(a.me, seoul, 4); assert.equal(again.me.points, a.me.points); assert(again.repeat);
for (let i = 0; i < 100; i++) assert(!L.autofill([], Math.random, true).some(p => L.MEAT.includes(p.id)), 'ăn chay không được có thịt cá');
assert.deepEqual(L.merge({ points: 5, badges: ['dau'], who: 'hauan' }, { points: 9, badges: ['cay', 'dau'], who: 'bep' }), { points: 9, made: [], tasted: [], badges: ['dau', 'cay'], who: 'hauan' });
assert.equal(L.favourite([{ box: seoul }, { box: [{ id: 'bo' }] }]), 'bo');
console.log('OK');
