'use strict';

/*
 * 手書き数字を認識する（情報Ⅱ (3)）。かいた絵を 16×16 に縮めてベクトルにし、k-近傍法で判定する。はじめの学習データは、ブラウザの文字を少しずつ変えて作った数字。
 * 生徒が教えたデータもすぐ使う。すべて画面の中だけで計算し、外には送らない。
 */
const { $, canvas, seg, range, rng, num } = window.Kit;
const { redrawer, COLORS, FONT } = window.Plot;
const N = 16;
const state = { strokes: [], cur: null, k: 5, base: [], own: [], useBase: true, last: null, right: 0, wrong: 0, judged: false };
const cv = $('cv');
const off = document.createElement('canvas'); off.width = off.height = 160;
const small = document.createElement('canvas'); small.width = small.height = N;
// 文字の外接する四角に合わせて縮める（位置と大きさのちがいをなくす）
function toVec(srcCanvas) {
  const s = srcCanvas.width, g = srcCanvas.getContext('2d', { willReadFrequently: true }), d = g.getImageData(0, 0, s, s).data; let x0 = s, y0 = s, x1 = -1, y1 = -1;
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) if (d[(y * s + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return null;
  const w = x1 - x0 + 1, h = y1 - y0 + 1, b = Math.max(w, h), sc = (N - 2) / b, g2 = small.getContext('2d', { willReadFrequently: true }); g2.clearRect(0, 0, N, N); g2.imageSmoothingEnabled = true; g2.drawImage(srcCanvas, x0, y0, w, h, (N - w * sc) / 2, (N - h * sc) / 2, w * sc, h * sc);
  const e = g2.getImageData(0, 0, N, N).data, v = new Float32Array(N * N); for (let i = 0; i < v.length; i++) v[i] = e[i * 4 + 3] / 255; return v;
}
function buildBase() { const R = rng(23), fonts = ['sans-serif', 'serif', 'Arial', 'Georgia', 'Verdana', 'Courier New', 'Hiragino Sans', 'monospace'], c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d', { willReadFrequently: true }); for (let d = 0; d <= 9; d++) for (let i = 0; i < 18; i++) { g.clearRect(0, 0, 64, 64); g.save(); g.translate(32, 32); g.rotate((R() - 0.5) * 0.35); g.scale(0.9 + R() * 0.25, 0.9 + R() * 0.25); g.fillStyle = '#000'; g.font = `${R() < 0.5 ? '700 ' : ''}52px ${fonts[i % fonts.length]}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(d), 0, 2); g.restore(); const v = toVec(c); if (v) state.base.push({ v, y: d }); } }
function paintOff() { const g = off.getContext('2d'); g.clearRect(0, 0, 160, 160); g.strokeStyle = '#000'; g.lineWidth = 13; g.lineCap = 'round'; g.lineJoin = 'round'; state.strokes.forEach((s) => { g.beginPath(); s.forEach(([x, y], i) => (i ? g.lineTo(x * 160, y * 160) : g.moveTo(x * 160, y * 160))); if (s.length === 1) g.lineTo(s[0][0] * 160 + 0.1, s[0][1] * 160); g.stroke(); }); }
const data = () => (state.useBase ? state.base.concat(state.own) : state.own);
function predict(v) { const list = data().map((p) => { let s = 0; for (let i = 0; i < v.length; i++) s += (v[i] - p.v[i]) ** 2; return { p, d: Math.sqrt(s) }; }).sort((a, b) => a.d - b.d).slice(0, state.k), votes = new Array(10).fill(0); list.forEach((q, i) => { votes[q.p.y] += 1 / (1 + q.d) + (q.p.own ? 0.2 : 0); }); const tot = votes.reduce((a, b) => a + b, 0) || 1, ans = votes.indexOf(Math.max(...votes)); return { ans, votes: votes.map((x) => x / tot), list }; }
function draw() {
  const { ctx, W, H } = canvas(cv); ctx.fillStyle = '#1f2933'; ctx.fillRect(0, 0, W, H); ctx.strokeStyle = '#fff'; ctx.lineWidth = (13 / 160) * W; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; state.strokes.forEach((s) => { ctx.beginPath(); s.forEach(([x, y], i) => (i ? ctx.lineTo(x * W, y * H) : ctx.moveTo(x * W, y * H))); if (s.length === 1) ctx.lineTo(s[0][0] * W + 0.1, s[0][1] * H); ctx.stroke(); }); ctx.lineWidth = 1;
  const sm = canvas($('small')); sm.ctx.imageSmoothingEnabled = false; sm.ctx.fillStyle = '#fff'; sm.ctx.fillRect(0, 0, sm.W, sm.H); sm.ctx.drawImage(small, 0, 0, sm.W, sm.H);
}
const redraw = redrawer(draw);
const vecCanvas = (v) => { const c = document.createElement('canvas'); c.width = c.height = N; c.style.cssText = 'width:42px;height:42px;image-rendering:pixelated;border:1px solid #dfe3e8;background:#fff;border-radius:4px'; const g = c.getContext('2d'), im = g.createImageData(N, N); for (let i = 0; i < v.length; i++) { const x = 255 - v[i] * 255; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = x; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); return c; };
function analyze() {
  paintOff(); const v = state.strokes.length ? toVec(off) : null; state.last = v;
  if (!v || !data().length) { $('result').textContent = !v ? '数字をかいてね' : '学習データがありません。正解を教えよう。'; $('bars').innerHTML = ''; $('near').innerHTML = ''; redraw(); return; }
  const r = predict(v); state.pred = r;
  $('result').innerHTML = `AI の答え：<b style="font-size:2rem">${r.ans}</b>`;
  $('bars').innerHTML = r.votes.map((x, d) => `<div style="display:flex;align-items:center;gap:6px"><span class="mono" style="width:1em">${d}</span><span style="flex:1;background:#eef1f4;border-radius:3px"><span style="display:block;height:12px;width:${Math.round(x * 100)}%;background:${d === r.ans ? COLORS.warm : COLORS.main};border-radius:3px"></span></span><span class="note" style="width:3em;text-align:right">${Math.round(x * 100)}%</span></div>`).join('');
  const box = $('near'); box.innerHTML = ''; r.list.slice(0, 5).forEach((q) => { const w = document.createElement('div'); w.style.textAlign = 'center'; w.append(vecCanvas(q.p.v)); const t = document.createElement('div'); t.className = 'note'; t.textContent = `${q.p.y}${q.p.own ? '（あなた）' : ''}`; w.append(t); box.append(w); });
  redraw();
}
function update() { $('kR').value = state.k; $('kV').textContent = state.k; $('baseChk').checked = state.useBase; $('nData').textContent = `${data().length} 個`; $('nOwn').textContent = `${state.own.length} 個`; const t = state.right + state.wrong; $('score').textContent = t ? `正解率 ${Math.round((state.right / t) * 100)}%（${state.right}/${t}）` : 'かいた結果を判定しよう'; }
$('teach').innerHTML = Array.from({ length: 10 }, (_, d) => `<button class="btn" data-d="${d}" style="min-width:2.4em;font-weight:700">${d}</button>`).join('');
$('teach').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || !state.last) return; state.own.push({ v: state.last.slice(), y: Number(b.dataset.d), own: true }); state.strokes = []; analyze(); update(); });
$('clearBtn').addEventListener('click', () => { state.strokes = []; analyze(); });
$('undoBtn').addEventListener('click', () => { state.own.pop(); analyze(); update(); });
seg('judgeSeg', (v) => { if (!state.last) return; if (v === 'ok') state.right++; else state.wrong++; state.strokes = []; analyze(); update(); $('judgeSeg').querySelectorAll('button').forEach((x) => x.classList.remove('active')); });
range('kR', (v) => { state.k = Math.round(v); analyze(); update(); });
$('baseChk').addEventListener('change', (e) => { state.useBase = e.target.checked; analyze(); update(); });
const P = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
cv.addEventListener('pointerdown', (e) => { state.cur = [P(e)]; state.strokes.push(state.cur); cv.setPointerCapture?.(e.pointerId); redraw(); });
cv.addEventListener('pointermove', (e) => { if (!state.cur) return; const p = P(e), l = state.cur[state.cur.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 0.01) { state.cur.push(p); redraw(); } });
window.addEventListener('pointerup', () => { if (state.cur) { state.cur = null; analyze(); } });
new ResizeObserver(redraw).observe(cv);
buildBase(); analyze(); update();
window.Steps.init('digit-recognizer', (v, { entered }) => {
  if (entered) { if (num(v.k)) state.k = num(v.k); state.useBase = v.base !== 'off'; if (v.clear) { state.own = []; state.right = 0; state.wrong = 0; } state.strokes = []; analyze(); update(); }
});
