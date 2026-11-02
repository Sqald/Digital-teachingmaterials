'use strict';

/*
 * 風とゴムの力のはたらき（小3 理科 風とゴムの力の働き）
 * 進むきょり（めやす）：ゴム ＝ 0.055 × (引く長さ cm)² m（ゴムにたまるはたらきは引く長さの 2 乗に比例）、
 *   風 ＝ 0.08 × (風の強さ)² m（風が押す力は風の速さの 2 乗に比例）。車は一定の割合でおそくなって止まる。
 */

const { hideable, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const cv = $('scene');
const fit = () => { const c = cv.getContext('2d'), r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, r.width, r.height); return [c, r.width, r.height]; };
const MAXM = 13;
const state = { mode: 'rubber', x: 5, w: 3, pos: 0, run: null, flag: null, flagging: false, done: false, rec: [] };
const lesson = { answer: 'show', lock: false };
const dist = () => (state.mode === 'rubber' ? 0.055 * state.x ** 2 : 0.08 * state.w ** 2);
const geo = (W) => ({ x0: 60, sc: (W - 90) / MAXM });

function draw() {
  const [c, W, H] = fit(), { x0, sc } = geo(W), gy = H * 0.68;
  c.fillStyle = '#eef6ea'; c.fillRect(0, 0, W, H); c.fillStyle = '#d9ceb5'; c.fillRect(0, gy, W, H - gy);
  c.strokeStyle = COLORS.ink; c.lineWidth = 1; c.fillStyle = COLORS.soft; c.font = `11px ${FONT}`; c.textAlign = 'center';
  for (let m = 0; m <= MAXM; m++) { const px = x0 + m * sc; c.beginPath(); c.moveTo(px, gy); c.lineTo(px, gy + 8); c.stroke(); c.fillText(`${m}m`, px, gy + 20); }
  // 発射台・送風機
  if (state.mode === 'rubber') { c.strokeStyle = '#7a5a2b'; c.lineWidth = 4; c.beginPath(); c.moveTo(x0 - 30, gy - 30); c.lineTo(x0 - 30, gy); c.stroke(); c.strokeStyle = '#c0392b'; c.lineWidth = 2; const back = state.run ? 0 : state.x * 1.5; c.beginPath(); c.moveTo(x0 - 30, gy - 28); c.lineTo(x0 - back, gy - 14); c.lineTo(x0 - 30, gy - 2); c.stroke(); }
  else { c.fillStyle = '#5b6672'; c.fillRect(x0 - 55, gy - 44, 22, 44); c.beginPath(); c.arc(x0 - 33, gy - 26, 18, -1.3, 1.3); c.fill(); if (state.w > 0) { c.strokeStyle = `rgba(31,122,209,${0.15 + state.w / 15})`; c.lineWidth = 2; for (let k = 0; k < 3; k++) { const yy = gy - 36 + k * 10, ph = (performance.now() / 300 + k) % 1; c.beginPath(); c.moveTo(x0 - 12 + ph * 30, yy); c.lineTo(x0 + 10 + ph * 30, yy); c.stroke(); } } }
  // 記録の印
  state.rec.filter((r) => r.mode === state.mode).forEach((r) => { const px = x0 + r.d * sc; c.fillStyle = 'rgba(31,122,209,0.35)'; c.fillRect(px - 1, gy - 6, 2, 12); });
  // 予想の旗
  if (state.flag !== null) { const px = x0 + state.flag * sc; c.strokeStyle = COLORS.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(px, gy); c.lineTo(px, gy - 46); c.stroke(); c.fillStyle = COLORS.warm; c.beginPath(); c.moveTo(px, gy - 46); c.lineTo(px + 22, gy - 39); c.lineTo(px, gy - 32); c.fill(); c.font = `11px ${FONT}`; c.fillText('予想', px + 8, gy - 52); }
  // 車
  const cx = x0 + state.pos * sc;
  c.fillStyle = '#1f7ad1'; c.fillRect(cx, gy - 26, 40, 16); c.fillStyle = '#e8f1fb'; c.fillRect(cx + 22, gy - 24, 12, 8);
  if (state.mode === 'wind') { c.fillStyle = '#fffdf4'; c.strokeStyle = COLORS.ink; c.lineWidth = 1; c.beginPath(); c.moveTo(cx + 6, gy - 26); c.quadraticCurveTo(cx - 6 - state.w, gy - 44, cx + 6, gy - 62); c.lineTo(cx + 6, gy - 26); c.fill(); c.stroke(); }
  c.fillStyle = COLORS.ink; [cx + 8, cx + 32].forEach((x) => { c.beginPath(); c.arc(x, gy - 6, 6, 0, 7); c.fill(); });
  if (state.done) { c.fillStyle = COLORS.red; c.font = `700 14px ${FONT}`; c.fillText(`${fmt(state.pos, 2)} m`, cx + 20, gy - 34 - (state.mode === 'wind' ? 32 : 0)); }
}
const redraw = redrawer(draw);

function update() {
  const m = state.mode, d = dist(), hide = lesson.answer !== 'show' && !state.done;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === m); b.disabled = lesson.lock && b.dataset.m !== m; });
  $('xRow').hidden = m !== 'rubber'; $('wRow').hidden = m !== 'wind';
  $('xR').value = state.x; $('xV').textContent = `${fmt(state.x, 1)} cm`; $('wR').value = state.w; $('wV').textContent = fmt(state.w, 1);
  $('xR').disabled = $('wR').disabled = lesson.lock || !!state.run;
  $('flagBtn').setAttribute('aria-pressed', String(state.flagging)); $('runBtn').disabled = !!state.run;
  $('calc').innerHTML = `進むきょり：<b></b>`;
  hideable($('calc').querySelector('b'), m === 'rubber' ? `0.055 × ${fmt(state.x, 1)}² ≒ ${fmt(d, 2)} m` : `0.08 × ${fmt(state.w, 1)}² ≒ ${fmt(d, 2)} m`, hide);
  $('rec').innerHTML = state.rec.slice(-8).map((r) => `<tr><td>${r.mode === 'rubber' ? 'ゴム' : '風'}</td><td>${r.mode === 'rubber' ? `${fmt(r.v, 1)} cm` : fmt(r.v, 1)}</td><td>${r.flag === null ? '−' : `${fmt(r.flag, 1)} m`}</td><td>${fmt(r.d, 2)} m</td></tr>`).join('') || '<tr><td colspan="4" style="text-align:center">まだ走らせていません</td></tr>';
  redraw();
}
function run() {
  const D = dist(), T = Math.max(0.6, Math.sqrt(D) * 1.1); state.pos = 0; state.done = false; const t0 = performance.now();
  state.run = (now) => { const u = Math.min(1, (now - t0) / 1000 / T); state.pos = D * (1 - (1 - u) ** 2); if (u >= 1) { state.run = null; state.done = true; state.rec.push({ mode: state.mode, v: state.mode === 'rubber' ? state.x : state.w, flag: state.flag, d: D }); update(); return; } redraw(); requestAnimationFrame(state.run); };
  requestAnimationFrame(state.run); update();
}
$('runBtn').addEventListener('click', run);
$('flagBtn').addEventListener('click', () => { state.flagging = !state.flagging; update(); });
$('clearBtn').addEventListener('click', () => { state.rec = []; state.flag = null; update(); });
cv.addEventListener('pointerdown', (e) => { if (!state.flagging) return; const r = cv.getBoundingClientRect(), { x0, sc } = geo(r.width); state.flag = Math.max(0, Math.min(MAXM, (e.clientX - r.left - x0) / sc)); state.flagging = false; update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.pos = 0; state.done = false; state.flag = null; update(); }));
$('xR').addEventListener('input', (e) => { state.x = Number(e.target.value); state.pos = 0; state.done = false; update(); });
$('wR').addEventListener('input', (e) => { state.w = Number(e.target.value); state.pos = 0; state.done = false; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
setInterval(() => { if (state.mode === 'wind' && !state.run) redraw(); }, 60);
update();

window.Steps.init('wind-rubber', (v, { entered }) => {
  if (entered) {
    if (['rubber', 'wind'].includes(v.mode)) state.mode = v.mode;
    if (num(v.pull) !== null) state.x = Math.max(0, Math.min(15, num(v.pull)));
    if (num(v.wind) !== null) state.w = Math.max(0, Math.min(10, num(v.wind)));
    if (v.reset) state.rec = [];
    state.pos = 0; state.done = false; state.flag = null; state.flagging = v.predict === 'start';
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
