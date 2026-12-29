import * as L from './logic.js';
import { voice, sfx, speak, burst, anim, count } from './fun.js';
const { ITEMS, GROUPS, COMBOS, FRIENDS, BADGES, FULL } = L;

const $ = id => document.getElementById(id);
const vnd = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });
const money = n => vnd.format(n);
const icon = n => `<svg aria-hidden="true"><use href="assets/icons.svg#${n}"/></svg>`;
const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

/* ---------- dữ liệu lưu trên máy ---------- */
const okBox = b => Array.isArray(b) && b.every((p, i) => ITEMS[p?.id] && [p.x, p.y, p.r].every(Number.isInteger) && L.fits(b.slice(0, i), p.id, p.x, p.y, p.r)) ? b : [];
const saved = (() => { try { return JSON.parse(localStorage.tokki) ?? {}; } catch { return {}; } })();
let box = okBox(saved.box), spice = [0, 1, 2, 3, 4].includes(saved.spice) ? saved.spice : 1;
let me = { ...L.newcomer(), ...saved.me };
let cart = (Array.isArray(saved.cart) ? saved.cart : []).filter(o => okBox(o.box).length && o.qty > 0);
let group = 'nen', chosen = null, editing = null, past = [], kitchen = null, hero = null;
let user = null, prof = { name: '', prefs: {} }, cloud = null, later, sent = '';
const snapshot = () => ({ box, spice, me, cart });
const save = () => {
  try { localStorage.tokki = JSON.stringify({ ...snapshot(), owner: user?.id }); } catch { /* chế độ riêng tư: vẫn chơi được, chỉ không lưu */ }
  if (user) { clearTimeout(later); later = setTimeout(push, 1500); }
};
/** Đẩy hồ sơ lên mây, gộp nhiều thay đổi liên tiếp thành một lần. */
async function push() { clearTimeout(later); if (!user || !cloud) return; const now = JSON.stringify(snapshot()); if (now === sent) return; try { await cloud.keep({ id: user.id, name: prof.name, prefs: prof.prefs, state: JSON.parse(now) }); sent = now; } catch (e) { console.warn('Chưa đồng bộ được', e.message); } }
document.addEventListener('visibilitychange', () => { if (document.hidden) push(); });
const veg = () => prof.prefs.diet === 'veg', hey = () => (user && prof.name ? `${prof.name} ơi, ` : '');

/* ---------- Tokki nói chuyện ---------- */
const PAIRS = {
  tok: [['phomai', 'Tokbokki có phô mai là dịu cay liền.'], ['trung', 'Chấm trứng lòng đào với sốt đỏ, ngon lắm.']],
  com: [['trung', 'Cơm trộn thì phải có trứng lòng đào.'], ['kimchi', 'Thêm kimchi cho cơm bớt ngán nha.']],
  mien: [['nam', 'Miến trộn hợp với nấm hương lắm.'], ['bongcai', 'Thêm chút bông cải cho giòn.']],
  gim: [['kimchi', 'Gimbap ăn kèm kimchi là chuẩn bài.'], ['rongbien', 'Thêm rong biển cho đậm vị biển.']],
};
const HEAT = ['Không cay chút nào, bé nhà bạn cũng ăn được.', 'Cay nhẹ thôi, vừa đủ ấm miệng.', 'Cay vừa, ăn kèm bắp ngọt là hợp.', 'Cay nồng! Tai Tokki bốc khói rồi nè.', 'Cay xè! Nhớ chuẩn bị ly nước nha.'];
function say(text, act, quiet) {
  const p = $('say'), b = $('sayDo'); p.setAttribute('aria-live', quiet ? 'off' : 'polite'); p.textContent = text; b.hidden = !act; anim(p.parentElement, [{ transform: 'scale(.94)' }, { transform: 'scale(1.03)' }, { transform: 'none' }], 260);
  if (act) { const [verb, ...rest] = act[0].split(' '); b.innerHTML = `${verb}<span> ${rest.join(' ')}</span>`; b.setAttribute('aria-label', act[0]); b.onclick = act[1]; }
  kitchen?.tokki.say(Math.min(2.6, text.length * .045)); speak(text);
}
const addAct = id => [`Thêm ${ITEMS[id].name.toLowerCase()}`, () => { kitchen?.give(); add(id); }];
/** Món Tokki tự mời lúc rảnh: hợp món nền, còn chỗ, đúng khẩu phần. */
function offer() {
  const base = L.base(box), ok = id => (!veg() || !L.MEAT.includes(id)) && !box.some(p => p.id === id) && (ITEMS[id].group === 'nen' ? !base : base && L.firstFit(box, id));
  const pool = Object.keys(ITEMS).filter(ok), pair = base && PAIRS[base.id].map(p => p[0]).filter(ok); const from = pair?.length && Math.random() < .5 ? pair : pool; const id = from[Math.random() * from.length | 0]; return id && { id, text: (Math.random() < .3 ? hey() : '') + ITEMS[id].pitch };
}
function guide() {
  const base = L.base(box), left = FULL - L.filled(box);
  if (!base) return say(GROUPS[0].hint);
  if (!left) return say('Kín hộp rồi! Chọn độ cay rồi đậy nắp thôi.', group === 'cay' ? null : ['Chọn độ cay', () => setGroup('cay', true)]);
  const tip = PAIRS[base.id].find(([id]) => !box.some(p => p.id === id) && L.firstFit(box, id) && (!veg() || !L.MEAT.includes(id)));
  if (tip) return say(tip[1], addAct(tip[0]));
  say(`Còn ${left} ô trống. Kéo thêm món, hoặc đậy nắp luôn cũng được.`);
}

/* ---------- vẽ giao diện ---------- */
const shapeIcon = id => { const s = L.shapeOf(id); return `<span class="shape" style="grid-template-columns:repeat(${s.w},6px)" aria-hidden="true">${Array.from({ length: s.w * s.h }, (_, i) => `<i${s.cells.some(([x, y]) => y * s.w + x === i) ? '' : ' class="no"'}></i>`).join('')}</span>`; };
function drawTabs() {
  $('tabs').innerHTML = GROUPS.map(g => `<button role="tab" id="tab-${g.id}" aria-controls="tray" aria-selected="${g.id === group}" tabindex="${g.id === group ? 0 : -1}">${g.name}</button>`).join('');
  $('tray').setAttribute('aria-labelledby', `tab-${group}`);
}
function drawTray() {
  $('tray').innerHTML = group === 'cay'
    ? `<fieldset class="spices" aria-label="Độ cay">${L.SPICE.map((n, i) => `<label><input type="radio" name="spice" value="${i}"${i === spice ? ' checked' : ''}><span>${i ? icon('pepper').repeat(i) : icon('pepper').replace('<svg', '<svg class="none"')}</span>${n}</label>`).join('')}</fieldset>`
    : Object.entries(ITEMS).filter(([, v]) => v.group === group).map(([id, v]) => `<button class="item" data-id="${id}"><img src="assets/img/${id}.webp" width="320" height="280" alt="" draggable="false"><b>${v.name}</b><small>${money(v.price)}</small>${shapeIcon(id)}</button>`).join('');
  $('tray').scrollLeft = 0; markTray(); [...$('tray').querySelectorAll('.item, .spices label')].forEach((c, i) => anim(c, [{ opacity: 0, transform: 'translateY(26px) scale(.8)' }, { opacity: 1, transform: 'translateY(-5px) scale(1.03)' }, { transform: 'none' }], 340, i * 38));
}
function markTray() {
  const base = L.base(box);
  for (const b of $('tray').querySelectorAll('.item')) {
    const id = b.dataset.id, isBase = ITEMS[id].group === 'nen', n = box.filter(p => p.id === id).length, room = isBase ? base || L.firstFit(box, id) : L.firstFit(box, id);
    b.classList.toggle('on', n > 0); b.classList.toggle('off', !room);
    b.setAttribute('aria-label', `${ITEMS[id].name}, ${money(ITEMS[id].price)}${n ? `, đang có ${n} phần` : ''}${room ? '' : ', hết chỗ'}`);
  }
}
function drawTools() {
  const p = box.find(q => q.uid === chosen), t = $('tools');
  t.innerHTML = p
    ? `<span>${ITEMS[p.id].name}</span>${L.turns(p.id) > 1 ? `<button class="mini" data-do="turn">${icon('arrow-clockwise')}Xoay</button>` : ''}<button class="mini" data-do="out">${icon('trash')}Bỏ ra</button><button class="round" data-do="ok" aria-label="Xong">${icon('check')}</button>`
    : `<span>${L.filled(box)}/${FULL} ô</span><button class="mini" data-do="auto">${icon('magic-wand')}Tokki phối giúp</button><button class="round" data-do="undo" aria-label="Hoàn tác"${past.length ? '' : ' disabled'}>${icon('arrow-counter-clockwise')}</button><button class="round" data-do="clear" aria-label="Dọn sạch hộp"${box.length ? '' : ' disabled'}>${icon('trash')}</button>`;
}
function render() {
  if (!box.some(p => p.uid === chosen)) chosen = null;
  markTray(); drawTools(); count($('sum'), L.price(box), money); $('done').classList.toggle('ready', L.filled(box) === FULL);
  const focus = document.activeElement?.closest?.('#inbox button')?.dataset.uid;
  $('inbox').innerHTML = box.map(p => `<li><button data-uid="${p.uid}">${ITEMS[p.id].name}, cột ${p.x + 1}, hàng ${p.y + 1}</button></li>`).join('');
  if (focus) $('inbox').querySelector(`[data-uid="${focus}"]`)?.focus();
  kitchen?.sync(box, chosen); save();
}
function setGroup(id, focus) { group = id; drawTabs(); drawTray(); if (focus) $(`tab-${id}`).focus({ preventScroll: true }); if (id === 'cay') say(HEAT[spice]); else if (id !== 'nen' || !L.base(box)) say(GROUPS.find(g => g.id === id).hint); }

/* ---------- thao tác với hộp ---------- */
function change(next) { past.push(box); if (past.length > 40) past.shift(); box = next; navigator.vibrate?.(8); wake(); render(); }
function full(id) { sfx('no'); kitchen?.react('nope'); say(`Hết chỗ cho ${ITEMS[id].name.toLowerCase()} rồi. Dời hoặc bỏ bớt một món nha.`); kitchen?.nope(); }
/** Đặt món: có `at` thì đặt đúng chỗ, không thì tự tìm ô trống. Món nền chỉ có 1 nên sẽ thay món cũ. */
function add(id, at) {
  const base = L.base(box), isBase = ITEMS[id].group === 'nen';
  if (isBase && base) {
    if (base.id === id) return say(`${ITEMS[id].name} đang ở trong hộp rồi.`);
    const rest = box.filter(p => p !== base); sfx('drop'); kitchen?.react('base'); change([...rest, { uid: L.uid(), id, ...((at && L.dropAt(rest, id, at.x, at.y, 0)) || { x: base.x, y: base.y, r: 0 }) }]); return guide();
  }
  const spot = at ? L.dropAt(box, id, at.x, at.y, at.r) : L.firstFit(box, id);
  if (!spot) return full(id);
  change([...box, { uid: L.uid(), id, ...spot }]);
  const w = L.shapeOf(id, spot.r), it = ITEMS[id]; sfx('drop'); kitchen?.react(L.filled(box) === FULL ? 'full' : isBase ? 'base' : it.hot ? 'hot' : it.sea ? 'sea' : it.veg ? 'veg' : 'topping', id, { x: spot.x + w.w / 2 - 2, z: spot.y + w.h / 2 - 1.5 });
  if (isBase && group === 'nen') { group = 'chinh'; drawTabs(); drawTray(); }
  guide();
}
function shift(uid, at) { const p = box.find(q => q.uid === uid); if (p && at) change(box.map(q => (q === p ? { ...p, ...at } : q))); else render(); }
function out(uid) { sfx('out'); kitchen?.react('out'); change(box.filter(p => p.uid !== uid)); guide(); }
function turn(uid) {
  const p = box.find(q => q.uid === uid);
  for (let k = 1; k < L.turns(p.id); k++) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const r = (p.r + k) % L.turns(p.id); if (L.fits(box, p.id, p.x + dx, p.y + dy, r, uid)) { sfx('turn'); kitchen?.react('turn'); return shift(uid, { x: p.x + dx, y: p.y + dy, r }); }
  }
  say('Chật quá, chưa xoay được. Bỏ bớt món bên cạnh nha.'); kitchen?.nope();
}
const DO = {
  turn: () => turn(chosen), out: () => out(chosen), ok: () => { chosen = null; render(); },
  auto: () => { if (L.filled(box) === FULL) return say('Hộp kín rồi, dọn bớt để Tokki phối lại nha.'); if (veg() && box.some(p => L.MEAT.includes(p.id))) say('Hộp đang có thịt cá đó nha.'); sfx('win'); change(L.autofill(box, Math.random, veg())); kitchen?.react('auto'); say('Xong! Không ưng món nào thì chạm vào để đổi.'); },
  undo: () => { if (past.length) { sfx('turn'); kitchen?.react('undo'); box = past.pop(); render(); guide(); } },
  clear: () => { sfx('out'); kitchen?.react('clear'); change([]); setGroup('nen'); say('Hộp trống rồi. Lỡ tay thì bấm hoàn tác nha.'); },
};
$('tools').addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b) return; const id = b.dataset.do; DO[id](); $('tools').querySelector(`[data-do="${id}"]:not(:disabled)`)?.focus({ preventScroll: true }); });
$('tabs').addEventListener('click', e => { const t = e.target.closest('[role=tab]'); if (t) setGroup(t.id.slice(4), true); });
$('tabs').addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const i = GROUPS.findIndex(g => g.id === group); setGroup(GROUPS[(i + d + GROUPS.length) % GROUPS.length].id, true); });
$('tray').addEventListener('change', e => { spice = +e.target.value; kitchen?.spice(spice); sfx('pop'); kitchen?.react(spice > 2 ? 'hot' : 'topping'); const lb = e.target.closest('label'); anim(lb.querySelector('span'), [{ transform: 'rotate(0)' }, { transform: 'rotate(-14deg) scale(1.25)' }, { transform: 'rotate(12deg) scale(1.2)' }, { transform: 'none' }], 420); say(HEAT[spice]); save(); });
$('inbox').addEventListener('focusin', e => { chosen = e.target.dataset.uid; drawTools(); kitchen?.sync(box, chosen); });
$('inbox').addEventListener('keydown', e => {
  const p = box.find(q => q.uid === e.target.dataset.uid), d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!p) return;
  if (d) { e.preventDefault(); if (L.fits(box, p.id, p.x + d[0], p.y + d[1], p.r, p.uid)) shift(p.uid, { x: p.x + d[0], y: p.y + d[1], r: p.r }); else kitchen?.nope(); }
  else if (e.key.toLowerCase() === 'r') turn(p.uid); else if (e.key === 'Delete' || e.key === 'Backspace') out(p.uid);
});

/* ---------- kéo thả: chuột, cảm ứng, bút dùng chung ---------- */
let drag = null;
function lift(e, src) {
  if (e.button || drag) return; const lead = e.pointerType === 'touch' ? 46 : 0; // nhấc món lên trên ngón tay cho khỏi bị che
  drag = { ...src, lead, x0: e.clientX, y0: e.clientY, id: src.id, live: false, el: e.currentTarget, pid: e.pointerId };
}
function carry(e) {
  if (!drag || e.pointerId !== drag.pid) return;
  if (!drag.live) {
    if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 8) return; if (!kitchen) return;
    drag.live = true; drag.el.setPointerCapture(e.pointerId); document.documentElement.classList.add('dragging');
    if (!drag.uid) { drag.fly = Object.assign(new Image(), { src: `assets/img/${drag.id}.webp`, className: 'fly', alt: '' }); document.body.append(drag.fly); }
  }
  const x = e.clientX, y = e.clientY - drag.lead, over = kitchen.over(x, y);
  if (drag.fly) { drag.fly.style.transform = `translate(${x - 55}px, ${y - 48}px)`; drag.fly.hidden = over; }
  if (over || drag.uid) kitchen.hold(drag.uid, drag.id, drag.r, x, y); else kitchen.drop();
  const c = over && kitchen.cell(x, y, drag.id, drag.r), swap = !drag.uid && ITEMS[drag.id].group === 'nen' && L.base(box), rest = swap ? box.filter(p => p !== swap) : box;
  const spot = c && L.dropAt(rest, drag.id, c.x, c.y, drag.r, drag.uid); drag.at = spot; drag.inside = !!c;
  if (!c) kitchen.mark(); else if (spot) kitchen.mark(spot, drag.id, true, swap); else { const s = L.shapeOf(drag.id, drag.r); kitchen.mark({ x: Math.min(Math.max(c.x, 0), L.COLS - s.w), y: Math.min(Math.max(c.y, 0), L.ROWS - s.h), r: drag.r }, drag.id, false); }
}
function land(e) {
  if (!drag || e.pointerId !== drag.pid) return; const d = drag; drag = null; d.fly?.remove(); document.documentElement.classList.remove('dragging');
  if (!d.live) return; justDragged = true; setTimeout(() => { justDragged = false; }); kitchen.drop();
  if (e.type === 'pointercancel') return render();
  if (d.uid) { chosen = null; if (d.at) shift(d.uid, d.at); else if (!d.inside) { out(d.uid); say(`Đã bỏ ${ITEMS[d.id].name.toLowerCase()} ra ngoài.`, ['Hoàn tác', DO.undo]); } else { render(); full(d.id); } }
  else if (d.at) add(d.id, d.at); else if (d.inside) full(d.id);
}
let justDragged = false;
$('tray').addEventListener('pointerdown', e => { const b = e.target.closest('.item'); if (b) lift({ button: e.button, pointerType: e.pointerType, clientX: e.clientX, clientY: e.clientY, pointerId: e.pointerId, currentTarget: b }, { id: b.dataset.id, r: 0 }); });
$('tray').addEventListener('click', e => { const b = e.target.closest('.item'); if (b && !justDragged) { anim(b.querySelector('img'), [{ transform: 'none' }, { transform: 'scale(1.35) rotate(-10deg)' }, { transform: 'scale(.8)' }, { transform: 'none' }], 380); add(b.dataset.id); } });
const cv = $('kitchen');
cv.addEventListener('pointerdown', e => {
  if ($('magic').open) return; const uid = kitchen?.pick(e.clientX, e.clientY), p = box.find(q => q.uid === uid);
  if (!p && kitchen?.hitTokki(e.clientX, e.clientY)) { sfx('squeak'); kitchen.react('poke'); say(['Hí hí, nhột quá!', 'Đang phụ bếp mà chọc hoài!', 'Tokki thích bạn lắm đó nha!', 'Chọc nữa là Tokki xỉu á!'][Math.random() * 4 | 0], null, true); return; }
  if (p) { sfx('pop'); chosen = chosen === uid ? null : uid; lift(e, { uid, id: p.id, r: p.r }); render(); } else if (chosen) { chosen = null; render(); }
});
cv.addEventListener('touchstart', e => { const t = e.touches[0]; if (kitchen?.pick(t.clientX, t.clientY)) e.preventDefault(); }, { passive: false }); // chạm vào món thì không cuộn trang
cv.addEventListener('pointermove', e => { if (drag || !kitchen || e.pointerType === 'touch') return; cv.classList.toggle('can', !!kitchen.pick(e.clientX, e.clientY)); const b = cv.getBoundingClientRect(), k = kitchen.tokki.look; k.tx = (e.clientX - b.left) / b.width * 2 - 1; k.ty = ((e.clientY - b.top) / b.height - .25) * .9; });
for (const t of ['pointermove', 'pointerup', 'pointercancel']) addEventListener(t, t === 'pointermove' ? carry : land);

const wake = () => kitchen?.touch(); $('phoi').addEventListener('pointerdown', wake);

/* ---------- đậy nắp, mở hộp ---------- */
$('done').addEventListener('click', async () => {
  if (!L.base(box)) { setGroup('nen'); say('Khoan, hộp chưa có món nền. Chọn 1 món trước nha.'); kitchen?.nope(); return $('tray').querySelector('button').focus(); }
  chosen = null; render(); const res = L.finish(me, box, spice), name = L.nameOf(box, spice); me = res.me; save();
  $('h-magic').textContent = 'Tokki đang đậy nắp…'; $('prize').hidden = true; $('magic').showModal(); $('h-magic').focus();
  if (kitchen) { $('showView').append(cv); kitchen.show = true; kitchen.resize(); sfx('lid'); setTimeout(() => sfx('win'), calm ? 0 : 2100); await kitchen.magic(); }
  if (!$('magic').open) return;
  $('h-magic').textContent = name;
  const won = [...res.friends.map(f => [`tokki-${f.id}`, f.name]), ...res.badges.map(b => [b.icon, b.name])];
  $('prize').innerHTML = `${res.repeat ? '<p>Combo này bạn thử rồi nên không cộng thêm điểm. Đổi một món là có điểm mới.</p>' : `<ul class="gain">${res.lines.map(([t, n]) => `<li><span>${t}</span><b>+${n}</b></li>`).join('')}</ul>`}
    ${won.length ? `<h3>Vừa mở khóa</h3><ul class="won">${won.map(([src, t], i) => `<li style="--i:${i}"><img src="assets/img/${src}.webp" width="320" height="280" alt="">${t}</li>`).join('')}</ul>` : ''}
    <div class="row"><button class="btn" data-end="cart">${editing ? 'Cập nhật giỏ' : `Thêm vào giỏ, ${money(L.price(box))}`}</button><button class="btn soft" data-end="edit">Chỉnh lại</button></div>`;
  $('prize').hidden = false; drawCollect(); $('prize').querySelectorAll('.gain b').forEach((b, i) => { const n = +b.textContent; setTimeout(() => { count(b, n, v => `+${v}`, 0); sfx('pop'); }, calm ? 0 : i * 260); });
  if (user && !res.repeat) { const row = { name: name.slice(0, 120), box: box.map(({ id, x, y, r }) => ({ id, x, y, r })), spice }; push().then(() => cloud.addMix(row)).catch(err => console.warn('Chưa lưu được hộp', err.message)); }
  if (!user && res.lines.length) $('prize').insertAdjacentHTML('beforeend', '<p class="hint">Đăng nhập để giữ điểm này trên mọi máy. <button class="link" data-login>Đăng nhập</button></p>');
});
$('prize').addEventListener('click', e => {
  if (e.target.closest('[data-login]')) { $('magic').close(); return openMe(); } const how = e.target.closest('[data-end]')?.dataset.end; if (!how) return;
  if (how === 'cart') {
    const sig = L.signature(box, spice), same = cart.find(o => o.id !== editing && L.signature(o.box, o.spice) === sig), old = cart.find(o => o.id === editing);
    if (same) { same.qty += old?.qty ?? 1; if (old) cart = cart.filter(o => o !== old); } else if (old) Object.assign(old, { box, spice, name: L.nameOf(box, spice) }); else cart.push({ id: L.uid(), name: L.nameOf(box, spice), box, spice, qty: 1 });
    editing = null; past = []; box = []; drawCart(true);
  }
  $('magic').close(); if (how === 'cart') flyBox(); if (how === 'cart') toast('Đã bỏ hộp vào giỏ', 'Xem giỏ', openCart);
});
$('magic').addEventListener('close', () => { $('kitchenView').append(cv); kitchen?.endMagic(); setGroup(box.length ? group : 'nen'); render(); guide(); $('done').focus({ preventScroll: true }); });

/* ---------- combo ---------- */
$('combos').innerHTML = ['lua', 'seoul', 'vuon', 'busan'].map(id => COMBOS.find(c => c.id === id)).map(c => `<article class="combo ${c.id}"><img src="assets/img/combo-${c.id}.webp" width="818" height="606" alt="Hộp ${c.name} nhìn từ trên" loading="lazy"><div><h3>${c.name}</h3><p>${c.note}</p></div><div class="foot"><b>${money(L.price(L.fromCombo(c)))}</b><button class="btn soft" data-combo="${c.id}" aria-label="Mở hộp này: ${c.name}">Mở hộp này</button></div></article>`).join('');
$('combos').addEventListener('click', e => { const c = COMBOS.find(k => k.id === e.target.closest('[data-combo]')?.dataset.combo); if (!c) return; editing = null; $('phoi').scrollIntoView(); setTimeout(() => { spice = c.spice; kitchen?.spice(spice); change(L.fromCombo(c)); setGroup('topping'); say(`${c.name} đây! Muốn đổi món nào thì chạm vào.`); }, calm ? 0 : 450); });

/* ---------- bộ sưu tập ---------- */
function drawCollect() {
  count($('points'), me.points, String); const next = FRIENDS.find(f => f.need > me.points);
  $('nextUp').textContent = next ? `Thêm ${next.need - me.points} điểm nữa để gặp ${next.name}.` : 'Bạn đã đủ điểm gặp mọi bạn thỏ.';
  $('friends').innerHTML = FRIENDS.map(f => { const ok = L.unlocked(f, me), on = me.who === f.id; return `<li><button class="friend" data-who="${f.id}" aria-pressed="${on}"${ok ? '' : ' disabled'}><img${ok ? ` data-live="${f.id}"` : ''} src="assets/img/tokki-${f.id}.webp" width="424" height="503" alt="" loading="lazy"><span>${f.name}<small>${on ? 'Đang phụ bếp' : ok ? 'Mời vào bếp' : f.badge ? 'Mở khi chọn cay xè' : `Mở khi đủ ${f.need} điểm`}</small></span></button></li>`; }).join('');
  $('badgeCount').textContent = `${me.badges.length}/${BADGES.length}`;
  watchLive(); $('badges').innerHTML = BADGES.map(b => { const ok = me.badges.includes(b.id); return `<li class="${ok ? '' : 'lock'}"><img src="assets/img/${b.icon}.webp" width="320" height="280" alt="" loading="lazy"><b>${b.name}</b><small>${ok ? 'Đã có' : b.how}</small></li>`; }).join('');
}
$('friends').addEventListener('click', e => { const id = e.target.closest('[data-who]')?.dataset.who; if (!id) return; me.who = id; save(); drawCollect(); $('friends').querySelector(`[data-who="${id}"]`).focus({ preventScroll: true }); kitchen?.tokki.wear(id); kitchen?.react('hi'); sfx('win'); { const im = $('friends').querySelector(`[data-who="${id}"] img`); anim(im, [{ transform: 'none' }, { transform: 'translateY(-34px) rotate(-8deg)' }, { transform: 'translateY(0) scaleY(.88)' }, { transform: 'none' }], 620); } if (user) drawMe(); toast(`${FRIENDS.find(f => f.id === id).name} đã vào bếp`, 'Tới bếp', () => $('phoi').scrollIntoView()); });

/* ---------- giỏ ---------- */
const total = () => cart.reduce((s, o) => s + L.price(o.box) * o.qty, 0);
const listOf = b => Object.entries(b.reduce((m, p) => ({ ...m, [p.id]: (m[p.id] ?? 0) + 1 }), {})).map(([id, n]) => ITEMS[id].name + (n > 1 ? ` x${n}` : '')).join(', ');
function drawCart(bump) {
  const n = cart.reduce((s, o) => s + o.qty, 0), c = $('cartCount'); c.textContent = n; $('openCart').setAttribute('aria-label', `Giỏ, ${n} hộp`); if (bump) { c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
  $('cartBody').innerHTML = cart.length ? cart.map(o => `<article class="order" data-id="${esc(o.id)}"><h3><span>${esc(String(o.name))}</span><b>${money(L.price(o.box) * o.qty)}</b></h3><p>${listOf(o.box)}. ${L.SPICE[o.spice]}.</p><div class="row"><div class="qty"><button class="round" data-cart="less" aria-label="Bớt 1 hộp">${icon('minus')}</button><b>${o.qty}</b><button class="round" data-cart="more" aria-label="Thêm 1 hộp">${icon('plus')}</button></div><button class="mini" data-cart="edit">${icon('pencil-simple')}Sửa món</button></div></article>`).join('')
    : `<div class="empty"><img src="assets/img/tokki-ngunuong.webp" width="507" height="462" alt=""><p>Giỏ đang trống. Tokki chờ bạn phối hộp đầu tiên.</p><button class="btn" data-cart="go">Phối món ngay</button></div>`;
  $('cartFoot').innerHTML = cart.length ? `<p>Tạm tính <b>${money(total())}</b></p><small>Chưa gồm phí giao hàng. Chép đơn rồi dán vào tin nhắn gửi quán.</small><button class="btn" data-cart="copy">${icon('copy')}Chép đơn</button>` : '';
  save();
}
const openCart = () => { drawCart(); $('cart').showModal(); };
$('openCart').addEventListener('click', openCart);
$('closeCart').addEventListener('click', () => $('cart').close());
$('cart').addEventListener('click', async e => {
  if (e.target === $('cart')) return $('cart').close();
  const b = e.target.closest('[data-cart]'); if (!b) return; const k = b.dataset.cart, id = b.closest('.order')?.dataset.id, o = cart.find(q => q.id === id);
  if (k === 'go') { $('cart').close(); return $('phoi').scrollIntoView(); }
  if (k === 'edit') { editing = o.id; past = []; box = o.box.map(p => ({ ...p })); spice = o.spice; $('cart').close(); $('phoi').scrollIntoView(); kitchen?.spice(spice); setGroup('topping'); render(); return say('Đang sửa hộp trong giỏ. Xong thì đậy nắp nha.'); }
  if (k === 'copy') {
    const text = `Tokki Mix, đơn của mình:\n${cart.map(q => `${q.qty} x ${q.name}: ${listOf(q.box)}. ${L.SPICE[q.spice]}. ${money(L.price(q.box) * q.qty)}`).join('\n')}\nTạm tính: ${money(total())}`;
    try { await navigator.clipboard.writeText(text); sfx('win'); b.innerHTML = `${icon('check')}Đã chép`; burst(b, 'heart', 10); setTimeout(() => { b.innerHTML = `${icon('copy')}Chép đơn`; }, 2200); toast('Đã chép đơn, dán vào tin nhắn gửi quán nha'); }
    catch { let t = $('cartFoot').querySelector('textarea'); if (!t) { t = document.createElement('textarea'); t.readOnly = true; t.setAttribute('aria-label', 'Nội dung đơn'); $('cartFoot').append(t); } t.value = text; t.select(); toast('Trình duyệt chặn chép. Hãy chép tay ô bên dưới'); }
    return;
  }
  sfx(k === 'less' ? 'out' : 'pop');
  if (k === 'less' && o.qty === 1) await anim(b.closest('.order'), [{ transform: 'none', opacity: 1 }, { transform: 'translateX(40px) rotate(3deg) scale(.8)', opacity: 0 }], 240)?.finished;
  if (k === 'more') o.qty = Math.min(20, o.qty + 1);
  if (k === 'less' && --o.qty < 1) { const at = cart.indexOf(o), keep = { ...o, qty: 1 }; cart.splice(at, 1); toast('Đã bỏ hộp khỏi giỏ', 'Hoàn tác', () => { cart.splice(at, 0, keep); drawCart(true); }); }
  drawCart(); ($('cartBody').querySelector(`[data-id="${id}"] [data-cart="${k}"]`) ?? $('closeCart')).focus(); anim($('cartBody').querySelector(`[data-id="${id}"] .qty b`), [{ transform: 'scale(1.7)' }, { transform: 'none' }], 260);
});
let hide; function toast(text, label, act) {
  const t = $('toast'); if (t.matches(':popover-open')) t.hidePopover();
  (document.querySelector('dialog[open]') ?? document.body).append(t); // hộp thoại đang mở thì mọi thứ bên ngoài không bấm được
  t.innerHTML = `<span>${esc(text)}</span>`;
  if (label) { const b = Object.assign(document.createElement('button'), { textContent: label, onclick: () => { t.hidePopover(); act(); } }); t.append(b); }
  t.showPopover(); clearTimeout(hide); hide = setTimeout(() => t.matches(':popover-open') && t.hidePopover(), 5000);
}

/* ---------- đầu trang, chuyển động, tải 3D ---------- */
$('menu').addEventListener('click', () => $('menu').hidePopover());
const spy = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) document.querySelectorAll('.links a').forEach(a => a.hash === `#${e.target.id}` ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }), { rootMargin: '-45% 0px -50%' });
document.querySelectorAll('main > section').forEach(s => spy.observe(s));
const slow = matchMedia('(prefers-reduced-motion: reduce)'); let calm = false, setCalm = () => {};
function quiet(v) { calm = v; document.documentElement.classList.toggle('calm', v); setCalm(v); watchLive?.(); $('motion').setAttribute('aria-pressed', v); $('motion').innerHTML = icon(v ? 'play' : 'pause'); $('motion').setAttribute('aria-label', v ? 'Bật chuyển động' : 'Tạm dừng chuyển động'); }
$('motion').addEventListener('click', () => quiet(!calm)); slow.addEventListener('change', () => quiet(slow.matches)); 

/* ---------- mỗi lần chạm đều có phản hồi ---------- */
document.addEventListener('pointerdown', e => { const b = e.target.closest('button:not(:disabled), .btn, .chips label'); if (b) burst(e, b.matches('.btn') ? 'heart' : 'star', b.matches('.btn') ? 7 : 4); });
document.querySelectorAll('.voice').forEach(b => b.addEventListener('click', () => { voice(!voice()); drawVoice(); if (voice()) { sfx('win'); speak('Alô alô! Tokki nghe rõ!'); } }));
function drawVoice() { document.querySelectorAll('.voice').forEach(b => { b.innerHTML = icon(voice() ? 'speaker-high' : 'speaker-slash'); b.setAttribute('aria-pressed', voice()); b.setAttribute('aria-label', voice() ? 'Tắt tiếng Tokki' : 'Bật tiếng Tokki'); }); }
drawVoice();
/** Lấy món từ tay Tokki ở đầu trang. */
function take(id) { if (box.some(p => p.id === id && ITEMS[id].group === 'nen')) return toast(`${ITEMS[id].name} có trong hộp rồi`, 'Tới bếp', goCook); const n = box; add(id); if (box === n) return toast('Hộp hết chỗ cho món này', 'Tới bếp', goCook); fly($('pitch'), $('phoi'), `assets/img/${id}.webp`, true); hero?.tokki.feel('love', 2); toast(`Đã cho ${ITEMS[id].name.toLowerCase()} vào hộp`, 'Tới bếp', goCook); }
const goCook = () => $('phoi').scrollIntoView();
function fly(from, to, src, down) { if (calm) return; const a = from.getBoundingClientRect(), z = to.getBoundingClientRect(), i = Object.assign(new Image(), { src, className: 'fly', alt: '' }); document.body.append(i); const x0 = a.left + a.width / 2 - 55, y0 = a.top, x1 = down ? innerWidth / 2 - 55 : z.left + z.width / 2 - 55, y1 = down ? innerHeight : z.top - 20; i.animate([{ transform: `translate(${x0}px,${y0}px)` }, { transform: `translate(${(x0 + x1) / 2}px,${Math.min(y0, y1) - 60}px) scale(1.15) rotate(12deg)`, offset: .45 }, { transform: `translate(${x1}px,${y1}px) scale(.3) rotate(30deg)` }], { duration: 700, easing: 'cubic-bezier(.4,.1,.6,1)' }).finished.then(() => i.remove()); }
function flyBox() { fly($('kitchenView'), $('openCart'), 'assets/img/hop.webp'); sfx('win'); setTimeout(() => { drawCart(true); burst($('openCart'), 'heart', 8); }, calm ? 0 : 640); }
/** Ảnh động chỉ tải khi nhìn thấy, và trả về ảnh tĩnh khi tắt chuyển động. */
const liveEye = new IntersectionObserver(es => es.forEach(e => { const i = e.target; i.dataset.still ??= i.getAttribute('src'); const want = e.isIntersecting && !calm ? `assets/img/live-${i.dataset.live}.webp` : i.dataset.still; if (i.getAttribute('src') !== want) i.src = want; }), { rootMargin: '80px' });
function watchLive() { document.querySelectorAll('[data-live]').forEach(i => { liveEye.unobserve(i); liveEye.observe(i); }); }

/* ---------- đăng nhập: Tokki nhìn theo chữ, quay lưng lúc gõ mật khẩu ---------- */
let fresh = false; const F = $('loginForm'), T = f => hero?.auth && f(hero.tokki);
$('openMe').addEventListener('click', () => openMe());
function openMe() { if (!cloud) return toast('Chưa kết nối được máy chủ, bạn thử lại sau nha'); if (user) { drawMe(); loadPast(); return $('me').showModal(); } $('login').showModal(); if (vv) squeeze(); $('loginErr').textContent = ''; if ($('pass').type === 'text') $('showPass').click(); $('email').focus({ preventScroll: true }); if (hero) { $('loginArt').append($('heroCanvas')); hero.setAuth(true); hero.resize(); } }
$('login').addEventListener('close', () => { $('pass').value = ''; if (!hero) return; hero.tokki.rest = 'idle'; $('heroArt').insertBefore($('heroCanvas'), $('pitch')); hero.setAuth(false); hero.resize(); });
document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close())); document.querySelectorAll('.card-dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
$('email').addEventListener('input', e => T(k => { k.facing = 0; k.look.tx = Math.min(1, -.8 + e.target.value.length * .06); k.look.ty = .9; })); $('email').addEventListener('focus', () => T(k => { k.facing = 0; k.feel('normal'); k.look.tx = -.8; k.look.ty = .9; }));
/** Che mắt khi gõ mật khẩu; mật khẩu đang hiện rõ thì hé một bên. */
function shy() { const on = document.activeElement === $('pass'), open = $('pass').type === 'text'; T(k => { k.facing = 0; k.look.tx = k.look.ty = 0; k.rest = !on ? 'idle' : open ? 'peek' : 'cover'; k.play(k.rest); k.feel(on && open ? 'shock' : 'normal'); }); }
$('pass').addEventListener('focus', shy); $('pass').addEventListener('blur', () => setTimeout(shy));
$('showPass').addEventListener('pointerdown', e => e.preventDefault()); // bấm nút không làm ô mật khẩu mất con trỏ
$('showPass').addEventListener('click', () => { const i = $('pass'), show = i.type === 'password', b = $('showPass'); i.type = show ? 'text' : 'password'; b.innerHTML = icon(show ? 'eye' : 'eye-closed'); b.setAttribute('aria-pressed', show); sfx(show ? 'squeak' : 'pop'); i.focus(); shy(); });
$('loginFlip').addEventListener('click', () => { fresh = !fresh; $('h-login').textContent = fresh ? 'Làm quen với Tokki' : 'Vào bếp cùng Tokki'; $('loginGo').textContent = fresh ? 'Tạo tài khoản' : 'Đăng nhập'; $('loginFlip').textContent = fresh ? 'Có tài khoản rồi? Đăng nhập' : 'Chưa có tài khoản? Tạo mới'; $('pass').autocomplete = fresh ? 'new-password' : 'current-password'; $('loginErr').textContent = ''; T(k => { k.feel('joy', 1.5); k.play('cheer', true); }); });
/** Bàn phím điện thoại mở: co hộp đăng nhập vào đúng phần màn hình còn thấy để không che mất Tokki. */
const vv = window.visualViewport; function squeeze() { const d = $('login'), on = d.open && vv.height < 560 && vv.width < 600; d.classList.toggle('typing', on); if (!on) return; d.style.setProperty('--vh', `${vv.height}px`); d.style.setProperty('--vt', `${vv.offsetTop}px`); d.scrollTop = 0; }
if (vv) for (const t of ['resize', 'scroll']) vv.addEventListener(t, squeeze);
$('withGoogle').addEventListener('click', async () => { T(k => { k.feel('wow', 3); k.play('cheer', true); }); save(); const { error } = await cloud.google(); if (error) fail(cloud.why(error)); });
function fail(text, el) { $('loginErr').textContent = text; el?.focus(); sfx('no'); anim(F, [0, -9, 8, -6, 4, 0].map(x => ({ transform: `translateX(${x}px)` })), 380); T(k => { k.facing = 0; k.feel('sad', 2.4); k.play('shake', true); }); }
F.addEventListener('submit', async e => {
  e.preventDefault(); const email = $('email').value.trim(), pass = $('pass').value; if (!/^\S+@\S+\.\S+$/.test(email)) return fail('Bạn nhập email dạng ten@gmail.com nha.', $('email')); if (pass.length < 6) return fail('Mật khẩu cần ít nhất 6 ký tự.', $('pass'));
  const go = $('loginGo'), label = go.textContent; go.disabled = true; go.textContent = 'Tokki đang mở cửa…'; T(k => { k.facing = 0; k.feel('think'); });
  try { const r = await cloud.enter(email, pass, fresh); if (!r.session) { $('loginErr').textContent = ''; $('loginLead').textContent = `Tokki vừa gửi thư tới ${email}. Bấm liên kết trong thư để vào bếp nha.`; T(k => { k.feel('love', 3); k.play('nod', true); }); } } catch (err) { fail(cloud.why(err)); } finally { go.disabled = false; go.textContent = label; }
});

/* ---------- hồ sơ riêng ---------- */
$('prefSpice').innerHTML = L.SPICE.map((n, i) => `<label><input type="radio" name="spice" value="${i}"><span>${n}</span></label>`).join('');
let history = [];
function drawMe() {
  const b = $('openMe'), name = prof.name || 'Bạn'; b.classList.toggle('in', !!user); b.setAttribute('aria-label', user ? `Hồ sơ của ${name}` : 'Đăng nhập'); b.innerHTML = user ? `<img src="assets/img/tokki-${me.who}.webp" width="424" height="503" alt=""><span>${esc(name)}</span>` : `${icon('user')}<span>Đăng nhập</span>`; if (!user) return;
  $('h-me').textContent = `Chào ${name}`; $('meMail').textContent = user.email ?? ''; $('meImg').src = `assets/img/tokki-${me.who}.webp`; $('myName').value = prof.name; const f = $('prefs').elements; f.spice.value = String(prof.prefs.spice ?? spice); f.diet.value = prof.prefs.diet ?? 'all';
  const fav = L.favourite(history); $('facts').innerHTML = [[me.points, 'điểm'], [me.badges.length, 'huy hiệu'], [`${me.tasted.length}/${Object.keys(ITEMS).length}`, 'món đã nếm']].map(([n, t]) => `<li><b>${n}</b>${t}</li>`).join('') + (fav ? `<li class="fav"><img src="assets/img/${fav}.webp" width="320" height="280" alt="">Món ruột: ${ITEMS[fav].name}</li>` : '');
}
async function loadPast() {
  $('pastList').innerHTML = '<li class="wait"></li><li class="wait"></li>'; try { history = (await cloud.mixes()).filter(m => okBox(m.box).length); } catch (e) { $('pastList').innerHTML = `<li>${esc(cloud.why(e))}</li>`; return; }
  drawMe(); const day = new Intl.DateTimeFormat('vi-VN', { day: 'numeric', month: 'numeric' }); $('pastList').innerHTML = history.slice(0, 8).map((m, i) => `<li><span><b>${esc(m.name)}</b><small>${day.format(new Date(m.created_at))}, ${money(L.price(m.box))}</small></span><button class="mini" data-again="${i}">Mở lại</button></li>`).join('') || '<li>Chưa có hộp nào. Mở hộp đầu tiên là Tokki ghi lại liền.</li>'; [...$('pastList').children].forEach((c, i) => anim(c, [{ opacity: 0, transform: 'translateX(-20px)' }, { opacity: 1, transform: 'none' }], 260, i * 50));
}
$('pastList').addEventListener('click', e => { const m = history[e.target.closest('[data-again]')?.dataset.again]; if (!m) return; $('me').close(); goCook(); editing = null; spice = m.spice; kitchen?.spice(spice); change(m.box.map(p => ({ ...p, uid: L.uid() }))); setGroup('topping'); say(`${m.name} quay lại rồi đây! Đổi gì thì chạm vào nha.`); });
$('prefs').addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target.elements, name = f.name.value.trim().slice(0, 40); if (!name) return f.name.focus(); prof = { name, prefs: { ...prof.prefs, spice: +(f.spice.value || 1), diet: f.diet.value, ready: true } }; if (!box.length) { spice = prof.prefs.spice; kitchen?.spice(spice); } sent = ''; await push(); save(); drawMe(); if (group === 'cay') drawTray();
  sfx('win'); burst($('savePrefs'), 'heart', 12); anim($('meImg'), [{ transform: 'none' }, { transform: 'translateY(-24px) rotate(10deg)' }, { transform: 'scaleY(.9)' }, { transform: 'none' }], 560); if (sent) { $('me').close(); toast(`Tokki nhớ khẩu vị của ${name} rồi`); kitchen?.react('hi'); if (hero && !hero.auth) { hero.tokki.feel('love', 2.5); hero.talk(`${name} ơi, Tokki nhớ hết rồi nha!`, 3); } } else toast('Chưa lưu được, bạn thử lại nha');
});
$('signOut').addEventListener('click', async () => { await push(); await cloud.leave(); $('me').close(); });
let sure = false; $('wipe').addEventListener('click', async e => { if (!sure) { sure = true; e.target.textContent = 'Bấm lần nữa để xóa vĩnh viễn'; setTimeout(() => { sure = false; e.target.textContent = 'Xóa tài khoản'; }, 5000); return; } clearTimeout(later); try { await cloud.forget(); $('me').close(); toast('Đã xóa tài khoản và mọi dữ liệu'); } catch (err) { toast(cloud.why(err)); } });
function adopt(st) { me = { ...L.newcomer(), ...st.me }; cart = (Array.isArray(st.cart) ? st.cart : []).filter(o => okBox(o.box).length && o.qty > 0); box = okBox(st.box); spice = [0, 1, 2, 3, 4].includes(st.spice) ? st.spice : 1; past = []; editing = null; chosen = null; kitchen?.spice(spice); kitchen?.tokki.wear(me.who); group = 'nen'; drawTabs(); drawTray(); render(); drawCollect(); drawCart(); guide(); }
async function signedIn(u) {
  if (user?.id === u.id) return; const guest = saved.owner && saved.owner !== u.id ? null : saved.owner === u.id ? null : { me, cart, box }; let row; try { row = await cloud.profile(u.id); } catch (e) { return toast(cloud.why(e)); }
  user = u; prof = row ?? { name: (u.user_metadata?.full_name ?? u.email?.split('@')[0] ?? 'Bạn mới').slice(0, 40), prefs: {} }; const st = row?.state ?? {};
  adopt(guest ? { ...st, me: L.merge(st.me ?? guest.me, guest.me), cart: [...(st.cart ?? []), ...guest.cart.filter(o => !(st.cart ?? []).some(q => q.id === o.id))].slice(0, 30), box: guest.box.length ? guest.box : st.box, spice: st.spice ?? prof.prefs.spice ?? spice } : row ? st : snapshot());
  saved.owner = u.id; sent = ''; await push(); drawMe(); T(k => { k.facing = 0; k.feel('love', 2); k.play('cheer', true); }); sfx('win'); const wasOpen = $('login').open; if (hero) hero.hello = `${prof.name} ơi, Tokki đợi bạn nãy giờ!`;
  setTimeout(() => { if ($('login').open) $('login').close(); if (!prof.prefs.ready) { drawMe(); loadPast(); $('me').showModal(); $('h-me').textContent = `Chào ${prof.name}, cho Tokki biết khẩu vị nha`; } else if (wasOpen) toast(`Mừng ${prof.name} quay lại bếp`); }, wasOpen && !calm ? 1300 : 0);
}
function signedOut() { if (!user) return; clearTimeout(later); user = null; prof = { name: '', prefs: {} }; history = []; saved.owner = undefined; adopt({}); drawMe(); toast('Đã đăng xuất. Hẹn gặp lại bạn nha'); hero?.tokki.feel('sad', 3); }

quiet(slow.matches); drawTabs(); drawTray(); render(); drawCollect(); drawCart(); drawMe(); guide();
import('./account.js').then(async a => {
  cloud = a; a.db.auth.onAuthStateChange((ev, ses) => setTimeout(() => { if (ses?.user) signedIn(ses.user); else if (ev === 'SIGNED_OUT') signedOut(); }));
  const w = await a.ways(); $('withGoogle').hidden = $('or').hidden = !w.google;
}).catch(e => console.warn('Không tải được phần tài khoản', e.message));
try {
  const S = await import('./scene.js'); setCalm = S.setCalm; setCalm(calm);
  const bub = $('pitch'), art = $('heroArt'); let gone, bubX = 0, half = 0;
  const talk = (text, secs = 3, id) => {
    clearTimeout(gone); if (!text) { bub.hidden = true; return; } bub.firstElementChild.textContent = text; const b = bub.lastElementChild; b.hidden = !id; if (id) { b.textContent = `Lấy món, ${money(ITEMS[id].price)}`; b.onclick = () => { take(id); }; }
    bub.hidden = false; half = bub.offsetWidth / 2; bubX = -1; anim(bub.firstElementChild, [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.06)', opacity: 1 }, { transform: 'none' }], 300); if (art.dataset.seen) speak(text); gone = setTimeout(() => { bub.hidden = true; }, secs * 1000);
  };
  new IntersectionObserver(es => { if (es.at(-1).isIntersecting) art.dataset.seen = 1; else delete art.dataset.seen; }, { threshold: .4 }).observe(art);
  S.Hero.prototype.lines = Object.fromEntries(Object.entries(ITEMS).map(([id, v]) => [id, v.pitch]));
  hero = await S.Hero.make($('heroCanvas'), talk); art.classList.add('live'); hero.onMove = x => { if (bub.hidden) return; const w = hero.canvas.clientWidth, px = Math.round(Math.min(Math.max((x + 1) / 2 * w, half), w - half)); if (Math.abs(px - bubX) > 1) { bubX = px; bub.style.transform = `translateX(${px - half}px)`; } };
  if (user && prof.name) hero.hello = `${prof.name} ơi, bạn quay lại rồi! Hôm nay ăn gì nè?`;
  art.addEventListener('pointermove', e => { if (hero.auth) return; const b = art.getBoundingClientRect(); hero.point((e.clientX - b.left) / b.width * 2 - 1, (e.clientY - b.top) / b.height * 2 - 1); });
  $('heroCanvas').addEventListener('click', e => { if (hero.auth) return; const w = hero.hit(e.clientX, e.clientY); if (w) { sfx(w === 'tokki' ? 'squeak' : 'pop'); hero.tap(w); } });
  const tail = document.querySelector('.say .tail'); let tx = 0;
  // chỉ dựng cảnh bếp khi sắp cuộn tới, để điện thoại mở trang nhanh
  await new Promise(go => new IntersectionObserver((es, o) => { if (es.at(-1).isIntersecting) { o.disconnect(); go(); } }, { rootMargin: '500px' }).observe($('phoi')));
  kitchen = await S.Kitchen.make(cv, { offer, say: (t, id) => say(t, id && addAct(id), true), move: x => { const s = tail.parentElement, r = Math.round(x * cv.clientWidth / 2), m = s.offsetWidth / 2 - 34, v = Math.min(Math.max(r, -m), m); if (Math.abs(v - tx) > 1) { tx = v; tail.style.transform = `translateX(${v}px) rotate(45deg)`; } } });
  kitchen.tokki.wear(FRIENDS.some(f => f.id === me.who && L.unlocked(f, me)) ? me.who : 'bep'); kitchen.spice(spice); kitchen.sync(box, chosen);
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); kitchen.react('hi'); } }, { threshold: .5 }).observe(cv);
} catch (err) { console.error(err); if (!kitchen) $('stage').classList.add('no3d'); }
if (location.hostname === 'localhost') Object.assign(window, { tokki: { get kitchen() { return kitchen; }, get hero() { return hero; }, get box() { return box; }, get me() { return me; }, get user() { return user; }, add, drawMe } }); // để kiểm thử
