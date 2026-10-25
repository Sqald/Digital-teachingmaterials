'use strict';

/*
 * 弧度法（数Ⅱ (4) 三角関数）
 * θ〔rad〕＝ θ〔°〕× π/180。弧の長さ l ＝ rθ、おうぎ形の面積 S ＝ ½ r²θ。
 * 「ひもをまきつける」は、半径の長さの線分を何本も弧にそってならべ、何本分かを見せる。
 */

const { Plane, hideable, COLORS, fmt, piText, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { deg: 120, r: 3, wrap: 0, sector: true };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -6, xmax: 6, ymin: -5, ymax: 5 });
const rad = () => (state.deg * Math.PI) / 180;
function radText(d) {
  const f = [[0, '0'], [30, 'π/6'], [45, 'π/4'], [60, 'π/3'], [90, 'π/2'], [120, '2π/3'], [135, '3π/4'], [150, '5π/6'], [180, 'π'], [210, '7π/6'], [225, '5π/4'], [240, '4π/3'], [270, '3π/2'], [300, '5π/3'], [315, '7π/4'], [330, '11π/6'], [360, '2π']].find(([v]) => Math.abs(v - d) < 1e-9);
  return f ? f[1] : null;
}
function draw() {
  const { r } = state, t = rad(), hidden = lesson.answer !== 'show';
  plane.begin(); plane.grid();
  plane.circle(0, 0, r, { color: '#c3cad2', width: 2 });
  if (state.sector) { const pts = [[0, 0]]; for (let a = 0; a <= t + 1e-9; a += 0.02) pts.push([r * Math.cos(a), r * Math.sin(a)]); pts.push([r * Math.cos(t), r * Math.sin(t)]); plane.poly(pts, { close: true, fill: 'rgba(31,122,209,0.12)' }); }
  plane.segment(0, 0, r, 0, { color: COLORS.ink, width: 2.5 }); plane.segment(0, 0, r * Math.cos(t), r * Math.sin(t), { color: COLORS.ink, width: 2.5 });
  const pts = []; for (let a = 0; a <= t + 1e-9; a += 0.01) pts.push([r * Math.cos(a), r * Math.sin(a)]);
  plane.poly(pts, { color: COLORS.red, width: 4 });
  // 半径の長さのひも（まきつける）
  const n = Math.min(state.wrap, t);
  for (let k = 0; k < Math.floor(n + 1e-9); k++) { const p = []; for (let a = k; a <= k + 1 + 1e-9; a += 0.02) p.push([(r + 0.25) * Math.cos(a), (r + 0.25) * Math.sin(a)]); plane.poly(p, { color: k % 2 ? COLORS.second : COLORS.warm, width: 5 }); const m = k + 0.5; plane.text(String(k + 1), (r + 0.75) * Math.cos(m), (r + 0.75) * Math.sin(m), { align: 'center', size: 13, bold: true, color: k % 2 ? COLORS.second : COLORS.warm }); }
  if (state.wrap > 0 && state.wrap < 7) { const k = Math.floor(n), rest = n - k; if (rest > 0.01) { const p = []; for (let a = k; a <= k + rest; a += 0.02) p.push([(r + 0.25) * Math.cos(a), (r + 0.25) * Math.sin(a)]); plane.poly(p, { color: COLORS.third, width: 5 }); } }
  // 1 ラジアンの角
  plane.text(`${fmt(state.deg, 1)}°`, 0.8 * Math.cos(t / 2), 0.8 * Math.sin(t / 2), { align: 'center', size: 13, bold: true, color: COLORS.ink });
  plane.text(hidden ? '弧 ？' : `弧 ${fmt(r * t, 3)}`, (r + 1.2) * Math.cos(t / 2), (r + 1.2) * Math.sin(t / 2), { align: 'center', size: 14, bold: true, color: COLORS.red });
  plane.text(`r ＝ ${fmt(r, 1)}`, r / 2, 0, { dy: 14, align: 'center', size: 13 });
}
const redraw = redrawer(draw);
function update() {
  const { r } = state, t = rad(), hidden = lesson.answer !== 'show', exact = radText(state.deg);
  $('tR').value = state.deg; $('rR').value = r; $('tV').textContent = `${fmt(state.deg, 1)}°`; $('rV').textContent = fmt(r, 1);
  $('tR').disabled = $('rR').disabled = lesson.lock;
  $('sectorChk').checked = state.sector;
  $('calc').innerHTML = `${fmt(state.deg, 1)}° ＝ ${fmt(state.deg, 1)} × π/180 ＝ <b></b> ラジアン<br>弧の長さ ＝ rθ ＝ ${fmt(r, 1)} × ${fmt(t, 4)} ＝ <span></span>（半径 ${fmt(t, 3)} 本分）<br>おうぎ形の面積 ＝ ½ r²θ ＝ <i></i>`;
  hideable($('calc').querySelector('b'), exact ? `${exact}（≈ ${fmt(t, 4)}）` : fmt(t, 4), hidden);
  hideable($('calc').querySelector('span'), fmt(r * t, 4), hidden);
  hideable($('calc').querySelector('i'), fmt(0.5 * r * r * t, 4), hidden);
  redraw();
}
let raf = 0, last = 0;
function tick(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; state.wrap += dt * 0.8; draw(); if (state.wrap < rad()) raf = requestAnimationFrame(tick); else { state.wrap = rad(); draw(); } }
$('wrapBtn').addEventListener('click', () => { cancelAnimationFrame(raf); state.wrap = 0; last = performance.now(); raf = requestAnimationFrame(tick); });
$('tR').addEventListener('input', (e) => { state.deg = Number(e.target.value); state.wrap = 0; update(); });
$('rR').addEventListener('input', (e) => { state.r = Number(e.target.value); update(); });
$('sectorChk').addEventListener('change', (e) => { state.sector = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('radian', (v, { entered }) => {
  if (entered) { const d = Number(v.deg); if (v.deg !== null && v.deg !== '' && Number.isFinite(d)) state.deg = Math.max(0, Math.min(360, d)); state.wrap = 0; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
