'use strict';

const { hideable, COLORS, FONT, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const cv = $('plane'), ctx = cv.getContext('2d');
const setup = () => { const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, r.width, r.height); return [r.width, r.height]; };
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const slider = (id, key, state, upd, f = Number) => $(id).addEventListener('input', (e) => { state[key] = f(Number(e.target.value)); upd(); });
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const lcm = (a, b) => (a / gcd(a, b)) * b;
const fr = (n, d) => { if (d < 0) { n = -n; d = -d; } return d === 1 ? String(n) : `${n}/${d}`; };
const red = (n, d) => { const g = gcd(n, d); return [n / g, d / g]; };

/*
 * 円の面積（算数 小6）
 * 左に円（n 等分のおうぎ形、半分ずつ赤・青）、右にならべかえた形。並べた形のよこは n·r·sin(π/n) → πr、たては r·cos(π/n) → r。
 */

const state = { r: 5, n: 16 };
const lesson = { answer: 'show', lock: false };
const f2 = (v) => String(Math.round(v * 100) / 100);
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), { r, n } = state, a = Math.PI / n, s0 = r * Math.sin(a), len = n * r * Math.sin(a), U = Math.min((W * 0.3) / (2 * r), (H - 70) / (2 * r), (W * 0.47) / (Math.PI * r + 2 * s0)), cx = 20 + r * U, cy = H / 2;
  // 円
  for (let k = 0; k < n; k++) { const a0 = -Math.PI / 2 - a + k * 2 * a; ctx.fillStyle = k < n / 2 ? 'rgba(208,64,43,0.55)' : 'rgba(31,122,209,0.5)'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r * U, a0, a0 + 2 * a); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke(); }
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, r * U, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + r * U, cy); ctx.stroke(); ctx.fillStyle = '#1f2933'; ctx.font = `12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(`${f2(r)} cm`, cx + (r * U) / 2, cy - 6);
  // ならべた形
  const x0 = cx + r * U + 30, yb = cy + (r * U) / 2, s = r * Math.sin(a), h = r * Math.cos(a);
  for (let k = 0; k < n; k++) { const up = k % 2 === 0, j = up ? k / 2 : (k - 1) / 2, ax = x0 + (up ? 2 * j + 1 : 2 * j + 2) * s * U;
    ctx.fillStyle = up ? 'rgba(208,64,43,0.55)' : 'rgba(31,122,209,0.5)'; ctx.beginPath(); if (up) { ctx.moveTo(ax, yb - h * U); ctx.arc(ax, yb - h * U, r * U, Math.PI / 2 - a, Math.PI / 2 + a); } else { ctx.moveTo(ax, yb); ctx.arc(ax, yb, r * U, -Math.PI / 2 - a, -Math.PI / 2 + a); } ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.stroke(); }
  ctx.strokeStyle = '#1f2933'; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.5; ctx.strokeRect(x0 + s * U, yb - r * U, Math.PI * r * U, r * U); ctx.setLineDash([]);
  ctx.fillStyle = '#1f2933'; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(hidden ? 'よこ：？' : `よこ ≒ 円周の半分 ＝ ${f2(r)} × 3.14 ＝ ${f2(r * 3.14)} cm`, x0 + s * U + (Math.PI * r * U) / 2, yb + 22);
  ctx.textAlign = 'left'; ctx.fillText(hidden ? 'たて：？' : `たて ≒ 半径 ${f2(r)} cm`, x0 + s * U + Math.PI * r * U + 8, yb - (r * U) / 2);
  ctx.font = `12px ${FONT}`; ctx.fillStyle = '#5b6672'; ctx.fillText(`${n} こに分けてならべた（よこ ${f2(len)}・たて ${f2(h)} cm くらい）`, x0, 20);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { r, n } = state;
  $('rR').value = r; $('rV').textContent = f2(r); $('nR').value = n; $('nV').textContent = n; $('rR').disabled = lesson.lock;
  $('calc').innerHTML = `円の面積<br><b></b>`; hideable($('calc').querySelector('b'), `半径 × 半径 × 3.14 ＝ ${f2(r)} × ${f2(r)} × 3.14 ＝ ${f2(r * r * 3.14)} cm²`, hidden);
  redraw();
}
slider('rR', 'r', state, update, (v) => Math.round(v * 10) / 10); slider('nR', 'n', state, update, (v) => Math.max(4, Math.round(v / 2) * 2));
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('circle-area', (v, { entered }) => {
  if (entered) { if (num(v.r) !== null) state.r = Math.max(1, Math.min(10, num(v.r))); if (num(v.n) !== null) state.n = Math.max(4, Math.min(64, Math.round(num(v.n) / 2) * 2)); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
