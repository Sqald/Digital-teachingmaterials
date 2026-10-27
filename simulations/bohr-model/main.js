'use strict';

/*
 * ボーアの原子模型と水素のスペクトル（物理 (4) 原子の構造）
 * Eₙ ＝ −13.6/n² eV、λ ＝ hc/ΔE ＝ 1239.84/ΔE〔nm〕。スペクトルは 80〜2000 nm を対数目もりでかく（可視光は色、外は灰色）。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const En = (n) => -13.6 / (n * n);
const lam = (hi, lo) => 1239.84 / (En(hi) - En(lo));
const SER = { 1: 'ライマン系列（紫外線）', 2: 'バルマー系列（可視光線）', 3: 'パッシェン系列（赤外線）', 4: 'ブラケット系列（赤外線）', 5: 'プント系列（赤外線）', 6: 'ハンフリーズ系列（赤外線）' };
const state = { hi: 3, lo: 2, lines: [], anim: -1 };
const lesson = { answer: 'show', lock: false };
function size(c) { const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; c.width = Math.max(1, r.width * dpr); c.height = Math.max(1, r.height * dpr); const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, r.width, r.height); return [x, r.width, r.height]; }
const lamCol = (l, a = 1) => (l >= 380 && l <= 750 ? Color.css(l, a) : `rgba(140,150,165,${a})`);
function draw() {
  const hidden = lesson.answer !== 'show';
  // 軌道
  let [c, W, H] = size($('orbit')); const cx = W / 2, cy = H / 2, R = (n) => 8 + Math.sqrt(n * n) * (Math.min(W, H) * 0.065);
  c.fillStyle = '#d0402b'; c.beginPath(); c.arc(cx, cy, 6, 0, 7); c.fill();
  for (let n = 1; n <= 7; n++) { c.strokeStyle = n === state.hi || n === state.lo ? '#1f2933' : '#c3cad2'; c.lineWidth = n === state.hi || n === state.lo ? 2 : 1; c.beginPath(); c.arc(cx, cy, R(n), 0, 7); c.stroke(); c.fillStyle = '#5b6672'; c.font = `10px ${Plot.FONT}`; c.fillText(`n＝${n}`, cx + R(n) + 2, cy - 2); }
  const p = state.anim < 0 ? 0 : Math.min(1, state.anim), rr = R(state.hi) + (R(state.lo) - R(state.hi)) * p, ang = -Math.PI / 4;
  c.fillStyle = '#1f7ad1'; c.beginPath(); c.arc(cx + rr * Math.cos(ang), cy + rr * Math.sin(ang), 6, 0, 7); c.fill();
  if (state.anim >= 1) { const l = lam(state.hi, state.lo), k = Math.min(1, state.anim - 1); c.strokeStyle = lamCol(l); c.lineWidth = 2.5; c.beginPath(); const sx = cx + rr * Math.cos(ang), sy = cy + rr * Math.sin(ang); for (let i = 0; i <= 40; i++) { const t = i / 40, x = sx + t * W * 0.4 * k, y = sy - t * H * 0.3 * k + 5 * Math.sin(t * 30); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
  // 準位図
  [c, W, H] = size($('level')); const Y = (e) => H * 0.08 + ((e + 0.0) / -13.6) * H * 0.84 * -1 * -1;
  const yE = (e) => H * 0.06 + (-e / 13.6) * (H * 0.86);
  c.font = `11px ${Plot.FONT}`;
  for (let n = 1; n <= 7; n++) { const y = yE(En(n)); c.strokeStyle = n === state.hi || n === state.lo ? '#1f2933' : '#9aa5b1'; c.lineWidth = n === state.hi || n === state.lo ? 2.5 : 1.2; c.beginPath(); c.moveTo(W * 0.15, y); c.lineTo(W * 0.85, y); c.stroke(); c.fillStyle = '#5b6672'; c.textAlign = 'right'; c.fillText(`n＝${n}`, W * 0.14, y + 4); c.textAlign = 'left'; if (n <= 4) c.fillText(`${fmt(En(n), 2)} eV`, W * 0.86, y + 4); }
  c.fillStyle = '#5b6672'; c.textAlign = 'left'; c.fillText('0 eV（n → ∞）', W * 0.6, yE(0) - 4);
  const l = lam(state.hi, state.lo), xa = W * 0.5; c.strokeStyle = lamCol(l); c.fillStyle = lamCol(l); c.lineWidth = 3; c.beginPath(); c.moveTo(xa, yE(En(state.hi))); c.lineTo(xa, yE(En(state.lo)) - 8); c.stroke(); c.beginPath(); c.moveTo(xa, yE(En(state.lo))); c.lineTo(xa - 6, yE(En(state.lo)) - 10); c.lineTo(xa + 6, yE(En(state.lo)) - 10); c.fill();
  void Y;
  // スペクトル
  [c, W, H] = size($('spec')); const X = (lm) => 10 + ((Math.log10(lm) - Math.log10(80)) / (Math.log10(2000) - Math.log10(80))) * (W - 20);
  c.fillStyle = '#111827'; c.fillRect(0, 0, W, H);
  for (let lm = 380; lm <= 750; lm += 2) { c.fillStyle = Color.css(lm, 0.12); c.fillRect(X(lm), 0, X(lm + 2) - X(lm) + 1, H * 0.75); }
  c.fillStyle = '#9aa5b1'; c.font = `10px ${Plot.FONT}`; c.textAlign = 'center';
  for (const lm of [100, 200, 400, 700, 1000, 2000]) { c.fillRect(X(lm), H * 0.75, 1, 4); c.fillText(`${lm} nm`, X(lm), H - 3); }
  c.fillText('紫外線', X(150), 12); c.fillText('可視光', X(520), 12); c.fillText('赤外線', X(1300), 12);
  for (const lm of state.lines) { c.fillStyle = lamCol(lm); c.fillRect(X(lm) - 1.5, 16, 3, H * 0.75 - 16); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show';
  if (state.lo >= state.hi) state.lo = state.hi - 1;
  $('hiR').value = state.hi; $('hiV').textContent = state.hi; $('loR').value = state.lo; $('loV').textContent = state.lo; $('loR').max = state.hi - 1;
  const dE = En(state.hi) - En(state.lo), l = lam(state.hi, state.lo);
  $('calc').innerHTML = `E${'₁₂₃₄₅₆₇'[state.hi - 1]} ＝ ${fmt(En(state.hi), 3)} eV、E${'₁₂₃₄₅₆₇'[state.lo - 1]} ＝ ${fmt(En(state.lo), 3)} eV<br>出る光子のエネルギー ΔE ＝ ${fmt(dE, 3)} eV<br>波長 λ ＝ hc/ΔE ＝ <b></b><br>系列：<span></span>`;
  hideable($('calc').querySelector('b'), `1239.8 ÷ ${fmt(dE, 3)} ＝ ${fmt(l, 1)} nm${l >= 380 && l <= 750 ? '（目に見える色）' : l < 380 ? '（紫外線）' : '（赤外線）'}`, hidden);
  hideable($('calc').querySelector('span'), SER[state.lo], hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.anim >= 0 && state.anim < 2.2) { state.anim += dt * 1.5; if (state.anim >= 1 && !state.added) { state.added = true; state.lines.push(lam(state.hi, state.lo)); } draw(); } requestAnimationFrame(loop); }
$('jumpBtn').addEventListener('click', () => { state.anim = 0; state.added = false; update(); });
$('allBtn').addEventListener('click', () => { for (let n = state.lo + 1; n <= 12; n++) state.lines.push(lam(n, state.lo)); update(); });
$('clearBtn').addEventListener('click', () => { state.lines = []; update(); });
$('hiR').addEventListener('input', (e) => { state.hi = Number(e.target.value); state.anim = -1; update(); });
$('loR').addEventListener('input', (e) => { state.lo = Number(e.target.value); state.anim = -1; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('bohr-model', (v, { entered }) => {
  if (entered) { for (const k of ['hi', 'lo']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = Math.round(x); } if (v.clear) state.lines = []; state.anim = -1; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
