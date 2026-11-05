'use strict';

/*
 * ボタンの大きさと押しやすさ（情報Ⅰ (2)）
 * 生徒自身が丸を押す時間を実測し、最小二乗法で時間 ＝ a ＋ b × ID を求める。
 */
const { $, canvas, chart, range, rng, num } = window.Kit;
const { hideable, redrawer, COLORS, FONT, fmt } = window.Plot;
const SIZES = [14, 24, 40, 70, 110];
const state = { running: false, target: null, last: null, t0: 0, n: 0, total: 20, data: [], miss: 0, w: 44, d: 300 };
const lesson = { answer: 'show' };
const cv = $('cv');
let R = rng(Date.now() & 0xffff);
function place() {
  const r = cv.getBoundingClientRect(), s = R.pick(SIZES), pad = s / 2 + 6;
  for (let k = 0; k < 40; k++) {
    const x = pad + R() * (r.width - pad * 2), y = pad + R() * (r.height - pad * 2);
    if (!state.last || Math.hypot(x - state.last[0], y - state.last[1]) > 60) { state.target = { x, y, s }; break; }
  }
  state.t0 = performance.now(); draw();
}
function draw() {
  const { ctx, W, H } = canvas(cv);
  if (!state.running) { ctx.fillStyle = COLORS.soft; ctx.font = `700 16px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(state.data.length ? '終わり！　右のグラフを見てみよう' : '「はかる」を押すと丸が出ます', W / 2, H / 2); return; }
  const t = state.target; if (!t) return;
  ctx.fillStyle = COLORS.main; ctx.beginPath(); ctx.arc(t.x, t.y, t.s / 2, 0, 7); ctx.fill();
}
function fitLine() {
  const n = state.data.length; if (n < 4) return null;
  const mx = state.data.reduce((a, d) => a + d.id, 0) / n, my = state.data.reduce((a, d) => a + d.ms, 0) / n;
  let sxy = 0, sxx = 0, syy = 0; for (const d of state.data) { sxy += (d.id - mx) * (d.ms - my); sxx += (d.id - mx) ** 2; syy += (d.ms - my) ** 2; }
  if (sxx < 1e-6) return null;
  const b = sxy / sxx, a = my - b * mx, r = syy > 0 ? sxy / Math.sqrt(sxx * syy) : 0;
  return { a, b, r };
}
function drawChart() {
  const { ctx, W, H } = canvas($('chart')), f = fitLine(), hidden = lesson.answer !== 'show';
  const series = hidden ? [] : [{ data: state.data.map((d) => [d.id, d.ms]), color: COLORS.main, noLine: true, dots: 4 }];
  if (!hidden && f) series.push({ data: [[0, f.a], [6, f.a + 6 * f.b]], color: COLORS.warm });
  const ymax = Math.max(1000, ...state.data.map((d) => d.ms)) * 1.05;
  chart(ctx, { x: 0, y: 0, w: W, h: H }, { x: [0, 6], y: [0, ymax], xTicks: 1, xLabel: 'むずかしさ ID', yLabel: '時間（ミリ秒）', padL: 44, series });
}
const redraw = redrawer(() => { draw(); drawChart(); });
function update() {
  $('prog').textContent = `${state.data.length} 回（ミス ${state.miss}）`;
  $('wR').value = state.w; $('wV').textContent = `${Math.round(state.w)}px`; $('dR').value = state.d; $('dV').textContent = `${Math.round(state.d)}px`;
  const f = fitLine(), hidden = lesson.answer !== 'show', a = f ? f.a : 100, b = f ? f.b : 150;
  $('fit').innerHTML = f ? `時間 ＝ <b id="fa"></b> ＋ <b id="fb"></b> × ID　（相関係数 <b id="fr"></b>）` : `<span class="note">4 回以上はかると式が出ます。</span>`;
  if (f) { hideable($('fa'), `${Math.round(f.a)}`, hidden); hideable($('fb'), `${Math.round(f.b)}`, hidden); hideable($('fr'), fmt(f.r, 2), hidden); }
  const id = Math.log2(state.d / state.w + 1);
  $('pred').innerHTML = `ID ＝ log₂(${Math.round(state.d)} ÷ ${Math.round(state.w)} ＋ 1) ＝ ${id.toFixed(2)}<br>${f ? '自分の式' : '例（a＝100, b＝150）'}で ${Math.round(a)} ＋ ${Math.round(b)} × ${id.toFixed(2)} ＝ <b id="pt"></b>`;
  hideable($('pt'), `${Math.round(a + b * id)} ミリ秒`, hidden);
  redraw();
}
cv.addEventListener('pointerdown', (e) => {
  if (!state.running || !state.target) return;
  const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, t = state.target;
  if (Math.hypot(x - t.x, y - t.y) > t.s / 2) { state.miss++; update(); return; }
  const ms = performance.now() - state.t0;
  if (state.last) { const d = Math.hypot(t.x - state.last[0], t.y - state.last[1]); state.data.push({ id: Math.log2(d / t.s + 1), ms, d, s: t.s }); state.n++; }
  state.last = [x, y];
  if (state.n >= state.total) { state.running = false; state.target = null; update(); return; }
  place(); update();
});
$('startBtn').addEventListener('click', () => { state.running = true; state.n = 0; state.last = null; R = rng(Date.now() & 0xffff); place(); update(); });
$('clearBtn').addEventListener('click', () => { state.data = []; state.miss = 0; state.running = false; state.target = null; state.last = null; update(); });
range('wR', (v) => { state.w = v; update(); });
range('dR', (v) => { state.d = v; update(); });
new ResizeObserver(redraw).observe($('arena'));
update();
window.Steps.init('fitts-law', (v, { entered }) => {
  if (entered) { if (num(v.w)) state.w = num(v.w); if (num(v.d)) state.d = num(v.d); if (num(v.total)) state.total = num(v.total); }
  lesson.answer = v.answer;
  update();
});
