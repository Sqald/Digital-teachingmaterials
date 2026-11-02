'use strict';

/*
 * 物のあたたまり方（小4 理科 金属、水、空気と温度）
 * 40 × 40 のます目で温度を計算する（はじめ 20℃）。
 *   金属：熱が近いますへ伝わる（拡散）だけ。熱している所は 100℃。板の形の外には伝わらない。
 *   水・空気：伝わり方はおそく、そのかわり全体が流れる。流れは「熱した所の上でのぼる」うずとして決めておき、
 *     その強さを熱した所とまわりの温度の差で変える（上の方を熱すると流れはできない）。熱した所は少しずつ温度が上がる。
 * 時間はめやす。ア・イ・ウが 40℃ になった時間を記録する。
 */

const { hideable, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const cv = $('scene');
const fit = () => { const c = cv.getContext('2d'), r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, r.width, r.height); return [c, r.width, r.height]; };
const N = 40;
// 熱する場所（x, y は 0〜1、y は下が 0）
const HEATS = {
  metal: [['corner', '左下のかど', 0.12, 0.12], ['center', '真ん中', 0.5, 0.5], ['edge', '下のはし', 0.5, 0.08]],
  fluid: [['side', '底のはし', 0.15, 0.04], ['mid', '底の真ん中', 0.5, 0.04], ['top', '上の方', 0.5, 0.85]],
};
// ア・イ・ウの位置
const PROBES = { metal: { square: [[0.3, 0.3], [0.85, 0.2], [0.75, 0.8]], u: [[0.3, 0.12], [0.85, 0.12], [0.85, 0.85]], rod: [[0.3, 0.3], [0.55, 0.55], [0.85, 0.85]] }, fluid: [[0.15, 0.85], [0.85, 0.85], [0.85, 0.15]] };
const state = { mat: 'metal', heat: 'corner', shape: 'square', ink: false, flow: true, speed: 4, play: false, step: 0, T: null, reach: [null, null, null], parts: [], guess: null };
const lesson = { answer: 'show', lock: false };
const hidden = () => lesson.answer !== 'show' && !state.guess;
const fluid = () => state.mat !== 'metal';
const heatPos = () => (fluid() ? HEATS.fluid : HEATS.metal).find((h) => h[0] === state.heat) || (fluid() ? HEATS.fluid : HEATS.metal)[0];
const probes = () => (fluid() ? PROBES.fluid : PROBES.metal[state.shape]);
function inside(i, j) {
  if (fluid() || state.shape === 'square') return true;
  const x = (i + 0.5) / N, y = (j + 0.5) / N;
  if (state.shape === 'u') return !(x > 0.3 && x < 0.7 && y > 0.3);
  return Math.abs(x - y) < 0.12;
}
const idx = (i, j) => j * N + i;
function reset() {
  state.T = new Float32Array(N * N).fill(20); state.step = 0; state.reach = [null, null, null];
  state.parts = Array.from({ length: 70 }, (_, k) => [((k * 0.618) % 1) * N, ((k * 0.382 + 0.1) % 1) * N]);
}
// 流れ（ます目の単位で 1 ステップに進む量）
function vel(x, y, A) {
  const h = heatPos(), X = x / N, Y = y / N, P = Math.PI;
  if (h[0] === 'top' || A <= 0) return [0, 0];
  // ψ ＝ A sin(πX) sin(πY)（左ではのぼる）または A sin(2πX) sin(πY)（真ん中でのぼる）
  if (h[0] === 'side') return [A * P * Math.sin(P * X) * Math.cos(P * Y) * -1, A * P * Math.cos(P * X) * Math.sin(P * Y)];
  return [A * P * Math.sin(2 * P * X) * Math.cos(P * Y), -A * 2 * P * Math.cos(2 * P * X) * Math.sin(P * Y)];
}
function sample(T, x, y) {
  x = Math.max(0, Math.min(N - 1.001, x - 0.5)); y = Math.max(0, Math.min(N - 1.001, y - 0.5));
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  return T[idx(i, j)] * (1 - fx) * (1 - fy) + T[idx(i + 1, j)] * fx * (1 - fy) + T[idx(i, j + 1)] * (1 - fx) * fy + T[idx(i + 1, j + 1)] * fx * fy;
}
function stepOnce() {
  const T = state.T, h = heatPos(), hi = Math.round(h[2] * N - 0.5), hj = Math.round(h[3] * N - 0.5), D = fluid() ? 0.03 : 0.22;
  let A = 0;
  if (fluid()) { let mean = 0; for (let k = 0; k < T.length; k++) mean += T[k]; mean /= T.length; A = Math.min(0.12, (T[idx(Math.max(0, hi), Math.max(0, hj))] - mean) / 250); }
  let src = T;
  if (fluid() && A > 0) { src = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const [u, v] = vel(i + 0.5, j + 0.5, A); src[idx(i, j)] = sample(T, i + 0.5 - u, j + 0.5 - v); } }
  const out = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = idx(i, j); if (!inside(i, j)) { out[k] = 20; continue; }
    let s = 0, n = 0; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= N || b >= N || !inside(a, b)) continue; s += src[idx(a, b)]; n++; }
    out[k] = src[k] + D * (s - n * src[k]);
  }
  for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const a = hi + di, b = hj + dj; if (a < 0 || b < 0 || a >= N || b >= N || !inside(a, b)) continue; const k = idx(a, b); out[k] = fluid() ? Math.min(100, out[k] + 1.2) : 100; }
  state.T = out; state.step++;
  probes().forEach((p, n) => { if (state.reach[n] === null && sample(out, p[0] * N, p[1] * N) >= 40) state.reach[n] = state.step; });
  if (fluid()) { const a = A; state.parts.forEach((q) => { const [u, v] = vel(q[0], q[1], a); q[0] = Math.max(0.5, Math.min(N - 0.5, q[0] + u)); q[1] = Math.max(0.5, Math.min(N - 0.5, q[1] + v)); }); }
}
const minutes = (s) => s * (fluid() ? 0.02 : 0.01);
function color(t) {
  if (state.ink) return t >= 40 ? (state.mat === 'metal' ? 'rgba(255,250,235,1)' : '#e86fa0') : state.mat === 'metal' ? '#e9c84a' : '#4f7fd1';
  const u = Math.max(0, Math.min(1, (t - 20) / 80));
  const r = Math.round(60 + 195 * u), g = Math.round(110 + 80 * (1 - Math.abs(u - 0.5) * 2) - 40 * u), b = Math.round(220 - 200 * u);
  return `rgb(${r},${g},${b})`;
}
function draw() {
  const [c, W, H] = fit(), s = Math.min(W, H) - 40, ox = (W - s) / 2, oy = 20, cell = s / N, T = state.T;
  c.fillStyle = state.mat === 'air' ? '#f4f1ea' : '#fbfcfd'; c.fillRect(0, 0, W, H);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { if (!inside(i, j)) continue; c.fillStyle = color(T[idx(i, j)]); c.fillRect(ox + i * cell, oy + (N - 1 - j) * cell, cell + 0.6, cell + 0.6); }
  c.strokeStyle = COLORS.ink; c.lineWidth = 2;
  if (state.mat === 'water') { c.beginPath(); c.moveTo(ox, oy - 10); c.lineTo(ox, oy + s); c.lineTo(ox + s, oy + s); c.lineTo(ox + s, oy - 10); c.stroke(); }
  else if (state.mat === 'air') { c.strokeRect(ox, oy, s, s); c.fillStyle = COLORS.soft; c.font = `12px ${FONT}`; c.textAlign = 'center'; c.fillText('へや（横から見る）', ox + s / 2, oy + s + 14); }
  if (fluid() && state.flow) { c.fillStyle = state.mat === 'air' ? 'rgba(120,120,120,0.55)' : 'rgba(120,80,30,0.7)'; state.parts.forEach((q) => { c.beginPath(); c.arc(ox + q[0] * cell, oy + (N - q[1]) * cell, 2.2, 0, 7); c.fill(); }); }
  // 熱している所
  const h = heatPos(), hx = ox + h[2] * s, hy = oy + (1 - h[3]) * s;
  c.fillStyle = state.play ? '#ff7a2f' : '#9aa5b1'; c.beginPath();
  if (fluid() && h[0] !== 'top') { c.moveTo(hx - 10, oy + s + 18); c.quadraticCurveTo(hx, oy + s - 4, hx + 10, oy + s + 18); c.fill(); }
  else { c.arc(hx, hy, 6, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke(); }
  // ア・イ・ウ
  probes().forEach((p, n) => { const x = ox + p[0] * s, y = oy + (1 - p[1]) * s; c.fillStyle = '#fff'; c.strokeStyle = COLORS.ink; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); c.stroke(); c.fillStyle = COLORS.ink; c.font = `700 13px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('アイウ'[n], x, y + 1); c.textBaseline = 'alphabetic'; });
}
const redraw = redrawer(draw);

function update() {
  const m = state.mat;
  document.querySelectorAll('#matSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === m); b.disabled = lesson.lock && b.dataset.m !== m; });
  const list = fluid() ? HEATS.fluid : HEATS.metal;
  if ($('heatSeg').dataset.k !== String(fluid())) { $('heatSeg').innerHTML = list.map((h) => `<button type="button" data-h="${h[0]}">${h[1]}</button>`).join(''); $('heatSeg').dataset.k = String(fluid()); $('heatSeg').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { state.heat = b.dataset.h; state.guess = null; reset(); update(); })); }
  document.querySelectorAll('#heatSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.h === heatPos()[0]); b.disabled = lesson.lock && b.dataset.h !== heatPos()[0]; });
  $('shapeSel').hidden = fluid(); $('shapeSel').value = state.shape; $('shapeSel').disabled = lesson.lock;
  $('inkChk').checked = state.ink; $('flowChk').checked = state.flow; $('flowChk').parentElement.hidden = !fluid();
  $('spR').value = state.speed; $('spV').textContent = `×${state.speed}`;
  $('playBtn').textContent = state.play ? '⏸ 止める' : '▶ 熱する';
  $('hint').textContent = m === 'metal' ? 'ろうをぬった金属の板を熱するようす（色が温度）。示温インクにすると、40℃ をこえた所のろうがとけて見える。' : m === 'water' ? 'ビーカーの水を熱するようす。おがくずの動きで水の流れがわかる。' : 'へやの空気をだんぼうで熱するようす。けむりの動きで空気の流れがわかる。';
  const order = state.reach.map((r, n) => [r, n]).filter((x) => x[0] !== null).sort((a, b) => a[0] - b[0]);
  const first = order.length ? order[0][1] : null;
  const key = first === null ? null : String(first);
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess && key !== null ? (state.guess === key ? '正解！' : 'ちがうよ') : state.guess ? '熱してたしかめよう' : '';
  $('guessRes').className = `result ${state.guess && key !== null ? (state.guess === key ? 'ok' : 'ng') : ''}`;
  const T = state.T, temps = probes().map((p) => sample(T, p[0] * N, p[1] * N));
  $('calc').innerHTML = `時間：${fmt(minutes(state.step), 1)} 分（めやす）<br>温度：<b></b><br>40℃ になった順：<span></span>`;
  hideable($('calc').querySelector('b'), temps.map((t, n) => `${'アイウ'[n]} ${fmt(t, 0)}℃`).join('、'), hidden());
  hideable($('calc').querySelector('span'), order.length ? order.map(([r, n]) => `${'アイウ'[n]}（${fmt(minutes(r), 1)} 分）`).join(' → ') : 'まだ', hidden());
  redraw();
}
let last = 0, acc = 0;
function tick(now) {
  if (state.play) { for (let k = 0; k < state.speed * 2; k++) stepOnce(); if (now - last > 120) { last = now; update(); } else redraw(); }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
document.querySelectorAll('#matSeg button').forEach((b) => b.addEventListener('click', () => { state.mat = b.dataset.m; state.heat = (fluid() ? HEATS.fluid : HEATS.metal)[0][0]; state.play = false; state.guess = null; reset(); update(); }));
$('shapeSel').addEventListener('change', (e) => { state.shape = e.target.value; state.play = false; state.guess = null; reset(); update(); });
$('playBtn').addEventListener('click', () => { state.play = !state.play; update(); });
$('resetBtn').addEventListener('click', () => { state.play = false; reset(); update(); });
$('inkChk').addEventListener('change', (e) => { state.ink = e.target.checked; update(); });
$('flowChk').addEventListener('change', (e) => { state.flow = e.target.checked; update(); });
$('spR').addEventListener('input', (e) => { state.speed = Math.round(Number(e.target.value)); update(); });
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
reset();
update();

window.Steps.init('heat-transfer', (v, { entered }) => {
  if (entered) {
    if (['metal', 'water', 'air'].includes(v.mat)) state.mat = v.mat;
    if (['square', 'u', 'rod'].includes(v.shape)) state.shape = v.shape;
    const list = fluid() ? HEATS.fluid : HEATS.metal;
    state.heat = list.some((h) => h[0] === v.heat) ? v.heat : list.some((h) => h[0] === state.heat) ? state.heat : list[0][0];
    if (typeof v.ink === 'boolean') state.ink = v.ink;
    state.play = false; state.guess = null; reset();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
