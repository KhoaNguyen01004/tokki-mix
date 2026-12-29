// Luật xếp hộp, tính tiền, tính điểm. Không đụng tới giao diện nên kiểm tra được bằng: node test.mjs
import { MENU } from './menu.js';
export const { cols: COLS, rows: ROWS, items: ITEMS, groups: GROUPS, combos: COMBOS } = MENU;
export const FULL = COLS * ROWS;
export const SPICE = ['Không cay', 'Cay nhẹ', 'Cay vừa', 'Cay nồng', 'Cay xè'];

/** Các ô của món sau khi xoay r lần 90 độ theo chiều kim đồng hồ. */
export function shapeOf(id, r = 0) {
  const rows = ITEMS[id].shape.split('/');
  let w = rows[0].length, h = rows.length;
  let cells = rows.flatMap((row, y) => [...row].flatMap((c, x) => (c === 'X' ? [[x, y]] : [])));
  for (let k = 0; k < r % 4; k++) { const H = h; cells = cells.map(([x, y]) => [H - 1 - y, x]); [w, h] = [h, w]; }
  return { cells, w, h };
}
export const turns = id => (ITEMS[id].shape.includes('.') ? 4 : shapeOf(id).w === shapeOf(id).h ? 1 : 2);

const key = (x, y) => y * COLS + x;
export function occupied(box, except) {
  const map = new Map();
  for (const p of box) if (p.uid !== except) for (const [x, y] of shapeOf(p.id, p.r).cells) map.set(key(p.x + x, p.y + y), p.uid);
  return map;
}
export function fits(box, id, x, y, r, except) {
  const map = occupied(box, except);
  return shapeOf(id, r).cells.every(([a, b]) => { const X = x + a, Y = y + b; return X >= 0 && Y >= 0 && X < COLS && Y < ROWS && !map.has(key(X, Y)); });
}
/** Chỗ trống đầu tiên, tự thử xoay. */
export function firstFit(box, id, r = 0) {
  for (let k = 0; k < turns(id); k++) for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const q = (r + k) % turns(id); if (fits(box, id, x, y, q)) return { x, y, r: q }; }
  return null;
}
/** Thử thả tại (x, y); nếu vướng thì thử các hướng xoay khác ngay chỗ đó. */
export function dropAt(box, id, x, y, r, except) {
  for (let k = 0; k < turns(id); k++) {
    const q = (r + k) % turns(id), s = shapeOf(id, q), X = Math.min(Math.max(x, 0), COLS - s.w), Y = Math.min(Math.max(y, 0), ROWS - s.h);
    if (fits(box, id, X, Y, q, except)) return { x: X, y: Y, r: q };
  }
  return null;
}
export const base = box => box.find(p => ITEMS[p.id].group === 'nen');
export const filled = box => occupied(box).size;
export const price = box => box.reduce((s, p) => s + ITEMS[p.id].price, 0);
export const signature = (box, spice) => box.map(p => p.id).sort().join() + '|' + spice;

let n = 0;
export const uid = () => `p${Date.now().toString(36)}${(n++).toString(36)}`;
export const fromCombo = c => c.put.map(([id, x, y, r]) => ({ uid: uid(), id, x, y, r }));

/** Lấp kín hộp bằng quay lui, ưu tiên món chưa có. */
export const MEAT = ['bo', 'ga', 'tom', 'xucxich', 'gim'];
export function autofill(box, rng = Math.random, veg = false) {
  const mix = a => a.map(v => [rng(), v]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  const ids = Object.keys(ITEMS).filter(id => !veg || !MEAT.includes(id));
  const solve = cur => {
    const map = occupied(cur); let i = 0; while (map.has(i)) i++;
    if (i >= FULL) return cur;
    const cx = i % COLS, cy = Math.floor(i / COLS), has = new Set(cur.map(p => p.id));
    const pool = mix(ids.filter(id => ITEMS[id].group !== 'nen' && (ITEMS[id].group !== 'chinh' || !cur.some(p => ITEMS[p.id].group === 'chinh'))));
    pool.sort((a, b) => has.has(a) - has.has(b) || (ITEMS[b].group === 'chinh') - (ITEMS[a].group === 'chinh'));
    for (const id of pool) for (const r of mix([...Array(turns(id)).keys()])) {
      const [ax, ay] = shapeOf(id, r).cells.reduce((m, c) => (c[1] < m[1] || (c[1] === m[1] && c[0] < m[0]) ? c : m));
      if (fits(cur, id, cx - ax, cy - ay, r)) { const done = solve([...cur, { uid: uid(), id, x: cx - ax, y: cy - ay, r }]); if (done) return done; }
    }
    return null;
  };
  if (!base(box)) for (const id of mix(ids.filter(i => ITEMS[i].group === 'nen'))) { const at = firstFit(box, id); if (at) return solve([...box, { uid: uid(), id, ...at }]); }
  return solve(box);
}

export function nameOf(box, spice) {
  const same = COMBOS.find(c => c.put.map(p => p[0]).sort().join() === box.map(p => p.id).sort().join());
  if (same) return same.name;
  const b = base(box), side = box.find(p => ITEMS[p.id].group === 'chinh') ?? box.find(p => p !== b);
  return [ITEMS[b.id].name, side && ITEMS[side.id].name.toLowerCase(), SPICE[spice].toLowerCase()].filter(Boolean).join(', ');
}

const count = (box, id) => box.filter(p => p.id === id).length;
export const BADGES = [
  { id: 'dau', icon: 'com', name: 'Hộp đầu tay', how: 'Hoàn tất hộp đầu tiên', ok: () => true },
  { id: 'khit', icon: 'gim', name: 'Khít rịt', how: `Lấp đầy cả ${FULL} ô`, ok: b => filled(b) === FULL },
  { id: 'cay', icon: 'kimchi', name: 'Lưỡi thép', how: 'Chọn độ cay cao nhất', ok: (b, s) => s === 4 },
  { id: 'xanh', icon: 'bongcai', name: 'Team rau', how: 'Ít nhất 4 phần rau, nấm, đậu và không có món thịt cá', ok: b => b.filter(p => ITEMS[p.id].veg).length >= 4 && !b.some(p => ['bo', 'ga', 'tom', 'xucxich'].includes(p.id)) },
  { id: 'bien', icon: 'tom', name: 'Gió biển', how: 'Có tôm và rong biển trong cùng hộp', ok: b => count(b, 'tom') && count(b, 'rongbien') },
  { id: 'trung', icon: 'trung', name: 'Hội mê trứng', how: 'Xếp 3 phần trứng', ok: b => count(b, 'trung') >= 3 },
  { id: 'phomai', icon: 'phomai', name: 'Phô mai kéo sợi', how: 'Tokbokki đi cùng phô mai', ok: b => count(b, 'tok') && count(b, 'phomai') },
  { id: 'dubo', icon: 'xucxich', name: 'Thử cho biết', how: `Nếm đủ ${Object.keys(ITEMS).length} nguyên liệu`, ok: (b, s, me) => me.tasted.length === Object.keys(ITEMS).length },
];
export const FRIENDS = [
  { id: 'bep', name: 'Tokki Đầu Bếp', need: 0 },
  { id: 'hauan', name: 'Tokki Háu Ăn', need: 60 },
  { id: 'yeudoi', name: 'Tokki Yêu Đời', need: 150 },
  { id: 'cayxe', name: 'Tokki Cay Xè', badge: 'cay' },
  { id: 'ngunuong', name: 'Tokki Ngủ Nướng', need: 300 },
];
export const unlocked = (f, me) => (f.badge ? me.badges.includes(f.badge) : me.points >= f.need);
export const newcomer = () => ({ points: 0, made: [], tasted: [], badges: [], who: 'bep' });

/** Chốt hộp: trả về hồ sơ mới và phần thưởng. Combo đã làm rồi thì không cộng điểm nữa. */
export function finish(me, box, spice) {
  const sig = signature(box, spice), repeat = me.made.includes(sig), ids = [...new Set(box.map(p => p.id))];
  const fresh = ids.filter(id => !me.tasted.includes(id));
  const lines = repeat ? [] : [[`${filled(box)} ô đã xếp`, filled(box) * 2], ...(filled(box) === FULL ? [['Hộp kín, không hở ô nào', 15]] : []), ...(fresh.length ? [[`${fresh.length} món mới thử`, fresh.length * 5]] : [])];
  const next = { ...me, points: me.points + lines.reduce((s, l) => s + l[1], 0), made: repeat ? me.made : [...me.made, sig], tasted: [...me.tasted, ...fresh] };
  const badges = BADGES.filter(b => !me.badges.includes(b.id) && b.ok(box, spice, next));
  next.badges = [...me.badges, ...badges.map(b => b.id)];
  return { me: next, repeat, lines, badges, friends: FRIENDS.filter(f => unlocked(f, next) && !unlocked(f, me)) };
}

/** Gộp tiến trình lúc chưa đăng nhập vào hồ sơ trên mây. */
export function merge(a, b) { const u = k => [...new Set([...(a[k] ?? []), ...(b[k] ?? [])])]; return { points: Math.max(a.points ?? 0, b.points ?? 0), made: u('made').slice(-300), tasted: u('tasted').filter(id => ITEMS[id]), badges: u('badges'), who: a.who ?? b.who ?? 'bep' }; }
/** Món xuất hiện nhiều nhất trong các hộp đã mở. */
export function favourite(list) { const n = {}; for (const m of list) for (const id of new Set(m.box.map(p => p.id))) n[id] = (n[id] ?? 0) + 1; return Object.entries(n).sort((x, y) => y[1] - x[1])[0]?.[0]; }
