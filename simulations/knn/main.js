'use strict';

/*
 * k-近傍法（情報Ⅱ (3)）。2 次元の点で実際に計算する。地図は格子ごとに多数決をとってぬる。
 */
const { $, canvas, chart, seg, range, rng, num } = window.Kit;
const { hideable, redrawer, COLORS, FONT } = window.Plot;
const C = ['#1f7ad1', '#e2703a'], N = ['犬', '猫'];
const state = { pts: [], test: [], k: 5, q: [5, 5], pen: 'q', ds: 'blob', map: true, dist: 'eu' };
const lesson = { answer: 'show' };
const cv = $('cv');
function gen(kind, seed, n) {
  const R = rng(seed), out = [];
  for (let i = 0; i < n; i++) {
    const l = i % 2;
    if (kind === 'blob') out.push([l ? 6.7 + R.normal() * 1.2 : 3.3 + R.normal() * 1.2, l ? 6.2 + R.normal() * 1.2 : 3.8 + R.normal() * 1.2, l]);
    else if (kind === 'moon') { const t = R() * Math.PI; out.push([(l ? 4 + 3 * Math.cos(t) : 6 + 3 * Math.cos(t + Math.PI)) + R.normal() * 0.35, (l ? 3.8 + 3.2 * Math.sin(t) : 6.2 + 3.2 * Math.sin(t + Math.PI)) + R.normal() * 0.35, l]); }
    else out.push([l ? 5.6 + R.normal() * 1.9 : 4.4 + R.normal() * 1.9, l ? 5.4 + R.normal() * 1.9 : 4.6 + R.normal() * 1.9, l]);
  }
  return out.map(([x, y, c]) => [Math.max(0, Math.min(10, x)), Math.max(0, Math.min(10, y)), c]);
}
const d2 = (a, b) => (state.dist === 'eu' ? Math.hypot(a[0] - b[0], a[1] - b[1]) : Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]));
function near(p, data, k, skipSelf) { const arr = []; data.forEach((q) => { if (skipSelf && q === p) return; arr.push([d2(p, q), q]); }); arr.sort((a, b) => a[0] - b[0]); return arr.slice(0, k); }
const label = (p, data, k, skip) => { const n = near(p, data, k, skip), c1 = n.filter((x) => x[1][2] === 1).length; return { c: c1 * 2 > n.length ? 1 : c1 * 2 === n.length ? (n[0] ? n[0][1][2] : 0) : 0, c1, n }; };
const acc = (set, k, train = state.pts) => { if (!set.length || !train.length) return 0; let ok = 0; set.forEach((p) => { if (label(p, train, k, set === train).c === p[2]) ok++; }); return ok / set.length; };
const off = document.createElement('canvas'); off.width = off.height = 80;
function paintMap() { const g = off.getContext('2d'), im = g.createImageData(80, 80); for (let y = 0; y < 80; y++) for (let x = 0; x < 80; x++) { const p = [(x + 0.5) / 8, 10 - (y + 0.5) / 8], l = state.pts.length ? label(p, state.pts, Math.min(state.k, state.pts.length)) : null, i = (y * 80 + x) * 4; const col = !l ? [245, 245, 245] : l.c ? [253, 231, 219] : [220, 235, 250]; im.data[i] = col[0]; im.data[i + 1] = col[1]; im.data[i + 2] = col[2]; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }
const geo = () => { const r = cv.getBoundingClientRect(), s = Math.min(r.width, r.height) - 8; return { s, x0: (r.width - s) / 2, y0: 4, r }; };
function draw() {
  const { ctx, W, H } = canvas(cv), { s, x0, y0 } = geo(), X = (v) => x0 + (v / 10) * s, Y = (v) => y0 + (1 - v / 10) * s, hidden = lesson.answer !== 'show';
  if (state.map && !hidden) { paintMap(); ctx.imageSmoothingEnabled = false; ctx.drawImage(off, x0, y0, s, s); } else { ctx.fillStyle = '#fbfcfd'; ctx.fillRect(x0, y0, s, s); }
  ctx.strokeStyle = '#c9ced4'; ctx.strokeRect(x0, y0, s, s);
  const l = state.pts.length ? label(state.q, state.pts, Math.min(state.k, state.pts.length)) : null;
  if (l) { const R = l.n[l.n.length - 1][0], rr = (R / 10) * s; ctx.strokeStyle = COLORS.ink; ctx.setLineDash([4, 3]); ctx.beginPath(); if (state.dist === 'eu') ctx.arc(X(state.q[0]), Y(state.q[1]), rr, 0, 7); else { ctx.moveTo(X(state.q[0]) - rr, Y(state.q[1])); ctx.lineTo(X(state.q[0]), Y(state.q[1]) - rr); ctx.lineTo(X(state.q[0]) + rr, Y(state.q[1])); ctx.lineTo(X(state.q[0]), Y(state.q[1]) + rr); ctx.closePath(); } ctx.stroke(); ctx.setLineDash([]); }
  state.pts.forEach((p) => { ctx.fillStyle = C[p[2]]; ctx.beginPath(); if (p[2]) { ctx.rect(X(p[0]) - 4, Y(p[1]) - 4, 8, 8); } else ctx.arc(X(p[0]), Y(p[1]), 4.5, 0, 7); ctx.fill(); });
  if (l) { l.n.forEach(([, q]) => { ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(X(state.q[0]), Y(state.q[1])); ctx.lineTo(X(q[0]), Y(q[1])); ctx.stroke(); ctx.lineWidth = 1; }); }
  ctx.fillStyle = l && !hidden ? C[l.c] : COLORS.ink; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X(state.q[0]), Y(state.q[1]), 8, 0, 7); ctx.fill(); ctx.stroke(); ctx.lineWidth = 1;
  ctx.fillStyle = COLORS.soft; ctx.font = `11px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText('たて：耳の長さ　横：体重', x0 + 4, y0 + s - 5);
  const a = canvas($('ac')), tr = [], te = []; if (state.pts.length) for (let k = 1; k <= Math.min(31, state.pts.length); k += 2) { tr.push([k, acc(state.pts, k)]); if (state.test.length) te.push([k, acc(state.test, k)]); }
  const q = chart(a.ctx, { x: 0, y: 0, w: a.W, h: a.H }, { x: [1, 31], xTicks: 6, y: [0.4, 1], yTicks: 0.2, xLabel: 'k', yLabel: '正解率', padL: 42, yFmt: (v) => `${Math.round(v * 100)}%`, series: hidden ? [] : [{ data: tr, color: COLORS.main, dots: 2 }, { data: te, color: COLORS.red, dots: 2 }] });
  a.ctx.strokeStyle = COLORS.warm; a.ctx.setLineDash([4, 3]); a.ctx.beginPath(); a.ctx.moveTo(q.X(state.k), q.y0); a.ctx.lineTo(q.X(state.k), q.y1); a.ctx.stroke(); a.ctx.setLineDash([]);
}
const redraw = redrawer(draw);
function update() {
  $('kR').value = state.k; $('kV').textContent = state.k; $('dsSel').value = state.ds; $('mapChk').checked = state.map;
  const hidden = lesson.answer !== 'show';
  if (state.pts.length) { const k = Math.min(state.k, state.pts.length), l = label(state.q, state.pts, k); $('vote').innerHTML = `近い ${k} 個：犬 ${k - l.c1}・猫 ${l.c1} → <b id="ans"></b>`; hideable($('ans'), N[l.c], hidden); } else $('vote').textContent = '犬と猫の点を打とう。';
  hideable($('trA'), `${Math.round(acc(state.pts, state.k) * 100)}%`, hidden);
  hideable($('teA'), state.test.length ? `${Math.round(acc(state.test, state.k) * 100)}%` : '—', hidden);
  redraw();
}
function setDs(d) { state.ds = d; if (d === 'empty') { state.pts = []; state.test = []; } else { state.pts = gen(d, 3, 60); state.test = gen(d, 44, 100); } }
const setPen = seg('penSeg', (v) => { state.pen = v; });
seg('distSeg', (v) => { state.dist = v; update(); });
range('kR', (v) => { state.k = Math.round(v); update(); });
$('dsSel').addEventListener('change', (e) => { setDs(e.target.value); update(); });
$('mapChk').addEventListener('change', (e) => { state.map = e.target.checked; update(); });
const toP = (e) => { const { s, x0, y0, r } = geo(); return [((e.clientX - r.left - x0) / s) * 10, (1 - (e.clientY - r.top - y0) / s) * 10]; };
let dragging = false;
const onPoint = (e) => { const p = toP(e); if (p[0] < 0 || p[0] > 10 || p[1] < 0 || p[1] > 10) return; if (state.pen === 'q') state.q = p; else if (state.pen === 'x') { let b = -1, bd = 0.5; state.pts.forEach((q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; b = i; } }); if (b >= 0) state.pts.splice(b, 1); } else state.pts.push([p[0], p[1], Number(state.pen)]); update(); };
cv.addEventListener('pointerdown', (e) => { dragging = state.pen === 'q'; onPoint(e); });
cv.addEventListener('pointermove', (e) => { if (dragging) onPoint(e); });
window.addEventListener('pointerup', () => { dragging = false; });
new ResizeObserver(redraw).observe(cv);
setDs('blob'); update();
window.Steps.init('knn', (v, { entered }) => {
  if (entered) { if (v.ds) setDs(v.ds); if (num(v.k)) state.k = num(v.k); state.map = v.map !== 'off'; if (v.pen) { state.pen = v.pen; setPen(v.pen); } }
  lesson.answer = v.answer;
  update();
});
