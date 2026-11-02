'use strict';

/*
 * てこのはたらきとつり合い（小6 理科 てこの規則性）
 * 実験用てこ：左右のうでに 1〜6 の目もり。かたむけるはたらき ＝ 重さ（g）× 目もり。
 *   右が大きければ右が下がる（かたむく角度はめやすで、差に合わせて最大 14°）。
 * 棒：作用点（物をのせる所）を 0 cm として、支点 f cm、力点 e cm。必要な力 ＝ 物の重さ × f ÷ (e − f)。
 */

const { hideable, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const cv = $('scene');
const fit = () => { const c = cv.getContext('2d'), r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, r.width, r.height); return [c, r.width, r.height]; };
const state = { mode: 'lab', p1: 4, w1: 30, p2: 6, w2: 20, p3: 1, w3: 0, L: 10, f: 30, e: 100, ang: 0, guess: null };
const lesson = { answer: 'show', lock: false };
const hidden = () => lesson.answer !== 'show' && !state.guess;
const torques = () => [state.w1 * state.p1, state.w2 * state.p2 + state.w3 * state.p3];
const target = () => { const [l, r] = torques(), d = r - l; return Math.abs(d) < 1e-6 ? 0 : Math.sign(d) * Math.min(14, 3 + Math.abs(d) / 12); };
const effort = () => (state.e > state.f ? (state.L * state.f) / (state.e - state.f) : Infinity);

function weight(c, x, y, g) {
  if (g <= 0) return;
  const n = Math.round(g / 10), h = 10;
  c.strokeStyle = COLORS.soft; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 16); c.stroke();
  for (let k = 0; k < n; k++) { c.fillStyle = '#5b6672'; c.fillRect(x - 10, y + 16 + k * (h + 2), 20, h); }
  const rest = g - n * 10; if (Math.abs(rest) > 0.05) { c.fillStyle = '#9aa5b1'; c.fillRect(x - 10, y + 16 + n * (h + 2), 20, Math.max(2, (h * Math.abs(rest)) / 10)); }
  c.fillStyle = COLORS.ink; c.font = `11px ${FONT}`; c.textAlign = 'center'; c.fillText(`${fmt(g, 0)}g`, x, y + 16 + (n + 1) * (h + 2) + 10);
}
function drawLab(c, W, H) {
  const cx = W / 2, cy = H * 0.3, step = Math.min(W * 0.07, 60), a = (hidden() ? 0 : state.ang) * Math.PI / 180;
  c.fillStyle = '#9aa5b1'; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx - 30, H * 0.95); c.lineTo(cx + 30, H * 0.95); c.closePath(); c.fill();
  c.save(); c.translate(cx, cy); c.rotate(a);
  c.fillStyle = '#e3c48d'; c.fillRect(-step * 6.5, -6, step * 13, 12); c.strokeStyle = COLORS.ink; c.lineWidth = 1.5; c.strokeRect(-step * 6.5, -6, step * 13, 12);
  c.fillStyle = COLORS.ink; c.font = `11px ${FONT}`; c.textAlign = 'center';
  for (let k = 1; k <= 6; k++) [-1, 1].forEach((s) => { c.beginPath(); c.arc(s * k * step, 0, 3, 0, 7); c.fill(); c.fillText(String(k), s * k * step, -10); });
  c.restore();
  // おもり（てこがかたむいても下向きにつるす）
  const hang = (pos, g) => { const x = cx + Math.cos(a) * pos * step, y = cy + Math.sin(a) * pos * step; weight(c, x, y + 4, g); };
  hang(-state.p1, state.w1); hang(state.p2, state.w2); hang(state.p3, state.w3);
  c.beginPath(); c.fillStyle = COLORS.red; c.arc(cx, cy, 5, 0, 7); c.fill();
  if (hidden()) { c.fillStyle = COLORS.soft; c.font = `700 14px ${FONT}`; c.textAlign = 'center'; c.fillText('手でささえている（予想すると手をはなす）', cx, H * 0.08); }
}
function drawBar(c, W, H) {
  const x0 = W * 0.1, x1 = W * 0.9, y = H * 0.55, s = (x1 - x0) / 100, F = effort();
  c.fillStyle = '#c9d1d9'; c.fillRect(0, H * 0.82, W, H * 0.18);
  // 物
  const bw = 40 + state.L * 2; c.fillStyle = '#b5652d'; c.fillRect(x0 - bw / 2, y - bw * 0.7 + 6, bw, bw * 0.7); c.fillStyle = '#fff'; c.font = `700 13px ${FONT}`; c.textAlign = 'center'; c.fillText(`${fmt(state.L, 0)}kg`, x0, y - bw * 0.3 + 6);
  // 棒と支点
  c.fillStyle = '#7a5a2b'; c.fillRect(x0 - 10, y + 6, (x1 - x0) + 20, 10);
  const fx = x0 + state.f * s; c.fillStyle = '#5b6672'; c.beginPath(); c.moveTo(fx, y + 16); c.lineTo(fx - 18, H * 0.82); c.lineTo(fx + 18, H * 0.82); c.closePath(); c.fill();
  const ex = x0 + state.e * s;
  // 力の矢印
  if (!hidden() && Number.isFinite(F)) { const L = Math.min(H * 0.4, 18 + F * 4); c.strokeStyle = COLORS.warm; c.fillStyle = COLORS.warm; c.lineWidth = 5; c.beginPath(); c.moveTo(ex, y - L); c.lineTo(ex, y - 2); c.stroke(); c.beginPath(); c.moveTo(ex, y + 4); c.lineTo(ex - 8, y - 10); c.lineTo(ex + 8, y - 10); c.fill(); c.font = `700 13px ${FONT}`; c.fillText(`${fmt(F, 1)} kg 分の力`, ex, y - L - 8); }
  // 3 つの点
  [['作用点', x0, COLORS.main], ['支点', fx, COLORS.red], ['力点', ex, COLORS.warm]].forEach(([n, x, col]) => { c.fillStyle = col; c.beginPath(); c.arc(x, y + 11, 6, 0, 7); c.fill(); c.font = `700 12px ${FONT}`; c.textAlign = 'center'; c.fillText(n, x, H * 0.92); });
  c.fillStyle = COLORS.soft; c.font = `11px ${FONT}`; c.fillText(`支点まで ${fmt(state.f, 0)} cm`, (x0 + fx) / 2, y + 34); c.fillText(`支点から ${fmt(state.e - state.f, 0)} cm`, (fx + ex) / 2, y + 34);
}
function draw() { const [c, W, H] = fit(); c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H); if (state.mode === 'lab') drawLab(c, W, H); else drawBar(c, W, H); }
const redraw = redrawer(draw);

function update() {
  const m = state.mode;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === m); b.disabled = lesson.lock && b.dataset.m !== m; });
  $('labCtl').hidden = m !== 'lab'; $('barCtl').hidden = m !== 'bar'; $('guess').hidden = $('guessLabel').hidden = m !== 'lab';
  [['p1', ''], ['w1', 'g'], ['p2', ''], ['w2', 'g'], ['p3', ''], ['w3', 'g']].forEach(([k, u]) => { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = `${fmt(state[k], 0)}${u}`; });
  $('LR').value = state.L; $('LV').textContent = `${fmt(state.L, 0)} kg`; $('fR').value = state.f; $('fV').textContent = `${fmt(state.f, 0)} cm`; $('eR').value = state.e; $('eV').textContent = `${fmt(state.e, 0)} cm`;
  if (m === 'lab') {
    const [l, r] = torques(), key = Math.abs(l - r) < 1e-6 ? 'eq' : r > l ? 'R' : 'L';
    document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
    $('guessRes').textContent = state.guess ? (state.guess === key ? '正解！' : 'ちがうよ') : '';
    $('guessRes').className = `result ${state.guess ? (state.guess === key ? 'ok' : 'ng') : ''}`;
    $('calc').innerHTML = '左：<b></b><br>右：<span></span><br><i></i>';
    hideable($('calc').querySelector('b'), `${fmt(state.w1, 0)} × ${state.p1} ＝ ${fmt(l, 0)}`, hidden());
    hideable($('calc').querySelector('span'), `${fmt(state.w2, 0)} × ${state.p2}${state.w3 > 0 ? ` ＋ ${fmt(state.w3, 0)} × ${state.p3}` : ''} ＝ ${fmt(r, 0)}`, hidden());
    hideable($('calc').querySelector('i'), key === 'eq' ? 'つり合う' : key === 'R' ? '右にかたむく' : '左にかたむく', hidden());
  } else {
    const F = effort();
    $('calc').innerHTML = '必要な力：<b></b>';
    hideable($('calc').querySelector('b'), Number.isFinite(F) ? `${fmt(state.L, 0)} × ${fmt(state.f, 0)} ÷ ${fmt(state.e - state.f, 0)} ≒ ${fmt(F, 2)} kg 分（物の ${fmt(F / state.L, 2)} 倍）` : '力点が支点より作用点側にあると持ち上げられない', lesson.answer !== 'show');
  }
  redraw();
}
let last = performance.now();
function tick(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; const t = target(); if (Math.abs(t - state.ang) > 0.01) { state.ang += (t - state.ang) * Math.min(1, dt * 5); redraw(); } requestAnimationFrame(tick); }
requestAnimationFrame(tick);
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.guess = null; update(); }));
['p1', 'w1', 'p2', 'w2', 'p3', 'w3', 'L', 'f', 'e'].forEach((k) => $(`${k}R`).addEventListener('input', (e) => { state[k] = k.startsWith('p') ? Math.round(Number(e.target.value)) : Number(e.target.value); if (k === 'f' && state.e <= state.f) state.e = Math.min(100, state.f + 5); state.guess = null; update(); }));
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('lever', (v, { entered }) => {
  if (entered) {
    if (['lab', 'bar'].includes(v.mode)) state.mode = v.mode;
    for (const k of ['p1', 'w1', 'p2', 'w2', 'p3', 'w3']) { const x = num(v[k]); if (x !== null) state[k] = k.startsWith('p') ? Math.max(1, Math.min(6, Math.round(x))) : Math.max(0, Math.min(60, x)); }
    if (num(v.f) !== null) state.f = Math.max(10, Math.min(90, num(v.f)));
    state.guess = null; state.ang = 0;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  ['p1R', 'w1R', 'p2R', 'w2R'].forEach((id) => { $(id).disabled = !!v.lock; });
  update();
});
