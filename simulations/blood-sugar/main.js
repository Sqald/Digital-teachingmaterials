'use strict';

/*
 * 血糖値の調節（生物基礎 (2) 体内環境の維持）
 * めやすのモデル（分単位）：
 *   dG/dt ＝ 食事の吸収 − 運動 − 0.012·ks·I·(G − 70) ＋ 0.04·N ＋ 0.3（肝臓から）− 0.004·(G − 90)
 *   dI/dt ＝ 0.012·p·max(0, G − 95) − 0.04·(I − 基礎分泌)、dN/dt ＝ 0.03·max(0, 90 − G) − 0.05·N
 * 1 型：p ＝ 0。2 型：p ＝ 0.4、ks ＝ 0.3。食事は 60 分かけてグルコースが入る形。数値は実際の値に近い形になるように合わせた。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const BODY = { normal: { p: 1, ks: 1 }, t1: { p: 0, ks: 1 }, t2: { p: 0.4, ks: 0.3 } };
const state = { body: 'normal', t: 0, G: 95, I: 1, N: 0.2, hist: [], meals: [30], runs: [], playing: false };
const lesson = { answer: 'show', lock: false };
const TMAX = 360;
function step(dt) {
  const B = BODY[state.body], t = state.t;
  const meal = state.meals.reduce((s, m) => s + (t >= m && t < m + 60 ? 3.5 * Math.sin((Math.PI * (t - m)) / 60) : 0), 0);
  const run = state.runs.reduce((s, m) => s + (t >= m && t < m + 30 ? 0.9 : 0), 0);
  const dG = meal - run - 0.012 * B.ks * state.I * Math.max(0, state.G - 70) + 0.04 * state.N + 0.3 - 0.004 * (state.G - 90);
  const dI = 0.012 * B.p * Math.max(0, state.G - 95) - 0.04 * (state.I - (B.p ? 1 : 0));
  const dN = 0.03 * Math.max(0, 90 - state.G) - 0.05 * state.N;
  state.G += dG * dt; state.I = Math.max(0, state.I + dI * dt); state.N = Math.max(0, state.N + dN * dt); state.t += dt;
  state.hist.push([state.t, state.G, state.I, state.N]);
}
function reset() { const B = BODY[state.body]; state.t = 0; state.G = state.body === 'normal' ? 95 : 120; state.I = B.p ? 1 : 0; state.N = 0.2; state.hist = [[0, state.G, state.I, state.N]]; state.playing = false; }
reset();
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: TMAX, ymin: 0, ymax: 300, pad: { l: 40, r: 10, t: 10, b: 26 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
function draw() {
  const hidden = lesson.answer !== 'show';
  plane.begin(); plane.rect(0, 70, TMAX, 140, { fill: 'rgba(47,154,74,0.07)' }); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => `${v}分`, yFormat: (v) => `${v}` });
  plane.text('血糖値 mg/100mL', 4, 290, { size: 11, color: '#5b6672' });
  state.meals.forEach((m) => plane.text('🍙', m, 15, { size: 14, align: 'center', bg: false })); state.runs.forEach((m) => plane.text('🏃', m, 15, { size: 14, align: 'center', bg: false }));
  sketch.draw();
  const H = state.hist; plane.poly(H.map((p) => [p[0], p[1]]), { color: COLORS.main, width: 2.5 });
  if (!hidden) { plane.poly(H.map((p) => [p[0], p[2] * 15]), { color: COLORS.second, width: 2 }); plane.poly(H.map((p) => [p[0], p[3] * 20]), { color: COLORS.red, width: 2 }); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show';
  document.querySelectorAll('#bodySeg button').forEach((b) => { b.classList.toggle('active', b.dataset.b === state.body); b.disabled = lesson.lock && b.dataset.b !== state.body; });
  $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 時間を進める';
  $('calc').innerHTML = `${fmt(state.t, 0)} 分：血糖値 ${fmt(state.G, 0)} mg/100 mL<br>いまはたらいているホルモン：<b></b>`;
  hideable($('calc').querySelector('b'), state.G > 110 && BODY[state.body].p > 0 ? 'インスリン（血糖値を下げる）' : state.G < 85 ? 'グルカゴン（血糖値を上げる）' : state.G > 110 ? 'インスリンが出ない／効きにくいので、血糖値が下がりにくい' : 'あまり変化なし（ほぼ一定）', hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { for (let k = 0; k < 40 && state.t < TMAX; k++) step(dt * 1.5); if (state.t >= TMAX) state.playing = false; update(); } requestAnimationFrame(loop); }
document.querySelectorAll('#bodySeg button').forEach((b) => b.addEventListener('click', () => { state.body = b.dataset.b; reset(); update(); }));
$('goBtn').addEventListener('click', () => { if (state.t >= TMAX) reset(); state.playing = !state.playing; update(); });
$('mealBtn').addEventListener('click', () => { state.meals.push(Math.round(state.t)); update(); });
$('runBtn').addEventListener('click', () => { state.runs.push(Math.round(state.t)); update(); });
$('resetBtn').addEventListener('click', () => { state.meals = [30]; state.runs = []; reset(); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('blood-sugar', (v, { entered }) => {
  if (entered) { if (BODY[v.body]) state.body = v.body; state.meals = [30]; state.runs = []; reset(); if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
