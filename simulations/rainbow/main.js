'use strict';

/*
 * 虹ができるしくみ（中1 理1-(1) 光の屈折／物理 光の分散）
 * 半径 1 の水滴に、高さ b で平行光を入れる。入射角 i ＝ sin⁻¹ b、屈折角 r ＝ sin⁻¹(b ÷ n)。
 * 中で 1 回反射して出る光は、太陽と反対の方向から θ ＝ 4r − 2i の向きに出る。θ は b を変えると最大値（約 42°）をもち、
 * 最大値の近くでは b を変えても θ がほとんど変わらないので、光が集まる（虹の角）。cos i ＝ √((n² − 1) ÷ 3) のとき最大。
 * 2 回反射（副虹）は θ ＝ 180° ＋ 2i − 6r で、最小値（約 51°）に集まる。cos i ＝ √((n² − 1) ÷ 8)。
 * 水の屈折率 n(λ) ＝ 1.3251 ＋ 2945 ÷ λ²（λ は nm。400 nm で 1.3435、700 nm で 1.3311 に合わせた）。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer, draggable } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { light: 'white', b: 0.86, lam: 650, sun: 20, bundle: true, sec: false, revealed: false };
const lesson = { answer: 'show', lock: false };
const SEVEN = [700, 620, 585, 550, 500, 460, 410];
const nW = (lam) => 1.3251 + 2945 / (lam * lam);
const deg = (r) => (r * 180) / Math.PI, rad = (d) => (d * Math.PI) / 180;
function wlColor(nm, a = 1) {
  let r = 0, g = 0, b = 0;
  if (nm < 440) { r = (440 - nm) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = (510 - nm) / 20; } else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = (645 - nm) / 65; } else r = 1;
  return `rgba(${[r, g, b].map((x) => Math.round(255 * Math.min(1, x))).join(',')},${a})`;
}
const theta1 = (b, n) => deg(4 * Math.asin(b / n) - 2 * Math.asin(b));
const theta2 = (b, n) => 180 + deg(2 * Math.asin(b) - 6 * Math.asin(b / n));
const bow1 = (n) => { const i = Math.acos(Math.sqrt((n * n - 1) / 3)); return { b: Math.sin(i), th: theta1(Math.sin(i), n) }; };
const bow2 = (n) => { const i = Math.acos(Math.sqrt((n * n - 1) / 8)); return { b: Math.sin(i), th: theta2(Math.sin(i), n) }; };

// 水滴の中の光の道すじ（屈折・反射をベクトルで）
function refract(d, N, eta) {
  const ci = -(N.x * d.x + N.y * d.y), k = 1 - eta * eta * (1 - ci * ci);
  if (k < 0) return null;
  const a = eta * ci - Math.sqrt(k);
  return { x: eta * d.x + a * N.x, y: eta * d.y + a * N.y };
}
function tracePath(b, n, refl) {
  const P = { x: -Math.sqrt(1 - b * b), y: b }, pts = [{ x: -2.2, y: b }, P];
  let d = refract({ x: 1, y: 0 }, P, 1 / n), Q = P;
  for (let k = 0; k <= refl; k++) {
    const s = -2 * (Q.x * d.x + Q.y * d.y);
    Q = { x: Q.x + s * d.x, y: Q.y + s * d.y };
    pts.push(Q);
    if (k < refl) { const dn = d.x * Q.x + d.y * Q.y; d = { x: d.x - 2 * dn * Q.x, y: d.y - 2 * dn * Q.y }; }
  }
  const e = refract(d, { x: -Q.x, y: -Q.y }, n) || d;
  pts.push({ x: Q.x + e.x * 2.4, y: Q.y + e.y * 2.4 });
  return pts;
}

const plane = new Plane($('plane'), { xmin: -2, xmax: 2, ymin: -2, ymax: 2, pad: { l: 0, r: 0, t: 0, b: 0 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
draggable(plane, [{ get: () => ({ x: -Math.sqrt(1 - state.b * state.b), y: state.b }), set: (x, y) => { if (lesson.lock) return; state.b = Math.max(0, Math.min(0.99, Math.round(y * 100) / 100)); update(); } }], () => {});
const lams = () => (state.light === 'white' ? SEVEN : [state.lam]);

function draw() {
  const hidden = lesson.answer !== 'show' && !state.revealed;
  plane.begin();
  plane.circle(0, 0, 1, { fill: 'rgba(120,180,255,0.18)', color: 'rgba(170,210,255,0.9)', width: 2 });
  const refls = state.sec ? [1, 2] : [1];
  if (state.bundle) {
    for (let b = 0.03; b < 1; b += 0.045) for (const R of refls) {
      const pts = tracePath(b, nW(state.light === 'white' ? 600 : state.lam), R);
      const near = Math.abs(b - (R === 1 ? bow1 : bow2)(nW(600)).b) < 0.04;
      plane.poly(pts.slice(0, hidden ? 2 : pts.length).map((p) => [p.x, p.y]), { color: `rgba(255,255,255,${near && !hidden ? 0.55 : 0.18})`, width: near && !hidden ? 1.6 : 1 });
    }
  }
  for (const R of refls) for (const lam of lams()) {
    const pts = tracePath(state.b, nW(lam), R);
    plane.poly(pts.slice(0, 2).map((p) => [p.x, p.y]), { color: '#fff', width: 3 });
    if (!hidden) plane.poly(pts.slice(1).map((p) => [p.x, p.y]), { color: wlColor(lam, 0.95), width: state.light === 'white' ? 2 : 3 });
  }
  // 出ていく向きの角度（1 回反射、選んだ色）
  if (!hidden) {
    const lam = state.light === 'white' ? 700 : state.lam, pts = tracePath(state.b, nW(lam), 1), Q = pts[pts.length - 2], E = pts[pts.length - 1];
    const th = theta1(state.b, nW(lam));
    plane.segment(Q.x, Q.y, Q.x - 1.4, Q.y, { color: 'rgba(255,255,255,0.6)', width: 1.5, dash: [5, 4] });
    const { ctx } = plane, X = plane.X(Q.x), Y = plane.Y(Q.y), a1 = Math.PI, a2 = Math.atan2(-(E.y - Q.y), E.x - Q.x);
    ctx.save(); ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X, Y, 46, Math.min(a1, a2 < 0 ? a2 + 2 * Math.PI : a2), Math.max(a1, a2 < 0 ? a2 + 2 * Math.PI : a2)); ctx.stroke(); ctx.restore();
    plane.text(`θ ＝ ${fmt(th, 1)}°`, Q.x - 0.9, Q.y, { dy: th > 0 ? 18 : -14, size: 14, bold: true, color: '#ffd84a', bg: 'rgba(0,0,0,0.5)' });
  }
  plane.text('☀ 太陽の光', -1.95, 1.85, { size: 14, bold: true, color: '#ffe680', bg: false });
  const P = { x: -Math.sqrt(1 - state.b * state.b), y: state.b };
  plane.point(P.x, P.y, { r: 7, color: '#fff', halo: 'rgba(255,255,255,0.25)' });
  plane.text(`b ＝ ${fmt(state.b, 2)}`, P.x, P.y, { dx: -12, dy: -14, align: 'right', size: 13, bold: true, color: '#fff', bg: 'rgba(0,0,0,0.5)' });
  sketch.draw();
  drawGraphs(hidden);
  drawSky(hidden);
}
const redraw = redrawer(draw);

function setup(c) { const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; c.width = Math.max(1, r.width * dpr); c.height = Math.max(1, r.height * dpr); const ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, r.width, r.height); return { ctx, W: r.width, H: r.height }; }
function drawGraphs(hidden) {
  // b と角度
  let { ctx, W, H } = setup($('gb'));
  const L = 34, B = 20, T = 8, R = 10, X = (b) => L + b * (W - L - R), Y = (t) => H - B - (t / 60) * (H - B - T);
  ctx.font = `10px ${Plot.FONT}`; ctx.fillStyle = '#5b6672'; ctx.strokeStyle = '#e6e9ed';
  for (let b = 0; b <= 1.001; b += 0.2) { ctx.beginPath(); ctx.moveTo(X(b), Y(0)); ctx.lineTo(X(b), Y(60)); ctx.stroke(); ctx.textAlign = 'center'; ctx.fillText(fmt(b, 1), X(b), H - 6); }
  for (let t = 0; t <= 60; t += 10) { ctx.beginPath(); ctx.moveTo(X(0), Y(t)); ctx.lineTo(X(1), Y(t)); ctx.stroke(); ctx.textAlign = 'right'; ctx.fillText(`${t}°`, L - 4, Y(t) + 3); }
  const show = hidden ? [] : (state.light === 'white' ? [700, 410] : [state.lam]);
  for (const lam of show) {
    const n = nW(lam);
    for (const f of state.sec ? [theta1, theta2] : [theta1]) {
      ctx.save(); ctx.beginPath(); ctx.rect(L, T, W - L - R, H - B - T); ctx.clip();
      ctx.strokeStyle = wlColor(lam); ctx.lineWidth = 2.2; ctx.setLineDash(f === theta2 ? [5, 4] : []); ctx.beginPath();
      for (let b = 0; b <= 0.999; b += 0.005) { const t = f(b, n); if (b === 0) ctx.moveTo(X(b), Y(Math.min(70, t))); else ctx.lineTo(X(b), Y(Math.min(70, t))); }
      ctx.stroke(); ctx.restore();
    }
    const m = bow1(n); ctx.fillStyle = wlColor(lam); ctx.textAlign = 'left'; ctx.fillText(`最大 ${fmt(m.th, 1)}°`, X(0.05), Y(m.th) - 4 - (lam < 500 ? -12 : 0));
  }
  if (!hidden) { const n = nW(state.light === 'white' ? 700 : state.lam); ctx.fillStyle = '#e2703a'; ctx.beginPath(); ctx.arc(X(state.b), Y(theta1(state.b, n)), 5, 0, Math.PI * 2); ctx.fill(); }
  // 角度ごとの光の量
  ({ ctx, W, H } = setup($('gh')));
  const X2 = (t) => L + (t / 60) * (W - L - R);
  ctx.font = `10px ${Plot.FONT}`; ctx.fillStyle = '#5b6672'; ctx.strokeStyle = '#e6e9ed';
  for (let t = 0; t <= 60; t += 10) { ctx.beginPath(); ctx.moveTo(X2(t), T); ctx.lineTo(X2(t), H - B); ctx.stroke(); ctx.textAlign = 'center'; ctx.fillText(`${t}°`, X2(t), H - 6); }
  if (hidden) return;
  for (const lam of state.light === 'white' ? [700, 550, 410] : [state.lam]) {
    const n = nW(lam), bins = new Float32Array(121);
    for (let k = 0; k < 6000; k++) { const b = (k + 0.5) / 6000; for (const f of state.sec ? [theta1, theta2] : [theta1]) { const t = f(b, n); if (t >= 0 && t < 60) bins[Math.floor(t * 2)] += f === theta2 ? 0.5 : 1; } }
    const mx = 400;
    ctx.fillStyle = wlColor(lam, 0.55);
    for (let i = 0; i < 120; i++) { const h = Math.min(1, bins[i] / mx) * (H - B - T); ctx.fillRect(X2(i / 2), H - B - h, Math.max(1, X2(0.5) - X2(0) - 0.5), h); }
  }
}
function drawSky(hidden) {
  const { ctx, W, H } = setup($('sky'));
  const s = Math.min(W / 2 / 60, H / 58), hz = H * 0.78, cx = W / 2, cy = hz + state.sun * s;
  const g = ctx.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, '#5f86b8'); g.addColorStop(1, '#a9c4e0');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, hz);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, hz); ctx.clip();
  if (!hidden) {
    // 主虹の内側は明るく、主虹と副虹の間は暗い（アレキサンダーの暗帯）
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.arc(cx, cy, 40 * s, 0, Math.PI * 2); ctx.fill();
    for (const lam of SEVEN) { const n = nW(lam); ctx.strokeStyle = wlColor(lam, 0.75); ctx.lineWidth = Math.max(2, s * 0.45); ctx.beginPath(); ctx.arc(cx, cy, bow1(n).th * s, 0, Math.PI * 2); ctx.stroke(); }
    if (state.sec) for (const lam of SEVEN) { const n = nW(lam); ctx.strokeStyle = wlColor(lam, 0.4); ctx.lineWidth = Math.max(2, s * 0.6); ctx.beginPath(); ctx.arc(cx, cy, bow2(n).th * s, 0, Math.PI * 2); ctx.stroke(); }
  } else { ctx.fillStyle = '#1f2933'; ctx.font = `700 15px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('？　虹はどこに、どんな色の順で見える？', cx, hz / 2); }
  ctx.restore();
  ctx.fillStyle = '#6f8f4e'; ctx.fillRect(0, hz, W, H - hz);
  // 自分の影の頭 → 太陽と反対の点
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(cx, H); ctx.lineTo(cx, Math.min(H, cy)); ctx.stroke(); ctx.setLineDash([]);
  if (cy < H) { ctx.fillStyle = '#1f2933'; ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill(); ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText('太陽と反対の点（影の頭）', cx + 8, Math.min(H - 4, cy + 4)); }
  ctx.font = `11px ${Plot.FONT}`; ctx.fillStyle = '#1f2933'; ctx.textAlign = 'left'; ctx.fillText('地平線', 6, hz - 4);
}

function update() {
  const hidden = lesson.answer !== 'show' && !state.revealed;
  document.querySelectorAll('#lightSeg button').forEach((b) => b.classList.toggle('active', b.dataset.l === state.light));
  $('lamRow').hidden = state.light === 'white';
  $('bR').value = state.b; $('bV').textContent = fmt(state.b, 2);
  $('lamR').value = state.lam; $('lamV').textContent = `${fmt(state.lam, 0)} nm`;
  $('sunR').value = state.sun; $('sunV').textContent = `${fmt(state.sun, 1)}°`;
  $('bR').disabled = $('lamR').disabled = lesson.lock;
  $('bundleChk').checked = state.bundle; $('secChk').checked = state.sec;
  $('revealBtn').hidden = !hidden;
  const lam = state.light === 'white' ? 700 : state.lam, n = nW(lam), i = Math.asin(state.b), r = Math.asin(state.b / n);
  const red = bow1(nW(700)), vio = bow1(nW(410));
  $('calc').innerHTML = `${state.light === 'white' ? '赤（700 nm）' : `${fmt(lam, 0)} nm`} の屈折率 n ＝ ${fmt(n, 4)}<br>入射角 i ＝ sin⁻¹ ${fmt(state.b, 2)} ＝ ${fmt(deg(i), 1)}°、屈折角 r ＝ ${fmt(deg(r), 1)}°<br>出ていく角度 θ ＝ 4r − 2i ＝ <b></b><br>虹の角（θ の最大）：赤 <span></span>、紫 <i></i>`
    + `<br>${state.sun > red.th ? '<small style="color:#d0402b">太陽が 42° より高いので、主虹は地平線の下（見えない）</small>' : `<small>見える虹のいちばん高い所：${fmt(red.th - state.sun, 1)}°</small>`}`;
  const bs = $('calc').querySelectorAll('b, span, i');
  hideable(bs[0], `${fmt(theta1(state.b, n), 1)}°`, hidden);
  hideable(bs[1], `${fmt(red.th, 1)}°`, hidden);
  hideable(bs[2], `${fmt(vio.th, 1)}°`, hidden);
  redraw();
}

document.querySelectorAll('#lightSeg button').forEach((b) => b.addEventListener('click', () => { state.light = b.dataset.l; update(); }));
$('bR').addEventListener('input', (e) => { state.b = Number(e.target.value); update(); });
$('lamR').addEventListener('input', (e) => { state.lam = Number(e.target.value); update(); });
$('sunR').addEventListener('input', (e) => { state.sun = Number(e.target.value); update(); });
$('bundleChk').addEventListener('change', (e) => { state.bundle = e.target.checked; update(); });
$('secChk').addEventListener('change', (e) => { state.sec = e.target.checked; update(); });
$('revealBtn').addEventListener('click', () => { state.revealed = true; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('rainbow', (v, { entered }) => {
  if (entered) {
    if (v.light === 'one' || v.light === 'white') state.light = v.light;
    const b = Number(v.b);
    if (v.b !== null && v.b !== '' && Number.isFinite(b)) state.b = Math.max(0, Math.min(0.99, b));
    const s = Number(v.sun);
    if (v.sun !== null && v.sun !== '' && Number.isFinite(s)) state.sun = Math.max(0, Math.min(60, s));
    state.sec = !!v.secondary; state.revealed = false;
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
