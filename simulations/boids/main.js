'use strict';

/*
 * 鳥の群れ（ボイド）。各個体が見える範囲の仲間だけを見て、分離・整列・結合の 3 つの力で向きを変える。端は反対側につながる（トーラス）。そろい具合は速度の向きの平均の長さ。
 */
const { $, canvas, rng, loop, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const WX = 400, WY = 250, SPEED = 1.6;
const state = { sep: 1.5, ali: 1, coh: 1, rad: 30, n: 100, boids: [], pred: null, usePred: false, look: true, t: 0, seed: 3 };
const lesson = { answer: 'show' };
const cv = $('cv');
let R = rng(state.seed);
function mix() { R = rng(state.seed++); state.boids = Array.from({ length: state.n }, () => { const a = R() * Math.PI * 2; return { x: R() * WX, y: R() * WY, vx: Math.cos(a) * SPEED, vy: Math.sin(a) * SPEED, f: null }; }); state.t = 0; }
const wrap = (d, L) => (d > L / 2 ? d - L : d < -L / 2 ? d + L : d);
function step() {
  const B = state.boids, r2 = state.rad * state.rad, sepR = state.rad * 0.45;
  const next = B.map((b) => {
    let n = 0, ax = 0, ay = 0, cx = 0, cy = 0, sx = 0, sy = 0;
    for (const o of B) { if (o === b) continue; const dx = wrap(o.x - b.x, WX), dy = wrap(o.y - b.y, WY), d2 = dx * dx + dy * dy; if (d2 > r2) continue; n++; ax += o.vx; ay += o.vy; cx += dx; cy += dy; const d = Math.sqrt(d2) || 0.01; if (d < sepR) { sx -= dx / (d * d); sy -= dy / (d * d); } }
    let fx = 0, fy = 0; const f = [[0, 0], [0, 0], [0, 0]];
    if (n) {
      f[0] = [sx * 3 * state.sep, sy * 3 * state.sep];
      f[1] = [(ax / n - b.vx) * 0.12 * state.ali, (ay / n - b.vy) * 0.12 * state.ali];
      f[2] = [(cx / n) * 0.004 * state.coh, (cy / n) * 0.004 * state.coh];
      fx = f[0][0] + f[1][0] + f[2][0]; fy = f[0][1] + f[1][1] + f[2][1];
    }
    if (state.usePred && state.pred) { const dx = wrap(b.x - state.pred[0], WX), dy = wrap(b.y - state.pred[1], WY), d = Math.hypot(dx, dy); if (d < 60) { fx += (dx / d) * 0.6; fy += (dy / d) * 0.6; } }
    fx += (R() - 0.5) * 0.05; fy += (R() - 0.5) * 0.05;
    let vx = b.vx + fx, vy = b.vy + fy; const s = Math.hypot(vx, vy) || 1; vx = (vx / s) * SPEED; vy = (vy / s) * SPEED;
    return { x: (b.x + vx + WX) % WX, y: (b.y + vy + WY) % WY, vx, vy, f, n };
  });
  state.boids = next; state.t++;
}
function order() { let x = 0, y = 0; state.boids.forEach((b) => { x += b.vx / SPEED; y += b.vy / SPEED; }); return Math.hypot(x, y) / state.boids.length; }
function groups() {
  const B = state.boids, p = B.map((_, i) => i), f = (i) => (p[i] === i ? i : (p[i] = f(p[i]))), r2 = state.rad * state.rad;
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const dx = wrap(B[i].x - B[j].x, WX), dy = wrap(B[i].y - B[j].y, WY); if (dx * dx + dy * dy <= r2) p[f(i)] = f(j); }
  const c = new Map(); B.forEach((_, i) => c.set(f(i), (c.get(f(i)) || 0) + 1));
  return [...c.values()].filter((k) => k >= 3).length;
}
let view = null;
function draw() {
  const { ctx, W, H } = canvas(cv), s = Math.min(W / WX, H / WY), ox = (W - WX * s) / 2, oy = (H - WY * s) / 2; view = { s, ox, oy };
  ctx.fillStyle = '#f2f7fc'; ctx.fillRect(ox, oy, WX * s, WY * s);
  const B = state.boids;
  if (state.look && B[0]) { const b = B[0]; ctx.fillStyle = 'rgba(226,112,58,0.12)'; ctx.beginPath(); ctx.arc(ox + b.x * s, oy + b.y * s, state.rad * s, 0, 7); ctx.fill(); }
  B.forEach((b, i) => { const a = Math.atan2(b.vy, b.vx), x = ox + b.x * s, y = oy + b.y * s, L = 7; ctx.fillStyle = i === 0 && state.look ? COLORS.warm : COLORS.main; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * L, y + Math.sin(a) * L); ctx.lineTo(x + Math.cos(a + 2.5) * L * 0.6, y + Math.sin(a + 2.5) * L * 0.6); ctx.lineTo(x + Math.cos(a - 2.5) * L * 0.6, y + Math.sin(a - 2.5) * L * 0.6); ctx.fill(); });
  if (state.look && B[0] && B[0].f) { const b = B[0], x = ox + b.x * s, y = oy + b.y * s, K = 160; [['#c0392b', b.f[0]], ['#23885b', b.f[1]], ['#8e44ad', b.f[2]]].forEach(([c, [fx, fy]]) => { ctx.strokeStyle = c; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + fx * K, y + fy * K); ctx.stroke(); }); ctx.lineWidth = 1; }
  if (state.usePred && state.pred) { const x = ox + state.pred[0] * s, y = oy + state.pred[1] * s; ctx.fillStyle = '#1f2933'; ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(31,41,51,0.3)'; ctx.beginPath(); ctx.arc(x, y, 60 * s, 0, 7); ctx.stroke(); }
  ctx.fillStyle = COLORS.ink; ctx.font = '11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(`${state.t} コマ`, ox + 6, oy + 4);
  if (state.look) { ctx.textAlign = 'right'; ctx.fillStyle = '#c0392b'; ctx.fillText('離れる', ox + WX * s - 100, oy + 4); ctx.fillStyle = '#23885b'; ctx.fillText('そろえる', ox + WX * s - 50, oy + 4); ctx.fillStyle = '#8e44ad'; ctx.fillText('近づく', ox + WX * s - 6, oy + 4); }
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show';
  [['sep', 'sepR', 'sepV'], ['ali', 'aliR', 'aliV'], ['coh', 'cohR', 'cohV']].forEach(([k, r, v]) => { $(r).value = state[k]; $(v).textContent = state[k].toFixed(1); });
  $('radR').value = state.rad; $('radV').textContent = state.rad; $('numR').value = state.n; $('numV').textContent = state.n;
  $('predC').checked = state.usePred; $('lookC').checked = state.look;
  const o = order();
  $('sOrd').textContent = hide ? '？' : `${Math.round(o * 100)}%`; $('sGrp').textContent = hide ? '？' : `${groups()} 個`;
  const b = state.boids[0];
  $('calc').innerHTML = hide ? '予想してから開こう。' : `そろい具合 ＝ 向きの矢印（長さ 1）の平均の長さ ＝ ${o.toFixed(2)}<br>全部同じ向き → 1（100%）、ばらばら → 0 に近い<br>オレンジの鳥に見えている仲間：${b && b.n !== undefined ? b.n : '—'} 羽<br><span class="note">群れの数：見える距離でつながっている 3 羽以上のまとまり</span>`;
  redraw();
}
let fr = 0;
const anim = loop(() => { step(); if (++fr % 6 === 0) render(); else redraw(); });
$('playBtn').addEventListener('click', () => { if (anim.running) { anim.stop(); $('playBtn').textContent = '再生'; } else { anim.start(); $('playBtn').textContent = '止める'; } });
$('ffBtn').addEventListener('click', () => { for (let i = 0; i < 200; i++) step(); render(); });
$('mixBtn').addEventListener('click', () => { mix(); render(); });
[['sep', 'sepR'], ['ali', 'aliR'], ['coh', 'cohR']].forEach(([k, r]) => $(r).addEventListener('input', (e) => { state[k] = Number(e.target.value); render(); }));
$('radR').addEventListener('input', (e) => { state.rad = Number(e.target.value); render(); });
$('numR').addEventListener('input', (e) => { const n = Math.round(Number(e.target.value)); if (n > state.n) { for (let i = state.n; i < n; i++) { const a = R() * 7; state.boids.push({ x: R() * WX, y: R() * WY, vx: Math.cos(a) * SPEED, vy: Math.sin(a) * SPEED }); } } else state.boids.length = n; state.n = n; render(); });
$('predC').addEventListener('change', (e) => { state.usePred = e.target.checked; render(); });
$('lookC').addEventListener('change', (e) => { state.look = e.target.checked; render(); });
const toW = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left - view.ox) / view.s, (e.clientY - r.top - view.oy) / view.s]; };
cv.addEventListener('pointerdown', (e) => { if (!view) return; state.pred = toW(e); cv.setPointerCapture?.(e.pointerId); redraw(); });
cv.addEventListener('pointermove', (e) => { if (!view || !e.buttons) return; state.pred = toW(e); });
cv.style.touchAction = 'none';
new ResizeObserver(redraw).observe(cv);
mix(); render();
window.Steps.init('boids', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    ['sep', 'ali', 'coh', 'rad'].forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); });
    if (num(v.n)) { state.n = Math.max(10, Math.min(300, Math.round(num(v.n)))); }
    if (v.pred) state.usePred = v.pred === 'on';
    if (v.mix || num(v.n)) mix();
  }
  render();
});
