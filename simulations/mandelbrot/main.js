'use strict';

/*
 * マンデルブロ集合をさがす。画面の 1 点ずつ z ← z² ＋ c を本当にくり返し、|z| ＞ 2 になるまでの回数で色をぬる（計算は画面の半分の細かさで行い、のばして表示）。点を調べると、くり返しの道すじと最初の値を出す。
 */
const { $, seg, num } = window.Kit;
const { redrawer } = window.Plot;
const HOME = { x: -0.6, y: 0, w: 3.4 };
const PRE = [['有名な場所…', null], ['タツノオトシゴの谷', { x: -0.745, y: 0.11, w: 0.04 }], ['小さなマンデルブロ', { x: -1.7497, y: 0, w: 0.006 }], ['うずまき', { x: -0.7436, y: 0.1318, w: 0.0025 }], ['ぞうの谷', { x: 0.28, y: 0.008, w: 0.03 }]];
const state = { v: { ...HOME }, n: 100, tool: 'zoom', c: null, ops: 0 };
const lesson = { answer: 'show' };
const cv = $('cv');
let img = null, imgKey = '';
function iterate(cr, ci, n) { let x = 0, y = 0, k = 0; while (k < n && x * x + y * y <= 4) { const t = x * x - y * y + cr; y = 2 * x * y + ci; x = t; k++; } return k; }
function orbit(cr, ci, n) { const P = [[0, 0]]; let x = 0, y = 0; for (let k = 0; k < n; k++) { const t = x * x - y * y + cr; y = 2 * x * y + ci; x = t; P.push([x, y]); if (x * x + y * y > 4) break; } return P; }
function draw() {
  const g = cv.getContext('2d'), r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1, W = Math.max(1, Math.round(r.width)), H = Math.max(1, Math.round(r.height));
  if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const sw = Math.ceil(W / 2), sh = Math.ceil(H / 2), key = `${sw}x${sh}:${state.v.x},${state.v.y},${state.v.w},${state.n}`;
  if (key !== imgKey) {
    const off = new OffscreenCanvas(sw, sh), o = off.getContext('2d'), im = o.createImageData(sw, sh), sc = state.v.w / sw; let ops = 0;
    for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) { const cr = state.v.x + (i - sw / 2) * sc, ci = state.v.y - (j - sh / 2) * sc, k = iterate(cr, ci, state.n); ops += k; const p = (j * sw + i) * 4; if (k >= state.n) { im.data[p] = 15; im.data[p + 1] = 20; im.data[p + 2] = 30; } else { const t = Math.sqrt(k / state.n); im.data[p] = 255 * Math.min(1, t * 2.2); im.data[p + 1] = 255 * Math.min(1, t * 1.4) * 0.85; im.data[p + 2] = 120 + 135 * (1 - t); } im.data[p + 3] = 255; }
    o.putImageData(im, 0, 0); img = off; imgKey = key; state.ops = ops; renderStats();
  }
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(img, 0, 0, W, H);
  if (state.c && lesson.answer === 'show') { const P = orbit(state.c[0], state.c[1], Math.min(state.n, 60)), sc = state.v.w / W, X = (x) => W / 2 + (x - state.v.x) / sc, Y = (y) => H / 2 - (y - state.v.y) / sc; g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.stroke(); g.fillStyle = '#fff'; P.forEach(([x, y]) => { g.beginPath(); g.arc(X(x), Y(y), 2.2, 0, 7); g.fill(); }); }
  if (state.c) { const sc = state.v.w / W; g.strokeStyle = '#e2703a'; g.lineWidth = 2; g.beginPath(); g.arc(W / 2 + (state.c[0] - state.v.x) / sc, H / 2 - (state.c[1] - state.v.y) / sc, 6, 0, 7); g.stroke(); }
}
const redraw = redrawer(draw);
function renderStats() {
  const hide = lesson.answer !== 'show';
  $('sZ').textContent = `${Math.round(HOME.w / state.v.w).toLocaleString()} 倍`; $('sOps').textContent = `${(state.ops / 1e6).toFixed(2)} 百万回`;
  if (!state.c) { $('sRes').textContent = '—'; $('calc').innerHTML = '「点を調べる」にして画面を押すか、c の値を入れよう。'; return; }
  const [cr, ci] = state.c, k = iterate(cr, ci, state.n), P = orbit(cr, ci, 6);
  $('sRes').textContent = hide ? '？' : k >= state.n ? '大きくならない（黒）' : `${k} 回目で 2 をこえた`; $('sRes').className = `v ${hide ? '' : k >= state.n ? 'good' : 'bad'}`;
  const f = (x, y) => `${x.toFixed(3)} ${y < 0 ? '−' : '＋'} ${Math.abs(y).toFixed(3)}i`;
  $('calc').innerHTML = `c ＝ ${f(cr, ci)}<br>` + (hide ? 'くり返すとどうなる？ 予想してから開こう。' : P.map(([x, y], i) => `z${i} ＝ ${f(x, y)}　|z| ＝ ${Math.hypot(x, y).toFixed(3)}`).join('<br>') + (P.length < 7 ? '<br>→ 2 をこえたので、ここでおしまい' : '<br>…'));
}
function render() { $('nR').value = state.n; $('nV').textContent = state.n; if (state.c && document.activeElement !== $('reIn') && document.activeElement !== $('imIn')) { $('reIn').value = state.c[0]; $('imIn').value = state.c[1]; } renderStats(); redraw(); }
cv.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(), sc = state.v.w / r.width, x = state.v.x + (e.clientX - r.left - r.width / 2) * sc, y = state.v.y - (e.clientY - r.top - r.height / 2) * sc; if (state.tool === 'zoom') { state.v = { x, y, w: state.v.w / 3 }; } else { state.c = [Number(x.toPrecision(8)), Number(y.toPrecision(8))]; } render(); });
seg('toolSeg', (v) => { state.tool = v; });
$('outBtn').addEventListener('click', () => { state.v.w = Math.min(HOME.w * 2, state.v.w * 3); render(); });
$('homeBtn').addEventListener('click', () => { state.v = { ...HOME }; render(); });
$('preSel').innerHTML = PRE.map(([n], i) => `<option value="${i}">${n}</option>`).join('');
$('preSel').addEventListener('change', (e) => { const p = PRE[Number(e.target.value)][1]; if (p) { state.v = { ...p }; render(); } });
$('goBtn').addEventListener('click', () => { const a = num($('reIn').value), b = num($('imIn').value); if (a !== null && b !== null) { state.c = [a, b]; render(); } });
$('nR').addEventListener('input', (e) => { state.n = Math.round(Number(e.target.value)); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('mandelbrot', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (num(v.n)) state.n = num(v.n); if (v.place !== undefined && v.place !== '') { const p = Number(v.place); state.v = p ? { ...PRE[p][1] } : { ...HOME }; } if (v.c) { const m = String(v.c).match(/(-?[\d.]+)\s*,\s*(-?[\d.]+)/); if (m) state.c = [Number(m[1]), Number(m[2])]; } }
  render();
});
