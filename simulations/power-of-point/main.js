'use strict';

/*
 * 方べきの定理（数A (3) 図形の性質）
 * 点 P を通り向き θ の直線 P ＋ t(cos θ, sin θ) と円 |X − O| ＝ r の交点は、t² ＋ 2bt ＋ q ＝ 0（b ＝ (P − O)・d、q ＝ |P − O|² − r²）の解。
 * PA・PB ＝ |t₁ t₂| ＝ |q| ＝ |OP² − r²|（直線の向きによらない）。接線の長さ PT ＝ √(OP² − r²)。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const G = window.Geom;
const $ = (id) => document.getElementById(id);
const state = { r: 3, P: { x: 6, y: 1 }, t1: 172, t2: 20, tan: true };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -6, xmax: 9, ymin: -5.5, ymax: 5.5 });
draggable(plane, [{ get: () => state.P, set: (x, y) => { if (lesson.lock) return; state.P = { x: Math.round(x * 4) / 4, y: Math.round(y * 4) / 4 }; update(); } }], () => {});
function cut(th) {
  const d = { x: Math.cos(G.rad(th)), y: Math.sin(G.rad(th)) }, P = state.P, b = P.x * d.x + P.y * d.y, q = P.x * P.x + P.y * P.y - state.r * state.r, D = b * b - q;
  if (D < 0) return null;
  const t1 = -b - Math.sqrt(D), t2 = -b + Math.sqrt(D);
  return { X: { x: P.x + d.x * t1, y: P.y + d.y * t1 }, Y: { x: P.x + d.x * t2, y: P.y + d.y * t2 }, t1, t2, d };
}
function draw() {
  const P = state.P, hidden = lesson.answer !== 'show', op2 = P.x * P.x + P.y * P.y, out = op2 > state.r * state.r;
  plane.begin(); plane.grid();
  plane.circle(0, 0, state.r, { color: COLORS.ink, width: 2.5, fill: 'rgba(31,122,209,0.06)' });
  plane.point(0, 0, { r: 4, color: COLORS.soft, label: 'O' });
  const L = [cut(state.t1), cut(state.t2)], cols = [COLORS.red, COLORS.main], names = [['A', 'B'], ['C', 'D']];
  L.forEach((c, i) => {
    const d = { x: Math.cos(G.rad([state.t1, state.t2][i])), y: Math.sin(G.rad([state.t1, state.t2][i])) };
    plane.line(P.x, P.y, P.x + d.x, P.y + d.y, { color: `${cols[i]}55`, width: 1.2 });
    if (!c) return;
    plane.segment(P.x, P.y, c.X.x, c.X.y, { color: cols[i], width: 4 });
    plane.segment(P.x, P.y, c.Y.x, c.Y.y, { color: cols[i], width: 2, dash: [7, 4] });
    plane.point(c.X.x, c.X.y, { r: 5, color: cols[i], label: names[i][0] }); plane.point(c.Y.x, c.Y.y, { r: 5, color: cols[i], label: names[i][1] });
  });
  if (out && state.tan) {
    const d = Math.sqrt(op2), a = Math.atan2(P.y, P.x), b = Math.acos(state.r / d), T = { x: state.r * Math.cos(a + b), y: state.r * Math.sin(a + b) };
    plane.segment(P.x, P.y, T.x, T.y, { color: COLORS.second, width: 3 });
    plane.segment(0, 0, T.x, T.y, { color: COLORS.soft, width: 1, dash: [4, 4] });
    G.angleMark(plane, { x: 0, y: 0 }, T, P, { r: 10, color: COLORS.second });
    plane.point(T.x, T.y, { r: 5, color: COLORS.second, label: 'T' });
  }
  plane.point(P.x, P.y, { r: 7, color: COLORS.warm, label: 'P' });
  void hidden;
}
const redraw = redrawer(draw);
function update() {
  const P = state.P, hidden = lesson.answer !== 'show', op2 = P.x * P.x + P.y * P.y, out = op2 > state.r * state.r, c1 = cut(state.t1), c2 = cut(state.t2);
  for (const k of ['r', 't1', 't2']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = k === 'r' ? fmt(state[k], 1) : `${fmt(state[k], 0)}°`; }
  $('rR').disabled = lesson.lock;
  $('tanChk').checked = state.tan;
  const pr = (c, a, b) => (c ? `P${a}・P${b} ＝ ${fmt(Math.abs(c.t1), 2)} × ${fmt(Math.abs(c.t2), 2)} ＝ <b></b>` : `直線が円と交わらない`);
  $('calc').innerHTML = `P は円の${out ? '外' : '内'}側<br><span style="color:#d0402b">${pr(c1, 'A', 'B')}</span><br><span style="color:#1f7ad1">${pr(c2, 'C', 'D')}</span>${out ? `<br><span style="color:#23885b">PT² ＝ <b></b></span>` : ''}<br>|OP² − r²| ＝ |${fmt(op2, 2)} − ${fmt(state.r * state.r, 2)}| ＝ ${fmt(Math.abs(op2 - state.r * state.r), 3)}`;
  const bs = $('calc').querySelectorAll('b');
  let k = 0;
  if (c1) hideable(bs[k++], fmt(Math.abs(c1.t1 * c1.t2), 3), hidden);
  if (c2) hideable(bs[k++], fmt(Math.abs(c2.t1 * c2.t2), 3), hidden);
  if (out) hideable(bs[k++], `${fmt(Math.sqrt(op2 - state.r ** 2), 3)}² ＝ ${fmt(op2 - state.r ** 2, 3)}`, hidden);
  redraw();
}
for (const k of ['r', 't1', 't2']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('tanChk').addEventListener('change', (e) => { state.tan = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('power-of-point', (v, { entered }) => {
  if (entered) {
    if (v.where === 'in') state.P = { x: 1, y: 0.75 }; else if (v.where === 'out') state.P = { x: 6, y: 1 };
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
