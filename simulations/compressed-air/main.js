'use strict';

/*
 * 閉じこめた空気と水（小4 理科 空気と水の性質）
 * 注射器（断面積 4 cm²、はじめ 20 mL）。押す力 F（N）でふえる圧力は F ÷ 4 cm² ＝ 2.5F kPa。
 * 空気の体積 ＝ はじめの体積 × 100 ÷ (100 ＋ 2.5F)（ボイルの法則：大気圧 100 kPa）。水の体積は変わらない。
 */

const { hideable, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const cv = $('scene');
const fit = () => { const c = cv.getContext('2d'), r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, r.width, r.height); return [c, r.width, r.height]; };
const state = { fill: 'air', F: 0, shown: 0, grain: true, guess: null };
const lesson = { answer: 'show', lock: false };
const hidden = () => lesson.answer !== 'show' && !state.guess;
const airV0 = () => (state.fill === 'air' ? 20 : state.fill === 'both' ? 10 : 0);
const waterV = () => (state.fill === 'water' ? 20 : state.fill === 'both' ? 10 : 0);
const vol = (F) => airV0() * 100 / (100 + 2.5 * F) + waterV();

// ひとつぶずつの位置（ゆれる）
const frac = (x) => x - Math.floor(x);
const seeds = Array.from({ length: 60 }, (_, i) => [frac(Math.sin(i * 12.9898 + 1) * 43758.5453), frac(Math.sin(i * 78.233 + 2) * 43758.5453), i]);
function draw() {
  const [c, W, H] = fit(), F = hidden() ? 0 : state.shown, V = vol(F), t = performance.now() / 1000;
  c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H);
  const cx = W * 0.4, bw = W * 0.22, bot = H * 0.9, mlPx = (H * 0.62) / 20, top0 = bot - 20 * mlPx, top = bot - V * mlPx;
  // 目もり
  c.strokeStyle = COLORS.soft; c.fillStyle = COLORS.soft; c.lineWidth = 1; c.font = `11px ${FONT}`; c.textAlign = 'right'; c.textBaseline = 'middle';
  for (let m = 0; m <= 20; m += 2) { const y = bot - m * mlPx; c.beginPath(); c.moveTo(cx - bw / 2, y); c.lineTo(cx - bw / 2 + (m % 10 ? 8 : 14), y); c.stroke(); if (m % 10 === 0) c.fillText(`${m} mL`, cx - bw / 2 - 6, y); }
  // 中身
  const wv = waterV(), wTop = bot - wv * mlPx;
  if (wv) { c.fillStyle = 'rgba(31,122,209,0.3)'; c.fillRect(cx - bw / 2, wTop, bw, bot - wTop); }
  if (airV0()) { c.fillStyle = 'rgba(230,240,250,0.6)'; c.fillRect(cx - bw / 2, top, bw, wTop - top); }
  if (state.grain) {
    // 空気のつぶ（すきまが広い → 押すとせまくなる）・水のつぶ（ぎっしり）
    const na = state.fill === 'air' ? 24 : 12;
    for (let i = 0; i < na; i++) { const s = seeds[i], x = cx - bw / 2 + 10 + s[0] * (bw - 20) + Math.sin(t * 3 + s[2]) * 3, y = top + 8 + s[1] * Math.max(1, wTop - top - 16) + Math.cos(t * 2.5 + s[2]) * 2; c.fillStyle = '#8a4fd1'; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); }
    if (wv) { const r = 6, cols = Math.floor(bw / (2 * r)), rows = Math.floor((bot - wTop) / (2 * r)); c.fillStyle = COLORS.main; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { c.beginPath(); c.arc(cx - bw / 2 + r + i * 2 * r + (bw - cols * 2 * r) / 2, bot - r - j * 2 * r, r - 0.8, 0, 7); c.fill(); } }
  }
  // つつと先（ゴムでふさぐ）
  c.strokeStyle = COLORS.ink; c.lineWidth = 3; c.beginPath(); c.moveTo(cx - bw / 2, top0 - 40); c.lineTo(cx - bw / 2, bot); c.lineTo(cx + bw / 2, bot); c.lineTo(cx + bw / 2, top0 - 40); c.stroke();
  c.fillStyle = '#3b4a5a'; c.fillRect(cx - 14, bot, 28, 14);
  // ピストン
  c.fillStyle = '#5b6672'; c.fillRect(cx - bw / 2 + 2, top - 12, bw - 4, 12); c.fillRect(cx - 6, top - 12 - H * 0.2, 12, H * 0.2); c.fillRect(cx - bw * 0.4, top - 12 - H * 0.2 - 8, bw * 0.8, 8);
  // 押す力・押し返す力の矢印
  const ar = (x, y1, y2, col, label) => { c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y1); c.lineTo(x, y2); c.stroke(); const d = Math.sign(y2 - y1); c.beginPath(); c.moveTo(x, y2 + d * 8); c.lineTo(x - 7, y2 - d * 4); c.lineTo(x + 7, y2 - d * 4); c.fill(); c.font = `12px ${FONT}`; c.textAlign = 'left'; c.fillText(label, x + 10, (y1 + y2) / 2); };
  const yh = top - 12 - H * 0.2 - 8;
  if (state.shown > 0) { const L = 10 + state.shown * 0.9; ar(cx + bw * 0.7, yh - L - 10, yh - 10, COLORS.warm, `押す力 ${fmt(state.shown, 0)} N`); }
  if (!hidden() && state.shown > 0) { const back = state.shown, L = 10 + back * 0.9; ar(cx - bw * 0.7, yh - 10, yh - 10 - L, COLORS.second, '押し返す力（手ごたえ）'); }
  if (hidden() && state.F > 0) { c.fillStyle = COLORS.soft; c.font = `700 14px ${FONT}`; c.textAlign = 'center'; c.fillText('ピストンはどうなる？（予想すると動く）', W * 0.5, H * 0.06); }
}
const redraw = redrawer(draw);

function update() {
  document.querySelectorAll('#fillSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.f === state.fill); b.disabled = lesson.lock && b.dataset.f !== state.fill; });
  $('fR').value = state.F; $('fV').textContent = `${fmt(state.F, 1)} N`; $('grainChk').checked = state.grain;
  const key = airV0() ? 'down' : 'stay';
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === key ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === key ? 'ok' : 'ng') : ''}`;
  const a = airV0(), w = waterV(), Va = (a * 100) / (100 + 2.5 * state.F);
  $('calc').innerHTML = `中の体積：<b></b><br><span></span>`;
  hideable($('calc').querySelector('b'), `${fmt(Va + w, 1)} mL（はじめ 20 mL の ${fmt(((Va + w) / 20) * 100, 0)}%）`, hidden());
  hideable($('calc').querySelector('span'), a ? `空気：${a} × 100 ÷ (100 ＋ 2.5 × ${fmt(state.F, 1)}) ≒ ${fmt(Va, 1)} mL${w ? `、水：${w} mL のまま` : ''}` : '水は押しても体積が変わらない（20 mL のまま）', hidden());
  redraw();
}
let last = performance.now();
function tick(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; state.shown += (state.F - state.shown) * Math.min(1, dt * 6); redraw(); requestAnimationFrame(tick); }
requestAnimationFrame(tick);
document.querySelectorAll('#fillSeg button').forEach((b) => b.addEventListener('click', () => { state.fill = b.dataset.f; state.guess = null; update(); }));
$('fR').addEventListener('input', (e) => { state.F = Number(e.target.value); update(); });
$('releaseBtn').addEventListener('click', () => { state.F = 0; update(); });
$('grainChk').addEventListener('change', (e) => { state.grain = e.target.checked; update(); });
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('compressed-air', (v, { entered }) => {
  if (entered) {
    if (['air', 'water', 'both'].includes(v.fill)) state.fill = v.fill;
    if (num(v.force) !== null) state.F = Math.max(0, Math.min(100, num(v.force)));
    if (typeof v.grain === 'boolean') state.grain = v.grain;
    state.guess = null;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
