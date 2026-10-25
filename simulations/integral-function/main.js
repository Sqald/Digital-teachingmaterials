'use strict';

/*
 * 定積分で表された関数（数Ⅱ (6) 積分）
 * F(x) ＝ ∫ₐˣ f(t) dt ＝ G(x) − G(a)（G は f の原始関数）。F′(x) ＝ f(x)。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const FNS = [
  { f: (t) => 2 * t, G: (t) => t * t, gs: 't²' },
  { f: (t) => t * t - 2 * t, G: (t) => t ** 3 / 3 - t * t, gs: 't³/3 − t²' },
  { f: (t) => (t - 1) * (t - 3), G: (t) => t ** 3 / 3 - 2 * t * t + 3 * t, gs: 't³/3 − 2t² ＋ 3t' },
  { f: () => 1, G: (t) => t, gs: 't' },
];
const state = { fn: 1, a: 0, x: 3, playing: false };
const lesson = { answer: 'show', lock: false };
const p1 = new Plane($('g1'), { equal: false, xmin: -2, xmax: 5, ymin: -3, ymax: 6, pad: { l: 30, r: 10, t: 8, b: 20 } });
const p2 = new Plane($('g2'), { equal: false, xmin: -2, xmax: 5, ymin: -4, ymax: 8, pad: { l: 30, r: 10, t: 8, b: 20 } });
const F = (x) => FNS[state.fn].G(x) - FNS[state.fn].G(state.a);
function draw() {
  const { f } = FNS[state.fn], a = state.a, x = state.x, hidden = lesson.answer !== 'show';
  p1.begin(); p1.grid(); p1.axes();
  const lo = Math.min(a, x), hi = Math.max(a, x);
  for (let t = lo; t < hi; t += 0.02) { const v = f(t + 0.01), sign = (x >= a ? 1 : -1) * Math.sign(v); p1.rect(t, 0, Math.min(t + 0.02, hi), v, { fill: sign >= 0 ? 'rgba(31,122,209,0.3)' : 'rgba(208,64,43,0.3)' }); }
  p1.func(f, { color: COLORS.ink, width: 2.5 });
  p1.segment(a, -3, a, 6, { color: COLORS.second, width: 1.5, dash: [4, 4] }); p1.text('a', a, -2.8, { dx: 4, size: 12, bold: true, color: COLORS.second });
  p1.segment(x, -3, x, 6, { color: COLORS.warm, width: 2 }); p1.point(x, f(x), { r: 5, color: COLORS.warm, label: `f(x) ＝ ${fmt(f(x), 2)}` });
  p2.begin(); p2.grid(); p2.axes();
  if (!hidden) p2.func(F, { color: 'rgba(138,79,209,0.35)', width: 2 });
  const pts = []; for (let t = a; (x >= a ? t <= x : t >= x); t += (x >= a ? 0.02 : -0.02)) pts.push([t, F(t)]); pts.push([x, F(x)]);
  p2.poly(pts, { color: COLORS.third, width: 3 });
  p2.func((t) => F(x) + f(x) * (t - x), { color: COLORS.warm, width: 1.5, dash: [5, 4] });
  p2.point(x, F(x), { r: 6, color: COLORS.third, label: `F(x) ＝ ${hidden ? '？' : fmt(F(x), 3)}` });
  p2.point(a, 0, { r: 4, color: COLORS.second });
}
const redraw = redrawer(draw);
function update() {
  const { gs, f } = FNS[state.fn], hidden = lesson.answer !== 'show', { a, x } = state;
  document.querySelectorAll('#fnSeg button').forEach((b) => { b.classList.toggle('active', Number(b.dataset.f) === state.fn); b.disabled = lesson.lock && Number(b.dataset.f) !== state.fn; });
  for (const k of ['a', 'x']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = fmt(state[k], 2); }
  $('aR').disabled = lesson.lock;
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : '▶ x を動かす';
  $('calc').innerHTML = `原始関数 G(t) ＝ ${gs}<br>F(x) ＝ G(x) − G(a) ＝ <b></b><br>x ＝ ${fmt(x, 2)} のとき F(x) ＝ <span></span><br>F′(x) ＝ f(x) ＝ ${fmt(f(x), 3)}（下のグラフの接線の傾き）`;
  hideable($('calc').querySelector('b'), `${gs.replace(/t/g, 'x')} − (${fmt(FNS[state.fn].G(a), 3)})`, hidden);
  hideable($('calc').querySelector('span'), fmt(F(x), 4), hidden);
  redraw();
}
let last = 0;
function tick(now) { if (!state.playing) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; state.x += dt * 0.8; if (state.x > 5) { state.x = 5; state.playing = false; } update(); requestAnimationFrame(tick); }
$('playBtn').addEventListener('click', () => { state.playing = !state.playing; if (state.playing) { if (state.x >= 5) state.x = state.a; last = performance.now(); requestAnimationFrame(tick); } update(); });
document.querySelectorAll('#fnSeg button').forEach((b) => b.addEventListener('click', () => { state.fn = Number(b.dataset.f); update(); }));
for (const k of ['a', 'x']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('integral-function', (v, { entered }) => {
  if (entered) { const f = Number(v.fn); if (v.fn !== '' && v.fn !== null && FNS[f]) state.fn = f; const a = Number(v.a); if (v.a !== null && v.a !== '' && Number.isFinite(a)) state.a = a; state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
