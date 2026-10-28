'use strict';

/*
 * 震源の決定（地学基礎 (1) 地震）
 * P 波 6.0 km/s、S 波 3.5 km/s として PS 時間を出す（本当の k ＝ 1/(1/3.5 − 1/6.0) ＝ 8.4 km/s）。生徒は k を変えて円をかく。
 * 地図は 300 km 四方。震源（震央と深さ）は「新しい地震」で変わる。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const VP = 6.0, VS = 3.5, KTRUE = 1 / (1 / VS - 1 / VP);
const ST = [['A', 60, 220], ['B', 240, 230], ['C', 150, 50]];
const state = { k: 8.4, ex: 150, ey: 150, depth: 30, guess: null, circ: true, chord: false };
const lesson = { answer: 'show', lock: false };
function quake() { state.ex = 80 + Math.random() * 140; state.ey = 80 + Math.random() * 140; state.depth = 10 + Math.round(Math.random() * 50); state.guess = null; }
const dist = (s) => Math.hypot(s[1] - state.ex, s[2] - state.ey, state.depth);
const ps = (s) => dist(s) / VS - dist(s) / VP;
const plane = new Plane($('plane'), { equal: true, xmin: 0, xmax: 300, ymin: 0, ymax: 300, pad: { l: 30, r: 10, t: 10, b: 24 } });
function chordLine(a, b, ra, rb) { // 2 円の共通弦：直線 (x − ax)·2(bx − ax) … を 2 点で返す
  const [ax, ay] = [a[1], a[2]], [bx, by] = [b[1], b[2]], dx = bx - ax, dy = by - ay, d2 = dx * dx + dy * dy, t = (ra * ra - rb * rb + d2) / (2 * d2), px = ax + dx * t, py = ay + dy * t;
  return [[px - dy * 2, py + dx * 2], [px + dy * 2, py - dx * 2]];
}
function draw() {
  const hidden = lesson.answer !== 'show';
  plane.begin(); plane.rect(0, 0, 300, 300, { fill: '#eef5ea' }); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => `${v}`, yFormat: (v) => `${v}` });
  const R = ST.map((s) => state.k * ps(s));
  if (state.circ) ST.forEach((s, i) => plane.circle(s[1], s[2], R[i], { color: ['#1f7ad1', '#2f9a4a', '#9a4ab0'][i], width: 1.8 }));
  if (state.chord) [[0, 1], [1, 2], [0, 2]].forEach(([i, j]) => { const [p, q] = chordLine(ST[i], ST[j], R[i], R[j]); plane.line(p[0], p[1], q[0], q[1], { color: 'rgba(31,41,51,0.6)', width: 1.5, dash: [5, 4] }); });
  ST.forEach((s) => plane.point(s[1], s[2], { r: 6, color: '#1f2933', label: `観測点 ${s[0]}` }));
  if (state.guess) { const [gx, gy] = state.guess; plane.segment(gx - 6, gy - 6, gx + 6, gy + 6, { color: COLORS.warm, width: 3 }); plane.segment(gx - 6, gy + 6, gx + 6, gy - 6, { color: COLORS.warm, width: 3 }); }
  if (!hidden) plane.point(state.ex, state.ey, { r: 7, color: COLORS.red, label: '震央', dy: 18 });
}
const redraw = redrawer(draw);
function solve() { // 共通弦の交点（2 本の直線の交点）
  const R = ST.map((s) => state.k * ps(s)), L = (i, j) => { const [ax, ay] = [ST[i][1], ST[i][2]], [bx, by] = [ST[j][1], ST[j][2]]; return [2 * (bx - ax), 2 * (by - ay), R[i] ** 2 - R[j] ** 2 + bx * bx - ax * ax + by * by - ay * ay]; };
  const [a1, b1, c1] = L(0, 1), [a2, b2, c2] = L(1, 2), det = a1 * b2 - a2 * b1; const x = (c1 * b2 - c2 * b1) / det, y = (a1 * c2 - a2 * c1) / det; const dep = Math.sqrt(Math.max(0, R[0] ** 2 - (x - ST[0][1]) ** 2 - (y - ST[0][2]) ** 2)); return { x, y, dep, R };
}
function update() {
  const hidden = lesson.answer !== 'show', S = solve();
  $('kR').value = state.k; $('kV').textContent = `${fmt(state.k, 2)} km/s`; $('circChk').checked = state.circ; $('chordChk').checked = state.chord;
  $('calc').innerHTML = `${ST.map((s, i) => `観測点 ${s[0]}：PS 時間 ${fmt(ps(s), 2)} 秒 → D ＝ ${fmt(state.k, 2)} × ${fmt(ps(s), 2)} ＝ ${fmt(S.R[i], 1)} km`).join('<br>')}<br>共通弦の交点（震央）：(${fmt(S.x, 0)}, ${fmt(S.y, 0)})、深さ：${Number.isFinite(S.dep) ? `${fmt(S.dep, 0)} km` : '－'}${state.guess ? `<br>予想した点と交点のずれ：${fmt(Math.hypot(state.guess[0] - S.x, state.guess[1] - S.y), 0)} km` : ''}<br>本当の震央・深さ：<b></b>`;
  hideable($('calc').querySelector('b'), `(${fmt(state.ex, 0)}, ${fmt(state.ey, 0)})、深さ ${state.depth} km（この地域の k ＝ ${fmt(KTRUE, 1)} km/s）`, hidden);
  redraw();
}
$('kR').addEventListener('input', (e) => { state.k = Number(e.target.value); update(); });
$('circChk').addEventListener('change', (e) => { state.circ = e.target.checked; update(); });
$('chordChk').addEventListener('change', (e) => { state.chord = e.target.checked; update(); });
$('newBtn').addEventListener('click', () => { quake(); update(); });
$('plane').addEventListener('click', (e) => { const p = plane.eventPos(e); if (p.x >= 0 && p.x <= 300 && p.y >= 0 && p.y <= 300) { state.guess = [p.x, p.y]; update(); } });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
quake(); update();

window.Steps.init('epicenter', (v, { entered }) => {
  if (entered) { quake(); const k = Number(v.k); if (v.k !== null && v.k !== '' && v.k !== undefined && Number.isFinite(k)) state.k = k; if (v.circles !== undefined) state.circ = !!v.circles; if (v.chords !== undefined) state.chord = !!v.chords; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
