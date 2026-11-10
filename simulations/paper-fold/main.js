'use strict';

/*
 * 紙を折ると月まで届く？ n 回折った厚さ ＝ t × 2ⁿ。足していく場合は t × (n ＋ 1)。
 * 身近なものの高さ・距離（メートル）と、こえるのに必要な回数 ⌈log₂(高さ ÷ t)⌉ を出す。
 * 1 方向に n 回折るのに必要な紙の長さ（ギャリヴァン 2002）：L ＝ (πt/6)(2ⁿ ＋ 4)(2ⁿ − 1)
 */
const { $, canvas, seg, num, big } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const MARKS = [['ノートの厚さ', 0.005], ['人の背の高さ', 1.6], ['学校の校舎', 15], ['東京スカイツリー', 634], ['富士山', 3776], ['エベレスト', 8849], ['国際宇宙ステーション', 400e3], ['月', 384400e3], ['太陽', 1.496e11], ['いちばん近い恒星', 4.0e16]];
const state = { t: 0.1, n: 10, scale: 'log', my: 7 };
const lesson = { answer: 'show' };
const cv = $('cv');
const thick = (n) => (state.t / 1000) * 2 ** n;
const fmt = (m) => (m >= 1e15 ? `${big(m / 9.461e15)} 光年` : m >= 1e3 ? `${big(m / 1000)} km` : m >= 1 ? `${Number(m.toPrecision(3))} m` : m >= 0.01 ? `${Number((m * 100).toPrecision(3))} cm` : `${Number((m * 1000).toPrecision(3))} mm`);
const need = (h) => Math.ceil(Math.log2(h / (state.t / 1000)));
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', log = state.scale === 'log', nmax = log ? 60 : Math.max(12, state.n + 2);
  const yTop = log ? 17 : Math.max(thick(state.n), state.t / 1000 * (nmax + 1)) * 1.1, yLo = log ? -5 : 0;
  const tr = (v) => (log ? Math.log10(Math.max(v, 1e-9)) : v);
  const ch = window.Kit.chart(ctx, { x: 0, y: 0, w: W, h: H }, { x: [0, nmax], y: [yLo, yTop], xLabel: '折った回数', yLabel: log ? '厚さ（10 の何乗 m）' : '厚さ（m）', xTicks: log ? 10 : 2, padL: 50, yFmt: log ? (v) => (v === 0 ? '1 m' : `10^${v}`) : undefined, yTicks: log ? 5 : undefined,
    series: [{ data: Array.from({ length: nmax + 1 }, (_, n) => [n, tr((state.t / 1000) * (n + 1))]), color: COLORS.second, width: 2 }, ...(hide ? [] : [{ data: Array.from({ length: Math.min(nmax, 60) * 4 + 1 }, (_, i) => [i / 4, tr(thick(i / 4))]), color: COLORS.warm, width: 2.6 }])] });
  if (log) { ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; MARKS.forEach(([n, h]) => { const y = ch.Y(Math.log10(h)); if (y < ch.y1 || y > ch.y0) return; ctx.strokeStyle = '#d5dae1'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(ch.x0, y); ctx.lineTo(ch.x1, y); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#5b6672'; ctx.fillText(`${n}${hide ? '' : `（${need(h)} 回）`}`, ch.x1 - 2, y - 6); }); }
  ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.arc(ch.X(state.n), ch.Y(tr(thick(state.n))), 6, 0, 7); ctx.fill();
  if (state.n <= nmax) { ctx.strokeStyle = '#1f2933'; ctx.beginPath(); ctx.moveTo(ch.X(state.n), ch.y1); ctx.lineTo(ch.X(state.n), ch.y0); ctx.stroke(); }
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', T = thick(state.n), pass = MARKS.filter(([, h]) => T >= h).pop(), next = MARKS.find(([, h]) => T < h), L = ((Math.PI * state.t / 1000) / 6) * (2 ** state.my + 4) * (2 ** state.my - 1);
  $('nR').value = state.n; $('nV').textContent = `${state.n} 回`; $('tR').value = state.t; $('tV').textContent = `${state.t} mm`; $('myR').value = state.my; $('myV').textContent = `${state.my} 回`;
  $('stats').innerHTML = [['厚さ', hide ? '？' : fmt(T)], ['足していくと', fmt((state.t / 1000) * (state.n + 1))], ['こえたもの', hide ? '？' : pass ? pass[0] : 'まだない'], ['月まで', `${need(384400e3)} 回`]].map(([k, v]) => `<div class="stat"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
  $('calc').innerHTML = hide ? `${state.n} 回折ると、どれくらいの厚さになると思う？` : `${state.t} mm × 2^${state.n} ＝ ${state.t} × ${big(2 ** state.n)} ＝ ${fmt(T)}${next ? `<br>次は「${next[0]}（${fmt(next[1])}）」。あと ${need(next[1]) - state.n} 回` : ''}<br>月（38 万 km）まで：log₂(384,400,000 m ÷ ${state.t / 1000} m) ＝ ${Math.log2(384400e3 / (state.t / 1000)).toFixed(2)} → ${need(384400e3)} 回<br>${state.my} 回折るのに、1 方向なら長さ (π × ${state.t} mm ÷ 6) × (2^${state.my} ＋ 4) × (2^${state.my} − 1) ＝ ${fmt(L)} の紙が必要`;
  redraw();
}
const setScale = seg('scaleSeg', (v) => { state.scale = v; render(); });
$('foldBtn').addEventListener('click', () => { state.n = Math.min(60, state.n + 1); render(); });
$('unfoldBtn').addEventListener('click', () => { state.n = 0; render(); });
[['n', 'nR'], ['t', 'tR'], ['my', 'myR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); render(); }));
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('paper-fold', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    ['n', 't', 'my'].forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); });
    if (v.scale === 'log' || v.scale === 'lin') { state.scale = v.scale; setScale(v.scale); }
  }
  render();
});
