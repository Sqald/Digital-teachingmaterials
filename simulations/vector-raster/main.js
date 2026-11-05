'use strict';

/*
 * ベクタ画像とラスタ画像（情報Ⅰ (2)）
 * 生徒がかいた線を、ベクタ（点の列）のまま持ち、同時に res×res のマスにも焼きつける。
 * 右側で拡大率に合わせて、左：マスのまま / 右：線をかき直す。
 */
const { $, canvas, range, num } = window.Kit;
const { hideable, redrawer, FONT, COLORS } = window.Plot;
const state = { strokes: [], zoom: 4, res: 64, photo: false };
const lesson = { answer: 'show' };
const cv = $('cv');
let cur = null, focus = [0.5, 0.5];
const off = document.createElement('canvas'); // ラスタの実体
function rasterize() {
  off.width = off.height = state.res;
  const c = off.getContext('2d'); c.imageSmoothingEnabled = false;
  c.fillStyle = '#fff'; c.fillRect(0, 0, state.res, state.res);
  if (state.photo) {
    const d = c.getImageData(0, 0, state.res, state.res);
    for (let y = 0; y < state.res; y++) for (let x = 0; x < state.res; x++) { const u = x / state.res, v = y / state.res, i = (y * state.res + x) * 4, cl = Math.hypot(u - 0.65, v - 0.3); d.data[i] = 90 + 150 * v + 40 * Math.sin(u * 22) * (1 - v); d.data[i + 1] = 140 + 70 * v - 90 * Math.max(0, 0.3 - cl); d.data[i + 2] = 230 - 170 * v; d.data[i + 3] = 255; if (cl < 0.13) { d.data[i] = 255; d.data[i + 1] = 230; d.data[i + 2] = 120; } }
    c.putImageData(d, 0, 0); return;
  }
  // アンチエイリアスなしの線：白黒をはっきりさせる
  c.strokeStyle = '#000'; c.lineWidth = Math.max(1, state.res * 0.03); c.lineCap = 'round'; c.lineJoin = 'round';
  for (const s of state.strokes) { c.beginPath(); s.forEach(([x, y], i) => (i ? c.lineTo(x * state.res, y * state.res) : c.moveTo(x * state.res, y * state.res))); if (s.length === 1) c.lineTo(s[0][0] * state.res + 0.01, s[0][1] * state.res); c.stroke(); }
  const d = c.getImageData(0, 0, state.res, state.res); for (let i = 0; i < d.data.length; i += 4) { const v = d.data[i] < 128 ? 0 : 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } c.putImageData(d, 0, 0);
}
function draw() {
  const { ctx, W, H } = canvas(cv), S = Math.min(W / 3 - 8, H - 26), z = state.zoom;
  const boxes = [[2, 22, 'かく（もとの大きさ）'], [W / 3 + 4, 22, `ラスタを ${z} 倍`], [(2 * W) / 3 + 4, 22, `ベクタを ${z} 倍`]];
  ctx.font = `700 12px ${FONT}`; ctx.fillStyle = COLORS.ink; ctx.textAlign = 'left';
  boxes.forEach(([x, , t]) => ctx.fillText(t, x + 2, 14));
  const [x0, y0] = boxes[0]; ctx.strokeStyle = '#c9ced4';
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#fff'; ctx.fillRect(x0, y0, S, S); ctx.drawImage(off, x0, y0, S, S); ctx.strokeRect(x0, y0, S, S);
  const fx = focus[0] - 0.5 / z, fy = focus[1] - 0.5 / z, cl = (v) => Math.min(1 - 1 / z, Math.max(0, v)), ux = cl(fx), uy = cl(fy);
  ctx.strokeStyle = COLORS.warm; ctx.lineWidth = 2; ctx.strokeRect(x0 + ux * S, y0 + uy * S, S / z, S / z); ctx.lineWidth = 1; ctx.strokeStyle = '#c9ced4';
  // ラスタ
  const [x1, y1] = boxes[1]; ctx.fillStyle = '#fff'; ctx.fillRect(x1, y1, S, S);
  ctx.drawImage(off, ux * state.res, uy * state.res, state.res / z, state.res / z, x1, y1, S, S); ctx.strokeRect(x1, y1, S, S);
  // ベクタ
  const [x2, y2] = boxes[2]; ctx.save(); ctx.beginPath(); ctx.rect(x2, y2, S, S); ctx.clip(); ctx.fillStyle = '#fff'; ctx.fillRect(x2, y2, S, S);
  if (state.photo) { ctx.fillStyle = COLORS.soft; ctx.font = `12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('なめらかな色の変化は', x2 + S / 2, y2 + S / 2 - 8); ctx.fillText('線や図形では表しにくい', x2 + S / 2, y2 + S / 2 + 10); }
  else { ctx.strokeStyle = '#000'; ctx.lineWidth = S * 0.03 * z; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; const X = (v) => x2 + (v - ux) * z * S, Y = (v) => y2 + (v - uy) * z * S; for (const s of state.strokes) { ctx.beginPath(); s.forEach(([a, b], i) => (i ? ctx.lineTo(X(a), Y(b)) : ctx.moveTo(X(a), Y(b)))); if (s.length === 1) ctx.lineTo(X(s[0][0]) + 0.01, Y(s[0][1])); ctx.stroke(); } }
  ctx.restore(); ctx.lineWidth = 1; ctx.strokeStyle = '#c9ced4'; ctx.strokeRect(x2, y2, S, S);
}
const redraw = redrawer(draw);
const svgText = () => state.strokes.map((s) => `<path d="M${s.map(([x, y]) => `${Math.round(x * 1000)} ${Math.round(y * 1000)}`).join(' L')}"/>`).join('\n');
const human = (b) => (b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(2)} MB` : b >= 1024 ? `${(b / 1024).toFixed(1)} KB` : `${Math.round(b)} B`);
function update() {
  rasterize();
  $('zR').value = state.zoom; $('zV').textContent = `${state.zoom} 倍`;
  $('resR').value = state.res; $('resV').textContent = `${state.res}×${state.res}`;
  const rb = (state.res ** 2 * (state.photo ? 24 : 1)) / 8, pts = state.strokes.reduce((a, s) => a + s.length, 0), svg = svgText(), vb = state.photo ? null : new TextEncoder().encode(svg).length, hidden = lesson.answer !== 'show';
  hideable($('rSize'), human(rb), hidden);
  hideable($('vSize'), vb === null ? '表しにくい' : human(vb), hidden);
  $('calc').innerHTML = `ラスタ ＝ ${state.res}×${state.res} マス × ${state.photo ? '24 ビット（1 画素の色）' : '1 ビット（白か黒）'} ÷ 8<br>ベクタ ＝ 線 ${state.strokes.length} 本・点 ${pts} 個を文字で記録`;
  $('svg').textContent = state.photo ? '（写真には線の記録がありません）' : svg.slice(0, 500) || '（まだ線がありません）';
  redraw();
}
const SIZE = () => { const r = cv.getBoundingClientRect(); return { S: Math.min(r.width / 3 - 8, r.height - 26), r }; };
const toU = (e) => { const { S, r } = SIZE(); return [(e.clientX - r.left - 2) / S, (e.clientY - r.top - 22) / S]; };
const inside = ([u, v]) => u >= 0 && u <= 1 && v >= 0 && v <= 1;
cv.addEventListener('pointerdown', (e) => { const p = toU(e); if (!inside(p)) return; cv.setPointerCapture?.(e.pointerId); state.photo = false; cur = [p]; state.strokes.push(cur); focus = p; update(); });
cv.addEventListener('pointermove', (e) => { if (!cur) return; const p = toU(e); if (!inside(p)) return; const l = cur[cur.length - 1]; if (Math.hypot(l[0] - p[0], l[1] - p[1]) > 0.008) { cur.push(p); focus = p; update(); } });
window.addEventListener('pointerup', () => { cur = null; });
$('undoBtn').addEventListener('click', () => { state.strokes.pop(); update(); });
$('clearBtn').addEventListener('click', () => { state.strokes = []; state.photo = false; update(); });
function sample() { state.photo = false; state.strokes = []; const c = []; for (let t = 0; t <= 60; t++) c.push([0.5 + 0.3 * Math.cos((t / 60) * 6.283), 0.5 + 0.3 * Math.sin((t / 60) * 6.283)]); state.strokes.push(c); state.strokes.push([[0.38, 0.42], [0.4, 0.42]], [[0.6, 0.42], [0.62, 0.42]]); const m = []; for (let t = 0; t <= 20; t++) m.push([0.38 + 0.24 * (t / 20), 0.58 + 0.09 * Math.sin((t / 20) * 3.1416)]); state.strokes.push(m); focus = [0.62, 0.42]; update(); }
$('sampleBtn').addEventListener('click', sample);
$('gradBtn').addEventListener('click', () => { state.photo = true; update(); });
range('zR', (v) => { state.zoom = Math.max(1, Math.round(v)); update(); });
range('resR', (v) => { state.res = Math.round(v); update(); });
new ResizeObserver(redraw).observe(cv);
sample();
window.Steps.init('vector-raster', (v, { entered }) => {
  if (entered) {
    if (num(v.zoom)) state.zoom = num(v.zoom);
    if (num(v.res)) state.res = num(v.res);
    if (v.pic === 'draw') { state.strokes = []; state.photo = false; }
    if (v.pic === 'sample') sample();
    if (v.pic === 'photo') state.photo = true;
  }
  lesson.answer = v.answer;
  update();
});
