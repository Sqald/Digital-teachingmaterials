'use strict';

/*
 * 月と星の動き（小4 理科 月と星）
 * 北緯 35° の空。時刻 t（太陽の時刻）での高さと方位を計算する。
 *   月：赤緯 0° とし、南中する時刻を 三日月 15 時・上弦 18 時・満月 24 時・下弦 6 時 とする（時角 ＝ 15°(t − 南中時刻)）。
 *   星：赤経・赤緯から。恒星時 ＝ t ＋ 12 ＋ 2 ×（月 − 3.7）時（春分のころの真夜中に 12 時）。
 * 見る方位を中心に左右 70° を横にならべてかく（地平線が下）。月の光っている側は太陽の方を向ける。
 */

const { hideable, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const cv = $('scene');
const fit = () => { const c = cv.getContext('2d'), r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, r.width, r.height); return [c, r.width, r.height]; };
const RAD = Math.PI / 180, PHI = 35 * RAD, FOV = 70;
const MOON = { crescent: ['三日月', 15, 0.18], first: ['半月（上弦の月）', 18, 0.5], full: ['満月', 24, 1], last: ['半月（下弦の月）', 30, 0.5] };
// [名前, 月, 星の [名前, 赤経(時), 赤緯(°), 明るさ], 線]
const SETS = {
  summer: ['夏の大三角', 8.5, [['ベガ', 18.62, 38.78, 3], ['デネブ', 20.69, 45.28, 2.6], ['アルタイル', 19.85, 8.87, 2.8]], [[0, 1], [1, 2], [2, 0]]],
  orion: ['オリオン座', 1.5, [['ベテルギウス', 5.92, 7.41, 3], ['ベラトリックス', 5.42, 6.35, 2], ['', 5.53, -0.3, 1.8], ['', 5.6, -1.2, 1.8], ['', 5.68, -1.94, 1.8], ['サイフ', 5.8, -9.67, 1.8], ['リゲル', 5.24, -8.2, 3]], [[0, 1], [0, 4], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6]]],
  north: ['北の空', 10.5, [['北極星', 2.53, 89.26, 2.4], ['', 11.06, 61.75, 2], ['', 11.03, 56.38, 2], ['', 11.9, 53.69, 2], ['', 12.26, 57.03, 1.8], ['', 12.9, 55.96, 2], ['', 13.4, 54.93, 2], ['', 13.79, 49.31, 2], ['', 0.15, 59.15, 2], ['', 0.68, 56.54, 2], ['', 0.95, 60.72, 2], ['', 1.43, 60.24, 2], ['', 1.91, 63.67, 2]], [[1, 2], [2, 3], [3, 4], [4, 1], [4, 5], [5, 6], [6, 7], [8, 9], [9, 10], [10, 11], [11, 12]]],
};
const state = { obj: 'moon', dir: 180, t: 20, moon: 'full', set: 'summer', trail: false, marks: [], marking: false, play: false, t0: 20, revealed: false };
const lesson = { answer: 'show', lock: false };
const hidden = () => lesson.answer !== 'show' && !state.revealed;

function altaz(Hdeg, decDeg) {
  const h = Hdeg * RAD, d = decDeg * RAD;
  const E = -Math.cos(d) * Math.sin(h), N = Math.cos(PHI) * Math.sin(d) - Math.sin(PHI) * Math.cos(d) * Math.cos(h), U = Math.sin(PHI) * Math.sin(d) + Math.cos(PHI) * Math.cos(d) * Math.cos(h);
  return { alt: Math.asin(Math.max(-1, Math.min(1, U))) / RAD, az: ((Math.atan2(E, N) / RAD) + 360) % 360 };
}
const lst = (t) => t + 12 + 2 * (SETS[state.set][1] - 3.7);
const moonPos = (t) => altaz(15 * (t - MOON[state.moon][1]), 0);
const sunPos = (t) => altaz(15 * (t - 12), 0);
const starPos = (t, s) => altaz(15 * (lst(t) - s[1]), s[2]);
const dirName = (az) => ['北', '北東', '東', '南東', '南', '南西', '西', '北西'][Math.round(az / 45) % 8];
const clock = (t) => { const h = Math.floor(t), m = Math.round((t - h) * 60); return `${h % 24}:${String(m).padStart(2, '0')}`; };

let geom = null;
function proj(p, W, H) { let d = p.az - state.dir; d = ((d + 540) % 360) - 180; return [W / 2 + (d / FOV) * (W / 2), H * 0.86 - (p.alt / 90) * H * 0.82, Math.abs(d) <= FOV + 10]; }
function moonShape(c, x, y, r, k, ang) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.fillStyle = '#3d4657'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
  c.fillStyle = '#fff6c8'; c.beginPath(); c.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); c.ellipse(0, 0, Math.abs(1 - 2 * k) * r, r, 0, Math.PI / 2, -Math.PI / 2, k < 0.5); c.fill();
  c.restore();
}
function drawObj(c, W, H, t, alpha) {
  c.globalAlpha = alpha;
  if (state.obj === 'moon') {
    const p = moonPos(t), [x, y, vis] = proj(p, W, H); if (!vis || p.alt < -3) { c.globalAlpha = 1; return; }
    const s = proj(sunPos(t), W, H), ang = Math.atan2(s[1] - y, s[0] - x);
    moonShape(c, x, y, 16, MOON[state.moon][2], ang);
  } else {
    const st = SETS[state.set], pts = st[2].map((s) => proj(starPos(t, s), W, H));
    c.strokeStyle = 'rgba(160,190,255,0.6)'; c.lineWidth = 1.2; st[3].forEach(([a, b]) => { if (!pts[a][2] || !pts[b][2]) return; c.beginPath(); c.moveTo(pts[a][0], pts[a][1]); c.lineTo(pts[b][0], pts[b][1]); c.stroke(); });
    st[2].forEach((s, i) => { const [x, y, vis] = pts[i]; if (!vis) return; c.fillStyle = '#fffbe6'; c.beginPath(); c.arc(x, y, s[3], 0, 7); c.fill(); if (s[0] && alpha > 0.9) { c.fillStyle = '#c9d6ea'; c.font = `11px ${FONT}`; c.textAlign = 'left'; c.fillText(s[0], x + 5, y - 4); } });
  }
  c.globalAlpha = 1;
}
function draw() {
  const [c, W, H] = fit(), hz = H * 0.86;
  const g = c.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, '#0b1430'); g.addColorStop(1, '#23345e'); c.fillStyle = g; c.fillRect(0, 0, W, hz);
  c.fillStyle = '#1d2a1c'; c.fillRect(0, hz, W, H - hz);
  // 方位と高さの目もり
  c.fillStyle = '#e8eef7'; c.font = `700 14px ${FONT}`; c.textAlign = 'center';
  for (let a = 0; a < 360; a += 45) { const [x, , vis] = proj({ az: a, alt: 0 }, W, H); if (vis) c.fillText(dirName(a), x, hz + 18); }
  c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 1; [30, 60].forEach((a) => { const y = hz - (a / 90) * H * 0.82; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); c.fillStyle = 'rgba(255,255,255,0.4)'; c.font = `10px ${FONT}`; c.textAlign = 'left'; c.fillText(`高さ ${a}°`, 4, y - 3); });
  if (state.trail && !hidden()) for (let t = 15; t <= 30; t++) drawObj(c, W, H, t, 0.25);
  if (lesson.answer !== 'show') drawObj(c, W, H, state.t0, 0.35);
  if (!hidden()) drawObj(c, W, H, state.t, 1);
  c.strokeStyle = COLORS.warm; c.lineWidth = 3; state.marks.forEach(([u, v]) => { const x = u * W, y = v * H; c.beginPath(); c.moveTo(x - 7, y - 7); c.lineTo(x + 7, y + 7); c.moveTo(x + 7, y - 7); c.lineTo(x - 7, y + 7); c.stroke(); });
  c.fillStyle = '#e8eef7'; c.font = `700 15px ${FONT}`; c.textAlign = 'right'; c.fillText(clock(state.t), W - 10, 22);
  if (hidden()) { c.fillStyle = '#ffd27a'; c.font = `13px ${FONT}`; c.textAlign = 'left'; c.fillText(`うすい形：${clock(state.t0)} の位置。今はどこ？（印をつけてから「今の位置を見る」）`, 8, 18); }
}
const redraw = redrawer(draw);

function update() {
  document.querySelectorAll('#objSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.o === state.obj); b.disabled = lesson.lock && b.dataset.o !== state.obj; });
  document.querySelectorAll('#dirSeg button').forEach((b) => b.classList.toggle('active', Number(b.dataset.d) === state.dir));
  $('tR').value = state.t; $('tV').textContent = clock(state.t);
  $('moonSel').hidden = state.obj !== 'moon'; $('starSel').hidden = state.obj !== 'star'; $('moonSel').value = state.moon; $('starSel').value = state.set; $('moonSel').disabled = $('starSel').disabled = lesson.lock;
  $('trailChk').checked = state.trail; $('markBtn').setAttribute('aria-pressed', String(state.marking)); $('revealBtn').hidden = lesson.answer === 'show';
  $('playBtn').textContent = state.play ? '⏸ 止める' : '▶ 時間を進める';
  let txt;
  if (state.obj === 'moon') { const p = moonPos(state.t); txt = p.alt < 0 ? `${MOON[state.moon][0]}はしずんでいる（地平線の下）` : `${MOON[state.moon][0]}：${dirName(p.az)}の空、高さ ${fmt(p.alt, 0)}°`; }
  else { const st = SETS[state.set], s = st[2].find((x) => x[0]) || st[2][0], p = starPos(state.t, s); txt = p.alt < 0 ? `${s[0]}はしずんでいる` : `${s[0]}：${dirName(p.az)}の空、高さ ${fmt(p.alt, 0)}°`; }
  $('calc').innerHTML = `${clock(state.t)}　<b></b>`; hideable($('calc').querySelector('b'), txt, hidden()); $('calc').querySelector('b').style.fontSize = '1rem';
  redraw();
}
let last = performance.now();
function tick(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.play) { state.t += dt * 1.5; if (state.t >= 30) { state.t = 30; state.play = false; } update(); } requestAnimationFrame(tick); }
requestAnimationFrame(tick);
const setT = (t) => { if (Math.abs(t - state.t) > 1e-6) state.revealed = false; state.t = t; };
document.querySelectorAll('#objSeg button').forEach((b) => b.addEventListener('click', () => { state.obj = b.dataset.o; if (state.obj === 'star' && state.set === 'north') state.dir = 0; update(); }));
document.querySelectorAll('#dirSeg button').forEach((b) => b.addEventListener('click', () => { state.dir = Number(b.dataset.d); update(); }));
$('tR').addEventListener('input', (e) => { setT(Number(e.target.value)); update(); });
$('moonSel').addEventListener('change', (e) => { state.moon = e.target.value; update(); });
$('starSel').addEventListener('change', (e) => { state.set = e.target.value; state.dir = state.set === 'north' ? 0 : state.set === 'orion' ? 180 : 180; update(); });
$('trailChk').addEventListener('change', (e) => { state.trail = e.target.checked; update(); });
$('playBtn').addEventListener('click', () => { state.play = !state.play; if (state.play) { state.revealed = false; if (state.t >= 30) state.t = 15; } update(); });
$('markBtn').addEventListener('click', () => { state.marking = !state.marking; update(); });
$('clearBtn').addEventListener('click', () => { state.marks = []; update(); });
$('revealBtn').addEventListener('click', () => { state.revealed = true; update(); });
cv.addEventListener('pointerdown', (e) => { if (!state.marking) return; const r = cv.getBoundingClientRect(); state.marks.push([(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]); state.marking = false; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('moon-stars-elem', (v, { entered }) => {
  if (entered) {
    if (['moon', 'star'].includes(v.obj)) state.obj = v.obj;
    if (MOON[v.moon]) state.moon = v.moon;
    if (SETS[v.set]) state.set = v.set;
    const d = { east: 90, south: 180, west: 270, north: 0 }[v.dir]; if (d !== undefined) state.dir = d;
    if (num(v.time) !== null) state.t = Math.max(15, Math.min(30, num(v.time)));
    if (typeof v.trail === 'boolean') state.trail = v.trail;
    state.t0 = state.t; state.revealed = false; state.play = false; state.marks = []; state.marking = v.mark === 'start';
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
