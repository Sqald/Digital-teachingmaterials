'use strict';

/*
 * ふりこの1往復する時間（小5 理科 振り子の運動）
 * 動き：θ'' ＝ −(g ÷ L) sin θ を数値計算（g ＝ 980 cm/s²、ルンゲ・クッタ法）。おもりの重さは動きに関係しない。
 * 1 往復の時間 ＝ 2π√(L ÷ g) × (1 ＋ θ₀²/16 ＋ 11θ₀⁴/3072)（ふれはば θ₀ が大きいとほんの少し長くなる）。
 * 「10 往復の時間をはかる」は実際に 10 往復動かして、その時間を記録する。
 */

const { hideable, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const cv = $('scene');
const fit = () => { const c = cv.getContext('2d'), r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, r.width, r.height); return [c, r.width, r.height]; };
const G = 980, RAD = Math.PI / 180;
const state = { L: 50, m: 20, a: 20, th: 20 * RAD, w: 0, run: false, meas: null, rec: [], guess: null };
const lesson = { answer: 'show', lockL: false, lockM: false, lockA: false };
const LOCKS = { LR: 'lockL', mR: 'lockM', aR: 'lockA' };
const period = (L = state.L, a = state.a) => { const t = a * RAD; return 2 * Math.PI * Math.sqrt(L / G) * (1 + t * t / 16 + (11 * t ** 4) / 3072); };
function release() { state.th = state.a * RAD; state.w = 0; }

function draw() {
  const [c, W, H] = fit(), px = W / 2, py = 24, scale = (H - 70) / 200, len = state.L * scale;
  c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#5b6672'; c.fillRect(px - 60, py - 10, 120, 10);
  // ふれはばの目安
  c.strokeStyle = 'rgba(31,122,209,0.25)'; c.setLineDash([4, 4]); c.lineWidth = 1;
  [-1, 1].forEach((s) => { c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.sin(s * state.a * RAD) * len, py + Math.cos(state.a * RAD) * len); c.stroke(); });
  c.beginPath(); c.moveTo(px, py); c.lineTo(px, py + len + 20); c.stroke(); c.setLineDash([]);
  c.beginPath(); c.arc(px, py, len, Math.PI / 2 - state.a * RAD, Math.PI / 2 + state.a * RAD); c.stroke();
  const bx = px + Math.sin(state.th) * len, by = py + Math.cos(state.th) * len, r = 6 + Math.cbrt(state.m) * 2.6;
  c.strokeStyle = COLORS.ink; c.lineWidth = 1.5; c.beginPath(); c.moveTo(px, py); c.lineTo(bx, by); c.stroke();
  const g = c.createRadialGradient(bx - r * 0.3, by - r * 0.3, 1, bx, by, r); g.addColorStop(0, '#d8dee5'); g.addColorStop(1, '#5b6672'); c.fillStyle = g; c.beginPath(); c.arc(bx, by, r, 0, 7); c.fill();
  // 長さの目もり
  c.fillStyle = COLORS.soft; c.font = `11px ${FONT}`; c.textAlign = 'right';
  for (let cm = 0; cm <= 200; cm += 50) { const y = py + cm * scale; c.fillRect(W - 40, y, 8, 1); c.fillText(`${cm}`, W - 44, y + 4); }
  c.fillText('cm', W - 20, py + 200 * scale + 16);
  if (state.meas) { c.fillStyle = COLORS.red; c.font = `700 16px ${FONT}`; c.textAlign = 'left'; c.fillText(`⏱ ${fmt(state.meas.t, 2)} 秒　${state.meas.n} 往復`, 12, H - 14); }
}
const redraw = redrawer(draw);

function update() {
  $('LR').value = state.L; $('LV').textContent = `${fmt(state.L, 0)} cm`; $('mR').value = state.m; $('mV').textContent = `${fmt(state.m, 0)} g`; $('aR').value = state.a; $('aV').textContent = `${fmt(state.a, 0)}°`;
  Object.entries(LOCKS).forEach(([id, k]) => { $(id).disabled = !!state.meas || lesson[k]; $(id).closest('.slider').classList.toggle('locked', lesson[k]); });
  $('measureBtn').disabled = !!state.meas;
  const T = period(), prev = state.rec.length ? state.rec[state.rec.length - 1] : null;
  $('calc').innerHTML = `1 往復の時間：<b></b>`;
  hideable($('calc').querySelector('b'), `約 ${fmt(T, 2)} 秒（10 往復で ${fmt(T * 10, 1)} 秒）`, lesson.answer !== 'show' && !(prev && prev.L === state.L && prev.m === state.m && prev.a === state.a));
  const key = prev ? (T > prev.T * 1.03 ? 'long' : T < prev.T * 0.97 ? 'short' : 'same') : null;
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = !prev ? (state.guess ? 'まず 1 回はかろう' : '') : state.guess ? (state.guess === key ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${prev && state.guess ? (state.guess === key ? 'ok' : 'ng') : ''}`;
  $('rec').innerHTML = state.rec.map((r, i) => { const p = state.rec[i - 1], d = (k) => (p && p[k] !== r[k] ? ' class="diff"' : ''); return `<tr><td${d('L')}>${fmt(r.L, 0)} cm</td><td${d('m')}>${fmt(r.m, 0)} g</td><td${d('a')}>${fmt(r.a, 0)}°</td><td>${fmt(r.T * 10, 1)} 秒</td><td>${fmt(r.T, 2)} 秒</td></tr>`; }).join('') || '<tr><td colspan="5" style="text-align:center">まだはかっていません</td></tr>';
  const diffs = prev ? ['L', 'm', 'a'].filter((k) => prev[k] !== state[k]).length : 0;
  if (diffs >= 2) $('guessRes').textContent += '（条件が 2 つ以上ちがう）';
  redraw();
}
// 動き
let last = performance.now();
function deriv(th, w) { return [w, -(G / state.L) * Math.sin(th)]; }
function tick(now) {
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  const n = 20, h = dt / n;
  for (let i = 0; i < n; i++) {
    const prevW = state.w;
    const [a1, b1] = deriv(state.th, state.w), [a2, b2] = deriv(state.th + (h / 2) * a1, state.w + (h / 2) * b1), [a3, b3] = deriv(state.th + (h / 2) * a2, state.w + (h / 2) * b2), [a4, b4] = deriv(state.th + h * a3, state.w + h * b3);
    state.th += (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4); state.w += (h / 6) * (b1 + 2 * b2 + 2 * b3 + b4);
    if (state.meas) {
      state.meas.t += h;
      // 右のはしにもどったとき（速さが正 → 負）を 1 往復と数える
      if (prevW > 0 && state.w <= 0) { state.meas.n++; if (state.meas.n >= 10) { state.rec.push({ L: state.L, m: state.m, a: state.a, T: state.meas.t / 10 }); state.meas = null; update(); } }
    }
  }
  redraw(); requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
const input = (id, k) => $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.guess = null; release(); update(); });
input('LR', 'L'); input('mR', 'm'); input('aR', 'a');
$('measureBtn').addEventListener('click', () => { release(); state.meas = { t: 0, n: 0 }; update(); });
$('clearBtn').addEventListener('click', () => { state.rec = []; state.meas = null; update(); });
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
release();
update();

window.Steps.init('pendulum', (v, { entered }) => {
  if (entered) {
    if (num(v.L) !== null) state.L = Math.max(10, Math.min(200, num(v.L)));
    if (num(v.m) !== null) state.m = Math.max(10, Math.min(100, num(v.m)));
    if (num(v.amp) !== null) state.a = Math.max(5, Math.min(45, num(v.amp)));
    if (v.reset) state.rec = [];
    state.meas = null; state.guess = null; release();
  }
  Object.values(LOCKS).forEach((k) => { lesson[k] = !!v[k]; });
  lesson.answer = v.answer;
  update();
});
