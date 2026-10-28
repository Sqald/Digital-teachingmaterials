'use strict';

/*
 * 時計と時刻・時間（算数 小2〜小3）
 * 時刻 t は 0 時から何分（0〜1439）。ながいはりをドラッグすると、まわった角度だけ時刻が進む・もどる（5 分ごとに止まる）。
 * 「何分後」の時刻をかげのはりで示し、すすめるとアニメーションで動く。
 */

const { hideable, COLORS, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { t: 480, d: 30, anim: 0, playing: false };
const lesson = { answer: 'show', lock: false };
const fmtT = (m) => { m = ((Math.round(m) % 1440) + 1440) % 1440; const h = Math.floor(m / 60), mi = m % 60; return `${h < 12 ? '午前' : '午後'} ${h % 12} 時 ${mi} 分`; };
const fmtD = (m) => (m >= 60 ? `${Math.floor(m / 60)} 時間${m % 60 ? ` ${m % 60} 分` : ''}` : `${m} 分`);
const cv = $('plane'), ctx = cv.getContext('2d');
let geo = null;
function hand(cx, cy, ang, len, w, col) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + len * Math.sin(ang), cy - len * Math.cos(ang)); ctx.stroke(); }
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.44; geo = { cx, cy, R }; ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); ctx.stroke();
  for (let i = 0; i < 60; i++) { const a = (i * Math.PI) / 30, l = i % 5 ? 6 : 14; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = i % 5 ? 1.5 : 3; ctx.beginPath(); ctx.moveTo(cx + (R - 4) * Math.sin(a), cy - (R - 4) * Math.cos(a)); ctx.lineTo(cx + (R - 4 - l) * Math.sin(a), cy - (R - 4 - l) * Math.cos(a)); ctx.stroke(); }
  ctx.fillStyle = '#1f2933'; ctx.font = `700 ${Math.round(R * 0.15)}px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; for (let n = 1; n <= 12; n++) { const a = (n * Math.PI) / 6; ctx.fillText(n, cx + R * 0.76 * Math.sin(a), cy - R * 0.76 * Math.cos(a)); } ctx.textBaseline = 'alphabetic';
  const t = state.t + state.anim, ma = (((t % 60) + 60) % 60) * (Math.PI / 30), ha = (((t / 60) % 12) + 12) % 12 * (Math.PI / 6);
  if (state.d > 0 && state.anim === 0 && !hidden) { const t2 = state.t + state.d; hand(cx, cy, ((t2 % 60) * Math.PI) / 30, R * 0.8, 4, 'rgba(31,122,209,0.3)'); hand(cx, cy, (((t2 / 60) % 12) * Math.PI) / 6, R * 0.5, 7, 'rgba(31,122,209,0.3)'); }
  if (state.anim > 0) { ctx.fillStyle = 'rgba(232,184,48,0.25)'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R * 0.85, -Math.PI / 2 + ((state.t % 60) * Math.PI) / 30, -Math.PI / 2 + ((state.t % 60) * Math.PI) / 30 + (state.anim * Math.PI) / 30); ctx.closePath(); ctx.fill(); }
  hand(cx, cy, ha, R * 0.5, 8, '#1f2933'); hand(cx, cy, ma, R * 0.8, 5, COLORS.red);
  ctx.fillStyle = '#1f2933'; ctx.beginPath(); ctx.arc(cx, cy, 7, 0, 7); ctx.fill();
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show';
  $('tR').value = state.t; $('tV').textContent = `${Math.floor(state.t / 60)}:${String(state.t % 60).padStart(2, '0')}`; $('dR').value = state.d; $('dV').textContent = fmtD(state.d);
  $('goBtn').textContent = state.playing ? '❚❚ とめる' : '▶ 時間をすすめる';
  $('calc').innerHTML = `いまの時刻：<b></b><br>${fmtD(state.d)} 後の時刻：<span></span><br>${fmtD(state.d)} 前の時刻：<i></i>`;
  hideable($('calc').querySelector('b'), fmtT(state.t), hidden); hideable($('calc').querySelector('span'), fmtT(state.t + state.d), hidden); hideable($('calc').querySelector('i'), fmtT(state.t - state.d), hidden);
  redraw();
}
let drag = null, last = 0;
cv.addEventListener('pointerdown', (e) => { if (!geo || lesson.lock) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left - geo.cx, y = e.clientY - r.top - geo.cy; if (Math.hypot(x, y) > geo.R) return; drag = Math.atan2(x, -y); cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', (e) => { if (drag === null) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left - geo.cx, y = e.clientY - r.top - geo.cy, a = Math.atan2(x, -y); let da = a - drag; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; const dm = (da * 30) / Math.PI; if (Math.abs(dm) >= 1) { state.t = (((state.t + Math.round(dm)) % 1440) + 1440) % 1440; drag = a; update(); } });
const end = () => { if (drag !== null) { state.t = Math.round(state.t / 5) * 5 % 1440; drag = null; update(); } };
cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.anim = Math.min(state.d, state.anim + dt * Math.max(10, state.d / 2.5)); if (state.anim >= state.d) { state.t = (state.t + state.d) % 1440; state.anim = 0; state.playing = false; } update(); } requestAnimationFrame(loop); }
$('tR').addEventListener('input', (e) => { state.t = Math.round(Number(e.target.value)); update(); });
$('dR').addEventListener('input', (e) => { state.d = Math.round(Number(e.target.value)); update(); });
$('goBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
$('backBtn').addEventListener('click', () => { state.t = (((state.t - state.d) % 1440) + 1440) % 1440; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('clock-time', (v, { entered }) => {
  if (entered) { const t = Number(v.time); if (v.time !== null && v.time !== '' && v.time !== undefined && Number.isFinite(t)) state.t = Math.round(t) % 1440; const d = Number(v.after); if (v.after !== null && v.after !== '' && v.after !== undefined && Number.isFinite(d)) state.d = Math.round(d); state.anim = 0; state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
