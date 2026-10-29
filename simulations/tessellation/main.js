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
 * 図形のしきつめ（算数 小2〜小5）
 * 三角形 ABC：u＝B−A、v＝C−A の格子に、もとの形と 180° 回した形（B＋C−p）をならべる。
 * 四角形 ABCD：もとの形と、辺 BC の中点のまわりに 180° 回した形（B＋C−p）を、格子 u＝C−A、v＝D−B でならべる。
 * 正六角形は六角格子、正五角形は 1 つの点のまわりに 3 つおいてすきまを見せる。
 */

const state = { shape: 'tri', px: 0.3, py: 0.2, ang: true };
const lesson = { answer: 'show', lock: false };
const VC = ['rgba(208,64,43,0.75)', 'rgba(31,122,209,0.75)', 'rgba(46,158,91,0.75)', 'rgba(232,184,48,0.85)', 'rgba(124,77,184,0.75)', 'rgba(22,160,133,0.75)'];
const TC = ['rgba(232,184,48,0.25)', 'rgba(31,122,209,0.15)'];
function base() {
  const { shape, px, py } = state;
  if (shape === 'tri') return [[0, 0], [2, 0], [0.8 + px * 0.9, 1.4 + py * 0.6]];
  if (shape === 'eqt') return [[0, 0], [2, 0], [1, Math.sqrt(3)]];
  if (shape === 'quad') return [[0, 0], [2.2, 0], [2.4, 1.6], [0.6 + px * 0.8, 1.5 + py * 0.9]];
  if (shape === 'sq') return [[0, 0], [1.6, 0], [1.6, 1.6], [0, 1.6]];
  if (shape === 'hex') return Array.from({ length: 6 }, (_, k) => [Math.cos((k * Math.PI) / 3), Math.sin((k * Math.PI) / 3)]);
  return Array.from({ length: 5 }, (_, k) => [Math.cos(-Math.PI / 2 + (k * 2 * Math.PI) / 5 + Math.PI), Math.sin(-Math.PI / 2 + (k * 2 * Math.PI) / 5 + Math.PI)]);
}
const angAt = (P, i) => { const n = P.length, a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]], cr = u[0] * v[1] - u[1] * v[0], dt = u[0] * v[0] + u[1] * v[1]; let t = Math.atan2(Math.abs(cr), dt); const area = P.reduce((s, p, k) => s + p[0] * P[(k + 1) % n][1] - P[(k + 1) % n][0] * p[1], 0); if (Math.sign(cr) === Math.sign(area)) t = 2 * Math.PI - t; return t; };
function tiles() {
  const P = base(), s = state.shape, out = [];
  if (s === 'tri' || s === 'eqt' || s === 'quad' || s === 'sq') {
    const B = P[1], C = P[2], rot = P.map((p) => [B[0] + C[0] - p[0], B[1] + C[1] - p[1]]), [u, v] = P.length === 3 ? [[P[1][0] - P[0][0], P[1][1] - P[0][1]], [P[2][0] - P[0][0], P[2][1] - P[0][1]]] : [[P[2][0] - P[0][0], P[2][1] - P[0][1]], [P[3][0] - P[1][0], P[3][1] - P[1][1]]];
    for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) { const d = [i * u[0] + j * v[0], i * u[1] + j * v[1]]; out.push({ p: P.map((q) => [q[0] + d[0], q[1] + d[1]]), t: 0, c: (i + j) % 2 === 0 }); out.push({ p: rot.map((q) => [q[0] + d[0], q[1] + d[1]]), t: 1 }); }
  } else if (s === 'hex') { const u = [1.5, Math.sqrt(3) / 2], v = [0, Math.sqrt(3)]; for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) out.push({ p: P.map((q) => [q[0] + i * u[0] + j * v[0], q[1] + i * u[1] + j * v[1]]), t: (i + 3 * j + 30) % 2 }); }
  else { const V = P[0]; for (let k = 0; k < 3; k++) { const a = (k * 108 * Math.PI) / 180; out.push({ p: P.map(([x, y]) => { const dx = x - V[0], dy = y - V[1]; return [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)]; }), t: k % 2 }); } }
  return { P, out };
}
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), { out } = tiles(), U = Math.min(W, H) / (state.shape === 'pent' ? 5 : 7), cx = W / 2, cy = H / 2, S = ([x, y]) => [cx + x * U, cy - y * U];
  for (const T of out) { const sc = T.p.map(S); if (sc.every(([x, y]) => x < -50 || x > W + 50 || y < -50 || y > H + 50)) continue; ctx.beginPath(); sc.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.closePath(); ctx.fillStyle = TC[T.t]; ctx.fill(); ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1.5; ctx.stroke();
    if (state.ang) { const n = T.p.length; for (let i = 0; i < n; i++) { const b = sc[i], a = sc[(i + n - 1) % n], c = sc[(i + 1) % n], a1 = Math.atan2(a[1] - b[1], a[0] - b[0]), a2 = Math.atan2(c[1] - b[1], c[0] - b[0]), th = angAt(T.p, i); let st = a2, en = a2 + th; const mid = (a1 - a2 + 4 * Math.PI) % (2 * Math.PI); if (Math.abs(mid - th) > 1e-3) { st = a1; en = a1 + th; } ctx.fillStyle = VC[i % VC.length]; ctx.beginPath(); ctx.moveTo(...b); ctx.arc(b[0], b[1], U * 0.22, st, en); ctx.closePath(); ctx.fill(); } } }
  if (state.shape === 'pent' && !hidden) { ctx.fillStyle = COLORS.red; ctx.font = `700 14px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText('すきま 36°', cx + 10, cy + 40); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', P = base(), n = P.length, angs = P.map((_, i) => Math.round((angAt(P, i) * 180) / Math.PI)), s = state.shape, free = s === 'tri' || s === 'quad';
  $('shapeSel').value = s; $('shapeSel').disabled = lesson.lock; $('pxRow').hidden = $('pyRow').hidden = !free; $('pxR').value = state.px; $('pyR').value = state.py; $('pxV').textContent = state.px.toFixed(2); $('pyV').textContent = state.py.toFixed(2); $('angChk').checked = state.ang;
  const names = 'ABCDEF';
  $('calc').innerHTML = `角：${angs.map((a, i) => `${names[i]} ${a}°`).join('、')}<br>1 つの点のまわり：<b></b>`;
  const sum = angs.reduce((x, y) => x + y, 0), txt = n === 3 ? `3 つの角が 2 こずつ集まる：(${angs.join(' ＋ ')}) × 2 ＝ ${sum * 2}° → しきつめられる` : n === 4 ? `4 つの角が 1 こずつ集まる：${angs.join(' ＋ ')} ＝ ${sum}° → しきつめられる` : s === 'hex' ? '120° が 3 こ集まる：120 × 3 ＝ 360° → しきつめられる' : '108° が 3 こで 324°、4 こでは 432° → 360° にならないのでしきつめられない';
  hideable($('calc').querySelector('b'), txt, hidden);
  redraw();
}
slider('pxR', 'px', state, update); slider('pyR', 'py', state, update);
$('shapeSel').addEventListener('change', (e) => { state.shape = e.target.value; update(); });
$('angChk').addEventListener('change', (e) => { state.ang = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('tessellation', (v, { entered }) => {
  if (entered) { if (['tri', 'quad', 'eqt', 'sq', 'hex', 'pent'].includes(v.shape)) state.shape = v.shape; if (v.ang !== undefined && v.ang !== null) state.ang = !!v.ang; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
