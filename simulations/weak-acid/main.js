'use strict';

/*
 * 電離平衡と電離度（化学 (2) 電離平衡）
 * Ka ＝ 2.7 × 10⁻⁵ mol/L。α は Ka ＝ cα²/(1 − α) の 2 次方程式の正の解（水の電離は考えない）。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const KA = 2.7e-5;
const state = { lc: -1, g: 'alpha' };
const lesson = { answer: 'show', lock: false };
const alpha = (c) => (-KA + Math.sqrt(KA * KA + 4 * KA * c)) / (2 * c);
const sup = (n) => String(n).replace(/-/g, '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
const sci = (v) => { const e = Math.floor(Math.log10(v) + 1e-9); return `${fmt(v / 10 ** e, 2)} × 10${sup(e)}`; };
const plane = new Plane($('plane'), { equal: false, xmin: -4, xmax: 0, ymin: 0, ymax: 1, pad: { l: 40, r: 10, t: 10, b: 26 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const sc = $('scene'), sctx = sc.getContext('2d');
function drawScene() {
  const hidden = lesson.answer !== 'show';
  const r = sc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; sc.width = Math.max(1, r.width * dpr); sc.height = Math.max(1, r.height * dpr); sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, c = 10 ** state.lc, a = alpha(c), n = Math.round(a * 100); sctx.clearRect(0, 0, W, H);
  const g = Math.min(W, H - 30) / 10;
  for (let i = 0; i < 100; i++) { const x = (i % 10 + 0.5) * g + (W - 10 * g) / 2, y = (Math.floor(i / 10) + 0.5) * g + 4, ion = i < n && !hidden; sctx.fillStyle = ion ? '#d0402b' : '#7a8a9a'; sctx.beginPath(); sctx.arc(x, y, g * 0.3, 0, 7); sctx.fill(); if (ion) { sctx.fillStyle = '#1f7ad1'; sctx.beginPath(); sctx.arc(x + g * 0.28, y - g * 0.28, g * 0.14, 0, 7); sctx.fill(); } }
  sctx.fillStyle = '#1f2933'; sctx.font = `12px ${Plot.FONT}`; sctx.textAlign = 'center'; sctx.fillText(hidden ? '100 個のうち電離しているのは？' : `100 個のうち 約 ${n} 個が電離（赤＋青）`, W / 2, H - 8);
}
function draw() {
  const hidden = lesson.answer !== 'show';
  drawScene();
  if (state.g === 'alpha') plane.setView({ xmin: -4, xmax: 0, ymin: 0, ymax: 0.5 }); else plane.setView({ xmin: -4, xmax: 0, ymin: 0, ymax: 5 });
  plane.begin(); plane.grid(); plane.axes({ ox: -4, oy: 0, xFormat: (v) => `10${sup(v)}`, yFormat: (v) => fmt(v, 2) });
  sketch.draw();
  if (!hidden) {
    if (state.g === 'alpha') { plane.func((x) => alpha(10 ** x), { color: COLORS.main, width: 2.5 }); plane.func((x) => Math.sqrt(KA / 10 ** x), { color: 'rgba(31,122,209,0.5)', width: 1.5, dash: [5, 4] }); plane.text('α ≒ √(Ka/c)（点線）', -3.9, 0.47, { size: 11, color: COLORS.main }); plane.segment(-4, 0.5, 0, 0.5, { color: '#9aa5b1' }); }
    else { plane.func((x) => -Math.log10(10 ** x * alpha(10 ** x)), { color: COLORS.main, width: 2.5 }); plane.func((x) => -x, { color: '#9aa5b1', width: 2 }); }
  }
  const c = 10 ** state.lc; plane.point(state.lc, hidden ? plane.r.ymin : state.g === 'alpha' ? alpha(c) : -Math.log10(c * alpha(c)), { r: 6, color: COLORS.warm });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', c = 10 ** state.lc, a = alpha(c), h = c * a;
  document.querySelectorAll('#gSeg button').forEach((b) => b.classList.toggle('active', b.dataset.g === state.g));
  $('cR').value = state.lc; $('cV').textContent = `${sci(c)}`;
  $('calc').innerHTML = `c ＝ ${sci(c)} mol/L、Ka ＝ 2.7 × 10⁻⁵<br>電離度 α：<b></b><br>[H⁺] と pH：<span></span><br>同じ濃度の塩酸の pH：${fmt(-Math.log10(c), 2)}`;
  hideable($('calc').querySelector('b'), `${fmt(a, 4)}（近似 √(Ka/c) ＝ ${fmt(Math.sqrt(KA / c), 4)}）`, hidden);
  hideable($('calc').querySelector('span'), `[H⁺] ＝ cα ＝ ${sci(h)} mol/L、pH ＝ ${fmt(-Math.log10(h), 2)}`, hidden);
  redraw();
}
document.querySelectorAll('#gSeg button').forEach((b) => b.addEventListener('click', () => { state.g = b.dataset.g; sketch.clear(); update(); }));
$('cR').addEventListener('input', (e) => { state.lc = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('weak-acid', (v, { entered }) => {
  if (entered) { const x = Number(v.c); if (v.c !== null && v.c !== '' && v.c !== undefined && Number.isFinite(x) && x > 0) state.lc = Math.log10(x); if (v.graph === 'alpha' || v.graph === 'ph') state.g = v.graph; if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
