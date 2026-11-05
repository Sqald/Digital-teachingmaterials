'use strict';

/*
 * 時系列データと移動平均（情報Ⅰ (4)）
 * 東京の気温は気象庁「過去の気象データ」の 2025 年の日平均気温（東京、365 日分）。お店の売上は式で作った例。
 */
const { $, canvas, chart, seg, range, rng, num } = window.Kit;
const { hideable, redrawer, COLORS, fmt } = window.Plot;
const TOKYO = [7.1,7.8,5.5,5.1,4.6,4.5,8.1,6.6,6.7,4.6,5.3,5.4,6.9,6.4,7.6,4.6,4.9,4.6,5.9,9.2,9.4,8.2,8.5,9.2,6.8,7.0,6.4,8.4,7.0,6.5,7.1,7.5,4.6,6.1,6.0,4.1,4.0,4.9,4.6,5.2,5.5,5.1,7.2,7.4,7.9,9.6,11.3,9.3,5.0,3.9,4.5,5.4,4.4,5.2,4.8,7.1,10.4,10.2,11.0,13.3,14.6,5.9,2.4,5.3,9.1,6.9,3.2,6.9,9.1,10.3,11.6,14.5,12.8,8.9,6.4,10.0,8.6,5.6,8.3,11.2,15.8,17.3,14.8,17.8,20.4,17.9,19.9,7.6,9.4,7.0,5.1,9.5,8.4,11.4,12.0,15.1,14.3,15.0,16.3,16.5,15.5,15.3,13.1,16.9,16.2,14.8,17.8,19.2,20.8,20.5,18.5,18.0,17.2,19.4,18.7,14.5,17.0,17.4,17.1,17.4,18.2,16.2,18.2,18.5,17.7,14.8,17.9,18.0,18.1,18.8,20.5,16.8,19.8,20.6,21.1,21.4,21.3,24.2,19.2,23.9,24.7,23.0,18.9,17.7,17.7,19.1,17.9,19.5,19.5,15.1,15.9,18.6,20.1,18.9,22.3,22.8,23.4,23.6,23.2,21.9,20.4,20.8,22.9,22.5,22.3,24.9,26.5,29.0,28.8,27.8,26.5,26.5,28.2,27.9,26.9,26.2,27.1,27.1,28.2,27.6,28.3,28.2,28.0,28.5,28.3,29.0,29.7,30.0,30.3,29.9,28.3,23.2,23.6,26.8,26.9,26.9,26.3,27.3,27.7,28.3,28.7,29.7,29.5,29.4,29.8,30.2,30.3,29.4,30.1,30.0,29.2,27.9,26.4,28.9,30.4,31.3,32.1,32.3,29.5,28.6,28.4,26.3,27.1,28.2,27.9,27.8,28.7,28.8,29.8,31.0,29.9,30.4,31.3,30.3,30.4,31.3,30.6,30.1,30.7,28.9,28.7,31.6,30.9,30.4,31.2,30.3,26.8,24.7,27.1,27.4,29.6,29.3,28.3,27.2,24.7,26.3,28.6,27.4,28.5,29.2,28.3,22.4,23.8,25.7,21.9,22.0,22.5,23.8,26.3,24.6,24.8,27.0,24.3,20.5,22.0,22.8,21.4,23.7,24.3,21.8,23.7,21.3,20.2,17.6,19.9,21.4,18.9,17.5,18.1,19.8,21.0,20.1,17.2,15.6,12.3,14.3,13.6,12.8,15.1,18.0,16.5,14.0,14.3,14.5,16.3,15.2,14.0,12.6,12.9,15.1,15.7,14.1,12.0,13.9,12.7,11.7,11.1,14.2,14.1,13.3,16.0,12.5,9.2,9.8,10.7,12.4,12.1,12.4,10.4,12.1,11.9,14.0,11.6,10.9,13.3,13.5,11.2,7.1,7.0,7.0,8.5,11.2,10.1,8.8,10.4,7.2,5.7,4.8,8.4,8.0,8.8,9.4,7.4,8.5,12.3,9.6,6.4,6.9,9.6,7.3,3.3,5.4,7.1,8.7,8.0];
const SHOP = (() => { const r = rng(5); return Array.from({ length: 180 }, (_, i) => { const dow = i % 7; return Math.round(100 + i * 0.25 + (dow === 5 || dow === 6 ? 45 : 0) + r.normal() * 8); }); })();
const state = { ds: 'tokyo', k: 7, kind: 'center', pick: null, own: [] };
const lesson = { answer: 'show' };
const cv = $('cv');
let geo = null;
const data = () => (state.ds === 'tokyo' ? TOKYO : state.ds === 'shop' ? SHOP : state.own);
const rangeOf = (i, n) => { const k = Math.max(1, Math.round(state.k)); if (state.kind === 'back') return i - k + 1 < 0 ? null : [i - k + 1, i]; const a = i - Math.floor((k - 1) / 2), b = a + k - 1; return a < 0 || b >= n ? null : [a, b]; };
function ma(d) { const out = []; d.forEach((_, i) => { const r = rangeOf(i, d.length); if (r) { let s = 0; for (let j = r[0]; j <= r[1]; j++) s += d[j]; out.push([i, s / (r[1] - r[0] + 1)]); } }); return out; }
const rough = (a) => { if (a.length < 2) return 0; let s = 0; for (let i = 1; i < a.length; i++) s += Math.abs(a[i] - a[i - 1]); return s / (a.length - 1); };
const monthTicks = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
function draw() {
  const { ctx, W, H } = canvas(cv), d = data(); if (!d.length) return;
  const mn = Math.min(...d), mx = Math.max(...d), pad = (mx - mn) * 0.08 || 1, m = ma(d), hidden = lesson.answer !== 'show';
  const xFmt = state.ds === 'tokyo' ? (v) => { const i = monthTicks.findIndex((t) => Math.abs(t - v) < 16); return i >= 0 ? `${i + 1}月` : ''; } : undefined;
  const c = chart(ctx, { x: 0, y: 0, w: W, h: H }, { x: [0, d.length - 1], xTicks: state.ds === 'tokyo' ? 30.4 : undefined, xFmt, y: [mn - pad, mx + pad], xLabel: state.ds === 'tokyo' ? '' : '日', yLabel: state.ds === 'tokyo' ? '気温（℃）' : '値', padL: 40, series: [{ data: d.map((v, i) => [i, v]), color: '#a9c8e6', width: 1.2 }, ...(hidden ? [] : [{ data: m, color: COLORS.warm, width: 3 }])] });
  geo = c;
  if (state.pick !== null) { const r = rangeOf(state.pick, d.length); if (r) { ctx.fillStyle = 'rgba(226,112,58,.15)'; ctx.fillRect(c.X(r[0]), c.y1, Math.max(2, c.X(r[1]) - c.X(r[0])), c.y0 - c.y1); } }
}
const redraw = redrawer(draw);
const dateOf = (i) => { const dt = new Date(2025, 0, 1 + i); return `${dt.getMonth() + 1}/${dt.getDate()}`; };
function update() {
  const d = data(), m = ma(d).map((p) => p[1]), hidden = lesson.answer !== 'show';
  $('dsSel').value = state.ds; $('ownBox').hidden = state.ds !== 'own';
  $('kR').max = Math.max(3, Math.min(91, d.length)); $('kR').value = state.k; $('kV').textContent = `${state.k} 日`;
  $('rough0').textContent = fmt(rough(d), 2); hideable($('rough1'), m.length ? fmt(rough(m), 2) : '—', hidden);
  hideable($('peak'), m.length ? `もと ${fmt(Math.max(...d), 1)} → ${fmt(Math.max(...m), 1)}` : '—', hidden);
  $('src').textContent = state.ds === 'tokyo' ? '出典：気象庁「過去の気象データ検索」東京 日平均気温（2025 年）' : state.ds === 'shop' ? '土日に売上が多い、架空の例です。' : '';
  if (state.pick !== null && state.pick < d.length) { const r = rangeOf(state.pick, d.length); if (r) { const vals = d.slice(r[0], r[1] + 1), s = vals.reduce((a, b) => a + b, 0), lab = state.ds === 'tokyo' ? dateOf(state.pick) : `${state.pick + 1} 日目`; $('calc').innerHTML = `${lab} の移動平均 ＝（${vals.length > 8 ? `${vals.slice(0, 4).map((v) => fmt(v, 1)).join(' ＋ ')} ＋ … ＋ ${fmt(vals[vals.length - 1], 1)}` : vals.map((v) => fmt(v, 1)).join(' ＋ ')}）÷ ${vals.length} ＝ <b>${fmt(s / vals.length, 2)}</b>　（もとの値 ${fmt(d[state.pick], 1)}）`; } else $('calc').textContent = 'この点は区間が足りないので計算できない（はしの方は移動平均が出ない）。'; }
  redraw();
}
const setKind = seg('kindSeg', (v) => { state.kind = v; update(); });
range('kR', (v) => { state.k = Math.round(v); update(); });
$('dsSel').addEventListener('change', (e) => { state.ds = e.target.value; state.pick = null; if (state.ds === 'own' && !state.own.length) { $('own').value = '12\n15\n11\n18\n20\n17\n22\n25\n21\n28'; state.own = [12, 15, 11, 18, 20, 17, 22, 25, 21, 28]; state.k = 3; } update(); });
$('own').addEventListener('input', (e) => { state.own = e.target.value.split(/[\s,]+/).map(Number).filter((v, i, a) => Number.isFinite(v)); update(); });
cv.addEventListener('pointerdown', (e) => { if (!geo) return; const r = cv.getBoundingClientRect(), d = data(), f = (e.clientX - r.left - geo.x0) / (geo.x1 - geo.x0); state.pick = Math.max(0, Math.min(d.length - 1, Math.round(f * (d.length - 1)))); update(); });
new ResizeObserver(redraw).observe(cv);
update();
window.Steps.init('moving-average', (v, { entered }) => {
  if (entered) { if (v.ds) state.ds = v.ds; if (num(v.k)) state.k = num(v.k); if (v.kind) { state.kind = v.kind; setKind(v.kind); } state.pick = null; }
  lesson.answer = v.answer;
  update();
});
