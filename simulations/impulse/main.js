'use strict';

/*
 * 力積と運動量の変化（物理 (1) 運動量）
 * 速さ v でかべに当たり、e v ではね返る。運動量の変化 Δp ＝ m(1 ＋ e)v。
 * 力は時間 Δt の間、半周期の sin の形 F(t) ＝ Fmax sin(πt/Δt) とする（面積 2FmaxΔt/π ＝ Δp → Fmax ＝ πΔp/(2Δt)）。平均の力は Δp/Δt。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const HARD = 0.005;
const state = { m: 0.15, v: 20, dt: 0.05, e: 0, cmp: true, t: -1 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 0.06, ymin: 0, ymax: 1000, pad: { l: 56, r: 12, t: 8, b: 24 } });
const dp = () => state.m * (1 + state.e) * state.v;
const Fm = (dt) => (Math.PI * dp()) / (2 * dt);
const F = (t, dt) => (t >= 0 && t <= dt ? Fm(dt) * Math.sin((Math.PI * t) / dt) : 0);
const cv = $('scene'), ctx = cv.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, wx = W * 0.82, cushion = Math.min(W * 0.18, 8 + state.dt * 300), y = H * 0.55;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#9aa5b1'; ctx.fillRect(wx, 10, 14, H - 20);
  ctx.fillStyle = 'rgba(226,112,58,0.35)'; ctx.fillRect(wx - cushion, 20, cushion, H - 40);
  ctx.fillStyle = '#5b6672'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('クッション', wx - cushion / 2, 16);
  // 球の位置：t < 0 は止まって待つ、0〜1 は近づく、そのあと ぶつかって（Δt を引きのばして見せる）はね返る
  const R = 10 + state.m * 10, contactX = wx - cushion - R;
  let x = W * 0.12, squash = 0;
  const s = state.t;
  if (s >= 0 && s < 1) x = W * 0.12 + (contactX - W * 0.12) * s;
  else if (s >= 1 && s < 2) { x = contactX + cushion * 0.7 * Math.sin(Math.PI * (s - 1)); squash = Math.sin(Math.PI * (s - 1)); }
  else if (s >= 2) x = contactX - (contactX - W * 0.12) * Math.min(1, (s - 2)) * state.e;
  ctx.fillStyle = COLORS.main; ctx.beginPath(); ctx.ellipse(Math.min(x, wx - R * 0.5), y, R * (1 - 0.3 * squash), R * (1 + 0.2 * squash), 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#1f2933'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'left';
  ctx.fillText(`→ ${fmt(state.v, 1)} m/s`, W * 0.04, 20);
  if (s >= 1 && s < 2) { const f = F((s - 1) * state.dt, state.dt); ctx.fillStyle = COLORS.red; ctx.fillText(`かべから受ける力 ${hidden ? '？' : fmt(f, 0)} N`, W * 0.04, 38); }
  if (s >= 2 && state.e > 0) ctx.fillText(`← ${fmt(state.e * state.v, 1)} m/s`, W * 0.04, 38);
  // グラフ
  const T = Math.max(state.dt, state.cmp ? HARD : 0) * 1.15, Fmax = Math.max(Fm(state.dt), state.cmp ? Fm(HARD) : 0) * 1.1;
  plane.setView({ xmin: 0, xmax: T, ymin: 0, ymax: Fmax });
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => `${fmt(v, 3)} s`, yFormat: (v) => `${fmt(v)} N` });
  const curve = (dt, col, fill) => { const pts = [[0, 0]]; for (let k = 0; k <= 60; k++) { const t = (dt * k) / 60; pts.push([t, F(t, dt)]); } pts.push([dt, 0]); plane.poly(pts, { close: true, fill, color: col, width: 2.5 }); };
  if (state.cmp) curve(HARD, '#5b6672', 'rgba(91,102,114,0.15)');
  if (!hidden || state.t >= 2) curve(state.dt, COLORS.red, 'rgba(208,64,43,0.25)');
  if (!hidden) plane.func(() => dp() / state.dt, { color: COLORS.red, width: 1.5, dash: [5, 4], from: 0, to: state.dt });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', P = dp();
  for (const [id, k, f] of [['mR', 'm', (v) => `${fmt(v, 2)} kg`], ['vR', 'v', (v) => `${fmt(v, 1)} m/s`], ['dtR', 'dt', (v) => `${fmt(v, 3)} s`], ['eR', 'e', (v) => fmt(v, 2)]]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = f(state[k]); $(id).disabled = lesson.lock && id !== 'dtR'; }
  $('cmpChk').checked = state.cmp;
  $('calc').innerHTML = `運動量の変化 Δp ＝ m(1 ＋ e)v ＝ ${fmt(state.m, 2)} × ${fmt(1 + state.e, 2)} × ${fmt(state.v, 1)} ＝ ${fmt(P, 3)} kg·m/s<br>力積 ＝ Δp ＝ ${fmt(P, 3)} N·s（どちらのグラフも面積は同じ）<br>平均の力 ＝ Δp ÷ Δt ＝ <b></b><br>いちばん大きい力 ＝ <span></span>${state.cmp ? `<br>かたいかべ（0.005 秒）なら平均 <i></i>` : ''}`;
  hideable($('calc').querySelector('b'), `${fmt(P, 3)} ÷ ${fmt(state.dt, 3)} ＝ ${fmt(P / state.dt, 1)} N`, hidden);
  hideable($('calc').querySelector('span'), `${fmt(Fm(state.dt), 1)} N`, hidden);
  if (state.cmp) hideable($('calc').querySelector('i'), `${fmt(P / HARD, 0)} N（${fmt(state.dt / HARD, 1)} 倍）`, hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.t >= 0 && state.t < 3) { state.t += dt * (state.t >= 1 && state.t < 2 ? 1.2 : 1.6); draw(); if (state.t >= 2 && state.t - dt * 1.6 < 2) update(); } requestAnimationFrame(loop); }
$('goBtn').addEventListener('click', () => { state.t = 0; update(); });
for (const [id, k] of [['mR', 'm'], ['vR', 'v'], ['dtR', 'dt'], ['eR', 'e']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.t = -1; update(); });
$('cmpChk').addEventListener('change', (e) => { state.cmp = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('impulse', (v, { entered }) => {
  if (entered) { for (const k of ['m', 'v', 'dt', 'e']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } state.t = -1; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
