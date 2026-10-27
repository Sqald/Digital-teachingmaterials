'use strict';

/*
 * 石油の分留（化学 (4) 有機化合物）
 * 塔の高さ h（0 下〜1 上）の温度 T ＝ 360 − 340h ℃（めやす）。成分の沸点の範囲・炭素数・使われ方はおよその値。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const FR = [
  ['石油ガス（LPG）', -40, 30, 'C₁〜C₄', '家庭用・タクシーの燃料', '#9ad0ff'],
  ['ナフサ（粗製ガソリン）', 30, 180, 'C₅〜C₁₀', 'ガソリン・プラスチックの原料', '#ffe08a'],
  ['灯油', 170, 250, 'C₉〜C₁₅', 'ストーブ・ジェット燃料', '#ffc56b'],
  ['軽油', 240, 350, 'C₁₄〜C₂₀', 'ディーゼルエンジン（トラック）', '#e8a050'],
  ['重油・残油', 350, 600, 'C₂₀ 以上', '船の燃料・アスファルト', '#7a5a3a'],
];
const T = (h) => 360 - 340 * h;
const state = { h: 0.55, playing: false, t: 0, parts: [] };
const lesson = { answer: 'show', lock: false };
const frAt = (temp) => FR.find((f) => temp >= f[1] && temp < f[2]) || (temp < 30 ? FR[0] : FR[4]);
const cv = $('plane'), ctx = cv.getContext('2d');
let geo = null;
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, tx = W * 0.35, tw = W * 0.18, top = H * 0.06, bot = H * 0.88, Y = (h) => bot - h * (bot - top);
  geo = { tx, tw, top, bot, Y };
  ctx.clearRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, bot, 0, top); g.addColorStop(0, 'rgba(208,64,43,0.35)'); g.addColorStop(1, 'rgba(31,122,209,0.25)'); ctx.fillStyle = g; ctx.fillRect(tx, top, tw, bot - top);
  ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 3; ctx.strokeRect(tx, top, tw, bot - top);
  // 加熱炉
  ctx.fillStyle = '#5b6672'; ctx.fillRect(W * 0.08, bot - 40, W * 0.14, 40); ctx.fillStyle = '#e2703a'; ctx.beginPath(); ctx.moveTo(W * 0.11, bot); ctx.quadraticCurveTo(W * 0.15, bot - 30, W * 0.19, bot); ctx.fill();
  ctx.fillStyle = '#1f2933'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('原油を加熱', W * 0.15, bot + 14);
  ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(W * 0.22, bot - 20); ctx.lineTo(tx, bot - 20); ctx.stroke();
  // 段と取り出し口
  FR.forEach((f, i) => {
    const hmid = (360 - (f[1] + Math.min(f[2], 400)) / 2) / 340, h = Math.max(0.03, Math.min(0.97, i === 4 ? 0.02 : hmid)), y = Y(h);
    ctx.strokeStyle = '#9aa5b1'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(tx, y); ctx.lineTo(tx + tw, y); ctx.stroke();
    ctx.strokeStyle = f[5]; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(tx + tw, y); ctx.lineTo(tx + tw + W * 0.08, y); ctx.stroke();
    ctx.fillStyle = '#1f2933'; ctx.textAlign = 'left'; ctx.font = `700 12px ${Plot.FONT}`; ctx.fillText(hidden ? '？' : f[0], tx + tw + W * 0.09, y + 4);
    ctx.fillStyle = '#e2703a'; ctx.beginPath(); ctx.arc(tx + tw / 2, y, 5, 0, 7); ctx.fill();
  });
  // 温度目もり
  ctx.fillStyle = '#5b6672'; ctx.font = `10px ${Plot.FONT}`; ctx.textAlign = 'right';
  for (const temp of [20, 100, 200, 300, 360]) { const y = Y((360 - temp) / 340); ctx.fillText(`${temp}℃`, tx - 6, y + 3); }
  // 上がる気体
  for (const p of state.parts) { ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(tx + tw * p.x, Y(p.h), 3, 0, 7); ctx.fill(); }
  // 選んだ高さ
  const ys = Y(state.h); ctx.strokeStyle = COLORS.red; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(tx - 30, ys); ctx.lineTo(tx + tw, ys); ctx.stroke(); ctx.setLineDash([]);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', temp = T(state.h), f = frAt(temp);
  $('hR').value = state.h; $('hV').textContent = `${fmt(temp, 0)}℃`; $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 原油を加熱する';
  $('calc').innerHTML = `この高さの温度：約 ${fmt(temp, 0)}℃<br>ここでとり出される成分：<b></b><br>沸点の範囲・炭素の数：<span></span><br>使われ方：<i></i>`;
  hideable($('calc').querySelector('b'), f[0], hidden);
  hideable($('calc').querySelector('span'), `${f[1]}〜${f[2] > 400 ? '' : f[2]}℃、${f[3]}`, hidden);
  hideable($('calc').querySelector('i'), f[4], hidden);
  redraw();
}
let last = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (state.playing) { if (state.parts.length < 160) for (let k = 0; k < 3; k++) { const f = FR[Math.floor(Math.random() * 5)], bp = f[1] + Math.random() * (Math.min(f[2], 420) - f[1]); state.parts.push({ x: 0.1 + Math.random() * 0.8, h: 0.05, stop: Math.max(0.02, Math.min(0.98, (360 - bp) / 340)), c: f[5] }); } state.parts.forEach((p) => { p.h = Math.min(p.stop, p.h + dt * 0.25); }); state.parts = state.parts.filter((p) => p.h < p.stop || Math.random() > 0.02); draw(); }
  requestAnimationFrame(loop);
}
$('goBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
$('hR').addEventListener('input', (e) => { state.h = Number(e.target.value); update(); });
cv.addEventListener('click', (e) => { if (!geo) return; const r = cv.getBoundingClientRect(), y = e.clientY - r.top; state.h = Math.max(0, Math.min(1, (geo.bot - y) / (geo.bot - geo.top))); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('fractional-distillation', (v, { entered }) => {
  if (entered) { const x = Number(v.h); if (v.h !== null && v.h !== '' && v.h !== undefined && Number.isFinite(x)) state.h = x; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
