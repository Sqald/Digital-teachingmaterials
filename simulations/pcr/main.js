'use strict';

/*
 * PCR 法と DNA の増幅（生物 (1) 遺伝子を扱う技術）
 * 1 サイクルで N → N(1 ＋ e·s)、s ＝ 1 − N/上限（材料が減ると頭打ち、上限 10¹² のめやす）。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const CAP = 1e12;
const state = { n: 0, d0: 1, e: 1, phase: 0, anim: 0, playing: false };
const lesson = { answer: 'show', lock: false };
function amount(n) { let N = state.d0; for (let i = 0; i < n; i++) N = N * (1 + state.e * Math.max(0, 1 - N / CAP)); return N; }
const sup = (k) => String(k).replace(/-/g, '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
const sci = (v) => { if (v < 1e4) return fmt(v, 0); const e = Math.floor(Math.log10(v)); return `${fmt(v / 10 ** e, 2)} × 10${sup(e)}`; };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 40, ymin: 0, ymax: 13, pad: { l: 40, r: 10, t: 10, b: 24 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const sc = $('scene'), sctx = sc.getContext('2d');
function drawScene() {
  const r = sc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; sc.width = Math.max(1, r.width * dpr); sc.height = Math.max(1, r.height * dpr); sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, t = state.anim; sctx.clearRect(0, 0, W, H);
  // 温度のグラフ（1 サイクル）
  const gx = 30, gy = 20, gw = W - 50, gh = H * 0.3, T = (u) => (u < 0.3 ? 95 : u < 0.55 ? 55 : 72), Y = (v) => gy + gh - ((v - 40) / 60) * gh;
  sctx.strokeStyle = '#c3cad2'; sctx.strokeRect(gx, gy, gw, gh); sctx.strokeStyle = COLORS.red; sctx.lineWidth = 2.5; sctx.beginPath(); for (let i = 0; i <= 100; i++) { const u = i / 100; const x = gx + u * gw, y = Y(T(u)); i ? sctx.lineTo(x, y) : sctx.moveTo(x, y); } sctx.stroke();
  sctx.fillStyle = '#1f2933'; sctx.font = `11px ${Plot.FONT}`; sctx.textAlign = 'center'; [['① 95℃ はなす', 0.15, 95], ['② 55℃ プライマー', 0.42, 55], ['③ 72℃ のばす', 0.78, 72]].forEach(([n, u, v]) => sctx.fillText(n, gx + u * gw, Y(v) - 6));
  sctx.fillStyle = COLORS.warm; sctx.beginPath(); sctx.arc(gx + t * gw, Y(T(t)), 5, 0, 7); sctx.fill();
  // DNA
  const y1 = H * 0.55, y2 = H * 0.8, x0 = W * 0.12, x1 = W * 0.88, sep = t < 0.3 ? (t / 0.3) * 30 : 30, ext = t < 0.55 ? 0 : Math.min(1, (t - 0.55) / 0.4);
  sctx.lineWidth = 5; sctx.strokeStyle = '#1f7ad1'; sctx.beginPath(); sctx.moveTo(x0, y1 - sep / 2); sctx.lineTo(x1, y1 - sep / 2); sctx.stroke(); sctx.beginPath(); sctx.moveTo(x0, y1 + sep / 2 + 30); sctx.lineTo(x1, y1 + sep / 2 + 30); sctx.stroke();
  if (t >= 0.3) { sctx.strokeStyle = '#e2703a'; sctx.lineWidth = 5; sctx.beginPath(); sctx.moveTo(x0, y1 - sep / 2 + 9); sctx.lineTo(x0 + (x1 - x0) * (0.12 + 0.88 * ext), y1 - sep / 2 + 9); sctx.stroke(); sctx.beginPath(); sctx.moveTo(x1, y1 + sep / 2 + 21); sctx.lineTo(x1 - (x1 - x0) * (0.12 + 0.88 * ext), y1 + sep / 2 + 21); sctx.stroke(); }
  sctx.fillStyle = '#5b6672'; sctx.font = `11px ${Plot.FONT}`; sctx.textAlign = 'left'; sctx.fillText('青：もとの鎖　橙：プライマー ＋ 新しい鎖', 10, H - 8);
  if (t >= 0.55) { sctx.fillStyle = '#9a4ab0'; sctx.beginPath(); sctx.arc(x0 + (x1 - x0) * (0.12 + 0.88 * ext), y1 - sep / 2 + 9, 8, 0, 7); sctx.fill(); }
}
function draw() {
  const hidden = lesson.answer !== 'show';
  drawScene();
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => `${v}`, yFormat: (v) => `10^${v}` });
  plane.text('サイクル →', 39.5, 0.4, { size: 10, color: '#5b6672', align: 'right' });
  sketch.draw();
  const pts = []; for (let i = 0; i <= 40; i++) pts.push([i, Math.log10(amount(i))]);
  if (!hidden) plane.poly(pts, { color: COLORS.main, width: 2.5 }); else plane.poly(pts.slice(0, state.n + 1), { color: COLORS.main, width: 2.5 });
  plane.point(state.n, Math.log10(amount(state.n)), { r: 6, color: COLORS.warm });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', N = amount(state.n);
  for (const [id, k, d] of [['nR', 'n', 0], ['d0R', 'd0', 0], ['eR', 'e', 2]]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = fmt(state[k], d); }
  $('calc').innerHTML = `${state.n} サイクル後の DNA：${sci(N)}<br>2ⁿ で計算すると：<b></b><br>30 サイクルで何倍：<span></span>`;
  hideable($('calc').querySelector('b'), `${state.d0} × 2^${state.n} ＝ ${sci(state.d0 * 2 ** state.n)}${N < state.d0 * 2 ** state.n * 0.99 ? '（効率・頭打ちで少なくなる）' : ''}`, hidden);
  hideable($('calc').querySelector('span'), `2³⁰ ≒ ${sci(2 ** 30)} 倍（効率 ${fmt(state.e, 2)} なら ${sci((1 + state.e) ** 30)} 倍）`, hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.anim += dt * 0.5; if (state.anim >= 1) { state.anim = 0; state.playing = false; state.n = Math.min(40, state.n + 1); update(); } else drawScene(); } requestAnimationFrame(loop); }
$('goBtn').addEventListener('click', () => { if (state.n < 40) { state.anim = 0; state.playing = true; } });
$('resetBtn').addEventListener('click', () => { state.n = 0; state.anim = 0; state.playing = false; update(); });
for (const [id, k] of [['nR', 'n'], ['d0R', 'd0'], ['eR', 'e']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('pcr', (v, { entered }) => {
  if (entered) { for (const k of ['n', 'd0', 'e']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
