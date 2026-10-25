'use strict';

/*
 * 星の日周運動と年周運動（中3 理2-(6) 天体の動きと地球の自転・公転）
 * 地方恒星時 LST〔時〕≈ (時刻 − 12) ＋ 24 × (日数 − 80) ÷ 365.25（春分の正午に 0 時）。時角 H ＝ LST − 赤経。
 * 高度 sin h ＝ sin φ sin δ ＋ cos φ cos δ cos H、方位は東西・南北の成分から。見る方位を中心に ±80° を横、高度 0〜85° をたてにかく。
 * 星の赤経・赤緯は 2000 年分点のおよその値。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const rad = (d) => (d * Math.PI) / 180, deg = (r) => (r * 180) / Math.PI;
const STARS = {
  北極星: [2.53, 89.26, 2], ドゥーベ: [11.06, 61.75, 1.8], メラク: [11.03, 56.38, 2.3], フェクダ: [11.9, 53.69, 2.4], メグレズ: [12.26, 57.03, 3.3], アリオト: [12.9, 55.96, 1.8], ミザール: [13.4, 54.93, 2.2], アルカイド: [13.79, 49.31, 1.9],
  カフ: [0.153, 59.15, 2.3], シェダル: [0.675, 56.54, 2.2], ツィー: [0.945, 60.72, 2.2], ルクバー: [1.43, 60.24, 2.7], セギン: [1.91, 63.67, 3.4],
  ベテルギウス: [5.92, 7.41, 0.5], リゲル: [5.24, -8.2, 0.1], ベラトリクス: [5.42, 6.35, 1.6], サイフ: [5.8, -9.67, 2.1], アルニタク: [5.68, -1.94, 1.8], アルニラム: [5.6, -1.2, 1.7], ミンタカ: [5.53, -0.3, 2.2],
  アンタレス: [16.49, -26.43, 1], シャウラ: [17.56, -37.1, 1.6], ジュバ: [16.01, -22.62, 2.3], アクラブ: [16.09, -19.81, 2.6], サルガス: [17.62, -43, 1.9], レサト: [17.51, -37.3, 2.7],
  ベガ: [18.62, 38.78, 0], アルタイル: [19.85, 8.87, 0.8], デネブ: [20.69, 45.28, 1.3],
  シリウス: [6.75, -16.72, -1.5], プロキオン: [7.66, 5.22, 0.4], アルクトゥルス: [14.26, 19.18, -0.1], スピカ: [13.42, -11.16, 1], レグルス: [10.14, 11.97, 1.4], アルデバラン: [4.6, 16.5, 0.9], カペラ: [5.28, 46, 0.1], フォーマルハウト: [22.96, -29.6, 1.2],
};
const LINES = [['ドゥーベ', 'メラク', 'フェクダ', 'メグレズ', 'アリオト', 'ミザール', 'アルカイド'], ['メグレズ', 'ドゥーベ'], ['カフ', 'シェダル', 'ツィー', 'ルクバー', 'セギン'], ['ベテルギウス', 'ベラトリクス', 'ミンタカ', 'リゲル', 'サイフ', 'アルニタク', 'ベテルギウス'], ['ミンタカ', 'アルニラム', 'アルニタク'], ['アクラブ', 'ジュバ', 'アンタレス', 'シャウラ', 'レサト'], ['アンタレス', 'サルガス', 'シャウラ'], ['ベガ', 'デネブ', 'アルタイル', 'ベガ'], ['シリウス', 'プロキオン', 'ベテルギウス', 'シリウス']];
const LABEL = { 北極星: '北極星', アルカイド: '北斗七星', ルクバー: 'カシオペヤ座', ベテルギウス: 'オリオン座', アンタレス: 'さそり座', ベガ: 'ベガ', デネブ: 'デネブ', アルタイル: 'アルタイル', シリウス: 'シリウス', アルクトゥルス: 'アルクトゥルス', スピカ: 'スピカ', レグルス: 'レグルス', アルデバラン: 'アルデバラン', カペラ: 'カペラ', プロキオン: 'プロキオン' };
const CENTER = { N: 0, E: 90, S: 180, W: 270 };
const state = { dir: 'N', day: 288, t: 20, lat: 35, trail: false, lines: true, playing: false, base: null, revealed: false };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: -80, xmax: 80, ymin: -6, ymax: 85, pad: { l: 0, r: 0, t: 0, b: 0 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

const lst = (day, t) => ((t - 12 + (24 * (day - 80)) / 365.25) % 24 + 24) % 24;
function altaz(ra, dec, day, t) {
  const H = rad((lst(day, t) - ra) * 15), p = rad(state.lat), d = rad(dec);
  const z = Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos(H);
  const e = -Math.cos(d) * Math.sin(H), n = Math.cos(p) * Math.sin(d) - Math.sin(p) * Math.cos(d) * Math.cos(H);
  return { alt: deg(Math.asin(z)), az: (deg(Math.atan2(e, n)) + 360) % 360 };
}
function screen(a) { let dx = a.az - CENTER[state.dir]; dx = ((dx + 540) % 360) - 180; return { x: dx, y: a.alt, ok: Math.abs(dx) <= 82 }; }
// 方位角は東回りなので、見る人から見ると右が西（北の空）… 北を向くと右が東
function sx(p) { return p.x; }

function drawSky(day, t, alpha, withLabels) {
  const pos = {};
  for (const [n, [ra, dec, mag]] of Object.entries(STARS)) { const s = screen(altaz(ra, dec, day, t)); pos[n] = s; void mag; }
  if (state.lines) for (const L of LINES) for (let i = 0; i + 1 < L.length; i++) { const a = pos[L[i]], b = pos[L[i + 1]]; if (a.ok && b.ok && a.y > -5 && b.y > -5 && Math.abs(a.x - b.x) < 60) plane.segment(sx(a), a.y, sx(b), b.y, { color: `rgba(140,180,255,${0.55 * alpha})`, width: 1.3 }); }
  for (const [n, [, , mag]] of Object.entries(STARS)) {
    const s = pos[n]; if (!s.ok || s.y < -5) continue;
    plane.point(sx(s), s.y, { r: Math.max(1.6, 4.6 - mag * 1.1), color: `rgba(255,255,230,${alpha})` });
    if (withLabels && LABEL[n]) plane.text(LABEL[n], sx(s), s.y, { dx: 7, dy: -8, size: 11, color: `rgba(255,230,160,${alpha})`, bg: false });
  }
}
function draw() {
  const hidden = lesson.answer !== 'show' && !state.revealed;
  plane.begin();
  plane.rect(-90, -10, 90, 0, { fill: '#1d2a1a' });
  for (let a = 0; a <= 80; a += 10) plane.segment(-80, a, 80, a, { color: 'rgba(255,255,255,0.08)', width: 1 });
  plane.text(`${state.dir === 'N' ? '北' : state.dir === 'E' ? '東' : state.dir === 'S' ? '南' : '西'}`, 0, -3, { align: 'center', size: 15, bold: true, color: '#fff', bg: false });
  const sides = { N: ['西', '東'], E: ['北', '南'], S: ['東', '西'], W: ['南', '北'] }[state.dir];
  plane.text(sides[0], -76, -3, { size: 13, color: '#ccd', bg: false }); plane.text(sides[1], 76, -3, { align: 'right', size: 13, color: '#ccd', bg: false });
  // 方位角は北→東→南→西なので、画面の右へ行くほど方位角が大きい（北を向くと右が東）
  if (state.trail) {
    for (const [n, [ra, dec]] of Object.entries(STARS)) {
      const pts = [];
      for (let dt = -6; dt <= 6.0001; dt += 0.1) { const s = screen(altaz(ra, dec, state.day, state.t + dt)); if (s.ok && s.y > -5) pts.push([sx(s), s.y]); else if (pts.length) { plane.poly(pts.splice(0), { color: 'rgba(255,220,120,0.25)', width: 1 }); } }
      if (pts.length > 1) plane.poly(pts, { color: 'rgba(255,220,120,0.25)', width: 1 });
      if (LABEL[n]) for (let dt = -6; dt <= 6; dt += 2) { const s = screen(altaz(ra, dec, state.day, state.t + dt)); if (s.ok && s.y > 0) plane.point(sx(s), s.y, { r: 2, color: 'rgba(255,220,120,0.55)' }); }
    }
  }
  if (state.base) drawSky(state.base.day, state.base.t, 0.3, false);
  if (!hidden) drawSky(state.day, state.t, 1, true);
  else plane.text('？　星はどこに見える？', 0, 45, { align: 'center', size: 17, bold: true, color: '#fff', bg: false });
  // 北極星の高度
  if (state.dir === 'N' && !hidden) { plane.segment(0, 0, 0, state.lat, { color: 'rgba(255,255,255,0.3)', width: 1, dash: [3, 4] }); }
  sketch.draw();
}
const redraw = redrawer(draw);

const MD = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function dateText(n) { let m = 0; while (n > MD[m]) { n -= MD[m]; m++; } return `${m + 1}月${n}日`; }
function update() {
  const hidden = lesson.answer !== 'show' && !state.revealed;
  document.querySelectorAll('#dirSeg button').forEach((b) => b.classList.toggle('active', b.dataset.d === state.dir));
  $('dR').value = state.day; $('tR').value = state.t; $('latR').value = state.lat;
  $('dR').disabled = $('tR').disabled = $('latR').disabled = lesson.lock;
  $('dV').textContent = dateText(state.day);
  const tt = state.t % 24; $('tV').textContent = `${Math.floor(tt)}時${String(Math.round((tt % 1) * 60)).padStart(2, '0')}分`;
  $('latV').textContent = `北緯 ${fmt(state.lat, 0)}°`;
  $('playBtn').textContent = state.playing === 'time' ? '❚❚ 止める' : '▶ 時刻を進める';
  $('dayBtn').textContent = state.playing === 'day' ? '❚❚ 止める' : '📅 毎日同じ時刻に見る';
  $('trailChk').checked = state.trail; $('lineChk').checked = state.lines;
  $('revealBtn').hidden = !hidden;
  let diff = '';
  if (state.base) {
    const dh = state.t - state.base.t, dd = state.day - state.base.day, ang = dh * 15 + dd * (360 / 365.25);
    diff = `<br>うすい星（はじめの位置）から：時刻 ${dh >= 0 ? '+' : ''}${fmt(dh, 2)} 時間、日付 ${dd >= 0 ? '+' : ''}${dd} 日<br>→ 星が回った角度：<b></b>`;
    $('calc').innerHTML = `1 時間に 15°、1 日に約 1°（360° ÷ 365 日）${diff}`;
    hideable($('calc').querySelector('b'), `${fmt(dh, 2)} × 15° ＋ ${dd} × 0.986° ＝ ${fmt(ang, 1)}°（${state.dir === 'N' ? '北極星のまわりを反時計回り' : '東から西へ'}）`, hidden);
  } else $('calc').innerHTML = `1 時間に 15°、1 日に約 1°（360° ÷ 365 日）<br>北極星の高度 ＝ 緯度 ＝ ${fmt(state.lat, 0)}°<br><small>「時刻を進める」などを押すと、はじめの位置をうすく残します</small>`;
  redraw();
}
let last = 0;
function tick(now) {
  if (!state.playing) return;
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (state.playing === 'time') { state.t += dt * 1.2; if (state.t > 31) state.playing = false; }
  else { state.day += dt * 20; if (state.day > 365) state.day -= 365; state.day = Math.round(state.day * 100) / 100; }
  update(); requestAnimationFrame(tick);
}
function start(kind) {
  if (state.playing === kind) { state.playing = false; update(); return; }
  if (!state.playing) state.base = { day: state.day, t: state.t };
  state.playing = kind; last = performance.now(); requestAnimationFrame(tick); update();
}
$('playBtn').addEventListener('click', () => start('time'));
$('dayBtn').addEventListener('click', () => start('day'));
document.querySelectorAll('#dirSeg button').forEach((b) => b.addEventListener('click', () => { state.dir = b.dataset.d; update(); }));
for (const [id, k] of [['dR', 'day'], ['tR', 't'], ['latR', 'lat']]) $(id).addEventListener('input', (e) => { if (!state.base && k !== 'lat') state.base = { day: state.day, t: state.t }; state[k] = Number(e.target.value); update(); });
$('trailChk').addEventListener('change', (e) => { state.trail = e.target.checked; update(); });
$('lineChk').addEventListener('change', (e) => { state.lines = e.target.checked; update(); });
$('revealBtn').addEventListener('click', () => { state.revealed = true; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('star-motion', (v, { entered }) => {
  if (entered) {
    if (['N', 'E', 'S', 'W'].includes(v.dir)) state.dir = v.dir;
    const d = Number(v.day), t = Number(v.time);
    if (v.day !== null && v.day !== '' && Number.isFinite(d)) state.day = Math.max(1, Math.min(365, Math.round(d)));
    if (v.time !== null && v.time !== '' && Number.isFinite(t)) state.t = Math.max(17, Math.min(31, t < 12 ? t + 24 : t));
    state.trail = !!v.trail; state.playing = false; state.revealed = false;
    state.base = v.base ? { day: state.day, t: state.t } : null;
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
