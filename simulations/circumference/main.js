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
 * 円周と円周率（算数 小5）
 * 直径 d の円を直線の上でころがす（t：0〜1 回転）。直線には直径 1 こ分ずつの目もり。表に直径・円周・円周÷直径を記録する。
 */

const state = { d: 4, t: 0, playing: false, poly: false, rec: [] };
const lesson = { answer: 'show', lock: false };
const f2 = (v) => String(Math.round(v * 100) / 100);
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), { d, t } = state, U = Math.min((W - 70) / (4.6 * d), (H - 70) / (d * 1.15)), x0 = 30 + (d / 2) * U, yb = H - 40, r = d / 2, cx = x0 + Math.PI * d * t * U, cy = yb - r * U;
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(10, yb); ctx.lineTo(W - 10, yb); ctx.stroke();
  // 直径の目もり
  for (let k = 0; k <= 4; k++) { const x = x0 + k * d * U; ctx.strokeStyle = COLORS.main; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, yb - 8); ctx.lineTo(x, yb + 8); ctx.stroke(); ctx.fillStyle = COLORS.main; ctx.font = `12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(k === 0 ? '0' : `直径 ${k} こ`, x, yb + 22); }
  // ころがった道のり
  ctx.strokeStyle = COLORS.red; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x0, yb); ctx.lineTo(cx, yb); ctx.stroke();
  if (t >= 1 && !hidden) { ctx.fillStyle = COLORS.red; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(`円周 ${f2(Math.PI * d)} cm`, cx, yb - d * U - 10); }
  // 円
  ctx.fillStyle = 'rgba(232,184,48,0.25)'; ctx.beginPath(); ctx.arc(cx, cy, r * U, 0, 7); ctx.fill();
  // まだ地面についていない円周を赤でなく黒、ついた分（角度 2πt）を赤
  const th0 = Math.PI / 2; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, r * U, 0, 7); ctx.stroke();
  if (t > 0) { ctx.strokeStyle = COLORS.red; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, r * U, th0, th0 + 2 * Math.PI * t); ctx.stroke(); }
  const mx = cx + r * U * Math.cos(th0 + 2 * Math.PI * t), my = cy + r * U * Math.sin(th0 + 2 * Math.PI * t); ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.arc(mx, my, 5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx - r * U * Math.cos(2 * Math.PI * t), cy - r * U * Math.sin(2 * Math.PI * t)); ctx.lineTo(cx + r * U * Math.cos(2 * Math.PI * t), cy + r * U * Math.sin(2 * Math.PI * t)); ctx.stroke();
  if (state.poly) { ctx.strokeStyle = '#2e9e5b'; ctx.lineWidth = 1.5; ctx.beginPath(); for (let k = 0; k <= 6; k++) { const a = (k * Math.PI) / 3; k ? ctx.lineTo(cx + r * U * Math.cos(a), cy + r * U * Math.sin(a)) : ctx.moveTo(cx + r * U, cy); } ctx.stroke(); ctx.strokeStyle = '#7c4db8'; ctx.strokeRect(cx - r * U, cy - r * U, d * U, d * U); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { d } = state, C = Math.PI * d;
  $('dR').value = d; $('dV').textContent = f2(d); $('dR').disabled = lesson.lock || state.playing; $('polyChk').checked = state.poly; $('goBtn').textContent = state.playing ? '❚❚ とめる' : '▶ ころがす';
  $('calc').innerHTML = `直径 ${f2(d)} cm の円<br>円周：<b></b><br>円周 ÷ 直径：<span></span>${state.poly ? `<br>正六角形のまわり ${f2(3 * d)} cm ＜ 円周 ＜ 正方形のまわり ${f2(4 * d)} cm` : ''}`;
  hideable($('calc').querySelector('b'), `${f2(C)} cm（直径 × 3.14 ＝ ${f2(d * 3.14)} cm）`, hidden && state.t < 1); hideable($('calc').querySelector('span'), `${f2(C)} ÷ ${f2(d)} ＝ 3.14…`, hidden);
  $('tbl').innerHTML = state.rec.length ? `<tr><th>直径</th><th>円周</th><th>円周 ÷ 直径</th></tr>${state.rec.map((x) => `<tr><td>${f2(x)} cm</td><td>${f2(Math.PI * x)} cm</td><td>${hidden ? '？' : (Math.PI).toFixed(2)}</td></tr>`).join('')}` : '';
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.t = Math.min(1, state.t + dt * 0.3); if (state.t >= 1) state.playing = false; update(); } requestAnimationFrame(loop); }
slider('dR', 'd', state, () => { state.t = 0; update(); }, (v) => Math.round(v * 10) / 10);
$('goBtn').addEventListener('click', () => { if (state.t >= 1) state.t = 0; state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { state.t = 0; state.playing = false; update(); });
$('polyChk').addEventListener('change', (e) => { state.poly = e.target.checked; update(); });
$('recBtn').addEventListener('click', () => { if (!state.rec.includes(state.d)) state.rec.push(state.d); state.rec.sort((a, b) => a - b); update(); });
$('clrBtn').addEventListener('click', () => { state.rec = []; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('circumference', (v, { entered }) => {
  if (entered) { if (num(v.d) !== null) state.d = Math.max(1, Math.min(10, num(v.d))); if (v.poly !== undefined && v.poly !== null) state.poly = !!v.poly; state.t = 0; state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
