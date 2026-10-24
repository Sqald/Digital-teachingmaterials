'use strict';

/*
 * 電気分解とファラデーの法則（化学 (2) 電気分解）
 * 陰極（電池の負極につないだ電極）では還元、陽極（正極につないだ電極）では酸化が起こる。
 * 流れた電気量 Q ＝ I t〔C〕。電子の物質量 n(e⁻) ＝ Q / F（F ＝ 9.65×10⁴ C/mol）。
 * 生じる物質の物質量は電気量に比例する（ファラデーの法則）。電子 z mol で 1 mol できる物質は n(e⁻)/z mol。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const F = 96500, TMAX = 3600;

const O2 = { eq: '2H₂O → O₂ ＋ 4H⁺ ＋ 4e⁻', f: 'O₂', z: 4, gas: true, color: '#ffffff' };
const SYS = {
  cuso4c: { name: '硫酸銅(Ⅱ)水溶液・炭素電極', sol: 'rgba(60,140,220,0.30)', el: '#4a4f55', ions: [['Cu²⁺', '#1f7ad1', 1], ['SO₄²⁻', '#8a4fd1', -1]],
    cat: { eq: 'Cu²⁺ ＋ 2e⁻ → Cu', f: 'Cu', z: 2, M: 63.5, color: '#c9733a' }, an: O2 },
  cuso4cu: { name: '硫酸銅(Ⅱ)水溶液・銅電極', sol: 'rgba(60,140,220,0.30)', el: '#c9733a', ions: [['Cu²⁺', '#1f7ad1', 1], ['SO₄²⁻', '#8a4fd1', -1]],
    cat: { eq: 'Cu²⁺ ＋ 2e⁻ → Cu', f: 'Cu', z: 2, M: 63.5, color: '#c9733a' }, an: { eq: 'Cu → Cu²⁺ ＋ 2e⁻', f: 'Cu（とけ出す）', z: 2, M: 63.5, dissolve: true } },
  nacl: { name: '塩化ナトリウム水溶液・炭素電極', sol: 'rgba(200,220,235,0.35)', el: '#4a4f55', ions: [['Na⁺', '#e2703a', 1], ['Cl⁻', '#23885b', -1]],
    cat: { eq: '2H₂O ＋ 2e⁻ → H₂ ＋ 2OH⁻', f: 'H₂', z: 2, gas: true, color: '#ffffff' }, an: { eq: '2Cl⁻ → Cl₂ ＋ 2e⁻', f: 'Cl₂', z: 2, gas: true, color: '#e4f2a0' } },
  h2so4: { name: '希硫酸・白金電極', sol: 'rgba(200,220,235,0.35)', el: '#b8bfc6', ions: [['H⁺', '#d0402b', 1], ['SO₄²⁻', '#8a4fd1', -1]],
    cat: { eq: '2H⁺ ＋ 2e⁻ → H₂', f: 'H₂', z: 2, gas: true, color: '#ffffff' }, an: O2 },
  agno3: { name: '硝酸銀水溶液・白金電極', sol: 'rgba(220,225,230,0.35)', el: '#b8bfc6', ions: [['Ag⁺', '#7d8b99', 1], ['NO₃⁻', '#23885b', -1]],
    cat: { eq: 'Ag⁺ ＋ e⁻ → Ag', f: 'Ag', z: 1, M: 107.9, color: '#d9dde2' }, an: O2 },
};

const state = { sys: 'cuso4c', I: 1, t: 0, playing: false, speed: 60, recs: [] };
const lesson = { answer: 'show', graph: 'show', stopAt: null };
const sys = () => SYS[state.sys];
const Q = () => state.I * state.t;
const ne = () => Q() / F;
const amt = (p) => ne() / p.z; // mol
function amountText(p) {
  const n = amt(p);
  const s = `${n.toPrecision(3)} mol`;
  if (p.gas) return `${p.f}：${s}（${fmt(n * 22400, 1)} mL）`;
  return `${p.f}：${s}（${fmt(n * p.M, 3)} g${p.dissolve ? ' へる' : ''}）`;
}

// ---------- かく ----------
const cell = new Plane($('cell'), { equal: false, xmin: 0, xmax: 16, ymin: 0, ymax: 9, pad: { l: 0, r: 0, t: 0, b: 0 } });
const graph = new Plane($('graph'), { equal: false, xmin: 0, xmax: 7500, ymin: 0, ymax: 80, xStep: 500, yStep: 10, xLabel: 'Q〔C〕', yLabel: '物質量〔mmol〕', pad: { l: 36, r: 12, t: 14, b: 24 } });
const sketch = new Sketch(graph, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const AX = 5.2, CX = 10.8, EY0 = 1.6, EY1 = 7; // 陽極（左）と陰極（右）

let ions = [], bubbles = [], electrons = [];
function initIons() {
  ions = [];
  for (const [f, color, q] of sys().ions) for (let i = 0; i < 8; i++) ions.push({ f, color, q, x: 3.4 + Math.random() * 9.2, y: 1 + Math.random() * 3.8 });
  bubbles = [];
}
// 導線の道すじ：陽極 → 電池の正極、電池の負極 → 陰極（電子の流れ）
const WIRE_A = [[AX, EY1], [AX, 8.2], [7.3, 8.2]], WIRE_C = [[8.7, 8.2], [CX, 8.2], [CX, EY1]];
function along(path, s) {
  let L = 0; const seg = [];
  for (let i = 1; i < path.length; i++) { const l = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); seg.push(l); L += l; }
  let d = (s % 1) * L;
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i]) { const f = d / seg[i]; return [path[i][0] + f * (path[i + 1][0] - path[i][0]), path[i][1] + f * (path[i + 1][1] - path[i][1])]; }
    d -= seg[i];
  }
  return path[path.length - 1];
}
for (let i = 0; i < 6; i++) electrons.push(i / 6);

function drawCell() {
  cell.begin();
  const S = sys();
  // 水溶液とビーカー
  cell.rect(3, 0.6, 13, 5.2, { fill: S.sol });
  cell.poly([[3, 6], [3, 0.6], [13, 0.6], [13, 6]], { color: COLORS.ink, width: 3 });
  // 析出した金属の厚さ（見やすく大げさに）
  const dep = S.cat.gas ? 0 : Math.min(0.35, Math.sqrt(amt(S.cat) * S.cat.M) * 0.12);
  const dis = S.an.dissolve ? Math.min(0.2, Math.sqrt(amt(S.an) * S.an.M) * 0.08) : 0;
  cell.rect(AX - 0.25 + dis, EY0, AX + 0.25 - dis, EY1, { fill: S.el, stroke: COLORS.ink, width: 1.5 });
  cell.rect(CX - 0.25, EY0, CX + 0.25, EY1, { fill: S.el, stroke: COLORS.ink, width: 1.5 });
  if (dep > 0) cell.rect(CX - 0.25 - dep, EY0, CX + 0.25 + dep, 5.2, { fill: S.cat.color, stroke: '#8a5a2b', width: 1 });
  for (const b of bubbles) cell.circle(b.x, b.y, b.r, { px: true, fill: b.color, color: COLORS.soft, width: 1 });
  for (const p of ions) {
    cell.circle(p.x, p.y, 4, { px: true, fill: p.color });
    cell.text(p.f, p.x, p.y, { dy: -10, align: 'center', size: 10, color: p.color });
  }
  // 導線・電池
  cell.poly(WIRE_A, { color: COLORS.ink, width: 2 });
  cell.poly(WIRE_C, { color: COLORS.ink, width: 2 });
  cell.segment(7.3, 7.6, 7.3, 8.8, { width: 3 });
  cell.segment(8.7, 7.9, 8.7, 8.5, { width: 6 });
  cell.segment(7.3, 8.2, 7.9, 8.2, { width: 2 }); cell.segment(8.1, 8.2, 8.7, 8.2, { width: 2 });
  cell.text('＋', 7.0, 8.6, { align: 'center', size: 13, bold: true, color: COLORS.red });
  cell.text('−', 9.0, 8.6, { align: 'center', size: 13, bold: true, color: COLORS.main });
  cell.text(`${fmt(state.I, 1)} A`, 8, 7.3, { align: 'center', size: 13, bold: true });
  if (state.playing) for (const s of electrons) {
    for (const [path, off] of [[WIRE_A, 0], [WIRE_C, 0.5]]) {
      const [x, y] = along(path, s + off);
      cell.circle(x, y, 4, { px: true, fill: COLORS.main });
    }
  }
  cell.text('陽極（＋）', AX, EY0, { align: 'center', dy: -0, size: 13, bold: true, color: COLORS.red, baseline: 'top' });
  cell.text('陰極（−）', CX, EY0, { align: 'center', size: 13, bold: true, color: COLORS.main, baseline: 'top' });
  cell.text('酸化', AX - 1.2, 6.6, { align: 'center', size: 12, color: COLORS.red });
  cell.text('還元', CX + 1.2, 6.6, { align: 'center', size: 12, color: COLORS.main });
  cell.text('e⁻ の流れ →', 6.2, 7.75, { align: 'center', size: 11, color: COLORS.main });
  const m = Math.floor(state.t / 60), s = Math.floor(state.t % 60);
  cell.text(`${m} 分 ${String(s).padStart(2, '0')} 秒`, 14.8, 8.3, { align: 'right', size: 15, bold: true });
}

function drawGraph() {
  graph.begin();
  graph.grid();
  graph.axes({ labelEvery: 2 });
  const S = sys();
  if (lesson.graph === 'show') {
    if (lesson.answer === 'show') {
      graph.func((q) => (q / F / S.cat.z) * 1000, { from: 0, to: 7500, color: 'rgba(31,122,209,0.5)', width: 2 });
      graph.func((q) => (q / F / S.an.z) * 1000, { from: 0, to: 7500, color: 'rgba(208,64,43,0.5)', width: 2, dash: [6, 4] });
      graph.text(S.cat.f, 7400, (7400 / F / S.cat.z) * 1000, { align: 'right', dy: -10, size: 12, bold: true, color: COLORS.main });
      graph.text(S.an.f, 7400, (7400 / F / S.an.z) * 1000, { align: 'right', dy: 12, size: 12, bold: true, color: COLORS.red });
    }
    for (const r of state.recs) {
      graph.point(r[0], r[1], { r: 5, color: COLORS.main });
      graph.point(r[0], r[2], { r: 5, color: COLORS.red });
    }
    if (lesson.answer === 'show') {
      graph.point(Q(), amt(S.cat) * 1000, { r: 6, color: COLORS.warm, ring: COLORS.ink });
      graph.point(Q(), amt(S.an) * 1000, { r: 6, color: COLORS.warm, ring: COLORS.ink });
    }
  }
  sketch.draw();
}

function draw() { drawCell(); drawGraph(); }
const redraw = redrawer(draw);

function update() {
  const s = state, S = sys(), hidden = lesson.answer !== 'show';
  $('sysSel').value = s.sys;
  $('sysSel').disabled = !!lesson.sysLock;
  $('IRange').value = s.I; $('IVal').textContent = `${fmt(s.I, 1)} A`;
  $('IRange').disabled = !!lesson.ILock;
  document.querySelectorAll('#speedSeg button').forEach((b) => b.classList.toggle('active', Number(b.dataset.s) === s.speed));
  $('playBtn').textContent = s.playing ? '❚❚ 止める' : '▶ 電流を流す';
  $('graphStage').classList.toggle('covered', lesson.graph !== 'show');
  const m = Math.floor(s.t / 60), sec = Math.round(s.t % 60);
  $('readout').innerHTML = `${S.name}<br>陰極：${S.cat.eq}<br>陽極：${S.an.eq}<br>`
    + `時間 t ＝ ${m} 分 ${sec} 秒（${fmt(s.t, 0)} 秒）<br>電気量 Q ＝ I t ＝ <b></b><br>電子 n(e⁻) ＝ Q/F ＝ <b></b><br>陰極で <b></b><br>陽極で <b></b>`;
  const bs = $('readout').querySelectorAll('b');
  hideable(bs[0], `${fmt(Q(), 0)} C`, hidden);
  hideable(bs[1], `${ne().toPrecision(3)} mol`, hidden);
  hideable(bs[2], amountText(S.cat), hidden);
  hideable(bs[3], amountText(S.an), hidden);
  redraw();
}

// ---------- 操作 ----------
let last = performance.now(), lastText = 0;
function tick(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  const S = sys();
  if (state.playing) {
    const prev = state.t;
    state.t = Math.min(TMAX, state.t + dt * state.speed);
    // 決めた時間をこえたら止める（もう一度押すと続きから流せる）
    if (lesson.stopAt && prev < lesson.stopAt && state.t >= lesson.stopAt) { state.t = lesson.stopAt; state.playing = false; update(); }
    if (state.t >= TMAX) { state.playing = false; update(); }
    for (let i = 0; i < electrons.length; i++) electrons[i] = (electrons[i] + dt * 0.15 * state.I) % 1;
    // 泡（気体ができる電極）
    for (const [x, p] of [[AX, S.an], [CX, S.cat]]) {
      if (p.gas && Math.random() < dt * state.I * (16 / p.z)) bubbles.push({ x: x + (Math.random() < 0.5 ? -0.35 : 0.35), y: 1.8 + Math.random() * 3, r: 2 + Math.random() * 3, color: p.color });
    }
  }
  for (const b of bubbles) b.y += dt * 2;
  bubbles = bubbles.filter((b) => b.y < 5.2);
  // イオンの動き：電流が流れていると陽イオンは陰極へ、陰イオンは陽極へ
  for (const p of ions) {
    const drift = state.playing ? 0.5 * state.I * p.q : 0;
    p.x += (drift + (Math.random() - 0.5) * 1.5) * dt;
    p.y += (Math.random() - 0.5) * 1.5 * dt;
    const lo = p.q > 0 ? 3.3 : AX + 0.5, hi = p.q > 0 ? CX - 0.5 : 12.7;
    if (state.playing && (p.x > hi || p.x < lo)) { p.x = p.q > 0 ? 3.4 + Math.random() * 2 : 10.5 + Math.random() * 2; } // 電極で反応したら、遠くから補う（イメージ）
    p.x = Math.min(12.7, Math.max(3.3, p.x));
    p.y = Math.min(4.9, Math.max(0.9, p.y));
  }
  drawCell();
  if (state.playing) { drawGraph(); if (now - lastText > 250) { lastText = now; update(); } }
  requestAnimationFrame(tick);
}
$('playBtn').addEventListener('click', () => { state.playing = !state.playing; if (state.t >= TMAX) state.t = 0; update(); });
$('resetBtn').addEventListener('click', () => { state.t = 0; state.playing = false; initIons(); update(); });
$('recBtn').addEventListener('click', () => {
  const S = sys();
  state.recs = state.recs.filter((r) => Math.abs(r[0] - Q()) > 1e-6);
  state.recs.push([Q(), amt(S.cat) * 1000, amt(S.an) * 1000]);
  update();
});
$('clearBtn').addEventListener('click', () => { state.recs = []; update(); });
$('sysSel').addEventListener('change', (e) => { state.sys = e.target.value; state.t = 0; state.playing = false; state.recs = []; initIons(); update(); });
$('IRange').addEventListener('input', (e) => { state.I = Number(e.target.value); update(); });
document.querySelectorAll('#speedSeg button').forEach((b) => b.addEventListener('click', () => { state.speed = Number(b.dataset.s); update(); }));
initIons();
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();
requestAnimationFrame(tick);

// ---------- 授業の流れ ----------
window.Steps.init('electrolysis', (v, { entered }) => {
  if (entered) {
    if (v.sys && SYS[v.sys]) state.sys = v.sys;
    const I = Number(v.I), st = Number(v.stopMin);
    if (v.I !== null && v.I !== '' && Number.isFinite(I)) state.I = I;
    lesson.stopAt = v.stopMin !== null && v.stopMin !== '' && Number.isFinite(st) && st > 0 ? st * 60 : null;
    if (v.reset) state.recs = [];
    state.t = 0; state.playing = false;
    initIons();
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.sysLock = !!v.sysLock;
  lesson.ILock = !!v.ILock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});
