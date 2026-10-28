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
 * 線対称と点対称（算数 小6）
 * 頂点の平均を中心 O にした多角形。線対称：軸（O を通り角 θ）にそって、軸に垂直な成分を cos(πt) 倍（折るようす）。点対称：O のまわりに 180°·t 回す。
 */

const SH = (() => { const reg = (n, r = 3.2) => Array.from({ length: n }, (_, k) => [r * Math.sin((2 * Math.PI * k) / n), -r * Math.cos((2 * Math.PI * k) / n)]); return {
  iso: [[0, -3.2], [2.2, 2.2], [-2.2, 2.2]], rect: [[-3.4, -2], [3.4, -2], [3.4, 2], [-3.4, 2]], sq: [[-2.6, -2.6], [2.6, -2.6], [2.6, 2.6], [-2.6, 2.6]], rhom: [[0, -3.2], [2.2, 0], [0, 3.2], [-2.2, 0]],
  para: [[-1.5, -2], [3.5, -2], [1.5, 2], [-3.5, 2]], trap: [[-1.8, -2], [1.8, -2], [3.4, 2], [-3.4, 2]], pent: reg(5), hex: reg(6) }; })();
const state = { shape: 'iso', mode: 'line', ax: 90, t: 0, playing: false, pair: false };
const lesson = { answer: 'show', lock: false };
const pts = () => { const P = SH[state.shape], cx = P.reduce((s, p) => s + p[0], 0) / P.length, cy = P.reduce((s, p) => s + p[1], 0) / P.length; return P.map(([x, y]) => [x - cx, y - cy]); };
const refl = ([x, y], th, f) => { const ux = Math.cos(th), uy = -Math.sin(th), along = x * ux + y * uy, perp = [x - along * ux, y - along * uy]; return [along * ux + perp[0] * f, along * uy + perp[1] * f]; };
const rotp = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const same = (A, B) => A.every((p) => B.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.02));
const axes = () => { const P = pts(), r = []; for (let d = 0; d < 180; d += 0.5) if (same(P.map((p) => refl(p, (d * Math.PI) / 180, -1)), P)) r.push(d); return r; };
const pointSym = () => { const P = pts(); return same(P.map((p) => [-p[0], -p[1]]), P); };
function draw() {
  const [W, H] = setup(), P = pts(), U = Math.min(W, H) / 9, cx = W / 2, cy = H / 2, S = ([x, y]) => [cx + x * U, cy + y * U], th = (state.ax * Math.PI) / 180, t = state.t;
  const poly = (Q, fill, stroke, w = 2.5, dash) => { ctx.beginPath(); Q.forEach((p, i) => (i ? ctx.lineTo(...S(p)) : ctx.moveTo(...S(p)))); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } ctx.strokeStyle = stroke; ctx.lineWidth = w; if (dash) ctx.setLineDash(dash); ctx.stroke(); ctx.setLineDash([]); };
  poly(P, 'rgba(208,64,43,0.35)', '#1f2933');
  const moved = state.mode === 'line' ? P.map((p) => refl(p, th, Math.cos(Math.PI * t))) : P.map((p) => rotp(p, Math.PI * t));
  if (t > 0) poly(moved, 'rgba(31,122,209,0.3)', COLORS.main, 2, [6, 4]);
  if (state.mode === 'line') { const L = 4.5; ctx.strokeStyle = '#2e9e5b'; ctx.lineWidth = 2; ctx.setLineDash([10, 5]); ctx.beginPath(); ctx.moveTo(...S([-L * Math.cos(th), L * Math.sin(th)])); ctx.lineTo(...S([L * Math.cos(th), -L * Math.sin(th)])); ctx.stroke(); ctx.setLineDash([]); }
  else { ctx.fillStyle = '#2e9e5b'; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, 7); ctx.fill(); ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText('O', cx + 7, cy - 6); }
  const names = 'ABCDEFGH'; ctx.font = `700 14px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  P.forEach((p, i) => { const r = Math.hypot(...p) || 1, q = [p[0] * (1 + 0.45 / r), p[1] * (1 + 0.45 / r)]; ctx.fillStyle = '#1f2933'; ctx.fillText(names[i], ...S(q)); });
  if (state.pair) { const img = state.mode === 'line' ? P.map((p) => refl(p, th, -1)) : P.map((p) => [-p[0], -p[1]]); P.forEach((p, i) => { ctx.strokeStyle = 'rgba(124,77,184,0.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(...S(p)); ctx.lineTo(...S(img[i])); ctx.stroke(); ctx.fillStyle = '#7c4db8'; ctx.beginPath(); ctx.arc(...S(img[i]), 3.5, 0, 7); ctx.fill(); }); }
  ctx.textBaseline = 'alphabetic';
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', A = axes(), ok = state.mode === 'line' ? A.some((d) => Math.abs(d - state.ax) < 0.3 || Math.abs(d + 180 - state.ax) < 0.3) : pointSym();
  $('shapeSel').value = state.shape; $('modeSel').value = state.mode; $('shapeSel').disabled = lesson.lock; $('axR').value = state.ax; $('axV').textContent = `${state.ax}°`; $('axRow').hidden = state.mode !== 'line'; $('pairChk').checked = state.pair;
  $('goBtn').textContent = state.playing ? '❚❚ とめる' : state.t >= 1 ? '↺ もどす' : state.mode === 'line' ? '▶ 折る' : '▶ 180° 回す';
  $('judge').innerHTML = state.t >= 1 ? (ok ? '<b style="color:#2e9e5b">ぴったり重なった！</b>' : '<b style="color:#d0402b">重ならない</b>') : (state.mode === 'line' ? '折り目の向きを決めて「折る」' : '「180° 回す」で重なるか見よう');
  $('calc').innerHTML = `線対称：<b></b><br>点対称：<span></span>`;
  hideable($('calc').querySelector('b'), A.length ? `である（対称の軸 ${A.length} 本）` : 'ではない', hidden); hideable($('calc').querySelector('span'), pointSym() ? 'である' : 'ではない', hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.t = Math.min(1, state.t + dt * 0.7); if (state.t >= 1) state.playing = false; update(); } requestAnimationFrame(loop); }
$('shapeSel').addEventListener('change', (e) => { state.shape = e.target.value; state.t = 0; update(); });
$('modeSel').addEventListener('change', (e) => { state.mode = e.target.value; state.t = 0; update(); });
$('axR').addEventListener('input', (e) => { state.ax = Number(e.target.value); state.t = 0; update(); });
$('pairChk').addEventListener('change', (e) => { state.pair = e.target.checked; update(); });
$('goBtn').addEventListener('click', () => { if (state.t >= 1 && !state.playing) { state.t = 0; update(); return; } state.playing = !state.playing; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('symmetry', (v, { entered }) => {
  if (entered) { if (SH[v.shape]) state.shape = v.shape; if (v.mode === 'line' || v.mode === 'point') state.mode = v.mode; if (num(v.axis) !== null) state.ax = num(v.axis); if (v.pair !== undefined && v.pair !== null) state.pair = !!v.pair; state.t = 0; state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
