'use strict';

/*
 * 恒星の一生（地学 (4) 恒星の進化）
 * 主系列の寿命 ≒ 100 億年 × M^−2.5（めやす）。最後のすがたの境目は質量 8・25 倍（めやす）。0.5 倍未満は宇宙の年齢より長く、まだ白色わい星になった星はない。
 * 段階の割合（めやす）：原始星 1%、主系列 90%、巨星 8%、最期 1%。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { lm: 0, t: 0.3, playing: false };
const lesson = { answer: 'show', lock: false };
const M = () => 10 ** state.lm;
const life = () => 1e10 * M() ** -2.5;
const end = () => (M() < 8 ? 'wd' : M() < 25 ? 'ns' : 'bh');
function stage(t) { if (t < 0.01) return '原始星'; if (t < 0.91) return '主系列星'; if (t < 0.99) return M() < 8 ? '赤色巨星' : '赤色超巨星'; return { wd: '惑星状星雲 → 白色わい星', ns: '超新星爆発 → 中性子星', bh: '超新星爆発 → ブラックホール' }[end()]; }
const yrs = (y) => (y >= 1e8 ? `${fmt(y / 1e8, y >= 1e10 ? 0 : 1)} 億年` : y >= 1e4 ? `${fmt(y / 1e4, 0)} 万年` : `${fmt(y, 0)} 年`);
const cv = $('plane'), ctx = cv.getContext('2d');
let anim = 0;
function draw() {
  const hidden = lesson.answer !== 'show' && state.t < 0.99;
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, cx = W * 0.5, cy = H * 0.45, base = Math.min(W, H) * 0.06 * Math.pow(M(), 0.35), t = state.t, s = stage(t); ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#0a1020'; ctx.fillRect(0, 0, W, H);
  for (let k = 0; k < 60; k++) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect((k * 97) % W, (k * 53) % H, 1.5, 1.5); }
  const blue = Math.min(1, (state.lm + 0.3) / 1.6);
  if (t < 0.01) { ctx.fillStyle = 'rgba(200,120,90,0.4)'; ctx.beginPath(); ctx.arc(cx, cy, base * 3, 0, 7); ctx.fill(); ctx.fillStyle = '#e8a060'; ctx.beginPath(); ctx.arc(cx, cy, base * 0.9, 0, 7); ctx.fill(); }
  else if (t < 0.91) { const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, base * 1.6); g.addColorStop(0, '#fff'); g.addColorStop(0.5, `rgb(${Math.round(255 - 80 * blue)},${Math.round(210 + 20 * blue)},${Math.round(140 + 115 * blue)})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, base * 1.6, 0, 7); ctx.fill(); }
  else if (t < 0.99) { const R = base * (3 + 4 * ((t - 0.91) / 0.08)) * (M() < 8 ? 1 : 1.4); const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, '#ffd0a0'); g.addColorStop(0.7, '#e05030'); g.addColorStop(1, 'rgba(120,20,10,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, Math.min(R, H * 0.42), 0, 7); ctx.fill(); }
  else { const e = end(); if (e === 'wd') { ctx.strokeStyle = 'rgba(120,220,200,0.6)'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(cx, cy, H * 0.25, 0, 7); ctx.stroke(); ctx.fillStyle = '#e8f0ff'; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, 7); ctx.fill(); } else { ctx.fillStyle = 'rgba(255,220,150,0.25)'; for (let k = 0; k < 30; k++) { const a = k * 0.7, rr = H * 0.3 * (0.6 + 0.4 * Math.sin(k)); ctx.beginPath(); ctx.arc(cx + rr * Math.cos(a), cy + rr * Math.sin(a), 6, 0, 7); ctx.fill(); } if (e === 'ns') { ctx.fillStyle = '#cde'; ctx.beginPath(); ctx.arc(cx, cy, 4, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(160,200,255,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - 40 * Math.cos(anim * 6), cy - 40 * Math.sin(anim * 6)); ctx.lineTo(cx + 40 * Math.cos(anim * 6), cy + 40 * Math.sin(anim * 6)); ctx.stroke(); } else { ctx.fillStyle = '#000'; ctx.strokeStyle = 'rgba(255,170,90,0.9)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(cx, cy, 34, 12, 0.2, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, 14, 0, 7); ctx.fill(); } } }
  // 時間の帯
  const bx = W * 0.08, bw = W * 0.84, by = H * 0.88; [[0, 0.01, '#e8a060'], [0.01, 0.91, '#ffe080'], [0.91, 0.99, '#e05030'], [0.99, 1, '#a0a0ff']].forEach(([a, b, col]) => { ctx.fillStyle = col; ctx.fillRect(bx + a * bw, by, (b - a) * bw, 12); }); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(bx + t * bw, by - 2); ctx.lineTo(bx + t * bw - 6, by - 12); ctx.lineTo(bx + t * bw + 6, by - 12); ctx.closePath(); ctx.fill();
  ctx.font = `700 14px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(hidden && t >= 0.91 ? '？' : s, cx, H * 0.1); ctx.font = `11px ${Plot.FONT}`; ctx.fillText(`生まれてから ${yrs(life() * t * 1.1)}`, cx, by + 28);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show';
  $('mR').value = state.lm; $('mV').textContent = `${fmt(M(), M() < 1 ? 2 : 1)} 倍`; $('tR').value = state.t; $('tV').textContent = `${Math.round(state.t * 100)}%`; $('mR').disabled = lesson.lock;
  $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 一生を見る';
  $('calc').innerHTML = `質量 ${fmt(M(), M() < 1 ? 2 : 1)} 倍（太陽を 1）<br>主系列星でいる時間：<b></b><br>最後のすがた：<span></span>`;
  hideable($('calc').querySelector('b'), `100 億年 × ${fmt(M(), 2)}^−2.5 ≒ ${yrs(life())}${life() > 1.38e10 ? '（宇宙の年齢 138 億年より長い）' : ''}`, hidden);
  hideable($('calc').querySelector('span'), { wd: '白色わい星（まわりに惑星状星雲）', ns: '超新星爆発のあと中性子星', bh: '超新星爆発のあとブラックホール' }[end()], hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; anim += dt; if (state.playing) { const sp = state.t < 0.01 || state.t > 0.9 ? 0.04 : 0.25; state.t = Math.min(1, state.t + dt * sp); if (state.t >= 1) state.playing = false; update(); } else if (state.t >= 0.99) draw(); requestAnimationFrame(loop); }
$('mR').addEventListener('input', (e) => { state.lm = Number(e.target.value); update(); });
$('tR').addEventListener('input', (e) => { state.t = Number(e.target.value); update(); });
$('goBtn').addEventListener('click', () => { if (state.t >= 1) state.t = 0; state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { state.t = 0; state.playing = false; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('stellar-evolution', (v, { entered }) => {
  if (entered) { const m = Number(v.mass); if (v.mass !== null && v.mass !== '' && v.mass !== undefined && Number.isFinite(m) && m > 0) state.lm = Math.log10(m); state.t = 0; state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
