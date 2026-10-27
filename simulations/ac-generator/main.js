'use strict';

/*
 * 交流の発生と実効値（物理 (3) 電磁誘導と交流）
 * V ＝ NBSω sin ωt。グラフは 2 周期分を、アニメーションは実際の 1/f の時間を引きのばして（1 周 2 秒）かく。
 * 答えを隠すと、起電力のグラフは今の時刻までだけかく（予想してから確かめる）。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { N: 100, B: 0.2, S: 100, f: 50, R: 10, ph: 0, playing: true, pow: true };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 2, ymin: -1.2, ymax: 1.2, pad: { l: 50, r: 10, t: 8, b: 24 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const view = new Solid3D.View($('coil'), { yaw: 35, pitch: 15, onChange: () => redraw() });
const V0 = () => state.N * state.B * state.S * 1e-4 * 2 * Math.PI * state.f;
function drawCoil() {
  view.begin(2.2);
  for (const s of [-1, 1]) { view.poly([[s * 2, -0.6, -0.8], [s * 2, 0.6, -0.8], [s * 2, 0.6, 0.8], [s * 2, -0.6, 0.8]], { close: true, fill: s < 0 ? 'rgba(208,64,43,0.7)' : 'rgba(31,122,209,0.7)', color: '#1f2933' }); view.text(s < 0 ? 'N' : 'S', [s * 2, 0, 1.05], { bold: true }); }
  for (let y = -0.4; y <= 0.4; y += 0.4) for (let z = -0.5; z <= 0.5; z += 0.5) view.line([-1.9, y, z], [1.9, y, z], { color: 'rgba(91,102,114,0.35)', width: 1 });
  const a = state.ph, w = 0.9, h = 0.7, c = Math.cos(a), s = Math.sin(a);
  const P = (u, z) => [u * c * w * 0, u * w * c, z].map((v, i) => (i === 0 ? u * w * s : v));
  const corners = [[-1, -h], [1, -h], [1, h], [-1, h]].map(([u, z]) => [u * w * s, u * w * c, z]);
  view.poly(corners, { close: true, fill: 'rgba(226,112,58,0.25)', color: '#e2703a', width: 3 });
  view.line([0, 0, -1.1], [0, 0, 1.1], { color: '#5b6672', width: 1.5, dash: [4, 4] });
  const nrm = [c, -s, 0]; view.line([0, 0, 0], nrm.map((v) => v * 0.9), { color: COLORS.second, width: 2 }); view.text('面の向き', nrm.map((v) => v * 1.05), { size: 10, color: COLORS.second });
  void P;
}
function draw() {
  drawCoil();
  const hidden = lesson.answer !== 'show', V = V0(), Pm = (V * V) / state.R, t = (state.ph / (2 * Math.PI)) % 2;
  plane.setView({ xmin: 0, xmax: 2, ymin: -1.25, ymax: 1.25 }); plane.begin(); plane.grid();
  const { ctx } = plane; ctx.save(); ctx.font = `10px ${Plot.FONT}`; ctx.fillStyle = COLORS.main; ctx.textAlign = 'right';
  for (const k of [-1, -0.5, 0, 0.5, 1]) ctx.fillText(`${fmt(k * V, 1)} V`, plane.pad.l - 4, plane.Y(k) + 3);
  ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center'; for (let k = 0; k <= 4; k++) ctx.fillText(`${fmt((k / 2) / state.f * 1000, 1)} ms`, plane.X(k / 2), plane.h - 6); ctx.restore();
  plane.segment(0, 0, 2, 0, { color: COLORS.ink, width: 1 });
  sketch.draw();
  const upto = hidden ? t : 2;
  if (state.pow) { plane.func((x) => Math.sin(2 * Math.PI * x) ** 2, { color: 'rgba(226,112,58,0.8)', width: 2, from: 0, to: upto }); if (!hidden) plane.func(() => 0.5, { color: COLORS.warm, width: 1.5, dash: [5, 4] }); }
  plane.func((x) => Math.sin(2 * Math.PI * x), { color: COLORS.main, width: 3, from: 0, to: upto });
  if (!hidden) { plane.func(() => 1 / Math.SQRT2, { color: COLORS.red, width: 1.5, dash: [3, 3] }); plane.text('実効値', 1.98, 1 / Math.SQRT2, { dy: -6, align: 'right', size: 11, bold: true, color: COLORS.red, bg: false }); }
  plane.segment(t, -1.25, t, 1.25, { color: 'rgba(91,102,114,0.4)', width: 1, dash: [3, 3] });
  plane.point(t, Math.sin(2 * Math.PI * t), { r: 5, color: COLORS.main });
  void Pm;
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', V = V0();
  for (const [id, k, f] of [['nR', 'N', (x) => `${x} 回`], ['bR', 'B', (x) => `${fmt(x, 2)} T`], ['sR', 'S', (x) => `${x} cm²`], ['fR', 'f', (x) => `${x} Hz`], ['rR', 'R', (x) => `${x} Ω`]]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = f(state[k]); $(id).disabled = lesson.lock && id !== 'rR'; }
  $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 回す'; $('powChk').checked = state.pow;
  $('calc').innerHTML = `ω ＝ 2πf ＝ ${fmt(2 * Math.PI * state.f, 1)} rad/s<br>最大値 V₀ ＝ NBSω ＝ ${state.N} × ${fmt(state.B, 2)} × ${fmt(state.S * 1e-4, 4)} × ${fmt(2 * Math.PI * state.f, 1)} ＝ <b></b><br>実効値 V₀/√2 ＝ <span></span><br>平均の電力 ＝ V_e²/R ＝ <i></i>`;
  hideable($('calc').querySelector('b'), `${fmt(V, 2)} V`, hidden);
  hideable($('calc').querySelector('span'), `${fmt(V / Math.SQRT2, 2)} V`, hidden);
  hideable($('calc').querySelector('i'), `${fmt((V * V) / 2 / state.R, 2)} W（最大の電力 ${fmt((V * V) / state.R, 2)} W の半分）`, hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.ph += dt * Math.PI; if (state.ph > 4 * Math.PI) state.ph -= 4 * Math.PI; draw(); } requestAnimationFrame(loop); }
$('goBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
$('powChk').addEventListener('change', (e) => { state.pow = e.target.checked; update(); });
for (const [id, k] of [['nR', 'N'], ['bR', 'B'], ['sR', 'S'], ['fR', 'f'], ['rR', 'R']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('ac-generator', (v, { entered }) => {
  if (entered) { for (const k of ['N', 'B', 'S', 'f', 'R']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } state.ph = 0; if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
