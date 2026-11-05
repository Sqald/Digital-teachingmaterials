'use strict';

/*
 * 減色とディザリング（情報Ⅰ (2)）。メディアンカット法でパレットを作り、誤差拡散（Floyd–Steinberg）か規則的なディザをかける。写真は画面の中だけで処理する。
 */
const { $, canvas, seg, range, num } = window.Kit;
const { hideable, redrawer, COLORS, FONT } = window.Plot;
const N = 200;
const off = document.createElement('canvas'); off.width = off.height = N;
const g0 = off.getContext('2d', { willReadFrequently: true });
const out = document.createElement('canvas'); out.width = out.height = N;
const state = { pic: 'scene', k: 16, dit: 'none', gray: false, custom: null, src: null, err: 0, pal: [] };
const lesson = { answer: 'show' };
const cv = $('cv');
function load() {
  const g = g0;
  if (state.custom) { const s = Math.max(N / state.custom.width, N / state.custom.height); g.drawImage(state.custom, (N - state.custom.width * s) / 2, (N - state.custom.height * s) / 2, state.custom.width * s, state.custom.height * s); }
  else if (state.pic === 'scene') { const gr = g.createLinearGradient(0, 0, 0, N); gr.addColorStop(0, '#2a2f6b'); gr.addColorStop(0.45, '#e8775a'); gr.addColorStop(0.65, '#fbd08a'); gr.addColorStop(0.66, '#30436b'); gr.addColorStop(1, '#0f1a30'); g.fillStyle = gr; g.fillRect(0, 0, N, N); const sun = g.createRadialGradient(100, 118, 2, 100, 118, 60); sun.addColorStop(0, 'rgba(255,245,200,1)'); sun.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = sun; g.fillRect(0, 40, N, 92); g.fillStyle = '#10131f'; g.beginPath(); g.moveTo(0, 150); g.lineTo(60, 112); g.lineTo(110, 150); g.lineTo(160, 120); g.lineTo(200, 150); g.lineTo(200, 200); g.lineTo(0, 200); g.fill(); }
  else if (state.pic === 'grad') { const d = g.createImageData(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; d.data[i] = (x / N) * 255; d.data[i + 1] = (y / N) * 255; d.data[i + 2] = 255 - (x / N) * 255; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }
  else { g.fillStyle = '#cfe3f5'; g.fillRect(0, 0, N, N); const sk = g.createRadialGradient(90, 80, 10, 100, 100, 75); sk.addColorStop(0, '#ffe4cf'); sk.addColorStop(1, '#d99a78'); g.fillStyle = sk; g.beginPath(); g.ellipse(100, 105, 60, 72, 0, 0, 7); g.fill(); g.fillStyle = '#3a2a22'; g.beginPath(); g.ellipse(100, 55, 62, 36, 0, Math.PI, 0); g.fill(); g.fillStyle = '#222'; [75, 125].forEach((x) => { g.beginPath(); g.arc(x, 95, 6, 0, 7); g.fill(); }); g.strokeStyle = '#a03a3a'; g.lineWidth = 4; g.beginPath(); g.arc(100, 125, 22, 0.2, Math.PI - 0.2); g.stroke(); }
  state.src = g.getImageData(0, 0, N, N);
  if (state.gray === true) { const a = state.src.data; for (let i = 0; i < a.length; i += 4) { const v = 0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2]; a[i] = a[i + 1] = a[i + 2] = v; } }
}
function medianCut(data, k) {
  const pts = []; for (let i = 0; i < data.length; i += 16) pts.push([data[i], data[i + 1], data[i + 2]]);
  let boxes = [pts];
  while (boxes.length < k) { let best = -1, bi = -1, ch = 0; boxes.forEach((b, i) => { if (b.length < 2) return; for (let c = 0; c < 3; c++) { let mn = 255, mx = 0; for (const p of b) { if (p[c] < mn) mn = p[c]; if (p[c] > mx) mx = p[c]; } if (mx - mn > best) { best = mx - mn; bi = i; ch = c; } } }); if (bi < 0 || best === 0) break; const b = boxes[bi].sort((p, q) => p[ch] - q[ch]), m = Math.floor(b.length / 2); boxes.splice(bi, 1, b.slice(0, m), b.slice(m)); }
  return boxes.filter((b) => b.length).map((b) => { const s = [0, 0, 0]; b.forEach((p) => { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; }); return s.map((v) => Math.round(v / b.length)); });
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function reduce() {
  const pal = medianCut(state.src.data, state.k), img = new Float32Array(state.src.data), near = (r, g, b) => { let bi = 0, bd = Infinity; for (let i = 0; i < pal.length; i++) { const p = pal[i], d = (p[0] - r) ** 2 + (p[1] - g) ** 2 + (p[2] - b) ** 2; if (d < bd) { bd = d; bi = i; } } return pal[bi]; };
  const o = out.getContext('2d').createImageData(N, N), spread = 255 / Math.max(1, Math.cbrt(pal.length)); let se = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4; let r = img[i], g = img[i + 1], b = img[i + 2];
    if (state.dit === 'bayer') { const t = (BAYER[(y % 4) * 4 + (x % 4)] / 16 - 0.47) * spread; r += t; g += t; b += t; }
    const p = near(r, g, b); o.data[i] = p[0]; o.data[i + 1] = p[1]; o.data[i + 2] = p[2]; o.data[i + 3] = 255;
    if (state.dit === 'fs') { const er = img[i] - p[0], eg = img[i + 1] - p[1], eb = img[i + 2] - p[2], add = (dx, dy, w) => { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= N || Y >= N) return; const j = (Y * N + X) * 4; img[j] += er * w; img[j + 1] += eg * w; img[j + 2] += eb * w; }; add(1, 0, 7 / 16); add(-1, 1, 3 / 16); add(0, 1, 5 / 16); add(1, 1, 1 / 16); }
    const q = state.src.data; se += Math.abs(q[i] - p[0]) + Math.abs(q[i + 1] - p[1]) + Math.abs(q[i + 2] - p[2]);
  }
  out.getContext('2d').putImageData(o, 0, 0); state.pal = pal; state.err = se / (N * N * 3);
}
function draw() { const { ctx, W, H } = canvas(cv), s = Math.min(W / 2 - 10, H - 20); ctx.fillStyle = COLORS.ink; ctx.font = `700 12px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText('もとの画像', 2, 13); ctx.fillText(`${state.pal.length} 色にした画像`, W / 2 + 4, 13); ctx.imageSmoothingEnabled = false; ctx.drawImage(off, 2, 18, s, s); ctx.drawImage(out, W / 2 + 4, 18, s, s); }
const redraw = redrawer(draw);
function update(rec = true) {
  if (rec) { reduce(); }
  $('kR').value = state.k; $('kV').textContent = `${state.k} 色`; $('grayChk').checked = state.gray;
  const bits = Math.ceil(Math.log2(state.pal.length || 2)), hidden = lesson.answer !== 'show', sz = (N * N * bits) / 8 + state.pal.length * 3;
  hideable($('bpp'), `${bits} ビット`, hidden); hideable($('size'), `${(sz / 1024).toFixed(1)} KB`, hidden); hideable($('err'), state.err.toFixed(1), hidden);
  $('calc').innerHTML = `画素 ${N}×${N} × ${bits} ビット ÷ 8 ＋ パレット ${state.pal.length} 色 × 3 バイト ＝ ${(sz / 1024).toFixed(1)} KB<br>フルカラー（24 ビット）なら ${((N * N * 3) / 1024).toFixed(1)} KB`;
  $('pal').innerHTML = state.pal.slice(0, 64).map((p) => `<span style="width:18px;height:18px;border-radius:3px;background:rgb(${p.join(',')})" title="#${p.map((v) => v.toString(16).padStart(2, '0')).join('')}"></span>`).join('') + (state.pal.length > 64 ? `<span class="note">ほか ${state.pal.length - 64} 色</span>` : '');
  redraw();
}
const setDit = seg('ditSeg', (v) => { state.dit = v; update(); });
range('kR', (v) => { state.k = Math.round(v); update(); });
$('picSel').addEventListener('change', (e) => { state.pic = e.target.value; state.custom = null; load(); update(); });
$('grayChk').addEventListener('change', (e) => { state.gray = e.target.checked; load(); update(); });
$('fileIn').addEventListener('change', (e) => { const f = e.target.files[0]; if (!f) return; const img = new Image(); img.onload = () => { state.custom = img; load(); URL.revokeObjectURL(img.src); update(); }; img.src = URL.createObjectURL(f); });
new ResizeObserver(redraw).observe(cv);
load(); update();
window.Steps.init('color-reduction', (v, { entered }) => {
  if (entered) { if (v.pic) { state.pic = v.pic; $('picSel').value = v.pic; state.custom = null; load(); } if (num(v.k)) state.k = num(v.k); if (v.dit) { state.dit = v.dit; setDit(v.dit); } }
  lesson.answer = v.answer;
  update();
});
