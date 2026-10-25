'use strict';

/*
 * 海陸風と季節風（中2 理2-(4) 日本の気象）
 * 陸の温度は海より大きく変わる（あたたまりやすさの差 k 倍）。1 日：海 T ＝ 20 ＋ 1.5 sin(…)、陸はその変化の k 倍（14 時ごろ最高）。
 * 1 年：海 16 ± 4℃、大陸 12 ± 3k℃（大陸は 8 月ごろ最高、海は少しおくれる）。
 * あたたかい方で上昇、冷たい方で下降し、地上では冷たい方（気圧が高い）からあたたかい方（気圧が低い）へ風がふく。温度差が小さいときは「なぎ」。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 'day', t: 14, m: 8, k: 4, playing: false, revealed: false };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: -10, xmax: 10, ymin: 0, ymax: 10, pad: { l: 0, r: 0, t: 0, b: 0 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const gpl = new Plane($('graph'), { equal: false, xmin: 0, xmax: 24, ymin: 0, ymax: 40, pad: { l: 34, r: 10, t: 8, b: 22 } });

function temps(x) {
  if (state.mode === 'day') {
    const sea = 20 + 1.5 * Math.sin((2 * Math.PI * (x - 10)) / 24);
    const land = 20 + 1.5 * state.k * Math.sin((2 * Math.PI * (x - 8)) / 24);
    return { land, sea };
  }
  const sea = 16 + 4 * Math.sin((2 * Math.PI * (x - 6)) / 12);
  const land = 12 + 3 * state.k * Math.sin((2 * Math.PI * (x - 5)) / 12);
  return { land, sea };
}
const cur = () => temps(state.mode === 'day' ? state.t : state.m);
let flow = 0;
function windInfo() {
  const { land, sea } = cur(), d = land - sea;
  if (Math.abs(d) < 0.8) return { dir: 0, name: state.mode === 'day' ? 'なぎ（風がほとんどない）' : '弱い風', d };
  if (state.mode === 'day') return { dir: d > 0 ? -1 : 1, name: d > 0 ? '海風（海 → 陸）' : '陸風（陸 → 海）', d };
  return { dir: d > 0 ? -1 : 1, name: d > 0 ? '南東の季節風（太平洋 → 大陸）' : '北西の季節風（大陸 → 太平洋）', d };
}

function draw() {
  const hidden = lesson.answer !== 'show' && !state.revealed, { land, sea } = cur(), w = windInfo();
  plane.begin();
  const day = state.mode === 'day' ? state.t > 6 && state.t < 18 : true;
  plane.rect(-10, 0, 10, 10, { fill: day ? '#e3f0fb' : '#27324a' });
  // 陸（左）と海（右）
  const lc = Math.max(0, Math.min(1, (land - 5) / 30)), sc = Math.max(0, Math.min(1, (sea - 5) / 30));
  plane.rect(-10, 0, 0, 1.6, { fill: `rgb(${Math.round(120 + 110 * lc)},${Math.round(110 + 30 * lc)},${Math.round(80 - 30 * lc)})` });
  plane.rect(0, 0, 10, 1.2, { fill: `rgb(${Math.round(40 + 90 * sc)},${Math.round(110 + 20 * sc)},${Math.round(190 - 40 * sc)})` });
  plane.text(state.mode === 'day' ? '陸' : 'ユーラシア大陸', -5, 0.8, { align: 'center', size: 15, bold: true, color: '#fff', bg: 'rgba(0,0,0,0.3)' });
  plane.text(state.mode === 'day' ? '海' : '太平洋', 5, 0.6, { align: 'center', size: 15, bold: true, color: '#fff', bg: 'rgba(0,0,0,0.3)' });
  plane.text(`${fmt(land, 1)}℃`, -5, 2.3, { align: 'center', size: 15, bold: true, color: land > sea ? COLORS.red : COLORS.main });
  plane.text(`${fmt(sea, 1)}℃`, 5, 2.3, { align: 'center', size: 15, bold: true, color: sea > land ? COLORS.red : COLORS.main });
  if (state.mode === 'day') plane.text(state.t > 6 && state.t < 18 ? '☀' : '🌙', 8.8, 9, { align: 'center', size: 26, bg: false });
  if (!hidden) {
    plane.text(w.d > 0.8 ? '低' : w.d < -0.8 ? '高' : '', -5, 3.3, { align: 'center', size: 18, bold: true, color: w.d > 0 ? COLORS.red : COLORS.main });
    plane.text(w.d > 0.8 ? '高' : w.d < -0.8 ? '低' : '', 5, 3.3, { align: 'center', size: 18, bold: true, color: w.d > 0 ? COLORS.main : COLORS.red });
    if (w.dir !== 0) {
      // 循環：地上は冷たい方 → あたたかい方、上空は逆
      const s = w.dir, col = day ? COLORS.ink : '#fff', strength = Math.min(1, Math.abs(w.d) / 8);
      const lw = 2 + 4 * strength;
      plane.vector(5 * s, 2.0, -5 * s, 2.0, { color: col, width: lw, mid: 0.55 });
      plane.vector(-5 * s - 1.2 * s, 2.5, -5 * s - 1.2 * s, 7.5, { color: col, width: lw * 0.7, mid: 0.6 });
      plane.vector(-5 * s, 8, 5 * s, 8, { color: col, width: lw * 0.7, mid: 0.55 });
      plane.vector(5 * s + 1.2 * s, 7.5, 5 * s + 1.2 * s, 2.5, { color: col, width: lw * 0.7, mid: 0.6 });
      // 流れの点
      const { ctx } = plane;
      ctx.save(); ctx.fillStyle = day ? 'rgba(31,122,209,0.8)' : 'rgba(255,255,255,0.8)';
      for (let k = 0; k < 24; k++) {
        const u = ((k / 24 + flow * (0.3 + strength)) % 1) * 4; let x, y;
        if (u < 1) { x = 5 * s - 10 * s * u; y = 2; } else if (u < 2) { x = -6.2 * s; y = 2.5 + 5 * (u - 1); } else if (u < 3) { x = -5 * s + 10 * s * (u - 2); y = 8; } else { x = 6.2 * s; y = 7.5 - 5 * (u - 3); }
        ctx.beginPath(); ctx.arc(plane.X(x), plane.Y(y), 3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
    plane.text(w.name, 0, 9.2, { align: 'center', size: 16, bold: true, color: day ? COLORS.ink : '#fff', bg: day ? 'rgba(255,255,255,0.8)' : 'rgba(0,0,0,0.4)' });
  }
  sketch.draw();
  drawGraph();
}
function drawGraph() {
  const dayM = state.mode === 'day', xmax = dayM ? 24 : 12;
  gpl.setView({ xmin: dayM ? 0 : 0.5, xmax: dayM ? 24 : 12.5, ymin: dayM ? 0 : -15, ymax: dayM ? 40 : 40 });
  gpl.begin(); gpl.grid();
  const { ctx } = gpl;
  ctx.save(); ctx.font = `10px ${Plot.FONT}`; ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center';
  if (dayM) for (let h = 0; h <= 24; h += 3) ctx.fillText(`${h}時`, gpl.X(h), gpl.h - 6); else for (let m = 1; m <= 12; m++) ctx.fillText(`${m}月`, gpl.X(m), gpl.h - 6);
  ctx.textAlign = 'right'; for (let v = dayM ? 0 : -10; v <= 40; v += 10) ctx.fillText(`${v}℃`, gpl.pad.l - 4, gpl.Y(v) + 3);
  ctx.restore();
  const L = [], S = [];
  for (let x = dayM ? 0 : 0.5; x <= (dayM ? 24 : 12.5); x += 0.1) { const t = temps(x); L.push([x, t.land]); S.push([x, t.sea]); }
  gpl.poly(L, { color: '#b4471a', width: 2.5 }); gpl.poly(S, { color: COLORS.main, width: 2.5 });
  const x0 = dayM ? state.t : state.m, t0 = temps(x0);
  gpl.segment(x0, -15, x0, 40, { color: 'rgba(0,0,0,0.3)', width: 1, dash: [4, 4] });
  gpl.point(x0, t0.land, { r: 5, color: '#b4471a' }); gpl.point(x0, t0.sea, { r: 5, color: COLORS.main });
  gpl.text(dayM ? '陸' : '大陸', xmax - 0.2, temps(xmax - 0.2).land, { dy: -10, align: 'right', size: 12, bold: true, color: '#b4471a' });
  gpl.text(dayM ? '海' : '海', xmax - 0.2, temps(xmax - 0.2).sea, { dy: 12, align: 'right', size: 12, bold: true, color: COLORS.main });
}
const redraw = redrawer(draw);

function update() {
  const hidden = lesson.answer !== 'show' && !state.revealed, dayM = state.mode === 'day', w = windInfo(), { land, sea } = cur();
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  const r = $('tR');
  if (r.dataset.m !== state.mode) { r.min = dayM ? 0 : 1; r.max = dayM ? 24 : 12; r.step = dayM ? 1 : 1; r.dataset.m = state.mode; }
  r.value = dayM ? state.t : state.m;
  $('tName').textContent = dayM ? '時刻' : '月';
  $('tV').textContent = dayM ? `${Math.floor(state.t)}時${String(Math.round((state.t % 1) * 60)).padStart(2, '0')}分` : `${fmt(state.m, 1)} 月`;
  $('kR').value = state.k; $('kV').textContent = `${fmt(state.k, 1)} 倍`; $('kR').disabled = lesson.lock;
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 時間を進める';
  $('revealBtn').hidden = !hidden;
  $('gLabel').textContent = dayM ? '陸と海の温度（1 日）' : '大陸と海の温度（1 年）';
  $('calc').innerHTML = `${dayM ? '陸' : '大陸'} ${fmt(land, 1)}℃、海 ${fmt(sea, 1)}℃<br>あたたかいのは：${Math.abs(land - sea) < 0.8 ? 'ほぼ同じ' : land > sea ? (dayM ? '陸' : '大陸') : '海'}<br>地上の風：<b></b>`;
  hideable($('calc').querySelector('b'), w.name, hidden);
  redraw();
}
let last = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  flow += dt * 0.25;
  if (state.playing) { if (state.mode === 'day') state.t = (state.t + dt * 1.2) % 24; else { state.m += dt * 0.6; if (state.m > 12.99) state.m = 1; } update(); } else draw();
  requestAnimationFrame(loop);
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
$('tR').addEventListener('input', (e) => { if (state.mode === 'day') state.t = Number(e.target.value); else state.m = Number(e.target.value); update(); });
$('kR').addEventListener('input', (e) => { state.k = Number(e.target.value); update(); });
$('playBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
$('revealBtn').addEventListener('click', () => { state.revealed = true; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();
requestAnimationFrame(loop);

window.Steps.init('sea-land-breeze', (v, { entered }) => {
  if (entered) {
    if (v.mode === 'day' || v.mode === 'year') state.mode = v.mode;
    const t = Number(v.time);
    if (v.time !== null && v.time !== '' && Number.isFinite(t)) { if (state.mode === 'day') state.t = Math.max(0, Math.min(24, t)); else state.m = Math.max(1, Math.min(12, t)); }
    state.playing = false; state.revealed = false;
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
