'use strict';

/*
 * 熱の伝わり方と熱平衡（物理基礎 (2) 熱）
 * 長さ 30 cm の棒の 1 次元熱伝導 ∂T/∂t ＝ α ∂²T/∂x²（陽解法）。まわりへ熱はにげない（側面は断熱）。
 * heat：左はしを 100℃ に保ち、右はしは断熱。contact：左半分 80℃・右半分 20℃ でつなぎ、両はし断熱 → 50℃ に近づく。
 * 熱拡散率 α（m²/s）の目安：銅 1.1e-4、アルミ 9.7e-5、鉄 2.3e-5、ガラス 3.4e-7、木 1.0e-7。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const MAT = { cu: { n: '銅', a: 1.1e-4 }, al: { n: 'アルミニウム', a: 9.7e-5 }, fe: { n: '鉄', a: 2.3e-5 }, glass: { n: 'ガラス', a: 3.4e-7 }, wood: { n: '木', a: 1.0e-7 } };
const N = 61, Lr = 0.3, dx = Lr / (N - 1);
const state = { mode: 'heat', k: 'cu', T: [], time: 0, speed: 60, playing: false };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 30, ymin: 0, ymax: 110, pad: { l: 40, r: 10, t: 8, b: 22 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
function reset() { state.time = 0; state.T = Array.from({ length: N }, (_, i) => (state.mode === 'heat' ? (i === 0 ? 100 : 20) : i < (N - 1) / 2 ? 80 : i === (N - 1) / 2 ? 50 : 20)); }
function step(simDt) {
  const a = MAT[state.k].a, dtMax = (0.4 * dx * dx) / a; let left = simDt;
  while (left > 0) {
    const dt = Math.min(dtMax, left), T = state.T, nT = T.slice(), c = (a * dt) / (dx * dx);
    for (let i = 1; i < N - 1; i++) nT[i] = T[i] + c * (T[i + 1] - 2 * T[i] + T[i - 1]);
    if (state.mode === 'heat') nT[0] = 100; else nT[0] = T[0] + 2 * c * (T[1] - T[0]);
    nT[N - 1] = T[N - 1] + 2 * c * (T[N - 2] - T[N - 1]);
    state.T = nT; left -= dt; state.time += dt;
  }
}
const color = (t) => { const u = Math.max(0, Math.min(1, (t - 20) / 80)); return `hsl(${220 - 220 * u},75%,${50 + 5 * (1 - u)}%)`; };
const rc = $('rod'), rctx = rc.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = rc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; rc.width = Math.max(1, r.width * dpr); rc.height = Math.max(1, r.height * dpr); rctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, x0 = 40, w = W - 80;
  rctx.clearRect(0, 0, W, H);
  for (let i = 0; i < N; i++) { rctx.fillStyle = color(state.T[i]); rctx.fillRect(x0 + (i / N) * w, H * 0.3, w / N + 1, H * 0.4); }
  rctx.strokeStyle = '#1f2933'; rctx.strokeRect(x0, H * 0.3, w, H * 0.4);
  if (state.mode === 'heat') { rctx.fillStyle = '#e2703a'; rctx.beginPath(); rctx.moveTo(x0 - 30, H * 0.85); rctx.quadraticCurveTo(x0 - 18, H * 0.2, x0 - 6, H * 0.85); rctx.fill(); rctx.fillStyle = '#1f2933'; rctx.font = `11px ${Plot.FONT}`; rctx.textAlign = 'center'; rctx.fillText('100℃', x0 - 18, H * 0.98); }
  rctx.fillStyle = '#1f2933'; rctx.font = `12px ${Plot.FONT}`; rctx.textAlign = 'left'; rctx.fillText(`${MAT[state.k].n}の棒（30 cm）`, x0, H * 0.2);
  const T = state.T, show = !hidden || state.time > 0;
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => `${v} cm`, yFormat: (v) => `${v}℃` });
  sketch.draw();
  if (show) plane.poly(T.map((t, i) => [(i / (N - 1)) * 30, t]), { color: COLORS.red, width: 3 });
  if (!hidden && state.mode === 'contact') plane.func(() => 50, { color: COLORS.second, width: 1.5, dash: [6, 4] });
}
const redraw = redrawer(draw);
function fmtTime(s) { return s < 60 ? `${fmt(s, 1)} 秒` : s < 3600 ? `${fmt(s / 60, 1)} 分` : `${fmt(s / 3600, 2)} 時間`; }
function update() {
  const hidden = lesson.answer !== 'show', T = state.T, mid = T[(N - 1) / 2], end = T[N - 1];
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  document.querySelectorAll('#matSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.k === state.k); b.disabled = lesson.lock && b.dataset.k !== state.k; });
  $('spR').value = state.speed; $('spV').textContent = `${state.speed} 倍`;
  $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ スタート';
  const mean = T.reduce((s, t) => s + t, 0) / N;
  $('calc').innerHTML = `経過時間：${fmtTime(state.time)}<br>まん中（15 cm）の温度：${fmt(mid, 1)}℃<br>右はし（30 cm）の温度：${fmt(end, 1)}℃${state.mode === 'contact' ? `<br>平均の温度：${fmt(mean, 1)}℃（変わらない）<br>最後の温度：<b></b>` : '<br>十分時間がたつと：<b></b>'}`;
  hideable($('calc').querySelector('b'), state.mode === 'contact' ? '50℃ で同じになる（熱平衡）' : '棒全体が 100℃ になる（熱がにげないとき）', hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { step(dt * state.speed); update(); } requestAnimationFrame(loop); }
$('goBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { state.playing = false; reset(); update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.playing = false; reset(); update(); }));
document.querySelectorAll('#matSeg button').forEach((b) => b.addEventListener('click', () => { state.k = b.dataset.k; state.playing = false; reset(); update(); }));
$('spR').addEventListener('input', (e) => { state.speed = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
reset(); update(); requestAnimationFrame(loop);

window.Steps.init('heat-conduction', (v, { entered }) => {
  if (entered) { if (v.mode === 'heat' || v.mode === 'contact') state.mode = v.mode; if (MAT[v.material]) state.k = v.material; state.playing = false; reset(); if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
