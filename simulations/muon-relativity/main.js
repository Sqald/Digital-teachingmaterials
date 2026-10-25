'use strict';

/*
 * ミューオンが地上に届くわけ（物理 (4) 発展：特殊相対性理論）
 * 平均寿命 τ ＝ 2.2 μs、速さ v ＝ βc、生まれる高さ h。届く割合（平均として）：
 *   相対性理論なし e^(−h/(vτ))、地上から見る e^(−h/(vγτ))（寿命が γ 倍）、ミューオンから見る e^(−(h/γ)/(vτ))（距離が 1/γ）。後の 2 つは同じ値。
 * 図は 1000 個のミューオンを、それぞれの寿命（指数分布）で落とし、こわれたら消す。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const TAU = 2.2e-6, C = 2.998e8;
const state = { mode: 'ground', b: 0.995, h: 15, mus: [], t: 0, running: false };
const lesson = { answer: 'show', lock: false };
const gamma = () => 1 / Math.sqrt(1 - state.b * state.b);
function frac(mode = state.mode) { const v = state.b * C, h = state.h * 1000, g = gamma(); if (mode === 'classic') return Math.exp(-h / (v * TAU)); return Math.exp(-h / (v * g * TAU)); }
function spawn() {
  const g = state.mode === 'classic' ? 1 : gamma();
  state.mus = Array.from({ length: 1000 }, () => ({ x: Math.random(), life: -Math.log(1 - Math.random()) * TAU * g, dead: false, hit: false }));
  state.t = 0; state.running = true;
}
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, groundY = H * 0.7, topY = 20, hidden = lesson.answer !== 'show';
  ctx.clearRect(0, 0, W, H);
  // ミューオンから見る：大気の厚さが縮む
  const shrink = state.mode === 'muon' ? 1 / gamma() : 1, atmTop = groundY - (groundY - topY) * shrink;
  ctx.fillStyle = 'rgba(120,170,255,0.12)'; ctx.fillRect(0, atmTop, W, groundY - atmTop);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(0, atmTop); ctx.lineTo(W, atmTop); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#fff'; ctx.font = `12px ${Plot.FONT}`;
  ctx.fillText(state.mode === 'muon' ? `大気の厚さ ${fmt(state.h, 1)} km → 縮んで ${fmt(state.h / gamma(), 2)} km に見える` : `高さ ${fmt(state.h, 1)} km`, 8, atmTop - 6);
  // 光の速さで寿命 τ だけ進む距離（660 m）の目安
  const px = (groundY - topY) / (state.h * 1000);
  ctx.fillStyle = 'rgba(255,216,74,0.8)'; ctx.fillRect(W - 24, atmTop, 8, Math.min(groundY - atmTop, 660 * px * shrink / shrink));
  ctx.fillText('660 m', W - 70, atmTop + 14);
  const v = state.b * C;
  for (const m of state.mus) {
    if (m.dead && !m.hit) continue;
    const dist = Math.min(state.h * 1000, v * Math.min(state.t, m.life)), y = atmTop + (groundY - atmTop) * (dist / (state.h * 1000));
    ctx.fillStyle = m.hit ? '#7fe0a0' : '#ffb347'; ctx.beginPath(); ctx.arc(10 + m.x * (W - 50), y, m.hit ? 2.5 : 2, 0, Math.PI * 2); ctx.fill();
  }
  const hits = state.mus.filter((m) => m.hit).length;
  ctx.fillStyle = '#fff'; ctx.font = `700 15px ${Plot.FONT}`; ctx.fillText(state.mus.length ? `地上に届いた数：${hidden && !state.running ? '？' : hits} / 1000` : '', 10, H - 14);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', g = gamma(), v = state.b * C;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('bR').value = state.b; $('bV').textContent = `${fmt(state.b, 4)}c`; $('hR').value = state.h; $('hV').textContent = `${fmt(state.h, 1)} km`;
  $('bR').disabled = $('hR').disabled = lesson.lock;
  const t = (state.h * 1000) / v;
  $('calc').innerHTML = `γ ＝ ${fmt(g, 3)}<br>地上まで：${fmt(state.h, 1)} km ÷ ${fmt(v / 1000, 0)} km/s ＝ ${fmt(t * 1e6, 1)} マイクロ秒<br>`
    + (state.mode === 'classic' ? `寿命 2.2 マイクロ秒のまま → 届く割合 e^(−${fmt(t / TAU, 2)}) ＝ <b></b>`
      : state.mode === 'ground' ? `寿命が γ 倍：2.2 × ${fmt(g, 2)} ＝ ${fmt(2.2 * g, 1)} マイクロ秒<br>届く割合 e^(−${fmt(t / (g * TAU), 2)}) ＝ <b></b>`
        : `大気の厚さが 1/γ：${fmt(state.h / g, 2)} km、それを進む時間 ${fmt((t / g) * 1e6, 2)} マイクロ秒<br>届く割合 e^(−${fmt(t / (g * TAU), 2)}) ＝ <b></b>`);
  const f = frac();
  hideable($('calc').querySelector('b'), f < 1e-4 ? `${f.toExponential(1)}（ほとんど届かない）` : `${fmt(f * 100, 2)}％`, hidden);
  redraw();
}
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (state.running) {
    const v = state.b * C, total = (state.h * 1000) / v;
    state.t += (dt * total) / 4; // 4 秒で地上に着く速さで見せる
    for (const m of state.mus) { if (!m.dead && state.t >= m.life) m.dead = true; if (!m.dead && v * state.t >= state.h * 1000) { m.hit = true; m.dead = true; } }
    if (state.t > total * 1.05) state.running = false;
    draw();
  }
  requestAnimationFrame(loop);
}
$('goBtn').addEventListener('click', () => { spawn(); update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.mus = []; update(); }));
for (const [id, k] of [['bR', 'b'], ['hR', 'h']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.mus = []; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();
requestAnimationFrame(loop);

window.Steps.init('muon-relativity', (v, { entered }) => {
  if (entered) { if (['classic', 'ground', 'muon'].includes(v.mode)) state.mode = v.mode; state.mus = []; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
