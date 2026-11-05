'use strict';

/*
 * 相関と因果（情報Ⅰ (4)）。z から x, y を作るモデル：x ＝ a z ＋ e₁、y ＝ b z ＋ c x ＋ e₂。
 * 偏相関 r_xy.z を計算し、「z を除いた相関」を出す。
 */
const { $, canvas, chart, range, rng, num } = window.Kit;
const { hideable, redrawer, COLORS, FONT, fmt } = window.Plot;
const EX = {
  ice: { x: 'アイスの売上', y: '水の事故の件数', z: '気温', a: 0.85, b: 0.8, c: 0, names: ['低い', 'ふつう', '高い'] },
  shoe: { x: '靴のサイズ', y: '漢字テストの点', z: '学年', a: 0.85, b: 0.85, c: 0, names: ['低学年', '中学年', '高学年'] },
  fire: { x: '消防車の台数', y: '火事の被害額', z: '火事の大きさ', a: 0.9, b: 0.85, c: -0.15, names: ['小さい', '中くらい', '大きい'] },
  study: { x: '勉強時間', y: '点数', z: 'もともとの力', a: 0.2, b: 0.4, c: 0.7, names: ['低い', 'ふつう', '高い'] },
};
const state = { ex: 'ice', a: 0.85, b: 0.8, c: 0, n: 150, seed: 2, layer: false, pts: [] };
const lesson = { answer: 'show' };
const cv = $('cv');
function gen() { const R = rng(state.seed), out = []; for (let i = 0; i < state.n; i++) { const z = R.normal(), x = state.a * z + Math.sqrt(Math.max(0.05, 1 - state.a ** 2)) * R.normal(), y = state.b * z + state.c * x + 0.55 * R.normal(); out.push({ x, y, z, g: z < -0.43 ? 0 : z < 0.43 ? 1 : 2 }); } state.pts = out; }
const corr = (a) => { const n = a.length; if (n < 3) return 0; const mx = a.reduce((s, p) => s + p[0], 0) / n, my = a.reduce((s, p) => s + p[1], 0) / n; let xy = 0, xx = 0, yy = 0; a.forEach(([x, y]) => { xy += (x - mx) * (y - my); xx += (x - mx) ** 2; yy += (y - my) ** 2; }); return xx && yy ? xy / Math.sqrt(xx * yy) : 0; };
function draw() {
  const { ctx, W, H } = canvas(cv), e = EX[state.ex], cols = ['#1f7ad1', '#9aa5b1', '#d0402b'], hidden = lesson.answer !== 'show';
  const lim = 3.3, c = chart(ctx, { x: 0, y: 0, w: W, h: H }, { x: [-lim, lim], y: [-lim, lim], xTicks: 1, yTicks: 1, xLabel: `${e.x}（標準化）`, yLabel: e.y, padL: 36, xFmt: () => '', yFmt: () => '', series: [] });
  for (const p of state.pts) { ctx.fillStyle = state.layer ? cols[p.g] : COLORS.main; ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.arc(c.X(p.x), c.Y(p.y), 3.2, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
  const line = (arr, col, w) => { if (arr.length < 3) return; const mx = arr.reduce((s, p) => s + p.x, 0) / arr.length, my = arr.reduce((s, p) => s + p.y, 0) / arr.length; let sxy = 0, sxx = 0; arr.forEach((p) => { sxy += (p.x - mx) * (p.y - my); sxx += (p.x - mx) ** 2; }); const b = sxx ? sxy / sxx : 0, x1 = Math.max(-lim, Math.min(...arr.map((p) => p.x))), x2 = Math.min(lim, Math.max(...arr.map((p) => p.x))); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(c.X(x1), c.Y(my + b * (x1 - mx))); ctx.lineTo(c.X(x2), c.Y(my + b * (x2 - mx))); ctx.stroke(); ctx.lineWidth = 1; };
  if (!hidden) { if (state.layer) [0, 1, 2].forEach((g) => line(state.pts.filter((p) => p.g === g), cols[g], 2.5)); else line(state.pts, COLORS.ink, 2); }
  if (state.layer) { ctx.font = `12px ${FONT}`; ctx.textAlign = 'left'; e.names.forEach((n, i) => { ctx.fillStyle = cols[i]; ctx.fillText(`● ${e.z}：${n}`, c.x0 + 8, c.y1 + 14 + i * 16); }); }
}
function drawDiagram() {
  const { ctx, W, H } = canvas($('dg')), e = EX[state.ex];
  const zp = [W / 2, 22], xp = [W * 0.2, H - 22], yp = [W * 0.8, H - 22];
  const arrow = (p, q, s, col) => { const op = Math.abs(s); if (op < 0.02) return; ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1 + op * 6; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); ctx.lineWidth = 1; };
  arrow(zp, xp, state.a, COLORS.warm); arrow(zp, yp, state.b, COLORS.warm); arrow(xp, yp, state.c, COLORS.main);
  const node = (p, t, f) => { ctx.font = `700 12px ${FONT}`; const w = ctx.measureText(t).width + 18; ctx.fillStyle = f; ctx.beginPath(); ctx.roundRect(p[0] - w / 2, p[1] - 14, w, 28, 8); ctx.fill(); ctx.strokeStyle = COLORS.ink; ctx.stroke(); ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, p[0], p[1]); };
  node(zp, `z: ${e.z}`, '#fdeee6'); node(xp, `x: ${e.x}`, '#e3effb'); node(yp, `y: ${e.y}`, '#e3effb');
}
const redraw = redrawer(() => { draw(); drawDiagram(); });
function update() {
  gen();
  const e = EX[state.ex], pts = state.pts, rxy = corr(pts.map((p) => [p.x, p.y])), rxz = corr(pts.map((p) => [p.x, p.z])), ryz = corr(pts.map((p) => [p.y, p.z])), part = (rxy - rxz * ryz) / Math.sqrt((1 - rxz ** 2) * (1 - ryz ** 2) || 1);
  const g = [0, 1, 2].map((k) => corr(pts.filter((p) => p.g === k).map((p) => [p.x, p.y]))), rl = (g[0] + g[1] + g[2]) / 3, hidden = lesson.answer !== 'show';
  $('exSel').value = state.ex; $('layerChk').checked = state.layer;
  for (const [k, r, v] of [['a', 'azR', 'azV'], ['b', 'bzR', 'bzV'], ['c', 'bxR', 'bxV']]) { $(r).value = Math.abs(state[k]); $(v).textContent = fmt(state[k], 2); }
  $('nR').value = state.n; $('nV').textContent = state.n;
  hideable($('r'), fmt(rxy, 2), hidden); hideable($('rLayer'), fmt(rl, 2), hidden); hideable($('rPartial'), fmt(part, 2), hidden);
  $('diagramLabel').textContent = '矢印の太さが影響の強さ（橙：z から、青：x から y へ）';
  const strong = Math.abs(rxy) > 0.3, real = Math.abs(part) > 0.2;
  $('verdict').innerHTML = hidden ? 'どちらが原因か、データだけで言える？' : strong && !real ? `<span class="pill warn">見かけの相関</span> ${e.z}の影響を除くと関係がほとんどなくなる。` : strong && real ? '<span class="pill ok">z を除いても関係が残る</span>（因果の可能性。ただし、ほかの変数かもしれない）' : '<span class="pill">相関は弱い</span>';
  redraw();
}
function setEx(k) { const e = EX[k]; state.ex = k; state.a = e.a; state.b = e.b; state.c = e.c; }
$('exSel').addEventListener('change', (e) => { setEx(e.target.value); update(); });
$('layerChk').addEventListener('change', (e) => { state.layer = e.target.checked; update(); });
$('seedBtn').addEventListener('click', () => { state.seed++; update(); });
for (const [k, r] of [['a', 'azR'], ['b', 'bzR'], ['c', 'bxR'], ['n', 'nR']]) range(r, (v) => { state[k] = k === 'n' ? Math.round(v) : v; update(); });
new ResizeObserver(redraw).observe(cv);
update();
window.Steps.init('spurious-correlation', (v, { entered }) => {
  if (entered) {
    if (v.ex) setEx(v.ex);
    state.layer = !!v.layer;
    if (num(v.a) !== null) state.a = num(v.a);
    if (num(v.b) !== null) state.b = num(v.b);
    if (num(v.c) !== null) state.c = num(v.c);
    if (num(v.seed) !== null) state.seed = num(v.seed);
  }
  lesson.answer = v.answer;
  update();
});
