'use strict';

/*
 * 蒸留（中1 理1-(2) 状態変化）
 * 水とエタノールの混合物を加熱すると、沸点の低いエタノールを多くふくむ気体が先に出てくる。
 * 液体の組成から沸点と出てくる気体の組成を、水−エタノールの気液平衡のデータ（1気圧）で求め、少しずつ蒸発させて計算する。
 * 温度のグラフは、はっきりした平らな部分がなく、だんだん上がって 100℃ に近づく（混合物の沸点は決まっていない）。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
// 液体のエタノールのモル分率 x → 沸点 T、気体のモル分率 y
const VLE = [[0, 100, 0], [0.019, 95.5, 0.17], [0.0721, 89.0, 0.3891], [0.0966, 86.7, 0.4375], [0.1238, 85.3, 0.4704], [0.1661, 84.1, 0.5089], [0.2337, 82.7, 0.5445], [0.2608, 82.3, 0.558], [0.3273, 81.5, 0.5826], [0.3965, 80.7, 0.6122], [0.5079, 79.8, 0.6564], [0.5732, 79.3, 0.6841], [0.6763, 78.74, 0.7385], [0.7472, 78.41, 0.7815], [0.8943, 78.15, 0.8943], [1, 78.3, 1]];
function vle(x) {
  for (let i = 1; i < VLE.length; i++) if (x <= VLE[i][0]) { const [x0, t0, y0] = VLE[i - 1], [x1, t1, y1] = VLE[i], u = (x - x0) / (x1 - x0); return [t0 + (t1 - t0) * u, y0 + (y1 - y0) * u]; }
  return [78.3, 1];
}
const NE = 0.789 / 46.07, NW = 1.0 / 18.02; // 1 mL あたりの物質量
const volFrac = (ne, nw) => { const ve = ne / NE, vw = nw / NW; return ve / (ve + vw || 1); };
const state = { e: 10, heat: 1, play: false };
const lesson = { answer: 'show', graph: 'show', lock: false };
let sim;
function reset() {
  const ve = 30 * state.e / 100, vw = 30 - ve;
  sim = { t: 0, T: 20, ne: ve * NE, nw: vw * NW, tubes: [{ ne: 0, nw: 0 }], hist: [[0, 20]] };
  state.play = false;
}
reset();
const liqVol = () => sim.ne / NE + sim.nw / NW;
function step(dt) {
  const V = liqVol();
  if (V < 1.5) { state.play = false; return; }
  const x = sim.ne / (sim.ne + sim.nw), [Tb, y] = vle(x);
  sim.t += dt;
  if (sim.T < Tb - 0.05) sim.T = Math.min(Tb, sim.T + dt * 0.8 * state.heat * 30 / Math.max(5, V));
  else {
    sim.T = Tb;
    const dn = dt * 0.0045 * state.heat; // 1 秒あたりに蒸発する物質量
    let de = dn * y, dw = dn * (1 - y);
    de = Math.min(de, sim.ne); dw = Math.min(dw, sim.nw);
    sim.ne -= de; sim.nw -= dw;
    let tb = sim.tubes[sim.tubes.length - 1];
    tb.ne += de; tb.nw += dw;
    if (tb.ne / NE + tb.nw / NW >= 3 && sim.tubes.length < 6) sim.tubes.push({ ne: 0, nw: 0 });
  }
  sim.hist.push([sim.t, sim.T]);
}

const cv = $('scene'), ctx = cv.getContext('2d');
function drawScene() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height;
  c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H);
  c.font = `700 13px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  // 枝つきフラスコ
  const fx = W * 0.22, fy = H * 0.55, R = Math.min(W, H) * 0.16;
  const V = liqVol(), lv = Math.min(1, V / 30);
  c.save(); c.beginPath(); c.arc(fx, fy, R, 0, Math.PI * 2); c.clip();
  const ly = fy + R - 2 * R * lv * 0.6;
  c.fillStyle = `rgba(31,122,209,${0.15 + 0.2 * volFrac(sim.ne, sim.nw)})`; c.fillRect(fx - R, ly, 2 * R, fy + R - ly);
  if (sim.T > 77 && state.play) { c.fillStyle = 'rgba(255,255,255,0.8)'; for (let k = 0; k < 10; k++) { c.beginPath(); c.arc(fx - R * 0.6 + Math.random() * R * 1.2, ly + Math.random() * (fy + R - ly), 3 + Math.random() * 3, 0, Math.PI * 2); c.fill(); } }
  c.restore();
  c.strokeStyle = '#1f2933'; c.lineWidth = 2.5;
  c.beginPath(); c.arc(fx, fy, R, -Math.PI / 2 + 0.25, -Math.PI / 2 - 0.25 + Math.PI * 2); c.stroke();
  c.strokeRect(fx - 12, fy - R - 70, 24, 70 - 4);
  // 温度計（球部は枝の高さ）
  c.strokeStyle = '#d0402b'; c.lineWidth = 3; c.beginPath(); c.moveTo(fx, fy - R - 110); c.lineTo(fx, fy - R - 40); c.stroke();
  c.fillStyle = '#d0402b'; c.beginPath(); c.arc(fx, fy - R - 38, 5, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#1f2933'; c.fillText(lesson.answer === 'show' ? `${fmt(sim.T, 1)}℃` : '？℃', fx + 40, fy - R - 100);
  // 枝と試験管
  const tx = W * 0.75, ty = H * 0.45;
  c.strokeStyle = '#1f2933'; c.lineWidth = 3; c.beginPath(); c.moveTo(fx + 12, fy - R - 40); c.lineTo(tx - 6, ty); c.stroke();
  c.strokeStyle = '#5b6672'; c.lineWidth = 2; c.strokeRect(tx - 60, ty + 10, 120, H * 0.4); c.fillStyle = 'rgba(160,210,255,0.35)'; c.fillRect(tx - 60, ty + 30, 120, H * 0.4 - 20);
  c.fillStyle = '#1f2933'; c.fillText('氷水', tx + 40, ty + 26);
  const tb = sim.tubes[sim.tubes.length - 1], tv = tb.ne / NE + tb.nw / NW;
  c.strokeStyle = '#1f2933'; c.strokeRect(tx - 10, ty, 20, H * 0.32);
  c.fillStyle = 'rgba(31,122,209,0.3)'; const h = (H * 0.32) * Math.min(1, tv / 3.4); c.fillRect(tx - 9, ty + H * 0.32 - h, 18, h);
  c.fillText(`${sim.tubes.length} 本目`, tx, ty - 14);
  // 炎
  c.fillStyle = state.play ? '#ff8a3c' : '#ffd2a8'; c.beginPath(); c.moveTo(fx, fy + R + 50); c.quadraticCurveTo(fx - 22, fy + R + 30, fx, fy + R + 8); c.quadraticCurveTo(fx + 22, fy + R + 30, fx, fy + R + 50); c.fill();
  c.fillStyle = '#1f2933'; c.fillText(`フラスコの液 ${fmt(V, 1)} mL`, fx, fy + R + 64);
}

const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 600, ymin: 0, ymax: 110, pad: { l: 40, r: 12, t: 10, b: 24 }, xLabel: '時間（秒）', yLabel: '温度（℃）' });
const sketch = new Sketch(plane, { onChange: () => drawGraph() });
const predict = predictTools(sketch, { onChange: () => drawGraph() });
function drawGraph() {
  plane.setView({ xmin: 0, xmax: Math.max(400, sim.t * 1.1), ymin: 0, ymax: 110, yStep: 10 });
  plane.begin(); plane.grid(); plane.axes();
  plane.segment(0, 78.3, plane.r.xmax, 78.3, { color: COLORS.warm, width: 1, dash: [4, 4] }); plane.text('エタノールの沸点 78℃', plane.r.xmax, 78.3, { dx: -4, dy: -8, align: 'right', size: 11, color: COLORS.warm });
  plane.segment(0, 100, plane.r.xmax, 100, { color: COLORS.main, width: 1, dash: [4, 4] }); plane.text('水の沸点 100℃', plane.r.xmax, 100, { dx: -4, dy: -8, align: 'right', size: 11, color: COLORS.main });
  if (lesson.graph === 'show') { const st = Math.max(1, Math.floor(sim.hist.length / 500)); plane.poly(sim.hist.filter((_, i) => i % st === 0), { color: COLORS.red, width: 2.5 }); }
  sketch.draw();
}

function update() {
  const hidden = lesson.answer !== 'show';
  $('eR').value = state.e; $('eV').textContent = `${state.e}%`; $('hR').value = state.heat; $('hV').textContent = `×${fmt(state.heat, 1)}`;
  $('eR').disabled = lesson.lock || sim.t > 0; $('hR').disabled = lesson.lock;
  $('playBtn').textContent = state.play ? '❚❚ 止める' : '▶ 加熱する';
  $('clock').textContent = `${fmt(sim.t, 0)} 秒`;
  const ts = sim.tubes.filter((t) => t.ne + t.nw > 1e-9);
  $('tbl').innerHTML = '<tr><th>試験管</th><th>体積</th><th>エタノール</th><th>におい</th><th>火をつけると</th></tr>' + ts.map((t, i) => `<tr><td>${i + 1}</td><td>${fmt(t.ne / NE + t.nw / NW, 1)} mL</td><td></td><td></td><td></td></tr>`).join('');
  [...$('tbl').rows].slice(1).forEach((tr, i) => {
    const f = volFrac(ts[i].ne, ts[i].nw);
    hideable(tr.cells[2], `${fmt(f * 100, 0)}%`, hidden);
    hideable(tr.cells[3], f > 0.4 ? 'エタノールのにおい' : f > 0.1 ? '少しにおう' : 'ほとんどしない', hidden);
    hideable(tr.cells[4], f > 0.5 ? 'よく燃える' : f > 0.35 ? '少し燃える' : '燃えない', hidden);
  });
  $('graphStage').classList.toggle('covered', lesson.graph !== 'show');
  drawScene(); drawGraph();
}
let last = 0;
function tick(now) {
  if (!state.play) return;
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  for (let i = 0; i < 20; i++) step(dt);
  update();
  if (state.play) requestAnimationFrame(tick);
}
$('playBtn').addEventListener('click', () => { state.play = !state.play; if (state.play) { last = performance.now(); requestAnimationFrame(tick); } update(); });
$('resetBtn').addEventListener('click', () => { reset(); update(); });
$('eR').addEventListener('input', (e) => { state.e = Number(e.target.value); reset(); update(); });
$('hR').addEventListener('input', (e) => { state.heat = Number(e.target.value); update(); });
new ResizeObserver(() => { drawScene(); drawGraph(); }).observe(document.querySelector('.sim'));
update();

window.Steps.init('distillation', (v, { entered }) => {
  if (entered) {
    const e = Number(v.ethanol);
    if (v.ethanol !== null && v.ethanol !== '' && Number.isFinite(e)) state.e = Math.min(100, Math.max(0, e));
    reset();
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});
