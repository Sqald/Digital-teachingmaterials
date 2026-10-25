'use strict';

/*
 * 電波が出るしくみ（中3 理科 科学技術／物理 (3) 電磁波）
 * ふれる電荷（電気双極子 p ＝ p₀ cos ωt）のまわりの電場を、正確な式で計算して電気力線をかく。
 * 電気力線は ψ(r, θ, t) ＝ sin²θ [ cos(ωt − kr) ÷ (kr) − sin(ωt − kr) ] の等高線になる（k ＝ 2π ÷ λ）。
 *   近く（kr ≪ 1）：ψ ≈ sin²θ cos ωt ÷ (kr) …… 止まった双極子の電気力線が、向きを変えながら息をするように動く
 *   遠く（kr ≫ 1）：ψ ≈ −sin²θ sin(ωt − kr) …… 閉じた輪が光の速さで外へ進む（電波）
 * 色は電場のたての成分（遠くでも見えるように、距離 r をかけて強さをそろえる）。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { f: 100, ph: 0, playing: true, speed: 0.25, lines: true, color: true, rings: false, revealed: false };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -5, xmax: 5, ymin: -3.6, ymax: 3.6, pad: { l: 0, r: 0, t: 0, b: 0 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const GW = 220, GH = 166;
const off = document.createElement('canvas'); off.width = GW; off.height = GH;
const octx = off.getContext('2d'), img = octx.createImageData(GW, GH);
const psi = new Float32Array((GW + 1) * (GH + 1));
const LEVELS = [0.2, 0.5, 0.8, 1.3, 2, 3.2, 5];

const lam = () => 300 / state.f;
function field() {
  const r0 = plane.r, k = (2 * Math.PI) / lam(), w = 2 * Math.PI * state.ph;
  for (let j = 0; j <= GH; j++) for (let i = 0; i <= GW; i++) {
    const x = r0.xmin + ((r0.xmax - r0.xmin) * i) / GW, y = r0.ymax - ((r0.ymax - r0.ymin) * j) / GH;
    const r = Math.max(1e-3, Math.hypot(x, y)), s2 = (x * x) / (r * r), tau = w - k * r;
    psi[j * (GW + 1) + i] = s2 * (Math.cos(tau) / (k * r) - Math.sin(tau));
  }
}
// 等高線（マーチング・スクエア）
function contour(level, ctx) {
  const r0 = plane.r, X = (i) => plane.X(r0.xmin + ((r0.xmax - r0.xmin) * i) / GW), Y = (j) => plane.Y(r0.ymax - ((r0.ymax - r0.ymin) * j) / GH);
  const rmin = 0.2;
  ctx.beginPath();
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const x = r0.xmin + ((r0.xmax - r0.xmin) * (i + 0.5)) / GW, y = r0.ymax - ((r0.ymax - r0.ymin) * (j + 0.5)) / GH;
    if (Math.hypot(x, y) < rmin) continue;
    const a = psi[j * (GW + 1) + i] - level, b = psi[j * (GW + 1) + i + 1] - level, c = psi[(j + 1) * (GW + 1) + i + 1] - level, d = psi[(j + 1) * (GW + 1) + i] - level;
    const pts = [];
    if ((a > 0) !== (b > 0)) pts.push([i + a / (a - b), j]);
    if ((b > 0) !== (c > 0)) pts.push([i + 1, j + b / (b - c)]);
    if ((c > 0) !== (d > 0)) pts.push([i + 1 - c / (c - d), j + 1]);
    if ((d > 0) !== (a > 0)) pts.push([i, j + 1 - d / (d - a)]);
    for (let p = 0; p + 1 < pts.length; p += 2) { ctx.moveTo(X(pts[p][0]), Y(pts[p][1])); ctx.lineTo(X(pts[p + 1][0]), Y(pts[p + 1][1])); }
  }
  ctx.stroke();
}

function draw() {
  const hidden = lesson.answer !== 'show' && !state.revealed;
  plane.begin();
  const { ctx } = plane, r0 = plane.r;
  field();
  if (state.color) {
    const d = img.data, dx = (r0.xmax - r0.xmin) / GW;
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const x = r0.xmin + dx * (i + 0.5), y = r0.ymax - ((r0.ymax - r0.ymin) * (j + 0.5)) / GH, rho = Math.abs(x) + 1e-3, r = Math.hypot(x, y);
      // たての成分 E_z ＝ (1/ρ) ∂ψ/∂ρ（ρ ＝ |x|）
      const dpsi = (psi[j * (GW + 1) + i + 1] - psi[j * (GW + 1) + i]) / dx * Math.sign(x || 1);
      const v = Math.max(-1, Math.min(1, (dpsi / rho) * r * 0.35));
      const q = (j * GW + i) * 4;
      if (v > 0) { d[q] = 255; d[q + 1] = 255 - 150 * v; d[q + 2] = 255 - 160 * v; } else { d[q] = 255 + 160 * v; d[q + 1] = 255 + 110 * v; d[q + 2] = 255; }
      d[q + 3] = 255;
    }
    octx.putImageData(img, 0, 0);
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(off, plane.X(r0.xmin), plane.Y(r0.ymax), plane.X(r0.xmax) - plane.X(r0.xmin), plane.Y(r0.ymin) - plane.Y(r0.ymax)); ctx.restore();
  }
  if (state.lines) {
    ctx.save(); ctx.lineWidth = 1.6; ctx.strokeStyle = '#1f2933';
    for (const L of LEVELS) { contour(L, ctx); contour(-L, ctx); }
    ctx.restore();
  }
  if (state.rings) for (let n = 1; n * lam() < 7; n++) plane.circle(0, 0, n * lam(), { color: 'rgba(138,79,209,0.6)', width: 1.5, dash: [6, 5] });
  if (hidden) {
    ctx.save(); ctx.fillStyle = '#eef1f4'; ctx.beginPath(); ctx.rect(0, 0, plane.w, plane.h); ctx.arc(plane.X(0), plane.Y(0), 0.45 * lam() * plane.sx, 0, Math.PI * 2, true); ctx.fill('evenodd'); ctx.restore();
    plane.text('？　遠くでは電気力線はどうなる？', 0, r0.ymin + 0.4, { align: 'center', size: 16, bold: true, color: COLORS.soft });
  }
  // アンテナと電荷
  const p = Math.cos(2 * Math.PI * state.ph), h = 0.3;
  plane.segment(0, -h, 0, h, { color: '#5b6672', width: 5 });
  const q = Math.abs(p);
  for (const [y, sgn] of [[h, p >= 0 ? '+' : '−'], [-h, p >= 0 ? '−' : '+']]) {
    const col = sgn === '+' ? COLORS.red : COLORS.main;
    plane.point(0, y, { r: 4 + 7 * q, color: col });
    if (q > 0.25) plane.text(sgn, 0, y, { align: 'center', size: 10 + 7 * q, bold: true, color: '#fff', bg: false });
  }
  plane.text(`λ ＝ ${fmt(lam(), 2)} m`, r0.xmin + 0.15, r0.ymax - 0.3, { size: 14, bold: true });
  plane.segment(r0.xmin + 0.15, r0.ymax - 0.6, r0.xmin + 0.15 + Math.min(lam(), r0.xmax - r0.xmin - 0.5), r0.ymax - 0.6, { color: COLORS.third, width: 3 });
  sketch.draw();
}
const redraw = redrawer(draw);

function update() {
  const hidden = lesson.answer !== 'show' && !state.revealed, l = lam();
  $('fR').value = state.f; $('fR').disabled = lesson.lock; $('fV').textContent = `${fmt(state.f, 1)} MHz`;
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 動かす';
  document.querySelectorAll('#speedSeg button').forEach((b) => b.classList.toggle('active', Number(b.dataset.s) === state.speed));
  $('lineChk').checked = state.lines; $('colorChk').checked = state.color; $('ringChk').checked = state.rings;
  $('revealBtn').hidden = !hidden;
  $('calc').innerHTML = `波長 λ ＝ c ÷ f ＝ 3.0×10⁸ ÷ (${fmt(state.f, 1)}×10⁶) ＝ <b></b><br>1 回ふれる時間 T ＝ 1 ÷ f ＝ ${fmt(1000 / state.f, 2)} ナノ秒<br>半波長アンテナの長さ λ ÷ 2 ＝ <span></span><br><small>FM ラジオ（80 MHz 前後）は約 1.9 m、テレビ（500 MHz）は約 30 cm、スマホ（2 GHz）は約 7.5 cm</small>`;
  hideable($('calc').querySelector('b'), `${fmt(l, 2)} m`, hidden);
  hideable($('calc').querySelector('span'), `${fmt(l / 2, 2)} m`, hidden);
  redraw();
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (state.playing) { state.ph += dt * state.speed; draw(); }
  requestAnimationFrame(loop);
}
$('fR').addEventListener('input', (e) => { state.f = Number(e.target.value); update(); });
$('playBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
$('stepBtn').addEventListener('click', () => { state.playing = false; state.ph += 1 / 16; update(); });
document.querySelectorAll('#speedSeg button').forEach((b) => b.addEventListener('click', () => { state.speed = Number(b.dataset.s); update(); }));
$('lineChk').addEventListener('change', (e) => { state.lines = e.target.checked; update(); });
$('colorChk').addEventListener('change', (e) => { state.color = e.target.checked; update(); });
$('ringChk').addEventListener('change', (e) => { state.rings = e.target.checked; update(); });
$('revealBtn').addEventListener('click', () => { state.revealed = true; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();
requestAnimationFrame(loop);

window.Steps.init('antenna-radiation', (v, { entered }) => {
  if (entered) {
    const f = Number(v.freq);
    if (v.freq !== null && v.freq !== '' && Number.isFinite(f)) state.f = Math.max(30, Math.min(300, f));
    if (v.rings !== undefined) state.rings = !!v.rings;
    state.revealed = false;
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
