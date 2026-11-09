'use strict';

/*
 * コーヒーの冷め方。ニュートンの冷却の法則 T(t) ＝ Ta ＋ (T0 − Ta)e^(−kt) と、まぜたときの温度（熱容量を同じとした量の重みつき平均）で、ミルクを先に入れる・決まった時刻に入れるの 2 通りの温度の変化を本当に計算する。ミルクは冷蔵庫に入れたまま（温度一定）。測ったデータからは ln(T − Ta) の直線の当てはめで k を求める。
 */
const { $, canvas, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const state = { t0: 90, tm: 5, w: 20, ta: 20, k: 0.04, td: 10, mt: 10, data: [], fitK: null };
const lesson = { answer: 'show' };
const cv = $('cv');
const cool = (T, t) => state.ta + (T - state.ta) * Math.exp(-state.k * t);
const mix = (T) => (1 - state.w / 100) * T + (state.w / 100) * state.tm;
function curveA(t) { return cool(mix(state.t0), t); }
function curveB(t) { const mt = Math.min(state.mt, state.td); if (t < mt) return cool(state.t0, t); return cool(mix(cool(state.t0, mt)), t - mt); }
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', L = 44, R = W - 12, T = 12, B = H - 24, tmax = 30, X = (t) => L + (t / tmax) * (R - L), lo = Math.min(state.ta, state.tm, ...state.data.map((d) => d[1])) - 5, hi = Math.max(state.t0, ...state.data.map((d) => d[1])) + 5, Y = (v) => B - ((v - lo) / (hi - lo)) * (B - T);
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, B); ctx.lineTo(R, B); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; for (let v = Math.ceil(lo / 10) * 10; v <= hi; v += 10) ctx.fillText(`${v}℃`, L - 3, Y(v) + 3); ctx.textAlign = 'center'; [0, 10, 20, 30].forEach((t) => ctx.fillText(`${t} 分`, X(t), H - 8));
  ctx.strokeStyle = '#9aa5b1'; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(L, Y(state.ta)); ctx.lineTo(R, Y(state.ta)); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#5b6672'; ctx.textAlign = 'left'; ctx.fillText('部屋の温度', L + 4, Y(state.ta) - 3);
  if (!hide) { [[curveA, COLORS.warm], [curveB, COLORS.main]].forEach(([f, col]) => { ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.beginPath(); for (let i = 0; i <= 600; i++) { const t = (i / 600) * tmax; if (i) ctx.lineTo(X(t), Y(f(t))); else ctx.moveTo(X(t), Y(f === curveA ? state.t0 : f(t))); } ctx.stroke(); ctx.lineWidth = 1; }); }
  ctx.strokeStyle = '#1f2933'; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(X(state.td), T); ctx.lineTo(X(state.td), B); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#1f2933'; ctx.textAlign = 'center'; ctx.fillText('飲む', X(state.td), T + 8);
  state.data.forEach(([t, v]) => { ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(X(t), Y(v), 4, 0, 7); ctx.fill(); });
  ctx.font = '700 11px sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = COLORS.warm; ctx.fillText('先に入れる', X(1), Y(curveA(1)) - 8); ctx.fillStyle = COLORS.main; ctx.fillText('あとで入れる', X(Math.min(state.mt, state.td) * 0.4 + 0.5), Y(curveB(Math.min(state.mt, state.td) * 0.4 + 0.5)) - 8);
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', a = curveA(state.td), b = curveB(state.td), mt = Math.min(state.mt, state.td);
  [['t0', 't0R', 't0V', '℃'], ['tm', 'tmR', 'tmV', '℃'], ['w', 'wR', 'wV', '%'], ['ta', 'taR', 'taV', '℃']].forEach(([k, r, v, u]) => { $(r).value = state[k]; $(v).textContent = `${state[k]}${u}`; });
  $('kR').value = state.k; $('kV').textContent = `${state.k.toFixed(3)} /分`; $('tdR').value = state.td; $('tdV').textContent = `${state.td.toFixed(1)} 分`; $('mtR').value = state.mt; $('mtV').textContent = `${mt.toFixed(1)} 分`;
  $('sA').textContent = hide ? '？' : `${a.toFixed(1)}℃`; $('sB').textContent = hide ? '？' : `${b.toFixed(1)}℃`; $('sW').textContent = hide ? '？' : Math.abs(a - b) < 0.05 ? 'ほぼ同じ' : a < b ? '先に入れる' : 'あとで入れる';
  const tb = cool(state.t0, mt);
  $('calc').innerHTML = hide ? 'どちらが冷めていると思う？ 予想してから開こう。' : `先に入れる：まぜて ${mix(state.t0).toFixed(1)}℃ → ${state.td.toFixed(1)} 分後 ${state.ta} ＋ (${mix(state.t0).toFixed(1)} − ${state.ta}) × e^(−${state.k.toFixed(3)}×${state.td.toFixed(1)}) ＝ ${a.toFixed(1)}℃<br>あとで入れる：${mt.toFixed(1)} 分で ${tb.toFixed(1)}℃ → まぜて ${mix(tb).toFixed(1)}℃ → ${state.td.toFixed(1)} 分に ${b.toFixed(1)}℃<br>まぜた温度 ＝ コーヒー ${100 - state.w}% × 温度 ＋ ミルク ${state.w}% × ${state.tm}℃${state.fitK !== null ? `<br>測ったデータから：k ≒ ${state.fitK.toFixed(4)} /分（部屋の温度 ${state.ta}℃ として）` : ''}`;
  redraw();
}
function fit() { const D = $('dIn').value.split('\n').map((l) => l.trim().split(/[\s,、]+/).map(Number)).filter((p) => p.length >= 2 && p.every(Number.isFinite) && p[1] > state.ta + 0.5); state.data = D.map((p) => [p[0], p[1]]); if (D.length < 2) { state.fitK = null; render(); $('calc').innerHTML += '<br>2 つ以上、部屋の温度より高いデータを入れよう。'; return; } const xs = D.map((p) => p[0]), ys = D.map((p) => Math.log(p[1] - state.ta)), n = xs.length, mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n, sl = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / xs.reduce((a, x) => a + (x - mx) ** 2, 0); state.fitK = -sl; if (state.fitK > 0.001 && state.fitK < 0.5) { state.k = +state.fitK.toFixed(4); state.t0 = Math.round(Math.min(100, Math.max(50, state.ta + Math.exp(my - sl * mx)))); } render(); }
$('fitBtn').addEventListener('click', fit);
[['t0', 't0R'], ['tm', 'tmR'], ['w', 'wR'], ['ta', 'taR'], ['k', 'kR'], ['td', 'tdR'], ['mt', 'mtR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); render(); }));
$('dIn').value = '0 82\n2 74\n4 67.5\n6 62\n8 57.5\n10 53.5';
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('coffee-cooling', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { ['t0', 'tm', 'w', 'ta', 'k', 'td', 'mt'].forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); }); if (v.fit) fit(); }
  render();
});
