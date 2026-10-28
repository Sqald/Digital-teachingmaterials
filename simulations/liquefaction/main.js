'use strict';

/*
 * 液状化と地盤（地学基礎 (2) 自然災害）
 * 液状化が起こる条件（めやす）：地下水面より下の砂で、ゆれの強さ ＞ しきい値（ゆるい砂 0.3、かたい砂 0.85）。
 * 液状化した層の厚さの割合だけ、建物がしずみ、マンホールが浮く。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { soil: 'loose', w: 0.25, a: 0.6, t: 0, playing: false };
const lesson = { answer: 'show', lock: false };
const thr = () => (state.soil === 'loose' ? 0.3 : 0.85);
const liq = () => state.a > thr();
const rnd = (k) => Math.abs(Math.sin(k * 12.9898) * 43758.5453) % 1;
const cv = $('plane'), ctx = cv.getContext('2d');
let anim = 0;
function draw() {
  const hidden = lesson.answer !== 'show' && state.t < 0.05;
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, top = H * 0.32, bot = H * 0.97, wl = top + state.w * (bot - top) * 0.9, L = liq() && !hidden, prog = L ? state.t : 0, shake = state.playing ? Math.sin(anim * 40) * 4 * state.a : 0;
  ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#e6f0f8'; ctx.fillRect(0, 0, W, top);
  ctx.save(); ctx.translate(shake, 0);
  ctx.fillStyle = '#e8d8b0'; ctx.fillRect(0, top, W, bot - top); ctx.fillStyle = 'rgba(80,150,220,0.3)'; ctx.fillRect(0, wl, W, bot - wl);
  const dense = state.soil === 'dense', gs = dense ? 7 : 8;
  for (let k = 0; k < 900; k++) { const x = rnd(k) * W, y0 = top + rnd(k + 999) * (bot - top); if (y0 > wl && L) { const jit = prog * 10; ctx.fillStyle = '#b89a60'; ctx.beginPath(); ctx.arc(x + Math.sin(anim * 3 + k) * jit * 0.3, y0 + prog * 6 + Math.cos(anim * 2 + k) * jit * 0.3, gs * 0.38, 0, 7); ctx.fill(); } else { ctx.fillStyle = '#a8884e'; ctx.beginPath(); ctx.arc(x, y0, gs * 0.42, 0, 7); ctx.fill(); } }
  ctx.strokeStyle = '#1f5fb0'; ctx.setLineDash([6, 4]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, wl); ctx.lineTo(W, wl); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#1f5fb0'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText('地下水面', 6, wl - 4);
  const thick = (bot - wl) / (bot - top), sink = prog * thick * 70;
  // 建物
  const bx = W * 0.18, bw = W * 0.2, bh = H * 0.32; ctx.fillStyle = '#7a8a9a'; ctx.fillRect(bx, top - bh + sink, bw, bh); ctx.fillStyle = '#c3cad2'; for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) ctx.fillRect(bx + 8 + i * (bw - 16) / 3, top - bh + sink + 10 + j * (bh - 20) / 4, (bw - 16) / 3 - 6, (bh - 20) / 4 - 8);
  // マンホール
  const mx = W * 0.62, mw = 30, mh = H * 0.25, rise = prog * thick * 60; ctx.fillStyle = '#9aa5b1'; ctx.fillRect(mx, top - rise, mw, mh); ctx.strokeStyle = '#5b6672'; ctx.strokeRect(mx, top - rise, mw, mh);
  // 噴砂
  if (prog > 0.3) { ctx.fillStyle = 'rgba(150,120,70,0.8)'; for (const x of [W * 0.48, W * 0.82]) { ctx.beginPath(); ctx.ellipse(x, top, 20 * prog, 6 * prog, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = 'rgba(80,150,220,0.5)'; ctx.fillRect(x - 2, top - 14 * prog, 4, 14 * prog); ctx.fillStyle = 'rgba(150,120,70,0.8)'; } }
  ctx.restore();
  ctx.fillStyle = '#1f2933'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText('建物（重い）', W * 0.18, top - H * 0.32 - 6 + sink); ctx.fillText('マンホール（中が空で軽い）', W * 0.55, top - H * 0.25 * 0 - 8 - rise);
  if (hidden) { ctx.fillStyle = COLORS.red; ctx.font = `700 15px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('ゆらすとどうなる？', W / 2, H * 0.12); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show';
  document.querySelectorAll('#soilSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.s === state.soil); b.disabled = lesson.lock && b.dataset.s !== state.soil; });
  $('wR').value = state.w; $('wV').textContent = `${fmt(state.w * 10, 1)} m`; $('aR').value = state.a; $('aV').textContent = state.a < 0.3 ? '弱い' : state.a < 0.7 ? '中くらい' : '強い';
  $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ ゆらす（地震）';
  const thick = 1 - state.w * 0.9;
  $('calc').innerHTML = `液状化：<b></b><br>わけ：<span></span>`;
  hideable($('calc').querySelector('b'), liq() ? `起こる（地下水面より下の約 ${fmt(thick * 10, 1)} m の砂）` : '起こらない', hidden);
  hideable($('calc').querySelector('span'), liq() ? '粒どうしのかみ合わせが外れ、すき間の水の圧力が上がって粒が浮いた状態になる' : state.soil === 'dense' ? 'かたくしまった砂は粒がしっかりかみ合っていて、ゆれでもばらばらになりにくい' : 'ゆれが弱く、粒のかみ合わせが外れない', hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; anim += dt; if (state.playing) { state.t = Math.min(1, state.t + dt * 0.3); if (state.t >= 1) state.playing = false; update(); } else if (liq() && state.t > 0) draw(); requestAnimationFrame(loop); }
document.querySelectorAll('#soilSeg button').forEach((b) => b.addEventListener('click', () => { state.soil = b.dataset.s; state.t = 0; update(); }));
for (const [id, k] of [['wR', 'w'], ['aR', 'a']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.t = 0; update(); });
$('goBtn').addEventListener('click', () => { if (state.t >= 1) state.t = 0; state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { state.t = 0; state.playing = false; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('liquefaction', (v, { entered }) => {
  if (entered) { if (v.soil === 'loose' || v.soil === 'dense') state.soil = v.soil; for (const [k, key] of [['w', 'water'], ['a', 'shake']]) { const x = Number(v[key]); if (v[key] !== null && v[key] !== '' && v[key] !== undefined && Number.isFinite(x)) state[k] = x; } state.t = 0; state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
