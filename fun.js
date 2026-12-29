// Âm thanh tự tổng hợp, giọng Tokki, và các hiệu ứng nhỏ dùng chung.
const quiet = () => document.documentElement.classList.contains('calm');
let on = (() => { try { return localStorage.tokkiVoice === '1'; } catch { return false; } })(), ac;
export function voice(v) { if (v === undefined) return on; on = v; try { localStorage.tokkiVoice = v ? '1' : '0'; } catch { /* không lưu được thì thôi */ } if (!v) window.speechSynthesis?.cancel(); }
function beep(f, to, at, d, type = 'triangle', vol = .12) { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02); }
const TUNE = { pop: [[520, 880, 0, .09]], drop: [[340, 170, 0, .13], [620, 760, .1, .08]], out: [[620, 240, 0, .18]], turn: [[440, 660, 0, .07], [660, 880, .07, .07]], no: [[260, 180, 0, .14, 'square', .05], [220, 140, .15, .18, 'square', .05]], squeak: [[900, 1700, 0, .08, 'sine'], [1500, 1000, .09, .1, 'sine']], win: [[523, 523, 0, .1], [659, 659, .09, .1], [784, 784, .18, .1], [1047, 1047, .27, .2]], lid: [[200, 90, .45, .2], [300, 340, .9, .06], [320, 360, 1.1, .06], [340, 400, 1.3, .06], [380, 460, 1.5, .06]] };
export function sfx(name) { if (!on) return; ac ??= new AudioContext(); if (ac.state === 'suspended') ac.resume(); const k = .94 + Math.random() * .12; for (const [f, to, ...r] of TUNE[name]) beep(f * k, to * k, ...r); }
/** Đọc bằng giọng Việt có sẵn trong máy, nâng cao cho ra tiếng thỏ; máy không có giọng Việt thì kêu líu lo. */
export function speak(text) {
  if (!on || document.hidden) return; const v = window.speechSynthesis?.getVoices().find(x => x.lang?.toLowerCase().startsWith('vi'));
  if (v) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); Object.assign(u, { voice: v, lang: v.lang, pitch: 1.9, rate: 1.12, volume: .9 }); speechSynthesis.speak(u); return; }
  ac ??= new AudioContext(); text.split(/\s+/).slice(0, 14).forEach((w, i) => { const f = 620 + (w.charCodeAt(0) * 37 + w.length * 61) % 420; beep(f, f * 1.18, i * .11, .08, 'sine', .07); });
}
window.speechSynthesis?.getVoices();
/** Chạy hoạt cảnh nhỏ bằng WAAPI, tự bỏ qua khi tắt chuyển động. */
export const anim = (el, frames, duration, delay = 0) => (el && !quiet() ? el.animate(frames, { duration, delay, easing: 'cubic-bezier(.3,1.2,.5,1)', fill: 'backwards' }) : null);
const last = new WeakMap();
/** Số chạy dần tới giá trị mới. */
export function count(el, to, show, from = last.get(el) ?? to) { last.set(el, to); if (from === to || quiet()) { el.textContent = show(to); return; } const t0 = performance.now(), step = t => { if (last.get(el) !== to) return; const k = Math.min(1, (t - t0) / 420); el.textContent = show(Math.round(from + (to - from) * (1 - (1 - k) ** 3))); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); anim(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.16)' }, { transform: 'none' }], 320); }
const PATH = { heart: 'M32 54C8 38 6 26 8 18c3-10 17-12 24 0 7-12 21-10 24 0 2 8 0 20-24 36z', star: 'M32 6l8 17 19 2-14 13 4 19-17-10-17 10 4-19L5 25l19-2z' };
/** Tim, sao bắn ra từ chỗ chạm hoặc giữa một nút. */
export function burst(where, kind, n) {
  if (quiet()) return; let x = where.clientX, y = where.clientY; if (where instanceof Element) { const r = where.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; } const home = document.querySelector('dialog[open]') ?? document.body;
  for (let i = 0; i < n; i++) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), a = Math.PI * 2 * (i + Math.random() * .6) / n, d = 26 + Math.random() * 34; s.setAttribute('viewBox', '0 0 64 64'); s.setAttribute('class', `bit ${kind}`); s.innerHTML = `<path d="${PATH[kind]}"/>`; home.append(s); s.animate([{ transform: `translate(${x - 8}px,${y - 8}px) scale(.2)`, opacity: 1 }, { transform: `translate(${x - 8 + Math.cos(a) * d}px,${y - 8 + Math.sin(a) * d - 12}px) scale(1) rotate(${a * 40}deg)`, opacity: 1, offset: .55 }, { transform: `translate(${x - 8 + Math.cos(a) * d * 1.1}px,${y + Math.sin(a) * d + 14}px) scale(.3)`, opacity: 0 }], { duration: 520 + Math.random() * 180, easing: 'cubic-bezier(.2,.8,.4,1)' }).finished.then(() => s.remove(), () => s.remove()); }
}
