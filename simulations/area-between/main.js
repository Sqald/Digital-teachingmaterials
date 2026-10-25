'use strict';

/*
 * 2つの曲線で囲まれた面積（数Ⅱ (6) 積分）
 * y ＝ ax² と y ＝ px ＋ q（放物線と直線）、または y ＝ ax² と y ＝ px² ＋ qx ＋ r（放物線どうし）。
 * 差 g(x) ＝ (2 つめ) − (1 つめ) ＝ kx² ＋ bx ＋ c、交点 α ＜ β。面積 ＝ |k|(β − α)³/6。数値積分（シンプソン）でも確かめる。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 'pl', a: 1, p: 1, q: 2, r: 4 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -5, xmax: 5, ymin: -4, ymax: 10 });
const f1 = (x) => state.a * x * x;
const f2 = (x) => (state.mode === 'pl' ? state.p * x + state.q : state.p * x * x + state.q * x + state.r);
function info() {
  const k = state.mode === 'pl' ? -state.a : state.p - state.a, b = state.mode === 'pl' ? state.p : state.q, c = state.mode === 'pl' ? state.q : state.r;
  if (Math.abs(k) < 1e-12) return null;
  const D = b * b - 4 * k * c;
  if (D <= 0) return { k, none: true };
  const x1 = (-b - Math.sqrt(D)) / (2 * k), x2 = (-b + Math.sqrt(D)) / (2 * k), al = Math.min(x1, x2), be = Math.max(x1, x2);
  const S = (Math.abs(k) * (be - al) ** 3) / 6;
  let num = 0; const N = 200, h = (be - al) / N; for (let i = 0; i <= N; i++) { const x = al + i * h, w = i === 0 || i === N ? 1 : i % 2 ? 4 : 2; num += w * Math.abs(f2(x) - f1(x)); } num *= h / 3;
  return { k, al, be, S, num };
}
function draw() {
  const I = info(), hidden = lesson.answer !== 'show';
  plane.begin(); plane.grid(); plane.axes();
  if (I && !I.none) { const top = []; const bot = []; for (let x = I.al; x <= I.be + 1e-9; x += (I.be - I.al) / 100) { top.push([x, Math.max(f1(x), f2(x))]); bot.push([x, Math.min(f1(x), f2(x))]); } plane.poly([...top, ...bot.reverse()], { close: true, fill: 'rgba(226,112,58,0.3)' }); }
  plane.func(f1, { color: COLORS.main, width: 3 }); plane.func(f2, { color: COLORS.red, width: 3 });
  if (I && !I.none) for (const x of [I.al, I.be]) { plane.segment(x, 0, x, f1(x), { color: COLORS.soft, width: 1, dash: [3, 3] }); plane.point(x, f1(x), { r: 5, color: COLORS.ink, label: hidden ? '' : `x ＝ ${fmt(x, 3)}` }); }
}
const redraw = redrawer(draw);
const cf = (v) => (v === 1 ? '' : v === -1 ? '−' : fmt(v, 2));
function sgn(v, s) { return Math.abs(v) < 1e-12 ? '' : `${v < 0 ? ' − ' : ' ＋ '}${Math.abs(v) === 1 && s ? '' : fmt(Math.abs(v), 2)}${s}`; }
function update() {
  const I = info(), hidden = lesson.answer !== 'show', { a, p, q, r } = state;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('rRow').hidden = state.mode === 'pl';
  for (const k of ['a', 'p', 'q', 'r']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = fmt(state[k], 2); $(`${k}R`).disabled = lesson.lock; }
  const e2 = state.mode === 'pl' ? `y ＝ ${cf(p)}x${sgn(q, '')}` : `y ＝ ${cf(p)}x²${sgn(q, 'x')}${sgn(r, '')}`;
  $('f1').innerHTML = `<span style="color:#1f7ad1">y ＝ ${cf(a)}x²</span>　<span style="color:#d0402b">${e2}</span>`;
  if (!I) { $('calc').textContent = 'x² の係数が同じなので、囲まれた部分ができません'; redraw(); return; }
  if (I.none) { $('calc').textContent = '2 つのグラフが 2 点で交わらないので、囲まれた部分がありません'; redraw(); return; }
  $('calc').innerHTML = `交点の x 座標：α ＝ <b></b>、β ＝ <span></span><br>差の x² の係数 k ＝ ${fmt(I.k, 2)}<br>面積 ＝ |k|(β − α)³ ÷ 6 ＝ ${fmt(Math.abs(I.k), 2)} × ${fmt(I.be - I.al, 3)}³ ÷ 6 ＝ <i></i><br><small>数値で積分した値：${hidden ? '？' : fmt(I.num, 4)}</small>`;
  hideable($('calc').querySelector('b'), fmt(I.al, 4), hidden); hideable($('calc').querySelector('span'), fmt(I.be, 4), hidden); hideable($('calc').querySelector('i'), fmt(I.S, 4), hidden);
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; if (state.mode === 'pp') { state.p = -1; state.q = 2; state.r = 4; } else { state.p = 1; state.q = 2; } update(); }));
for (const k of ['a', 'p', 'q', 'r']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('area-between', (v, { entered }) => {
  if (entered) { if (v.mode === 'pl' || v.mode === 'pp') state.mode = v.mode; for (const k of ['a', 'p', 'q', 'r']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
