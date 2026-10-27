'use strict';

/*
 * 弾性力による位置エネルギー（物理基礎 (1) エネルギー）
 * U ＝ ½kx²（F-x グラフの三角形の面積）。はなすと、ばねが自然長にもどるまで単振動の 1/4 で押し、そのあと v ＝ x√(k/m) で進む（摩擦なし）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { k: 100, x: 0.2, m: 1, t: -1, playing: false };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 0.32, ymin: 0, ymax: 160, pad: { l: 46, r: 12, t: 8, b: 24 } });
const vEnd = () => state.x * Math.sqrt(state.k / state.m);
const quarter = () => (Math.PI / 2) * Math.sqrt(state.m / state.k);
function pos(t) { // 自然長の位置を 0、縮みを負
  if (t < 0) return -state.x;
  const T = quarter();
  if (t < T) return -state.x * Math.cos(Math.sqrt(state.k / state.m) * t);
  return vEnd() * (t - T);
}
const cv = $('scene'), ctx = cv.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, gy = H * 0.78, wall = 20, nat = W * 0.32, sc = (W * 0.22) / 0.3;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#9aa5b1'; ctx.fillRect(0, H * 0.2, wall, gy - H * 0.2); ctx.fillStyle = '#e6e9ed'; ctx.fillRect(0, gy, W, 5);
  const p = pos(state.t), xe = Math.min(p, 0), bx = wall + nat + p * sc, sx = wall + nat + xe * sc;
  ctx.setLineDash([4, 4]); ctx.strokeStyle = '#c3cad2'; ctx.beginPath(); ctx.moveTo(wall + nat, H * 0.15); ctx.lineTo(wall + nat, gy); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#9aa5b1'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('自然長', wall + nat, H * 0.12);
  ctx.strokeStyle = COLORS.second; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(wall, gy - 20); const n = 14; for (let i = 1; i < n; i++) ctx.lineTo(wall + ((sx - wall) * i) / n, gy - 20 + (i % 2 ? -10 : 10)); ctx.lineTo(sx, gy - 20); ctx.stroke();
  const bs = 26 + state.m * 4; ctx.fillStyle = '#1f7ad1'; ctx.fillRect(Math.max(sx, bx), gy - bs, bs, bs);
  ctx.fillStyle = '#fff'; ctx.font = `700 11px ${Plot.FONT}`; ctx.fillText(`${fmt(state.m, 1)} kg`, Math.max(sx, bx) + bs / 2, gy - bs / 2 + 4);
  const v = state.t < 0 ? 0 : state.t < quarter() ? state.x * Math.sqrt(state.k / state.m) * Math.sin(Math.sqrt(state.k / state.m) * state.t) : vEnd();
  ctx.fillStyle = '#1f2933'; ctx.textAlign = 'left'; ctx.font = `12px ${Plot.FONT}`; ctx.fillText(`速さ ${hidden && state.t >= quarter() ? '？' : fmt(v, 2)} m/s`, W - 140, 18);
  // F-x グラフ
  const Fm = Math.max(10, state.k * 0.3) * 1.05;
  plane.setView({ xmin: 0, xmax: 0.32, ymin: 0, ymax: Fm }); plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (t) => `${fmt(t, 2)} m`, yFormat: (t) => `${fmt(t)} N` });
  const xn = state.t < 0 ? state.x : Math.max(0, -xe);
  plane.poly([[0, 0], [state.x, 0], [state.x, state.k * state.x]], { close: true, fill: 'rgba(35,136,91,0.2)', color: 'rgba(35,136,91,0.5)', width: 1 });
  plane.poly([[0, 0], [xn, 0], [xn, state.k * xn]], { close: true, fill: 'rgba(35,136,91,0.45)' });
  plane.func((t) => state.k * t, { color: COLORS.second, width: 3, from: 0, to: 0.32 });
  plane.point(state.x, state.k * state.x, { r: 5, color: COLORS.red, label: `(${fmt(state.x, 3)}, ${fmt(state.k * state.x, 1)})` });
  if (!hidden) plane.text(`面積 ${fmt(0.5 * state.k * state.x ** 2, 3)} J`, state.x * 0.66, state.k * state.x * 0.3, { align: 'center', size: 13, bold: true, color: '#1a6b46' });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { k, x, m } = state, U = 0.5 * k * x * x;
  for (const [id, key, u, d] of [['kR', 'k', ' N/m', 0], ['xR', 'x', ' m', 3], ['mR', 'm', ' kg', 1]]) { $(id).value = state[key]; $(id.replace('R', 'V')).textContent = fmt(state[key], d) + u; $(id).disabled = state.playing || (lesson.lock && id !== 'xR'); }
  $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ はなす';
  $('calc').innerHTML = `縮めたときの力 F ＝ kx ＝ ${fmt(k, 0)} × ${fmt(x, 3)} ＝ ${fmt(k * x, 2)} N<br>弾性エネルギー U ＝ ½kx² ＝ <b></b><br>はなしたあとの速さ v ＝ <span></span>`;
  hideable($('calc').querySelector('b'), `½ × ${fmt(k, 0)} × ${fmt(x, 3)}² ＝ ${fmt(U, 4)} J`, hidden);
  hideable($('calc').querySelector('span'), `√(2U/m) ＝ √(2 × ${fmt(U, 4)} ÷ ${fmt(m, 1)}) ＝ ${fmt(vEnd(), 3)} m/s`, hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.t += dt * 0.5; if (pos(state.t) > 0.45) state.playing = false; update(); } requestAnimationFrame(loop); }
$('goBtn').addEventListener('click', () => { if (!state.playing && state.t >= 0 && pos(state.t) > 0.45) state.t = -1; if (state.t < 0) state.t = 0; state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { state.playing = false; state.t = -1; update(); });
for (const [id, key] of [['kR', 'k'], ['xR', 'x'], ['mR', 'm']]) $(id).addEventListener('input', (e) => { state[key] = Number(e.target.value); state.t = -1; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('spring-energy', (v, { entered }) => {
  if (entered) { for (const key of ['k', 'x', 'm']) { const x = Number(v[key]); if (v[key] !== null && v[key] !== '' && v[key] !== undefined && Number.isFinite(x)) state[key] = x; } state.t = -1; state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
