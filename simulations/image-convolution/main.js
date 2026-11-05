'use strict';

/*
 * 畳み込みフィルタ（情報Ⅱ (3)）。28×28 の白黒の画像で本物の畳み込みを計算する。写真は画面の中だけで処理する。
 */
const { $, canvas, seg, num } = window.Kit;
const { redrawer, COLORS, FONT } = window.Plot;
const S = 28;
const K = { v: [-1, 0, 1, -2, 0, 2, -1, 0, 1], h: [-1, -2, -1, 0, 0, 0, 1, 2, 1], d1: [0, 1, 2, -1, 0, 1, -2, -1, 0], d2: [2, 1, 0, 1, 0, -1, 0, -1, -2], edge: [-1, -1, -1, -1, 8, -1, -1, -1, -1], blur: [0.11, 0.11, 0.11, 0.11, 0.11, 0.11, 0.11, 0.11, 0.11], sharp: [0, -1, 0, -1, 5, -1, 0, -1, 0], id: [0, 0, 0, 0, 1, 0, 0, 0, 0] };
const NAMES = { v: 'たて', h: 'よこ', d1: '／', d2: '＼', edge: '輪郭' };
const state = { img: new Float32Array(S * S), kern: K.v.slice(), kname: 'v', pool: false, pen: 1, pick: null };
const cv = $('cv');
const put = (x, y, v, r = 1) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < S && Y < S) { const f = Math.max(0, 1 - 0.45 * Math.hypot(dx, dy)); state.img[Y * S + X] = v ? Math.max(state.img[Y * S + X], f) : 0; } } };
const line = (x0, y0, x1, y1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2 + 1; for (let i = 0; i <= n; i++) put(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), 1); };
function preset(n) { state.img.fill(0); if (n === 'seven') { line(6, 6, 21, 6); line(21, 6, 11, 23); } if (n === 'four') { line(17, 4, 6, 17); line(6, 17, 22, 17); line(17, 4, 17, 24); } if (n === 'zero') { for (let t = 0; t < 6.3; t += 0.1) put(Math.round(14 + 6 * Math.cos(t)), Math.round(14 + 9 * Math.sin(t)), 1); } if (n === 'cross') { line(5, 22, 22, 5); } }
function convolve(k, src = state.img) { const out = new Float32Array(S * S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let s = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < S && Y < S) s += src[Y * S + X] * k[(j + 1) * 3 + i + 1]; } out[y * S + x] = s; } return out; }
function geom(W, H) { const c = Math.min(W / 2 - 16, H - 22); return { c, x0: 2, x1: W / 2 + 8, y0: 20, s: c / S }; }
function draw() {
  const { ctx, W, H } = canvas(cv), g = geom(W, H);
  ctx.fillStyle = COLORS.ink; ctx.font = `700 12px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText('もとの画像（指やマウスでかける）', g.x0, 13); ctx.fillText(state.pool ? 'フィルタの結果（プーリング後）' : 'フィルタの結果（赤：正 青：負）', g.x1, 13);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = 255 - Math.round(state.img[y * S + x] * 255); ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(g.x0 + x * g.s, g.y0 + y * g.s, g.s + 0.5, g.s + 0.5); }
  ctx.strokeStyle = '#c9ced4'; ctx.strokeRect(g.x0, g.y0, g.c, g.c);
  const out = convolve(state.kern), mx = Math.max(0.01, ...out.map(Math.abs)), col = (v) => { const k = Math.min(1, Math.abs(v) / mx), f = Math.round(255 - k * 225); return v >= 0 ? `rgb(255,${f},${f})` : `rgb(${f},${f},255)`; };
  if (state.pool) { const P = S / 2, ps = g.c / P; for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) { let b = 0; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const v = out[(y * 2 + j) * S + x * 2 + i]; if (Math.abs(v) > Math.abs(b)) b = v; } ctx.fillStyle = col(b); ctx.fillRect(g.x1 + x * ps, g.y0 + y * ps, ps + 0.5, ps + 0.5); } }
  else for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { ctx.fillStyle = col(out[y * S + x]); ctx.fillRect(g.x1 + x * g.s, g.y0 + y * g.s, g.s + 0.5, g.s + 0.5); }
  ctx.strokeRect(g.x1, g.y0, g.c, g.c);
  if (state.pick) { const [x, y] = state.pick; ctx.strokeStyle = COLORS.warm; ctx.lineWidth = 2; ctx.strokeRect(g.x0 + (x - 1) * g.s, g.y0 + (y - 1) * g.s, g.s * 3, g.s * 3); ctx.strokeRect(g.x1 + x * g.s, g.y0 + y * g.s, g.s, g.s); ctx.lineWidth = 1; }
  const b = canvas($('bars')), keys = Object.keys(NAMES), vals = keys.map((k) => { const o = convolve(K[k]); return o.reduce((a, v) => a + Math.max(0, v), 0); }), vm = Math.max(0.01, ...vals), bw = (b.W - 20) / keys.length;
  keys.forEach((k, i) => { const h = ((b.H - 26) * vals[i]) / vm; b.ctx.fillStyle = k === state.kname ? COLORS.warm : COLORS.main; b.ctx.fillRect(10 + i * bw + 6, b.H - 18 - h, bw - 12, h); b.ctx.fillStyle = COLORS.ink; b.ctx.font = `11px ${FONT}`; b.ctx.textAlign = 'center'; b.ctx.fillText(NAMES[k], 10 + (i + 0.5) * bw, b.H - 5); });
}
const redraw = redrawer(draw);
function renderKern() { const box = $('kern'); box.innerHTML = ''; state.kern.forEach((v, i) => { const inp = document.createElement('input'); inp.className = 'text'; inp.type = 'number'; inp.step = 'any'; inp.value = v; inp.style.textAlign = 'center'; inp.setAttribute('aria-label', `フィルタの ${i + 1} 番目の数`); inp.addEventListener('input', (e) => { state.kern[i] = Number(e.target.value) || 0; state.kname = ''; update(); }); box.append(inp); }); }
function update() {
  $('poolChk').checked = state.pool;
  if (state.pick) { const [x, y] = state.pick, parts = []; let s = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = x + i, Y = y + j, v = X >= 0 && Y >= 0 && X < S && Y < S ? state.img[Y * S + X] : 0, k = state.kern[(j + 1) * 3 + i + 1]; s += v * k; if (k !== 0 && v !== 0) parts.push(`${Number(k.toFixed(2))}×${v.toFixed(1)}`); } $('calc').innerHTML = `この位置の値 ＝ ${parts.join(' ＋ ') || '0'} ＝ <b>${s.toFixed(2)}</b>`; }
  redraw();
}
$('kSel').addEventListener('change', (e) => { state.kname = e.target.value; state.kern = K[e.target.value].slice(); renderKern(); update(); });
$('picSel').addEventListener('change', (e) => { preset(e.target.value); update(); });
$('clearBtn').addEventListener('click', () => { state.img.fill(0); update(); });
$('poolChk').addEventListener('change', (e) => { state.pool = e.target.checked; update(); });
const setPen = seg('penSeg', (v) => { state.pen = Number(v); });
$('fileIn').addEventListener('change', (e) => { const f = e.target.files[0]; if (!f) return; const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }), s = Math.max(S / img.width, S / img.height); g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); g.drawImage(img, (S - img.width * s) / 2, (S - img.height * s) / 2, img.width * s, img.height * s); const d = g.getImageData(0, 0, S, S).data; for (let i = 0; i < S * S; i++) state.img[i] = 1 - (0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]) / 255; URL.revokeObjectURL(img.src); update(); }; img.src = URL.createObjectURL(f); });
let drawing = false;
const at = (e) => { const r = cv.getBoundingClientRect(), g = geom(r.width, r.height), x = e.clientX - r.left, y = e.clientY - r.top; if (x >= g.x0 && x < g.x0 + g.c && y >= g.y0 && y < g.y0 + g.c) return { side: 0, cx: Math.floor((x - g.x0) / g.s), cy: Math.floor((y - g.y0) / g.s) }; if (x >= g.x1 && x < g.x1 + g.c && y >= g.y0 && y < g.y0 + g.c) return { side: 1, cx: Math.floor((x - g.x1) / g.s), cy: Math.floor((y - g.y0) / g.s) }; return null; };
cv.addEventListener('pointerdown', (e) => { const a = at(e); if (!a) return; if (a.side === 0) { drawing = true; cv.setPointerCapture?.(e.pointerId); put(a.cx, a.cy, state.pen); update(); } else { state.pick = [a.cx, a.cy]; update(); } });
cv.addEventListener('pointermove', (e) => { if (!drawing) return; const a = at(e); if (a && a.side === 0) { put(a.cx, a.cy, state.pen); update(); } });
window.addEventListener('pointerup', () => { drawing = false; });
new ResizeObserver(redraw).observe(cv);
preset('seven'); renderKern(); update();
window.Steps.init('image-convolution', (v, { entered }) => {
  if (entered) { if (v.pic) { preset(v.pic); $('picSel').value = v.pic; } if (v.k && K[v.k]) { state.kname = v.k; state.kern = K[v.k].slice(); $('kSel').value = v.k; renderKern(); } state.pool = !!v.pool; state.pick = null; update(); }
});
