'use strict';

/*
 * 整式の割り算と剰余の定理（数Ⅱ (1) 高次方程式）
 * P(x) を x − a でわる組立除法：b₃ ＝ c₃、b₂ ＝ c₂ ＋ a b₃、b₁ ＝ c₁ ＋ a b₂、R ＝ c₀ ＋ a b₁。Q(x) ＝ b₃x² ＋ b₂x ＋ b₁、R ＝ P(a)。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { c3: 1, c2: -2, c1: -5, c0: 6, a: 2 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: -5, xmax: 5, ymin: -20, ymax: 20 });
const P = (x) => state.c3 * x ** 3 + state.c2 * x * x + state.c1 * x + state.c0;
function poly(cs, v = 'x') {
  const deg = cs.length - 1; let s = '';
  cs.forEach((c, i) => { const e = deg - i; if (Math.abs(c) < 1e-12) return; const sign = c < 0 ? ' − ' : s ? ' ＋ ' : ''; const ac = Math.abs(c); const coef = ac === 1 && e > 0 ? '' : fmt(ac, 2); s += `${s || c >= 0 ? sign : '−'}${coef}${e > 0 ? v : ''}${e > 1 ? `<sup>${e}</sup>` : ''}`; });
  return s || '0';
}
function syn() { const { c3, c2, c1, c0, a } = state, b3 = c3, b2 = c2 + a * b3, b1 = c1 + a * b2, R = c0 + a * b1; return { b3, b2, b1, R }; }
function draw() {
  const s = syn(), hidden = lesson.answer !== 'show';
  plane.begin(); plane.grid(); plane.axes();
  plane.func(P, { color: COLORS.main, width: 3 });
  plane.segment(state.a, -20, state.a, 20, { color: COLORS.soft, width: 1.2, dash: [5, 4] });
  if (!hidden) { plane.segment(state.a, 0, state.a, s.R, { color: COLORS.red, width: 4 }); plane.point(state.a, s.R, { r: 6, color: COLORS.red, label: `(${fmt(state.a, 1)}, ${fmt(s.R, 2)})` }); }
  plane.text(`x ＝ ${fmt(state.a, 1)}`, state.a, -19, { dx: 4, size: 12, color: COLORS.soft });
}
const redraw = redrawer(draw);
function update() {
  const s = syn(), hidden = lesson.answer !== 'show', { c3, c2, c1, c0, a } = state;
  for (const k of ['c3', 'c2', 'c1', 'c0', 'a']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = fmt(state[k], 1); $(`${k}R`).disabled = lesson.lock && k !== 'a'; }
  const h = (v) => (hidden ? '？' : fmt(v, 2));
  $('syn').innerHTML = `<table class="syn"><tr><td class="c">${fmt(a, 2)}</td><td>${c3}</td><td>${c2}</td><td>${c1}</td><td>${c0}</td></tr><tr><td class="c"></td><td></td><td>${h(a * s.b3)}</td><td>${h(a * s.b2)}</td><td>${h(a * s.b1)}</td></tr><tr><td></td><td>${h(s.b3)}</td><td>${h(s.b2)}</td><td>${h(s.b1)}</td><td class="r">${h(s.R)}</td></tr></table>`;
  $('calc').innerHTML = `P(x) ＝ ${poly([c3, c2, c1, c0])}<br>わる式：x ${a >= 0 ? '−' : '＋'} ${fmt(Math.abs(a), 2)}<br>商 Q(x) ＝ <b></b><br>余り R ＝ <span></span><br>P(${fmt(a, 2)}) ＝ ${fmt(P(a), 3)}${Math.abs(P(a)) < 1e-9 ? '<br><b style="color:#23885b">割り切れる → x − a は P(x) の因数</b>' : ''}`;
  hideable($('calc').querySelector('b'), poly([s.b3, s.b2, s.b1]), hidden);
  hideable($('calc').querySelector('span'), fmt(s.R, 3), hidden);
  redraw();
}
for (const k of ['c3', 'c2', 'c1', 'c0', 'a']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('polynomial-division', (v, { entered }) => {
  if (entered) for (const k of ['c3', 'c2', 'c1', 'c0', 'a']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
