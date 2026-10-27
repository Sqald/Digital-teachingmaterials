'use strict';

/*
 * 物質波と電子の干渉（物理 (4) 粒子性と波動性）
 * λ ＝ h/√(2meV)（相対論の補正は考えない）。スクリーンまで L ＝ 1 m として、しまの間かく Δx ＝ Lλ/d。
 * 電子は 1 個ずつ、当たる位置の確率 ∝ cos²(πdx/(Lλ)) × （1 本のスリットの幅による包絡線 sinc²）で決める（乱数）。
 * スクリーンは横はばを Δx の 8 倍にとってかく（目もりは表示）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const H = 6.626e-34, ME = 9.109e-31, E = 1.602e-19, L = 1;
const state = { V: 100, d: 1, hits: [], playing: false, fast: false };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 10000, ymin: 0, ymax: 0.4, pad: { l: 46, r: 10, t: 8, b: 24 } });
const lam = (V) => H / Math.sqrt(2 * ME * E * V);
function sample() { const l = lam(state.V), dx = (L * l) / (state.d * 1e-6), a = 0.25 * state.d * 1e-6; for (;;) { const u = (Math.random() - 0.5) * 8, x = u * dx; const env = (() => { const b = (Math.PI * a * x) / (L * l); return b === 0 ? 1 : (Math.sin(b) / b) ** 2; })(); const p = Math.cos((Math.PI * state.d * 1e-6 * x) / (L * l)) ** 2 * env; if (Math.random() < p) return u; } }
const cv = $('scene'), ctx = cv.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, Hh = r.height, sx = W * 0.72, wx = W * 0.32;
  ctx.clearRect(0, 0, W, Hh);
  ctx.fillStyle = '#5b6672'; ctx.fillRect(10, Hh / 2 - 10, 26, 20); ctx.fillStyle = '#c3cad2'; ctx.font = `10px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('電子銃', 23, Hh / 2 + 24);
  ctx.fillStyle = '#9aa5b1'; const g = 10 + state.d * 8; ctx.fillRect(wx, 0, 6, Hh / 2 - g / 2 - 3); ctx.fillRect(wx, Hh / 2 - g / 2 + 3, 6, g - 6); ctx.fillRect(wx, Hh / 2 + g / 2 + 3, 6, Hh);
  ctx.fillStyle = '#1f2933'; ctx.fillRect(sx, 6, W - sx - 8, Hh - 12);
  // 当たった点
  ctx.fillStyle = 'rgba(120,255,170,0.85)';
  for (const [u, yy] of state.hits) ctx.fillRect(sx + 4 + yy * (W - sx - 16), Hh / 2 + (u / 8) * (Hh - 24) - 1, 2, 2);
  if (!hidden) { ctx.strokeStyle = 'rgba(255,211,77,0.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); for (let k = 0; k <= 200; k++) { const u = -4 + (8 * k) / 200, b = (Math.PI * 0.25 * u); const env = b === 0 ? 1 : (Math.sin(b) / b) ** 2, p = Math.cos(Math.PI * u) ** 2 * env; const x = W - 10 - p * 30, y = Hh / 2 + (u / 8) * (Hh - 24); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
  ctx.fillStyle = '#c3cad2'; ctx.textAlign = 'center'; ctx.fillText(`スクリーン（${state.hits.length} 個）`, (sx + W) / 2, Hh - 2);
  // グラフ
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => `${fmt(v / 1000)} kV`, yFormat: (v) => `${fmt(v, 2)} nm` });
  plane.func((V) => lam(Math.max(V, 1)) * 1e9, { color: COLORS.main, width: 2.5, from: 50, to: 10000 });
  plane.point(state.V, lam(state.V) * 1e9, { r: 6, color: COLORS.warm });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', l = lam(state.V), p = Math.sqrt(2 * ME * E * state.V);
  $('vR').value = state.V; $('vV').textContent = `${state.V} V`; $('dR').value = state.d; $('dV').textContent = `${fmt(state.d, 2)} μm`;
  $('vR').disabled = $('dR').disabled = lesson.lock; $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 電子を打ち出す'; $('fastChk').checked = state.fast;
  $('calc').innerHTML = `電子の速さ v ＝ √(2eV/m) ＝ ${fmt(Math.sqrt((2 * E * state.V) / ME) / 1e6, 2)} × 10⁶ m/s<br>運動量 p ＝ ${p.toExponential(3)} kg·m/s<br>波長 λ ＝ h/p ＝ <b></b><br>しまの間かく（L ＝ 1 m）Δx ＝ Lλ/d ＝ <span></span><br><small>くらべる：速さ 30 m/s の 0.15 kg の野球のボールは λ ＝ ${(H / (0.15 * 30)).toExponential(1)} m</small>`;
  hideable($('calc').querySelector('b'), `${fmt(l * 1e9, 4)} nm（${l.toExponential(3)} m）`, hidden);
  hideable($('calc').querySelector('span'), `${fmt(((L * l) / (state.d * 1e-6)) * 1e6, 3)} μm`, hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { const n = state.fast ? 40 : 2; for (let i = 0; i < n; i++) state.hits.push([sample(), Math.random()]); if (state.hits.length > 6000) state.playing = false; draw(); } requestAnimationFrame(loop); }
$('goBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
$('clearBtn').addEventListener('click', () => { state.hits = []; update(); });
$('fastChk').addEventListener('change', (e) => { state.fast = e.target.checked; update(); });
for (const [id, k] of [['vR', 'V'], ['dR', 'd']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.hits = []; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('de-broglie', (v, { entered }) => {
  if (entered) { const x = Number(v.V); if (v.V !== null && v.V !== '' && v.V !== undefined && Number.isFinite(x)) state.V = x; state.hits = []; state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
