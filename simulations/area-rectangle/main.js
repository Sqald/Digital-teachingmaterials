'use strict';

const { hideable, COLORS, FONT, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const cv = $('plane'), ctx = cv.getContext('2d');
const setup = () => { const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, r.width, r.height); return [r.width, r.height]; };
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const slider = (id, key, state, upd, f = Number) => $(id).addEventListener('input', (e) => { state[key] = f(Number(e.target.value)); upd(); });
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const lcm = (a, b) => (a / gcd(a, b)) * b;
const fr = (n, d) => { if (d < 0) { n = -n; d = -d; } return d === 1 ? String(n) : `${n}/${d}`; };
const red = (n, d) => { const g = gcd(n, d); return [n / g, d / g]; };

/*
 * 長方形・正方形の面積（算数 小4）
 * 長方形 w × h（小数も可）。L 字は右上の cw × ch をかいた形（整数）。
 */

const state = { w: 6, h: 4, shape: 'rect', how: 'v', tile: true, cw: 3, ch: 2 };
const lesson = { answer: 'show', lock: false };
const f1 = (v) => String(Math.round(v * 100) / 100);
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), { w, h, shape, how, cw, ch } = state, U = Math.min((W - 80) / 12, (H - 70) / 10), x0 = 50, y0 = H - 40 - h * U, Lsh = shape === 'L';
  const X = (v) => x0 + v * U, Y = (v) => y0 + v * U;
  ctx.strokeStyle = '#e3e7eb'; ctx.lineWidth = 1; for (let i = 0; i <= 12; i++) { ctx.beginPath(); ctx.moveTo(X(i), H - 40); ctx.lineTo(X(i), H - 40 - 10 * U); ctx.stroke(); } for (let j = 0; j <= 10; j++) { ctx.beginPath(); ctx.moveTo(x0, H - 40 - j * U); ctx.lineTo(X(12), H - 40 - j * U); ctx.stroke(); }
  // 形のぬり（L はかけた部分を白）
  const inside = (i, j) => !(Lsh && i >= w - cw && j < ch);
  if (Lsh && how !== 'sub') { const parts = how === 'v' ? [[0, 0, w - cw, h, 'rgba(208,64,43,0.35)'], [w - cw, ch, cw, h - ch, 'rgba(31,122,209,0.35)']] : [[0, 0, w - cw, ch, 'rgba(208,64,43,0.35)'], [0, ch, w, h - ch, 'rgba(31,122,209,0.35)']]; for (const [px, py, pw, ph, col] of parts) { ctx.fillStyle = col; ctx.fillRect(X(px), Y(py), pw * U, ph * U); } }
  else if (Lsh) { ctx.fillStyle = 'rgba(208,64,43,0.3)'; ctx.fillRect(X(0), Y(0), w * U, h * U); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(X(w - cw), Y(0), cw * U, ch * U); ctx.strokeStyle = COLORS.main; ctx.setLineDash([5, 4]); ctx.lineWidth = 2; ctx.strokeRect(X(w - cw), Y(0), cw * U, ch * U); ctx.strokeRect(X(0), Y(0), w * U, h * U); ctx.setLineDash([]); }
  else { ctx.fillStyle = 'rgba(208,64,43,0.3)'; ctx.fillRect(X(0), Y(0), w * U, h * U); }
  if (state.tile) { ctx.strokeStyle = 'rgba(31,41,51,0.5)'; ctx.lineWidth = 1; let k = 0; for (let j = 0; j < Math.ceil(h); j++) for (let i = 0; i < Math.ceil(w); i++) { if (!inside(i, j)) continue; const tw = Math.min(1, w - i), th = Math.min(1, h - j); ctx.strokeRect(X(i) + 2, Y(j) + 2, tw * U - 4, th * U - 4); k++; if (!hidden && tw === 1 && th === 1 && U > 24) { ctx.fillStyle = '#5b6672'; ctx.font = `${Math.min(11, U * 0.35)}px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(String(k), X(i + 0.5), Y(j + 0.6)); } } }
  // 輪かく
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 3; ctx.beginPath(); if (Lsh) { ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(w - cw), Y(0)); ctx.lineTo(X(w - cw), Y(ch)); ctx.lineTo(X(w), Y(ch)); ctx.lineTo(X(w), Y(h)); ctx.lineTo(X(0), Y(h)); ctx.closePath(); } else ctx.rect(X(0), Y(0), w * U, h * U); ctx.stroke();
  ctx.fillStyle = '#1f2933'; ctx.font = `700 14px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(`${f1(w)} cm`, X(w / 2), Y(h) + 22); ctx.save(); ctx.translate(X(0) - 16, Y(h / 2)); ctx.rotate(-Math.PI / 2); ctx.fillText(`${f1(h)} cm`, 0, 0); ctx.restore();
  if (Lsh) { ctx.font = `12px ${FONT}`; ctx.fillStyle = COLORS.main; ctx.fillText(`${cw} cm`, X(w - cw / 2), Y(0) - 6); ctx.textAlign = 'left'; ctx.fillText(`${ch} cm`, X(w) + 4, Y(ch / 2) + 4); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { w, h, shape, how, cw, ch } = state, Lsh = shape === 'L';
  for (const k of ['w', 'h', 'cw', 'ch']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = f1(state[k]); }
  $('wR').disabled = $('hR').disabled = $('shapeSel').disabled = lesson.lock; $('shapeSel').value = shape; $('howSel').value = how; $('howSel').hidden = !Lsh; $('cwRow').hidden = $('chRow').hidden = !Lsh; $('tileChk').checked = state.tile; $('cwR').max = Math.max(1, Math.floor(w) - 1); $('chR').max = Math.max(1, Math.floor(h) - 1);
  if (!Lsh) { const sq = Math.abs(w - h) < 1e-9; $('calc').innerHTML = `${sq ? '正方形' : '長方形'}の面積<br><b></b>`; hideable($('calc').querySelector('b'), `${sq ? '1 辺 × 1 辺' : 'たて × よこ'} ＝ ${f1(h)} × ${f1(w)} ＝ ${f1(h * w)} cm²`, hidden); }
  else { const A = w * h - cw * ch; const s = how === 'v' ? `${f1(h)} × ${f1(w - cw)} ＋ ${f1(h - ch)} × ${cw} ＝ ${f1(h * (w - cw))} ＋ ${f1((h - ch) * cw)}` : how === 'h' ? `${ch} × ${f1(w - cw)} ＋ ${f1(h - ch)} × ${f1(w)} ＝ ${f1(ch * (w - cw))} ＋ ${f1((h - ch) * w)}` : `${f1(h)} × ${f1(w)} − ${ch} × ${cw} ＝ ${f1(h * w)} − ${ch * cw}`; $('calc').innerHTML = `L 字の形の面積<br><b></b>`; hideable($('calc').querySelector('b'), `${s} ＝ ${f1(A)} cm²`, hidden); }
  redraw();
}
const fix = () => { state.cw = Math.min(state.cw, Math.max(1, Math.floor(state.w) - 1)); state.ch = Math.min(state.ch, Math.max(1, Math.floor(state.h) - 1)); update(); };
const r1 = (v) => Math.round(v * 10) / 10;
slider('wR', 'w', state, fix, r1); slider('hR', 'h', state, fix, r1); slider('cwR', 'cw', state, fix, Math.round); slider('chR', 'ch', state, fix, Math.round);
$('shapeSel').addEventListener('change', (e) => { state.shape = e.target.value; if (state.shape === 'L') { state.w = Math.max(3, Math.round(state.w)); state.h = Math.max(3, Math.round(state.h)); } fix(); });
$('howSel').addEventListener('change', (e) => { state.how = e.target.value; update(); });
$('tileChk').addEventListener('change', (e) => { state.tile = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('area-rectangle', (v, { entered }) => {
  if (entered) { if (num(v.w) !== null) state.w = Math.max(1, Math.min(12, num(v.w))); if (num(v.h) !== null) state.h = Math.max(1, Math.min(10, num(v.h))); if (v.shape === 'rect' || v.shape === 'L') state.shape = v.shape; if (['v', 'h', 'sub'].includes(v.how)) state.how = v.how; if (num(v.cw) !== null) state.cw = Math.round(num(v.cw)); if (num(v.ch) !== null) state.ch = Math.round(num(v.ch)); if (v.tile !== undefined && v.tile !== null) state.tile = !!v.tile; fix(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
