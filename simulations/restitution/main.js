'use strict';

/*
 * はね返り係数（物理 (1) 運動量）
 * 床：高さ h₀ から落とすと、n 回目のはね返りの高さ hₙ ＝ e²ⁿ h₀。運動はそのまま時間で計算（空気抵抗なし）。
 * 2 球：運動量保存 m₁v₁ ＋ m₂v₂ ＝ m₁v₁′ ＋ m₂v₂′ と v₂′ − v₁′ ＝ −e(v₂ − v₁) から v₁′・v₂′。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const g = 9.8;
const state = { mode: 'drop', e: 0.8, h: 1, m1: 1, v1: 2, m2: 1, v2: 0, t: -1, pt: -1, trace: [] };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 4, ymin: 0, ymax: 1.1, pad: { l: 40, r: 10, t: 8, b: 22 } });
// 床ではね返る運動：時刻 t の高さ（はね返りを 12 回まで）
function bounces() { const out = []; let t0 = Math.sqrt((2 * state.h) / g), v = state.e * Math.sqrt(2 * g * state.h); out.push({ t: 0, h: state.h, fall: true, end: t0 }); for (let n = 1; n <= 12 && v > 0.02; n++) { const T = (2 * v) / g; out.push({ t: t0, v, end: t0 + T }); t0 += T; v *= state.e; } return out; }
function height(t) { const B = bounces(); if (t <= B[0].end) return state.h - 0.5 * g * t * t; for (const b of B.slice(1)) if (t <= b.end) { const s = t - b.t; return b.v * s - 0.5 * g * s * s; } return 0; }
function after() { const { m1, v1, m2, v2, e } = state, P = m1 * v1 + m2 * v2; const a = (P - m2 * e * (v1 - v2)) / (m1 + m2), b = (P + m1 * e * (v1 - v2)) / (m1 + m2); return [a, b]; }
const cv = $('scene'), ctx = cv.getContext('2d'), cv2 = $('scene2'), ctx2 = cv2.getContext('2d');
function size(c) { const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; c.width = Math.max(1, r.width * dpr); c.height = Math.max(1, r.height * dpr); c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0); return [r.width, r.height]; }
function drawDrop() {
  const hidden = lesson.answer !== 'show', [W, H] = size(cv), top = 20, Y = (h) => H - 16 - (h / 2.1) * (H - top - 16);
  ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#7a8a9a'; ctx.fillRect(0, H - 16, W, 16);
  ctx.fillStyle = '#5b6672'; ctx.font = `10px ${Plot.FONT}`; ctx.textAlign = 'left';
  for (let h = 0; h <= 2; h += 0.5) { ctx.fillRect(0, Y(h), 6, 1); ctx.fillText(`${fmt(h, 1)} m`, 8, Y(h) + 3); }
  if (!hidden) for (let n = 1; n <= 3; n++) { const hn = state.h * state.e ** (2 * n); ctx.strokeStyle = 'rgba(208,64,43,0.5)'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(W * 0.4, Y(hn)); ctx.lineTo(W, Y(hn)); ctx.stroke(); ctx.setLineDash([]); }
  const h = state.t < 0 ? state.h : Math.max(0, height(state.t));
  ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(W * 0.65, Y(h) - 9, 9, 0, 7); ctx.fill();
  const B = bounces(), T = Math.min(B[B.length - 1].end, 6);
  plane.setView({ xmin: 0, xmax: T, ymin: 0, ymax: state.h * 1.1 });
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => `${fmt(v)} s`, yFormat: (v) => `${fmt(v)} m` });
  const upto = hidden ? Math.max(0, state.t) : T, pts = []; for (let k = 0; k <= 600; k++) { const t = (T * k) / 600; if (t > upto) break; pts.push([t, Math.max(0, height(t))]); }
  if (pts.length > 1) plane.poly(pts, { color: COLORS.warm, width: 2.5 });
  if (state.t >= 0) plane.point(Math.min(state.t, T), h, { r: 5, color: COLORS.warm });
}
function drawPair() {
  const hidden = lesson.answer !== 'show', [W, H] = size(cv2), [a, b] = after(), y = H * 0.55, sc = W / 14;
  ctx2.clearRect(0, 0, W, H); ctx2.fillStyle = '#c9b48a'; ctx2.fillRect(0, y + 26, W, 6);
  const R1 = 10 + state.m1 * 4, R2 = 10 + state.m2 * 4, t = state.pt, tc = 1.5;
  let x1, x2;
  const rel = state.v1 - state.v2;
  const meet = rel > 0 ? Math.min(tc, 1e9) : Infinity;
  const c1 = W / 2 - R1, c2 = W / 2 + R2;
  if (t < 0 || rel <= 0) { x1 = c1 - (rel > 0 ? state.v1 * tc * sc : 0); x2 = c2 - (rel > 0 ? state.v2 * tc * sc : 0); if (t >= 0) { x1 += state.v1 * t * sc; x2 += state.v2 * t * sc; } }
  else if (t < meet) { x1 = c1 - state.v1 * (tc - t) * sc; x2 = c2 - state.v2 * (tc - t) * sc; }
  else { const s = t - tc; x1 = c1 + a * s * sc; x2 = c2 + b * s * sc; }
  const after_ = t >= tc && rel > 0;
  const ball = (x, R, col, lab, v, show) => { ctx2.fillStyle = col; ctx2.beginPath(); ctx2.arc(x, y + 26 - R, R, 0, 7); ctx2.fill(); ctx2.fillStyle = '#fff'; ctx2.font = `700 11px ${Plot.FONT}`; ctx2.textAlign = 'center'; ctx2.fillText(lab, x, y + 30 - R); if (show && Math.abs(v) > 0.05) { ctx2.strokeStyle = col; ctx2.lineWidth = 3; ctx2.beginPath(); ctx2.moveTo(x, y - 2 * R + 14); ctx2.lineTo(x + v * 18, y - 2 * R + 14); ctx2.stroke(); ctx2.fillStyle = col; ctx2.fillText(`${fmt(v, 2)} m/s`, x + v * 9, y - 2 * R + 6); } };
  ball(x1, R1, COLORS.main, 'm₁', after_ ? a : state.v1, !after_ || !hidden);
  ball(x2, R2, COLORS.red, 'm₂', after_ ? b : state.v2, !after_ || !hidden);
  if (rel <= 0) { ctx2.fillStyle = '#5b6672'; ctx2.font = `12px ${Plot.FONT}`; ctx2.textAlign = 'center'; ctx2.fillText('この速度では m₁ が m₂ に追いつかない（衝突しない）', W / 2, 18); }
}
function draw() { if (state.mode === 'drop') drawDrop(); else drawPair(); }
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { e, h } = state;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('dropBox').hidden = $('dropCtl').hidden = state.mode !== 'drop'; $('pairBox').hidden = $('pairCtl').hidden = state.mode !== 'pair';
  $('goBtn').textContent = state.mode === 'drop' ? '▶ 落とす' : '▶ 衝突させる';
  for (const [id, k, f] of [['eR', 'e', (v) => fmt(v, 2)], ['hR', 'h', (v) => `${fmt(v, 2)} m`], ['m1R', 'm1', (v) => `${fmt(v, 1)} kg`], ['v1R', 'v1', (v) => `${fmt(v, 1)} m/s`], ['m2R', 'm2', (v) => `${fmt(v, 1)} kg`], ['v2R', 'v2', (v) => `${fmt(v, 1)} m/s`]]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = f(state[k]); $(id).disabled = lesson.lock && id !== 'eR'; }
  if (state.mode === 'drop') {
    $('calc').innerHTML = `当たる速さ √(2gh) ＝ ${fmt(Math.sqrt(2 * g * h), 3)} m/s → はね返る速さ ${fmt(e * Math.sqrt(2 * g * h), 3)} m/s<br>1 回目にはね上がる高さ：<b></b><br>2 回目・3 回目：<span></span>`;
    hideable($('calc').querySelector('b'), `e² × ${fmt(h, 2)} ＝ ${fmt(e * e * h, 4)} m（${fmt(e * e * 100, 1)}％）`, hidden);
    hideable($('calc').querySelector('span'), `${fmt(h * e ** 4, 4)} m、${fmt(h * e ** 6, 4)} m`, hidden);
  } else {
    const [a, b] = after(), K0 = 0.5 * state.m1 * state.v1 ** 2 + 0.5 * state.m2 * state.v2 ** 2, K1 = 0.5 * state.m1 * a * a + 0.5 * state.m2 * b * b;
    $('calc').innerHTML = `運動量の和：${fmt(state.m1 * state.v1 + state.m2 * state.v2, 3)} kg·m/s（衝突の前後で同じ）<br>衝突後：<b></b><br>運動エネルギー：${fmt(K0, 3)} J → <span></span>`;
    hideable($('calc').querySelector('b'), `v₁′ ＝ ${fmt(a, 3)} m/s、v₂′ ＝ ${fmt(b, 3)} m/s`, hidden);
    hideable($('calc').querySelector('span'), `${fmt(K1, 3)} J（${e >= 0.999 ? '減らない' : `${fmt(K0 - K1, 3)} J 減る`}）`, hidden);
  }
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.mode === 'drop' && state.t >= 0) { const B = bounces(), T = Math.min(B[B.length - 1].end, 6); if (state.t < T) { state.t += dt * 0.7; draw(); } } if (state.mode === 'pair' && state.pt >= 0 && state.pt < 4) { state.pt += dt; draw(); } requestAnimationFrame(loop); }
$('goBtn').addEventListener('click', () => { if (state.mode === 'drop') state.t = 0; else state.pt = 0; update(); });
$('resetBtn').addEventListener('click', () => { state.t = -1; state.pt = -1; update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.t = -1; state.pt = -1; update(); }));
for (const [id, k] of [['eR', 'e'], ['hR', 'h'], ['m1R', 'm1'], ['v1R', 'v1'], ['m2R', 'm2'], ['v2R', 'v2']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.t = -1; state.pt = -1; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('restitution', (v, { entered }) => {
  if (entered) { if (v.mode === 'drop' || v.mode === 'pair') state.mode = v.mode; for (const k of ['e', 'h', 'm1', 'v1', 'm2', 'v2']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } state.t = -1; state.pt = -1; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
