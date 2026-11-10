'use strict';

/*
 * 紫キャベツの色と pH。身近な液体を、ふくまれる酸・塩基の濃さ（mol/L、目安）で表し、まぜた液の pH を電荷のつり合いで本当に計算する：
 *   [H⁺] ＋ [Na⁺] ＝ [OH⁻] ＋ [酢酸イオン] ＋ (クエン酸の陰イオンの電荷) ＋ [HCO₃⁻] ＋ 2[CO₃²⁻]
 *   酢酸 pKa 4.76、クエン酸 pKa 3.13・4.76・6.40、炭酸 pKa 6.35・10.33、Kw ＝ 10⁻¹⁴（25℃）。log[H⁺] を二分法でとく。
 * レモン汁・スポーツドリンクのナトリウム（カリウム）は、クエン酸塩としてふくまれる分。
 * 色は pH ごとの色（紫キャベツの色の目安）の間をなめらかにつなぐ。液体の成分の濃さは代表的な値で、製品によってちがう。
 */
const { $, canvas, num, esc } = window.Kit;
const { redrawer } = window.Plot;
// [名前, 酢酸, クエン酸, 炭酸の合計, Na⁺（重曹・炭酸ナトリウム・水酸化ナトリウム由来）]
const LIQ = {
  lemon: ['レモン汁', 0, 0.3, 0, 0.06], vinegar: ['お酢', 0.7, 0, 0, 0], soda: ['炭酸水', 0, 0, 0.12, 0], sports: ['スポーツドリンク', 0, 0.012, 0, 0.01], water: ['水', 0, 0, 0, 0],
  salt: ['食塩水', 0, 0, 0, 0], bicarb: ['重曹水', 0, 0, 0.3, 0.3], sesqui: ['セスキ炭酸ソーダ水', 0, 0, 0.15, 0.225], soap: ['石けん水', 0, 0, 0.004, 0.0081], washing: ['炭酸ソーダ水', 0, 0, 0.1, 0.2],
};
const STOPS = [[1, [206, 22, 84]], [3, [222, 70, 130]], [4.5, [178, 70, 145]], [6, [126, 80, 165]], [7, [96, 96, 178]], [8, [64, 126, 196]], [9, [46, 143, 160]], [10.5, [58, 154, 92]], [12, [124, 174, 42]], [13.5, [216, 194, 42]]];
const state = { a: 'vinegar', b: 'bicarb', va: 10, vb: 5, seen: null };
const lesson = { answer: 'show' };
const cv = $('cv');
function colorOf(pH) { if (pH <= STOPS[0][0]) return STOPS[0][1]; for (let i = 1; i < STOPS.length; i++) if (pH <= STOPS[i][0]) { const [p0, c0] = STOPS[i - 1], [p1, c1] = STOPS[i], t = (pH - p0) / (p1 - p0); return c0.map((c, k) => Math.round(c + (c1[k] - c) * t)); } return STOPS[STOPS.length - 1][1]; }
const rgb = (c) => `rgb(${c.join(',')})`;
function mixC(list) { // list: [[key, mL]]
  const V = list.reduce((s, [, v]) => s + v, 0) || 1, out = [0, 0, 0, 0];
  list.forEach(([k, v]) => { for (let i = 0; i < 4; i++) out[i] += (LIQ[k][i + 1] * v) / V; });
  return out;
}
function pHof([ac, ci, co, na]) {
  const Ka = 10 ** -4.76, K1 = 10 ** -3.13, K2 = 10 ** -4.76, K3 = 10 ** -6.4, C1 = 10 ** -6.35, C2 = 10 ** -10.33;
  const f = (h) => { const oh = 1e-14 / h, aAc = (ac * Ka) / (Ka + h), dC = h ** 3 + K1 * h * h + K1 * K2 * h + K1 * K2 * K3, cit = (ci * (K1 * h * h + 2 * K1 * K2 * h + 3 * K1 * K2 * K3)) / dC, dB = h * h + C1 * h + C1 * C2, car = (co * (C1 * h + 2 * C1 * C2)) / dB; return h + na - oh - aAc - cit - car; };
  let lo = -14, hi = 0; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (f(10 ** m) > 0) hi = m; else lo = m; }
  return -(lo + hi) / 2;
}
const pHkey = (k) => pHof(mixC([[k, 1]]));
const kind = (p) => (p < 3 ? '強い酸性' : p < 6 ? '酸性' : p < 6.5 ? '弱い酸性' : p <= 7.5 ? 'ほぼ中性' : p < 9 ? '弱いアルカリ性' : p < 11 ? 'アルカリ性' : '強いアルカリ性');

function draw() {
  const { ctx, W, H } = canvas(cv); if (W < 60) return;
  const hide = lesson.answer !== 'show', keys = Object.keys(LIQ), top = H * 0.48, cols = W < 520 ? 5 : keys.length, rowsN = Math.ceil(keys.length / cols), cw = (W - 20) / cols, tw = Math.min(46, cw - 10), rowH = (top - 8) / rowsN;
  keys.forEach((k, i) => {
    const x = 10 + (i % cols) * cw + (cw - tw) / 2, p = pHkey(k), c = colorOf(p), y0 = 10 + Math.floor(i / cols) * rowH, h = rowH - 40;
    ctx.fillStyle = 'rgba(220,230,240,0.6)'; ctx.fillRect(x, y0, tw, h); ctx.fillStyle = rgb(c); ctx.beginPath(); ctx.moveTo(x + 2, y0 + h * 0.35); ctx.lineTo(x + tw - 2, y0 + h * 0.35); ctx.lineTo(x + tw - 2, y0 + h - tw / 2); ctx.arc(x + tw / 2, y0 + h - tw / 2, tw / 2 - 2, 0, Math.PI); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#9aa5b1'; ctx.strokeRect(x, y0, tw, h);
    ctx.fillStyle = '#1f2933'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    const nm = LIQ[k][0]; ctx.fillText(nm.length > 5 ? `${nm.slice(0, 5)}…` : nm, x + tw / 2, y0 + h + 4); ctx.fillText(hide ? 'pH ？' : `pH ${p.toFixed(1)}`, x + tw / 2, y0 + h + 18);
  });
  // A に B を加える
  const pts = []; for (let i = 0; i <= 200; i++) { const vb = (50 * i) / 200; pts.push([vb, pHof(mixC([[state.a, state.va], [state.b, vb]]))]); }
  const ch = window.Kit.chart(ctx, { x: 0, y: top, w: W, h: H - top }, { x: [0, 50], y: [0, 14], xLabel: `${LIQ[state.a][0]} ${state.va} mL に加えた ${LIQ[state.b][0]}（mL）`, yLabel: 'pH', yTicks: 2, xTicks: 10, padL: 34, series: hide ? [] : [{ data: pts, color: '#1f2933', width: 1.5 }] });
  for (let i = 0; i < 200; i++) { const [v, p] = pts[i]; ctx.fillStyle = rgb(colorOf(p)); ctx.fillRect(ch.X(v), ch.y0 - 10, ch.X(pts[i + 1][0]) - ch.X(v) + 0.5, 8); }
  ctx.strokeStyle = '#d0402b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ch.X(state.vb), ch.y1); ctx.lineTo(ch.X(state.vb), ch.y0); ctx.stroke(); ctx.lineWidth = 1;
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', C = mixC([[state.a, state.va], [state.b, state.vb]]), p = pHof(C), c = colorOf(p);
  $('vaR').value = state.va; $('vaV').textContent = `${state.va} mL`; $('vbR').value = state.vb; $('vbV').textContent = `${state.vb} mL`; $('aSel').value = state.a; $('bSel').value = state.b;
  $('stats').innerHTML = [['まぜた液の色', `<span style="display:inline-block;width:2.2em;height:1.1em;border-radius:6px;vertical-align:-0.2em;background:${rgb(c)}"></span>`], ['pH', hide ? '？' : p.toFixed(2)], ['性質', hide ? '？' : kind(p)], ['水素イオンの濃さ', hide ? '？' : `${(10 ** -p).toExponential(1)} mol/L`]].map(([k, v]) => `<div class="stat"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
  const pa = pHkey(state.a), pb = pHkey(state.b);
  $('calc').innerHTML = hide ? '色から、それぞれの液体の pH を予想しよう。' : `${esc(LIQ[state.a][0])}（pH ${pa.toFixed(1)}）${state.va} mL ＋ ${esc(LIQ[state.b][0])}（pH ${pb.toFixed(1)}）${state.vb} mL → pH ${p.toFixed(2)}<br>pH が 1 小さいと水素イオンは 10 倍。${esc(LIQ[state.a][0])}は水（pH 7）の ${(10 ** (7 - pa)).toExponential(1)} 倍${pa < 7 ? '' : '（1 より小さい ＝ アルカリ性）'}<br>${Math.abs(pa - 7) > 1 && Math.abs(pb - 7) > 1 && (pa - 7) * (pb - 7) < 0 ? '酸性とアルカリ性をまぜると中和して、pH が 7 に近づく。色が大きく変わる所をさがそう。' : '同じ側（酸性どうし・アルカリ性どうし）をまぜても中和しない。'}`;
  if (state.seen !== null) { const tgt = STOPS[state.seen][1]; let best = [7, Infinity]; for (let q = 0; q <= 14; q += 0.05) { const cc = colorOf(q), d = cc.reduce((s, v, i) => s + (v - tgt[i]) ** 2, 0); if (d < best[1]) best = [q, d]; } $('seenOut').textContent = `この色なら pH はおよそ ${Math.max(0, best[0] - 1).toFixed(0)}〜${Math.min(14, best[0] + 1).toFixed(0)}（${kind(best[0])}）。`; }
  document.querySelectorAll('#seen button').forEach((b, i) => b.setAttribute('aria-pressed', String(i === state.seen)));
  redraw();
}
const opts = Object.entries(LIQ).map(([k, v]) => `<option value="${k}">${esc(v[0])}</option>`).join('');
$('aSel').innerHTML = opts; $('bSel').innerHTML = opts;
$('seen').innerHTML = STOPS.map(([, c], i) => `<button class="chip-c" style="background:${rgb(c)}" aria-label="色 ${i + 1}" data-i="${i}"></button>`).join('');
$('seen').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; state.seen = Number(b.dataset.i); render(); });
$('aSel').addEventListener('change', (e) => { state.a = e.target.value; render(); });
$('bSel').addEventListener('change', (e) => { state.b = e.target.value; render(); });
[['va', 'vaR'], ['vb', 'vbR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); render(); }));
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('cabbage-indicator', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (LIQ[v.a]) state.a = v.a; if (LIQ[v.b]) state.b = v.b;
    ['va', 'vb'].forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); });
  }
  render();
});
