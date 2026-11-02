'use strict';

/*
 * 水のすがたと温度（小4 理科 金属、水、空気と温度：水の三態）
 * 熱する（めやす）：温度 ＝ 20 ＋ 95(1 − e^(−t/4.3))、100℃ に達したら 100℃ のまま。ふっとう後は水が 1 分に 3% へる。
 * 冷やす（氷と食塩水、めやす）：温度 ＝ −15 ＋ 35e^(−t/3)、0℃ に達してから 5 分かけてこおる（その間 0℃）、
 *   全部こおったあとは −15 ＋ 15e^(−(t − こおり終わり)/1.5)。こおった分だけ体積が 9% ふえる。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const cv = $('scene');
const fit = () => { const c = cv.getContext('2d'), r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, r.width, r.height); return [c, r.width, r.height]; };
const TMAX = { heat: 20, cool: 14 };
const TB = 4.3 * Math.log(95 / 15); // 100℃ になる時間
const T0 = 3 * Math.log(35 / 15), TF = T0 + 5; // こおり始め・こおり終わり
const state = { mode: 'heat', t: 0, play: false };
const lesson = { answer: 'show', graph: 'show', lock: false };
function temp(t, m = state.mode) {
  if (m === 'heat') return t < TB ? 20 + 95 * (1 - Math.exp(-t / 4.3)) : 100;
  if (t < T0) return -15 + 35 * Math.exp(-t / 3);
  if (t < TF) return 0;
  return -15 + 15 * Math.exp(-(t - TF) / 1.5);
}
const frozen = (t) => (t < T0 ? 0 : t < TF ? (t - T0) / (TF - T0) : 1);
const waterLeft = (t) => (t < TB ? 1 : Math.max(0.3, 1 - 0.03 * (t - TB)));
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 20, ymin: -20, ymax: 110, xLabel: '時間（分）', yLabel: '温度（℃）', pad: { l: 36, r: 12, t: 12, b: 26 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

const seeds = Array.from({ length: 40 }, (_, i) => [Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1, Math.abs(Math.sin(i * 78.233) * 43758.5453) % 1]);
function drawScene(now) {
  const [c, W, H] = fit(), t = state.t, T = temp(t);
  c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H);
  if (state.mode === 'heat') {
    const bx = W * 0.2, bw = W * 0.6, bb = H * 0.72, bh = H * 0.42, lv = bb - bh * 0.75 * waterLeft(t);
    c.fillStyle = `rgba(31,122,209,${0.25 + 0.15 * ((T - 20) / 80)})`; c.fillRect(bx, lv, bw, bb - lv);
    // あわ：40〜90℃ は小さなあわ（とけていた空気）、100℃ は大きなあわ（水蒸気）
    if (T > 40 && T < 99.5) { c.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < Math.round((T - 40) / 4); i++) { const s = seeds[i]; c.beginPath(); c.arc(bx + 4 + s[0] * (bw - 8), bb - 4 - s[1] * 20, 2, 0, 7); c.fill(); } }
    if (T >= 99.5) { c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 1.5; for (let i = 0; i < 18; i++) { const s = seeds[i], y = bb - (((now / 1000) * 0.6 + s[1]) % 1) * (bb - lv); c.beginPath(); c.arc(bx + 8 + s[0] * (bw - 16), y, 3 + 5 * s[1], 0, 7); c.stroke(); }
      // 水蒸気（見えない）と湯気（白い）
      c.fillStyle = COLORS.soft; c.font = `11px ${FONT}`; c.textAlign = 'left'; c.fillText('水蒸気（見えない）', bx + bw + 4, lv - 8);
      for (let i = 0; i < 10; i++) { const s = seeds[i + 20], ph = ((now / 1000) * 0.3 + s[0]) % 1; c.fillStyle = `rgba(200,205,210,${0.6 * (1 - ph)})`; c.beginPath(); c.arc(W * 0.5 + (s[1] - 0.5) * bw * 0.8, bx * 0 + H * 0.2 - ph * H * 0.15, 10 + ph * 12, 0, 7); c.fill(); }
      c.fillText('湯気（小さな水のつぶ）', W * 0.05, H * 0.06);
    }
    c.strokeStyle = COLORS.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(bx, bb - bh); c.lineTo(bx, bb); c.lineTo(bx + bw, bb); c.lineTo(bx + bw, bb - bh); c.stroke();
    c.fillStyle = '#5b6672'; c.fillRect(bx - 10, bb + 2, bw + 20, 6); c.fillStyle = '#ff7a2f'; c.beginPath(); c.moveTo(W * 0.45, H * 0.9); c.quadraticCurveTo(W * 0.5, H * 0.74, W * 0.55, H * 0.9); c.fill();
    c.fillStyle = '#c9d1d9'; c.fillRect(W * 0.42, H * 0.9, W * 0.16, H * 0.08);
  } else {
    const bx = W * 0.15, bw = W * 0.7, bb = H * 0.88, bh = H * 0.5, tx = W * 0.5, tw = W * 0.16, tb = H * 0.8, f = frozen(t), lv0 = tb - H * 0.3, lv = tb - H * 0.3 * (1 + 0.09 * f);
    c.fillStyle = 'rgba(200,225,240,0.6)'; c.fillRect(bx, bb - bh, bw, bh);
    c.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 30; i++) { const s = seeds[i]; c.fillRect(bx + s[0] * (bw - 18), bb - bh + s[1] * (bh - 18), 16, 14); }
    c.fillStyle = COLORS.soft; c.font = `11px ${FONT}`; c.textAlign = 'center'; c.fillText('氷と食塩水', bx + bw * 0.15, bb - bh - 6);
    c.fillStyle = 'rgba(31,122,209,0.35)'; c.fillRect(tx - tw / 2, lv, tw, tb - lv);
    c.fillStyle = 'rgba(235,245,255,0.95)'; const ih = (tb - lv) * f; c.fillRect(tx - tw / 2, tb - ih, tw, ih);
    c.strokeStyle = COLORS.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(tx - tw / 2, H * 0.12); c.lineTo(tx - tw / 2, tb); c.arc(tx, tb, tw / 2, Math.PI, 0, true); c.lineTo(tx + tw / 2, H * 0.12); c.stroke();
    c.strokeStyle = COLORS.red; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(tx - tw, lv0); c.lineTo(tx + tw, lv0); c.stroke(); c.setLineDash([]);
    c.fillStyle = COLORS.soft; c.textAlign = 'left'; c.fillText('はじめの水面', tx + tw + 2, lv0 + 4);
  }
  // 温度計
  const ttop = H * 0.08, tbot = H * 0.62, x = W * 0.9, th = tbot - ((Math.max(-20, T) + 20) / 130) * (tbot - ttop), hide = lesson.answer !== 'show';
  c.fillStyle = '#fff'; c.strokeStyle = COLORS.ink; c.lineWidth = 1.2; c.fillRect(x - 4, ttop, 8, tbot - ttop); c.strokeRect(x - 4, ttop, 8, tbot - ttop); c.fillStyle = COLORS.red; c.fillRect(x - 2, hide ? tbot : th, 4, hide ? 0 : tbot - th); c.beginPath(); c.arc(x, tbot + 6, 7, 0, 7); c.fill();
}
function drawGraph() {
  plane.setView({ xmax: TMAX[state.mode] });
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0, yFormat: (v) => `${v}` });
  [100, 0].forEach((y) => plane.segment(0, y, TMAX[state.mode], y, { color: 'rgba(208,64,43,0.35)', dash: [5, 4], width: 1.2 }));
  sketch.draw();
  if (lesson.graph !== 'hide') { const pts = []; for (let t = 0; t <= state.t + 1e-9; t += 0.05) pts.push([t, temp(t)]); pts.push([state.t, temp(state.t)]); plane.poly(pts, { color: COLORS.main, width: 3 }); plane.point(state.t, temp(state.t), { color: COLORS.main }); }
}
const redraw = redrawer(() => { drawScene(performance.now()); drawGraph(); });

function update() {
  const t = state.t, T = temp(t), m = state.mode;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === m); b.disabled = lesson.lock && b.dataset.m !== m; });
  $('tR').max = TMAX[m]; $('tR').value = t; $('tV').textContent = `${fmt(t, 1)} 分`;
  $('playBtn').textContent = state.play ? '⏸ 止める' : '▶ 実験を進める';
  $('graphStage').classList.toggle('covered', lesson.graph === 'hide');
  let shape;
  if (m === 'heat') shape = T < 99.5 ? (T > 40 ? '水（小さなあわが出てくる）' : '水') : '水 → 水蒸気（ふっとう中）';
  else { const f = frozen(t); shape = f === 0 ? '水' : f < 1 ? `水と氷（${fmt(f * 100, 0)}% こおった）` : '氷'; }
  $('calc').innerHTML = `温度：<b></b><br>すがた：<span></span>${m === 'cool' ? '<br>体積：<i></i>' : ''}`;
  hideable($('calc').querySelector('b'), `${fmt(T, 1)}℃`, lesson.answer !== 'show');
  hideable($('calc').querySelector('span'), shape, lesson.answer !== 'show');
  if (m === 'cool') hideable($('calc').querySelector('i'), `はじめの ${fmt(1 + 0.09 * frozen(t), 3)} 倍`, lesson.answer !== 'show');
  redraw();
}
let last = performance.now();
function tick(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.play) { state.t = Math.min(TMAX[state.mode], state.t + dt * 1.2); if (state.t >= TMAX[state.mode]) state.play = false; update(); } else redraw(); requestAnimationFrame(tick); }
requestAnimationFrame(tick);
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.t = 0; state.play = false; sketch.clear(); update(); }));
$('tR').addEventListener('input', (e) => { state.t = Number(e.target.value); update(); });
$('playBtn').addEventListener('click', () => { if (state.t >= TMAX[state.mode]) state.t = 0; state.play = !state.play; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('water-states-elem', (v, { entered }) => {
  if (entered) {
    if (['heat', 'cool'].includes(v.mode)) { if (v.mode !== state.mode) sketch.clear(); state.mode = v.mode; }
    if (num(v.time) !== null) state.t = Math.max(0, Math.min(TMAX[state.mode], num(v.time)));
    state.play = false;
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});
