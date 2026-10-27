'use strict';

/*
 * 円すい振り子（物理 (1) 円運動）
 * 支点 (0, 0, H)、糸の長さ L、鉛直からの角 θ。半径 r ＝ L sin θ、高さの差 h ＝ L cos θ。
 * ω ＝ √(g / h)、T ＝ 2π√(h / g)、張力 S ＝ mg / cos θ、向心力 ＝ mg tan θ。アニメーションは実際の周期で回す。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const g = 9.8, TOP = 1.4;
const state = { L: 1, th: 30, m: 0.5, phi: 0, playing: true, force: true };
const lesson = { answer: 'show', lock: false };
const view = new Solid3D.View($('plane'), { yaw: 25, pitch: 15, onChange: () => redraw() });
function arrow3(a, d, col, w = 3) { const b = [a[0] + d[0], a[1] + d[1], a[2] + d[2]]; view.line(a, b, { color: col, width: w }); view.point(b, { r: 3.5, color: col }); }
function draw() {
  const hidden = lesson.answer !== 'show', th = (state.th * Math.PI) / 180, r = state.L * Math.sin(th), h = state.L * Math.cos(th), zc = TOP - h;
  view.begin(1.15, [0, 0, 0.85]);
  view.line([-0.6, 0, TOP], [0.6, 0, TOP], { color: '#5b6672', width: 5 });
  view.line([0, 0, TOP], [0, 0, zc - 0.25], { color: '#c3cad2', width: 1, dash: [4, 4] });
  const circ = []; for (let k = 0; k <= 60; k++) { const a = (2 * Math.PI * k) / 60; circ.push([r * Math.cos(a), r * Math.sin(a), zc]); } view.poly(circ, { color: 'rgba(31,122,209,0.4)', width: 1.5 });
  const P = [r * Math.cos(state.phi), r * Math.sin(state.phi), zc];
  view.line([0, 0, TOP], P, { color: COLORS.ink, width: 2 });
  view.line([0, 0, zc], P, { color: 'rgba(31,122,209,0.6)', width: 1.5, dash: [3, 3] });
  if (state.force) {
    const k = 0.45 / (state.m * g), S = (state.m * g) / Math.cos(th), u = [-P[0] / state.L, -P[1] / state.L, (TOP - zc) / state.L];
    arrow3(P, [0, 0, -state.m * g * k], '#5b6672');
    arrow3(P, [u[0] * S * k, u[1] * S * k, u[2] * S * k], COLORS.red);
    if (!hidden && r > 1e-6) { const F = state.m * g * Math.tan(th); arrow3(P, [(-P[0] / r) * F * k, (-P[1] / r) * F * k, 0], COLORS.main); }
  }
  view.point(P, { r: 8, color: COLORS.warm });
  view.point([0, 0, zc], { r: 3, color: COLORS.main, label: '中心' });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', th = (state.th * Math.PI) / 180, h = state.L * Math.cos(th), r = state.L * Math.sin(th), T = 2 * Math.PI * Math.sqrt(h / g), S = (state.m * g) / Math.cos(th);
  for (const [id, k, f] of [['lR', 'L', (v) => `${fmt(v, 2)} m`], ['thR', 'th', (v) => `${fmt(v, 1)}°`], ['mR', 'm', (v) => `${fmt(v, 2)} kg`]]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = f(state[k]); $(id).disabled = lesson.lock && id === 'lR'; }
  $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 回す'; $('forceChk').checked = state.force;
  $('calc').innerHTML = `半径 r ＝ L sin θ ＝ ${fmt(r, 3)} m、高さ h ＝ L cos θ ＝ ${fmt(h, 3)} m<br>張力 S ＝ mg ÷ cos θ ＝ <b></b><br>向心力 ＝ mg tan θ ＝ ${hidden ? '？' : `${fmt(state.m * g * Math.tan(th), 3)} N`}<br>周期 T ＝ 2π√(h/g) ＝ <span></span>`;
  hideable($('calc').querySelector('b'), `${fmt(S, 3)} N`, hidden);
  hideable($('calc').querySelector('span'), `${fmt(T, 3)} s（速さ ${fmt((2 * Math.PI * r) / T, 3)} m/s）`, hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { const th = (state.th * Math.PI) / 180; state.phi += dt * Math.sqrt(g / (state.L * Math.cos(th))); draw(); } requestAnimationFrame(loop); }
$('goBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
$('forceChk').addEventListener('change', (e) => { state.force = e.target.checked; update(); });
for (const [id, k] of [['lR', 'L'], ['thR', 'th'], ['mR', 'm']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('conical-pendulum', (v, { entered }) => {
  if (entered) { for (const k of ['L', 'th', 'm']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
