'use strict';

/*
 * 重心と倒れる条件（物理 (1) 剛体）
 * 物体の形を多角形（底面は y ＝ 0、0 ≦ x ≦ w）で表し、重心を多角形の重心の式で求める（おもりつきの箱は合成）。
 * 右下の角を支点に θ かたむける。倒れはじめる角 θc ＝ atan((w − Gx) / Gy)。はなすと、θ ＜ θc なら 0° にもどり、そうでなければ倒れる。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { s: 'box', th: 15, w: 0.5, h: 1, m: 1, line: true, mode: 'hold', anim: 0 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -0.9, xmax: 1.9, ymin: -0.15, ymax: 1.9 });
function shape() {
  const { w, h } = state;
  if (state.s === 'tri') return [[0, 0], [w, 0], [w / 2, h]];
  if (state.s === 'ell') { const t = Math.min(w * 0.4, 0.2); return [[0, 0], [w, 0], [w, t], [t, t], [t, h], [0, h]]; }
  return [[0, 0], [w, 0], [w, h], [0, h]];
}
function centroid(P) { let A = 0, cx = 0, cy = 0; for (let i = 0; i < P.length; i++) { const [x0, y0] = P[i], [x1, y1] = P[(i + 1) % P.length], c = x0 * y1 - x1 * y0; A += c; cx += (x0 + x1) * c; cy += (y0 + y1) * c; } A /= 2; return [cx / (6 * A), cy / (6 * A), Math.abs(A)]; }
function G() {
  const P = shape(), [gx, gy] = centroid(P);
  if (state.s !== 'weight') return [gx, gy];
  const m = state.m, wx = state.w / 2, wy = state.h + 0.06; // おもり（箱の質量の m 倍）を上の面のまん中に
  return [(gx + m * wx) / (1 + m), (gy + m * wy) / (1 + m)];
}
const thc = () => { const [gx, gy] = G(); return Math.atan2(state.w - gx, gy); };
function rot([x, y], th) { const dx = x - state.w, dy = y, c = Math.cos(th), s = Math.sin(th); return [state.w + dx * c + dy * s, -dx * s + dy * c]; }
function draw() {
  const hidden = lesson.answer !== 'show', th = (state.th * Math.PI) / 180, P = shape().map((p) => rot(p, th)), [gx, gy] = rot(G(), th);
  plane.begin();
  plane.rect(-0.9, -0.15, 1.9, 0, { fill: '#c9b48a' });
  plane.poly(P, { close: true, fill: 'rgba(31,122,209,0.25)', color: COLORS.main, width: 2.5 });
  if (state.s === 'weight') { const c = rot([state.w / 2, state.h + 0.06], th), s = 0.05 + state.m * 0.012; plane.poly([[-s, -0.06], [s, -0.06], [s, 0.06], [-s, 0.06]].map(([x, y]) => rot([state.w / 2 + x, state.h + 0.06 + y], th)), { close: true, fill: '#6b7684' }); void c; }
  const base = [rot([0, 0], th), rot([state.w, 0], th)];
  plane.segment(base[0][0], base[0][1], base[1][0], base[1][1], { color: COLORS.warm, width: 4 });
  plane.point(state.w, 0, { r: 5, color: COLORS.ink, label: '支点' });
  if (state.line) { const out = gx > state.w + 1e-9; plane.segment(gx, gy, gx, 0, { color: out ? COLORS.red : COLORS.second, width: 2, dash: [5, 4] }); plane.vector(gx, gy, gx, gy - 0.25, { color: out ? COLORS.red : COLORS.second, width: 3 }); }
  plane.point(gx, gy, { r: 6, color: COLORS.red, label: 'G' });
  if (state.mode === 'hold' && state.th > 0) plane.text('手で支えている', 1.4, 1.75, { align: 'center', size: 13, bold: true, color: COLORS.soft, bg: false });
  if (!hidden) { const a = thc(); const pts = []; for (let k = 0; k <= 20; k++) { const t = (a * k) / 20; pts.push([state.w + 0.3 * Math.sin(t), 0.3 * Math.cos(t)]); } plane.poly(pts, { color: COLORS.warm, width: 1.5 }); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', [gx, gy] = G(), a = (thc() * 180) / Math.PI, th = (state.th * Math.PI) / 180, [rx] = rot(G(), th);
  document.querySelectorAll('#shapeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.s === state.s); b.disabled = lesson.lock && b.dataset.s !== state.s; });
  $('mRow').hidden = state.s !== 'weight';
  $('thR').value = state.th; $('thV').textContent = `${fmt(state.th, 1)}°`;
  for (const [id, k, u] of [['wR', 'w', ' m'], ['hR', 'h', ' m'], ['mR', 'm', ' 倍']]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = fmt(state[k], 2) + u; $(id).disabled = lesson.lock; }
  $('lineChk').checked = state.line;
  $('thR').dataset.snap = String(Math.round(a * 2) / 2);
  $('calc').innerHTML = `重心 G：底面から高さ ${fmt(gy, 3)} m、支点からの水平の距離 ${fmt(state.w - gx, 3)} m<br>今のかたむき ${fmt(state.th, 1)}°：重心の線は支点の <b></b><br>倒れはじめる角度 θ：tan θ ＝ ${fmt(state.w - gx, 3)} ÷ ${fmt(gy, 3)} → <span></span>`;
  hideable($('calc').querySelector('b'), rx > state.w + 1e-9 ? '外側 → 倒れる' : '内側 → もどる', hidden);
  hideable($('calc').querySelector('span'), `θ ＝ ${fmt(a, 1)}°`, hidden);
  $('goBtn').disabled = state.mode !== 'hold';
  redraw();
}
let last = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (state.mode === 'release') {
    const a = (thc() * 180) / Math.PI, target = state.th > a + 1e-6 ? 90 : 0, d = target - state.th;
    if (Math.abs(d) > 0.2) { state.th += Math.sign(d) * Math.min(Math.abs(d), dt * (target ? 60 + state.anim * 400 : 90)); state.anim += dt; update(); }
    else { state.th = target; state.mode = 'done'; update(); }
  }
  requestAnimationFrame(loop);
}
$('goBtn').addEventListener('click', () => { state.mode = 'release'; state.anim = 0; update(); });
$('resetBtn').addEventListener('click', () => { state.mode = 'hold'; state.th = 15; update(); });
document.querySelectorAll('#shapeSeg button').forEach((b) => b.addEventListener('click', () => { state.s = b.dataset.s; state.mode = 'hold'; update(); }));
$('thR').addEventListener('input', (e) => { state.th = Number(e.target.value); state.mode = 'hold'; update(); });
for (const [id, k] of [['wR', 'w'], ['hR', 'h'], ['mR', 'm']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.mode = 'hold'; update(); });
$('lineChk').addEventListener('change', (e) => { state.line = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('center-of-mass', (v, { entered }) => {
  if (entered) { if (['box', 'tri', 'ell', 'weight'].includes(v.shape)) state.s = v.shape; for (const k of ['w', 'h', 'm', 'th']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } state.mode = 'hold'; if (v.line !== undefined) state.line = !!v.line; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
