'use strict';

/*
 * エルニーニョ現象（地学基礎 (3) 大気と海洋の相互作用）
 * 貿易風の強さ w（ふだん 1）で、水温躍層の深さ（西 50 ＋ 120w m、東 120 − 70w m、めやす）と海面水温（東 ＝ 30 − 6w ℃ など）を決める。
 * 雨雲は海面水温がいちばん高い所の上にかく。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { w: 1 };
const lesson = { answer: 'show', lock: false };
const thermo = (x) => { const w = state.w, west = 50 + 120 * w, east = Math.max(20, 120 - 70 * w); return west + (east - west) * x; };
const sst = (x) => { const w = state.w; return 29.5 - (7 * w) * Math.pow(x, 2.2) + (1 - w) * 0.8; };
const kind = () => (state.w < 0.6 ? 'エルニーニョ現象' : state.w > 1.4 ? 'ラニーニャ現象' : 'ふだんの状態');
const tcol = (t) => { const u = Math.max(0, Math.min(1, (t - 20) / 10)); return `rgb(${Math.round(60 + 190 * u)},${Math.round(120 + 30 * (1 - Math.abs(u - 0.5) * 2))},${Math.round(220 - 170 * u)})`; };
const cv = $('plane'), ctx = cv.getContext('2d');
let anim = 0;
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, sea = H * 0.42, x0 = W * 0.08, x1 = W * 0.92, Y = (m) => sea + (m / 250) * (H - sea - 10), X = (x) => x0 + x * (x1 - x0); ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#e6f0f8'; ctx.fillRect(0, 0, W, sea);
  // 海
  for (let i = 0; i < 100; i++) { const x = i / 100; ctx.fillStyle = hidden ? '#7ab0e0' : tcol(sst(x)); ctx.fillRect(X(x), sea, (x1 - x0) / 100 + 1, Y(thermo(x)) - sea); }
  ctx.fillStyle = '#1f4a80'; ctx.beginPath(); ctx.moveTo(x0, H); for (let i = 0; i <= 100; i++) ctx.lineTo(X(i / 100), Y(thermo(i / 100))); ctx.lineTo(x1, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('冷たい深層の水', W / 2, H - 14);
  ctx.strokeStyle = '#fff'; ctx.setLineDash([4, 3]); ctx.beginPath(); for (let i = 0; i <= 100; i++) { const xx = X(i / 100), yy = Y(thermo(i / 100)); i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.fillText('水温躍層', X(0.02), Y(thermo(0.02)) + 14);
  // 陸
  ctx.fillStyle = '#8aa060'; ctx.fillRect(0, sea - 14, x0, H - sea + 14); ctx.fillRect(x1, sea - 30, W - x1, H - sea + 30); ctx.fillStyle = '#1f2933'; ctx.font = `700 11px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('インドネシア', x0 / 2 + 4, sea - 20); ctx.fillText('ペルー', (x1 + W) / 2, sea - 36);
  // 貿易風
  const n = Math.round(state.w * 3); ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 2.5; for (let k = 0; k < n; k++) { const y = sea * (0.62 + k * 0.1), xs = W * 0.8 - ((anim * 60 + k * 40) % (W * 0.5)); ctx.beginPath(); ctx.moveTo(xs, y); ctx.lineTo(xs - 40, y); ctx.lineTo(xs - 32, y - 5); ctx.stroke(); }
  ctx.fillStyle = '#5b6672'; ctx.font = `11px ${Plot.FONT}`; ctx.fillText(state.w < 0.05 ? '貿易風がほとんどない' : '貿易風（東 → 西）', W * 0.5, sea * 0.55);
  // 雨雲
  if (!hidden) { let best = 0, bx = 0; for (let i = 0; i <= 100; i++) { const t = sst(i / 100); if (t > best) { best = t; bx = i / 100; } } const cx = X(Math.min(0.9, bx + (1 - Math.min(1, state.w)) * 0.45)); ctx.fillStyle = 'rgba(90,100,120,0.85)'; [[-30, 0, 26], [0, -10, 32], [30, 0, 24]].forEach(([dx, dy, rr]) => { ctx.beginPath(); ctx.arc(cx + dx, sea * 0.28 + dy, rr, 0, 7); ctx.fill(); }); ctx.strokeStyle = 'rgba(31,122,209,0.8)'; ctx.lineWidth = 1.5; for (let k = 0; k < 8; k++) { const x = cx - 40 + k * 11, y = sea * 0.4 + ((anim * 80 + k * 13) % (sea * 0.5)); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 8); ctx.stroke(); } ctx.fillStyle = '#1f2933'; ctx.fillText('雨がよく降る', cx, sea * 0.12); }
  // 湧昇
  if (!hidden && state.w > 0.4) { ctx.strokeStyle = 'rgba(160,210,255,0.9)'; ctx.lineWidth = 2; for (let k = 0; k < 3; k++) { const x = X(0.86 + k * 0.03), y = Y(thermo(0.9)) - ((anim * 30 + k * 10) % 40); ctx.beginPath(); ctx.moveTo(x, y + 8); ctx.lineTo(x, y); ctx.lineTo(x - 4, y + 5); ctx.stroke(); } }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show';
  $('wR').value = state.w; $('wV').textContent = `${fmt(state.w, 2)}`; $('wR').disabled = lesson.lock;
  $('calc').innerHTML = `今の状態：<b></b><br>ペルー沖の海面水温：<span></span><br>日本の天候（めやす）：<i></i>`;
  hideable($('calc').querySelector('b'), kind(), hidden);
  hideable($('calc').querySelector('span'), `約 ${fmt(sst(0.95), 1)}℃（ふだん 約 ${fmt(29.5 - 7 * Math.pow(0.95, 2.2), 1)}℃）`, hidden);
  hideable($('calc').querySelector('i'), kind() === 'エルニーニョ現象' ? '冷夏・暖冬になりやすい' : kind() === 'ラニーニャ現象' ? '猛暑・寒冬になりやすい' : 'ふだんどおり', hidden);
  redraw();
}
let last = 0;
function loop(now) { anim += Math.min(0.05, (now - last) / 1000); last = now; draw(); requestAnimationFrame(loop); }
$('wR').addEventListener('input', (e) => { state.w = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('el-nino', (v, { entered }) => {
  if (entered) { const x = Number(v.wind); if (v.wind !== null && v.wind !== '' && v.wind !== undefined && Number.isFinite(x)) state.w = x; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
