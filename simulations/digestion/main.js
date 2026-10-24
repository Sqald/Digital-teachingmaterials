'use strict';

/*
 * 消化と吸収（中2 理2-(3) 動物の体のつくりとはたらき）
 * デンプン溶液にだ液を入れてあたためると、だ液の中の消化酵素（アミラーゼ）がデンプンを麦芽糖などに分解する。
 * ヨウ素液：デンプンがあると青紫色。ベネジクト液（加熱）：麦芽糖などがあると赤かっ色の沈殿。水を入れた B は対照実験。
 * 酵素は体温くらい（約 40℃）でよくはたらき、低温では弱く、高温（約 60℃ 以上）でははたらかなくなる。値はめやす。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { T: 37, min: 10, guess: null };
const lesson = { answer: 'show', graph: 'show', lock: false };
const act = (T) => (T >= 70 ? 0 : Math.exp(-((T - 40) ** 2) / 250) * (T > 55 ? Math.max(0, (70 - T) / 15) : 1));
const starchLeft = () => Math.exp(-act(state.T) * state.min * 0.45);

const cv = $('scene'), ctx = cv.getContext('2d');
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, hidden = lesson.answer !== 'show' && !state.guess;
  c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H);
  const s = starchLeft(), sugarA = 1 - s;
  // 試験管：A ヨウ素、A ベネジクト、B ヨウ素、B ベネジクト
  const tubes = [['A', 'ヨウ素液', s], ['A', 'ベネジクト液', sugarA], ['B', 'ヨウ素液', 1], ['B', 'ベネジクト液', 0]];
  tubes.forEach(([n, test, v], i) => {
    const x = W * (0.14 + i * 0.24), top = H * 0.14, bot = H * 0.8, w = 40;
    let col;
    if (hidden) col = [230, 230, 230];
    else if (test === 'ヨウ素液') col = [Math.round(230 - 170 * v), Math.round(200 - 160 * v), Math.round(120 + 60 * v)];
    else col = v > 0.15 ? [Math.round(80 + 120 * v), Math.round(140 - 60 * v), Math.round(200 - 170 * v)] : [70, 130, 210];
    c.fillStyle = `rgb(${col.join(',')})`;
    c.beginPath(); c.moveTo(x - w / 2, top + 50); c.lineTo(x - w / 2, bot - w / 2); c.arc(x, bot - w / 2, w / 2, Math.PI, 0, true); c.lineTo(x + w / 2, top + 50); c.closePath(); c.fill();
    if (!hidden && test === 'ベネジクト液' && v > 0.15) { c.fillStyle = 'rgba(160,60,30,0.85)'; c.beginPath(); c.arc(x, bot - w / 2, w / 2 - 3, 0, Math.PI); c.fill(); }
    c.strokeStyle = '#1f2933'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - w / 2, top); c.lineTo(x - w / 2, bot - w / 2); c.arc(x, bot - w / 2, w / 2, Math.PI, 0, true); c.lineTo(x + w / 2, top); c.stroke();
    c.fillStyle = '#1f2933'; c.font = `700 15px ${FONT}`; c.textAlign = 'center'; c.fillText(`${n}（${n === 'A' ? 'だ液' : '水'}）`, x, bot + 18); c.font = `12px ${FONT}`; c.fillText(test, x, bot + 34 > H ? H - 4 : bot + 34);
  });
}
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 80, ymin: 0, ymax: 1.1, pad: { l: 40, r: 12, t: 10, b: 24 }, xLabel: '温度（℃）', yLabel: 'はたらき' });
const sketch = new Sketch(plane, { onChange: () => drawGraph() });
const predict = predictTools(sketch, { onChange: () => drawGraph() });
function drawGraph() {
  plane.setView({ xmin: 0, xmax: 80, ymin: 0, ymax: 1.15, xStep: 10, yStep: 0.2 });
  plane.begin(); plane.grid(); plane.axes();
  if (lesson.graph === 'show') { plane.func(act, { color: COLORS.main, width: 3 }); plane.point(state.T, act(state.T), { r: 6, color: COLORS.red, halo: 'rgba(208,64,43,0.15)' }); }
  sketch.draw();
}
function update() {
  const hidden = lesson.answer !== 'show' && !state.guess, s = starchLeft();
  $('tR').value = state.T; $('tV').textContent = `${state.T}℃`; $('mR').value = state.min; $('mV').textContent = `${state.min} 分`;
  $('tR').disabled = $('mR').disabled = lesson.lock;
  const iod = s > 0.25 ? '青紫色' : s > 0.08 ? 'うすい青紫色' : '変化しない';
  const ben = 1 - s > 0.15 ? '赤かっ色の沈殿' : '変化しない';
  $('tbl').innerHTML = `<tr><th></th><th>ヨウ素液</th><th>ベネジクト液（加熱）</th></tr><tr><th>A（だ液）</th><td></td><td></td></tr><tr><th>B（水）</th><td></td><td></td></tr>`;
  const cells = $('tbl').querySelectorAll('td');
  [iod, ben, '青紫色', '変化しない'].forEach((t, i) => hideable(cells[i], t, hidden));
  const k = s > 0.25 ? 'blue' : 'none';
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === k ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === k ? 'ok' : 'ng') : ''}`;
  const txt = state.T >= 65 ? '高温でだ液の酵素がはたらかなくなり、デンプンが残った' : act(state.T) < 0.25 ? '温度が低く、だ液のはたらきが弱いので、デンプンがあまり分解されない' : 'だ液のはたらきで、デンプンが麦芽糖などに分解された（A のヨウ素液は変化せず、ベネジクト液で赤かっ色）。B ではデンプンが残っている';
  $('info').innerHTML = `残ったデンプン：<b></b><br><span id="exp"></span>`;
  hideable($('info').querySelector('b'), `約 ${fmt(s * 100, 0)}%`, hidden);
  hideable($('exp'), txt, hidden);
  $('graphStage').classList.toggle('covered', lesson.graph !== 'show');
  draw(); drawGraph();
}
$('tR').addEventListener('input', (e) => { state.T = Number(e.target.value); state.guess = null; update(); });
$('mR').addEventListener('input', (e) => { state.min = Number(e.target.value); state.guess = null; update(); });
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
new ResizeObserver(() => { draw(); drawGraph(); }).observe(document.querySelector('.sim'));
update();

window.Steps.init('digestion', (v, { entered }) => {
  if (entered) {
    const T = Number(v.temp);
    if (v.temp !== null && v.temp !== '' && Number.isFinite(T)) state.T = Math.min(80, Math.max(0, T));
    state.guess = null;
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});
