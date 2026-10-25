'use strict';

/*
 * 全反射と光ファイバー（中1 理1-(1) 光の屈折／物理基礎・物理 波の屈折）
 * 遅い物質（ガラス・水）から速い物質（空気）へ進む波を、波の方程式で解いて（assets/wave2d.js）面として見せる。
 * 入ってくる波面と境界の交点は、境界にそって v₁ ÷ sin θ₁ の速さで走る。向こう側の波がこれについていけるのは
 * v₁ ÷ sin θ₁ ≧ v₂ のときだけなので、sin θ₁ ＞ v₁ ÷ v₂（臨界角より大きい）と全部はね返る。
 * 反射率は、波の方程式の境界の条件から R ＝ ((cos θ₁/v₁ − cos θ₂/v₂) ÷ (cos θ₁/v₁ ＋ cos θ₂/v₂))²（光の s 偏光と同じ形）。
 * 光ファイバーは、遅いコアを速いクラッドで包んだもの。壁に当たる角度が臨界角より大きければ、全反射をくり返して遠くまで届く。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const CMAX = 0.55, T = 54, SPONGE = 22;
const GRID = { boundary: { nx: 360, ny: 240 }, fiber: { nx: 420, ny: 210 } };
const JB = 120, PI_ = 180, FJ = 72, FI = 150, HW = 28;

const state = { mode: 'boundary', ang: 30, alpha: 20, v1: 20, v2: 30, bend: 0, playing: true, wave: 'wave', spf: 3, rays: true, trace: false, revealed: false };
const lesson = { answer: 'show', lock: false, modeLock: false };
let sim = null, src = null, tint = null, gain = 1, peak = 1e-6, pulseT0 = 0, traceT = 0;
const plane = new Plane($('plane'), { xmin: 0, xmax: 1, ymin: 0, ymax: 1, pad: { l: 0, r: 0, t: 0, b: 0 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const rad = (d) => (d * Math.PI) / 180, deg = (r) => (r * 180) / Math.PI;
const cOf = (v) => (CMAX * v) / Math.max(state.v1, state.v2);
const fib = () => state.mode === 'fiber';

// 入射角（境界の法線から）。光ファイバーでは壁に当たる角度 90° − α
const incAngle = () => (fib() ? 90 - state.alpha : state.ang);
function fresnel(t1d) {
  const t1 = rad(t1d), s2 = (Math.sin(t1) * state.v2) / state.v1;
  if (s2 >= 1) return { R: 1, tir: true, t2: null, s2 };
  const t2 = Math.asin(s2), a = Math.cos(t1) / state.v1, b = Math.cos(t2) / state.v2;
  return { R: ((a - b) / (a + b)) ** 2, tir: false, t2, s2 };
}
const critical = () => (state.v2 > state.v1 ? deg(Math.asin(state.v1 / state.v2)) : null);

// 光ファイバーのコアの中心線からの距離（まっすぐ → 円の弧 → 下へまっすぐ）
function fiberDist(i, j) {
  if (i <= FI || state.bend < 0.02) return Math.abs(j - FJ);
  const R = 70 / state.bend, cx = FI, cy = FJ + R;
  if (j >= cy) return Math.abs(i - (cx + R));
  return Math.abs(Math.hypot(i - cx, j - cy) - R);
}
const inCore = (i, j) => fiberDist(i, j) <= HW;

function rebuild(resetGrid) {
  const g = GRID[state.mode];
  if (resetGrid || !sim || sim.nx !== g.nx) {
    sim = Wave2D.create({ nx: g.nx, ny: g.ny, sponge: SPONGE });
    plane.setView({ xmin: SPONGE, xmax: g.nx - SPONGE, ymin: SPONGE, ymax: g.ny - SPONGE });
  }
  const c1 = cOf(state.v1), c2 = cOf(state.v2);
  if (fib()) {
    sim.setSpeed((i, j) => (inCore(i, j) ? c1 : c2));
    tint = Wave2D.tintMap(g.nx, g.ny, (i, j) => (inCore(i, j) ? [40, 100, 112] : [22, 44, 70]));
  } else {
    sim.setSpeed((i, j) => (j < JB ? c1 : c2));
    tint = Wave2D.tintMap(g.nx, g.ny, (i, j) => (j < JB ? [40, 100, 112] : [22, 44, 70]));
  }
}
function sourcePos() {
  if (fib()) { const a = rad(state.alpha); return { i: SPONGE + 4, j: FJ, d: { i: Math.cos(a), j: Math.sin(a) }, len: 54, sig: 20 }; }
  const t1 = rad(state.ang), d = { i: Math.sin(t1), j: Math.cos(t1) };
  const D = Math.min(110, (JB - SPONGE - 8) / Math.max(1e-6, d.j), (PI_ - SPONGE - 8) / Math.max(1e-6, d.i));
  return { i: PI_ - D * d.i, j: JB - D * d.j, d, len: 150, sig: 42 };
}
function restart() {
  sim.reset();
  const s = sourcePos();
  src = sim.lineSource({ x: s.i, y: s.j, angle: Math.atan2(s.d.j, s.d.i), length: s.len, sigma: s.sig });
  pulseT0 = Math.round(T * 1.5); peak = 1e-6; traceT = 0;
}
function drive(t) {
  if (state.wave === 'wave') src.add(Math.sin((2 * Math.PI * t) / T) * Math.min(1, t / T));
  else {
    const sg = 0.45 * T, tt = t - pulseT0, x = tt / sg, w = (2 * Math.PI) / T;
    if (Math.abs(x) < 4) src.add(((-w * Math.sin(w * tt) - (Math.cos(w * tt) * 2 * x) / sg) * Math.exp(-x * x)) / w);
  }
  traceT++;
}

const NYc = () => sim.ny;
const W = (i, j) => [i, NYc() - j];
function draw() {
  const hidden = lesson.answer !== 'show' && !state.revealed;
  plane.begin();
  const { ctx } = plane, g = GRID[state.mode];
  sim.render(ctx, plane.X(0), plane.Y(g.ny), g.nx * plane.sx, g.ny * plane.sy, { tint, gain });
  if (fib()) drawFiber(hidden); else drawBoundary(hidden);
  sketch.draw();
}
function label(str, x, y, opts = {}) { plane.text(str, x, y, { size: 14, bold: true, color: '#fff', bg: 'rgba(0,0,0,0.45)', ...opts }); }
function arcAt(X, Y, a0, a1, r, text, col) {
  const { ctx } = plane;
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(X, Y, r, Math.min(a0, a1), Math.max(a0, a1)); ctx.stroke(); ctx.restore();
  const m = (a0 + a1) / 2, tx = X + Math.cos(m) * (r + 24), ty = Y + Math.sin(m) * (r + 14);
  ctx.save(); ctx.font = `700 15px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.strokeText(text, tx, ty); ctx.fillStyle = col; ctx.fillText(text, tx, ty); ctx.restore();
}
function drawBoundary(hidden) {
  const yb = NYc() - JB, f = fresnel(state.ang);
  if (hidden) {
    plane.rect(0, 0, 400, yb, { fill: '#3a4450' });
    plane.rect(PI_, yb, 400, 400, { fill: '#3a4450' });
    plane.text('？　波はどう進む？', PI_ + 40, yb / 2 + 10, { align: 'center', size: 17, bold: true, color: '#fff', bg: false });
  }
  plane.segment(0, yb, 400, yb, { color: 'rgba(255,255,255,0.85)', width: 2 });
  label(`ガラス・水（遅い）　v₁ ＝ ${fmt(state.v1, 1)} 万km/s`, 360 - SPONGE - 6, yb + 16, { align: 'right' });
  label(`空気（速い）　v₂ ＝ ${fmt(state.v2, 1)} 万km/s`, 360 - SPONGE - 6, yb - 16, { align: 'right' });
  const [Px, Py] = W(PI_, JB);
  if (state.rays) {
    const s = sourcePos(), t1 = rad(state.ang);
    plane.segment(PI_, NYc() - SPONGE, PI_, SPONGE, { color: 'rgba(255,255,255,0.7)', width: 1.5, dash: [6, 5] });
    plane.vector(...W(s.i, s.j), Px, Py, { color: '#ffd84a', width: 3.5, mid: 0.6 });
    if (!hidden) {
      plane.vector(Px, Py, ...W(PI_ + Math.sin(t1) * 110, JB - Math.cos(t1) * 110), { color: `rgba(255,216,74,${Math.max(0.25, Math.sqrt(f.R))})`, width: 1.5 + 2 * f.R, mid: 0.6 });
      if (!f.tir) plane.vector(Px, Py, ...W(PI_ + Math.sin(f.t2) * 120, JB + Math.cos(f.t2) * 120), { color: `rgba(255,216,74,${Math.max(0.3, Math.sqrt(1 - f.R))})`, width: 1.5 + 2 * (1 - f.R), mid: 0.6 });
    }
    const X = plane.X(Px), Y = plane.Y(Py);
    if (state.ang > 0.5) arcAt(X, Y, -Math.PI / 2 - t1, -Math.PI / 2, 40, `θ₁ ${fmt(state.ang, 1)}°`, '#ffd84a');
    if (!hidden && !f.tir && f.t2 > 0.008) arcAt(X, Y, Math.PI / 2 - f.t2, Math.PI / 2, 40, `θ₂ ${fmt(deg(f.t2), 1)}°`, '#9fe3ff');
  }
  // 境界を走る交点（v₁ ÷ sin θ₁）と、向こう側の波がいちばん速く進める点（v₂）
  if (state.trace && state.ang > 1) {
    const u = cOf(state.v1) / Math.sin(rad(state.ang)), c2 = cOf(state.v2);
    const x0 = SPONGE + 10, span = 360 - 2 * SPONGE - 20, dur = span / Math.min(u, c2);
    const tt = traceT % Math.round(dur * 1.15);
    const xa = x0 + Math.min(span, u * tt), xb = x0 + Math.min(span, c2 * tt);
    plane.point(xa, yb, { r: 8, color: '#ffb347', ring: '#fff' });
    plane.text('交点', xa, yb, { dy: 22, align: 'center', size: 13, bold: true, color: '#ffb347', bg: 'rgba(0,0,0,0.5)' });
    if (!hidden) {
      plane.point(xb, yb - 8, { r: 7, color: '#7fe0a0', ring: '#fff' });
      plane.text('v₂ の速さ', xb, yb - 8, { dy: -18, align: 'center', size: 13, bold: true, color: '#7fe0a0', bg: 'rgba(0,0,0,0.5)' });
    }
  }
}
function drawFiber(hidden) {
  const ny = NYc(), f = fresnel(incAngle());
  // コアのふち
  const { ctx } = plane;
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.5;
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    for (let i = 0; i <= GRID.fiber.nx; i += 2) {
      let pi, pj;
      if (i <= FI || state.bend < 0.02) { pi = i; pj = FJ + sgn * HW; } else {
        const R = 70 / state.bend, a = (i - FI) / R;
        if (a > Math.PI / 2) { const r = R - sgn * HW; pi = FI + r; pj = FJ + R + (i - FI - (R * Math.PI) / 2); } else { const r = R - sgn * HW; pi = FI + r * Math.sin(a); pj = FJ + R - r * Math.cos(a); }
      }
      const [x, y] = W(pi, pj);
      if (i === 0) ctx.moveTo(plane.X(x), plane.Y(y)); else ctx.lineTo(plane.X(x), plane.Y(y));
    }
    ctx.stroke();
  }
  ctx.restore();
  if (hidden) {
    plane.rect(FI + 20, 0, 500, 400, { fill: '#3a4450' });
    plane.text('？', FI + 130, ny / 2, { align: 'center', size: 30, bold: true, color: '#fff', bg: false });
  }
  label(`コア（中心）v₁ ＝ ${fmt(state.v1, 1)} 万km/s`, SPONGE + 40, ny - FJ - HW + 11, { size: 13 });
  label(`クラッド（まわり）v₂ ＝ ${fmt(state.v2, 1)} 万km/s`, SPONGE + 6, SPONGE + 12);
  // まっすぐな所の光線（壁で反射をくり返す）
  if (state.rays) {
    const a = rad(state.alpha);
    let i = SPONGE + 4, j = FJ, di = Math.cos(a), dj = Math.sin(a), first = true;
    const end = state.bend < 0.02 ? GRID.fiber.nx - SPONGE : FI + 20;
    for (let n = 0; n < 30 && i < end; n++) {
      const tWall = dj === 0 ? Infinity : ((dj > 0 ? FJ + HW : FJ - HW) - j) / dj;
      const tEnd = (end - i) / di, tt = Math.min(tWall, tEnd);
      const ni = i + di * tt, nj = j + dj * tt;
      plane.vector(...W(i, j), ...W(ni, nj), { color: '#ffd84a', width: 3, mid: 0.55, head: 9 });
      if (tt === tEnd) break;
      if (first && !hidden) {
        // 最初に壁に当たった所で角度をかく
        const X = plane.X(ni), Y = plane.Y(ny - nj);
        // 壁の法線（コアの内向き）と、もどる向きの光線との間の角
        const nrm = dj < 0 ? Math.PI / 2 : -Math.PI / 2, back = Math.atan2(-dj, -di);
        plane.segment(ni, ny - nj + 30, ni, ny - nj - 30, { color: 'rgba(255,255,255,0.7)', width: 1.2, dash: [4, 4] });
        arcAt(X, Y, nrm, back, 26, `${fmt(incAngle(), 1)}°`, '#ffd84a');
        if (!f.tir) {
          const t2 = f.t2; const oi = ni + Math.sin(t2) * 60, oj = nj + Math.cos(t2) * 60 * (dj > 0 ? 1 : -1);
          plane.vector(...W(ni, nj), ...W(oi, oj), { color: 'rgba(255,216,74,0.8)', width: 2.5, mid: 0.6 });
        }
        first = false;
      }
      i = ni; j = nj; dj = -dj;
    }
  }
}
const redraw = redrawer(draw);

function autoGain() {
  const u = sim.u, nx = sim.nx; let m = 1e-6;
  for (let j = SPONGE; j < sim.ny - SPONGE; j += 3) for (let i = SPONGE; i < nx - SPONGE; i += 3) { const a = Math.abs(u[j * nx + i]); if (a > m) m = a; }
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

// 反射率のグラフ
const gc = $('rgraph'), gctx = gc.getContext('2d');
function drawGraph() {
  const r = gc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  gc.width = Math.max(1, r.width * dpr); gc.height = Math.max(1, r.height * dpr);
  const ctx = gctx; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const Wd = r.width, H = r.height, L = 40, B = 26, Tp = 10, Rt = 12;
  const X = (a) => L + (a / 90) * (Wd - L - Rt), Y = (v) => H - B - v * (H - B - Tp);
  ctx.clearRect(0, 0, Wd, H);
  ctx.font = `12px ${Plot.FONT}`; ctx.fillStyle = '#5b6672'; ctx.strokeStyle = '#e6e9ed'; ctx.lineWidth = 1;
  for (let a = 0; a <= 90; a += 15) { ctx.beginPath(); ctx.moveTo(X(a), Y(0)); ctx.lineTo(X(a), Y(1)); ctx.stroke(); ctx.textAlign = 'center'; ctx.fillText(`${a}°`, X(a), H - 8); }
  for (let v = 0; v <= 1.001; v += 0.25) { ctx.beginPath(); ctx.moveTo(X(0), Y(v)); ctx.lineTo(X(90), Y(v)); ctx.stroke(); ctx.textAlign = 'right'; ctx.fillText(`${Math.round(v * 100)}%`, L - 4, Y(v) + 4); }
  const hidden = lesson.answer !== 'show' && !state.revealed;
  const c = critical();
  if (!hidden) {
    ctx.strokeStyle = '#1f7ad1'; ctx.lineWidth = 2.5; ctx.beginPath();
    for (let a = 0; a <= 90; a += 0.25) { const v = fresnel(Math.min(89.99, a)).R; if (a === 0) ctx.moveTo(X(a), Y(v)); else ctx.lineTo(X(a), Y(v)); }
    ctx.stroke();
    if (c !== null) { ctx.setLineDash([5, 4]); ctx.strokeStyle = '#d0402b'; ctx.beginPath(); ctx.moveTo(X(c), Y(0)); ctx.lineTo(X(c), Y(1)); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#d0402b'; ctx.textAlign = 'left'; ctx.fillText(`臨界角 ${fmt(c, 1)}°`, X(c) + 4, Y(0.55)); }
  }
  const a = incAngle(), v = fresnel(Math.min(89.99, a)).R;
  ctx.fillStyle = '#e2703a'; ctx.beginPath(); ctx.arc(X(a), hidden ? Y(0) : Y(v), 6, 0, Math.PI * 2); ctx.fill();
}

function update() {
  const hidden = lesson.answer !== 'show' && !state.revealed, a = incAngle(), f = fresnel(a), c = critical();
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.modeLock && b.dataset.m !== state.mode; });
  $('stage').classList.toggle('fiber', fib());
  $('angName').textContent = fib() ? 'α' : 'θ₁';
  const ar = $('angR');
  if (ar.dataset.m !== state.mode) { ar.max = fib() ? 60 : 85; ar.dataset.snap = fib() ? '' : (c ? String(Math.round(c * 10) / 10) : ''); ar.dataset.m = state.mode; }
  if (!fib()) ar.dataset.snap = c ? String(Math.round(c * 10) / 10) : '';
  ar.value = fib() ? state.alpha : state.ang; ar.disabled = lesson.lock;
  $('angV').textContent = `${fmt(fib() ? state.alpha : state.ang, 1)}°`;
  for (const k of ['v1', 'v2']) { $(`${k}R`).value = state[k]; $(`${k}R`).disabled = lesson.lock; $(`${k}V`).textContent = `${fmt(state[k], 1)} 万km/s`; }
  $('bendRow').hidden = !fib(); $('bendR').value = state.bend; $('bendR').disabled = lesson.lock; $('bendV').textContent = state.bend < 0.02 ? 'まっすぐ' : `半径 ${fmt(70 / state.bend / 10, 1)}`;
  $('traceRow').hidden = fib();
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 動かす';
  $('pulseBtn').setAttribute('aria-pressed', String(state.wave === 'pulse'));
  $('waveBtn').setAttribute('aria-pressed', String(state.wave === 'wave'));
  document.querySelectorAll('#speedSeg button').forEach((b) => b.classList.toggle('active', Number(b.dataset.s) === state.spf));
  $('rayChk').checked = state.rays; $('traceChk').checked = state.trace;
  $('revealBtn').hidden = !hidden;
  $('note').textContent = fib()
    ? 'コアに斜めに入れた光。壁に当たる角度（90° − α）が臨界角より大きければ、全反射をくり返して先へ進む。ファイバーを曲げると…？'
    : '上のガラス（水）から、下の空気へ進む波。明るい帯が山、暗い帯が谷。';
  const u = state.v1 / Math.sin(rad(Math.max(0.01, a)));
  $('calc').innerHTML = (fib() ? `壁に当たる角度 ＝ 90° − α ＝ ${fmt(a, 1)}°<br>` : `入射角 θ₁ ＝ ${fmt(a, 1)}°<br>`)
    + (c !== null ? `臨界角：sin θc ＝ v₁ ÷ v₂ ＝ ${fmt(state.v1 / state.v2, 3)} より θc ＝ <b></b><br>` : '臨界角：v₂ が v₁ より遅いので、全反射は起こらない<br>')
    + `交点の速さ v₁ ÷ sin θ₁ ＝ ${fmt(state.v1, 1)} ÷ ${fmt(Math.sin(rad(a)), 3)} ＝ ${a < 0.5 ? '∞' : fmt(u, 1)}<br>`
    + `→ <span></span><br>反射率 R ＝ <i></i>`;
  const bs = $('calc').querySelectorAll('b, span, i');
  let k = 0;
  if (c !== null) hideable(bs[k++], `${fmt(c, 1)}°`, hidden);
  hideable(bs[k++], f.tir ? `v₂（${fmt(state.v2, 1)}）より遅い → 全反射` : `v₂（${fmt(state.v2, 1)}）より速い → 屈折して出ていく（θ₂ ＝ ${fmt(deg(f.t2), 1)}°）`, hidden);
  hideable(bs[k++], `${fmt(f.R * 100, 1)}%`, hidden);
  drawGraph();
  redraw();
}

$('angR').addEventListener('input', (e) => { if (fib()) state.alpha = Number(e.target.value); else state.ang = Number(e.target.value); restart(); update(); });
for (const k of ['v1', 'v2']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); rebuild(false); update(); });
$('bendR').addEventListener('input', (e) => { state.bend = Number(e.target.value); rebuild(false); restart(); update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.m)));
$('playBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
$('pulseBtn').addEventListener('click', () => { state.wave = 'pulse'; state.playing = true; restart(); update(); });
$('waveBtn').addEventListener('click', () => { state.wave = 'wave'; state.playing = true; restart(); update(); });
document.querySelectorAll('#speedSeg button').forEach((b) => b.addEventListener('click', () => { state.spf = Number(b.dataset.s); update(); }));
$('rayChk').addEventListener('change', (e) => { state.rays = e.target.checked; update(); });
$('traceChk').addEventListener('change', (e) => { state.trace = e.target.checked; traceT = 0; update(); });
$('revealBtn').addEventListener('click', () => { state.revealed = true; update(); });
function setMode(m) {
  if (m === state.mode) return;
  state.mode = m;
  if (m === 'fiber') { state.v1 = 20; state.v2 = 28; } else { state.v1 = 20; state.v2 = 30; }
  rebuild(true); restart(); update();
}
new ResizeObserver(() => { redraw(); drawGraph(); }).observe(document.querySelector('.sim'));
rebuild(true); restart(); update();
requestAnimationFrame(loop);

window.Steps.init('total-reflection', (v, { entered }) => {
  if (entered) {
    if (v.mode === 'boundary' || v.mode === 'fiber') { state.mode = v.mode; if (v.mode === 'fiber') { state.v1 = 20; state.v2 = 28; } else { state.v1 = 20; state.v2 = 30; } }
    const a = Number(v.angle);
    if (v.angle !== null && v.angle !== '' && Number.isFinite(a)) { if (state.mode === 'fiber') state.alpha = Math.max(0, Math.min(60, a)); else state.ang = Math.max(0, Math.min(85, a)); }
    const b = Number(v.bend);
    if (v.bend !== null && v.bend !== '' && Number.isFinite(b)) state.bend = Math.max(0, Math.min(1, b));
    state.rays = v.rays !== false; state.trace = !!v.trace; state.revealed = false;
    if (v.predict !== 'on') sketch.clear();
    rebuild(true); restart();
  }
  lesson.lock = !!v.lock;
  lesson.modeLock = !!v.modeLock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
