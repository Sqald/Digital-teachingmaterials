'use strict';

/*
 * 太陽とかげの動き（小3 理科 太陽と地面の様子）
 * 北緯 35° の場所で、時刻 t（時）の太陽の向きを計算する（時角 h ＝ 15°(t − 12)、赤緯 δ は季節で 0°・±23.4°）。
 *   東 ＝ −cosδ sin h、北 ＝ cosφ sinδ − sinφ cosδ cos h、上 ＝ sinφ sinδ + cosφ cosδ cos h
 * かげの先は 棒の高さ × (−東, −北) ÷ 上。時刻は太陽の時刻（南中が 12 時）として単純化している。
 */

const { hideable, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const fit = (cv) => { const c = cv.getContext('2d'), r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, r.width, r.height); return [c, r.width, r.height]; };
const RAD = Math.PI / 180, PHI = 35 * RAD;
const DEC = { eq: 0, sum: 23.4, win: -23.4 };
const state = { t: 9, season: 'eq', h: 100, trail: false, guess: null };
const lesson = { answer: 'show', lock: false };

function sun(t) {
  const h = 15 * (t - 12) * RAD, d = DEC[state.season] * RAD;
  return { E: -Math.cos(d) * Math.sin(h), N: Math.cos(PHI) * Math.sin(d) - Math.sin(PHI) * Math.cos(d) * Math.cos(h), U: Math.sin(PHI) * Math.sin(d) + Math.cos(PHI) * Math.cos(d) * Math.cos(h) };
}
const altOf = (s) => Math.asin(Math.max(-1, Math.min(1, s.U))) / RAD;
// 南から西まわりの方位（°）：東 −90、南 0、西 ＋90
const azOf = (s) => Math.atan2(-s.E, -s.N) / RAD;
const dirName = (deg) => ['北', '北東', '東', '南東', '南', '南西', '西', '北西'][((Math.round(deg / 45) % 8) + 8) % 8];
// 北から東まわりの方位（°）
const bearing = (e, n) => ((Math.atan2(e, n) / RAD) + 360) % 360;
function shadowKey(s) { const b = bearing(-s.E, -s.N); if (b > 135 && b < 225) return 'S'; if (b >= 25 && b <= 135) return 'E'; if (b >= 225 && b <= 335) return 'W'; return 'N'; }
const hidden = () => lesson.answer !== 'show' && !state.guess;

function drawSky() {
  const [c, W, H] = fit($('sky')), hy = H * 0.78, cx = W / 2, sx = (W * 0.46) / 130, sy = (hy - 20) / 90;
  c.fillStyle = '#e8f3fc'; c.fillRect(0, 0, W, hy); c.fillStyle = '#d9ceb5'; c.fillRect(0, hy, W, H - hy);
  c.strokeStyle = COLORS.ink; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, hy); c.lineTo(W, hy); c.stroke();
  c.fillStyle = COLORS.ink; c.font = `700 14px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'top';
  [['東', -90], ['南東', -45], ['南', 0], ['南西', 45], ['西', 90]].forEach(([n, a]) => { c.fillText(n, cx + a * sx, hy + 8); c.beginPath(); c.moveTo(cx + a * sx, hy); c.lineTo(cx + a * sx, hy + 5); c.stroke(); });
  // 1 日の通り道
  c.strokeStyle = 'rgba(226,112,58,0.5)'; c.setLineDash([5, 4]); c.lineWidth = 2; c.beginPath(); let pen = false;
  for (let t = 3; t <= 21; t += 0.05) { const s = sun(t); if (s.U < 0) { pen = false; continue; } const x = cx + azOf(s) * sx, y = hy - altOf(s) * sy; if (pen) c.lineTo(x, y); else c.moveTo(x, y); pen = true; }
  c.stroke(); c.setLineDash([]);
  c.font = `11px ${FONT}`; c.fillStyle = COLORS.soft; c.textBaseline = 'bottom';
  for (let t = 6; t <= 18; t += 3) { const s = sun(t); if (s.U > 0.02) c.fillText(`${t}時`, cx + azOf(s) * sx, hy - altOf(s) * sy - 8); }
  const s = sun(state.t);
  if (s.U > 0) { const x = cx + azOf(s) * sx, y = hy - altOf(s) * sy; c.fillStyle = '#f2b51d'; c.strokeStyle = '#e2703a'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 12, 0, 7); c.fill(); c.stroke(); }
  else { c.fillStyle = COLORS.soft; c.font = `700 14px ${FONT}`; c.textBaseline = 'middle'; c.fillText('太陽はしずんでいる（または まだ出ていない）', cx, hy / 2); }
}

function drawGround() {
  const [c, W, H] = fit($('ground')), cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.44, scale = R / 400; // 400 cm を半径に
  c.fillStyle = '#efe6cf'; c.fillRect(0, 0, W, H);
  c.strokeStyle = '#d0c5a8'; c.lineWidth = 1; for (let r = 100; r <= 400; r += 100) { c.beginPath(); c.arc(cx, cy, r * scale, 0, 7); c.stroke(); }
  c.fillStyle = COLORS.soft; c.font = `10px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'bottom'; for (let r = 100; r <= 300; r += 100) c.fillText(`${r / 100} m`, cx + r * scale * 0.71 + 2, cy - r * scale * 0.71);
  c.fillStyle = COLORS.ink; c.font = `700 15px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('北', cx, 12); c.fillText('南', cx, H - 12); c.fillText('東', W - 12, cy); c.fillText('西', 12, cy);
  const tip = (s) => [-(s.E / s.U) * state.h, -(s.N / s.U) * state.h];
  if (state.trail && !hidden()) {
    for (let t = 6; t <= 18; t++) { const s = sun(t); if (s.U < 0.05) continue; const [e, n] = tip(s), L = Math.hypot(e, n), k = L > 420 ? 420 / L : 1; c.strokeStyle = 'rgba(31,41,51,0.25)'; c.lineWidth = 3; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + e * k * scale, cy - n * k * scale); c.stroke(); if (k === 1) { c.fillStyle = COLORS.main; c.beginPath(); c.arc(cx + e * scale, cy - n * scale, 3.5, 0, 7); c.fill(); c.font = `10px ${FONT}`; c.fillText(`${t}`, cx + e * scale, cy - n * scale - 9); } }
  }
  const s = sun(state.t);
  if (s.U > 0.01) {
    if (hidden()) { c.fillStyle = COLORS.soft; c.font = `700 14px ${FONT}`; c.fillText('かげは どちら？（予想すると見える）', cx, H * 0.86); }
    else { const [e, n] = tip(s), L = Math.hypot(e, n), k = L > 440 ? 440 / L : 1; c.strokeStyle = 'rgba(31,41,51,0.75)'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + e * k * scale, cy - n * k * scale); c.stroke(); c.lineCap = 'butt'; }
    // 太陽のある向き
    const b = Math.atan2(s.E, s.N); c.strokeStyle = '#e2703a'; c.fillStyle = '#e2703a'; c.lineWidth = 2; const ax = cx + Math.sin(b) * R * 0.95, ay = cy - Math.cos(b) * R * 0.95; c.beginPath(); c.arc(ax, ay, 7, 0, 7); c.fill(); c.font = `11px ${FONT}`; c.fillText('太陽の向き', ax, ay + (ay > cy ? -14 : 14));
  }
  c.fillStyle = '#7a5a2b'; c.beginPath(); c.arc(cx, cy, 6, 0, 7); c.fill();
}
const redraw = redrawer(() => { drawSky(); drawGround(); });

function update() {
  const s = sun(state.t), up = s.U > 0.01, alt = altOf(s), key = shadowKey(s);
  $('tR').value = state.t; const hh = Math.floor(state.t), mm = Math.round((state.t - hh) * 60); $('tV').textContent = `${hh}:${String(mm).padStart(2, '0')}`;
  $('hR').value = state.h; $('hV').textContent = `${fmt(state.h, 0)} cm`;
  $('seasonSel').value = state.season; $('trailChk').checked = state.trail;
  $('tR').disabled = $('seasonSel').disabled = lesson.lock;
  document.querySelectorAll('#guess button').forEach((b) => { b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)); b.disabled = !up; });
  $('guessRes').textContent = state.guess ? (state.guess === key ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === key ? 'ok' : 'ng') : ''}`;
  if (!up) { $('calc').innerHTML = '太陽が出ていないので、かげはできない。'; redraw(); return; }
  const L = state.h / Math.tan(alt * RAD), sb = bearing(-s.E, -s.N);
  $('calc').innerHTML = `太陽：<b></b><br>かげ：<span></span><br>かげの長さ：<i></i>`;
  $('calc').querySelector('b').textContent = `${dirName(bearing(s.E, s.N))}の空、高さ ${fmt(alt, 1)}°`;
  hideable($('calc').querySelector('span'), `${dirName(sb)}の向き（太陽と反対）`, hidden());
  hideable($('calc').querySelector('i'), `${fmt(state.h, 0)} ÷ tan ${fmt(alt, 1)}° ≒ ${fmt(L, 0)} cm（棒の ${fmt(L / state.h, 2)} 倍）`, hidden());
  redraw();
}
let playing = false, last = 0;
function tick(now) { if (!playing) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; state.t += dt * 1.2; if (state.t >= 18) { state.t = 18; playing = false; $('playBtn').textContent = '▶ 時間を進める'; } update(); if (playing) requestAnimationFrame(tick); }
$('playBtn').addEventListener('click', () => { playing = !playing; $('playBtn').textContent = playing ? '⏸ 止める' : '▶ 時間を進める'; if (playing) { if (state.t >= 18) state.t = 6; last = performance.now(); requestAnimationFrame(tick); } });
$('tR').addEventListener('input', (e) => { const t = Number(e.target.value); if (shadowKey(sun(t)) !== shadowKey(sun(state.t))) state.guess = null; state.t = t; update(); });
$('hR').addEventListener('input', (e) => { state.h = Number(e.target.value); update(); });
$('seasonSel').addEventListener('change', (e) => { state.season = e.target.value; update(); });
$('trailChk').addEventListener('change', (e) => { state.trail = e.target.checked; update(); });
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('shadow-sun', (v, { entered }) => {
  if (entered) {
    if (num(v.time) !== null) state.t = Math.max(6, Math.min(18, num(v.time)));
    if (DEC[v.season] !== undefined) state.season = v.season;
    if (typeof v.trail === 'boolean') state.trail = v.trail;
    state.guess = null;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
