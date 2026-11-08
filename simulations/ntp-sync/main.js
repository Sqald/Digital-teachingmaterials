'use strict';

/*
 * 時計を合わせる（NTP）。本当の時刻 t、あなたの時計 t＋θ、サーバの時計 t として、行き d1・帰り d2（ゆらぎつき）で 4 つの時刻を本当に作り、オフセット＝((T2−T1)＋(T3−T4))/2、遅延＝(T4−T1)−(T3−T2) を計算する。
 */
const { $, canvas, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const state = { th: 750, d1: 40, d2: 40, jit: 0, rec: [], fixed: 0, seed: 1 };
const lesson = { answer: 'show' };
const cv = $('cv');
let R = rng(1), t0 = 100000;
function ask() {
  const d1 = state.d1 + state.jit * R(), d2 = state.d2 + state.jit * R(), proc = 2 + R() * 3, th = state.th - state.fixed;
  const T1 = t0 + th, T2 = t0 + d1, T3 = T2 + proc, T4 = t0 + d1 + proc + d2 + th;
  t0 += 1000;
  state.rec.push({ T1, T2, T3, T4, off: ((T2 - T1) + (T3 - T4)) / 2, del: (T4 - T1) - (T3 - T2), d1, d2, th });
}
const best = () => state.rec.reduce((b, r) => (!b || r.del < b.del ? r : b), null);
function draw() {
  const { ctx, W, H } = canvas(cv), r = state.rec[state.rec.length - 1], hide = lesson.answer !== 'show';
  const xa = W * 0.18, xb = W * 0.82, top = 30, bot = H - 20;
  ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(xa, top); ctx.lineTo(xa, bot); ctx.moveTo(xb, top); ctx.lineTo(xb, bot); ctx.stroke(); ctx.lineWidth = 1;
  ctx.fillStyle = COLORS.ink; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('あなたの端末', xa, top - 12); ctx.fillText('時刻サーバ', xb, top - 12);
  if (!r) { ctx.font = '12px sans-serif'; ctx.fillText('「問い合わせる」を押そう', W / 2, H / 2); return; }
  const span = r.d1 + r.d2 + 10, Y = (ms) => top + 10 + (ms / span) * (bot - top - 30), p = r.T3 - r.T2;
  const y1 = Y(0), y2 = Y(r.d1), y3 = Y(r.d1 + p), y4 = Y(r.d1 + p + r.d2);
  const arrow = (x1, y1_, x2, y2_, c) => { ctx.strokeStyle = c; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x1, y1_); ctx.lineTo(x2, y2_); ctx.stroke(); const a = Math.atan2(y2_ - y1_, x2 - x1); ctx.beginPath(); ctx.moveTo(x2, y2_); ctx.lineTo(x2 - 10 * Math.cos(a - 0.4), y2_ - 10 * Math.sin(a - 0.4)); ctx.lineTo(x2 - 10 * Math.cos(a + 0.4), y2_ - 10 * Math.sin(a + 0.4)); ctx.fillStyle = c; ctx.fill(); ctx.lineWidth = 1; };
  arrow(xa, y1, xb, y2, COLORS.main); arrow(xb, y3, xa, y4, COLORS.warm);
  ctx.font = '12px ui-monospace, monospace'; ctx.fillStyle = COLORS.ink; ctx.textAlign = 'right'; ctx.fillText(`T1 ＝ ${r.T1.toFixed(1)}`, xa - 8, y1 + 4); ctx.fillText(`T4 ＝ ${r.T4.toFixed(1)}`, xa - 8, y4 + 4);
  ctx.textAlign = 'left'; ctx.fillText(`T2 ＝ ${r.T2.toFixed(1)}`, xb + 8, y2 + 4); ctx.fillText(`T3 ＝ ${r.T3.toFixed(1)}`, xb + 8, y3 + 4);
  ctx.font = '11px sans-serif'; ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center';
  if (!hide) { ctx.fillText(`行き ${r.d1.toFixed(1)} ms`, (xa + xb) / 2, (y1 + y2) / 2 - 8); ctx.fillText(`帰り ${r.d2.toFixed(1)} ms`, (xa + xb) / 2, (y3 + y4) / 2 + 14); }
  ctx.fillText('時刻はミリ秒。下へ行くほどあと', W / 2, bot + 12);
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', r = state.rec[state.rec.length - 1], b = best();
  [['th', 'oR', 'oV'], ['d1', 'aR', 'aV'], ['d2', 'bR', 'bV'], ['jit', 'jR', 'jV']].forEach(([k, s, v]) => { $(s).value = state[k]; $(v).textContent = `${state[k]} ms`; });
  $('tb').innerHTML = state.rec.length ? `<tr><th>#</th><th class="num">往復</th><th class="num">直す量</th></tr>${state.rec.map((x, i) => `<tr class="${x === b ? 'on' : ''}"><td>${i + 1}</td><td class="num">${x.del.toFixed(1)} ms</td><td class="num">${hide ? '？' : `${x.off >= 0 ? '+' : ''}${x.off.toFixed(1)} ms`}</td></tr>`).join('')}` : '';
  if (!r) { ['sOff', 'sDel', 'sErr'].forEach((id) => { $(id).textContent = '—'; }); $('calc').textContent = '問い合わせると、4 つの時刻から計算する。'; redraw(); return; }
  const use = b, err = use.th + use.off;
  $('sOff').textContent = hide ? '？' : `${use.off >= 0 ? '+' : ''}${use.off.toFixed(1)} ms`; $('sDel').textContent = `${use.del.toFixed(1)} ms`;
  $('sErr').textContent = hide ? '？' : `${err >= 0 ? '+' : ''}${err.toFixed(1)} ms`; $('sErr').className = `v ${hide ? '' : Math.abs(err) < 5 ? 'good' : 'bad'}`;
  $('calc').innerHTML = hide ? '予想してから開こう。' : `${state.rec.length > 1 ? `往復が一番短かった #${state.rec.indexOf(use) + 1} を使う<br>` : ''}往復 ＝ (T4 − T1) − (T3 − T2) ＝ (${use.T4.toFixed(1)} − ${use.T1.toFixed(1)}) − (${use.T3.toFixed(1)} − ${use.T2.toFixed(1)}) ＝ ${use.del.toFixed(1)} ms<br>直す量 ＝ ((T2 − T1) ＋ (T3 − T4)) ÷ 2 ＝ ((${(use.T2 - use.T1).toFixed(1)}) ＋ (${(use.T3 - use.T4).toFixed(1)})) ÷ 2 ＝ <b>${use.off.toFixed(1)} ms</b><br>行きと帰りの差の半分 ＝ (${use.d1.toFixed(1)} − ${use.d2.toFixed(1)}) ÷ 2 ＝ ${((use.d1 - use.d2) / 2).toFixed(1)} ms だけまちがえる`;
  redraw();
}
$('askBtn').addEventListener('click', () => { ask(); render(); });
$('eightBtn').addEventListener('click', () => { for (let i = 0; i < 8; i++) ask(); render(); });
$('fixBtn').addEventListener('click', () => { const b = best(); if (!b) return; state.fixed -= b.off; state.rec = []; render(); $('calc').innerHTML = `時計を ${(-b.off).toFixed(1)} ms ${b.off < 0 ? '遅らせた' : '進めた'}。もう一度問い合わせて確かめよう。`; });
$('clrBtn').addEventListener('click', () => { state.rec = []; render(); });
[['th', 'oR'], ['d1', 'aR'], ['d2', 'bR'], ['jit', 'jR']].forEach(([k, s]) => $(s).addEventListener('input', (e) => { state[k] = Number(e.target.value); if (k === 'th') state.fixed = 0; state.rec = []; render(); }));
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('ntp-sync', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (num(v.th) !== null) state.th = num(v.th); if (num(v.d1)) state.d1 = num(v.d1); if (num(v.d2)) state.d2 = num(v.d2); if (num(v.jit) !== null) state.jit = num(v.jit); state.rec = []; state.fixed = 0; R = rng(++state.seed); }
  render();
});
