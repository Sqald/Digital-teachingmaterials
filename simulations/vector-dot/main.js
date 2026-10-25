'use strict';

/*
 * ベクトルの内積（数C (1) 平面上のベクトル）
 * a・b ＝ a₁b₁ ＋ a₂b₂ ＝ |a||b| cos θ。b の a への正射影の長さ（符号つき）＝ a・b ÷ |a|。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const G = window.Geom;
const $ = (id) => document.getElementById(id);
const state = { a: { x: 4, y: 1 }, b: { x: 2, y: 3 }, proj: true };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -6, xmax: 6, ymin: -5, ymax: 5 });
draggable(plane, ['a', 'b'].map((k) => ({ get: () => state[k], set: (x, y) => { if (lesson.lock && k === 'a') return; state[k] = { x: Math.round(x), y: Math.round(y) }; update(); } })), () => {});
function draw() {
  const { a, b } = state, hidden = lesson.answer !== 'show', la = Math.hypot(a.x, a.y);
  plane.begin(); plane.grid(); plane.axes();
  if (state.proj && la > 0) {
    const k = (a.x * b.x + a.y * b.y) / (la * la), P = { x: a.x * k, y: a.y * k };
    plane.line(0, 0, a.x, a.y, { color: 'rgba(31,122,209,0.25)', width: 1 });
    plane.segment(b.x, b.y, P.x, P.y, { color: COLORS.soft, width: 1.5, dash: [4, 4] });
    if (!hidden) plane.segment(0, 0, P.x, P.y, { color: k >= 0 ? COLORS.second : COLORS.red, width: 6 });
  }
  plane.vector(0, 0, a.x, a.y, { color: COLORS.main, width: 3 }); plane.vector(0, 0, b.x, b.y, { color: COLORS.warm, width: 3 });
  if (la > 0 && Math.hypot(b.x, b.y) > 0) G.angleMark(plane, a, { x: 0, y: 0 }, b, { r: 26, color: COLORS.third, label: `${fmt(G.angleAt(a, { x: 0, y: 0 }, b), 1)}°`, labelGap: 18 });
  plane.text(`a(${a.x}, ${a.y})`, a.x, a.y, { dx: 8, dy: -8, size: 13, bold: true, color: COLORS.main });
  plane.text(`b(${b.x}, ${b.y})`, b.x, b.y, { dx: 8, dy: -8, size: 13, bold: true, color: COLORS.warm });
}
const redraw = redrawer(draw);
function update() {
  const { a, b } = state, hidden = lesson.answer !== 'show', la = Math.hypot(a.x, a.y), lb = Math.hypot(b.x, b.y), d = a.x * b.x + a.y * b.y, th = la && lb ? G.angleAt(a, { x: 0, y: 0 }, b) : 0;
  $('projChk').checked = state.proj;
  $('calc').innerHTML = `|a| ＝ ${fmt(la, 3)}、|b| ＝ ${fmt(lb, 3)}、θ ＝ ${fmt(th, 2)}°<br>成分で：a・b ＝ ${a.x}×${b.x} ＋ ${a.y}×${b.y} ＝ <b></b><br>角度で：|a||b|cos θ ＝ ${fmt(la, 3)} × ${fmt(lb, 3)} × ${fmt(Math.cos((th * Math.PI) / 180), 4)} ＝ <span></span><br>影の長さ ＝ a・b ÷ |a| ＝ <i></i>${d === 0 && la && lb ? '<br><b style="color:#23885b">a・b ＝ 0 → 垂直</b>' : ''}`;
  hideable($('calc').querySelector('b'), String(d), hidden);
  hideable($('calc').querySelector('span'), fmt(la * lb * Math.cos((th * Math.PI) / 180), 3), hidden);
  hideable($('calc').querySelector('i'), la ? fmt(d / la, 3) : '－', hidden);
  redraw();
}
$('projChk').addEventListener('change', (e) => { state.proj = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('vector-dot', (v, { entered }) => {
  if (entered && v.reset) { state.a = { x: 4, y: 1 }; state.b = { x: 2, y: 3 }; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
