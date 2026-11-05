'use strict';

/*
 * 主成分分析（情報Ⅱ (3)）。2 次元の点について、平均を引いて共分散行列を求める。最大の分散の向きは固有ベクトルで、公式で計算する。
 */
const { $, canvas, range, rng, num } = window.Kit;
const { hideable, redrawer, COLORS, FONT, fmt } = window.Plot;
const state = { ds: 'hw', pts: [], a: 20, proj: true };
const lesson = { answer: 'show' };
const cv = $('cv');
const DS = { hw: { xl: '身長（標準化）', yl: '体重（標準化）', r: 0.8 }, score: { xl: '国語（標準化）', yl: '英語（標準化）', r: 0.55 }, round: { xl: '量 1', yl: '量 2', r: 0 } };
function gen() { const R = rng(state.ds.length * 7 + 3), r = DS[state.ds].r; state.pts = Array.from({ length: 50 }, () => { const x = R.normal(), y = r * x + Math.sqrt(1 - r * r) * R.normal(); return [Math.max(-2.8, Math.min(2.8, x)), Math.max(-2.8, Math.min(2.8, y))]; }); }
function st() { const n = state.pts.length || 1, mx = state.pts.reduce((s, p) => s + p[0], 0) / n, my = state.pts.reduce((s, p) => s + p[1], 0) / n; let xx = 0, yy = 0, xy = 0; state.pts.forEach(([x, y]) => { xx += (x - mx) ** 2; yy += (y - my) ** 2; xy += (x - mx) * (y - my); }); xx /= n; yy /= n; xy /= n; const best = (0.5 * Math.atan2(2 * xy, xx - yy) * 180) / Math.PI, tot = xx + yy, disc = Math.sqrt(((xx - yy) / 2) ** 2 + xy ** 2), l1 = tot / 2 + disc; return { mx, my, xx, yy, xy, best: (best + 180) % 180, tot, l1 }; }
const varAt = (a, s) => { const r = (a * Math.PI) / 180, c = Math.cos(r), t = Math.sin(r); return s.xx * c * c + 2 * s.xy * c * t + s.yy * t * t; };
const geo = () => { const r = cv.getBoundingClientRect(), k = Math.min(r.width, r.height) / 6.4; return { k, cx: r.width / 2, cy: r.height / 2, r }; };
function draw() {
  const { ctx, W, H } = canvas(cv), { k, cx, cy } = geo(), s = st(), rad = (state.a * Math.PI) / 180, c = Math.cos(rad), t = Math.sin(rad), X = (x) => cx + x * k, Y = (y) => cy - y * k, d = DS[state.ds];
  ctx.strokeStyle = '#e6e9ed'; for (let v = -3; v <= 3; v++) { ctx.beginPath(); ctx.moveTo(X(v), 0); ctx.lineTo(X(v), H); ctx.moveTo(0, Y(v)); ctx.lineTo(W, Y(v)); ctx.stroke(); }
  ctx.strokeStyle = COLORS.soft; ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(W, cy); ctx.moveTo(cx, 0); ctx.lineTo(cx, H); ctx.stroke();
  ctx.fillStyle = COLORS.soft; ctx.font = `12px ${FONT}`; ctx.textAlign = 'right'; ctx.fillText(d.xl, W - 6, cy - 6); ctx.textAlign = 'left'; ctx.fillText(d.yl, cx + 6, 14);
  ctx.strokeStyle = COLORS.warm; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X(s.mx - 4 * c), Y(s.my - 4 * t)); ctx.lineTo(X(s.mx + 4 * c), Y(s.my + 4 * t)); ctx.stroke(); ctx.lineWidth = 1;
  state.pts.forEach(([x, y]) => { const u = (x - s.mx) * c + (y - s.my) * t, px = s.mx + u * c, py = s.my + u * t; if (state.proj) { ctx.strokeStyle = 'rgba(226,112,58,.35)'; ctx.beginPath(); ctx.moveTo(X(x), Y(y)); ctx.lineTo(X(px), Y(py)); ctx.stroke(); ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(X(px), Y(py), 2.5, 0, 7); ctx.fill(); } ctx.fillStyle = COLORS.main; ctx.beginPath(); ctx.arc(X(x), Y(y), 4, 0, 7); ctx.fill(); });
  const L = canvas($('line')), m = L.H / 2; L.ctx.strokeStyle = COLORS.soft; L.ctx.beginPath(); L.ctx.moveTo(4, m); L.ctx.lineTo(L.W - 4, m); L.ctx.stroke(); state.pts.forEach(([x, y]) => { const u = (x - s.mx) * c + (y - s.my) * t; L.ctx.fillStyle = COLORS.warm; L.ctx.globalAlpha = 0.6; L.ctx.beginPath(); L.ctx.arc(L.W / 2 + u * (L.W / 8), m, 4, 0, 7); L.ctx.fill(); }); L.ctx.globalAlpha = 1;
}
const redraw = redrawer(draw);
function update() {
  const s = st(), v = varAt(state.a, s), hidden = lesson.answer !== 'show';
  $('dsSel').value = state.ds; $('aR').value = state.a; $('aV').textContent = `${Math.round(state.a)}°`; $('projChk').checked = state.proj;
  $('var').textContent = fmt(v, 3); $('ratio').textContent = `${s.tot ? Math.round((v / s.tot) * 100) : 0}%`;
  hideable($('pc1'), `${s.tot ? Math.round((s.l1 / s.tot) * 100) : 0}%（${Math.round(s.best)}°）`, hidden);
  const c = Math.cos((state.a * Math.PI) / 180), t = Math.sin((state.a * Math.PI) / 180);
  $('calc').innerHTML = `新しい 1 つの値 ＝ ${fmt(c, 2)} × x ＋ ${fmt(t, 2)} × y<br>全体のばらつき ＝ x の分散 ${fmt(s.xx, 2)} ＋ y の分散 ${fmt(s.yy, 2)} ＝ ${fmt(s.tot, 2)}`;
  redraw();
}
range('aR', (v) => { state.a = v; update(); });
$('dsSel').addEventListener('change', (e) => { state.ds = e.target.value; gen(); update(); });
$('findBtn').addEventListener('click', () => { state.a = st().best; update(); });
$('projChk').addEventListener('change', (e) => { state.proj = e.target.checked; update(); });
$('clearBtn').addEventListener('click', () => { state.pts = []; update(); });
let drag = null;
const toP = (e) => { const { k, cx, cy, r } = geo(); return [(e.clientX - r.left - cx) / k, -(e.clientY - r.top - cy) / k]; };
cv.addEventListener('pointerdown', (e) => { const p = toP(e), { k } = geo(); let best = -1, bd = 12 / k; state.pts.forEach((q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; best = i; } }); if (best < 0) { state.pts.push(p); best = state.pts.length - 1; } drag = best; cv.setPointerCapture?.(e.pointerId); update(); });
cv.addEventListener('pointermove', (e) => { if (drag !== null) { state.pts[drag] = toP(e); update(); } });
window.addEventListener('pointerup', () => { drag = null; });
new ResizeObserver(redraw).observe(cv);
gen(); update();
window.Steps.init('pca', (v, { entered }) => {
  if (entered) { if (v.ds) { state.ds = v.ds; gen(); } if (num(v.a) !== null) state.a = num(v.a); }
  lesson.answer = v.answer;
  update();
});
