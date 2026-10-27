'use strict';

/*
 * アミノ酸とタンパク質（化学 (5) 高分子化合物）
 * 電荷の平均をヘンダーソン・ハッセルバルヒの式で計算。pKa（25℃）：
 * グリシン 2.34・9.60、アラニン 2.34・9.69、グルタミン酸 2.19・4.25（側鎖）・9.67、リシン 2.18・8.95・10.53（側鎖）。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const AA = [
  { n: 'グリシン', acid: [2.34], base: [9.60], col: '#7a8a9a', pI: 5.97, kind: '中性アミノ酸' },
  { n: 'アラニン', acid: [2.34], base: [9.69], col: '#2f9a4a', pI: 6.02, kind: '中性アミノ酸' },
  { n: 'グルタミン酸', acid: [2.19, 4.25], base: [9.67], col: COLORS.red, pI: 3.22, kind: '酸性アミノ酸（側鎖に −COOH）' },
  { n: 'リシン', acid: [2.18], base: [8.95, 10.53], col: COLORS.main, pI: 9.74, kind: '塩基性アミノ酸（側鎖に −NH₂）' },
];
const charge = (a, pH) => a.base.reduce((s, pk) => s + 1 / (1 + 10 ** (pH - pk)), 0) - a.acid.reduce((s, pk) => s + 1 / (1 + 10 ** (pk - pH)), 0);
const state = { pH: 6, t: 0, playing: false };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 14, ymin: -2.2, ymax: 2.2, pad: { l: 30, r: 10, t: 10, b: 24 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const ec = $('ep'), ectx = ec.getContext('2d');
function drawEP() {
  const r = ec.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; ec.width = Math.max(1, r.width * dpr); ec.height = Math.max(1, r.height * dpr); ectx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height; ectx.clearRect(0, 0, W, H);
  const x0 = W * 0.1, x1 = W * 0.9, mid = (x0 + x1) / 2; ectx.fillStyle = '#fbfaf5'; ectx.fillRect(x0, H * 0.08, x1 - x0, H * 0.84); ectx.strokeStyle = '#c3cad2'; ectx.strokeRect(x0, H * 0.08, x1 - x0, H * 0.84);
  ectx.fillStyle = '#d0402b'; ectx.fillRect(x1, H * 0.08, 8, H * 0.84); ectx.fillStyle = '#1f7ad1'; ectx.fillRect(x0 - 8, H * 0.08, 8, H * 0.84);
  ectx.fillStyle = '#1f2933'; ectx.font = `11px ${Plot.FONT}`; ectx.textAlign = 'center'; ectx.fillText('陰極（−）', x0, H * 0.06); ectx.fillText('陽極（＋）', x1, H * 0.06);
  ectx.strokeStyle = '#9aa5b1'; ectx.setLineDash([3, 3]); ectx.beginPath(); ectx.moveTo(mid, H * 0.1); ectx.lineTo(mid, H * 0.9); ectx.stroke(); ectx.setLineDash([]);
  AA.forEach((a, i) => { const y = H * (0.22 + i * 0.2), q = charge(a, state.pH), dx = -q * state.t * (x1 - x0) * 0.42; ectx.fillStyle = a.col; ectx.beginPath(); ectx.ellipse(mid + dx, y, 8, 6, 0, 0, 7); ectx.fill(); ectx.fillStyle = '#1f2933'; ectx.textAlign = 'left'; ectx.fillText(a.n, x0 + 4, y - 10); });
}
function draw() {
  const hidden = lesson.answer !== 'show';
  drawEP();
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => `${v}`, yFormat: (v) => fmt(v, 1) });
  plane.text('pH', 13.6, -0.3, { size: 11, color: '#5b6672' });
  sketch.draw();
  if (!hidden) AA.forEach((a) => { plane.func((x) => charge(a, x), { color: a.col, width: 2.5 }); plane.point(a.pI, 0, { r: 4, color: a.col }); });
  plane.segment(state.pH, -2.2, state.pH, 2.2, { color: 'rgba(226,112,58,0.6)', width: 1.5 });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show';
  $('pR').value = state.pH; $('pV').textContent = fmt(state.pH, 2); $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 電圧をかける';
  $('calc').innerHTML = `pH ${fmt(state.pH, 2)} のとき：<br>${AA.map((a, i) => `${a.n}（${a.kind}）：<span data-i="${i}"></span>`).join('<br>')}`;
  $('calc').querySelectorAll('span[data-i]').forEach((s) => { const a = AA[Number(s.dataset.i)], q = charge(a, state.pH); hideable(s, `電荷 ${q > 0 ? '＋' : ''}${fmt(q, 2)} → ${Math.abs(q) < 0.05 ? 'ほとんど動かない' : q > 0 ? '陰極へ' : '陽極へ'}（等電点 ${a.pI}）`, hidden); });
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.t = Math.min(1, state.t + dt * 0.3); if (state.t >= 1) state.playing = false; update(); } requestAnimationFrame(loop); }
$('pR').addEventListener('input', (e) => { state.pH = Number(e.target.value); state.t = 0; state.playing = false; update(); });
$('goBtn').addEventListener('click', () => { if (state.t >= 1) state.t = 0; state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { state.t = 0; state.playing = false; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('amino-acids', (v, { entered }) => {
  if (entered) { const x = Number(v.pH); if (v.pH !== null && v.pH !== '' && v.pH !== undefined && Number.isFinite(x)) state.pH = x; state.t = 0; state.playing = false; if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
