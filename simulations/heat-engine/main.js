'use strict';

/*
 * 気体の状態変化と熱機関（物理基礎 (2) 熱／物理 (1) 気体の状態変化）
 * 単原子分子の理想気体 1 mol。pV ＝ nRT、内部エネルギー U ＝ (3/2)nRT、熱力学第1法則 Q ＝ ΔU ＋ W。
 *   定積：W ＝ 0、Q ＝ ΔU　　定圧：W ＝ pΔV、Q ＝ (5/2)pΔV
 *   等温：ΔU ＝ 0、Q ＝ W ＝ nRT log(V₂/V₁)　　断熱：Q ＝ 0、pV^γ 一定（γ ＝ 5/3）、W ＝ −ΔU
 * p-V 図で、グラフと V 軸の間の面積が気体のした仕事。サイクルを1周すると、囲まれた面積が正味の仕事。
 * 熱効率 e ＝ W（正味）／ Q_in（吸収した熱の合計）。単位：p〔×10⁵ Pa〕、V〔L〕→ pV〔×100 J〕
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const Rg = 8.31, G = 5 / 3;
const P1 = 1, V1 = 24.9; // T ＝ 300 K
const T = (p, v) => (p * v * 100) / Rg;

const state = { mode: 'process', proc: 'isobaric', val: 40, cV: 49.8, cP: 1, s: 0, playing: false };
const lesson = { answer: 'show' };
const pv = new Plane($('pv'), { equal: false, xmin: 0, xmax: 62, ymin: 0, ymax: 3.2, xStep: 10, yStep: 0.5, xLabel: 'V〔L〕', yLabel: 'p〔×10⁵ Pa〕', pad: { l: 40, r: 12, t: 22, b: 26 } });
const cyl = new Plane($('cyl'), { equal: false, xmin: 0, xmax: 70, ymin: 0, ymax: 10, pad: { l: 0, r: 0, t: 0, b: 0 } });
const sketch = new Sketch(pv, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

// 1 つの変化の道すじ（s ＝ 0〜1）と、Q・W・ΔU（×100 J）
function proc(kind, a, b) {
  const path = (s) => {
    if (kind === 'isochoric') return { v: a.v, p: a.p + (b.p - a.p) * s };
    if (kind === 'isobaric') return { v: a.v + (b.v - a.v) * s, p: a.p };
    const v = a.v + (b.v - a.v) * s;
    if (kind === 'isothermal') return { v, p: (a.p * a.v) / v };
    return { v, p: a.p * (a.v / v) ** G };
  };
  const dU = 1.5 * (b.p * b.v - a.p * a.v);
  let W = 0;
  if (kind === 'isobaric') W = a.p * (b.v - a.v);
  else if (kind === 'isothermal') W = a.p * a.v * Math.log(b.v / a.v);
  else if (kind === 'adiabatic') W = -dU;
  return { path, W, dU, Q: kind === 'adiabatic' ? 0 : dU + W };
}
function endOf(kind, val) {
  if (kind === 'isochoric') return { v: V1, p: val };
  if (kind === 'isobaric') return { v: val, p: P1 };
  if (kind === 'isothermal') return { v: val, p: (P1 * V1) / val };
  return { v: val, p: P1 * (V1 / val) ** G };
}
function cycleLegs() {
  const A = { v: V1, p: 2 }, B = { v: state.cV, p: 2 }, C = { v: state.cV, p: state.cP }, D = { v: V1, p: state.cP };
  return [['A→B', 'isobaric', A, B], ['B→C', 'isochoric', B, C], ['C→D', 'isobaric', C, D], ['D→A', 'isochoric', D, A]].map(([name, k, a, b]) => ({ name, k, a, b, ...proc(k, a, b) }));
}

function current() {
  // 今の状態（アニメーションの位置 s）
  if (state.mode === 'process') {
    const a = { v: V1, p: P1 }, b = endOf(state.proc, state.val);
    return proc(state.proc, a, b).path(state.s);
  }
  const legs = cycleLegs(), k = Math.min(3, Math.floor(state.s * 4)), f = state.s * 4 - k;
  return legs[k].path(Math.min(1, f));
}

function draw() {
  const top = state.mode === 'process' ? Math.max(3.2, endOf(state.proc, state.val).p * 1.12) : 3.2;
  pv.setView({ ymax: top, yStep: top > 4 ? 1 : 0.5 });
  pv.begin();
  pv.grid();
  pv.axes();
  // 等温線（うすく）
  for (const Tk of [200, 300, 400, 600, 800, 1200]) {
    pv.func((v) => (Tk * Rg) / 100 / v, { from: 3, to: 62, color: 'rgba(91,102,114,0.18)', width: 1 });
    const v = 60, p = (Tk * Rg) / 100 / v;
    if (p < 3.1) pv.text(`${Tk} K`, v, p, { dy: -8, size: 10, color: COLORS.soft, align: 'right' });
  }
  const show = lesson.answer === 'show';
  const shade = (pr, from, to, color) => {
    const pts = [[pr.path(from).v, 0]];
    for (let i = 0; i <= 60; i++) { const q = pr.path(from + ((to - from) * i) / 60); pts.push([q.v, q.p]); }
    pts.push([pr.path(to).v, 0]);
    pv.poly(pts, { fill: color, close: true });
  };
  if (state.mode === 'process') {
    const a = { v: V1, p: P1 }, b = endOf(state.proc, state.val), pr = proc(state.proc, a, b);
    if (show && state.proc !== 'isochoric') shade(pr, 0, 1, pr.W >= 0 ? 'rgba(35,136,91,0.18)' : 'rgba(208,64,43,0.15)');
    if (show) pv.poly(Array.from({ length: 61 }, (_, i) => { const q = pr.path(i / 60); return [q.v, q.p]; }), { color: 'rgba(31,122,209,0.35)', width: 2, dash: [6, 4] });
    pv.poly(Array.from({ length: 61 }, (_, i) => { const q = pr.path((state.s * i) / 60); return [q.v, q.p]; }), { color: COLORS.main, width: 3.5 });
    pv.point(a.v, a.p, { r: 6, color: COLORS.ink, label: 'A', dx: -16 });
    if (show) pv.point(b.v, b.p, { r: 5, color: COLORS.main, label: 'B' });
  } else {
    const legs = cycleLegs();
    if (show) pv.poly(legs.map((l) => [l.a.v, l.a.p]), { close: true, fill: 'rgba(226,112,58,0.22)' });
    legs.forEach((l, i) => {
      pv.vector(l.a.v, l.a.p, l.b.v, l.b.p, { color: l.Q > 0 ? COLORS.red : COLORS.main, width: 3, mid: 0.6 });
      pv.point(l.a.v, l.a.p, { r: 5, color: COLORS.ink, label: 'ABCD'[i], dx: i === 0 || i === 3 ? -16 : 8, dy: i < 2 ? -8 : 18 });
    });
  }
  sketch.draw();
  const c = current();
  pv.point(c.v, c.p, { r: 8, color: COLORS.red });
  drawCyl(c);
}

function drawCyl(c) {
  cyl.begin();
  const Tn = T(c.p, c.v), heat = Math.max(0, Math.min(1, (Tn - 150) / 900));
  const L = 6 + c.v * 0.95;
  cyl.rect(4, 2, 66, 8, { stroke: COLORS.ink, width: 2 });
  cyl.rect(4.2, 2.2, 4 + L, 7.8, { fill: `rgba(${Math.round(80 + 170 * heat)},${Math.round(150 - 80 * heat)},${Math.round(230 - 180 * heat)},0.45)` });
  cyl.rect(4 + L, 2.1, 4 + L + 2, 7.9, { fill: '#9aa5b1', stroke: COLORS.ink, width: 1.5 });
  cyl.rect(4 + L + 2, 4.6, 69, 5.4, { fill: '#9aa5b1' });
  cyl.text(`${fmt(Tn, 0)} K`, 4 + L / 2, 5, { align: 'center', size: 14, bold: true });
  cyl.text(`p ＝ ${fmt(c.p, 2)}×10⁵ Pa、V ＝ ${fmt(c.v, 1)} L`, 35, 1, { align: 'center', size: 12, color: COLORS.soft });
}
const redraw = redrawer(draw);

function setSlider() {
  const r = $('valRange');
  if (state.mode === 'cycle') { r.min = 30; r.max = 60; r.step = 0.1; $('valName').textContent = 'V'; return; }
  if (state.proc === 'isochoric') { r.min = 0.4; r.max = 3; r.step = 0.1; $('valName').textContent = 'p'; }
  else { r.min = 10; r.max = 60; r.step = 0.1; $('valName').textContent = 'V'; }
}

function update() {
  const s = state, hidden = lesson.answer !== 'show';
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.m === s.mode));
  document.querySelectorAll('#procSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.p === s.proc); b.disabled = !!lesson.procLock && b.dataset.p !== s.proc; });
  $('procSeg').hidden = s.mode !== 'process';
  setSlider();
  const v = s.mode === 'cycle' ? s.cV : s.val;
  $('valRange').value = v;
  $('valRange').disabled = !!lesson.lock;
  $('valVal').textContent = s.mode === 'process' && s.proc === 'isochoric' ? `${fmt(v, 1)}×10⁵ Pa` : `${fmt(v, 1)} L`;
  $('playBtn').textContent = s.playing ? '❚❚ 止める' : s.mode === 'cycle' ? '▶ 1 周させる' : '▶ 変化させる';
  if (s.mode === 'process') {
    const b = endOf(s.proc, s.val), pr = proc(s.proc, { v: V1, p: P1 }, b);
    $('readout').innerHTML = `A：p ＝ ${P1}×10⁵ Pa、V ＝ ${V1} L、T ＝ ${fmt(T(P1, V1), 0)} K<br>B：T ＝ <b></b><br>気体がした仕事 W ＝ <b></b><br>内部エネルギーの変化 ΔU ＝ <b></b><br>吸収した熱 Q ＝ ΔU ＋ W ＝ <b></b>`;
    const bs = $('readout').querySelectorAll('b');
    [`${fmt(T(b.p, b.v), 0)} K`, `${fmt(pr.W * 100, 0)} J`, `${fmt(pr.dU * 100, 0)} J`, `${fmt(pr.Q * 100, 0)} J`].forEach((t, i) => hideable(bs[i], t, hidden));
    $('cycleTable').innerHTML = '';
  } else {
    const legs = cycleLegs();
    const Wnet = legs.reduce((a, l) => a + l.W, 0), Qin = legs.reduce((a, l) => a + Math.max(0, l.Q), 0);
    const cell = (x) => (hidden ? '？' : fmt(x * 100, 0));
    $('cycleTable').innerHTML = `<table class="values"><tr><th></th><th>Q〔J〕</th><th>W〔J〕</th><th>ΔU〔J〕</th></tr>${legs.map((l) => `<tr><td>${l.name}</td><td>${cell(l.Q)}</td><td>${cell(l.W)}</td><td>${cell(l.dU)}</td></tr>`).join('')}</table>`;
    $('readout').innerHTML = `1 周で気体がした正味の仕事（囲まれた面積）：<b></b><br>吸収した熱の合計 Q_in：<b></b><br>熱効率 e ＝ W／Q_in：<b></b>`;
    const bs = $('readout').querySelectorAll('b');
    [`${fmt(Wnet * 100, 0)} J`, `${fmt(Qin * 100, 0)} J`, `${fmt((Wnet / Qin) * 100, 1)} %`].forEach((t, i) => hideable(bs[i], t, hidden));
  }
  redraw();
}

// ---------- 操作 ----------
let last = 0;
function loop(now) {
  if (!state.playing) return;
  state.s = Math.min(1, state.s + Math.max(0, Math.min(0.05, (now - last) / 1000)) / (state.mode === 'cycle' ? 6 : 2.5));
  last = now;
  if (state.s >= 1) state.playing = false;
  update();
  if (state.playing) requestAnimationFrame(loop);
}
$('playBtn').addEventListener('click', () => {
  if (state.s >= 1) state.s = 0;
  state.playing = !state.playing;
  last = performance.now();
  if (state.playing) requestAnimationFrame(loop);
  update();
});
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.s = 0; state.playing = false; update(); }));
document.querySelectorAll('#procSeg button').forEach((b) => b.addEventListener('click', () => {
  state.proc = b.dataset.p; state.s = 0; state.playing = false;
  state.val = state.proc === 'isochoric' ? 2 : 40;
  update();
}));
$('valRange').addEventListener('input', (e) => {
  if (state.mode === 'cycle') state.cV = Number(e.target.value); else state.val = Number(e.target.value);
  state.s = state.mode === 'cycle' ? state.s : 1;
  state.playing = false;
  update();
});
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('heat-engine', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    if (v.proc) { state.proc = v.proc; state.val = state.proc === 'isochoric' ? 2 : 40; }
    const x = Number(v.val);
    if (v.val !== null && v.val !== '' && Number.isFinite(x)) { if (state.mode === 'cycle') state.cV = x; else state.val = x; }
    state.s = 0;
    state.playing = false;
    if (v.predict !== 'on') sketch.clear();
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.modeLock && b.dataset.m !== state.mode; });
  lesson.procLock = !!v.procLock;
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
