'use strict';

/*
 * 発熱反応と吸熱反応（中2 理1-(4) 化学変化と熱）
 * 化学変化には、熱を出してまわりの温度が上がるもの（発熱反応）と、熱を吸収して温度が下がるもの（吸熱反応）がある。
 * 鉄粉の酸化（化学かいろ）・中和は発熱、塩化アンモニウムと水酸化バリウム・炭酸水素ナトリウムとクエン酸は吸熱。
 * 量を無段階で変えると温度変化の大きさが変わる。反応が終わると、まわりの温度にもどっていく。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const RX = {
  iron: { name: '鉄粉 ＋ 活性炭 ＋ 食塩水（化学かいろ）', eq: '鉄 ＋ 酸素 → 酸化鉄', dT: 45, rise: 25, cool: 400, kind: 'up', col: '#5b5b5b' },
  neut: { name: 'うすい塩酸 ＋ うすい水酸化ナトリウム水溶液', eq: 'HCl ＋ NaOH → NaCl ＋ H₂O（中和）', dT: 7, rise: 4, cool: 500, kind: 'up', col: '#cfe6ff' },
  cao: { name: '酸化カルシウム（生石灰） ＋ 水', eq: 'CaO ＋ H₂O → Ca(OH)₂（加熱式の弁当）', dT: 60, rise: 12, cool: 350, kind: 'up', col: '#f0f0f0' },
  nh4: { name: '塩化アンモニウム ＋ 水酸化バリウム', eq: '2NH₄Cl ＋ Ba(OH)₂ → BaCl₂ ＋ 2NH₃ ＋ 2H₂O', dT: -25, rise: 15, cool: 450, kind: 'down', col: '#ffffff' },
  soda: { name: '炭酸水素ナトリウム ＋ クエン酸 ＋ 水', eq: '炭酸水素ナトリウム ＋ クエン酸 → 二酸化炭素 など', dT: -10, rise: 10, cool: 450, kind: 'down', col: '#e8f5ff' },
};
const state = { rx: 'iron', amt: 1, T0: 20, t: 0, play: false, hist: [], guess: null };
const lesson = { answer: 'show', graph: 'show', lock: false };
const temp = (t) => { const r = RX[state.rx]; return state.T0 + r.dT * state.amt * (1 - Math.exp(-t / r.rise)) * Math.exp(-t / r.cool); };

const cv = $('scene'), ctx = cv.getContext('2d');
function drawScene() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, T = temp(state.t), rx = RX[state.rx];
  c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H);
  // ビーカー
  const bx = W * 0.35, by = H * 0.18, bw = W * 0.22, bh = H * 0.7;
  c.fillStyle = rx.col; c.fillRect(bx - bw / 2, by + bh * 0.35, bw, bh * 0.65);
  if (state.play && state.t < rx.rise * 3) { c.fillStyle = 'rgba(255,255,255,0.8)'; for (let k = 0; k < 8; k++) { c.beginPath(); c.arc(bx - bw / 2 + Math.random() * bw, by + bh * 0.4 + Math.random() * bh * 0.55, 2 + Math.random() * 2, 0, Math.PI * 2); c.fill(); } }
  c.strokeStyle = '#1f2933'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(bx - bw / 2, by); c.lineTo(bx - bw / 2, by + bh); c.lineTo(bx + bw / 2, by + bh); c.lineTo(bx + bw / 2, by); c.stroke();
  // 熱の出入り
  const d = T - state.T0;
  if (Math.abs(d) > 0.5) {
    c.strokeStyle = d > 0 ? 'rgba(208,64,43,0.7)' : 'rgba(31,122,209,0.7)'; c.lineWidth = 3;
    for (let k = 0; k < 3; k++) { const y = by + bh * (0.45 + k * 0.18), out = d > 0; const x1 = bx + bw / 2 + (out ? 8 : 50), x2 = bx + bw / 2 + (out ? 50 : 8); c.beginPath(); c.moveTo(x1, y); c.lineTo(x2, y); c.lineTo(x2 + (out ? -8 : 8), y - 6); c.moveTo(x2, y); c.lineTo(x2 + (out ? -8 : 8), y + 6); c.stroke(); }
    c.fillStyle = d > 0 ? '#d0402b' : '#1f7ad1'; c.font = `700 13px ${FONT}`; c.textAlign = 'left'; c.fillText(d > 0 ? '熱を出す' : '熱をうばう', bx + bw / 2 + 56, by + bh * 0.62);
  }
  // 温度計
  const tx = W * 0.78, ty0 = H * 0.08, ty1 = H * 0.86, Y = (v) => ty1 - ((v + 10) / 100) * (ty1 - ty0);
  c.fillStyle = '#fff'; c.strokeStyle = '#1f2933'; c.lineWidth = 1.5; c.fillRect(tx - 6, ty0, 12, ty1 - ty0); c.strokeRect(tx - 6, ty0, 12, ty1 - ty0);
  c.fillStyle = '#d0402b'; c.fillRect(tx - 3, Y(T), 6, ty1 - Y(T)); c.beginPath(); c.arc(tx, ty1 + 6, 9, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#5b6672'; c.font = `11px ${FONT}`; c.textAlign = 'right';
  for (let v = -10; v <= 90; v += 20) { c.fillText(`${v}`, tx - 10, Y(v)); c.beginPath(); c.moveTo(tx - 6, Y(v)); c.lineTo(tx - 2, Y(v)); c.stroke(); }
  c.fillStyle = '#1f2933'; c.font = `700 16px ${FONT}`; c.textAlign = 'left';
  c.fillText(lesson.answer === 'show' || state.guess ? `${fmt(T, 1)}℃` : '？℃', tx + 14, Y(T));
}
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 300, ymin: 0, ymax: 80, pad: { l: 40, r: 12, t: 10, b: 24 }, xLabel: '時間（秒）', yLabel: '温度（℃）' });
const sketch = new Sketch(plane, { onChange: () => drawGraph() });
const predict = predictTools(sketch, { onChange: () => drawGraph() });
function drawGraph() {
  plane.setView({ xmin: 0, xmax: 300, ymin: -10, ymax: 90, yStep: 10 });
  plane.begin(); plane.grid(); plane.axes();
  plane.segment(0, state.T0, 300, state.T0, { color: COLORS.soft, width: 1, dash: [4, 4] });
  if (lesson.graph === 'show') plane.poly(state.hist, { color: COLORS.red, width: 2.5 });
  sketch.draw();
}

function update() {
  const rx = RX[state.rx], hidden = lesson.answer !== 'show', T = temp(state.t);
  $('rxSel').value = state.rx; $('rxSel').disabled = lesson.lock;
  $('what').innerHTML = `${rx.eq}`;
  $('aR').value = state.amt; $('aV').textContent = `×${fmt(state.amt, 1)}`; $('tR').value = state.T0; $('tV').textContent = `${state.T0}℃`;
  $('aR').disabled = $('tR').disabled = lesson.lock || state.t > 0;
  $('clock').textContent = `${fmt(state.t, 0)} 秒`;
  $('playBtn').textContent = state.play ? '❚❚ 止める' : '▶ 混ぜる';
  const maxD = Math.max(...state.hist.map(([, v]) => Math.abs(v - state.T0)), 0);
  $('info').innerHTML = `今の温度：<b></b><br>いちばん大きく変わったとき：<b></b><br><b></b>`;
  const bs = $('info').querySelectorAll('b'), show = hidden && !state.guess;
  hideable(bs[0], `${fmt(T, 1)}℃`, show);
  hideable(bs[1], `${rx.kind === 'up' ? '＋' : '−'}${fmt(maxD, 1)}℃`, show);
  hideable(bs[2], rx.kind === 'up' ? '発熱反応：化学変化で熱が出て、まわりの温度が上がる' : '吸熱反応：化学変化でまわりから熱をうばい、温度が下がる', show);
  bs.forEach((b) => { b.style.fontSize = '1rem'; });
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === rx.kind ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === rx.kind ? 'ok' : 'ng') : ''}`;
  $('graphStage').classList.toggle('covered', lesson.graph !== 'show');
  drawScene(); drawGraph();
}
let last = 0;
function tick(now) {
  if (!state.play) return;
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  state.t = Math.min(300, state.t + dt * 20);
  state.hist.push([state.t, temp(state.t)]);
  if (state.t >= 300) state.play = false;
  update();
  if (state.play) requestAnimationFrame(tick);
}
const reset = () => { state.t = 0; state.play = false; state.hist = [[0, state.T0]]; };
for (const [k, r] of Object.entries(RX)) { const o = document.createElement('option'); o.value = k; o.textContent = r.name; $('rxSel').append(o); }
$('rxSel').addEventListener('change', (e) => { state.rx = e.target.value; state.guess = null; reset(); update(); });
$('aR').addEventListener('input', (e) => { state.amt = Number(e.target.value); reset(); update(); });
$('tR').addEventListener('input', (e) => { state.T0 = Number(e.target.value); reset(); update(); });
$('playBtn').addEventListener('click', () => { if (state.t >= 300) reset(); state.play = !state.play; if (state.play) { last = performance.now(); requestAnimationFrame(tick); } update(); });
$('resetBtn').addEventListener('click', () => { reset(); update(); });
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
new ResizeObserver(() => { drawScene(); drawGraph(); }).observe(document.querySelector('.sim'));
reset(); update();

window.Steps.init('reaction-heat', (v, { entered }) => {
  if (entered) {
    if (v.rx && RX[v.rx]) state.rx = v.rx;
    state.guess = null; reset();
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});
