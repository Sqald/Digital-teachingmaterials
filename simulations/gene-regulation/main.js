'use strict';

/*
 * 遺伝子の発現調節（生物 (1) 遺伝子の発現）
 * 転写がオンなら酵素の量 E は dE/dt ＝ 1 − 0.15E、オフなら dE/dt ＝ −0.15E（分解・うすまり）でかわる（めやす）。
 * オン ⇔（ラクトースあり または 調節遺伝子こわれ または オペレーターこわれ）。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { lac: false, mR: false, mO: false, t: 0, E: 0, hist: [[0, 0]], playing: false, pol: 0 };
const lesson = { answer: 'show', lock: false };
const on = () => state.lac || state.mR || state.mO;
const plane = new Plane($('graph'), { equal: false, xmin: 0, xmax: 30, ymin: 0, ymax: 7.5, pad: { l: 30, r: 10, t: 8, b: 22 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const cv = $('plane'), ctx = cv.getContext('2d');
let anim = 0;
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, y = H * 0.55; ctx.clearRect(0, 0, W, H);
  const seg = [['調節遺伝子', 0.03, 0.17, '#9aa5b1'], ['プロモーター', 0.22, 0.34, '#c8a640'], ['オペレーター', 0.34, 0.44, '#e2703a'], ['酵素の遺伝子（lacZ・Y・A）', 0.46, 0.97, '#2f9a4a']];
  seg.forEach(([n, a, b, col]) => { ctx.fillStyle = col; ctx.fillRect(W * a, y - 10, W * (b - a), 20); ctx.fillStyle = '#1f2933'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(n, W * (a + b) / 2, y + 34); });
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(W * 0.02, y - 10); ctx.lineTo(W * 0.98, y - 10); ctx.moveTo(W * 0.02, y + 10); ctx.lineTo(W * 0.98, y + 10); ctx.stroke();
  if (state.mO) { ctx.strokeStyle = COLORS.red; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(W * 0.35, y - 14); ctx.lineTo(W * 0.43, y + 14); ctx.moveTo(W * 0.43, y - 14); ctx.lineTo(W * 0.35, y + 14); ctx.stroke(); }
  // リプレッサー
  const bound = !state.lac && !state.mR && !state.mO;
  if (!state.mR) { const rx = bound ? W * 0.39 : W * 0.3, ry = bound ? y - 30 : y - 80; ctx.fillStyle = '#9a4ab0'; ctx.beginPath(); ctx.moveTo(rx - 22, ry + 16); ctx.lineTo(rx - 22, ry - 10); ctx.quadraticCurveTo(rx, ry - 24, rx + 22, ry - 10); ctx.lineTo(rx + 22, ry + 16); ctx.lineTo(rx + 8, ry + 16); ctx.lineTo(rx + 8, ry + 4); ctx.lineTo(rx - 8, ry + 4); ctx.lineTo(rx - 8, ry + 16); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `700 9px ${Plot.FONT}`; ctx.fillText('リプレッサー', rx, ry - 2); if (state.lac) { ctx.fillStyle = '#e8b830'; ctx.beginPath(); ctx.arc(rx + 22, ry - 12, 7, 0, 7); ctx.fill(); } }
  else { ctx.fillStyle = '#c9b0d4'; ctx.font = `11px ${Plot.FONT}`; ctx.fillText('（はたらくリプレッサーができない）', W * 0.3, y - 80); }
  if (state.lac) { ctx.fillStyle = '#e8b830'; for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.arc(W * (0.55 + k * 0.07), H * 0.12 + Math.sin(anim * 2 + k) * 6, 6, 0, 7); ctx.fill(); } ctx.fillStyle = '#1f2933'; ctx.fillText('ラクトース', W * 0.72, H * 0.06); }
  // RNA ポリメラーゼ
  const px = on() && !(hidden && false) ? W * (0.28 + 0.68 * state.pol) : W * 0.28; ctx.fillStyle = '#1f7ad1'; ctx.beginPath(); ctx.ellipse(px, y + 2, 20, 16, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `700 9px ${Plot.FONT}`; ctx.fillText('RNA', px, y - 1); ctx.fillText('ポリメラーゼ', px, y + 9);
  if (on() && state.pol > 0.25) { ctx.strokeStyle = '#d0402b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(W * 0.46, y - 18); for (let x = W * 0.46; x < px - 18; x += 6) ctx.lineTo(x, y - 22 - Math.sin(x / 9) * 4 - (x - W * 0.46) * 0.08); ctx.stroke(); ctx.fillStyle = '#d0402b'; ctx.font = `11px ${Plot.FONT}`; ctx.fillText('mRNA', W * 0.55, y - 46); }
  if (!on()) { ctx.fillStyle = COLORS.red; ctx.font = `700 12px ${Plot.FONT}`; ctx.fillText('リプレッサーがじゃまで進めない', W * 0.28, y + 60); }
  // グラフ
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => `${v}`, yFormat: (v) => fmt(v, 0) }); plane.text('時間 →', 29.5, 0.5, { size: 10, color: '#5b6672', align: 'right' });
  sketch.draw();
  if (!hidden) plane.poly(state.hist, { color: COLORS.second, width: 2.5 });
  plane.point(state.t, hidden ? 0 : state.E, { r: 5, color: COLORS.warm });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show';
  $('lacChk').checked = state.lac; $('mutR').checked = state.mR; $('mutO').checked = state.mO; $('mutR').disabled = $('mutO').disabled = lesson.lock;
  $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 時間を進める';
  $('calc').innerHTML = `ラクトース：${state.lac ? 'あり' : 'なし'}${state.mR ? '、調節遺伝子こわれ' : ''}${state.mO ? '、オペレーターこわれ' : ''}<br>酵素の遺伝子の転写：<b></b><br>わけ：<span></span>`;
  hideable($('calc').querySelector('b'), on() ? 'おこる（酵素がつくられる）' : 'おこらない', hidden);
  hideable($('calc').querySelector('span'), state.mR ? 'リプレッサーができないので、オペレーターはいつもあいている（ラクトースがなくても発現）' : state.mO ? 'リプレッサーがオペレーターに結合できない（いつも発現）' : state.lac ? 'ラクトースがリプレッサーに結合し、リプレッサーがオペレーターからはなれた' : 'リプレッサーがオペレーターに結合して、RNA ポリメラーゼの転写をじゃましている', hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; anim += dt; if (state.playing && state.t < 30) { const h = dt * 2; state.E += (on() ? 1 - 0.15 * state.E : -0.15 * state.E) * h; state.t = Math.min(30, state.t + h); state.hist.push([state.t, state.E]); if (on()) state.pol = (state.pol + dt * 0.5) % 1; if (state.t >= 30) state.playing = false; update(); } else draw(); requestAnimationFrame(loop); }
$('lacChk').addEventListener('change', (e) => { state.lac = e.target.checked; update(); });
$('mutR').addEventListener('change', (e) => { state.mR = e.target.checked; update(); });
$('mutO').addEventListener('change', (e) => { state.mO = e.target.checked; update(); });
$('goBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { state.t = 0; state.E = 0; state.hist = [[0, 0]]; state.playing = false; state.pol = 0; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('gene-regulation', (v, { entered }) => {
  if (entered) { if (v.lactose !== undefined) state.lac = !!v.lactose; if (v.repressorBroken !== undefined) state.mR = !!v.repressorBroken; if (v.operatorBroken !== undefined) state.mO = !!v.operatorBroken; state.t = 0; state.E = 0; state.hist = [[0, 0]]; state.playing = false; if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
