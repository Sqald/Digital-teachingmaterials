'use strict';

/*
 * ゲームの地形を自動でつくる（手続き的生成）。種から作るハッシュで格子点に乱数を置き、smoothstep でつなぐバリューノイズを、幅 1/2・強さ×p で何段も重ねる（fBm）。0.5 を中心に 1.8 倍に広げ、島にするときは中心ほど高くする。高さで色を決める。
 */
const { $, canvas, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const MW = 300, MH = 200;
const state = { seed: 2026, oct: 5, per: 0.5, sc: 80, sea: 0.5, island: true, row: 100, H: null, parts: null };
const lesson = { answer: 'show' };
const cv = $('cv');
function hash(x, y, s) { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
const sm = (t) => t * t * (3 - 2 * t);
function vnoise(x, y, s) { const xi = Math.floor(x), yi = Math.floor(y), fx = sm(x - xi), fy = sm(y - yi); const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; }
function height(x, y, keep) {
  let amp = 1, f = 1 / state.sc, sum = 0, norm = 0; const parts = keep ? [] : null;
  for (let o = 0; o < state.oct; o++) { const v = vnoise(x * f, y * f, state.seed + o * 101); sum += v * amp; norm += amp; if (parts) parts.push((v - 0.5) * amp); amp *= state.per; f *= 2; }
  let h = Math.max(0, Math.min(1, (sum / norm - 0.5) * 1.8 + 0.5));
  if (state.island) { const dx = (x - MW / 2) / (MW / 2), dy = (y - MH / 2) / (MH / 2), r = Math.min(1, Math.sqrt(dx * dx + dy * dy)); h = Math.min(1, h * 0.7 + 0.5 * (1 - r * r)); }
  return keep ? { h, parts, norm } : h;
}
const BANDS = (sea) => [[sea - 0.12, [27, 79, 140], '深い海'], [sea, [52, 120, 190], '浅い海'], [sea + 0.03, [232, 217, 160], '砂浜'], [sea + 0.15, [101, 166, 82], '草原'], [sea + 0.26, [52, 112, 64], '森'], [sea + 0.34, [130, 118, 104], '岩山'], [2, [245, 247, 250], '雪']];
function build() { const H = new Float32Array(MW * MH); for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) H[y * MW + x] = height(x, y); state.H = H; }
function paint() {
  const c = $('map'), g = c.getContext('2d'), im = g.createImageData(MW, MH), B = BANDS(state.sea);
  for (let i = 0; i < MW * MH; i++) { const h = state.H[i], band = B.find((b) => h < b[0]) || B[B.length - 1]; const shade = 0.85 + 0.3 * (h - state.sea); im.data[i * 4] = band[1][0] * shade; im.data[i * 4 + 1] = band[1][1] * shade; im.data[i * 4 + 2] = band[1][2] * shade; im.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0); g.strokeStyle = 'rgba(255,255,255,0.8)'; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(0, state.row + 0.5); g.lineTo(MW, state.row + 0.5); g.stroke(); g.setLineDash([]);
}
function draw() {
  const { ctx, W, H } = canvas(cv), X = (x) => 30 + (x / (MW - 1)) * (W - 38), Y = (v) => H - 16 - v * (H - 26);
  ctx.fillStyle = 'rgba(52,120,190,0.15)'; ctx.fillRect(X(0), Y(state.sea), W - 38, Y(0) - Y(state.sea));
  ctx.strokeStyle = '#2f6fb0'; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(X(0), Y(state.sea)); ctx.lineTo(X(MW - 1), Y(state.sea)); ctx.stroke(); ctx.setLineDash([]);
  const rows = Array.from({ length: MW }, (_, x) => height(x, state.row, true));
  const cols = ['#8e44ad', '#c0392b', '#e67e22', '#27ae60', '#16a085', '#7f8c8d', '#95a5a6'];
  for (let o = 0; o < state.oct; o++) { ctx.strokeStyle = cols[o]; ctx.globalAlpha = 0.6; ctx.beginPath(); rows.forEach((r, x) => { const v = Math.max(0, Math.min(1, 0.5 + (r.parts[o] / r.norm) * 1.8)); if (x) ctx.lineTo(X(x), Y(v)); else ctx.moveTo(X(x), Y(v)); }); ctx.stroke(); }
  ctx.globalAlpha = 1; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2.5; ctx.beginPath(); rows.forEach((r, x) => { if (x) ctx.lineTo(X(x), Y(r.h)); else ctx.moveTo(X(x), Y(r.h)); }); ctx.stroke(); ctx.lineWidth = 1;
  ctx.fillStyle = '#5b6672'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(`断面（${state.row} 行目）：細い線＝1 段ずつの波、太い線＝合計（高さ 0〜1）`, 30, 2);
}
const redraw = redrawer(draw);
function render(rebuild) {
  if (rebuild || !state.H) build();
  const hide = lesson.answer !== 'show';
  $('seedIn').value = state.seed; $('islandC').checked = state.island;
  [['oct', 'octR', 'octV', (v) => `${v} 段`], ['per', 'perR', 'perV', (v) => `× ${v.toFixed(2)}`], ['sc', 'scR', 'scV', (v) => `${v} px`], ['sea', 'seaR', 'seaV', (v) => v.toFixed(2)], ['row', 'rowR', 'rowV', (v) => `${v}`]].forEach(([k, r, vv, f]) => { $(r).value = state[k]; $(vv).textContent = f(state[k]); });
  paint();
  let land = 0, hi = 0, hx = 0, hy = 0; state.H.forEach((h, i) => { if (h >= state.sea) land++; if (h > hi) { hi = h; hx = i % MW; hy = Math.floor(i / MW); } });
  $('sLand').textContent = hide ? '？' : `${((land / state.H.length) * 100).toFixed(1)}%`; $('sHigh').textContent = hide ? '？' : hi.toFixed(3);
  const amps = Array.from({ length: state.oct }, (_, o) => state.per ** o), tot = amps.reduce((a, b) => a + b, 0);
  $('calc').innerHTML = `段ごとの幅と強さ：<br>${amps.map((a, o) => `${o + 1} 段目：幅 ${(state.sc / 2 ** o).toFixed(1)} px・強さ ${a.toFixed(3)}`).join('<br>')}<br>強さの合計 ${tot.toFixed(3)} で割って 0〜1 にそろえる${hide ? '' : `<br>一番高い所は (${hx}, ${hy})`}`;
  redraw();
}
$('seedIn').addEventListener('change', (e) => { const n = Math.abs(Math.floor(Number(e.target.value))) || 0; state.seed = n; render(true); });
$('rndBtn').addEventListener('click', () => { state.seed = Math.floor(Math.random() * 100000); render(true); });
$('islandC').addEventListener('change', (e) => { state.island = e.target.checked; render(true); });
[['oct', 'octR', true], ['per', 'perR', true], ['sc', 'scR', true], ['sea', 'seaR', false], ['row', 'rowR', false]].forEach(([k, r, rb]) => $(r).addEventListener('input', (e) => { state[k] = k === 'oct' || k === 'sc' || k === 'row' ? Math.round(Number(e.target.value)) : Number(e.target.value); render(rb); }));
$('map').addEventListener('pointerdown', (e) => { const r = $('map').getBoundingClientRect(); state.row = Math.max(0, Math.min(MH - 1, Math.round(((e.clientY - r.top) / r.height) * MH))); render(false); });
new ResizeObserver(redraw).observe(cv);
render(true);
window.Steps.init('procedural-terrain', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (num(v.seed) !== null) state.seed = Math.floor(num(v.seed)); if (num(v.oct)) state.oct = Math.max(1, Math.min(7, Math.round(num(v.oct)))); if (num(v.per)) state.per = num(v.per); if (num(v.sea)) state.sea = num(v.sea); if (v.island) state.island = v.island === 'on'; }
  render(true);
});
