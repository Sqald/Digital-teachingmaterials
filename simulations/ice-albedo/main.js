'use strict';

/*
 * 氷がとけると温暖化が進む。North（1975）型の 1 次元エネルギーバランスモデル（北半球、x ＝ sin 緯度、120 の帯）：
 *   C·∂T/∂t ＝ Q·s(x)·(1 − α(T)) − (A ＋ B·T) ＋ D·∂/∂x[(1 − x²)·∂T/∂x]
 *   Q ＝ 340 W/m² × 太陽の強さ、s(x) ＝ 1 − 0.482·(3x² − 1)/2、A ＝ 203.3 − 5.35·ln(CO₂/280)、B ＝ 2.09、D ＝ 0.44
 *   α ＝ 氷の反射率（T ＜ −10℃）、0.32（それ以外）
 * 拡散と B·T を陰的に（三重対角の連立方程式）といて、つり合いまで進める。前のつり合いから始めるので、全球凍結の行き帰り（ヒステリシス）が出る。
 * 「フィードバックなし」は、今の地球（CO₂ 280・太陽 100%）の反射率の分布のまま計算する。
 */
const { $, canvas, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const N = 120, dx = 1 / N, X = Array.from({ length: N }, (_, i) => (i + 0.5) * dx), XF = Array.from({ length: N + 1 }, (_, i) => i * dx), S = X.map((v) => 1 - (0.482 * (3 * v * v - 1)) / 2);
const B = 2.09, D = 0.44, KF = XF.map((v, i) => (i === 0 || i === N ? 0 : (D * (1 - v * v)) / (dx * dx)));
const state = { co2: 280, q: 100, aIce: 0.62, fb: true };
const lesson = { answer: 'show' };
const cv = $('cv');
function solve({ q = state.q / 100, co2 = state.co2, aIce = state.aIce, fixed = null, T0, steps = 400, dt = 0.02 }) {
  const Q = 340 * q, A = 203.3 - 5.35 * Math.log(co2 / 280); let T = T0.slice();
  const a = new Float64Array(N), b = new Float64Array(N), c = new Float64Array(N), d = new Float64Array(N);
  for (let it = 0; it < steps; it++) {
    for (let i = 0; i < N; i++) { const al = fixed ? fixed[i] : T[i] < -10 ? aIce : 0.32; a[i] = -dt * KF[i]; c[i] = -dt * KF[i + 1]; b[i] = 1 + dt * (B + KF[i] + KF[i + 1]); d[i] = T[i] + dt * (Q * S[i] * (1 - al) - A); }
    for (let i = 1; i < N; i++) { const m = a[i] / b[i - 1]; b[i] -= m * c[i - 1]; d[i] -= m * d[i - 1]; }
    const nT = new Array(N); nT[N - 1] = d[N - 1] / b[N - 1]; for (let i = N - 2; i >= 0; i--) nT[i] = (d[i] - c[i] * nT[i + 1]) / b[i]; T = nT;
  }
  return T;
}
const mean = (T) => T.reduce((p, v) => p + v, 0) / N;
function iceLat(T) { for (let i = 0; i < N; i++) if (T[i] < -10) { const x = i ? X[i - 1] + ((T[i - 1] + 10) / (T[i - 1] - T[i])) * dx : 0; return (Math.asin(Math.min(1, x)) * 180) / Math.PI; } return 90; }
// 今の地球
const BASE = solve({ q: 1, co2: 280, aIce: 0.62, T0: X.map(() => 10), steps: 800 }), BASEALB = BASE.map((t) => (t < -10 ? 0.62 : 0.32));
let cur = BASE.slice(), noFb = BASE.slice();
// 太陽の強さの行き帰り（今の地球から 85% へ下げ、140% まで上げ、100% へもどす）
const LOOP = (() => { let T = BASE.slice(); const out = []; const go = (a, b, st) => { for (let q = a; st > 0 ? q <= b + 1e-9 : q >= b - 1e-9; q += st) { T = solve({ q: q / 100, co2: 280, aIce: 0.62, T0: T }); out.push([q, mean(T)]); } }; go(100, 85, -1); go(85, 140, 1); go(140, 100, -1); return out; })();
function update() { const fixed = state.fb ? null : BASEALB; cur = solve({ T0: cur, fixed }); noFb = solve({ T0: noFb, fixed: BASEALB }); }

function draw() {
  const { ctx, W, H } = canvas(cv); if (W < 60 || H < 60) return;
  const hide = lesson.answer !== 'show', wide = W > 520, topH = wide ? H * 0.55 : H * 0.62, gw = wide ? W * 0.38 : W * 0.5;
  // 地球（北半球を横から）
  const cx = wide ? gw / 2 : W * 0.25, cy = topH - 8, R = Math.min(gw / 2 - 10, topH - 24), il = iceLat(cur);
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI, 2 * Math.PI); ctx.closePath(); ctx.clip();
  for (let i = 0; i < N; i++) { const t = cur[i]; ctx.fillStyle = t < -10 ? '#f4f8fc' : `hsl(${Math.max(0, Math.min(230, 230 - (t + 10) * 5.5))}, 70%, 55%)`; ctx.fillRect(cx - R, cy - R * XF[i + 1] - 0.5, 2 * R, R * dx + 1); } // 横から見ると、帯の高さは sin(緯度) で等しい
  ctx.restore();
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI, 2 * Math.PI); ctx.lineTo(cx - R, cy); ctx.stroke();
  ctx.fillStyle = '#1f2933'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('赤道', cx, cy + 12 > H ? cy - 2 : cy + 12);
  if (il < 90 && il > 0) { const p = il * Math.PI / 180; ctx.strokeStyle = '#1f2933'; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(cx - R * Math.cos(p), cy - R * Math.sin(p)); ctx.lineTo(cx + R * Math.cos(p), cy - R * Math.sin(p)); ctx.stroke(); ctx.setLineDash([]); ctx.fillText(`氷のふち ${il.toFixed(0)}°`, cx, cy - R * Math.sin(p) - 4); }
  // 緯度と気温
  const lat = X.map((v) => (Math.asin(v) * 180) / Math.PI);
  window.Kit.chart(ctx, { x: wide ? gw : W * 0.5, y: 0, w: wide ? W - gw : W * 0.5, h: topH }, { x: [0, 90], y: [-50, 40], xLabel: '緯度', yLabel: '気温（℃）', xTicks: 30, padL: 36, series: [{ data: lat.map((l, i) => [l, BASE[i]]), color: '#9aa5b1', width: 1.5, dash: [4, 3] }, ...(hide ? [] : [{ data: lat.map((l, i) => [l, cur[i]]), color: COLORS.red, width: 2.4 }, ...(state.fb ? [{ data: lat.map((l, i) => [l, noFb[i]]), color: COLORS.main, width: 1.5 }] : [])]), { data: [[0, -10], [90, -10]], color: '#c9d2e3', width: 1 }] });
  // ヒステリシス
  const ch = window.Kit.chart(ctx, { x: 0, y: topH, w: W, h: H - topH }, { x: [85, 140], y: [-50, 60], xLabel: '太陽の強さ（%）', yLabel: '平均気温（℃）', xTicks: 5, padL: 40, series: hide ? [] : [{ data: LOOP, color: '#8a4fd1', width: 1.6 }] });
  ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.arc(ch.X(state.q), ch.Y(Math.max(-50, Math.min(60, mean(cur)))), 6, 0, 7); ctx.fill();
}
const redraw = redrawer(draw);

function render() {
  const hide = lesson.answer !== 'show', q = (s) => (hide ? '？' : s), tm = mean(cur), tb = mean(BASE), il = iceLat(cur), tn = mean(noFb);
  $('co2R').value = state.co2; $('co2V').textContent = `${state.co2} ppm`; $('qR').value = state.q; $('qV').textContent = `${state.q.toFixed(1)}%`; $('aR').value = state.aIce; $('aV').textContent = state.aIce.toFixed(2);
  $('fbBtn').setAttribute('aria-pressed', String(state.fb)); $('fbBtn').textContent = state.fb ? '氷のフィードバック あり' : '氷のフィードバック なし（氷の場所を固定）';
  $('stats').innerHTML = [['平均気温', q(`${tm.toFixed(1)}℃`)], ['今の地球からの変化', q(`${tm - tb >= 0 ? '＋' : '−'}${Math.abs(tm - tb).toFixed(2)}℃`)], ['氷のふち', q(il >= 90 ? '氷なし' : il <= 0 ? '全球凍結' : `北緯 ${il.toFixed(1)}°`)], ['氷を固定したとき', q(`${tn - tb >= 0 ? '＋' : '−'}${Math.abs(tn - tb).toFixed(2)}℃`)]].map(([k, v]) => `<div class="stat"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
  const F = 5.35 * Math.log(state.co2 / 280);
  $('calc').innerHTML = hide ? '二酸化炭素が 2 倍になると、何℃温まる？ 氷がとけると、その差はどうなる？' : `二酸化炭素による熱のこもり ＝ 5.35 × ln(${state.co2} ÷ 280) ＝ ${F.toFixed(2)} W/m²<br>氷を固定すると ${sg(tn - tb)}℃、氷が動くと ${sg(tm - tb)}℃${Math.abs(tn - tb) > 0.05 ? `（${((tm - tb) / (tn - tb)).toFixed(2)} 倍）` : ''}<br>今の地球（このモデル）：平均 ${tb.toFixed(1)}℃、氷のふち 北緯 ${iceLat(BASE).toFixed(1)}°${il <= 0 ? '<br><b>全球凍結。太陽を 100% にもどしても、氷が光をはね返して、とけない。</b>' : ''}`;
  redraw();
}
function sg(v) { return `${v >= 0 ? '＋' : '−'}${Math.abs(v).toFixed(2)}`; }
const change = (k, v) => { state[k] = v; update(); render(); };
[['co2', 'co2R'], ['q', 'qR'], ['aIce', 'aR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => change(k, Number(e.target.value))));
$('fbBtn').addEventListener('click', () => { state.fb = !state.fb; update(); render(); });
$('resetBtn').addEventListener('click', () => { Object.assign(state, { co2: 280, q: 100, aIce: 0.62 }); cur = BASE.slice(); noFb = BASE.slice(); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('ice-albedo', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (v.start === 'now') { cur = BASE.slice(); noFb = BASE.slice(); }
    if (v.start === 'snowball') { cur = solve({ q: 0.9, co2: 280, aIce: 0.62, T0: BASE }); noFb = BASE.slice(); }
    ['co2', 'q'].forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); });
    if (num(v.aIce) !== null) state.aIce = num(v.aIce);
    if (v.fb === 'on' || v.fb === 'off') state.fb = v.fb === 'on';
    update();
  }
  render();
});
