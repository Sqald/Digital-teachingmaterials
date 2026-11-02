'use strict';

/*
 * 流れる水のはたらき（小5 理科 流れる水の働きと土地の変化）
 * 川の中心線 y ＝ A sin(2πx ÷ λ) を左から右へ流れる。まっすぐな所の流れの速さ（めやす）v ＝ 0.18 × √かたむき × 水の量^0.4。
 * 曲がり角では外側が 1.4 倍・内側が 0.5 倍の速さ。速さ 0.8 をこえる岸はけずられ（外へ広がる）、
 * 0.6 より おそい岸には砂が積もる（内へ出る）。時間を進めると岸の形が変わり、曲がりが大きくなる。
 */

const { hideable, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const cv = $('scene');
const fit = () => { const c = cv.getContext('2d'), r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, r.width, r.height); return [c, r.width, r.height]; };
const M = 240; // 岸の形をもつ点の数
const state = { Q: 5, S: 5, play: false, colorV: true, up: null, dn: null, parts: [], guess: null, time: 0 };
const lesson = { answer: 'show', lock: false };
const hidden = () => lesson.answer !== 'show' && !state.guess;
const vBase = () => 0.18 * Math.sqrt(state.S) * state.Q ** 0.4;
// u：0〜1（左から右）。中心線と曲がりぐあい（正：画面の上にふくらむ＝上の岸が外側）
const centerY = (u) => 0.5 + 0.22 * Math.sin(2 * Math.PI * 1.5 * u);
const bend = (u) => -Math.sin(2 * Math.PI * 1.5 * u); // 中心線の 2 回微分の符号（負：画面の下にふくらむ＝下の岸が外側）
function reset() { state.up = new Float32Array(M).fill(0); state.dn = new Float32Array(M).fill(0); state.time = 0; state.parts = Array.from({ length: 90 }, (_, k) => [(k * 0.618) % 1, ((k * 0.37) % 1) * 2 - 1]); }
// 岸ごとの速さ（上の岸 side = −1、下の岸 side = ＋1）
function bankV(i, side) { const u = i / (M - 1), b = bend(u); const outer = side < 0 ? b > 0 : b < 0; const k = Math.abs(b); return vBase() * (outer ? 1 + 0.4 * k : 1 - 0.5 * k); }
function stepBanks(dt) {
  for (let i = 0; i < M; i++) for (const side of [-1, 1]) {
    const v = bankV(i, side), arr = side < 0 ? state.up : state.dn;
    if (v > 0.8) arr[i] = Math.min(0.12, arr[i] + (v - 0.8) * 0.02 * dt);
    else if (v < 0.6) arr[i] = Math.max(-0.06, arr[i] - (0.6 - v) * 0.012 * dt * Math.min(1, state.Q / 4));
  }
  state.time += dt;
}
function speedColor(v) { const u = Math.max(0, Math.min(1, v / 1.6)); return `rgba(${Math.round(60 + 170 * u)},${Math.round(140 - 40 * u)},${Math.round(220 - 160 * u)},0.85)`; }
function draw() {
  const [c, W, H] = fit(), hw = 0.07;
  c.fillStyle = '#cfe0b0'; c.fillRect(0, 0, W, H);
  c.fillStyle = COLORS.soft; c.font = `12px ${FONT}`; c.textAlign = 'left'; c.fillText('上流 →', 8, 16); c.textAlign = 'right'; c.fillText('→ 下流', W - 8, 16);
  const X = (u) => u * W, Y = (y) => y * H;
  // 水の部分（岸のあいだ）を細い帯でぬる
  for (let i = 0; i < M - 1; i++) {
    const u = i / (M - 1), u2 = (i + 1) / (M - 1), top = centerY(u) - hw - state.up[i], bot = centerY(u) + hw + state.dn[i], top2 = centerY(u2) - hw - state.up[i + 1], bot2 = centerY(u2) + hw + state.dn[i + 1];
    c.fillStyle = state.colorV ? speedColor((bankV(i, -1) + bankV(i, 1)) / 2) : 'rgba(80,150,220,0.85)';
    c.beginPath(); c.moveTo(X(u), Y(top)); c.lineTo(X(u2), Y(top2)); c.lineTo(X(u2), Y(bot2)); c.lineTo(X(u), Y(bot)); c.closePath(); c.fill();
    // 積もった砂（川原）
    for (const side of [-1, 1]) { const d = side < 0 ? state.up[i] : state.dn[i]; if (d < -0.002) { const y0 = side < 0 ? top : bot, y1 = y0 + side * d; c.fillStyle = '#e8d29a'; c.fillRect(X(u), Y(Math.min(y0, y1)), X(u2) - X(u) + 0.6, Math.abs(Y(y1) - Y(y0))); } }
  }
  // 岸がけずられている所に赤い印
  if (!hidden()) for (let i = 0; i < M; i += 6) for (const side of [-1, 1]) { const v = bankV(i, side); if (v > 0.8) { const u = i / (M - 1), y = side < 0 ? centerY(u) - hw - state.up[i] : centerY(u) + hw + state.dn[i]; c.fillStyle = `rgba(208,64,43,${Math.min(0.9, (v - 0.8) * 1.5 + 0.2)})`; c.beginPath(); c.arc(X(u), Y(y) + side * 4, 3, 0, 7); c.fill(); } }
  // 流れる砂つぶ
  if (state.play) { c.fillStyle = 'rgba(120,80,30,0.8)'; state.parts.forEach(([u, s]) => { const i = Math.min(M - 1, Math.round(u * (M - 1))), y = centerY(u) + s * (hw + (s < 0 ? state.up[i] : state.dn[i])) * 0.8; c.beginPath(); c.arc(X(u), Y(y), 2, 0, 7); c.fill(); }); }
  // 断面（1 つ目の曲がり角 u ＝ 1/6）
  const i0 = Math.round((M - 1) / 6), bx = W - 190, by = H - 92, bw = 180, bh = 84;
  c.fillStyle = 'rgba(255,255,255,0.92)'; c.fillRect(bx, by, bw, bh); c.strokeStyle = COLORS.ink; c.lineWidth = 1; c.strokeRect(bx, by, bw, bh);
  const outerDepth = 26 + state.dn[i0] * 300, innerDepth = Math.max(4, 12 + state.up[i0] * 200);
  c.fillStyle = 'rgba(80,150,220,0.8)'; c.beginPath(); c.moveTo(bx + 20, by + 22); c.lineTo(bx + 30, by + 22 + outerDepth); c.quadraticCurveTo(bx + 90, by + 22 + outerDepth, bx + 160, by + 22 + innerDepth); c.lineTo(bx + 165, by + 22); c.closePath(); c.fill();
  c.fillStyle = COLORS.ink; c.font = `11px ${FONT}`; c.textAlign = 'left'; c.fillText('外側（深い）', bx + 4, by + 14); c.textAlign = 'right'; c.fillText('内側（浅い・川原）', bx + bw - 4, by + 14);
}
const redraw = redrawer(draw);

function update() {
  $('qR').value = state.Q; $('qV').textContent = fmt(state.Q, 1); $('sR').value = state.S; $('sV').textContent = fmt(state.S, 1);
  $('qR').disabled = $('sR').disabled = lesson.lock; $('speedChk').checked = state.colorV;
  $('playBtn').textContent = state.play ? '⏸ 止める' : '▶ 水を流す';
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  const vo = vBase() * 1.4, vi = vBase() * 0.5, key = vo > 0.8 ? 'erode' : 'none';
  $('guessRes').textContent = state.guess ? (state.guess === key ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === key ? 'ok' : 'ng') : ''}`;
  const job = (v) => (v > 0.8 ? 'けずる・運ぶ' : v >= 0.6 ? '運ぶ' : '積もらせる');
  $('calc').innerHTML = `流れの速さ（めやす）<br>まっすぐな所：${fmt(vBase(), 2)}<br>曲がり角の外側：<b></b><br>曲がり角の内側：<span></span>`;
  hideable($('calc').querySelector('b'), `${fmt(vo, 2)}（${job(vo)}）`, hidden());
  hideable($('calc').querySelector('span'), `${fmt(vi, 2)}（${job(vi)}）`, hidden());
  redraw();
}
let last = performance.now();
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (state.play) { stepBanks(dt * 4); state.parts.forEach((p) => { const i = Math.min(M - 1, Math.round(p[0] * (M - 1))), b = bend(p[0]), outer = (p[1] < 0 && b > 0) || (p[1] > 0 && b < 0); p[0] += dt * vBase() * 0.12 * (1 + (outer ? 0.4 : -0.5) * Math.abs(b) * Math.abs(p[1])); if (p[0] > 1) { p[0] -= 1; p[1] = Math.random() * 2 - 1; } }); redraw(); }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
$('qR').addEventListener('input', (e) => { state.Q = Number(e.target.value); update(); });
$('sR').addEventListener('input', (e) => { state.S = Number(e.target.value); update(); });
$('playBtn').addEventListener('click', () => { state.play = !state.play; update(); });
$('resetBtn').addEventListener('click', () => { reset(); update(); });
$('speedChk').addEventListener('change', (e) => { state.colorV = e.target.checked; update(); });
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
reset();
update();

window.Steps.init('flowing-water', (v, { entered }) => {
  if (entered) {
    if (num(v.Q) !== null) state.Q = Math.max(1, Math.min(10, num(v.Q)));
    if (num(v.S) !== null) state.S = Math.max(1, Math.min(10, num(v.S)));
    if (v.reset) reset();
    state.play = false; state.guess = null;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
