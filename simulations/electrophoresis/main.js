'use strict';

/*
 * DNA の電気泳動（生物 (1) 遺伝子を扱う技術）
 * 移動距離 ＝ 時間 × (log₁₀ 20000 − log₁₀ 長さ) ÷ (log₁₀ 20000 − log₁₀ 50)（めやす）。
 * 現場の試料は、毎回 A〜C のうち 1 人と同じ（読みこむたびに変わる）。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const MARK = [100, 200, 500, 1000, 2000, 5000, 10000];
const PEOPLE = { A: [350, 1200, 3000, 6500], B: [450, 900, 3000, 8000], C: [350, 1500, 2400, 6500] };
const state = { t: 0, playing: false, culprit: 'ABC'[Math.floor(Math.random() * 3)], sel: null };
const lesson = { answer: 'show', lock: false };
const lanes = () => [['マーカー', MARK], ['現場', PEOPLE[state.culprit]], ['A さん', PEOPLE.A], ['B さん', PEOPLE.B], ['C さん', PEOPLE.C]];
const dist = (L) => state.t * (Math.log10(20000) - Math.log10(L)) / (Math.log10(20000) - Math.log10(50));
const cv = $('plane'), ctx = cv.getContext('2d');
let bands = [];
function geo(W, H) { return { x0: W * 0.12, x1: W * 0.88, top: H * 0.1, bot: H * 0.92 }; }
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, G = geo(W, H), L = lanes(), lw = (G.x1 - G.x0) / L.length; ctx.clearRect(0, 0, W, H); bands = [];
  ctx.fillStyle = '#e8eef3'; ctx.fillRect(G.x0, G.top, G.x1 - G.x0, G.bot - G.top); ctx.strokeStyle = '#9aa5b1'; ctx.strokeRect(G.x0, G.top, G.x1 - G.x0, G.bot - G.top);
  ctx.fillStyle = '#1f2933'; ctx.fillRect(G.x0, G.top - 10, G.x1 - G.x0, 6); ctx.fillStyle = '#d0402b'; ctx.fillRect(G.x0, G.bot + 4, G.x1 - G.x0, 6);
  ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillStyle = '#1f2933'; ctx.fillText('− 極', 6, G.top - 2); ctx.fillStyle = '#d0402b'; ctx.fillText('＋ 極', 6, G.bot + 12);
  L.forEach(([n, frags], i) => { const cx = G.x0 + lw * (i + 0.5); ctx.fillStyle = '#5b6672'; ctx.fillRect(cx - lw * 0.3, G.top + 2, lw * 0.6, 4); ctx.fillStyle = '#1f2933'; ctx.font = `700 12px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(n, cx, G.top - 14); frags.forEach((len) => { const y = G.top + 8 + dist(len) * (G.bot - G.top - 20); ctx.fillStyle = state.t > 0 ? (i === 0 ? 'rgba(90,60,160,0.75)' : 'rgba(40,140,90,0.85)') : 'transparent'; ctx.fillRect(cx - lw * 0.32, y - 3, lw * 0.64, 6); bands.push([cx, y, len, i, lw]); if (i === 0 && state.t > 0.15) { ctx.fillStyle = '#5b6672'; ctx.font = `10px ${Plot.FONT}`; ctx.textAlign = 'right'; ctx.fillText(`${len}`, G.x0 - 4, y + 3); } }); });
  if (state.sel) { const [cx, y] = state.sel; ctx.strokeStyle = COLORS.warm; ctx.lineWidth = 2; ctx.strokeRect(cx - state.sel[4] * 0.36, y - 6, state.sel[4] * 0.72, 12); ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(G.x0, y); ctx.lineTo(G.x1, y); ctx.stroke(); ctx.setLineDash([]); }
  ctx.fillStyle = '#5b6672'; ctx.font = `10px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText('塩基対', 4, G.top + 14);
}
const redraw = redrawer(draw);
function estimate(y) { const r = cv.getBoundingClientRect(), G = geo(r.width, r.height), d = (y - G.top - 8) / (G.bot - G.top - 20); if (state.t <= 0) return null; return 10 ** (Math.log10(20000) - (d / state.t) * (Math.log10(20000) - Math.log10(50))); }
function update() {
  const hidden = lesson.answer !== 'show';
  $('tR').value = state.t; $('tV').textContent = `${Math.round(state.t * 60)} 分`; $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 電圧をかける';
  const est = state.sel ? estimate(state.sel[1]) : null;
  $('calc').innerHTML = `${state.sel ? `えらんだ帯：マーカーから見つもると 約 ${fmt(est, 0)} 塩基対${hidden ? '' : `（本当は ${state.sel[2]}）`}` : '帯を押してください'}<br>現場の DNA と同じ人：<b></b>`;
  hideable($('calc').querySelector('b'), `${state.culprit} さん（帯の位置がすべて一致）`, hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.t = Math.min(1, state.t + dt * 0.15); if (state.t >= 1) state.playing = false; if (state.sel) { draw(); const b = bands.find((x) => x[3] === state.sel[3] && x[2] === state.sel[2]); if (b) state.sel = b; } update(); } requestAnimationFrame(loop); }
$('goBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { state.t = 0; state.playing = false; state.sel = null; update(); });
$('tR').addEventListener('input', (e) => { state.t = Number(e.target.value); draw(); if (state.sel) { const b = bands.find((x) => x[3] === state.sel[3] && x[2] === state.sel[2]); if (b) state.sel = b; } update(); });
cv.addEventListener('click', (e) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, b = bands.find(([bx, by, , , lw]) => Math.abs(bx - x) < lw * 0.4 && Math.abs(by - y) < 8); if (b && state.t > 0) { state.sel = b; update(); } });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('electrophoresis', (v, { entered }) => {
  if (entered) { if (['A', 'B', 'C'].includes(v.culprit)) state.culprit = v.culprit; const t = Number(v.t); state.t = v.t !== null && v.t !== '' && v.t !== undefined && Number.isFinite(t) ? Math.max(0, Math.min(1, t)) : 0; state.sel = null; state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
