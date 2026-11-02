'use strict';

/*
 * 天気の変化と雲（小5 理科 天気の変化）
 * 雲のこさ ＝ 雲のかたまり（ガウス分布）の重ね合わせ。かたまりは 1 日に経度 9°（約 800 km）東へ、少し北へ動く。
 * こさ 0.35 未満：晴れ、0.35〜0.7：くもり、0.7 以上：雨。日本の形は、おおまかな点を結んでかいている。
 */

const { hideable, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const cv = $('scene');
const fit = () => { const c = cv.getContext('2d'), r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, r.width, r.height); return [c, r.width, r.height]; };
const LON0 = 122, LON1 = 148, LAT0 = 27, LAT1 = 47;
const LAND = [
  [[130.9, 34.0], [131.5, 34.6], [132.5, 35.4], [133.5, 35.5], [135.2, 35.7], [136.0, 36.3], [136.9, 37.3], [137.4, 36.8], [138.6, 37.9], [139.5, 38.6], [139.9, 39.9], [140.0, 40.6], [140.9, 41.5], [141.5, 40.5], [142.0, 39.5], [141.5, 38.3], [141.0, 37.5], [140.7, 36.2], [140.9, 35.7], [139.8, 35.0], [139.0, 34.7], [138.2, 34.6], [136.9, 34.3], [136.0, 33.5], [135.2, 33.9], [135.0, 34.6], [134.2, 34.7], [133.0, 34.4], [132.0, 33.9]],
  [[129.8, 33.4], [130.9, 33.9], [131.9, 33.1], [131.5, 31.4], [130.7, 31.0], [130.2, 31.4], [130.4, 32.6], [129.8, 32.8]],
  [[132.4, 33.4], [133.1, 34.0], [134.0, 34.3], [134.7, 34.1], [134.6, 33.6], [134.0, 33.3], [133.0, 32.8], [132.5, 32.9]],
  [[140.0, 41.5], [139.9, 42.6], [141.3, 43.3], [141.7, 45.4], [142.9, 44.7], [144.3, 44.0], [145.3, 43.4], [145.5, 43.2], [143.3, 42.0], [141.6, 42.6], [141.0, 41.8]],
];
const CITIES = [['福岡', 130.4, 33.6], ['大阪', 135.5, 34.7], ['東京', 139.7, 35.7], ['札幌', 141.35, 43.06]];
// 雲のかたまり [経度, 緯度, 大きさ(°), こさ]（時間 0 のとき）
const SC = {
  front: [[123, 36, 3.2, 1.1], [121, 33, 3, 1.1], [119, 30, 3, 1], [125, 39, 2.6, 0.8], [117, 34, 2.5, 0.7], [112, 33, 3, 1.0], [110, 37, 2.5, 0.8]],
  patch: [[124, 35, 1.8, 0.9], [118, 37, 1.6, 0.8], [113, 34, 1.8, 0.9], [108, 36, 1.6, 0.8], [131, 41, 1.5, 0.6], [102, 35, 1.8, 0.9]],
  high: [[146, 42, 2, 0.6], [100, 36, 2, 0.6], [128, 28, 1.2, 0.4]],
};
const state = { t: 0, sc: 'front', view: 'cloud', play: false, guess: null };
const lesson = { answer: 'show', lock: false };
const hidden = () => lesson.answer !== 'show' && !state.guess;
function density(lon, lat, t) {
  let d = 0; for (const [x, y, s, a] of SC[state.sc]) { const cx = x + 9 * t, cy = y + 0.8 * t, r2 = ((lon - cx) ** 2) / (s * 1.6) ** 2 + ((lat - cy) ** 2) / (s ** 2); d += a * Math.exp(-r2); }
  return d;
}
const wx = (d) => (d >= 0.7 ? 'rain' : d >= 0.35 ? 'cloud' : 'sun');
const WX = { sun: '☀ 晴れ', cloud: '☁ くもり', rain: '☂ 雨' };
const tokyo = (t) => wx(density(139.7, 35.7, t));
const label = (t) => { const d = Math.floor(t + 1e-9), h = Math.round((t - d) * 24); return `${d + 1} 日目 ${h} 時`; };

function draw() {
  const [c, W, H] = fit(), X = (lon) => ((lon - LON0) / (LON1 - LON0)) * W, Y = (lat) => H - ((lat - LAT0) / (LAT1 - LAT0)) * H;
  c.fillStyle = state.view === 'cloud' ? '#1b2333' : '#dfeaf3'; c.fillRect(0, 0, W, H);
  c.fillStyle = state.view === 'cloud' ? '#3d4a3a' : '#f4f1e4'; c.strokeStyle = state.view === 'cloud' ? '#6b7a68' : '#9aa5b1'; c.lineWidth = 1;
  LAND.forEach((poly) => { c.beginPath(); poly.forEach(([lon, lat], i) => (i ? c.lineTo(X(lon), Y(lat)) : c.moveTo(X(lon), Y(lat)))); c.closePath(); c.fill(); c.stroke(); });
  // 雲・雨
  const step = 6;
  for (let px = 0; px < W; px += step) for (let py = 0; py < H; py += step) {
    const lon = LON0 + (px / W) * (LON1 - LON0), lat = LAT0 + ((H - py) / H) * (LAT1 - LAT0), d = density(lon, lat, state.t);
    if (state.view === 'cloud') { if (d > 0.12) { c.fillStyle = `rgba(255,255,255,${Math.min(0.92, d * 0.9)})`; c.fillRect(px, py, step, step); } }
    else if (d >= 0.7) { c.fillStyle = d > 1 ? 'rgba(31,90,209,0.75)' : 'rgba(60,170,90,0.6)'; c.fillRect(px, py, step, step); }
  }
  // 都市
  CITIES.forEach(([n, lon, lat]) => { const x = X(lon), y = Y(lat); c.fillStyle = COLORS.red; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); c.fillStyle = state.view === 'cloud' ? '#ffd27a' : COLORS.ink; c.font = `700 12px ${FONT}`; c.textAlign = 'left'; c.fillText(n, x + 6, y + 4); });
  c.fillStyle = state.view === 'cloud' ? '#e8eef7' : COLORS.ink; c.font = `700 14px ${FONT}`; c.textAlign = 'left'; c.fillText(label(state.t), 8, 20);
  c.font = `12px ${FONT}`; c.textAlign = 'right'; c.fillText('西 ← → 東', W - 8, 20);
}
const redraw = redrawer(draw);

function update() {
  document.querySelectorAll('#viewSeg button').forEach((b) => b.classList.toggle('active', b.dataset.v === state.view));
  $('scSel').value = state.sc; $('scSel').disabled = lesson.lock; $('tR').disabled = lesson.lock;
  $('tR').value = state.t; $('tV').textContent = label(state.t); $('playBtn').textContent = state.play ? '⏸ 止める' : '▶ 時間を進める'; $('playBtn').disabled = lesson.lock;
  const key = tokyo(Math.min(5, state.t + 1));
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === key ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === key ? 'ok' : 'ng') : ''}`;
  $('calc').innerHTML = `今の天気：${CITIES.map(([n, lon, lat]) => `${n} ${WX[wx(density(lon, lat, state.t))]}`).join('、')}<br>1 日後の東京：<b></b>`;
  hideable($('calc').querySelector('b'), WX[key], hidden());
  redraw();
}
let last = performance.now();
function tick(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.play) { state.t = Math.min(4, state.t + dt * 0.4); if (state.t >= 4) state.play = false; update(); } requestAnimationFrame(tick); }
requestAnimationFrame(tick);
document.querySelectorAll('#viewSeg button').forEach((b) => b.addEventListener('click', () => { state.view = b.dataset.v; update(); }));
$('scSel').addEventListener('change', (e) => { state.sc = e.target.value; state.guess = null; update(); });
$('tR').addEventListener('input', (e) => { state.t = Number(e.target.value); state.guess = null; update(); });
$('playBtn').addEventListener('click', () => { state.play = !state.play; if (state.play && state.t >= 4) state.t = 0; state.guess = null; update(); });
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('weather-elem', (v, { entered }) => {
  if (entered) {
    if (SC[v.scene]) state.sc = v.scene;
    if (num(v.day) !== null) state.t = Math.max(0, Math.min(4, num(v.day)));
    if (['cloud', 'rain'].includes(v.view)) state.view = v.view;
    state.play = false; state.guess = null;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
