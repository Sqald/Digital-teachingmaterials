'use strict';

/*
 * 気温と音の伝わり方（中1 理1-(1) 音／物理基礎 音波）
 * 高さによって気温がちがう空気の中を、音の波面が広がるようすを波の方程式で解いて（assets/wave2d.js）見せる。
 * 音の速さ v ＝ 331.5 ＋ 0.6t〔m/s〕。波面のうち速い（あたたかい）所の部分が先に進むので、音は冷たい方へ曲がる。
 * 昼（地面があたたかい）は上へ曲がって遠くに届きにくく、夜（地面の近くが冷えた逆転層）は下へ曲がり、地面ではね返りながら遠くまで届く。
 * 実際の速さの差は数％なので、曲がり方が見えるように差を k 倍（強調）にしてかく。方眼 1 つ ＝ 5 m、波長は約 100 m（実際の音より長い）。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer, draggable } = window.Plot;
const $ = (id) => document.getElementById(id);
const NX = 500, NY = 180, SPONGE = 24, CELL = 5, HTOP = 600, T = 40, CM = 0.5;
const SI = SPONGE + 16, SJ = NY - 1 - 6;
const SCENES = { day: [30, 18], night: [5, 15], even: [15, 15] };

const state = { scene: 'night', t0: 5, t1: 15, k: 10, playing: true, wave: 'wave', view: 'wave', rays: false, li: 380, revealed: false };
const lesson = { answer: 'show', lock: false };
const sim = Wave2D.create({ nx: NX, ny: NY, sponge: SPONGE, walls: { bottom: true } });
sim.trackEnergy(true);
const plane = new Plane($('plane'), { xmin: SPONGE, xmax: NX - SPONGE, ymin: 0, ymax: NY - SPONGE, pad: { l: 0, r: 0, t: 0, b: 0 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
let src = null, tint = null, gain = 1, egain = 4, peak = 1e-6, pulseT0 = 0, cmap = null;

const hOf = (j) => (NY - 1 - j) * CELL;
const temp = (h) => state.t0 + (state.t1 - state.t0) * Math.min(1, Math.max(0, h / HTOP));
const vReal = (t) => 331.5 + 0.6 * t;
const vMean = () => vReal((state.t0 + state.t1) / 2);
const vSim = (h) => vMean() + state.k * (vReal(temp(h)) - vMean());
function rebuild() {
  const vmax = Math.max(vSim(0), vSim(HTOP));
  cmap = (h) => (CM * vSim(h)) / vmax;
  sim.setSpeed((i, j) => cmap(hOf(j)));
  tint = Wave2D.tintMap(NX, NY, (i, j) => {
    const x = Math.max(0, Math.min(1, (temp(hOf(j)) + 10) / 50));
    return [Math.round(26 + 110 * x), Math.round(52 + 10 * x), Math.round(110 - 70 * x)];
  });
}
function restart() {
  sim.reset();
  src = sim.pointSource({ x: SI, y: SJ, r: 2 });
  pulseT0 = Math.round(T * 1.2); peak = 1e-6;
}
function drive(t) {
  if (state.wave === 'wave') src.add(0.6 * Math.sin((2 * Math.PI * t) / T) * Math.min(1, t / T));
  else {
    const sg = 0.45 * T, tt = t - pulseT0, x = tt / sg, w = (2 * Math.PI) / T;
    if (Math.abs(x) < 4) src.add((0.6 * ((-w * Math.sin(w * tt) - (Math.cos(w * tt) * 2 * x) / sg) * Math.exp(-x * x))) / w);
  }
}

// 音線：水平な層の中では、cos θ ÷ v が一定（屈折の法則）。少しずつ進めて向きを変える
function rays() {
  const out = [];
  for (let a = -15; a <= 40; a += 5) {
    let x = SI, h = hOf(SJ), th = (a * Math.PI) / 180;
    const pts = [[x, h / CELL]];
    for (let s = 0; s < 1400; s++) {
      const hh = h / CELL, dc = (cmap((hh + 0.5) * CELL) - cmap((hh - 0.5) * CELL));
      th += (-dc / cmap(h)) * Math.cos(th);
      x += Math.cos(th); h += Math.sin(th) * CELL;
      if (h < 0) { h = -h; th = -th; }
      pts.push([x, h / CELL]);
      if (x > NX - SPONGE || h / CELL > NY - SPONGE) break;
    }
    out.push(pts);
  }
  return out;
}

const listenerJ = NY - 1 - 3;
const refI = SI + 40;
draggable(plane, [{ get: () => ({ x: state.li, y: NY - 1 - listenerJ + 2 }), set: (x) => { state.li = Math.max(SI + 30, Math.min(NX - SPONGE - 4, Math.round(x))); update(); } }], () => {});

function level(i) {
  const E = sim.energy; let e = 0;
  for (let dj = 0; dj < 3; dj++) e += E[(listenerJ - dj) * NX + i];
  return Math.sqrt(e / 3);
}

function draw() {
  const hidden = lesson.answer !== 'show' && !state.revealed;
  plane.begin();
  const { ctx } = plane;
  sim.render(ctx, plane.X(0), plane.Y(NY - 1), NX * plane.sx, NY * plane.sy, { tint, gain, mode: state.view, energyGain: egain, energyDb: 26 });
  const coverX = SI + 70;
  if (hidden) {
    plane.rect(coverX, 0, NX, NY, { fill: '#3a4450' });
    plane.text('？　音はどう進む？', (coverX + NX - SPONGE) / 2, (NY - SPONGE) / 2, { align: 'center', size: 18, bold: true, color: '#fff', bg: false });
  }
  if (state.rays && !hidden) for (const pts of rays()) plane.poly(pts, { color: 'rgba(255,230,120,0.85)', width: 1.6, clip: true });
  // 地面と高さの目もり
  plane.rect(0, -2, NX, 1.2, { fill: '#6b4f2a' });
  for (let h = 100; h < (NY - SPONGE) * CELL; h += 100) plane.text(`${h} m`, SPONGE + 2, h / CELL, { size: 11, color: 'rgba(255,255,255,0.75)', bg: false });
  for (let d = 500; d < (NX - SPONGE - SI) * CELL; d += 500) { const x = SI + d / CELL; plane.segment(x, 0, x, 3, { color: '#fff', width: 1.5 }); plane.text(`${d / 1000} km`, x, 3, { dy: -8, align: 'center', size: 11, color: 'rgba(255,255,255,0.8)', bg: false }); }
  ctx.save(); ctx.font = `22px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  ctx.fillText('📢', plane.X(SI), plane.Y(NY - 1 - SJ) + 10);
  ctx.fillText('🧍', plane.X(state.li), plane.Y(1) + 2);
  ctx.restore();
  plane.text(`${fmt((state.li - SI) * CELL / 1000, 2)} km`, state.li, 9, { dy: -16, align: 'center', size: 12, bold: true, color: '#fff', bg: 'rgba(0,0,0,0.5)' });
  sketch.draw();
}
const redraw = redrawer(draw);

function autoGain() {
  const u = sim.u, E = sim.energy; let m = 1e-6, em = 1e-9;
  for (let j = SPONGE; j < NY; j += 2) for (let i = SI + 30; i < NX - SPONGE; i += 3) { const k = j * NX + i; const a = Math.abs(u[k]); if (a > m) m = a; if (E[k] > em) em = E[k]; }
  peak = Math.max(m, peak * 0.995);
  const target = 0.9 / peak;
  gain += (target - gain) * (target < gain ? 0.5 : 0.08);
  egain += (1 / Math.sqrt(em) - egain) * 0.1;
}
let frame = 0;
function loop() {
  if (state.playing) {
    for (let s = 0; s < 4; s++) sim.step(drive);
    if (frame++ % 4 === 0) { autoGain(); hearUpdate(); }
    draw();
  }
  requestAnimationFrame(loop);
}
function hearUpdate() {
  const hidden = lesson.answer !== 'show' && !state.revealed;
  const L = level(state.li), R = level(refI);
  const db = R > 1e-9 && L > 1e-12 ? 20 * Math.log10(L / R) : -60;
  $('meter').style.width = hidden ? '0%' : `${Math.max(0, Math.min(100, 100 + db * 2.5))}%`;
  $('hear').innerHTML = hidden ? '？' : `200 m の所とくらべて <b>${db > -59 ? fmt(db, 1) : '−60 以下'} dB</b><br><small>（−6 dB でゆれの大きさが約半分。音を出し続けて、しばらく待ってから読もう）</small>`;
}

const pc = $('prof'), pctx = pc.getContext('2d');
function drawProfile() {
  const r = pc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  pc.width = Math.max(1, r.width * dpr); pc.height = Math.max(1, r.height * dpr);
  const ctx = pctx; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, L = 46, B = 24, Tp = 8, Rt = 10;
  const X = (t) => L + ((t + 10) / 50) * (W - L - Rt), Y = (h) => H - B - (h / 800) * (H - B - Tp);
  ctx.clearRect(0, 0, W, H);
  ctx.font = `11px ${Plot.FONT}`; ctx.strokeStyle = '#e6e9ed'; ctx.fillStyle = '#5b6672';
  for (let t = -10; t <= 40; t += 10) { ctx.beginPath(); ctx.moveTo(X(t), Y(0)); ctx.lineTo(X(t), Y(800)); ctx.stroke(); ctx.textAlign = 'center'; ctx.fillText(`${t}℃`, X(t), H - 8); }
  for (let h = 0; h <= 800; h += 200) { ctx.beginPath(); ctx.moveTo(X(-10), Y(h)); ctx.lineTo(X(40), Y(h)); ctx.stroke(); ctx.textAlign = 'right'; ctx.fillText(`${h} m`, L - 4, Y(h) + 4); }
  ctx.strokeStyle = '#d0402b'; ctx.lineWidth = 3; ctx.beginPath();
  for (let h = 0; h <= 800; h += 10) { const x = X(temp(h)), y = Y(h); if (h === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
  ctx.stroke();
  ctx.fillStyle = '#d0402b'; ctx.textAlign = 'left'; ctx.fillText('気温', X(temp(700)) + 6, Y(700));
}

function update() {
  const hidden = lesson.answer !== 'show' && !state.revealed;
  document.querySelectorAll('#sceneSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.s === state.scene); b.disabled = lesson.lock && b.dataset.s !== state.scene; });
  document.querySelectorAll('#viewSeg button').forEach((b) => b.classList.toggle('active', b.dataset.v === state.view));
  $('t0R').value = state.t0; $('t1R').value = state.t1; $('kR').value = state.k;
  $('t0R').disabled = $('t1R').disabled = lesson.lock;
  $('t0V').textContent = `${fmt(state.t0, 1)}℃`; $('t1V').textContent = `${fmt(state.t1, 1)}℃`; $('kV').textContent = `${fmt(state.k, 1)} 倍`;
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 動かす';
  $('pulseBtn').setAttribute('aria-pressed', String(state.wave === 'pulse'));
  $('waveBtn').setAttribute('aria-pressed', String(state.wave === 'wave'));
  $('rayChk').checked = state.rays;
  $('revealBtn').hidden = !hidden;
  const v0 = vReal(state.t0), v1 = vReal(state.t1);
  $('calc').innerHTML = `地面の近く：v ＝ 331.5 ＋ 0.6 × ${fmt(state.t0, 1)} ＝ ${fmt(v0, 1)} m/s<br>上空（${HTOP} m）：v ＝ 331.5 ＋ 0.6 × ${fmt(state.t1, 1)} ＝ ${fmt(v1, 1)} m/s<br>`
    + `速さの差 ${fmt(Math.abs(v1 - v0), 1)} m/s（${fmt((Math.abs(v1 - v0) / v0) * 100, 1)}％）<br>音が曲がる向き：<b></b>`;
  hideable($('calc').querySelector('b'), Math.abs(v1 - v0) < 0.05 ? 'まっすぐ（曲がらない）' : v1 > v0 ? '下向き（地面の方へ）→ 遠くまで届く' : '上向き（空の方へ）→ 遠くでは聞こえにくい', hidden);
  drawProfile();
  hearUpdate();
  redraw();
}
function setScene(s) { state.scene = s; [state.t0, state.t1] = SCENES[s]; rebuild(); restart(); update(); }

document.querySelectorAll('#sceneSeg button').forEach((b) => b.addEventListener('click', () => setScene(b.dataset.s)));
document.querySelectorAll('#viewSeg button').forEach((b) => b.addEventListener('click', () => { state.view = b.dataset.v; update(); }));
for (const [id, k] of [['t0R', 't0'], ['t1R', 't1']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.scene = ''; rebuild(); update(); });
$('kR').addEventListener('input', (e) => { state.k = Number(e.target.value); rebuild(); update(); });
$('playBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
$('pulseBtn').addEventListener('click', () => { state.wave = 'pulse'; state.view = 'wave'; state.playing = true; restart(); update(); });
$('waveBtn').addEventListener('click', () => { state.wave = 'wave'; state.playing = true; restart(); update(); });
$('rayChk').addEventListener('change', (e) => { state.rays = e.target.checked; update(); });
$('revealBtn').addEventListener('click', () => { state.revealed = true; update(); });
new ResizeObserver(() => { redraw(); drawProfile(); }).observe(document.querySelector('.sim'));
rebuild(); restart(); update();
requestAnimationFrame(loop);

window.Steps.init('sound-refraction', (v, { entered }) => {
  if (entered) {
    if (v.scene && SCENES[v.scene]) { state.scene = v.scene; [state.t0, state.t1] = SCENES[v.scene]; }
    if (v.view === 'wave' || v.view === 'energy') state.view = v.view;
    state.rays = !!v.rays; state.revealed = false;
    if (v.predict !== 'on') sketch.clear();
    rebuild(); restart();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
