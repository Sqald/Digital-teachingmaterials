'use strict';

/*
 * 波面で見る屈折（中1 理1-(1) 光の屈折／物理基礎 波の屈折）
 * 波の方程式を方眼で解いて（assets/wave2d.js）、波の山・谷の「面」が境界をこえるようすを動かして見せる。
 * 速さのちがう物質に斜めに入ると、波面の先に入った側から速さが変わるので、波面の向き（進む向き）が変わる。
 * 屈折の法則：sin θ₁ ÷ sin θ₂ ＝ v₁ ÷ v₂ ＝ λ₁ ÷ λ₂（振動数は変わらない）。
 * 「行進する列」は、横に並んだ人が、自分のいる物質の速さで、波面に垂直な向きに歩くモデル。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const NX = 360, NY = 240, JB = 120, PI_ = 180, SPONGE = 22, CMAX = 0.55, T = 54;
const PRESETS = {
  'air-water': { label: '光：空気→水', kind: 'light', v1: 30, v2: 22.5, names: ['空気', '水'], cols: [[22, 44, 70], [24, 82, 128]] },
  'air-glass': { label: '光：空気→ガラス', kind: 'light', v1: 30, v2: 20, names: ['空気', 'ガラス'], cols: [[22, 44, 70], [40, 100, 112]] },
  'water-air': { label: '光：水→空気', kind: 'light', v1: 22.5, v2: 30, names: ['水', '空気'], cols: [[24, 82, 128], [22, 44, 70]] },
  shallow: { label: '水面波：深い→浅い', kind: 'water', v1: 30, v2: 15, names: ['深い所', '浅い所'], cols: [[18, 64, 104], [52, 128, 150]] },
  sound: { label: '音：冷たい空気→あたたかい空気', kind: 'sound', v1: 331.5, v2: 355.5, names: ['冷たい空気（0℃）', 'あたたかい空気（40℃）'], cols: [[34, 62, 110], [110, 64, 52]] },
};
const KIND = {
  light: { unit: '万km/s', min: 10, max: 30, step: 0.1, snap: '30,22.5,20,12.4', digits: 1 },
  water: { unit: 'cm/s', min: 5, max: 40, step: 0.5, snap: '30,15', digits: 1 },
  sound: { unit: 'm/s', min: 300, max: 400, step: 0.5, snap: '331.5,340,355.5', digits: 1 },
};

const state = { preset: 'air-water', ang: 40, v1: 30, v2: 22.5, playing: true, mode: 'wave', spf: 3, rays: false, march: false, revealed: false };
const lesson = { answer: 'show', lock: false };
const sim = Wave2D.create({ nx: NX, ny: NY, sponge: SPONGE });
const plane = new Plane($('plane'), { xmin: SPONGE, xmax: NX - SPONGE, ymin: SPONGE, ymax: NY - SPONGE, pad: { l: 0, r: 0, t: 0, b: 0 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
let src = null, tint = null, gain = 1, peak = 1e-6, walkers = [], launchAt = null, pulseT0 = 0;

const P = () => PRESETS[state.preset];
const rad = (d) => (d * Math.PI) / 180, deg = (r) => (r * 180) / Math.PI;
const cOf = (v) => (CMAX * v) / Math.max(state.v1, state.v2);
function geometry() {
  const t1 = rad(state.ang), s2 = (Math.sin(t1) * state.v2) / state.v1;
  const tir = s2 > 1;
  const t2 = tir ? null : Math.asin(s2);
  const c1 = Math.cos(t1), c2 = tir ? 0 : Math.cos(t2);
  const r = tir ? 1 : (c1 / state.v1 - c2 / state.v2) / (c1 / state.v1 + c2 / state.v2);
  return { t1, t2, tir, R: r * r, s2 };
}
function sourcePos() {
  const t1 = rad(state.ang), d = { i: Math.sin(t1), j: Math.cos(t1) };
  const lim = [110, (JB - SPONGE - 8) / Math.max(1e-6, d.j), (PI_ - SPONGE - 8) / Math.max(1e-6, d.i)];
  const D = Math.min(...lim);
  return { i: PI_ - D * d.i, j: JB - D * d.j, d };
}

function rebuildSpeed() {
  const c1 = cOf(state.v1), c2 = cOf(state.v2);
  sim.setSpeed((i, j) => (j < JB ? c1 : c2));
  const [a, b] = P().cols;
  tint = Wave2D.tintMap(NX, NY, (i, j) => (j < JB ? a : b));
}
function restart() {
  sim.reset();
  const s = sourcePos();
  src = sim.lineSource({ x: s.i, y: s.j, angle: Math.atan2(s.d.j, s.d.i), length: 150, sigma: 42 });
  walkers = []; pulseT0 = Math.round(T * 1.5); launchAt = state.mode === 'pulse' ? pulseT0 : 0; peak = 1e-6;
}
function launchWalkers() {
  const s = sourcePos(), px = -s.d.j, py = s.d.i;
  walkers = [];
  for (let k = -4; k <= 4; k++) walkers.push({ i: s.i + px * k * 9, j: s.j + py * k * 9, di: s.d.i, dj: s.d.j, med: 1 });
}
function moveWalkers() {
  const g = geometry();
  for (const w of walkers) {
    const c = cOf(w.med === 1 ? state.v1 : state.v2);
    const ni = w.i + w.di * c, nj = w.j + w.dj * c;
    if (w.med === 1 && w.dj > 0 && nj >= JB) {
      if (g.tir) { w.dj = -w.dj; w.i = ni; w.j = 2 * JB - nj; continue; }
      w.med = 2; w.di = Math.sin(g.t2); w.dj = Math.cos(g.t2);
    }
    w.i = ni; w.j = nj;
  }
}
function drive(t) {
  if (state.mode === 'wave') src.add(Math.sin((2 * Math.PI * t) / T) * Math.min(1, t / T));
  else {
    // 線の波源は、足した量を時間で積み重ねた形の波を出すので、出したい形（山が1つの波）を時間で微分して足す
    const sg = 0.45 * T, tt = t - pulseT0, x = tt / sg, w = (2 * Math.PI) / T;
    if (Math.abs(x) < 4) src.add((-w * Math.sin(w * tt) - (Math.cos(w * tt) * 2 * x) / sg) * Math.exp(-x * x) / w);
  }
  if (launchAt !== null && t === launchAt) launchWalkers();
  if (state.mode === 'wave' && t > T && t % (T * 6) === Math.round(T * 0.25)) launchWalkers();
  moveWalkers();
}

const W = (i, j) => [i, NY - j];
function draw() {
  const hidden = lesson.answer !== 'show' && !state.revealed, g = geometry(), pr = P();
  plane.begin();
  const { ctx } = plane;
  sim.render(ctx, plane.X(0), plane.Y(NY), NX * plane.sx, NY * plane.sy, { tint, gain });
  const yb = NY - JB;
  // 境界の先を隠す
  if (hidden) {
    plane.rect(0, 0, NX, yb, { fill: '#3a4450' });
    plane.text('？　この先、波面はどう進む？', PI_, yb / 2 + 10, { align: 'center', size: 17, bold: true, color: '#fff', bg: false });
  }
  plane.segment(0, yb, NX, yb, { color: 'rgba(255,255,255,0.85)', width: 2 });
  const u = KIND[pr.kind];
  plane.text(`${pr.names[0]}　v₁ ＝ ${fmt(state.v1, u.digits)} ${u.unit}`, SPONGE + 6, yb + 14, { size: 14, bold: true, color: '#fff', bg: 'rgba(0,0,0,0.45)' });
  plane.text(`${pr.names[1]}　v₂ ＝ ${fmt(state.v2, u.digits)} ${u.unit}`, SPONGE + 6, yb - 14, { size: 14, bold: true, color: '#fff', bg: 'rgba(0,0,0,0.45)' });
  // 光線と角度
  if (state.rays) {
    const s = sourcePos(), [Px, Py] = W(PI_, JB);
    plane.segment(PI_, NY - SPONGE, PI_, SPONGE, { color: 'rgba(255,255,255,0.7)', width: 1.5, dash: [6, 5] });
    plane.vector(...W(s.i, s.j), Px, Py, { color: '#ffd84a', width: 3.5, mid: 0.6 });
    plane.vector(Px, Py, ...W(PI_ + Math.sin(g.t1) * 110, JB - Math.cos(g.t1) * 110), { color: `rgba(255,216,74,${g.tir ? 1 : Math.max(0.25, Math.sqrt(g.R))})`, width: g.tir ? 3.5 : 2, mid: 0.6 });
    if (!g.tir && !hidden) plane.vector(Px, Py, ...W(PI_ + Math.sin(g.t2) * 120, JB + Math.cos(g.t2) * 120), { color: '#ffd84a', width: 3.5, mid: 0.6 });
    const X = plane.X(Px), Y = plane.Y(Py);
    const arc = (a0, a1, r, label, col) => {
      ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(X, Y, r, Math.min(a0, a1), Math.max(a0, a1)); ctx.stroke(); ctx.restore();
      const m = (a0 + a1) / 2;
      ctx.save(); ctx.font = `700 15px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.strokeText(label, X + Math.cos(m) * (r + 22), Y + Math.sin(m) * (r + 14)); ctx.fillStyle = col; ctx.fillText(label, X + Math.cos(m) * (r + 22), Y + Math.sin(m) * (r + 14)); ctx.restore();
    };
    if (state.ang > 0.5) arc(-Math.PI / 2 - g.t1, -Math.PI / 2, 40, `θ₁ ${fmt(state.ang, 1)}°`, '#ffd84a');
    if (!g.tir && !hidden && g.t2 > 0.008) arc(Math.PI / 2 - g.t2, Math.PI / 2, 40, `θ₂ ${fmt(deg(g.t2), 1)}°`, '#9fe3ff');
  }
  // 行進する列
  if (state.march && walkers.length) {
    const vis = walkers.filter((w) => !(hidden && w.med === 2));
    const pts = vis.map((w) => W(w.i, w.j));
    if (pts.length > 1) {
      // 列は、物質がかわる所で折れる（同じ物質の人どうしをつなぐ）
      for (let k = 0; k + 1 < vis.length; k++) plane.segment(...pts[k], ...pts[k + 1], { color: '#fff', width: 3 });
    }
    pts.forEach(([x, y], k) => { plane.point(x, y, { r: 6, color: vis[k].med === 1 ? '#ffb347' : '#7fe0a0', ring: '#fff' }); });
  }
  sketch.draw();
}
const redraw = redrawer(draw);

function autoGain() {
  const u = sim.u; let m = 1e-6;
  for (let j = SPONGE; j < NY - SPONGE; j += 3) for (let i = SPONGE; i < NX - SPONGE; i += 3) { const a = Math.abs(u[j * NX + i]); if (a > m) m = a; }
  // 波が通りすぎたあとの小さなゆれを大きく見せすぎないように、少し前までのいちばん大きなゆれで明るさを決める
  peak = Math.max(m, peak * 0.995);
  const target = 0.95 / peak;
  gain += (target - gain) * (target < gain ? 0.5 : 0.08);
}

let frame = 0;
function loop() {
  if (state.playing) {
    for (let s = 0; s < state.spf; s++) sim.step(drive);
    if (frame++ % 4 === 0) autoGain();
    draw();
  }
  requestAnimationFrame(loop);
}

function update() {
  const pr = P(), u = KIND[pr.kind], g = geometry(), hidden = lesson.answer !== 'show' && !state.revealed;
  $('presetSeg').innerHTML = Object.entries(PRESETS).map(([k, p]) => `<button type="button" data-p="${k}" class="${k === state.preset ? 'active' : ''}"${lesson.lock && k !== state.preset ? ' disabled' : ''}>${p.label}</button>`).join('');
  $('presetSeg').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => setPreset(b.dataset.p)));
  for (const k of ['v1', 'v2']) {
    const r = $(`${k}R`);
    if (r.dataset.kind !== pr.kind) { r.min = u.min; r.max = u.max; r.step = u.step; r.dataset.snap = u.snap; r.dataset.kind = pr.kind; }
    r.value = state[k]; r.disabled = lesson.lock;
    $(`${k}V`).textContent = `${fmt(state[k], u.digits)} ${u.unit}`;
  }
  $('angR').value = state.ang; $('angR').disabled = lesson.lock; $('angV').textContent = `${fmt(state.ang, 1)}°`;
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 動かす';
  $('pulseBtn').setAttribute('aria-pressed', String(state.mode === 'pulse'));
  $('waveBtn').setAttribute('aria-pressed', String(state.mode === 'wave'));
  document.querySelectorAll('#speedSeg button').forEach((b) => b.classList.toggle('active', Number(b.dataset.s) === state.spf));
  $('rayChk').checked = state.rays; $('marchChk').checked = state.march;
  $('revealBtn').hidden = !hidden;
  const s1 = Math.sin(g.t1);
  $('calc').innerHTML = `入射角 θ₁ ＝ ${fmt(state.ang, 1)}°<br>屈折角 θ₂ ＝ <b></b><br>`
    + `<small>sin θ₂ ＝ sin θ₁ × v₂ ÷ v₁ ＝ ${fmt(s1, 3)} × ${fmt(state.v2, u.digits)} ÷ ${fmt(state.v1, u.digits)} ＝ <span></span></small><br>`
    + `波長の比 λ₂ ÷ λ₁ ＝ v₂ ÷ v₁ ＝ ${fmt(state.v2 / state.v1, 3)}<br>`
    + `${pr.kind === 'light' ? '屈折率' : '屈折率（速さの比）'} n ＝ v₁ ÷ v₂ ＝ ${fmt(state.v1 / state.v2, 3)}`
    + (state.v2 > state.v1 ? `<br><small>臨界角 θc：sin θc ＝ v₁ ÷ v₂ より θc ＝ <i></i></small>` : '');
  const bs = $('calc').querySelectorAll('b, span, i');
  hideable(bs[0], g.tir ? '屈折しない（全反射）' : `${fmt(deg(g.t2), 1)}°`, hidden);
  hideable(bs[1], g.tir ? `${fmt(g.s2, 3)}（1 より大きいので、屈折する波はできない）` : fmt(g.s2, 3), hidden);
  if (bs[2]) hideable(bs[2], `${fmt(deg(Math.asin(state.v1 / state.v2)), 1)}°`, hidden);
  redraw();
}

function setPreset(k) {
  state.preset = k; state.v1 = PRESETS[k].v1; state.v2 = PRESETS[k].v2;
  rebuildSpeed(); restart(); update();
}

$('angR').addEventListener('input', (e) => { state.ang = Number(e.target.value); restart(); update(); });
for (const k of ['v1', 'v2']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); rebuildSpeed(); update(); });
$('playBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
$('pulseBtn').addEventListener('click', () => { state.mode = 'pulse'; state.playing = true; restart(); update(); });
$('waveBtn').addEventListener('click', () => { state.mode = 'wave'; state.playing = true; restart(); update(); });
document.querySelectorAll('#speedSeg button').forEach((b) => b.addEventListener('click', () => { state.spf = Number(b.dataset.s); update(); }));
$('rayChk').addEventListener('change', (e) => { state.rays = e.target.checked; update(); });
$('marchChk').addEventListener('change', (e) => { state.march = e.target.checked; if (state.march && !walkers.length) launchWalkers(); update(); });
$('revealBtn').addEventListener('click', () => { state.revealed = true; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
rebuildSpeed(); restart(); update();
requestAnimationFrame(loop);

window.Steps.init('wave-refraction', (v, { entered }) => {
  if (entered) {
    if (v.preset && PRESETS[v.preset]) { state.preset = v.preset; state.v1 = PRESETS[v.preset].v1; state.v2 = PRESETS[v.preset].v2; }
    const a = Number(v.angle);
    if (v.angle !== null && v.angle !== '' && Number.isFinite(a)) state.ang = Math.max(0, Math.min(80, a));
    state.rays = !!v.rays; state.march = !!v.march; state.revealed = false;
    if (v.wave === 'pulse' || v.wave === 'wave') state.mode = v.wave;
    if (v.predict !== 'on') sketch.clear();
    rebuildSpeed(); restart();
    if (state.march) launchWalkers();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
