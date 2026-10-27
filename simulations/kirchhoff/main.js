'use strict';

/*
 * キルヒホッフの法則（物理 (3) 電気回路）
 * 左の枝：E₁ と R₁、右の枝：E₂ と R₂、まん中：R₃。電流は I₁・I₂ を上向き、I₃ を下向きと仮に決める。
 * 上の分かれ目の電位 V（下を 0）：(E₁ − V)/R₁ ＋ (E₂ − V)/R₂ ＝ V/R₃。E₂ を逆向きにすると −E₂ として計算する。
 */

const { hideable, fmt, redrawer } = window.Plot;
const C = window.Circuit;
const $ = (id) => document.getElementById(id);
const state = { E1: 6, E2: 3, R1: 2, R2: 4, R3: 4, flip: false, flow: true, loop: false };
const lesson = { answer: 'show', lock: false };
function solve() {
  const { E1, R1, R2, R3 } = state, E2 = state.flip ? -state.E2 : state.E2;
  const V = (E1 / R1 + E2 / R2) / (1 / R1 + 1 / R2 + 1 / R3);
  return { V, E2, I1: (E1 - V) / R1, I2: (E2 - V) / R2, I3: V / R3 };
}
let t = 0;
const cv = $('plane');
function draw() {
  const c = C.begin(cv), { W, H } = c, hidden = lesson.answer !== 'show', S = solve();
  const xL = W * 0.16, xM = W * 0.5, xR = W * 0.84, y0 = H * 0.16, y1 = H * 0.84, ym = (y0 + y1) / 2;
  if (state.loop) { c.ctx.fillStyle = 'rgba(31,122,209,0.07)'; c.ctx.fillRect(xL + 8, y0 + 8, xM - xL - 16, y1 - y0 - 16); c.ctx.fillStyle = 'rgba(35,136,91,0.08)'; c.ctx.fillRect(xM + 8, y0 + 8, xR - xM - 16, y1 - y0 - 16); C.label(c, 'ループ ①', (xL + xM) / 2, ym, { color: '#1f7ad1', size: 13 }); C.label(c, 'ループ ②', (xM + xR) / 2, ym, { color: '#23885b', size: 13 }); }
  C.wire(c, [[xL, y0], [xR, y0]]); C.wire(c, [[xL, y1], [xR, y1]]);
  C.battery(c, [xL, y0], [xL, ym], `E₁ ${fmt(state.E1, 1)} V`, { plus: 'a', side: -1, offset: 46 });
  C.resistor(c, [xL, ym], [xL, y1], `R₁ ${fmt(state.R1, 1)} Ω`, { side: -1, offset: 36 });
  C.battery(c, [xR, y0], [xR, ym], `E₂ ${fmt(state.E2, 1)} V`, { plus: state.flip ? 'b' : 'a', side: 1, offset: 46 });
  C.resistor(c, [xR, ym], [xR, y1], `R₂ ${fmt(state.R2, 1)} Ω`, { side: 1, offset: 36 });
  C.resistor(c, [xM, y0], [xM, y1], `R₃ ${fmt(state.R3, 1)} Ω`, { side: 1, offset: 36 });
  for (const [x, y] of [[xM, y0], [xM, y1]]) { c.ctx.fillStyle = '#1f2933'; c.ctx.beginPath(); c.ctx.arc(x, y, 4, 0, 7); c.ctx.fill(); }
  const show = !hidden;
  const val = (I) => (show ? `${fmt(I, 3)} A` : '？');
  C.arrowOn(c, [xL, y1 - 30], [xL, y1 - 60], 1, `I₁ ${val(S.I1)}`, { side: 1, align: 'left' });
  C.arrowOn(c, [xR, y1 - 30], [xR, y1 - 60], 1, `I₂ ${val(S.I2)}`, { side: -1, align: 'right' });
  C.arrowOn(c, [xM, y0 + 26], [xM, y0 + 56], 1, `I₃ ${val(S.I3)}`, { side: -1, align: 'right' });
  if (state.flow && show) {
    C.flow(c, [[xL, y1], [xL, y0], [xM, y0]], S.I1, t); C.flow(c, [[xR, y1], [xR, y0], [xM, y0]], S.I2, t);
    C.flow(c, [[xM, y0], [xM, y1]], S.I3, t); C.flow(c, [[xM, y1], [xL, y1]], S.I1, t); C.flow(c, [[xM, y1], [xR, y1]], S.I2, t);
  }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', S = solve(), { E1, R1, R2, R3 } = state, e2 = S.E2;
  for (const [id, k, u] of [['e1R', 'E1', ' V'], ['e2R', 'E2', ' V'], ['r1R', 'R1', ' Ω'], ['r2R', 'R2', ' Ω'], ['r3R', 'R3', ' Ω']]) { $(id).value = state[k]; $(id.replace('R', 'V').replace(/V$/, 'V')).textContent = fmt(state[k], 1) + u; $(id).disabled = lesson.lock; }
  $('flipChk').checked = state.flip; $('flipChk').disabled = lesson.lock; $('flowChk').checked = state.flow; $('loopChk').checked = state.loop;
  const sg = (v) => (v < 0 ? `− ${fmt(-v, 1)}` : fmt(v, 1));
  $('calc').innerHTML = `第 1 法則：I₁ ＋ I₂ ＝ I₃<br>ループ ①：${fmt(E1, 1)} ＝ ${fmt(R1, 1)}I₁ ＋ ${fmt(R3, 1)}I₃<br>ループ ②：${sg(e2)} ＝ ${fmt(R2, 1)}I₂ ＋ ${fmt(R3, 1)}I₃<br>解くと：<b></b><br>向き：<span></span>`;
  hideable($('calc').querySelector('b'), `I₁ ＝ ${fmt(S.I1, 4)} A、I₂ ＝ ${fmt(S.I2, 4)} A、I₃ ＝ ${fmt(S.I3, 4)} A`, hidden);
  hideable($('calc').querySelector('span'), [['I₁', S.I1], ['I₂', S.I2], ['I₃', S.I3]].map(([n, v]) => `${n} は${Math.abs(v) < 1e-9 ? ' 0' : v > 0 ? ' 矢印の向き' : ' 矢印と逆向き'}`).join('、'), hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt; if (state.flow && lesson.answer === 'show') draw(); requestAnimationFrame(loop); }
for (const [id, k] of [['e1R', 'E1'], ['e2R', 'E2'], ['r1R', 'R1'], ['r2R', 'R2'], ['r3R', 'R3']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('flipChk').addEventListener('change', (e) => { state.flip = e.target.checked; update(); });
$('flowChk').addEventListener('change', (e) => { state.flow = e.target.checked; update(); });
$('loopChk').addEventListener('change', (e) => { state.loop = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('kirchhoff', (v, { entered }) => {
  if (entered) { for (const k of ['E1', 'E2', 'R1', 'R2', 'R3']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } if (v.flip !== undefined) state.flip = !!v.flip; if (v.loops !== undefined) state.loop = !!v.loops; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
