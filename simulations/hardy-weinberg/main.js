'use strict';

/*
 * 遺伝子頻度（生物 (2) 進化のしくみ）
 * 「次の世代」：今の p で 1000 個体をつくり（配偶子を 2 つずつ無作為に選ぶ）、数えた遺伝子頻度を次の p にする（大きな集団なのでほぼ変わらない）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { p: 0.7, gens: [] };
const lesson = { answer: 'show', lock: false };
const CA = '#1f7ad1', CH = '#9a4ab0', CB = '#d0402b';
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 1, ymin: 0, ymax: 1, pad: { l: 34, r: 10, t: 10, b: 24 } });
const sq = $('sq'), sctx = sq.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show', p = state.p, q = 1 - p;
  const r = sq.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; sq.width = Math.max(1, r.width * dpr); sq.height = Math.max(1, r.height * dpr); sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, s = Math.min(W, H) - 50, x0 = 36, y0 = 30; sctx.clearRect(0, 0, W, H);
  const cell = (x, y, w, h, col, t) => { sctx.fillStyle = col + '40'; sctx.fillRect(x, y, w, h); sctx.strokeStyle = '#fff'; sctx.lineWidth = 2; sctx.strokeRect(x, y, w, h); if (w > 30 && h > 18) { sctx.fillStyle = '#1f2933'; sctx.font = `700 13px ${Plot.FONT}`; sctx.textAlign = 'center'; sctx.fillText(t, x + w / 2, y + h / 2 + 5); } };
  cell(x0, y0, s * p, s * p, CA, hidden ? 'AA' : `AA ${fmt(p * p, 3)}`); cell(x0 + s * p, y0, s * q, s * p, CH, hidden ? 'Aa' : `Aa ${fmt(p * q, 3)}`); cell(x0, y0 + s * p, s * p, s * q, CH, hidden ? 'Aa' : `Aa ${fmt(p * q, 3)}`); cell(x0 + s * p, y0 + s * p, s * q, s * q, CB, hidden ? 'aa' : `aa ${fmt(q * q, 3)}`);
  sctx.fillStyle = '#1f2933'; sctx.font = `12px ${Plot.FONT}`; sctx.textAlign = 'center'; sctx.fillText(`A：p ＝ ${fmt(p, 3)}`, x0 + (s * p) / 2, y0 - 8); sctx.fillText(`a：q ＝ ${fmt(q, 3)}`, x0 + s * p + (s * q) / 2, y0 - 8);
  sctx.save(); sctx.translate(x0 - 10, y0 + (s * p) / 2); sctx.rotate(-Math.PI / 2); sctx.fillText('A', 0, 0); sctx.restore(); sctx.save(); sctx.translate(x0 - 10, y0 + s * p + (s * q) / 2); sctx.rotate(-Math.PI / 2); sctx.fillText('a', 0, 0); sctx.restore();
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => fmt(v, 1), yFormat: (v) => fmt(v, 1) });
  if (!hidden) { plane.func((x) => x * x, { color: CA, width: 2.5 }); plane.func((x) => 2 * x * (1 - x), { color: CH, width: 2.5 }); plane.func((x) => (1 - x) ** 2, { color: CB, width: 2.5 }); plane.text('AA', 0.9, 0.82, { size: 12, bold: true, color: CA }); plane.text('Aa', 0.5, 0.55, { size: 12, bold: true, color: CH, align: 'center' }); plane.text('aa', 0.06, 0.9, { size: 12, bold: true, color: CB }); }
  plane.segment(p, 0, p, 1, { color: 'rgba(226,112,58,0.7)', width: 2 });
  state.gens.forEach((g, i) => plane.point(g, 0.03 + i * 0.03, { r: 3, color: '#1f2933' }));
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', p = state.p, q = 1 - p;
  $('pR').value = p; $('pV').textContent = fmt(p, 3); $('qqR').value = q * q; $('qqV').textContent = fmt(q * q, 4); $('pR').disabled = $('qqR').disabled = lesson.lock;
  $('calc').innerHTML = `p ＝ ${fmt(p, 3)}、q ＝ 1 − p ＝ ${fmt(q, 3)}<br>AA：<b data-k="AA"></b><br>Aa：<b data-k="Aa"></b><br>aa：<b data-k="aa"></b>${state.gens.length ? `<br>世代ごとの p：${state.gens.map((g) => fmt(g, 3)).join(' → ')}` : ''}`;
  const v = { AA: `p² ＝ ${fmt(p * p, 4)}`, Aa: `2pq ＝ ${fmt(2 * p * q, 4)}`, aa: `q² ＝ ${fmt(q * q, 4)}` };
  $('calc').querySelectorAll('b[data-k]').forEach((b) => hideable(b, v[b.dataset.k], hidden));
  redraw();
}
$('pR').addEventListener('input', (e) => { state.p = Number(e.target.value); state.gens = []; update(); });
$('qqR').addEventListener('input', (e) => { state.p = 1 - Math.sqrt(Number(e.target.value)); state.gens = []; update(); });
$('genBtn').addEventListener('click', () => { if (!state.gens.length) state.gens.push(state.p); let A = 0; for (let i = 0; i < 2000; i++) if (Math.random() < state.p) A++; state.p = A / 2000; state.gens.push(state.p); if (state.gens.length > 12) state.gens.shift(); update(); });
$('resetBtn').addEventListener('click', () => { state.gens = []; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('hardy-weinberg', (v, { entered }) => {
  if (entered) { const x = Number(v.p); if (v.p !== null && v.p !== '' && v.p !== undefined && Number.isFinite(x)) state.p = Math.max(0, Math.min(1, x)); const q2 = Number(v.aa); if (v.aa !== null && v.aa !== '' && v.aa !== undefined && Number.isFinite(q2)) state.p = 1 - Math.sqrt(Math.max(0, Math.min(1, q2))); state.gens = []; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
