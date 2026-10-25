'use strict';

/*
 * 前線と天気の変化（中2 理2-(4) 気象とその変化）
 * 西から東へ進む温暖前線（25 km/h）と寒冷前線（速さを変えられる）が、町（x ＝ 0）を通過するときの気温・気圧・風向・天気。
 * 断面：温暖前線面の傾き 1/150、寒冷前線面の傾き 1/50。温暖前線の前 400 km は乱層雲でおだやかな雨、寒冷前線のすぐ後ろ 80 km は積乱雲で強い雨。
 * 気温：前線の前の寒気 12℃、暖域 20℃、寒冷前線の後ろの寒気 8℃（温暖前線はゆっくり、寒冷前線は急に変わる）。値はモデルのめやす。
 */

const { Plane, Sketch, predictTools, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const VW = 25, XW0 = -300, XC0 = -1100;
const state = { t: 0, vc: 40, playing: false, revealed: false };
const lesson = { answer: 'show', lock: false };
const xw = (t) => XW0 + VW * t, xc = (t) => Math.min(XC0 + state.vc * t, xw(t) - 1);
const occluded = (t) => XC0 + state.vc * t >= xw(t) - 1;
const sm = (x) => 1 / (1 + Math.exp(-x));
// 町（x ＝ 0）での値
function townAt(t) {
  const dw = xw(t), dc = xc(t); // 前線の位置（町が 0）。dw > 0 なら温暖前線は通過した
  const T = 12 + 8 * sm(dw / 60) - 12 * sm(dc / 15);
  // 気圧は、寒冷前線が来る少し前にいちばん低く、通過後は上がる
  const P = 1011 - 9 * Math.exp(-(((dc + 150) / 500) ** 2)) + 3 * sm(dc / 100);
  let wind, weather, icon;
  if (dc > 0) { wind = '北西'; weather = dc < 80 ? '強い雨（積乱雲）' : '晴れ'; icon = dc < 80 ? '⛈' : '☀'; }
  else if (dw > 0) { wind = '南西'; weather = dc > -80 ? 'くもり（積乱雲が近づく）' : 'くもり時々晴れ'; icon = dc > -80 ? '☁' : '⛅'; }
  else { wind = '南東'; weather = -dw < 400 ? 'おだやかな雨（乱層雲）' : -dw < 800 ? 'くもり（高い雲が増える）' : '晴れ'; icon = -dw < 400 ? '🌧' : -dw < 800 ? '🌥' : '☀'; }
  return { T, P, wind, weather, icon };
}

const plane = new Plane($('plane'), { equal: false, xmin: -1500, xmax: 1500, ymin: 0, ymax: 10, pad: { l: 0, r: 0, t: 0, b: 0 } });
const tPl = new Plane($('tC'), { equal: false, xmin: 0, xmax: 48, ymin: 0, ymax: 25, pad: { l: 34, r: 10, t: 6, b: 20 } });
const pPl = new Plane($('pC'), { equal: false, xmin: 0, xmax: 48, ymin: 995, ymax: 1015, pad: { l: 34, r: 10, t: 6, b: 20 } });
const sketch = new Sketch(tPl, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

function draw() {
  const hidden = lesson.answer !== 'show' && !state.revealed, t = state.t, W = xw(t), C = xc(t);
  plane.begin();
  // 寒気（青）と暖気（赤）
  plane.rect(-1500, 0, 1500, 10, { fill: 'rgba(31,122,209,0.18)' });
  const warm = [[C, 0], [W, 0]];
  for (let x = W; x <= 1500; x += 20) warm.push([x, Math.min(10, (x - W) / 150)]);
  warm.push([1500, 10], [-1500, 10]);
  for (let x = Math.max(-1500, C - 500); x <= C; x += 10) warm.push([x, Math.min(10, (C - x) / 50)]);
  plane.poly(warm.filter(([x, z]) => z <= 10), { close: true, fill: 'rgba(226,112,58,0.25)' });
  const wf = [], cf = [];
  for (let x = W; x <= Math.min(1500, W + 1500); x += 20) wf.push([x, (x - W) / 150]);
  for (let x = C; x >= Math.max(-1500, C - 500); x -= 10) cf.push([x, (C - x) / 50]);
  plane.poly(wf, { color: COLORS.red, width: 2.5 });
  plane.poly(cf, { color: COLORS.main, width: 2.5 });
  // 雲と雨
  for (let x = W + 10; x < W + 420; x += 26) { const z = (x - W) / 150; plane.circle(x, z + 0.8, 7, { px: true, fill: 'rgba(120,130,145,0.85)' }); plane.circle(x + 10, z + 1.2, 6, { px: true, fill: 'rgba(140,150,165,0.85)' }); if (x < W + 400) plane.segment(x, z + 0.4, x - 8, 0.1, { color: 'rgba(31,122,209,0.5)', width: 1.2, dash: [4, 4] }); }
  for (let x = W + 420; x < W + 1100; x += 40) { const z = (x - W) / 150; if (z < 9.5) plane.circle(x, z + 0.3, 5, { px: true, fill: 'rgba(255,255,255,0.9)' }); }
  for (let z = 0.6; z < 9.5; z += 0.9) plane.circle(C + 40 + Math.sin(z) * 10, z, 11 + z, { px: true, fill: 'rgba(90,100,115,0.85)' });
  for (let x = C - 20; x < C + 80; x += 12) plane.segment(x, 0.6, x - 6, 0.05, { color: 'rgba(31,122,209,0.8)', width: 2 });
  plane.rect(-1500, 0, 1500, 0.08, { fill: '#6b4f2a' });
  plane.text('🏠', 0, 0.1, { align: 'center', baseline: 'bottom', size: 22, bg: false });
  plane.text('町', 0, 1.1, { align: 'center', size: 12, bold: true });
  plane.text('温暖前線', W, 0, { dy: -12, align: 'center', size: 12, bold: true, color: COLORS.red });
  plane.text(occluded(t) ? '閉そく前線' : '寒冷前線', C, 0, { dy: -26, align: 'center', size: 12, bold: true, color: COLORS.main });
  plane.text('寒気', -1400, 2, { size: 13, bold: true, color: COLORS.main });
  plane.text('暖気', (C + W) / 2, 6, { align: 'center', size: 13, bold: true, color: '#b4471a' });
  plane.text('寒気', 1400, 1, { align: 'right', size: 13, bold: true, color: COLORS.main });
  drawRecords(hidden);
}
function drawRecords(hidden) {
  for (const [pl, f, lo, hi, step, col] of [[tPl, (u) => townAt(u).T, 0, 25, 5, COLORS.red], [pPl, (u) => townAt(u).P, 995, 1015, 5, COLORS.main]]) {
    pl.begin(); pl.grid();
    const { ctx } = pl;
    ctx.save(); ctx.font = `10px ${Plot.FONT}`; ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center';
    for (let h = 0; h <= 48; h += 6) ctx.fillText(`${h}時間`, pl.X(h), pl.h - 6);
    ctx.textAlign = 'right'; for (let v = lo; v <= hi; v += step) ctx.fillText(String(v), pl.pad.l - 4, pl.Y(v) + 3);
    ctx.restore();
    if (!hidden) { const pts = []; for (let u = 0; u <= state.t + 1e-9; u += 0.25) pts.push([u, f(u)]); pl.poly(pts, { color: col, width: 2.5 }); pl.point(state.t, f(state.t), { r: 5, color: col }); }
    pl.segment(state.t, lo, state.t, hi, { color: 'rgba(0,0,0,0.25)', width: 1, dash: [4, 4] });
    if (pl === tPl) sketch.draw();
  }
}
const redraw = redrawer(draw);

function update() {
  const hidden = lesson.answer !== 'show' && !state.revealed, d = townAt(state.t);
  $('tR').value = state.t; $('tV').textContent = `${fmt(state.t, 1)} 時間後`;
  $('vcR').value = state.vc; $('vcV').textContent = `${fmt(state.vc, 0)} km/h`; $('vcR').disabled = lesson.lock;
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 時間を進める';
  $('revealBtn').hidden = !hidden;
  $('now').innerHTML = hidden ? '町の天気：？<br>気温：？　風向：？' : `<span class="icon">${d.icon}</span> ${d.weather}<br>気温 ${fmt(d.T, 1)}℃　気圧 ${fmt(d.P, 1)} hPa<br>風向：${d.wind}`;
  const hs = []; for (let h = 0; h <= 48; h += 4) hs.push(h);
  $('tbl').innerHTML = `<tr><th>時間後</th>${hs.map((h) => `<td>${h}</td>`).join('')}</tr><tr><th>天気</th>${hs.map((h) => `<td>${hidden || h > state.t ? '' : townAt(h).icon}</td>`).join('')}</tr><tr><th>風向</th>${hs.map((h) => `<td>${hidden || h > state.t ? '' : townAt(h).wind}</td>`).join('')}</tr>`;
  redraw();
}
let last = 0;
function tick(now) { if (!state.playing) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; state.t = Math.min(48, state.t + dt * 3); if (state.t >= 48) state.playing = false; update(); requestAnimationFrame(tick); }
$('playBtn').addEventListener('click', () => { state.playing = !state.playing; if (state.playing) { if (state.t >= 48) state.t = 0; last = performance.now(); requestAnimationFrame(tick); } update(); });
$('resetBtn').addEventListener('click', () => { state.playing = false; state.t = 0; update(); });
$('tR').addEventListener('input', (e) => { state.t = Number(e.target.value); update(); });
$('vcR').addEventListener('input', (e) => { state.vc = Number(e.target.value); update(); });
$('revealBtn').addEventListener('click', () => { state.revealed = true; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('fronts', (v, { entered }) => {
  if (entered) {
    const t = Number(v.time);
    if (v.time !== null && v.time !== '' && Number.isFinite(t)) state.t = Math.max(0, Math.min(48, t));
    state.playing = false; state.revealed = false;
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
