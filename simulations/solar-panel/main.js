'use strict';

/*
 * ソーラーパネルの角度と発電量。太陽の位置（太陽時で計算）：
 *   赤緯 δ はスペンサーの式、時角 ω ＝ 15° × (太陽時 − 12)
 *   高度 sin α ＝ sin φ sin δ ＋ cos φ cos δ cos ω、方位 A ＝ atan2(sin ω, cos ω sin φ − tan δ cos φ)（南 ＝ 0、西がプラス）
 *   パネルへの入射 cos θ ＝ sin α cos β ＋ cos α sin β cos(A − γ)
 *   晴れた日の直達光 DNI ＝ 1361 × 0.7^(AM^0.678)、AM ＝ 1 ÷ (sin α ＋ 0.50572(α ＋ 6.07995)^(−1.6364))（空気の通る長さ）
 *   パネルの面の光 ＝ DNI·max(0, cos θ) ＋ 0.12·DNI·sin α·(1 ＋ cos β)/2（空からの散乱光の簡単な形）
 *   発電 ＝ 出力(kW) × 面の光 ÷ 1000 × 0.85（配線などのロス） × 晴れの割合
 * 1 日は 10 分ごと、1 年は 2 日ごとに足して近似する。
 */
const { $, canvas, seg, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const CITY = { sapporo: ['札幌', 43.06], tokyo: ['東京', 35.68], naha: ['那覇', 26.21] };
const MD = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const D2R = Math.PI / 180;
const state = { city: 'tokyo', lat: 35.68, n: 172, b: 30, g: 0, kw: 4, cl: 0.55 };
const lesson = { answer: 'show' };
const cv = $('cv');
const fmtD = (n) => { let m = 0; while (n > MD[m]) { n -= MD[m]; m++; } return `${m + 1}月${n}日`; };
const decl = (n) => { const g = (2 * Math.PI * (n - 1)) / 365; return 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g); };
function sunAt(n, h, lat = state.lat) {
  const d = decl(n), p = lat * D2R, w = 15 * (h - 12) * D2R, sa = Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos(w), alt = Math.asin(Math.max(-1, Math.min(1, sa)));
  const az = Math.atan2(Math.sin(w), Math.cos(w) * Math.sin(p) - Math.tan(d) * Math.cos(p));
  return { alt, az };
}
function power(n, h, b = state.b, g = state.g) {
  const { alt, az } = sunAt(n, h); if (alt <= 0) return { P: 0, ct: 0, alt, G: 0 };
  const ad = alt / D2R, AM = 1 / (Math.sin(alt) + 0.50572 * Math.pow(ad + 6.07995, -1.6364)), DNI = 1361 * Math.pow(0.7, Math.pow(AM, 0.678));
  const ct = Math.sin(alt) * Math.cos(b * D2R) + Math.cos(alt) * Math.sin(b * D2R) * Math.cos(az - g * D2R), G = DNI * Math.max(0, ct) + 0.12 * DNI * Math.sin(alt) * (1 + Math.cos(b * D2R)) / 2;
  return { P: (state.kw * G) / 1000 * 0.85 * state.cl, ct, alt, G, DNI };
}
function dayE(n, b, g) { let e = 0; for (let h = 4; h <= 20; h += 1 / 6) e += power(n, h, b, g).P / 6; return e; }
function yearE(b = state.b, g = state.g) { let e = 0; const mon = new Array(12).fill(0); let day = 1; for (let m = 0; m < 12; m++) { for (let k = 0; k < MD[m]; k += 2) { const v = dayE(day + k, b, g) * Math.min(2, MD[m] - k); mon[m] += v; e += v; } day += MD[m]; } return { e, mon }; }
let cache = { key: '', sweep: null };
function sweep() {
  const key = [state.lat, state.g, state.kw, state.cl].join();
  if (cache.key !== key) {
    const sw = Array.from({ length: 19 }, (_, i) => [i * 5, yearE(i * 5).e]);
    let best = sw.reduce((a, b) => (b[1] > a[1] ? b : a)); // 5° ごとの最大のまわりを 1° ごとに
    for (let b = Math.max(0, best[0] - 4); b <= Math.min(90, best[0] + 4); b += 1) { const e = yearE(b).e; if (e > best[1]) best = [b, e]; }
    cache = { key, sweep: sw, best };
  }
  return cache.sweep;
}

function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', wide = W > 520, cw = wide ? W / 2 : W, chh = wide ? H / 2 : H / 4;
  const boxes = wide ? [[0, 0], [cw, 0], [0, chh], [cw, chh]] : [[0, 0], [0, chh], [0, chh * 2], [0, chh * 3]];
  // 1：横から見たパネル
  const [x0, y0] = boxes[0], noon = sunAt(state.n, 12), gx = x0 + cw * 0.5, gy = y0 + chh * 0.8, len = Math.min(cw, chh) * 0.45;
  ctx.fillStyle = '#e8f1fa'; ctx.fillRect(x0 + 4, y0 + 4, cw - 8, chh - 8); ctx.fillStyle = '#9bbf7f'; ctx.fillRect(x0 + 4, gy, cw - 8, chh * 0.2 - 4);
  ctx.save(); ctx.translate(gx, gy); ctx.strokeStyle = '#1f3d7a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-len / 2 * Math.cos(state.b * D2R), 0); ctx.lineTo(len / 2 * Math.cos(state.b * D2R), -len * Math.sin(state.b * D2R)); ctx.stroke(); ctx.lineWidth = 1; ctx.restore();
  const sx = gx - Math.cos(noon.alt) * len * 1.3, sy = gy - Math.sin(noon.alt) * len * 1.3;
  if (noon.alt > 0) { ctx.strokeStyle = '#f4c430'; ctx.lineWidth = 2; for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(sx + k * 10 * Math.sin(noon.alt), sy - k * 10 * Math.cos(noon.alt) * -1); ctx.lineTo(gx + k * 10 * Math.sin(noon.alt), gy - len * 0.25 - k * 10 * Math.cos(noon.alt) * -1); ctx.stroke(); } ctx.lineWidth = 1; ctx.fillStyle = '#f4c430'; ctx.beginPath(); ctx.arc(sx, sy, 10, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#1f2933'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(`正午の太陽の高さ ${(noon.alt / D2R).toFixed(1)}°（左が南）`, x0 + 10, y0 + 8); ctx.fillText(`光とパネルの角 θ ＝ ${(Math.acos(Math.max(-1, Math.min(1, power(state.n, 12).ct))) / D2R).toFixed(1)}°`, x0 + 10, y0 + 24);
  // 2：1 日
  const [x1, y1] = boxes[1], D = Array.from({ length: 97 }, (_, i) => [4 + i / 6, power(state.n, 4 + i / 6).P]);
  window.Kit.chart(ctx, { x: x1, y: y1, w: cw, h: chh }, { x: [4, 20], y: [0, state.kw * 0.95], xLabel: '時（太陽時）', yLabel: `${fmtD(state.n)} の発電（kW）`, xTicks: 4, padL: 40, series: hide ? [] : [{ data: D, color: COLORS.warm, width: 2.4 }] });
  // 3：月ごと
  const [x2, y2] = boxes[2], Y = yearE(), mx = Math.max(...Y.mon) * 1.15;
  const ch = window.Kit.chart(ctx, { x: x2, y: y2, w: cw, h: chh }, { x: [0.5, 12.5], y: [0, mx], xLabel: '月', yLabel: '月ごとの発電（kWh）', xTicks: 1, padL: 44, xFmt: (v) => `${v}` });
  if (!hide) Y.mon.forEach((v, i) => { ctx.fillStyle = COLORS.main; const bw = (ch.x1 - ch.x0) / 12 * 0.7; ctx.fillRect(ch.X(i + 1) - bw / 2, ch.Y(v), bw, ch.y0 - ch.Y(v)); });
  // 4：角度と 1 年
  const [x3, y3] = boxes[3], SW = sweep(), best = cache.best;
  const c4 = window.Kit.chart(ctx, { x: x3, y: y3, w: cw, h: chh }, { x: [0, 90], y: [0, best[1] * 1.15], xLabel: 'かたむき（°）', yLabel: '1 年の発電（kWh）', xTicks: 15, padL: 50, series: hide ? [] : [{ data: SW, color: COLORS.second, width: 2.2 }] });
  ctx.strokeStyle = '#1f2933'; ctx.beginPath(); ctx.moveTo(c4.X(state.b), c4.y1); ctx.lineTo(c4.X(state.b), c4.y0); ctx.stroke();
}
const redraw = redrawer(draw);

function render() {
  const hide = lesson.answer !== 'show', q = (s) => (hide ? '？' : s), Y = yearE(), de = dayE(state.n, state.b, state.g), SW = sweep();
  const best = cache.best;
  [['nR', 'nV', state.n, fmtD(state.n)], ['bR', 'bV', state.b, `${state.b}°`], ['gR', 'gV', state.g, state.g === 0 ? '南' : `${state.g < 0 ? '東' : '西'}へ ${Math.abs(state.g)}°`], ['kwR', 'kwV', state.kw, `${state.kw} kW`], ['clR', 'clV', state.cl, `${Math.round(state.cl * 100)}%`], ['latR', 'latV', state.lat, `北緯 ${state.lat.toFixed(1)}°`]].forEach(([a, b, x, s]) => { $(a).value = x; $(b).textContent = s; });
  $('stats').innerHTML = [['この日の発電', q(`${de.toFixed(1)} kWh`)], ['1 年の発電', q(`${Math.round(Y.e).toLocaleString('ja-JP')} kWh`)], ['いちばんよい角度', q(`${best[0]}°`)], ['いちばんよいときの', q(`${((Y.e / best[1]) * 100).toFixed(1)}%`)]].map(([k, v]) => `<div class="stat"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
  const p = power(state.n, 12);
  $('calc').innerHTML = hide ? 'パネルを何度かたむけると、1 年でいちばん多く発電する？ 予想してから開こう。' : `${fmtD(state.n)} の正午：太陽の高さ ${(p.alt / D2R).toFixed(1)}°、晴れた日の直達光 ${p.DNI ? p.DNI.toFixed(0) : 0} W/m²、cos θ ＝ ${p.ct.toFixed(3)}<br>パネルの面の光 ${p.G.toFixed(0)} W/m² → 発電 ${state.kw} × ${p.G.toFixed(0)} ÷ 1000 × 0.85 × ${state.cl} ＝ ${p.P.toFixed(2)} kW<br>1 年 ${Math.round(Y.e).toLocaleString('ja-JP')} kWh は、ふつうの家の 1 年の電気（約 4,000 kWh）の ${((Y.e / 4000) * 100).toFixed(0)}%。緯度 ${state.lat.toFixed(1)}° に対して、いちばんよい角度は ${best[0]}°`;
  redraw();
}
const setCity = seg('citySeg', (v) => { state.city = v; state.lat = CITY[v][1]; render(); });
[['n', 'nR'], ['b', 'bR'], ['g', 'gR'], ['kw', 'kwR'], ['cl', 'clR'], ['lat', 'latR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); if (k === 'lat') { state.city = ''; setCity(''); } render(); }));
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('solar-panel', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (CITY[v.city]) { state.city = v.city; state.lat = CITY[v.city][1]; setCity(v.city); }
    ['n', 'b', 'g', 'kw', 'cl'].forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); });
  }
  render();
});
