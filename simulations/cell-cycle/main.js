'use strict';

/*
 * 細胞周期と DNA 量（生物基礎 (1) 遺伝情報の分配）
 * DNA 量（相対値）：G₁ 2、S で 2 → 4 に直線でふえる、G₂・M 4、分裂で 2。
 * 200 個の細胞は周期の中の位置を一様にばらばらに選ぶ（年齢分布の偏りは考えない、めやす）。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { g1: 10, s: 8, g2: 4, m: 2, t: 0.3, cells: [] };
const lesson = { answer: 'show', lock: false };
const T = () => state.g1 + state.s + state.g2 + state.m;
const PH = [['G₁', '#7a8a9a'], ['S', '#1f7ad1'], ['G₂', '#2f9a4a'], ['M', COLORS.red]];
function phaseAt(x) { const a = state.g1, b = a + state.s, c = b + state.g2; return x < a ? 0 : x < b ? 1 : x < c ? 2 : 3; }
function dna(t) { const x = ((t % T()) + T()) % T(), a = state.g1, b = a + state.s; return x < a ? 2 : x < b ? 2 + (2 * (x - a)) / state.s : 4; }
function sample() { state.cells = Array.from({ length: 200 }, () => Math.random() * T()); }
sample();
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 48, ymin: 0, ymax: 5, pad: { l: 30, r: 10, t: 10, b: 26 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const pc = $('pop'), pctx = pc.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show', TT = T();
  plane.setView({ xmin: 0, xmax: 2 * TT, ymin: 0, ymax: 5 }); plane.begin();
  let x = 0; for (let k = 0; k < 2; k++) [state.g1, state.s, state.g2, state.m].forEach((d, i) => { plane.rect(x, 0, x + d, 5, { fill: PH[i][1] + '18' }); plane.text(PH[i][0], x + d / 2, 4.75, { size: 11, color: PH[i][1], align: 'center' }); x += d; });
  plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => `${v}h`, yFormat: (v) => `${v}` });
  sketch.draw();
  const now = state.t * 2 * TT;
  if (!hidden) { const pts = []; for (let i = 0; i <= 800; i++) { const t = (2 * TT * i) / 800; pts.push([t, dna(t)]); if (Math.abs(((t % TT) + TT) % TT - TT) < (2 * TT) / 800 && i < 800) pts.push([t, 2]); } plane.poly(pts, { color: COLORS.main, width: 2.5 }); }
  plane.point(now, hidden ? 0.15 : dna(now), { r: 6, color: COLORS.warm });
  // 集団
  const r = pc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; pc.width = Math.max(1, r.width * dpr); pc.height = Math.max(1, r.height * dpr); pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height; pctx.clearRect(0, 0, W, H);
  const cnt = [0, 0, 0, 0]; state.cells.forEach((c) => cnt[phaseAt(c)]++);
  const g = Math.max(2, Math.min(W / 20, (H - 60) / 10)); state.cells.slice().sort((a, b) => a - b).forEach((c, i) => { pctx.fillStyle = PH[phaseAt(c)][1]; pctx.beginPath(); pctx.arc((i % 20 + 0.5) * g, (Math.floor(i / 20) + 0.5) * g, g * 0.38, 0, 7); pctx.fill(); });
  pctx.font = `12px ${Plot.FONT}`; pctx.textAlign = 'left'; PH.forEach(([n, col], i) => { pctx.fillStyle = col; pctx.fillText(`${n}：${cnt[i]} 個`, 6 + (i % 2) * W * 0.5, g * 10 + 22 + Math.floor(i / 2) * 18); });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', TT = T(), cnt = [0, 0, 0, 0]; state.cells.forEach((c) => cnt[phaseAt(c)]++);
  for (const [id, k] of [['g1R', 'g1'], ['sR', 's'], ['g2R', 'g2'], ['mR', 'm']]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = `${fmt(state[k], 1)}h`; $(id).disabled = lesson.lock; }
  $('tR').value = state.t; $('tV').textContent = `${fmt(state.t * 2 * TT, 1)}h`;
  $('calc').innerHTML = `細胞周期の長さ ${fmt(TT, 1)} 時間<br>今の時期：${PH[phaseAt((state.t * 2 * TT) % TT)][0]} 期、DNA 量：<b></b><br>M 期の細胞 ${cnt[3]} 個 / 200 個 → M 期の長さの見つもり：<span></span>`;
  hideable($('calc').querySelector('b'), fmt(dna(state.t * 2 * TT), 2), hidden);
  hideable($('calc').querySelector('span'), `${fmt(TT, 1)} × ${cnt[3]}/200 ＝ ${fmt((TT * cnt[3]) / 200, 2)} 時間（本当は ${fmt(state.m, 1)} 時間）`, hidden);
  redraw();
}
for (const [id, k] of [['g1R', 'g1'], ['sR', 's'], ['g2R', 'g2'], ['mR', 'm']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); sample(); update(); });
$('tR').addEventListener('input', (e) => { state.t = Number(e.target.value); update(); });
$('sampleBtn').addEventListener('click', () => { sample(); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('cell-cycle', (v, { entered }) => {
  if (entered) { for (const k of ['g1', 's', 'g2', 'm']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x) && x > 0) state[k] = x; } sample(); if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
