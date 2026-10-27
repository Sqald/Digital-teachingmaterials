'use strict';

/*
 * ホイートストンブリッジ（物理 (3) 電気回路）
 * 左の点 L（電池の＋、電位 E）、右の点 N（0）。上の道 L–T に R₁、T–N に R₂。下の道 L–B に R₃（可変）、B–N に Rx。T–B に検流計（内部抵抗 50 Ω）。
 * 節点 T・B の電位を連立方程式で解き、検流計の電流 Ig ＝ (V_T − V_B)/R_g。つりあうのは R₁/R₂ ＝ R₃/Rx。
 */

const { hideable, fmt, redrawer } = window.Plot;
const C = window.Circuit;
const $ = (id) => document.getElementById(id);
const E = 6, RG = 50;
const MYS = { a: 33, b: 82.5, c: 147 };
const state = { R1: 50, R2: 100, R3: 20, x: 'a', Rx: 60 };
const lesson = { answer: 'show', lock: false };
const Rx = () => (state.x === 'free' ? state.Rx : MYS[state.x]);
function solve() {
  const { R1, R2, R3 } = state, X = Rx();
  // a11 VT + a12 VB = b1, a21 VT + a22 VB = b2
  const a11 = 1 / R1 + 1 / R2 + 1 / RG, a12 = -1 / RG, b1 = E / R1, a21 = -1 / RG, a22 = 1 / R3 + 1 / X + 1 / RG, b2 = E / R3, D = a11 * a22 - a12 * a21;
  const VT = (b1 * a22 - a12 * b2) / D, VB = (a11 * b2 - a21 * b1) / D;
  return { VT, VB, Ig: (VT - VB) / RG };
}
let t = 0;
function draw() {
  const c = C.begin($('plane')), { W, H } = c, hidden = lesson.answer !== 'show', S = solve(), X = Rx();
  const L = [W * 0.12, H * 0.42], N = [W * 0.88, H * 0.42], T = [W * 0.5, H * 0.1], B = [W * 0.5, H * 0.74], yb = H * 0.93;
  C.resistor(c, L, T, `R₁ ${fmt(state.R1, 0)} Ω`, { side: 1, offset: 26 });
  C.resistor(c, T, N, `R₂ ${fmt(state.R2, 0)} Ω`, { side: 1, offset: 26 });
  C.resistor(c, L, B, `R₃ ${fmt(state.R3, 1)} Ω`, { side: -1, offset: 26, labelColor: '#e2703a' });
  C.resistor(c, B, N, `Rx ${state.x === 'free' || !hidden ? `${fmt(X, 1)} Ω` : '？ Ω'}`, { side: -1, offset: 26, labelColor: '#d0402b' });
  const gm = [W * 0.5, (T[1] + B[1]) / 2];
  C.wire(c, [T, [gm[0], gm[1] - 18]]); C.wire(c, [[gm[0], gm[1] + 18], B]);
  const needle = Math.tanh(S.Ig / 0.0015);
  C.meter(c, gm, 'G', needle, { r: 18 });
  C.label(c, Math.abs(S.Ig) < 2e-6 ? '0（つりあい）' : `${fmt(S.Ig * 1000, 3)} mA`, gm[0] + 26, gm[1], { size: 12, align: 'left', color: Math.abs(S.Ig) < 2e-6 ? '#23885b' : '#d0402b' });
  C.wire(c, [L, [L[0], yb], [W * 0.42, yb]]); C.battery(c, [W * 0.42, yb], [W * 0.58, yb], `E ${E} V`, { plus: 'a', offset: 24, side: -1 }); C.wire(c, [[W * 0.58, yb], [N[0], yb], N]);
  for (const p of [L, N, T, B]) { c.ctx.fillStyle = '#1f2933'; c.ctx.beginPath(); c.ctx.arc(p[0], p[1], 4, 0, 7); c.ctx.fill(); }
  C.label(c, 'T', T[0] - 14, T[1] - 4, { size: 12, color: '#5b6672' }); C.label(c, 'B', B[0] - 14, B[1] + 6, { size: 12, color: '#5b6672' });
  if (Math.abs(S.Ig) > 2e-6) C.flow(c, [T, [gm[0], gm[1] - 18], [gm[0], gm[1] + 18], B], S.Ig * 400, t, { color: 'rgba(208,64,43,0.85)' });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', S = solve(), X = Rx(), bal = (state.R2 * state.R3) / state.R1;
  document.querySelectorAll('#xSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.x === state.x); b.disabled = lesson.lock && b.dataset.x !== state.x; });
  $('xRow').hidden = state.x !== 'free';
  for (const [id, k, d] of [['r3R', 'R3', 1], ['r1R', 'R1', 0], ['r2R', 'R2', 0], ['xR', 'Rx', 1]]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = `${fmt(state[k], d)} Ω`; $(id).disabled = lesson.lock && id !== 'r3R'; }
  $('calc').innerHTML = `T の電位 ${fmt(S.VT, 4)} V、B の電位 ${fmt(S.VB, 4)} V<br>検流計の電流：${fmt(S.Ig * 1000, 4)} mA（${S.Ig > 0 ? 'T → B' : S.Ig < 0 ? 'B → T' : '0'}）<br>${Math.abs(S.Ig) < 2e-6 ? `つりあった！ Rx ＝ R₂R₃ ÷ R₁ ＝ ${fmt(state.R2, 0)} × ${fmt(state.R3, 1)} ÷ ${fmt(state.R1, 0)} ＝ ${fmt(bal, 2)} Ω` : 'まだつりあっていない'}<br>Rx の本当の値：<b></b>`;
  hideable($('calc').querySelector('b'), `${fmt(X, 2)} Ω（つりあう R₃ ＝ R₁Rx ÷ R₂ ＝ ${fmt((state.R1 * X) / state.R2, 2)} Ω）`, hidden && state.x !== 'free');
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt; draw(); requestAnimationFrame(loop); }
document.querySelectorAll('#xSeg button').forEach((b) => b.addEventListener('click', () => { state.x = b.dataset.x; update(); }));
for (const [id, k] of [['r3R', 'R3'], ['r1R', 'R1'], ['r2R', 'R2'], ['xR', 'Rx']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
// つりあう値の近くでピタッと止まるように、可変抵抗のスナップにつりあいの値を入れる
function setSnap() { const v = (state.R1 * Rx()) / state.R2; $('r3R').dataset.snap = String(Math.round(v * 10) / 10); }
for (const id of ['r1R', 'r2R', 'xR']) $(id).addEventListener('input', setSnap);
document.querySelectorAll('#xSeg button').forEach((b) => b.addEventListener('click', setSnap));
setSnap();
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('wheatstone', (v, { entered }) => {
  if (entered) { if (MYS[v.mystery] || v.mystery === 'free') state.x = v.mystery; const r3 = Number(v.R3); if (v.R3 !== null && v.R3 !== '' && v.R3 !== undefined && Number.isFinite(r3)) state.R3 = r3; setSnap(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
