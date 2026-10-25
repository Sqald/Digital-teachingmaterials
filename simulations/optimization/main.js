'use strict';

/*
 * 微分の応用（数Ⅱ (6) 微分・積分の考え）
 * V(x) ＝ x(W − 2x)(H − 2x) ＝ 4x³ − 2(W ＋ H)x² ＋ WHx。V′(x) ＝ 12x² − 4(W ＋ H)x ＋ WH ＝ 0 の小さい方の解で最大。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { W: 18, H: 18, x: 2 };
const lesson = { answer: 'show', lock: false };
const gp = new Plane($('graph'), { equal: false, xmin: 0, xmax: 9, ymin: 0, ymax: 450, pad: { l: 50, r: 12, t: 10, b: 24 } });
const V = (x) => x * (state.W - 2 * x) * (state.H - 2 * x);
const xmax = () => Math.min(state.W, state.H) / 2;
function best() { const { W, H } = state, a = 12, b = -4 * (W + H), c = W * H, D = b * b - 4 * a * c; const x = (-b - Math.sqrt(D)) / (2 * a); return { x, v: V(x) }; }
function setup(c) { const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; c.width = Math.max(1, r.width * dpr); c.height = Math.max(1, r.height * dpr); const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, r.width, r.height); return { x, W: r.width, H: r.height }; }
function draw() {
  const { W, H, x } = state, hidden = lesson.answer !== 'show', B = best();
  // 紙
  let C = setup($('paper')); const s = Math.min((C.W - 30) / W, (C.H - 30) / H), ox = (C.W - W * s) / 2, oy = (C.H - H * s) / 2;
  C.x.fillStyle = '#fdf6e3'; C.x.fillRect(ox, oy, W * s, H * s); C.x.strokeStyle = '#1f2933'; C.x.lineWidth = 2; C.x.strokeRect(ox, oy, W * s, H * s);
  C.x.fillStyle = 'rgba(208,64,43,0.25)'; for (const [px, py] of [[0, 0], [W - x, 0], [0, H - x], [W - x, H - x]]) C.x.fillRect(ox + px * s, oy + py * s, x * s, x * s);
  C.x.setLineDash([5, 4]); C.x.strokeStyle = '#5b6672'; C.x.strokeRect(ox + x * s, oy + x * s, (W - 2 * x) * s, (H - 2 * x) * s); C.x.setLineDash([]);
  C.x.fillStyle = '#1f2933'; C.x.font = `12px ${Plot.FONT}`; C.x.textAlign = 'center'; C.x.fillText(`${W}`, ox + W * s / 2, oy - 6); C.x.fillText(`x`, ox + x * s / 2, oy + x * s / 2 + 4);
  // 箱（ななめから）
  C = setup($('box'));
  const L = W - 2 * x, D = H - 2 * x, hgt = x, k = Math.min((C.W - 30) / (L + D * 0.5), (C.H - 30) / (hgt + D * 0.35 + 2)), bx = 15, by = C.H - 15;
  const P = (u, v, w) => [bx + (u + v * 0.5) * k, by - (w + v * 0.35) * k];
  const poly = (pts, fill) => { C.x.beginPath(); pts.forEach(([u, v, w], i) => { const [X, Y] = P(u, v, w); if (i) C.x.lineTo(X, Y); else C.x.moveTo(X, Y); }); C.x.closePath(); C.x.fillStyle = fill; C.x.fill(); C.x.strokeStyle = '#1f2933'; C.x.lineWidth = 1.5; C.x.stroke(); };
  if (L > 0 && D > 0) {
    poly([[0, D, 0], [L, D, 0], [L, D, hgt], [0, D, hgt]], '#efe2c2');
    poly([[0, 0, 0], [0, D, 0], [0, D, hgt], [0, 0, hgt]], '#e8d8b0');
    poly([[0, 0, 0], [L, 0, 0], [L, D, 0], [0, D, 0]], '#f6ecd4');
    poly([[L, 0, 0], [L, D, 0], [L, D, hgt], [L, 0, hgt]], '#e0cda0');
    poly([[0, 0, 0], [L, 0, 0], [L, 0, hgt], [0, 0, hgt]], 'rgba(253,246,227,0.8)');
  }
  // グラフ
  gp.setView({ xmin: 0, xmax: xmax(), ymin: 0, ymax: B.v * 1.2 || 1 });
  gp.begin(); gp.grid(); gp.axes({ ox: 0, oy: 0 });
  gp.func((t) => (t >= 0 && t <= xmax() ? V(t) : NaN), { color: COLORS.main, width: 3 });
  if (!hidden) { gp.segment(B.x, 0, B.x, B.v, { color: COLORS.red, width: 1.5, dash: [4, 4] }); gp.point(B.x, B.v, { r: 6, color: COLORS.red, label: `最大 (${fmt(B.x, 2)}, ${fmt(B.v, 1)})` }); }
  gp.point(x, V(x), { r: 7, color: COLORS.warm });
}
const redraw = redrawer(draw);
function update() {
  const { W, H, x } = state, hidden = lesson.answer !== 'show', B = best();
  $('xR').max = Math.max(0.1, xmax() - 0.05); if (state.x > xmax()) state.x = xmax() - 0.05;
  for (const [id, k] of [['wR', 'W'], ['hR', 'H'], ['xR', 'x']]) { $(id).value = state[k]; $(id.replace('R', 'V')).textContent = fmt(state[k], 2); }
  $('wR').disabled = $('hR').disabled = lesson.lock;
  $('calc').innerHTML = `V ＝ x(${W} − 2x)(${H} − 2x)<br>x ＝ ${fmt(x, 2)} のとき V ＝ ${fmt(V(x), 2)}<br>V′(x) ＝ 12x² − ${4 * (W + H)}x ＋ ${W * H} ＝ 0<br>最大になる x ＝ <b></b><br>最大の容積 ＝ <span></span>`;
  hideable($('calc').querySelector('b'), fmt(B.x, 3), hidden);
  hideable($('calc').querySelector('span'), fmt(B.v, 2), hidden);
  redraw();
}
for (const [id, k] of [['wR', 'W'], ['hR', 'H'], ['xR', 'x']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('optimization', (v, { entered }) => {
  if (entered) for (const [k, key] of [['W', 'W'], ['H', 'H']]) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[key] = x; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
