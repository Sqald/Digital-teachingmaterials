'use strict';

/*
 * コンデンサーの充電・放電（物理 (3) 電気と磁気）
 * 平行板コンデンサーの電気容量 C ＝ εᵣε₀S/d。電圧 V をかけるとたくわえる電気量 Q ＝ CV、静電エネルギー U ＝ ½CV²。
 * RC 回路：充電 V_C ＝ E(1 − e^(−t/RC))、I ＝ (E/R)e^(−t/RC)。放電 V_C ＝ V₀e^(−t/RC)。時定数 τ ＝ RC。
 * はじめは電流がよく流れ、コンデンサーに電荷がたまるにつれて流れにくくなる。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const EPS0 = 8.85e-12;

const SL = {
  plates: [['S', 0.01, 0.1, 0.01, 'S', '極板の面積', 'm²'], ['d', 0.5, 5, 0.5, 'd', '極板の間かく', 'mm'], ['er', 1, 5, 0.5, 'εᵣ', '比誘電率（間に入れる物質）', ''], ['V', 1, 12, 1, 'V', 'かける電圧', 'V']],
  rc: [['R', 10, 100, 10, 'R', '抵抗', 'kΩ'], ['C', 10, 100, 10, 'C', '電気容量', 'μF'], ['E', 2, 12, 1, 'E', '電池の電圧', 'V']],
};
const state = { mode: 'rc', S: 0.05, d: 1, er: 1, V: 6, R: 50, C: 40, E: 6, sw: 'off', t: 0, v0: 0, hist: [], playing: false };
const lesson = { answer: 'show', graph: 'show' };
const scene = new Plane($('scene'), { equal: false, xmin: 0, xmax: 16, ymin: 0, ymax: 8, pad: { l: 0, r: 0, t: 0, b: 0 } });
const TW = 20;
const graph = new Plane($('graph'), { equal: false, xmin: 0, xmax: TW, ymin: 0, ymax: 13, xStep: 2, yStep: 2, xLabel: 't〔s〕', yLabel: 'V〔V〕', pad: { l: 36, r: 40, t: 14, b: 24 } });
const sketch = new Sketch(graph, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

const tau = () => state.R * 1e3 * state.C * 1e-6;
const Cpl = () => (state.er * EPS0 * state.S) / (state.d * 1e-3);
// いまの V_C と I（スイッチを入れてからの時間 t）
function now(t = state.t) {
  const T = tau();
  if (state.sw === 'a') { const vc = state.E + (state.v0 - state.E) * Math.exp(-t / T); return { vc, I: (state.E - vc) / (state.R * 1e3) }; }
  if (state.sw === 'b') { const vc = state.v0 * Math.exp(-t / T); return { vc, I: -vc / (state.R * 1e3) }; }
  return { vc: state.v0, I: 0 };
}

function drawPlates() {
  scene.begin();
  const gap = 0.6 + state.d * 0.9, h = 2 + state.S * 45, cx = 8;
  const xl = cx - gap / 2, xr = cx + gap / 2, y0 = 4 - h / 2, y1 = 4 + h / 2;
  if (state.er > 1) scene.rect(xl, y0, xr, y1, { fill: `rgba(242,176,30,${0.1 + state.er * 0.06})` });
  scene.rect(xl - 0.25, y0, xl, y1, { fill: COLORS.red });
  scene.rect(xr, y0, xr + 0.25, y1, { fill: COLORS.main });
  const Q = Cpl() * state.V;
  const n = Math.max(2, Math.min(24, Math.round(Q * 1e9 * 0.6)));
  for (let i = 0; i < n; i++) {
    const y = y0 + (h * (i + 0.5)) / n;
    scene.text('＋', xl - 0.55, y, { align: 'center', size: 12, bold: true, color: COLORS.red });
    scene.text('−', xr + 0.55, y, { align: 'center', size: 12, bold: true, color: COLORS.main });
    if (i % 2 === 0) scene.vector(xl + 0.1, y, xr - 0.1, y, { color: 'rgba(208,64,43,0.45)', width: 1.2, head: 7 });
  }
  scene.poly([[xl - 0.12, y1], [xl - 0.12, 7.4], [3, 7.4], [3, 4.6]], { color: COLORS.ink, width: 2 });
  scene.poly([[xr + 0.12, y0], [xr + 0.12, 0.6], [3, 0.6], [3, 3.4]], { color: COLORS.ink, width: 2 });
  scene.segment(2.2, 4.6, 3.8, 4.6, { color: COLORS.ink, width: 3 });
  scene.segment(2.6, 3.4, 3.4, 3.4, { color: COLORS.ink, width: 5 });
  scene.text(`${state.V} V`, 2.4, 4, { align: 'right', size: 14, bold: true });
  scene.text(`d ＝ ${state.d} mm`, cx, y0, { dy: 14, align: 'center', size: 12 });
  if (state.er > 1) scene.text(`誘電体 εᵣ ＝ ${state.er}`, cx, y1, { dy: -12, align: 'center', size: 12, color: '#9a6a00' });
}

function drawCircuit() {
  scene.begin();
  const { vc, I } = now();
  // 電池・スイッチ・抵抗・コンデンサー
  const L = 2, R = 14, T = 7, B = 1;
  scene.poly([[L, B], [L, T], [6, T]], { color: COLORS.ink, width: 2 });
  scene.rect(1.15, 3.75, 2.85, 4.35, { fill: '#fff' });
  scene.segment(1.2, 4.4, 2.8, 4.4, { color: COLORS.ink, width: 3 });
  scene.segment(1.55, 3.7, 2.45, 3.7, { color: COLORS.ink, width: 5 });
  scene.text(`E ＝ ${state.E} V`, 3, 4, { size: 13, bold: true });
  // スイッチ（a：電池側、b：電池を通らない側）
  scene.point(6, T, { r: 4, color: COLORS.ink });
  scene.point(7.6, T, { r: 4, color: COLORS.ink });
  scene.text('a', 6, T, { dy: -14, align: 'center', size: 13, bold: true });
  scene.point(7.6, T - 1.4, { r: 4, color: COLORS.ink });
  scene.text('b', 7.6, T - 1.4, { dx: -14, align: 'center', size: 13, bold: true });
  if (state.sw === 'a') scene.segment(7.6, T, 6.05, T, { color: COLORS.red, width: 3 });
  else if (state.sw === 'b') scene.segment(7.6, T, 7.6, T - 1.35, { color: COLORS.red, width: 3 });
  else scene.segment(7.6, T, 6.4, T + 0.7, { color: COLORS.ink, width: 3 });
  scene.poly([[7.6, T - 1.4], [7.6, B + 2.2], [L, B + 2.2]], { color: COLORS.ink, width: 2 });
  // 抵抗
  scene.segment(7.6, T, 9, T, { color: COLORS.ink, width: 2 });
  scene.rect(9, T - 0.35, 11, T + 0.35, { fill: '#fff', stroke: COLORS.ink, width: 2 });
  scene.text(`R ＝ ${state.R} kΩ`, 10, T, { dy: -24, align: 'center', size: 12, bold: true });
  scene.poly([[11, T], [R, T], [R, 4.5]], { color: COLORS.ink, width: 2 });
  // コンデンサー
  scene.segment(R - 1, 4.5, R + 1, 4.5, { color: COLORS.ink, width: 4 });
  scene.segment(R - 1, 3.5, R + 1, 3.5, { color: COLORS.ink, width: 4 });
  const n = Math.round((vc / 12) * 8);
  for (let i = 0; i < n; i++) {
    const x = R - 0.9 + (1.8 * (i + 0.5)) / 8;
    scene.text('＋', x, 4.5, { dy: -10, align: 'center', size: 11, bold: true, color: COLORS.red });
    scene.text('−', x, 3.5, { dy: 10, align: 'center', size: 11, bold: true, color: COLORS.main });
  }
  scene.text(`C ＝ ${state.C} μF`, R - 1.2, 4, { align: 'right', size: 12, bold: true });
  scene.poly([[R, 3.5], [R, B], [L, B], [L, 3.7]], { color: COLORS.ink, width: 2 });
  // 電流の矢印
  if (Math.abs(I) > 1e-7) {
    const k = Math.min(2.2, (Math.abs(I) / (state.E / (state.R * 1e3))) * 2.2);
    const dir = I > 0 ? 1 : -1;
    scene.vector(12.3 - (dir * k) / 2, T + 0.5, 12.3 + (dir * k) / 2, T + 0.5, { color: COLORS.red, width: 3 });
    scene.text(`I ＝ ${fmt(Math.abs(I) * 1e3, 3)} mA`, 12.3, T + 0.5, { dy: -12, align: 'center', size: 12, bold: true, color: COLORS.red });
  }
}

function drawGraph() {
  const Imax = state.E / (state.R * 1e3) * 1e3; // mA
  graph.setView({ ymin: -13, ymax: 13, yStep: 2 });
  graph.begin();
  graph.grid();
  graph.axes();
  const { ctx } = graph;
  ctx.save();
  ctx.fillStyle = COLORS.red;
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`I（右目もり：最大 ${fmt(Imax, 2)} mA ＝ 12）`, graph.X(0) + 30, graph.Y(13) + 12);
  ctx.restore();
  if (lesson.graph === 'show') {
    graph.poly(state.hist.map(([t, v]) => [t, v]), { color: COLORS.main, width: 3 });
    graph.poly(state.hist.map(([t, , i]) => [t, (i * 1e3 / Imax) * 12]), { color: COLORS.red, width: 2.5 });
    if (lesson.answer === 'show' && state.sw !== 'off') {
      const t0 = state.hist.length ? state.hist[state.hist.length - 1][0] - state.t : 0;
      graph.segment(t0 + tau(), -13, t0 + tau(), 13, { color: COLORS.soft, width: 1, dash: [4, 4] });
      graph.text('τ', t0 + tau(), 13, { dy: 10, dx: 4, size: 12, bold: true, color: COLORS.soft });
    }
  }
  sketch.draw();
}

function draw() { if (state.mode === 'plates') drawPlates(); else { drawCircuit(); drawGraph(); } }
const redraw = redrawer(draw);

function buildSliders() {
  $('sliders').innerHTML = '';
  for (const [k, lo, hi, st, sym, name] of SL[state.mode]) {
    const box = document.createElement('div');
    box.innerHTML = `<div class="label">${name}</div><div class="slider" data-k="${k}"><span class="name">${sym}</span><input type="range" min="${lo}" max="${hi}" step="${st}" aria-label="${name}"><span class="val"></span></div>`;
    box.querySelector('input').addEventListener('input', (e) => { state[k] = Number(e.target.value); if (state.mode === 'rc') { state.v0 = now().vc; state.t = 0; } update(); });
    $('sliders').append(box);
  }
}

function update() {
  const s = state, hidden = lesson.answer !== 'show';
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.m === s.mode));
  for (const row of $('sliders').querySelectorAll('.slider')) {
    const k = row.dataset.k, def = SL[s.mode].find((d) => d[0] === k);
    row.querySelector('input').value = s[k];
    row.querySelector('input').disabled = !!lesson.lock;
    row.querySelector('.val').textContent = `${fmt(s[k], 2)} ${def[6]}`;
  }
  const rc = s.mode === 'rc';
  $('rcCtl').hidden = !rc;
  $('graphBox').hidden = !rc;
  $('graphStage').classList.toggle('covered', lesson.graph !== 'show');
  $('chargeBtn').classList.toggle('primary', s.sw !== 'a');
  if (!rc) {
    const C = Cpl();
    $('readout').innerHTML = `電気容量 C ＝ εᵣε₀S/d ＝ <b></b><br>電気量 Q ＝ CV ＝ <b></b><br>静電エネルギー U ＝ ½CV² ＝ <b></b>`;
    const bs = $('readout').querySelectorAll('b');
    hideable(bs[0], `${fmt(C * 1e12, 1)} pF`, hidden);
    hideable(bs[1], `${fmt(C * s.V * 1e9, 2)} nC`, hidden);
    hideable(bs[2], `${fmt(0.5 * C * s.V * s.V * 1e9, 2)} nJ`, hidden);
    $('hint').textContent = '極板の面積を広げる・間かくをせまくする・誘電体を入れると、電気容量はどう変わる？（ε₀ ＝ 8.85×10⁻¹² F/m）';
  } else {
    const { vc, I } = now();
    $('readout').innerHTML = `V<sub>C</sub> ＝ ${fmt(vc, 2)} V、I ＝ ${fmt(I * 1e3, 3)} mA<br>時定数 τ ＝ RC ＝ <b></b><br>充電し終わったときの Q ＝ CE ＝ <b></b><br>そのときの静電エネルギー ½CE² ＝ <b></b>`;
    const bs = $('readout').querySelectorAll('b');
    hideable(bs[0], `${fmt(tau(), 2)} s（τ 後には E の約 63 %）`, hidden);
    hideable(bs[1], `${fmt(s.C * s.E, 0)} μC`, hidden);
    hideable(bs[2], `${fmt(0.5 * s.C * 1e-6 * s.E * s.E * 1e3, 2)} mJ`, hidden);
    $('hint').textContent = 'スイッチを入れた直後と、しばらくたったあとで、電流と電圧はどうなる？　R や C を大きくすると？';
  }
  redraw();
}

// ---------- 操作 ----------
let last = performance.now();
function tick(now0) {
  const dt = Math.max(0, Math.min(0.05, (now0 - last) / 1000));
  last = now0;
  if (state.mode === 'rc' && state.sw !== 'off') {
    state.t += dt;
    const T0 = state.hist.length ? state.hist[state.hist.length - 1][0] + dt : 0;
    const p = now();
    if (T0 <= TW) state.hist.push([T0, p.vc, p.I]);
    if (Math.floor(now0 / 150) !== Math.floor((now0 - dt * 1000) / 150)) update(); else draw();
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
function flip(sw) {
  state.v0 = now().vc;
  state.sw = sw;
  state.t = 0;
  if (!state.hist.length) state.hist.push([0, state.v0, 0]);
  update();
}
$('chargeBtn').addEventListener('click', () => flip('a'));
$('dischargeBtn').addEventListener('click', () => flip('b'));
$('resetBtn').addEventListener('click', () => { state.sw = 'off'; state.v0 = 0; state.t = 0; state.hist = []; update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; buildSliders(); update(); }));
buildSliders();
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('capacitor-rc', (v, { entered }) => {
  if (entered) {
    if (v.mode && SL[v.mode]) { state.mode = v.mode; buildSliders(); }
    for (const k of ['S', 'd', 'er', 'V', 'R', 'C', 'E']) {
      const x = Number(v[k]);
      if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x;
    }
    state.sw = 'off'; state.v0 = 0; state.t = 0; state.hist = [];
    if (v.predict !== 'on') sketch.clear();
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.modeLock && b.dataset.m !== state.mode; });
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});
