'use strict';

/*
 * 相加平均と相乗平均の関係（数Ⅱ (1) 式と証明）
 * 半円：直径 a ＋ b、分点から立てた垂線の長さ h は h² ＝ ab（方べき・相似）→ h ＝ √ab ≦ 半径 (a ＋ b)/2。
 * 長方形 a × b と同じ面積の正方形（1 辺 √ab）：まわりの長さ 2(a ＋ b) ≧ 4√ab。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 'semi', a: 6, b: 2, x: 2 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -1, xmax: 11, ymin: -1, ymax: 6.5 });
function draw() {
  const { a, b } = state, am = (a + b) / 2, gm = Math.sqrt(a * b), hidden = lesson.answer !== 'show';
  plane.begin();
  if (state.mode === 'semi') {
    plane.setView({ xmin: -0.8, xmax: a + b + 0.8, ymin: -1.2, ymax: am + 1.2 }); plane.begin(); plane.grid();
    const c = am, pts = []; for (let t = 0; t <= Math.PI + 1e-9; t += 0.02) pts.push([c + am * Math.cos(t), am * Math.sin(t)]);
    plane.poly(pts, { color: COLORS.ink, width: 2.5 }); plane.segment(0, 0, a + b, 0, { color: COLORS.ink, width: 2.5 });
    plane.segment(0, 0, a, 0, { color: COLORS.main, width: 5 }); plane.segment(a, 0, a + b, 0, { color: COLORS.red, width: 5 });
    plane.text(`a ＝ ${fmt(a, 1)}`, a / 2, 0, { dy: 16, align: 'center', size: 13, bold: true, color: COLORS.main });
    plane.text(`b ＝ ${fmt(b, 1)}`, a + b / 2, 0, { dy: 16, align: 'center', size: 13, bold: true, color: COLORS.red });
    plane.segment(a, 0, a, gm, { color: COLORS.second, width: 4 });
    plane.segment(c, 0, c, am, { color: COLORS.warm, width: 4, dash: [6, 4] });
    plane.segment(c, 0, a, gm, { color: COLORS.soft, width: 1.2, dash: [4, 4] });
    plane.text(hidden ? '√ab ＝ ？' : `√ab ＝ ${fmt(gm, 2)}`, a, gm / 2, { dx: 8, size: 13, bold: true, color: COLORS.second });
    plane.text(hidden ? '(a＋b)/2 ＝ ？' : `(a＋b)/2 ＝ ${fmt(am, 2)}`, c, am, { dy: -12, align: 'center', size: 13, bold: true, color: COLORS.warm });
    plane.point(c, 0, { r: 4, color: COLORS.warm });
  } else if (state.mode === 'rect') {
    const W = Math.max(a, gm) + Math.max(gm, 1) + 3;
    plane.setView({ xmin: -0.5, xmax: a + gm + 2, ymin: -1.5, ymax: Math.max(b, gm) + 1.5 }); plane.begin(); plane.grid();
    plane.rect(0, 0, a, b, { fill: 'rgba(31,122,209,0.15)', stroke: COLORS.main, width: 2.5 });
    plane.text(`${fmt(a, 1)} × ${fmt(b, 1)}`, a / 2, b / 2, { align: 'center', size: 13, bold: true, color: COLORS.main });
    const x0 = a + 1;
    plane.rect(x0, 0, x0 + gm, gm, { fill: 'rgba(35,136,91,0.15)', stroke: COLORS.second, width: 2.5 });
    plane.text(`1 辺 √ab ＝ ${fmt(gm, 2)}`, x0 + gm / 2, gm / 2, { align: 'center', size: 12, bold: true, color: COLORS.second });
    plane.text(`まわり ${fmt(2 * (a + b), 2)}`, a / 2, 0, { dy: 16, align: 'center', size: 12 });
    plane.text(hidden ? 'まわり ？' : `まわり ${fmt(4 * gm, 2)}`, x0 + gm / 2, 0, { dy: 16, align: 'center', size: 12 });
    void W;
  } else {
    plane.setView({ xmin: 0, xmax: 5, ymin: 0, ymax: 8 }); plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0 });
    plane.func((x) => (x > 0.05 ? x + 1 / x : NaN), { color: COLORS.main, width: 3 });
    plane.func((x) => x, { color: 'rgba(91,102,114,0.4)', width: 1.5, dash: [5, 4] });
    plane.func(() => 2, { color: COLORS.red, width: 1.8, dash: [6, 4] });
    const x = state.x;
    plane.point(x, x + 1 / x, { r: 7, color: COLORS.warm, label: `(${fmt(x, 2)}, ${fmt(x + 1 / x, 3)})` });
    if (!hidden) plane.point(1, 2, { r: 6, color: COLORS.red, label: '最小 (1, 2)', dy: 22 });
  }
}
const redraw = redrawer(draw);
function update() {
  const { a, b, x } = state, am = (a + b) / 2, gm = Math.sqrt(a * b), hidden = lesson.answer !== 'show';
  document.querySelectorAll('#modeSeg button').forEach((bt) => bt.classList.toggle('active', bt.dataset.m === state.mode));
  const g = state.mode === 'graph';
  $('aRow').hidden = $('bRow').hidden = g; $('xRow').hidden = !g;
  for (const k of ['a', 'b', 'x']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = fmt(state[k], 2); $(`${k}R`).disabled = lesson.lock; }
  $('bR').dataset.snap = String(a);
  if (!g) { $('calc').innerHTML = `相加平均 (a ＋ b) ÷ 2 ＝ ${fmt(am, 3)}<br>相乗平均 √(ab) ＝ √${fmt(a * b, 2)} ＝ <b></b><br>差：<span></span><br>${Math.abs(a - b) < 1e-9 ? '<b style="color:#23885b">a ＝ b なので等しい</b>' : ''}`; hideable($('calc').querySelector('b'), fmt(gm, 3), hidden); hideable($('calc').querySelector('span'), `${fmt(am - gm, 4)}（いつも 0 以上。(√a − √b)² ÷ 2 ＝ ${fmt((Math.sqrt(a) - Math.sqrt(b)) ** 2 / 2, 4)}）`, hidden); }
  else { $('calc').innerHTML = `x ＋ 1/x ＝ ${fmt(x, 2)} ＋ ${fmt(1 / x, 3)} ＝ ${fmt(x + 1 / x, 4)}<br>相加平均 ≧ 相乗平均 より x ＋ 1/x ≧ 2√(x · 1/x) ＝ 2<br>最小値：<b></b>`; hideable($('calc').querySelector('b'), '2（x ＝ 1/x、つまり x ＝ 1 のとき）', hidden); }
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((bt) => bt.addEventListener('click', () => { state.mode = bt.dataset.m; update(); }));
for (const k of ['a', 'b', 'x']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('am-gm', (v, { entered }) => {
  if (entered) { if (['semi', 'rect', 'graph'].includes(v.mode)) state.mode = v.mode; for (const k of ['a', 'b']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
