'use strict';

/*
 * 使い捨てカイロ。鉄の酸化 4Fe ＋ 3O₂ → 2Fe₂O₃ の反応熱（1648 kJ ÷ 4 mol ＝ 412 kJ/mol、鉄 1 g で 7.38 kJ）を使う。
 *   熱の出る速さ P ＝ 6 W × 空気の通りやすさ × (残りの鉄)^(2/3) × k/(1 ＋ k) × (食塩水なしは 0.08)
 *   k ＝ 10·exp(Ea/R·(1/313 − 1/T))、Ea ＝ 30 kJ/mol（冷たいと反応がおそい）
 *   温度：C·dT/dt ＝ P − h·(T − まわりの温度)、C ＝ 80 J/K。h はポケット 0.12・風の中 0.35・くつの中 0.10 W/K。くつの中は空気が少ないので通りやすさ × 0.35。
 * 10 秒ごとに 24 時間分を計算する。係数はふつうのカイロ（最高 50〜60℃）に近くなるように決めた例。
 */
const { $, canvas, seg, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const PLACE = { pocket: ['ポケットの中', 0.12, 1], wind: ['外の風の中', 0.35, 1], shoe: ['くつの中', 0.1, 0.35], bag: ['しめたふくろの中', 0.12, 0] };
const QFE = 412000 / 55.85; // J/g
const state = { place: 'pocket', fe: 30, perm: 1, salt: true, te: 10, stop: 0 };
const lesson = { answer: 'show' };
const cv = $('cv');
function simulate() {
  const [, h, pf] = PLACE[state.place], C = 80, dt = 10, rows = [];
  let T = state.te, X = 0, tmax = T, above = 0, heat = 0;
  for (let s = 0; s <= 24 * 3600; s += dt) {
    const hr = s / 3600, open = !(state.stop > 0 && hr >= state.stop);
    const k = 10 * Math.exp((30000 / 8.314) * (1 / 313 - 1 / (T + 273.15)));
    const P = open ? 6 * state.perm * pf * Math.pow(Math.max(0, 1 - X), 2 / 3) * (k / (1 + k)) * (state.salt ? 1 : 0.08) : 0;
    X = Math.min(1, X + (P * dt) / (QFE * state.fe)); heat += P * dt;
    T += ((P - h * (T - state.te)) * dt) / C;
    if (T > tmax) tmax = T; if (T >= 40) above += dt;
    if (s % 300 === 0) rows.push([hr, T, 1 - X, P]);
  }
  return { rows, tmax, above: above / 3600, heat, X };
}
const parse = () => $('dIn').value.split('\n').map((l) => l.trim().split(/[\s,、]+/).map(Number)).filter((p) => p.length >= 2 && p.every(Number.isFinite));

function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', R = simulate(), D = parse();
  const top = Math.max(70, R.tmax + 8, ...D.map((d) => d[1] + 5)), lo = Math.min(-10, state.te - 5);
  const ch = window.Kit.chart(ctx, { x: 0, y: 0, w: W, h: H }, { x: [0, 24], y: [lo, top], xLabel: '時間', yLabel: '温度（℃）', xTicks: 4, padL: 44, series: [...(hide ? [] : [{ data: R.rows.map((r) => [r[0], r[1]]), color: COLORS.red, width: 2.6 }]), { data: D, color: '#1f2933', noLine: true, dots: 4 }] });
  ctx.save(); ctx.beginPath(); ctx.rect(ch.x0, ch.y1, ch.x1 - ch.x0, ch.y0 - ch.y1); ctx.clip();
  if (!hide) { ctx.strokeStyle = '#8a6d3b'; ctx.setLineDash([5, 4]); ctx.beginPath(); R.rows.forEach(([t, , f], i) => { const y = ch.Y(lo + f * (top - lo)); if (i) ctx.lineTo(ch.X(t), y); else ctx.moveTo(ch.X(t), y); }); ctx.stroke(); ctx.setLineDash([]); }
  ctx.strokeStyle = '#e2703a'; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(ch.x0, ch.Y(40)); ctx.lineTo(ch.x1, ch.Y(40)); ctx.stroke(); ctx.setLineDash([]);
  if (state.stop > 0) { ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(ch.X(state.stop), ch.y1); ctx.lineTo(ch.X(state.stop), ch.y0); ctx.stroke(); }
  ctx.restore();
  ctx.font = '11px sans-serif'; ctx.textAlign = 'right'; ctx.fillStyle = '#e2703a'; ctx.fillText('40℃', ch.x1 - 2, ch.Y(40) - 3);
  if (!hide) { ctx.fillStyle = '#8a6d3b'; ctx.fillText('残っている鉄（上が 100%）', ch.x1 - 2, ch.y1 + 12); }
  if (state.stop > 0) { ctx.fillStyle = '#5b6672'; ctx.textAlign = 'left'; ctx.fillText('ふくろに入れた', ch.X(state.stop) + 3, ch.y1 + 26); }
}
const redraw = redrawer(draw);

function render() {
  const hide = lesson.answer !== 'show', R = simulate(), q = (s) => (hide ? '？' : s), used = state.fe * R.X, molFe = used / 55.85, o2 = molFe * 0.75, airL = (o2 * 24.0) / 0.21;
  [['feR', 'feV', state.fe, `${state.fe} g`], ['permR', 'permV', state.perm, state.perm.toFixed(2)], ['teR', 'teV', state.te, `${state.te}℃`], ['stopR', 'stopV', state.stop, state.stop ? `${state.stop.toFixed(1)} 時間後` : '入れない']].forEach(([a, b, x, s]) => { $(a).value = x; $(b).textContent = s; });
  $('saltBtn').setAttribute('aria-pressed', String(state.salt));
  $('stats').innerHTML = [['最高温度', q(`${R.tmax.toFixed(1)}℃`)], ['40℃ 以上の時間', q(`${R.above.toFixed(1)} 時間`)], ['出た熱（24 時間）', q(`${(R.heat / 1000).toFixed(0)} kJ`)], ['さびた鉄', q(`${(R.X * 100).toFixed(0)}%`)]].map(([k, v]) => `<div class="stat"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
  $('calc').innerHTML = hide ? '何℃くらいまで上がって、何時間温かいと思う？' : `鉄 ${state.fe} g が全部さびると ${state.fe} ÷ 55.85 × 412 ＝ ${((state.fe / 55.85) * 412).toFixed(0)} kJ<br>24 時間で ${used.toFixed(1)} g（${molFe.toFixed(3)} mol）がさびた → 酸素 ${o2.toFixed(3)} mol ＝ 約 ${(o2 * 24).toFixed(1)} L（空気なら ${airL.toFixed(0)} L）を使った<br>${PLACE[state.place][0]}：熱のにげやすさ ${PLACE[state.place][1]} W/℃${PLACE[state.place][2] < 1 ? `、酸素が入りにくい（× ${PLACE[state.place][2]}）` : ''}${R.tmax > 70 ? '<br><b>熱くなりすぎて危ない。すぐに終わってしまう。</b>' : ''}`;
  redraw();
}
const setPlace = seg('placeSeg', (v) => { state.place = v; render(); });
[['fe', 'feR'], ['perm', 'permR'], ['te', 'teR'], ['stop', 'stopR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); render(); }));
$('saltBtn').addEventListener('click', () => { state.salt = !state.salt; render(); });
$('dIn').addEventListener('input', redraw);
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('hand-warmer', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (PLACE[v.place]) { state.place = v.place; setPlace(v.place); }
    ['fe', 'perm', 'te', 'stop'].forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); });
    if (v.salt === 'on' || v.salt === 'off') state.salt = v.salt === 'on';
    if (v.data) $('dIn').value = v.data.trim() === '-' ? '' : String(v.data).replace(/\s*\/\s*/g, '\n');
  }
  render();
});
