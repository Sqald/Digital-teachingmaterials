'use strict';

/*
 * 文字の形をつくる曲線（3 次ベジェ曲線）。ド・カステリョのアルゴリズムの途中の点と、式による値を本当に計算する。文字の輪郭は複数の 3 次ベジェで作り、ドット絵に変えたものとくらべる。座標は 0〜100。
 */
const { $, canvas, seg, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const PRE = { arch: ['アーチ', [[10, 85], [10, 15], [90, 15], [90, 85]]], s: ['S 字', [[15, 80], [95, 95], [5, 5], [85, 20]]], loop: ['輪', [[20, 80], [110, 0], [-10, 0], [80, 80]]], line: ['まっすぐ', [[10, 80], [40, 60], [70, 40], [100, 20]]] };
// 文字「S」のような形の輪郭（3 次ベジェの列。各段 [P1, P2, P3]、始点は前の P3）
const GLYPH = { start: [72, 22], segs: [[[60, 10], [30, 10], [30, 30]], [[30, 45], [72, 45], [72, 68]], [[72, 92], [28, 92], [24, 76]], [[36, 76], [36, 80], [36, 80]], [[42, 84], [62, 84], [62, 68]], [[62, 54], [20, 56], [20, 32]], [[20, 4], [66, 2], [80, 22]], [[72, 22], [72, 22], [72, 22]]] };
const state = { mode: 'one', P: PRE.arch[1].map((p) => p.slice()), G: JSON.parse(JSON.stringify(GLYPH)), t: 0.5, ras: false, res: 16 };
const lesson = { answer: 'show' };
const cv = $('cv');
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const bez = (P, t) => { const u = 1 - t; return [0, 1].map((k) => u ** 3 * P[0][k] + 3 * u * u * t * P[1][k] + 3 * u * t * t * P[2][k] + t ** 3 * P[3][k]); };
function glyphSegs() { const out = []; let p = state.G.start; state.G.segs.forEach((s) => { out.push([p, ...s]); p = s[2]; }); return out; }
function glyphPoints() { const pts = [{ ref: ['start'], p: state.G.start }]; state.G.segs.forEach((s, i) => s.forEach((q, j) => pts.push({ ref: [i, j], p: q }))); return pts; }
let view = null, drag = null;
function draw() {
  const { ctx, W, H } = canvas(cv), S = Math.min(W, H) - 20, ox = (W - S) / 2, oy = (H - S) / 2, X = (p) => ox + (p[0] / 100) * S, Y = (p) => oy + (p[1] / 100) * S; view = { S, ox, oy };
  ctx.strokeStyle = '#eef0f2'; for (let g = 0; g <= 100; g += 10) { ctx.beginPath(); ctx.moveTo(X([g, 0]), Y([g, 0])); ctx.lineTo(X([g, 100]), Y([g, 100])); ctx.moveTo(X([0, g]), Y([0, g])); ctx.lineTo(X([100, g]), Y([100, g])); ctx.stroke(); }
  if (state.mode === 'one') {
    const P = state.P, t = state.t;
    ctx.strokeStyle = '#9aa5b1'; ctx.setLineDash([4, 4]); ctx.beginPath(); P.forEach((p, i) => (i ? ctx.lineTo(X(p), Y(p)) : ctx.moveTo(X(p), Y(p)))); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = COLORS.main; ctx.lineWidth = 3; ctx.beginPath(); for (let i = 0; i <= 100; i++) { const q = bez(P, i / 100); if (i) ctx.lineTo(X(q), Y(q)); else ctx.moveTo(X(q), Y(q)); } ctx.stroke(); ctx.lineWidth = 1;
    if (lesson.answer === 'show') { const A = [lerp(P[0], P[1], t), lerp(P[1], P[2], t), lerp(P[2], P[3], t)], Bq = [lerp(A[0], A[1], t), lerp(A[1], A[2], t)], C = lerp(Bq[0], Bq[1], t);
      [[A, '#23885b'], [Bq, '#8e44ad']].forEach(([pts, c]) => { ctx.strokeStyle = c; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(X(p), Y(p)) : ctx.moveTo(X(p), Y(p)))); ctx.stroke(); pts.forEach((p) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(X(p), Y(p), 4, 0, 7); ctx.fill(); }); });
      ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(X(C), Y(C), 6, 0, 7); ctx.fill(); }
    P.forEach((p, i) => { ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(X(p), Y(p), 7, 0, 7); ctx.fill(); ctx.fillStyle = COLORS.ink; ctx.font = '700 12px sans-serif'; ctx.fillText(`P${i}`, X(p) + 9, Y(p) - 6); });
    return;
  }
  const segs = glyphSegs();
  const path = () => { ctx.beginPath(); ctx.moveTo(X(segs[0][0]), Y(segs[0][0])); segs.forEach((s) => ctx.bezierCurveTo(X(s[1]), Y(s[1]), X(s[2]), Y(s[2]), X(s[3]), Y(s[3]))); ctx.closePath(); };
  if (state.ras) { const n = state.res, off = document.createElement('canvas'); off.width = n; off.height = n; const g = off.getContext('2d'); g.scale(n / 100, n / 100); g.beginPath(); g.moveTo(...segs[0][0]); segs.forEach((s) => g.bezierCurveTo(...s[1], ...s[2], ...s[3])); g.closePath(); g.fillStyle = '#000'; g.fill(); const im = g.getImageData(0, 0, n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (im.data[(y * n + x) * 4 + 3] > 127) { ctx.fillStyle = 'rgba(31,41,51,0.35)'; ctx.fillRect(ox + (x / n) * S, oy + (y / n) * S, S / n + 0.5, S / n + 0.5); } }
  path(); ctx.fillStyle = 'rgba(31,122,209,0.25)'; ctx.fill(); ctx.strokeStyle = COLORS.main; ctx.lineWidth = 2.5; ctx.stroke(); ctx.lineWidth = 1;
  segs.forEach((s) => { ctx.strokeStyle = '#c4ccd4'; ctx.beginPath(); ctx.moveTo(X(s[0]), Y(s[0])); ctx.lineTo(X(s[1]), Y(s[1])); ctx.moveTo(X(s[3]), Y(s[3])); ctx.lineTo(X(s[2]), Y(s[2])); ctx.stroke(); });
  glyphPoints().forEach(({ ref, p }) => { const anchor = ref[0] === 'start' || ref[1] === 2; ctx.fillStyle = anchor ? COLORS.warm : '#9aa5b1'; ctx.beginPath(); if (anchor) ctx.arc(X(p), Y(p), 5, 0, 7); else ctx.rect(X(p) - 4, Y(p) - 4, 8, 8); ctx.fill(); });
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show';
  $('tR').value = state.t; $('tV').textContent = state.t.toFixed(2); $('rR').value = state.res; $('rV').textContent = `${state.res}×${state.res}`; $('rasC').checked = state.ras;
  if (state.mode === 'one') {
    const P = state.P, t = state.t, u = 1 - t, q = bez(P, t), w = [u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3];
    $('calc').innerHTML = hide ? '曲線の上の赤い点の場所を予想してから開こう。' : `重み：(1−t)³ ＝ ${w[0].toFixed(3)}、3(1−t)²t ＝ ${w[1].toFixed(3)}、3(1−t)t² ＝ ${w[2].toFixed(3)}、t³ ＝ ${w[3].toFixed(3)}<br>x ＝ ${P.map((p, i) => `${w[i].toFixed(3)}×${p[0].toFixed(0)}`).join(' ＋ ')} ＝ <b>${q[0].toFixed(2)}</b><br>y ＝ ${P.map((p, i) => `${w[i].toFixed(3)}×${p[1].toFixed(0)}`).join(' ＋ ')} ＝ <b>${q[1].toFixed(2)}</b><br><span class="note">緑 → 紫 → 赤の順に、点の間を ${t.toFixed(2)}：${u.toFixed(2)} に分けていくと同じ点になる</span>`;
  } else $('calc').textContent = `文字の輪郭は 3 次ベジェ曲線 ${state.G.segs.length} 本。オレンジの丸＝通る点、灰色の四角＝ハンドル。`;
  const nums = state.mode === 'one' ? 8 : (1 + state.G.segs.length * 3) * 2;
  $('size').innerHTML = `曲線で覚える：座標 ${nums} 個（何倍にしても同じ）<br>ドット絵で覚える：${state.res}×${state.res} ＝ ${(state.res * state.res).toLocaleString()} 画素（大きくすると画素も増やす必要がある）`;
  redraw();
}
$('preSel').innerHTML = Object.entries(PRE).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('preSel').addEventListener('change', (e) => { const p = PRE[e.target.value]; if (p) { state.P = p[1].map((q) => q.slice()); render(); } });
const setMode = seg('modeSeg', (v) => { state.mode = v; $('preSel').hidden = v !== 'one'; render(); });
$('tR').addEventListener('input', (e) => { state.t = Number(e.target.value); render(); });
$('rR').addEventListener('input', (e) => { state.res = Math.round(Number(e.target.value)); render(); });
$('rasC').addEventListener('change', (e) => { state.ras = e.target.checked; render(); });
const toW = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left - view.ox) / view.S) * 100, ((e.clientY - r.top - view.oy) / view.S) * 100]; };
cv.addEventListener('pointerdown', (e) => { if (!view) return; const p = toW(e); let best = null, bd = 6; const cand = state.mode === 'one' ? state.P.map((q, i) => [q, i]) : glyphPoints().map((g) => [g.p, g.ref]); cand.forEach(([q, ref]) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; best = ref; } }); drag = best; if (drag !== null) cv.setPointerCapture?.(e.pointerId); });
cv.addEventListener('pointermove', (e) => { if (drag === null) return; const p = toW(e).map((v) => Math.max(-10, Math.min(110, v))); if (state.mode === 'one') state.P[drag] = p; else if (drag[0] === 'start') state.G.start = p; else state.G.segs[drag[0]][drag[1]] = p; render(); });
['pointerup', 'pointercancel'].forEach((t) => cv.addEventListener(t, () => { drag = null; }));
cv.style.touchAction = 'none';
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('bezier-font', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.mode) { state.mode = v.mode; setMode(v.mode); } if (v.pre && PRE[v.pre]) { state.P = PRE[v.pre][1].map((q) => q.slice()); $('preSel').value = v.pre; } if (num(v.t) !== null) state.t = num(v.t); if (v.ras) state.ras = v.ras === 'on'; if (num(v.res)) state.res = num(v.res); if (v.reset) state.G = JSON.parse(JSON.stringify(GLYPH)); }
  render();
});
