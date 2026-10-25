'use strict';

/*
 * 空間の平面と球の方程式（数C (1) 空間の図形）
 * 平面 n・p ＝ d（n ＝ (a, b, c)）、球 |p| ＝ r。中心からの距離 h ＝ |d|/|n|、交わりの円の中心 (d/|n|²)n、半径 √(r² − h²)。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const S = window.Solid3D;
const $ = (id) => document.getElementById(id);
const state = { a: 0, b: 0, c: 1, d: 1.5, r: 3 };
const lesson = { answer: 'show', lock: false };
const view = new S.View($('plane'), { yaw: 30, pitch: 18, onChange: () => redraw() });
function basis(n) { const u = Math.abs(n[2]) < 0.9 ? S.norm(S.cross(n, [0, 0, 1])) : S.norm(S.cross(n, [1, 0, 0])); return [u, S.cross(n, u)]; }
function draw() {
  const { a, b, c, d, r } = state, N = [a, b, c], ln = Math.hypot(a, b, c), hidden = lesson.answer !== 'show';
  view.begin(5);
  for (const [p, n] of [[[4.5, 0, 0], 'x'], [[0, 4.5, 0], 'y'], [[0, 0, 4.5], 'z']]) { view.line([0, 0, 0], p, { color: '#9aa5b1', width: 1.2 }); view.text(n, p, { bold: true }); }
  // 球（緯線・経線）
  for (let k = -2; k <= 2; k++) { const z = (r * k) / 3, rr = Math.sqrt(r * r - z * z), pts = []; for (let t = 0; t <= 360; t += 6) pts.push([rr * Math.cos((t * Math.PI) / 180), rr * Math.sin((t * Math.PI) / 180), z]); view.poly(pts, { color: 'rgba(31,122,209,0.35)', width: 1 }); }
  for (let k = 0; k < 6; k++) { const ph = (k * Math.PI) / 6, pts = []; for (let t = 0; t <= 360; t += 6) { const q = (t * Math.PI) / 180; pts.push([r * Math.sin(q) * Math.cos(ph), r * Math.sin(q) * Math.sin(ph), r * Math.cos(q)]); } view.poly(pts, { color: 'rgba(31,122,209,0.25)', width: 1 }); }
  if (ln === 0) return;
  const n = N.map((v) => v / ln), C0 = n.map((v) => (v * d) / ln), [u, w] = basis(n), Sz = 4.5;
  const corner = (s, t) => C0.map((v, i) => v + s * u[i] + t * w[i]);
  view.poly([corner(-Sz, -Sz), corner(Sz, -Sz), corner(Sz, Sz), corner(-Sz, Sz)], { close: true, fill: 'rgba(35,136,91,0.12)', color: 'rgba(35,136,91,0.6)', width: 1.5 });
  view.line(C0, C0.map((v, i) => v + n[i] * 1.5), { color: COLORS.second, width: 2.5 }); view.text('n', C0.map((v, i) => v + n[i] * 1.6), { bold: true, color: COLORS.second });
  const h = Math.abs(d) / ln;
  if (h < r && !hidden) { const rc = Math.sqrt(r * r - h * h), pts = []; for (let t = 0; t <= 360; t += 4) { const q = (t * Math.PI) / 180; pts.push(C0.map((v, i) => v + rc * (Math.cos(q) * u[i] + Math.sin(q) * w[i]))); } view.poly(pts, { color: COLORS.red, width: 3 }); view.point(C0, { r: 4, color: COLORS.red }); }
  view.line([0, 0, 0], C0, { color: COLORS.warm, width: 1.5, dash: [4, 4] });
  view.point([0, 0, 0], { r: 4, color: COLORS.ink, label: 'O' });
}
const redraw = redrawer(draw);
function update() {
  const { a, b, c, d, r } = state, ln = Math.hypot(a, b, c), hidden = lesson.answer !== 'show';
  for (const k of ['a', 'b', 'c', 'd', 'r']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = fmt(state[k], 2); $(`${k}R`).disabled = lesson.lock && k !== 'd'; }
  if (!ln) { $('calc').textContent = '法線ベクトルが 0 です'; redraw(); return; }
  const h = Math.abs(d) / ln;
  $('calc').innerHTML = `平面：${a}x ＋ ${b}y ＋ ${c}z ＝ ${fmt(d, 2)}<br>球：x² ＋ y² ＋ z² ＝ ${fmt(r * r, 3)}<br>中心から平面までの距離 h ＝ |${fmt(d, 2)}| ÷ √${a * a + b * b + c * c} ＝ ${fmt(h, 4)}<br>交わり：<b></b>`;
  hideable($('calc').querySelector('b'), h < r - 1e-9 ? `円（半径 √(${fmt(r * r, 3)} − ${fmt(h * h, 3)}) ＝ ${fmt(Math.sqrt(r * r - h * h), 4)}）` : Math.abs(h - r) < 1e-9 ? '1 点で接する' : '交わらない', hidden);
  redraw();
}
for (const k of ['a', 'b', 'c', 'd', 'r']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('plane-sphere', (v, { entered }) => {
  if (entered) for (const k of ['a', 'b', 'c', 'd', 'r']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
