'use strict';

/*
 * クロマトグラフィー（化学基礎 (1) 物質の分離）
 * 色素 A〜D の Rf 値（展開液ごと、めやす）。なぞの試料 X は A〜D のうち 2〜3 種類の混合物（読みこむたびに変わる）。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const DYE = { A: ['#1f7ad1', { water: 0.85, eth: 0.35, mix: 0.7 }], B: ['#d0402b', { water: 0.55, eth: 0.6, mix: 0.5 }], C: ['#e8b830', { water: 0.25, eth: 0.85, mix: 0.62 }], D: ['#2f9a4a', { water: 0.05, eth: 0.45, mix: 0.3 }] };
const pick = () => { const ks = Object.keys(DYE).sort(() => Math.random() - 0.5); return ks.slice(0, 2 + Math.floor(Math.random() * 2)).sort(); };
const state = { s: 'water', t: 0, playing: false, mix: pick(), meas: null };
const lesson = { answer: 'show', lock: false };
const cv = $('plane'), ctx = cv.getContext('2d');
let spots = [];
function geo(W, H) { const top = H * 0.06, bot = H * 0.9, base = bot - 34, front = base - (base - top - 10) * state.t; return { top, bot, base, front, x0: W * 0.12, x1: W * 0.88 }; }
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, G = geo(W, H); ctx.clearRect(0, 0, W, H); spots = [];
  ctx.fillStyle = '#fbfaf5'; ctx.fillRect(G.x0, G.top, G.x1 - G.x0, G.bot - G.top); ctx.fillStyle = 'rgba(80,160,230,0.15)'; ctx.fillRect(G.x0, G.front, G.x1 - G.x0, G.bot - G.front);
  ctx.fillStyle = 'rgba(80,160,230,0.45)'; ctx.fillRect(G.x0 - 20, G.bot - 16, G.x1 - G.x0 + 40, 16);
  ctx.strokeStyle = '#9aa5b1'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(G.x0, G.base); ctx.lineTo(G.x1, G.base); ctx.stroke(); if (state.t > 0) { ctx.strokeStyle = '#1f7ad1'; ctx.beginPath(); ctx.moveTo(G.x0, G.front); ctx.lineTo(G.x1, G.front); ctx.stroke(); } ctx.setLineDash([]);
  const lanes = [...Object.keys(DYE).map((k) => [k, [k]]), ['X', state.mix]], lw = (G.x1 - G.x0) / lanes.length;
  lanes.forEach(([name, ds], i) => { const x = G.x0 + lw * (i + 0.5); ds.forEach((d) => { const rf = DYE[d][1][state.s], y = G.base - (G.base - G.front) * rf; ctx.fillStyle = DYE[d][0]; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.ellipse(x, y, 9, 6 + 4 * state.t, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; spots.push([x, y, d, name]); }); ctx.fillStyle = '#1f2933'; ctx.font = `700 13px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(name === 'X' ? 'なぞの X' : name, x, G.bot + 16 - 0 + 14); });
  ctx.fillStyle = '#5b6672'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'right'; ctx.fillText('はじめの線', G.x0 - 4, G.base + 4); if (state.t > 0) ctx.fillText('先端', G.x0 - 4, G.front + 4);
  if (state.meas) { const [x, y] = state.meas; ctx.strokeStyle = COLORS.red; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 16, G.base); ctx.lineTo(x + 16, y); ctx.stroke(); ctx.strokeStyle = COLORS.main; ctx.beginPath(); ctx.moveTo(x + 22, G.base); ctx.lineTo(x + 22, G.front); ctx.stroke(); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show';
  document.querySelectorAll('#solvSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.s === state.s); b.disabled = lesson.lock && b.dataset.s !== state.s; });
  $('tR').value = state.t; $('tV').textContent = `${Math.round(state.t * 100)}%`; $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 展開する';
  let m = '色素の点を押して Rf 値をはかろう。';
  if (state.meas && state.t > 0.05) { const r = cv.getBoundingClientRect(), G = geo(r.width, r.height), d1 = G.base - state.meas[1], d2 = G.base - G.front; m = `${state.meas[3] === 'X' ? 'X の中の点' : state.meas[3]}：動いた距離 ${fmt(d1 / 10, 1)} ÷ 先端 ${fmt(d2 / 10, 1)} ＝ Rf ${fmt(d1 / d2, 2)}`; }
  $('calc').innerHTML = `${m}<br>X にふくまれる色素：<b></b>`;
  hideable($('calc').querySelector('b'), state.mix.join('・'), hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.t = Math.min(1, state.t + dt * 0.12); if (state.t >= 1) state.playing = false; if (state.meas) { const s = spots.find((p) => p[2] === state.meas[2] && p[3] === state.meas[3]); if (s) state.meas = s; } update(); } requestAnimationFrame(loop); }
$('goBtn').addEventListener('click', () => { if (state.t >= 1) state.t = 0; state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { state.t = 0; state.playing = false; state.meas = null; update(); });
$('tR').addEventListener('input', (e) => { state.t = Number(e.target.value); draw(); if (state.meas) { const s = spots.find((p) => p[2] === state.meas[2] && p[3] === state.meas[3]); if (s) state.meas = s; } update(); });
document.querySelectorAll('#solvSeg button').forEach((b) => b.addEventListener('click', () => { state.s = b.dataset.s; state.t = 0; state.meas = null; update(); }));
cv.addEventListener('click', (e) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, s = spots.find(([sx, sy]) => Math.hypot(sx - x, sy - y) < 14); if (s) { state.meas = s; update(); } });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('chromatography', (v, { entered }) => {
  if (entered) { if (['water', 'eth', 'mix'].includes(v.solvent)) state.s = v.solvent; if (v.mix) { const m = String(v.mix).toUpperCase().split(',').map((s) => s.trim()).filter((s) => DYE[s]); if (m.length) state.mix = m; } state.t = 0; state.meas = null; state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
