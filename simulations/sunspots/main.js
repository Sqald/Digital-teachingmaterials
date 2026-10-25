'use strict';

/*
 * 太陽の自転と黒点（中3 理2-(6) 太陽の様子）
 * 太陽を半径 1 の球とし、黒点 i を緯度 φᵢ・経度 λᵢ に置く。自転の角速度は緯度で変わる（差動回転）：
 *   周期 T(φ) ＝ T₀ ÷ (1 − 0.19 sin²φ)（T₀：赤道での周期、約 25 日）
 * 地球から見た位置：x ＝ cos φ sin λ、y ＝ sin φ。cos λ ＞ 0 のとき見える。黒点は横に cos λ だけ縮んで見える（球形の証拠）。
 * 記録用紙は東（左）から西（右）へ動くように左右を合わせた。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const SPOTS = [[12, -60, 0.07], [-18, -35, 0.05], [8, -95, 0.06], [25, -120, 0.045], [-8, 10, 0.04]];
const state = { d: 0, P: 25, playing: false, rec: [], revealed: false };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -1.25, xmax: 1.25, ymin: -1.25, ymax: 1.25, pad: { l: 0, r: 0, t: 0, b: 0 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const rad = (d) => (d * Math.PI) / 180;
const period = (lat) => state.P / (1 - 0.19 * Math.sin(rad(lat)) ** 2);
function spotPos(s, d) { const lon = s[1] + (360 * d) / period(s[0]); const L = rad(((lon + 180) % 360 + 360) % 360 - 180); return { x: Math.cos(rad(s[0])) * Math.sin(L), y: Math.sin(rad(s[0])), c: Math.cos(L), lon: L }; }

function draw() {
  const hidden = lesson.answer !== 'show' && !state.revealed;
  plane.begin();
  const { ctx } = plane;
  // 記録用紙の円と方位
  plane.circle(0, 0, 1, { fill: '#fffbea', color: '#5b6672', width: 2 });
  for (const t of [-0.5, 0, 0.5]) { plane.segment(-Math.sqrt(1 - t * t), t, Math.sqrt(1 - t * t), t, { color: '#e6e0c8', width: 1 }); plane.segment(t, -Math.sqrt(1 - t * t), t, Math.sqrt(1 - t * t), { color: '#e6e0c8', width: 1 }); }
  plane.text('北', 0, 1.12, { align: 'center', size: 14, bold: true }); plane.text('東', -1.14, 0, { align: 'center', size: 14, bold: true }); plane.text('西', 1.14, 0, { align: 'center', size: 14, bold: true });
  // 記録した位置
  for (const r of state.rec) for (const p of r.pts) if (p.c > 0) { plane.circle(p.x, p.y, 0.02, { fill: 'rgba(31,122,209,0.6)' }); }
  for (const r of state.rec) { const p = r.pts[0]; if (p.c > 0) plane.text(`${fmt(r.d, 1)}日`, p.x, p.y, { dy: -10, align: 'center', size: 10, color: COLORS.main }); }
  if (!hidden) for (const s of SPOTS) {
    const p = spotPos(s, state.d);
    if (p.c <= 0) continue;
    ctx.save(); ctx.fillStyle = '#2b2b2b';
    ctx.beginPath(); ctx.ellipse(plane.X(p.x), plane.Y(p.y), s[2] * plane.sx * Math.max(0.08, p.c), s[2] * plane.sx * 0.9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(80,80,80,0.35)'; ctx.beginPath(); ctx.ellipse(plane.X(p.x), plane.Y(p.y), s[2] * 1.7 * plane.sx * Math.max(0.08, p.c), s[2] * 1.6 * plane.sx, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  sketch.draw();
}
const redraw = redrawer(draw);

function update() {
  const hidden = lesson.answer !== 'show' && !state.revealed;
  $('dR').value = state.d; $('pR').value = state.P; $('pR').disabled = lesson.lock;
  $('dV').textContent = `${fmt(state.d, 1)} 日目`; $('pV').textContent = `${fmt(state.P, 1)} 日`;
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 日にちを進める';
  $('revealBtn').hidden = !hidden;
  const s = SPOTS[0], p = spotPos(s, state.d), deg1 = 360 / period(s[0]);
  $('calc').innerHTML = `いちばん大きな黒点（緯度 ${s[0]}°）<br>1 日に回る角度 ＝ 360° ÷ ${fmt(period(s[0]), 1)} 日 ＝ ${fmt(deg1, 1)}°<br>今の見かけの横はば：<b></b><br>1 日に動いて見える長さ（半径を 1）：<span></span><br>${p.c <= 0 ? '<small>この黒点は今、裏側にある</small>' : ''}`;
  hideable($('calc').querySelector('b'), p.c > 0 ? `中央のときの ${fmt(p.c * 100, 0)}％` : '見えない', hidden);
  hideable($('calc').querySelector('span'), p.c > 0 ? `${fmt(Math.cos(rad(s[0])) * Math.cos(p.lon) * rad(deg1), 3)}（中央ほど大きく、ふちほど小さい）` : '－', hidden);
  redraw();
}
let last = 0;
function tick(now) { if (!state.playing) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; state.d = Math.min(27, state.d + dt * 2); if (state.d >= 27) state.playing = false; state.d = Math.round(state.d * 20) / 20; update(); requestAnimationFrame(tick); }
$('playBtn').addEventListener('click', () => { state.playing = !state.playing; if (state.playing) { if (state.d >= 27) state.d = 0; last = performance.now(); requestAnimationFrame(tick); } update(); });
$('recBtn').addEventListener('click', () => { state.rec.push({ d: state.d, pts: SPOTS.map((s) => spotPos(s, state.d)) }); update(); });
$('clearBtn').addEventListener('click', () => { state.rec = []; update(); });
$('dR').addEventListener('input', (e) => { state.d = Number(e.target.value); update(); });
$('pR').addEventListener('input', (e) => { state.P = Number(e.target.value); update(); });
$('revealBtn').addEventListener('click', () => { state.revealed = true; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('sunspots', (v, { entered }) => {
  if (entered) {
    const d = Number(v.day);
    if (v.day !== null && v.day !== '' && Number.isFinite(d)) state.d = Math.max(0, Math.min(27, d));
    if (v.record === 'auto') { state.rec = [0, 2, 4, 6].map((dd) => ({ d: dd, pts: SPOTS.map((s) => spotPos(s, dd)) })); } else if (v.record === 'clear') state.rec = [];
    state.playing = false; state.revealed = false;
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
