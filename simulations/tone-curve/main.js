'use strict';

/*
 * 写真アプリの色調整（トーンカーブ）。両はしと 3 つの点を通る折れ線のカーブで 0〜255 の置きかえ表を作り、RGB それぞれに本当に当てはめる。明るさのヒストグラム、白とび・黒つぶれの画素数、使われた明るさの種類を数える。
 */
const { $, canvas, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const PRE = { id: ['そのまま', [64, 128, 192]], bright: ['明るく', [110, 190, 240]], dark: ['暗く', [30, 70, 140]], s: ['コントラスト強く', [35, 128, 220]], flat: ['ねむい感じ', [90, 128, 166]], inv: ['白黒反転', [192, 128, 64], [255, 0]], over: ['明るくしすぎ', [200, 255, 255]] };
const state = { y: [64, 128, 192], e: [0, 255], clip: true, src: null };
const lesson = { answer: 'show' };
const cv = $('cv'), hist = $('hist');
function scene() {
  const c = document.createElement('canvas'); c.width = 240; c.height = 160; const g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, 90); sky.addColorStop(0, '#9cc3df'); sky.addColorStop(1, '#e6eef2'); g.fillStyle = sky; g.fillRect(0, 0, 240, 160);
  g.fillStyle = '#f2f0e4'; g.beginPath(); g.arc(190, 34, 18, 0, 7); g.fill();
  g.fillStyle = '#56704c'; g.beginPath(); g.moveTo(0, 160); g.lineTo(0, 92); g.lineTo(70, 70); g.lineTo(140, 96); g.lineTo(240, 80); g.lineTo(240, 160); g.fill();
  g.fillStyle = '#2d3a2a'; g.fillRect(30, 100, 40, 60); g.fillStyle = '#6b5a4a'; g.fillRect(150, 110, 60, 40); g.fillStyle = '#3a2f26'; g.fillRect(170, 126, 14, 24);
  const im = g.getImageData(0, 0, 240, 160); let r = 7; for (let i = 0; i < im.data.length; i += 4) { r = (r * 1103515245 + 12345) % 2147483648; const n = ((r / 2147483648) - 0.5) * 18; for (let c = 0; c < 3; c++) im.data[i + c] += n; }
  return im;
}
const X = [0, 64, 128, 192, 255];
function lut() { const Y = [state.e[0], ...state.y, state.e[1]], t = new Uint8ClampedArray(256); for (let v = 0; v < 256; v++) { let k = 0; while (k < 3 && v > X[k + 1]) k++; const a = X[k], b = X[k + 1]; t[v] = Math.round(Y[k] + ((v - a) / (b - a)) * (Y[k + 1] - Y[k])); } return t; }
const lum = (d, i) => Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
let view = null, drag = -1;
function draw() {
  const { ctx, W, H } = canvas(cv), s = Math.min(W, H) - 20, ox = (W - s) / 2, oy = (H - s) / 2, P = (x, y) => [ox + (x / 255) * s, oy + s - (y / 255) * s]; view = { s, ox, oy };
  ctx.strokeStyle = '#e6e9ed'; for (let k = 0; k <= 4; k++) { ctx.beginPath(); ctx.moveTo(...P(k * 64, 0)); ctx.lineTo(...P(k * 64, 255)); ctx.moveTo(...P(0, k * 64)); ctx.lineTo(...P(255, k * 64)); ctx.stroke(); }
  ctx.strokeStyle = '#9aa5b1'; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(...P(0, 0)); ctx.lineTo(...P(255, 255)); ctx.stroke(); ctx.setLineDash([]);
  const T = lut(); ctx.strokeStyle = COLORS.warm; ctx.lineWidth = 2.5; ctx.beginPath(); for (let v = 0; v < 256; v++) { const p = P(v, T[v]); if (v) ctx.lineTo(...p); else ctx.moveTo(...p); } ctx.stroke(); ctx.lineWidth = 1;
  state.y.forEach((y, k) => { const p = P(X[k + 1], Math.min(255, y)); ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(p[0], p[1], 7, 0, 7); ctx.fill(); });
  ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('もとの明るさ →', ox + s / 2, oy + s + 14);
}
function drawHist(a, b) {
  const { ctx, W, H } = canvas(hist), mx = Math.max(...a, ...b, 1), bw = (W - 20) / 256;
  [[a, 'rgba(155,165,177,0.6)'], [b, 'rgba(31,122,209,0.6)']].forEach(([h, c]) => { ctx.fillStyle = c; h.forEach((n, v) => { const hh = Math.sqrt(n / mx) * (H - 20); ctx.fillRect(10 + v * bw, H - 14 - hh, Math.max(1, bw), hh); }); });
  ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('0（黒）', 10, H - 2); ctx.textAlign = 'right'; ctx.fillText('255（白）', W - 10, H - 2); ctx.textAlign = 'center'; ctx.fillText('灰色＝もと、青＝調整後（たては √ で表示）', W / 2, 10);
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', S = state.src, T = lut(), O = new ImageData(S.width, S.height), hA = Array(256).fill(0), hB = Array(256).fill(0); let w = 0, bk = 0; const used = new Set();
  for (let i = 0; i < S.data.length; i += 4) { const before = lum(S.data, i); hA[before]++; for (let c = 0; c < 3; c++) O.data[i + c] = T[S.data[i + c]]; O.data[i + 3] = 255; const l = lum(O.data, i); hB[l]++; used.add(l); const hiClip = O.data[i] === 255 && O.data[i + 1] === 255 && O.data[i + 2] === 255 && before < 250, loClip = O.data[i] === 0 && O.data[i + 1] === 0 && O.data[i + 2] === 0 && before > 5; if (hiClip) w++; if (loClip) bk++; if (state.clip && !hide) { if (hiClip) { O.data[i] = 230; O.data[i + 1] = 40; O.data[i + 2] = 40; } if (loClip) { O.data[i] = 40; O.data[i + 1] = 90; O.data[i + 2] = 230; } } }
  const ca = $('cA'), cb = $('cB'); ca.width = cb.width = S.width; ca.height = cb.height = S.height; ca.getContext('2d').putImageData(S, 0, 0); cb.getContext('2d').putImageData(O, 0, 0);
  drawHist(hA, hB);
  const n = S.width * S.height, usedA = new Set(); for (let i = 0; i < S.data.length; i += 4) usedA.add(lum(S.data, i));
  $('sW').textContent = hide ? '？' : `${((w / n) * 100).toFixed(1)}%`; $('sB').textContent = hide ? '？' : `${((bk / n) * 100).toFixed(1)}%`; $('sL').textContent = hide ? '？' : `${usedA.size} → ${used.size} 種類`;
  $('sW').className = `v ${hide ? '' : w / n > 0.02 ? 'bad' : ''}`;
  $('calc').innerHTML = hide ? '予想してから開こう。' : `置きかえ表の例：50 → ${T[50]}、128 → ${T[128]}、200 → ${T[200]}<br>点：(0, ${state.e[0]})・(64, ${state.y[0]})・(128, ${state.y[1]})・(192, ${state.y[2]})・(255, ${state.e[1]}) を折れ線でつなぐ<br>使われた明るさの種類が減ると、元にはもどせない`;
  redraw();
}
const toY = (e) => { const r = cv.getBoundingClientRect(), y = e.clientY - r.top; return Math.round(Math.max(0, Math.min(255, ((view.oy + view.s - y) / view.s) * 255))); };
cv.addEventListener('pointerdown', (e) => { if (!view) return; const r = cv.getBoundingClientRect(), x = ((e.clientX - r.left - view.ox) / view.s) * 255; drag = [64, 128, 192].map((v, k) => [Math.abs(v - x), k]).sort((a, b) => a[0] - b[0])[0][1]; state.y[drag] = toY(e); cv.setPointerCapture?.(e.pointerId); render(); });
cv.addEventListener('pointermove', (e) => { if (drag >= 0) { state.y[drag] = toY(e); render(); } });
['pointerup', 'pointercancel'].forEach((t) => cv.addEventListener(t, () => { drag = -1; }));
cv.style.touchAction = 'none';
$('pre').innerHTML = Object.entries(PRE).map(([k, v]) => `<button class="btn" data-p="${k}">${v[0]}</button>`).join('');
$('pre').addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (b) { state.y = PRE[b.dataset.p][1].slice(); state.e = (PRE[b.dataset.p][2] || [0, 255]).slice(); render(); } });
$('clipC').addEventListener('change', (e) => { state.clip = e.target.checked; render(); });
$('fileIn').addEventListener('change', (e) => { const f = e.target.files[0]; if (!f) return; const img = new Image(); img.onload = () => { const s = Math.min(1, 320 / img.width), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); const g = c.getContext('2d'); g.drawImage(img, 0, 0, c.width, c.height); state.src = g.getImageData(0, 0, c.width, c.height); render(); }; img.src = URL.createObjectURL(f); });
new ResizeObserver(redraw).observe(cv);
state.src = scene(); render();
window.Steps.init('tone-curve', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered && v.pre && PRE[v.pre]) { state.y = PRE[v.pre][1].slice(); state.e = (PRE[v.pre][2] || [0, 255]).slice(); }
  render();
});
