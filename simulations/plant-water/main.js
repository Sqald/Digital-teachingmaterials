'use strict';

/*
 * 植物の体と水の通り道（小6 理科 植物の養分と水の通り道）
 * 色水：根から 1 時間に くき全体の 0.5 倍の高さまで色がのぼり、2 時間で葉に届き、その後 葉のすじ（葉脈）が染まる。
 * 蒸散：出ていく水（mL）＝ 0.4 × 葉の数 × 時間 ×（0.3 ＋ 0.7 × 日光/10）。葉のない B は 0.1 × 時間（くきから少し）。
 *   ふくろの内側の水てきは、出ていった水の量に合わせてふやす。
 */

const { hideable, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const cv = $('scene');
const fit = () => { const c = cv.getContext('2d'), r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, r.width, r.height); return [c, r.width, r.height]; };
const state = { mode: 'dye', t: 1, n: 6, light: 10, play: false, guess: null };
const lesson = { answer: 'show', lock: false };
const hidden = () => lesson.answer !== 'show' && !state.guess;
const lossA = () => 0.4 * state.n * state.t * (0.3 + 0.7 * (state.light / 10));
const lossB = () => 0.1 * state.t;
const dyeH = () => Math.min(1, state.t / 2);
const leafDye = () => Math.max(0, Math.min(1, (state.t - 2) / 2));
const frac = (x) => x - Math.floor(x);

function plant(c, x, by, h, leaves, dye, leafD) {
  const top = by - h;
  c.strokeStyle = '#7fb36a'; c.lineWidth = 7; c.beginPath(); c.moveTo(x, by); c.lineTo(x, top); c.stroke();
  if (dye > 0) { c.strokeStyle = '#d0402b'; c.lineWidth = 2; [-2, 2].forEach((d) => { c.beginPath(); c.moveTo(x + d, by); c.lineTo(x + d, by - h * dye); c.stroke(); }); }
  for (let k = 0; k < leaves; k++) {
    const y = by - h * (0.3 + (0.65 * k) / Math.max(1, leaves - 1 || 1)), s = k % 2 ? 1 : -1;
    c.fillStyle = '#5aa14a'; c.beginPath(); c.ellipse(x + s * 22, y, 22, 8, s * -0.4, 0, 7); c.fill();
    if (leafD > 0) { c.strokeStyle = `rgba(208,64,43,${leafD})`; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + s * 40, y - s * 14 * s); c.stroke(); for (let j = 1; j < 4; j++) { const px = x + s * 10 * j, py = y - 3 * j; c.beginPath(); c.moveTo(px, py); c.lineTo(px + s * 6, py - 7); c.moveTo(px, py); c.lineTo(px + s * 6, py + 6); c.stroke(); } }
  }
}
function drawDye(c, W, H) {
  const x = W * 0.3, by = H * 0.78, show = !hidden();
  c.fillStyle = 'rgba(208,64,43,0.35)'; c.fillRect(x - 50, by - 10, 100, H * 0.18); c.strokeStyle = COLORS.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 50, by - 40); c.lineTo(x - 50, by + H * 0.18); c.lineTo(x + 50, by + H * 0.18); c.lineTo(x + 50, by - 40); c.stroke();
  c.strokeStyle = '#c9b48a'; c.lineWidth = 1.5; for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(x, by); c.quadraticCurveTo(x + k * 6, by + 30, x + k * 12, by + H * 0.14); c.stroke(); }
  plant(c, x, by, H * 0.62, 6, show ? dyeH() : 0, show ? leafDye() : 0);
  c.fillStyle = COLORS.soft; c.font = `12px ${FONT}`; c.textAlign = 'center'; c.fillText('色水（赤）', x, by + H * 0.2 - 4);
  // 切り口（横・たて）
  const cx = W * 0.72, cy = H * 0.3, r = Math.min(W, H) * 0.13, colored = show && dyeH() >= 0.5;
  c.fillStyle = '#d9ecc9'; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); c.strokeStyle = '#5aa14a'; c.lineWidth = 2; c.stroke();
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; c.fillStyle = colored ? '#d0402b' : '#9cc88a'; c.beginPath(); c.arc(cx + Math.cos(a) * r * 0.65, cy + Math.sin(a) * r * 0.65, r * 0.11, 0, 7); c.fill(); }
  c.fillStyle = COLORS.ink; c.font = `12px ${FONT}`; c.fillText('くきの横の切り口（まん中の高さ）', cx, cy + r + 18);
  const vx = cx, vy = H * 0.62, vw = r * 1.4, vh = H * 0.24;
  c.fillStyle = '#d9ecc9'; c.fillRect(vx - vw / 2, vy, vw, vh); c.strokeStyle = '#5aa14a'; c.strokeRect(vx - vw / 2, vy, vw, vh);
  if (colored) { c.strokeStyle = '#d0402b'; c.lineWidth = 3; [-0.3, 0.3].forEach((d) => { c.beginPath(); c.moveTo(vx + d * vw, vy); c.lineTo(vx + d * vw, vy + vh); c.stroke(); }); }
  c.fillStyle = COLORS.ink; c.fillText('くきのたての切り口', vx, vy + vh + 16);
}
function drawBag(c, W, H) {
  const show = !hidden();
  [['A', W * 0.28, state.n, lossA()], ['B', W * 0.72, 0, lossB()]].forEach(([name, x, leaves, loss]) => {
    const by = H * 0.68;
    // フラスコ（水面がへる）
    const lv = Math.max(0, 1 - (show ? loss : 0) / 40); c.fillStyle = 'rgba(31,122,209,0.3)'; c.fillRect(x - 36, by + 10 + (1 - lv) * H * 0.18, 72, H * 0.18 * lv + 4); c.fillStyle = 'rgba(232,184,48,0.6)'; c.fillRect(x - 36, by + 6 + (1 - lv) * H * 0.18, 72, 5);
    c.strokeStyle = COLORS.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 10, by - 6); c.lineTo(x - 10, by + 6); c.lineTo(x - 36, by + 20); c.lineTo(x - 36, by + H * 0.22); c.lineTo(x + 36, by + H * 0.22); c.lineTo(x + 36, by + 20); c.lineTo(x + 10, by + 6); c.lineTo(x + 10, by - 6); c.stroke();
    plant(c, x, by, H * 0.5, leaves, 0, 0);
    // ふくろと水てき
    c.strokeStyle = 'rgba(120,140,160,0.8)'; c.fillStyle = 'rgba(230,240,250,0.25)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(x, by - H * 0.27, 70, H * 0.3, 0, 0, 7); c.fill(); c.stroke();
    const drops = show ? Math.min(80, Math.round(loss * 4)) : 0; c.fillStyle = 'rgba(31,122,209,0.55)';
    for (let k = 0; k < drops; k++) { const a = frac(Math.sin(k * 12.9898 + x) * 43758.5453) * Math.PI * 2, rr = 0.82 + 0.15 * frac(Math.sin(k * 78.2) * 999); c.beginPath(); c.arc(x + Math.cos(a) * 70 * rr, by - H * 0.27 + Math.sin(a) * H * 0.3 * rr, 2.6, 0, 7); c.fill(); }
    c.fillStyle = COLORS.ink; c.font = `700 15px ${FONT}`; c.textAlign = 'center'; c.fillText(`${name}（葉 ${leaves} 枚）`, x, 20);
  });
}
function draw() { const [c, W, H] = fit(); c.fillStyle = state.mode === 'bag' && state.light > 0 ? `rgba(255,248,220,${0.3 + state.light / 25})` : '#fbfcfd'; c.fillRect(0, 0, W, H); if (state.mode === 'dye') drawDye(c, W, H); else drawBag(c, W, H); }
const redraw = redrawer(draw);

function update() {
  const m = state.mode;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === m); b.disabled = lesson.lock && b.dataset.m !== m; });
  $('bagCtl').hidden = m !== 'bag'; $('tR').value = state.t; $('tV').textContent = `${fmt(state.t, 2)} 時間`; $('nR').value = state.n; $('nV').textContent = `${state.n} 枚`; $('lR').value = state.light; $('lV').textContent = fmt(state.light, 0);
  $('nR').disabled = lesson.lock; $('playBtn').textContent = state.play ? '⏸ 止める' : '▶ 時間を進める';
  const opts = m === 'dye' ? [['ring', '輪のようにならんだ点が赤い'], ['all', '全体が赤い'], ['center', 'まん中だけ赤い']] : [['A', 'A の方が多い'], ['B', 'B の方が多い'], ['same', '同じ']];
  if ($('guess').dataset.m !== m) { $('guess').innerHTML = opts.map(([k, t]) => `<button class="btn" type="button" data-g="${k}">${t}</button>`).join('') + '<span class="result" id="guessRes"></span>'; $('guess').dataset.m = m; $('guess').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); })); }
  $('guessLabel').textContent = m === 'dye' ? '予想：くきを横に切ると、切り口はどう見える？' : '予想：ふくろの内側につく水てきは？';
  const key = m === 'dye' ? 'ring' : Math.abs(lossA() - lossB()) < 0.05 ? 'same' : lossA() > lossB() ? 'A' : 'B';
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === key ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === key ? 'ok' : 'ng') : ''}`;
  if (m === 'dye') { $('calc').innerHTML = '色がのぼった所：<b></b>'; hideable($('calc').querySelector('b'), dyeH() >= 1 ? (leafDye() > 0 ? 'くきの先から葉のすじ（葉脈）まで' : 'くきの先まで（もうすぐ葉へ）') : `くきの下から ${fmt(dyeH() * 100, 0)}% の高さまで`, hidden()); }
  else { $('calc').innerHTML = '出ていった水：<b></b>'; hideable($('calc').querySelector('b'), `A 0.4 × ${state.n} × ${fmt(state.t, 2)} × ${fmt(0.3 + 0.07 * state.light, 2)} ≒ ${fmt(lossA(), 1)} mL、B 約 ${fmt(lossB(), 1)} mL`, hidden()); }
  redraw();
}
let last = performance.now();
function tick(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.play) { state.t = Math.min(6, state.t + dt * 0.6); if (state.t >= 6) state.play = false; update(); } requestAnimationFrame(tick); }
requestAnimationFrame(tick);
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.guess = null; update(); }));
$('tR').addEventListener('input', (e) => { state.t = Number(e.target.value); update(); });
$('nR').addEventListener('input', (e) => { state.n = Math.round(Number(e.target.value)); state.guess = null; update(); });
$('lR').addEventListener('input', (e) => { state.light = Number(e.target.value); update(); });
$('playBtn').addEventListener('click', () => { state.play = !state.play; if (state.play && state.t >= 6) state.t = 0; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('plant-water', (v, { entered }) => {
  if (entered) {
    if (['dye', 'bag'].includes(v.mode)) state.mode = v.mode;
    if (num(v.time) !== null) state.t = Math.max(0, Math.min(6, num(v.time)));
    if (num(v.leaves) !== null) state.n = Math.max(0, Math.min(12, Math.round(num(v.leaves))));
    if (num(v.light) !== null) state.light = Math.max(0, Math.min(10, num(v.light)));
    state.play = false; state.guess = null;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
