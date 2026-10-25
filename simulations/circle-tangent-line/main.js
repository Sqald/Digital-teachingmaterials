'use strict';

/*
 * 円の接線の方程式（数Ⅱ (2) 図形と方程式）
 * x² ＋ y² ＝ r² 上の点 (x₁, y₁) での接線 x₁x ＋ y₁y ＝ r²。
 * 円外の点 Q(p, q) からの接線の接点：OQ ＝ d、OQ の向き φ、cos α ＝ r/d として、接点 ＝ r(cos(φ ± α), sin(φ ± α))。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const G = window.Geom;
const $ = (id) => document.getElementById(id);
const state = { mode: 'on', r: 5, P: { x: 3, y: 4 }, Q: { x: 7, y: 1 } };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -9, xmax: 11, ymin: -8, ymax: 8 });
draggable(plane, [
  { get: () => state.P, set: (x, y) => { const a = Math.atan2(y, x); state.P = { x: state.r * Math.cos(a), y: state.r * Math.sin(a) }; // 格子点に近ければ合わせる
    for (let i = -state.r; i <= state.r; i++) for (let j = -state.r; j <= state.r; j++) if (Math.abs(i * i + j * j - state.r * state.r) < 1e-9 && Math.hypot(state.P.x - i, state.P.y - j) < 0.35) state.P = { x: i, y: j };
    update(); }, enabled: () => state.mode === 'on' },
  { get: () => state.Q, set: (x, y) => { state.Q = { x: Math.round(x * 2) / 2, y: Math.round(y * 2) / 2 }; update(); }, enabled: () => state.mode === 'out' },
], () => {});
const s = (v) => (v >= 0 ? `＋ ${fmt(v, 2)}` : `− ${fmt(-v, 2)}`);
function line(x1, y1) { return `${fmt(x1, 2)}x ${s(y1)}y ＝ ${fmt(state.r * state.r, 2)}`; }
function tanPts() { const { Q, r } = state, d = Math.hypot(Q.x, Q.y); if (d <= r + 1e-9) return null; const f = Math.atan2(Q.y, Q.x), al = Math.acos(r / d); return [f + al, f - al].map((t) => ({ x: r * Math.cos(t), y: r * Math.sin(t) })); }
function drawLine(T, col) { const { r } = state; if (Math.abs(T.y) > 1e-9) plane.func((x) => (r * r - T.x * x) / T.y, { color: col, width: 2.5 }); else plane.segment(r * r / T.x, -8, r * r / T.x, 8, { color: col, width: 2.5 }); }
function draw() {
  const hidden = lesson.answer !== 'show', { r } = state;
  plane.begin(); plane.grid(); plane.axes();
  plane.circle(0, 0, r, { color: COLORS.ink, width: 2.5 });
  if (state.mode === 'on') {
    const P = state.P;
    plane.segment(0, 0, P.x, P.y, { color: COLORS.soft, width: 1.5, dash: [5, 4] });
    if (!hidden) { drawLine(P, COLORS.red); G.angleMark(plane, { x: 0, y: 0 }, P, { x: P.x - P.y, y: P.y + P.x }, { r: 12, color: COLORS.red }); }
    plane.point(P.x, P.y, { r: 7, color: COLORS.warm, label: `P(${fmt(P.x, 2)}, ${fmt(P.y, 2)})` });
  } else {
    const Q = state.Q, T = tanPts();
    if (T && !hidden) T.forEach((t, i) => { drawLine(t, i ? COLORS.main : COLORS.red); plane.point(t.x, t.y, { r: 5, color: i ? COLORS.main : COLORS.red, label: `T${i + 1}` }); plane.segment(0, 0, t.x, t.y, { color: COLORS.soft, width: 1, dash: [4, 4] }); });
    plane.point(Q.x, Q.y, { r: 7, color: COLORS.warm, label: `Q(${fmt(Q.x, 1)}, ${fmt(Q.y, 1)})` });
  }
  plane.point(0, 0, { r: 3, color: COLORS.soft });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { r } = state;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('rR').value = r; $('rV').textContent = fmt(r, 1); $('rR').disabled = lesson.lock;
  $('note').textContent = state.mode === 'on' ? '点 P を円周にそってドラッグできます（格子点でピタッと止まる）。' : '点 Q をドラッグできます。円の内側に入れると接線は引けません。';
  if (state.mode === 'on') {
    const P = state.P;
    $('calc').innerHTML = `円：x² ＋ y² ＝ ${fmt(r * r, 2)}<br>接点 P(${fmt(P.x, 3)}, ${fmt(P.y, 3)})<br>接線：<b></b><br><small>OP の傾き ${Math.abs(P.x) > 1e-9 ? fmt(P.y / P.x, 3) : 'なし'}、接線の傾き ${Math.abs(P.y) > 1e-9 ? fmt(-P.x / P.y, 3) : 'なし（y 軸に平行）'}（かけて −1）</small>`;
    hideable($('calc').querySelector('b'), line(P.x, P.y), hidden);
  } else {
    const T = tanPts(), Q = state.Q;
    if (!T) { $('calc').innerHTML = `Q が円の内側（または円周上）にあるので、2 本の接線は引けない`; }
    else {
      $('calc').innerHTML = `円：x² ＋ y² ＝ ${fmt(r * r, 2)}、Q(${fmt(Q.x, 1)}, ${fmt(Q.y, 1)})<br>接点を (x₁, y₁) とすると ${fmt(Q.x, 1)}x₁ ${s(Q.y)}y₁ ＝ ${fmt(r * r, 2)}<br>T₁：<b></b><br>T₂：<span></span><br>接線の長さ QT ＝ √(OQ² − r²) ＝ ${fmt(Math.sqrt(Q.x * Q.x + Q.y * Q.y - r * r), 3)}`;
      hideable($('calc').querySelector('b'), `(${fmt(T[0].x, 3)}, ${fmt(T[0].y, 3)})、${line(T[0].x, T[0].y)}`, hidden);
      hideable($('calc').querySelector('span'), `(${fmt(T[1].x, 3)}, ${fmt(T[1].y, 3)})、${line(T[1].x, T[1].y)}`, hidden);
    }
  }
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
$('rR').addEventListener('input', (e) => { const k = Number(e.target.value) / state.r; state.r = Number(e.target.value); state.P = { x: state.P.x * k, y: state.P.y * k }; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('circle-tangent-line', (v, { entered }) => {
  if (entered) { if (v.mode === 'on' || v.mode === 'out') state.mode = v.mode; const r = Number(v.r); if (v.r !== null && v.r !== '' && Number.isFinite(r)) { state.r = r; state.P = { x: r * 0.6, y: r * 0.8 }; } }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
