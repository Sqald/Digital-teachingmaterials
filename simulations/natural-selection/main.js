'use strict';

/*
 * 自然選択と適応（生物 (2) 進化のしくみ）
 * 各世代：ハーディ・ワインベルグの割合で生まれ（DD・Dd が暗色、dd が明色）、生存率をかけて生き残った個体の遺伝子頻度が次の世代の p。
 * 環境を選ぶと生存率を標準の値（白っぽい幹：明 0.9・暗 0.6、黒っぽい幹：明 0.6・暗 0.9）にする。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { env: 'soot', sL: 0.6, sD: 0.9, p0: 0.01, p: 0.01, gens: [[0, 0.01]], playing: false };
const lesson = { answer: 'show', lock: false };
const GMAX = 60;
function next(p) { const q = 1 - p, dd = p * p * state.sD, Dd = 2 * p * q * state.sD, aa = q * q * state.sL, T = dd + Dd + aa; return (dd + Dd / 2) / T; }
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: GMAX, ymin: 0, ymax: 1, pad: { l: 34, r: 10, t: 10, b: 24 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const sc = $('scene'), sctx = sc.getContext('2d');
const rnd = (k) => Math.abs(Math.sin(k * 12.9898) * 43758.5453) % 1;
function moth(x, y, dark, s) { sctx.fillStyle = dark ? '#2a2420' : '#e8e4d8'; sctx.strokeStyle = dark ? '#111' : '#9a9488'; sctx.lineWidth = 1; for (const d of [-1, 1]) { sctx.beginPath(); sctx.ellipse(x + d * s * 0.55, y, s * 0.6, s * 0.4, d * 0.4, 0, 7); sctx.fill(); sctx.stroke(); } sctx.fillStyle = '#4a3a2a'; sctx.fillRect(x - 1.5, y - s * 0.4, 3, s * 0.8); }
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = sc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; sc.width = Math.max(1, r.width * dpr); sc.height = Math.max(1, r.height * dpr); sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, soot = state.env === 'soot';
  sctx.fillStyle = soot ? '#3a3632' : '#cfcabb'; sctx.fillRect(0, 0, W, H);
  for (let k = 0; k < 120; k++) { sctx.fillStyle = soot ? `rgba(20,18,16,${0.3 + rnd(k) * 0.4})` : `rgba(${150 + rnd(k) * 60},${170 + rnd(k + 1) * 50},${140 + rnd(k + 2) * 40},0.6)`; sctx.beginPath(); sctx.ellipse(rnd(k + 3) * W, rnd(k + 4) * H, 4 + rnd(k + 5) * 14, 2 + rnd(k + 6) * 6, rnd(k) * 3, 0, 7); sctx.fill(); }
  const p = state.p, darkFrac = 1 - (1 - p) ** 2;
  for (let k = 0; k < 30; k++) moth(20 + rnd(k + 50) * (W - 40), 20 + rnd(k + 80) * (H - 40), rnd(k + 110) < darkFrac, 11);
  sctx.fillStyle = 'rgba(255,255,255,0.85)'; sctx.fillRect(0, H - 22, W, 22); sctx.fillStyle = '#1f2933'; sctx.font = `12px ${Plot.FONT}`; sctx.textAlign = 'left'; sctx.fillText(`${state.gens.length - 1} 世代目：暗色型 ${hidden ? '？' : `${fmt(darkFrac * 100, 0)}%`}`, 8, H - 7);
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => `${v}`, yFormat: (v) => fmt(v, 1) });
  plane.text('世代 →', GMAX - 1, 0.05, { size: 10, color: '#5b6672', align: 'right' });
  sketch.draw();
  if (!hidden) { plane.poly(state.gens, { color: '#2a2420', width: 2.5 }); plane.poly(state.gens.map(([g, pp]) => [g, 1 - (1 - pp) ** 2]), { color: '#9a9488', width: 1.5, dash: [5, 4] }); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', p = state.p;
  document.querySelectorAll('#envSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.e === state.env); b.disabled = lesson.lock && b.dataset.e !== state.env; });
  for (const [id, k, d] of [['sLR', 'sL', 2], ['sDR', 'sD', 2], ['p0R', 'p0', 3]]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = fmt(state[k], d); $(id).disabled = lesson.lock; }
  $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 世代を進める';
  $('calc').innerHTML = `${state.gens.length - 1} 世代目<br>D の頻度：<b></b><br>暗色型の割合（DD ＋ Dd）：<span></span><br>（実線：D の頻度　点線：暗色型の割合）`;
  hideable($('calc').querySelector('b'), fmt(p, 3), hidden); hideable($('calc').querySelector('span'), `${fmt((1 - (1 - p) ** 2) * 100, 1)}%`, hidden);
  redraw();
}
let last = 0, acc = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { acc += dt; while (acc > 0.08 && state.gens.length <= GMAX) { acc -= 0.08; state.p = next(state.p); state.gens.push([state.gens.length, state.p]); } if (state.gens.length > GMAX) state.playing = false; update(); } requestAnimationFrame(loop); }
function reset() { state.p = state.p0; state.gens = [[0, state.p0]]; state.playing = false; }
document.querySelectorAll('#envSeg button').forEach((b) => b.addEventListener('click', () => { state.env = b.dataset.e; [state.sL, state.sD] = state.env === 'soot' ? [0.6, 0.9] : [0.9, 0.6]; reset(); update(); }));
for (const [id, k] of [['sLR', 'sL'], ['sDR', 'sD'], ['p0R', 'p0']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); reset(); update(); });
$('goBtn').addEventListener('click', () => { if (state.gens.length > GMAX) reset(); state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { reset(); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('natural-selection', (v, { entered }) => {
  if (entered) { if (v.env === 'clean' || v.env === 'soot') { state.env = v.env; [state.sL, state.sD] = state.env === 'soot' ? [0.6, 0.9] : [0.9, 0.6]; } const x = Number(v.p0); if (v.p0 !== null && v.p0 !== '' && v.p0 !== undefined && Number.isFinite(x)) state.p0 = x; reset(); if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
