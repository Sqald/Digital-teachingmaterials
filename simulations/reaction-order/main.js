'use strict';

/*
 * 反応速度式と反応の次数（化学 (2) 反応速度）
 * なぞの反応：1）v ＝ 0.5[A][B]、2）v ＝ 2.0[A]²[B]、3）v ＝ 0.8[A][B]⁰（B によらない）。測定値は ±3％ の誤差をつける。
 * グラフは log v と log[A]（[B] が最初の実験と同じもの）・log[B]（[A] が同じもの）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const RX = { 1: { k: 0.5, a: 1, b: 1 }, 2: { k: 2, a: 2, b: 1 }, 3: { k: 0.8, a: 1, b: 0 } };
const state = { r: '1', A: 0.2, B: 0.2, rows: [] };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: -1.4, xmax: 0.1, ymin: -5, ymax: 1, pad: { l: 50, r: 10, t: 8, b: 24 } });
const rate = (A, B, noise = true) => { const R = RX[state.r]; return R.k * A ** R.a * B ** R.b * (noise ? 1 + (Math.random() - 0.5) * 0.06 : 1); };
function draw() {
  const hidden = lesson.answer !== 'show';
  plane.begin(); plane.grid();
  const c = plane.ctx; c.save(); c.font = `10px ${Plot.FONT}`; c.fillStyle = '#5b6672'; c.textAlign = 'center'; for (const v of [0.05, 0.1, 0.2, 0.5, 1]) c.fillText(`${v}`, plane.X(Math.log10(v)), plane.h - 6); c.textAlign = 'right'; for (let e = -5; e <= 1; e++) c.fillText(`10^${e}`, plane.pad.l - 4, plane.Y(e) + 3); c.restore();
  if (state.rows.length) {
    const r0 = state.rows[0];
    for (const row of state.rows) { if (Math.abs(row.B - r0.B) < 1e-9) plane.point(Math.log10(row.A), Math.log10(row.v), { r: 5, color: COLORS.main }); if (Math.abs(row.A - r0.A) < 1e-9) plane.point(Math.log10(row.B), Math.log10(row.v), { r: 5, color: COLORS.red, hollow: true }); }
    if (!hidden) { plane.func((x) => Math.log10(rate(10 ** x, r0.B, false)), { color: 'rgba(31,122,209,0.5)', width: 1.5, dash: [5, 4] }); plane.func((x) => Math.log10(rate(r0.A, 10 ** x, false)), { color: 'rgba(208,64,43,0.5)', width: 1.5, dash: [5, 4] }); }
  }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', R = RX[state.r];
  document.querySelectorAll('#rxSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.r === state.r); b.disabled = lesson.lock && b.dataset.r !== state.r; });
  for (const [id, k] of [['aR', 'A'], ['bR', 'B']]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = `${fmt(state[k], 2)} mol/L`; }
  $('tbl').innerHTML = state.rows.length ? `<table class="tbl"><tr><th>実験</th><th>[A]〔mol/L〕</th><th>[B]〔mol/L〕</th><th>はじめの速さ〔mol/(L·s)〕</th></tr>${state.rows.map((r, i) => `<tr><td style="text-align:center">${i + 1}</td><td>${fmt(r.A, 2)}</td><td>${fmt(r.B, 2)}</td><td>${r.v.toExponential(3)}</td></tr>`).join('')}</table>` : '<p class="stage-note">濃度を決めて「実験する」を押すと、表に記録されます。</p>';
  $('calc').innerHTML = `反応速度式：<b></b><br>速度定数 k：<span></span>`;
  hideable($('calc').querySelector('b'), `v ＝ k[A]${R.a === 1 ? '' : `^${R.a}`}${R.b === 0 ? '（B によらない）' : R.b === 1 ? '[B]' : `[B]^${R.b}`}（A について ${R.a} 次、B について ${R.b} 次）`, hidden);
  hideable($('calc').querySelector('span'), `${R.k}（単位は次数による）`, hidden);
  redraw();
}
$('runBtn').addEventListener('click', () => { state.rows.push({ A: state.A, B: state.B, v: rate(state.A, state.B) }); update(); });
$('clearBtn').addEventListener('click', () => { state.rows = []; update(); });
document.querySelectorAll('#rxSeg button').forEach((b) => b.addEventListener('click', () => { state.r = b.dataset.r; state.rows = []; update(); }));
for (const [id, k] of [['aR', 'A'], ['bR', 'B']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('reaction-order', (v, { entered }) => {
  if (entered) { if (RX[v.reaction]) state.r = v.reaction; state.rows = []; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
