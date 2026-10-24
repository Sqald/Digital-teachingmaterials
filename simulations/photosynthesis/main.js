'use strict';

/*
 * 光合成と呼吸（中2 理2-(3) 植物の体のつくりとはたらき）
 * 植物は光が当たると光合成で二酸化炭素をとり入れ、いつも呼吸で二酸化炭素を出している。
 * 光が強いと光合成が呼吸より大きくなり、水中の二酸化炭素が減って BTB 液は青に、暗いと呼吸だけで黄色になる。
 * 光合成と呼吸がつり合う光の強さ（補償点）では色が変わらない。植物を入れない試験管（対照実験）とくらべる。値はめやす。
 */

const { Plane, hideable, COLORS, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { light: 70, T: 25, t: 0, play: false, guess: null, co2: [0, 0, 0, 0] };
const lesson = { answer: 'show', graph: 'show', lock: false };
const tempF = () => Math.max(0, Math.exp(-((state.T - 28) ** 2) / 180));
const photo = (L) => (3 * L / (L + 30)) * tempF();
const resp = () => 0.6 * (0.5 + state.T / 50);
// 試験管：A 植物・光、B 植物・暗、C 植物なし・光、D 植物なし・暗
const TUBES = [['A', true, true], ['B', true, false], ['C', false, true], ['D', false, false]];
function btb(x) { // x：二酸化炭素の変化（＋で増える）。0 で緑
  const lerp = (a, b, u) => a.map((v, i) => Math.round(v + (b[i] - v) * u));
  const g = [80, 170, 90], y = [235, 205, 40], b = [40, 100, 200];
  return x >= 0 ? lerp(g, y, Math.min(1, x)) : lerp(g, b, Math.min(1, -x));
}
const net = (plant, lit) => (plant ? resp() - (lit ? photo(state.light) : 0) : 0);

const cv = $('scene'), ctx = cv.getContext('2d');
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height;
  c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H);
  // 光源
  c.fillStyle = `rgba(255,224,102,${0.2 + state.light / 140})`; c.beginPath(); c.arc(W / 2, 16, 14, 0, Math.PI * 2); c.fill();
  c.fillStyle = `rgba(255,236,150,${state.light / 400})`; c.fillRect(0, 0, W, H);
  TUBES.forEach(([n, plant, lit], i) => {
    const x = W * (0.16 + i * 0.22), top = H * 0.18, bot = H * 0.86, w = 44;
    const col = btb(state.co2[i] / 6);
    c.fillStyle = `rgb(${col.join(',')})`;
    c.beginPath(); c.moveTo(x - w / 2, top + 20); c.lineTo(x - w / 2, bot - w / 2); c.arc(x, bot - w / 2, w / 2, Math.PI, 0, true); c.lineTo(x + w / 2, top + 20); c.closePath(); c.fill();
    c.strokeStyle = '#1f2933'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - w / 2, top); c.lineTo(x - w / 2, bot - w / 2); c.arc(x, bot - w / 2, w / 2, Math.PI, 0, true); c.lineTo(x + w / 2, top); c.stroke();
    c.fillStyle = '#b08850'; c.fillRect(x - w / 2 - 3, top - 10, w + 6, 12);
    if (plant) {
      c.strokeStyle = '#2f7a1a'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, bot - 6); c.lineTo(x, top + 34); c.stroke();
      c.fillStyle = '#3f9a2a'; for (let k = 0; k < 8; k++) { const y = top + 40 + k * (bot - top - 60) / 8; c.beginPath(); c.ellipse(x + (k % 2 ? 9 : -9), y, 9, 3.5, k % 2 ? -0.5 : 0.5, 0, Math.PI * 2); c.fill(); }
      if (lit && state.play && photo(state.light) > 0.3) { c.fillStyle = 'rgba(255,255,255,0.9)'; for (let k = 0; k < Math.round(photo(state.light) * 2); k++) { const y = top + 30 + ((state.t * 40 + k * 23) % (bot - top - 50)); c.beginPath(); c.arc(x + 4, bot - (y - top), 2.5, 0, Math.PI * 2); c.fill(); } }
    }
    if (!lit) { c.fillStyle = 'rgba(160,170,180,0.5)'; c.fillRect(x - w / 2 - 6, top - 4, w + 12, bot - top + 8); c.fillStyle = '#fff'; c.font = `700 11px ${FONT}`; c.textAlign = 'center'; c.fillText('アルミはく', x, (top + bot) / 2); }
    c.fillStyle = '#1f2933'; c.font = `700 16px ${FONT}`; c.textAlign = 'center'; c.fillText(n, x, bot + 18);
    c.font = `11px ${FONT}`; c.fillText(`${plant ? '植物あり' : '植物なし'}・${lit ? '光' : '暗'}`, x, bot + 34 > H ? H - 4 : bot + 34);
  });
}
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 100, ymin: -3, ymax: 3, pad: { l: 40, r: 12, t: 12, b: 24 }, xLabel: '光の強さ', yLabel: '' });
function drawGraph() {
  plane.setView({ xmin: 0, xmax: 100, ymin: -2.5, ymax: 3, yStep: 1 });
  plane.begin(); plane.grid(); plane.axes();
  if (lesson.graph === 'show') {
    plane.func((L) => photo(L), { color: COLORS.second, width: 2.5 });
    plane.func(() => resp(), { color: COLORS.red, width: 2, dash: [6, 4] });
    plane.func((L) => photo(L) - resp(), { color: COLORS.main, width: 3 });
    plane.text('光合成でとり入れる CO₂', 100, photo(100), { dx: -4, dy: -10, align: 'right', color: COLORS.second, size: 12, bold: true });
    plane.text('呼吸で出す CO₂', 100, resp(), { dx: -4, dy: 14, align: 'right', color: COLORS.red, size: 12, bold: true });
    plane.text('差（見かけの光合成）', 100, photo(100) - resp(), { dx: -4, dy: 14, align: 'right', color: COLORS.main, size: 12, bold: true });
    // 補償点
    let lo = 0, hi = 100;
    if (photo(100) > resp()) { for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (photo(m) > resp()) hi = m; else lo = m; } if (lesson.answer === 'show') plane.point(hi, 0, { r: 5, color: COLORS.third, label: `つり合う ${fmt(hi, 0)}`, dy: 20 }); }
    plane.point(state.light, photo(state.light) - resp(), { r: 6, color: COLORS.main, halo: 'rgba(31,122,209,0.15)' });
  }
}
function key() { const x = net(true, true); return Math.abs(x) < 0.15 ? 'green' : x > 0 ? 'yellow' : 'blue'; }
function update() {
  const hidden = lesson.answer !== 'show' && !state.guess;
  $('lR').value = state.light; $('lV').textContent = `${state.light}%`; $('tR').value = state.T; $('tV').textContent = `${state.T}℃`;
  $('lR').disabled = $('tR').disabled = lesson.lock;
  $('clock').textContent = `${fmt(state.t, 0)} 分`;
  $('playBtn').textContent = state.play ? '❚❚ 止める' : '▶ 時間を進める';
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === key() ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === key() ? 'ok' : 'ng') : ''}`;
  const p = photo(state.light), rr = resp();
  $('info').innerHTML = `<b></b><br><span id="cmp"></span>`;
  hideable($('info').querySelector('b'), p > rr + 0.15 ? 'A：光合成 ＞ 呼吸 → 二酸化炭素が減って青色に' : p < rr - 0.15 ? 'A：光合成 ＜ 呼吸 → 二酸化炭素が増えて黄色に' : 'A：光合成と呼吸がつり合って、色はほとんど変わらない', hidden);
  hideable($('cmp'), 'B：光がないので呼吸だけ → 黄色。C・D：植物がないので変わらない（植物のはたらきによる変化だとわかる）', hidden);
  $('info').querySelector('b').style.fontSize = '0.95rem';
  $('graphStage').classList.toggle('covered', lesson.graph !== 'show');
  draw(); drawGraph();
}
let last = 0;
function tick(now) {
  if (!state.play) return;
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  state.t += dt * 10;
  TUBES.forEach(([, plant, lit], i) => { state.co2[i] = Math.max(-6, Math.min(6, state.co2[i] + net(plant, lit) * dt)); });
  update();
  requestAnimationFrame(tick);
}
const reset = () => { state.t = 0; state.co2 = [0, 0, 0, 0]; };
$('lR').addEventListener('input', (e) => { state.light = Number(e.target.value); state.guess = null; update(); });
$('tR').addEventListener('input', (e) => { state.T = Number(e.target.value); update(); });
$('playBtn').addEventListener('click', () => { state.play = !state.play; if (state.play) { last = performance.now(); requestAnimationFrame(tick); } update(); });
$('resetBtn').addEventListener('click', () => { reset(); update(); });
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
new ResizeObserver(() => { draw(); drawGraph(); }).observe(document.querySelector('.sim'));
update();

window.Steps.init('photosynthesis', (v, { entered }) => {
  if (entered) {
    const L = Number(v.light);
    if (v.light !== null && v.light !== '' && Number.isFinite(L)) state.light = Math.min(100, Math.max(0, L));
    state.guess = null; state.play = false; reset();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  update();
});
