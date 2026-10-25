'use strict';

/*
 * 自己誘導と相互誘導（物理 (3) 電磁誘導）
 * on：I ＝ (E/R)(1 − e^(−t/τ))、τ ＝ L/R、V_L ＝ E e^(−t/τ)。
 * off：はじめ I₀ ＝ E/R が、R ＋ R′ を通って I₀ e^(−t/τ′)、τ′ ＝ L/(R ＋ R′)。コイルの電圧 ＝ I(R ＋ R′)（はじめ E(R ＋ R′)/R）。
 * mutual：1 次回路を入れたときの I₁（on と同じ）、2 次コイルの起電力 V₂ ＝ M dI₁/dt ＝ M(E/L)e^(−t/τ)。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 'on', E: 6, R: 6, L: 2, R2: 30, M: 1, t: -1, playing: false };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 2, ymin: -1, ymax: 1.5, pad: { l: 44, r: 44, t: 8, b: 22 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
function tau() { return state.mode === 'off' ? state.L / (state.R + state.R2) : state.L / state.R; }
function tmax() { return Math.max(0.02, tau() * 5); }
function I(t) { const { E, R } = state, I0 = E / R; if (t < 0) return state.mode === 'off' ? I0 : 0; return state.mode === 'off' ? I0 * Math.exp(-t / tau()) : I0 * (1 - Math.exp(-t / tau())); }
function V(t) { const { E, R, R2, L, M } = state; if (t < 0) return 0; if (state.mode === 'on') return E * Math.exp(-t / tau()); if (state.mode === 'off') return I(t) * (R + R2); return M * (E / L) * Math.exp(-t / tau()); }
const cv = $('circ'), ctx = cv.getContext('2d');
function drawCirc() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height; ctx.clearRect(0, 0, W, H);
  const closed = state.mode === 'off' ? state.t < 0 : state.t >= 0, cur = I(Math.max(state.t, state.mode === 'off' ? state.t : 0)), I0 = state.E / state.R;
  const x0 = W * 0.08, x1 = state.mode === 'mutual' ? W * 0.55 : W * 0.8, y0 = H * 0.2, y1 = H * 0.82;
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  const line = (a, b, c, d) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); };
  // 電池
  const bx = x0, bm = (y0 + y1) / 2; line(bx, y0, bx, bm - 12); line(bx, bm + 12, bx, y1); ctx.lineWidth = 3; line(bx - 14, bm - 8, bx + 14, bm - 8); ctx.lineWidth = 5; line(bx - 7, bm + 8, bx + 7, bm + 8); ctx.lineWidth = 2.5;
  ctx.fillStyle = '#1f2933'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'right'; ctx.fillText(`E ${fmt(state.E, 1)} V`, bx - 18, bm + 4);
  // スイッチ
  const sx = x0 + (x1 - x0) * 0.25; line(x0, y0, sx, y0); ctx.fillStyle = '#1f2933'; ctx.beginPath(); ctx.arc(sx, y0, 3, 0, 7); ctx.fill();
  if (closed) line(sx, y0, sx + 30, y0); else line(sx, y0, sx + 26, y0 - 16);
  ctx.beginPath(); ctx.arc(sx + 30, y0, 3, 0, 7); ctx.fill(); ctx.textAlign = 'center'; ctx.fillText('S', sx + 15, y0 - 20);
  // 抵抗
  const rx = x0 + (x1 - x0) * 0.55; line(sx + 30, y0, rx - 20, y0); ctx.beginPath(); ctx.moveTo(rx - 20, y0); for (let i = 0; i < 6; i++) ctx.lineTo(rx - 20 + (i + 0.5) * (40 / 6), y0 + (i % 2 ? 7 : -7)); ctx.lineTo(rx + 20, y0); ctx.stroke(); line(rx + 20, y0, x1, y0); ctx.fillText(`R ${fmt(state.R, 1)} Ω`, rx, y0 - 14);
  // コイル
  const cy0 = y0 + (y1 - y0) * 0.25, cy1 = y0 + (y1 - y0) * 0.75; line(x1, y0, x1, cy0); ctx.beginPath(); for (let i = 0; i <= 5; i++) { const yy = cy0 + ((cy1 - cy0) * i) / 5; if (i < 5) ctx.arc(x1, yy + (cy1 - cy0) / 10, (cy1 - cy0) / 10, -Math.PI / 2, Math.PI / 2); } ctx.stroke(); line(x1, cy1, x1, y1); line(x1, y1, x0, y1);
  ctx.textAlign = 'left'; ctx.fillText(`L ${fmt(state.L, 1)} H`, x1 + 16, (cy0 + cy1) / 2);
  if (state.mode === 'off') { const px = x1 - 40; line(px, y0, px, cy0 - 4); ctx.beginPath(); ctx.moveTo(px, cy0 - 4); for (let i = 0; i < 6; i++) ctx.lineTo(px + (i % 2 ? 7 : -7), cy0 - 4 + (i + 0.5) * ((cy1 - cy0 + 8) / 6)); ctx.lineTo(px, cy1 + 4); ctx.stroke(); line(px, cy1 + 4, px, y1); ctx.textAlign = 'right'; ctx.fillText(`R′ ${fmt(state.R2, 0)} Ω`, px - 10, (cy0 + cy1) / 2); }
  if (state.mode === 'mutual') { const x2 = x1 + 30; ctx.strokeStyle = '#9aa5b1'; ctx.lineWidth = 6; line(x1 + 15, cy0 - 6, x1 + 15, cy1 + 6); ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2.5; ctx.beginPath(); for (let i = 0; i < 5; i++) { const yy = cy0 + ((cy1 - cy0) * i) / 5; ctx.arc(x2, yy + (cy1 - cy0) / 10, (cy1 - cy0) / 10, Math.PI / 2, (3 * Math.PI) / 2); } ctx.stroke(); line(x2, cy0, x2, y0); line(x2, y0, W * 0.9, y0); line(x2, cy1, x2, y1); line(x2, y1, W * 0.9, y1); line(W * 0.9, y0, W * 0.9, (y0 + y1) / 2 - 16); line(W * 0.9, (y0 + y1) / 2 + 16, W * 0.9, y1); ctx.beginPath(); ctx.arc(W * 0.9, (y0 + y1) / 2, 16, 0, 7); ctx.stroke(); ctx.textAlign = 'center'; ctx.fillText('V', W * 0.9, (y0 + y1) / 2 + 4); }
  // 電流の矢印（強さ）
  if (cur > 1e-3) { ctx.fillStyle = `rgba(31,122,209,${0.25 + 0.75 * Math.min(1, cur / I0)})`; ctx.font = `700 13px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText(`I ＝ ${lesson.answer === 'show' ? fmt(cur, 3) : '？'} A`, x0 + 20, y1 - 10); }
}
function draw() {
  drawCirc();
  const hidden = lesson.answer !== 'show', T = tmax(), I0 = state.E / state.R, Vmax = Math.max(state.E, V(0)) * 1.1;
  plane.setView({ xmin: -T * 0.08, xmax: T, ymin: -0.1, ymax: 1.15 });
  plane.begin(); plane.grid();
  const { ctx: c } = plane; c.save(); c.font = `10px ${Plot.FONT}`; c.fillStyle = COLORS.main; c.textAlign = 'right';
  for (let k = 0; k <= 4; k++) c.fillText(`${fmt((I0 * k) / 4, 2)} A`, plane.pad.l - 3, plane.Y(k / 4) + 3);
  c.fillStyle = COLORS.red; c.textAlign = 'left'; for (let k = 0; k <= 4; k++) c.fillText(`${fmt((Vmax * k) / 4, 1)} V`, plane.w - plane.pad.r + 3, plane.Y(k / 4) + 3);
  c.fillStyle = '#5b6672'; c.textAlign = 'center'; for (let k = 0; k <= 5; k++) c.fillText(`${fmt((T * k) / 5, 2)} s`, plane.X((T * k) / 5), plane.h - 6); c.restore();
  plane.segment(0, -0.1, 0, 1.15, { color: COLORS.soft, width: 1, dash: [4, 4] });
  sketch.draw();
  const upto = state.t < 0 ? 0 : Math.min(state.t, T), ip = [], vp = [];
  for (let k = 0; k <= 200; k++) { const t = -T * 0.08 + ((T * 1.08) * k) / 200; if (!hidden || t <= upto) { ip.push([t, I(t) / I0]); vp.push([t, V(t) / Vmax]); } }
  if (state.mode !== 'mutual' || true) plane.poly(ip, { color: COLORS.main, width: 3 });
  plane.poly(vp, { color: COLORS.red, width: 2.5 });
  if (!hidden) plane.segment(tau(), -0.1, tau(), 1.15, { color: COLORS.warm, width: 1.5, dash: [5, 4] });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', I0 = state.E / state.R;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('r2Row').hidden = state.mode !== 'off'; $('mRow').hidden = state.mode !== 'mutual';
  for (const [id, k, u] of [['eR', 'E', ' V'], ['rR', 'R', ' Ω'], ['lR', 'L', ' H'], ['r2R', 'R2', ' Ω'], ['mR', 'M', ' H']]) { $(id).value = state[k]; $(id.replace('R', 'V')).textContent = fmt(state[k], 1) + u; $(id).disabled = lesson.lock; }
  $('gLabel').textContent = state.mode === 'mutual' ? '1 次コイルの電流 I₁（青）と 2 次コイルの起電力（赤）' : state.mode === 'off' ? '電流 I（青）とコイルの両はしの電圧（赤）' : '電流 I（青）とコイルの誘導起電力（赤）';
  $('goBtn').textContent = state.mode === 'off' ? '▶ スイッチを切る' : '▶ スイッチを入れる';
  const tl = tau();
  let html = `時定数 τ ＝ ${state.mode === 'off' ? `L/(R ＋ R′) ＝ ${fmt(state.L, 1)}/${fmt(state.R + state.R2, 1)}` : `L/R ＝ ${fmt(state.L, 1)}/${fmt(state.R, 1)}`} ＝ <b></b> s`;
  if (state.mode === 'on') html += `<br>十分時間がたつと I ＝ E/R ＝ <span></span>`;
  if (state.mode === 'off') html += `<br>切った直後のコイルの電圧 ＝ <span></span><br>コイルにたまっていたエネルギー ½LI₀² ＝ ${fmt(0.5 * state.L * I0 * I0, 3)} J`;
  if (state.mode === 'mutual') html += `<br>入れた直後の 2 次側の起電力 M·E/L ＝ <span></span>`;
  $('calc').innerHTML = html;
  hideable($('calc').querySelector('b'), fmt(tl, 3), hidden);
  hideable($('calc').querySelector('span'), state.mode === 'on' ? `${fmt(I0, 3)} A` : state.mode === 'off' ? `${fmt(I0, 3)} × ${fmt(state.R + state.R2, 0)} ＝ ${fmt(I0 * (state.R + state.R2), 1)} V（電池の ${fmt((state.R + state.R2) / state.R, 1)} 倍）` : `${fmt((state.M * state.E) / state.L, 2)} V`, hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.t += dt * (tmax() / 3); if (state.t > tmax()) { state.t = tmax(); state.playing = false; } update(); } requestAnimationFrame(loop); }
$('goBtn').addEventListener('click', () => { state.t = 0; state.playing = true; update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.t = -1; state.playing = false; sketch.clear(); update(); }));
for (const [id, k] of [['eR', 'E'], ['rR', 'R'], ['lR', 'L'], ['r2R', 'R2'], ['mR', 'M']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('self-induction', (v, { entered }) => {
  if (entered) { if (['on', 'off', 'mutual'].includes(v.mode)) state.mode = v.mode; state.t = -1; state.playing = false; if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
