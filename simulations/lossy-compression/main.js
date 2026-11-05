'use strict';

/*
 * 非可逆圧縮（情報Ⅰ (2)）
 * 256×256 のグレースケール画像に、本物の 8×8 DCT → 量子化 → 逆 DCT を行う（JPEG の輝度と同じ標準の量子化表）。
 * データ量は、0 の連続とそれ以外の個数から見積もる（ジグザグのラン＋値）。
 */
const { $, canvas, seg, range, num } = window.Kit;
const { hideable, redrawer, FONT, COLORS } = window.Plot;
const N = 256;
const Q50 = [16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99];
const ZZ = [0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63];
const C = Array.from({ length: 8 }, (_, u) => Array.from({ length: 8 }, (_, x) => (u === 0 ? Math.SQRT1_2 : 1) * 0.5 * Math.cos(((2 * x + 1) * u * Math.PI) / 16)));
const state = { pic: 'scene', q: 50, view: 'after', block: [10, 10], custom: null, src: new Float32Array(N * N), out: new Float32Array(N * N), coef: new Float32Array(N * N), quant: new Int16Array(N * N), est: 0, zeros: 0, psnr: 0 };
const lesson = { answer: 'show' };
const cv = $('cv');
const makeCanvas = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c; };
function loadPic() {
  const c = makeCanvas(), g = c.getContext('2d', { willReadFrequently: true });
  if (state.custom) { const s = Math.max(N / state.custom.width, N / state.custom.height); g.drawImage(state.custom, (N - state.custom.width * s) / 2, (N - state.custom.height * s) / 2, state.custom.width * s, state.custom.height * s); }
  else if (state.pic === 'scene') { const gr = g.createLinearGradient(0, 0, 0, N); gr.addColorStop(0, '#6aa8e0'); gr.addColorStop(0.7, '#e8f2fa'); gr.addColorStop(0.7, '#6b9e4f'); gr.addColorStop(1, '#3f6d30'); g.fillStyle = gr; g.fillRect(0, 0, N, N); g.fillStyle = '#fff2a0'; g.beginPath(); g.arc(180, 70, 34, 0, 7); g.fill(); g.fillStyle = '#7a4a26'; g.fillRect(58, 120, 22, 80); g.fillStyle = '#2f7a3a'; g.beginPath(); g.arc(69, 100, 42, 0, 7); g.fill(); }
  else if (state.pic === 'text') { g.fillStyle = '#fff'; g.fillRect(0, 0, N, N); g.fillStyle = '#000'; g.font = `700 44px ${FONT}`; g.textAlign = 'center'; g.fillText('情報Ⅰ', N / 2, 70); g.font = `20px ${FONT}`; g.fillText('文字のふちを見よう', N / 2, 110); g.fillText('ABC abc 123', N / 2, 145); g.lineWidth = 1; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(20, 170 + i * 6); g.lineTo(236, 170 + i * 6); g.stroke(); } }
  else if (state.pic === 'noise') { const d = g.createImageData(N, N); let s = 12345; for (let i = 0; i < d.data.length; i += 4) { s = (s * 1103515245 + 12345) & 0x7fffffff; const v = s >> 23 & 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }
  else { const d = g.createImageData(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = 128 + 80 * Math.sin(x / 45) * Math.cos(y / 60), i = (y * N + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }
  const a = g.getImageData(0, 0, N, N).data;
  for (let i = 0; i < N * N; i++) state.src[i] = 0.299 * a[i * 4] + 0.587 * a[i * 4 + 1] + 0.114 * a[i * 4 + 2];
}
function compress() {
  const q = state.q, sc = q < 50 ? 5000 / q : 200 - 2 * q, T = Q50.map((v) => Math.max(1, Math.min(255, Math.floor((v * sc + 50) / 100))));
  const b = new Float32Array(64), t = new Float32Array(64), r = new Float32Array(64);
  let bits = 0, zero = 0, se = 0;
  for (let by = 0; by < N; by += 8) for (let bx = 0; bx < N; bx += 8) {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) b[y * 8 + x] = state.src[(by + y) * N + bx + x] - 128;
    for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) { let s = 0; for (let x = 0; x < 8; x++) s += b[v * 8 + x] * C[u][x]; t[v * 8 + u] = s; }
    for (let u = 0; u < 8; u++) for (let v = 0; v < 8; v++) { let s = 0; for (let y = 0; y < 8; y++) s += t[y * 8 + u] * C[v][y]; const c = s, qv = Math.round(c / T[v * 8 + u]); state.coef[(by + v) * N + bx + u] = c; state.quant[(by + v) * N + bx + u] = qv; r[v * 8 + u] = qv * T[v * 8 + u]; if (qv === 0) zero++; }
    let run = 0;
    for (const z of ZZ) { const qv = state.quant[(by + (z >> 3)) * N + bx + (z & 7)]; if (qv === 0) run++; else { bits += 4 + Math.ceil(Math.log2(Math.abs(qv) + 1)) + 2 + Math.floor(run / 16) * 11; run = 0; } }
    bits += 4; // ブロックの終わり
    for (let y = 0; y < 8; y++) for (let u = 0; u < 8; u++) { let s = 0; for (let v = 0; v < 8; v++) s += r[v * 8 + u] * C[v][y]; t[y * 8 + u] = s; }
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { let s = 0; for (let u = 0; u < 8; u++) s += t[y * 8 + u] * C[u][x]; const v = Math.min(255, Math.max(0, s + 128)), p = (by + y) * N + bx + x; state.out[p] = v; const d = v - state.src[p]; se += d * d; }
  }
  state.est = bits / 8; state.zeros = zero / (N * N); state.psnr = se > 0 ? 10 * Math.log10((255 * 255) / (se / (N * N))) : Infinity;
}
const scratch = makeCanvas();
function paint(ctx, data, x, y, S, diff) {
  const g = scratch.getContext('2d'), d = g.createImageData(N, N);
  for (let i = 0; i < N * N; i++) { const v = diff ? Math.min(255, 128 + (data[i] - state.src[i]) * 4) : data[i]; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; }
  g.putImageData(d, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(scratch, x, y, S, S);
}
function draw() {
  const { ctx, W, H } = canvas(cv), S = Math.min(W / 2 - 8, H - 22);
  ctx.fillStyle = COLORS.ink; ctx.font = `700 12px ${FONT}`; ctx.textAlign = 'left';
  ctx.fillText('もとの画像', 2, 13); ctx.fillText(state.view === 'after' ? `画質 ${state.q} で圧縮` : '失われた部分（灰色＝差なし。4 倍に強調）', W / 2 + 4, 13);
  paint(ctx, state.src, 2, 18, S, false);
  paint(ctx, state.out, W / 2 + 4, 18, S, state.view === 'diff');
  const k = S / N, [bx, by] = state.block;
  ctx.strokeStyle = COLORS.warm; ctx.lineWidth = 2;
  ctx.strokeRect(2 + bx * 8 * k, 18 + by * 8 * k, 8 * k, 8 * k); ctx.strokeRect(W / 2 + 4 + bx * 8 * k, 18 + by * 8 * k, 8 * k, 8 * k);
  drawBlock();
}
function drawBlock() {
  const c = canvas($('blockCv')), { ctx, W, H } = c, [bx, by] = state.block, S = Math.min(W / 2 - 12, H - 18) / 8;
  const cell = (ox, get, title) => { ctx.fillStyle = COLORS.ink; ctx.font = `11px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(title, ox, 11); for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) { const x = get(by * 8 + v, bx * 8 + u), a = Math.min(1, Math.abs(x) / 90); ctx.fillStyle = x === 0 ? '#eef1f4' : x > 0 ? `rgba(31,122,209,${0.2 + a * 0.8})` : `rgba(208,64,43,${0.2 + a * 0.8})`; ctx.fillRect(ox + u * S, 16 + v * S, S - 1, S - 1); } };
  cell(2, (y, x) => Math.round(state.coef[y * N + x]), '分けた成分');
  cell(W / 2 + 6, (y, x) => state.quant[y * N + x], '丸めたあと（灰色は 0）');
}
const redraw = redrawer(draw);
const human = (b) => (b >= 1024 ? `${(b / 1024).toFixed(1)} KB` : `${Math.round(b)} B`);
function refresh() { compress(); update(); }
function update() {
  $('qR').value = state.q; $('qV').textContent = state.q; $('picSel').value = state.pic;
  const hidden = lesson.answer !== 'show';
  $('orig').textContent = human(N * N);
  hideable($('after'), `${human(state.est)}（1/${(N * N / state.est).toFixed(1)}）`, hidden);
  hideable($('zeros'), `${Math.round(state.zeros * 100)}%`, hidden);
  hideable($('psnr'), Number.isFinite(state.psnr) ? `${state.psnr.toFixed(1)} dB` : '差なし', hidden);
  redraw();
}
$('picSel').addEventListener('change', (e) => { state.pic = e.target.value; state.custom = null; loadPic(); refresh(); });
$('fileIn').addEventListener('change', (e) => { const f = e.target.files[0]; if (!f) return; const img = new Image(); img.onload = () => { state.custom = img; URL.revokeObjectURL(img.src); loadPic(); refresh(); }; img.src = URL.createObjectURL(f); });
range('qR', (v) => { state.q = Math.round(v); refresh(); });
const setV = seg('viewSeg', (v) => { state.view = v; redraw(); });
cv.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(), S = Math.min(r.width / 2 - 8, r.height - 22), x = e.clientX - r.left, y = e.clientY - r.top - 18, X = x > r.width / 2 ? x - r.width / 2 - 4 : x - 2; if (X < 0 || y < 0 || X > S || y > S) return; state.block = [Math.min(31, Math.floor((X / S) * 32)), Math.min(31, Math.floor((y / S) * 32))]; redraw(); });
new ResizeObserver(redraw).observe(cv);
loadPic(); refresh();
window.Steps.init('lossy-compression', (v, { entered }) => {
  if (entered) {
    if (v.pic) { state.pic = v.pic; state.custom = null; loadPic(); }
    if (num(v.q)) state.q = num(v.q);
    if (v.view) { state.view = v.view; setV(v.view); }
    compress();
  }
  lesson.answer = v.answer;
  update();
});
