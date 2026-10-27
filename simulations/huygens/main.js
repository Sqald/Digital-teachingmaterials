'use strict';

/*
 * ホイヘンスの原理（物理 (2) 波の伝わり方）
 * 反射・屈折：境界 y ＝ 0、波は上から速さ 1 で向き d ＝ (sin θ, −cos θ)。境界の点 x に着く時刻 tₓ ＝ x sin θ（x ≧ 0）。
 *   素元波の半径：反射 (t − tₓ)、屈折 v₂(t − tₓ)。新しい波面：反射 p·(sin θ, cos θ) ＝ t、屈折 p·(sin θ₂, −cos θ₂) ＝ v₂t。
 * 回折：壁 y ＝ 0 にすき間 |x| ≦ w/2。真上から来た平面波が t ＝ 0 にすき間に着き、すき間の点から半径 t の素元波。
 *   包絡線 ＝ すき間の下のまっすぐな部分 ＋ 両はしを中心とする円弧。波面は 1 波長ごとに何本かかく。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 'reflect', t: 0.55, ang: 40, n: 0.7, w: 2, wavelet: true, playing: false };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -1, xmax: 7, ymin: -3.5, ymax: 2.5 });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const L = 6, LAM = 0.6;
function lineIn(d, c, ylo, yhi, opts) { // p·d ＝ c の直線を ylo ≦ y ≦ yhi でかく
  const pts = []; for (let x = -1; x <= 7; x += 0.02) { if (Math.abs(d[1]) < 1e-9) continue; const y = (c - d[0] * x) / d[1]; if (y >= ylo && y <= yhi) pts.push([x, y]); }
  if (Math.abs(d[1]) < 1e-9) { const x = c / d[0]; pts.push([x, ylo], [x, yhi]); }
  if (pts.length > 1) plane.poly(pts, opts);
}
function draw() {
  const hidden = lesson.answer !== 'show', th = (state.ang * Math.PI) / 180, s = Math.sin(th), c = Math.cos(th);
  if (state.mode === 'diffract') plane.setView({ xmin: -5, xmax: 5, ymin: -5.5, ymax: 2 }); else plane.setView({ xmin: -1, xmax: 7, ymin: -3.5, ymax: 2.5 });
  plane.begin();
  if (state.mode === 'reflect') {
    const T = state.t * (L * s + 2.2);
    plane.rect(-1, -3.5, 7, 0, { fill: '#c3cad2' }); plane.segment(-1, 0, 7, 0, { color: COLORS.ink, width: 3 });
    for (let k = 0; k < 4; k++) { const tk = T - k * LAM; lineIn([s, -c], tk, 0, 2.5, { color: COLORS.main, width: 2.5 }); lineIn([s, -c], tk, -3.5, 0, { color: 'rgba(31,122,209,0.25)', width: 1.5, dash: [5, 4] }); }
    if (state.wavelet) for (let x = 0; x <= L; x += 0.5) { const r = T - x * s; if (r > 0) plane.circle(x, 0, r, { color: 'rgba(226,112,58,0.55)', width: 1.2, from: 0, to: Math.PI }); }
    sketch.draw();
    if (!hidden) for (let k = 0; k < 4; k++) { const tk = T - k * LAM; if (tk > 0) lineIn([s, c], tk, 0, 2.5, { color: COLORS.red, width: 3 }); }
  } else if (state.mode === 'refract') {
    const v2 = state.n, s2 = s * v2, ok = s2 <= 1, c2 = Math.sqrt(Math.max(0, 1 - s2 * s2)), T = state.t * (L * s + 2.2);
    plane.rect(-1, -3.5, 7, 0, { fill: 'rgba(80,160,230,0.15)' }); plane.segment(-1, 0, 7, 0, { color: COLORS.ink, width: 2 });
    plane.text(`速さ v₁`, 6.8, 2.2, { align: 'right', size: 12, bold: true, bg: false }); plane.text(`速さ v₂ ＝ ${fmt(v2, 2)} v₁`, 6.8, -3.2, { align: 'right', size: 12, bold: true, bg: false });
    for (let k = 0; k < 4; k++) { const tk = T - k * LAM; lineIn([s, -c], tk, 0, 2.5, { color: COLORS.main, width: 2.5 }); }
    if (state.wavelet) for (let x = 0; x <= L; x += 0.5) { const r = v2 * (T - x * s); if (r > 0) plane.circle(x, 0, r, { color: 'rgba(226,112,58,0.55)', width: 1.2, from: Math.PI, to: 2 * Math.PI }); }
    sketch.draw();
    if (!hidden && ok) for (let k = 0; k < 4; k++) { const tk = T - k * LAM; if (tk > 0) lineIn([s2, -c2], v2 * tk, -3.5, 0, { color: COLORS.red, width: 3 }); }
  } else {
    const w = state.w * LAM, T = state.t * 5;
    plane.rect(-5, -0.15, -w / 2, 0.15, { fill: COLORS.ink }); plane.rect(w / 2, -0.15, 5, 0.15, { fill: COLORS.ink });
    for (let k = 0; k < 6; k++) { const y = -T + k * LAM; if (y > 0 && y < 2) plane.segment(-5, y, 5, y, { color: COLORS.main, width: 2.5 }); }
    const N = Math.max(2, Math.min(12, Math.round(state.w * 2) + 1));
    if (state.wavelet && T > 0) for (let i = 0; i < N; i++) { const x = -w / 2 + (w * i) / (N - 1); plane.circle(x, 0, T, { color: 'rgba(226,112,58,0.5)', width: 1.2, from: Math.PI, to: 2 * Math.PI }); }
    sketch.draw();
    if (!hidden) for (let k = 0; k < 8; k++) { const r = T - k * LAM; if (r <= 0) continue; plane.segment(-w / 2, -r, w / 2, -r, { color: COLORS.red, width: 3 }); plane.circle(-w / 2, 0, r, { color: COLORS.red, width: 3, from: Math.PI, to: 1.5 * Math.PI }); plane.circle(w / 2, 0, r, { color: COLORS.red, width: 3, from: 1.5 * Math.PI, to: 2 * Math.PI }); }
    plane.text('かげになるはずの所', -4.8, -5.2, { size: 11, color: COLORS.soft, bg: false });
  }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', th = (state.ang * Math.PI) / 180, s2 = Math.sin(th) * state.n;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('angRow').hidden = state.mode === 'diffract'; $('nRow').hidden = state.mode !== 'refract'; $('wRow').hidden = state.mode !== 'diffract';
  for (const [id, k, f] of [['tR', 't', (v) => fmt(v, 2)], ['aR', 'ang', (v) => `${fmt(v, 0)}°`], ['nR', 'n', (v) => fmt(v, 2)], ['wR', 'w', (v) => fmt(v, 1)]]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = f(state[k]); $(id).disabled = lesson.lock && id !== 'tR'; }
  $('waveletChk').checked = state.wavelet; $('playBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 進める';
  let html;
  if (state.mode === 'reflect') html = `入射角 ${fmt(state.ang, 0)}°<br>反射角：<b></b>`;
  else if (state.mode === 'refract') html = `sin θ₂ ＝ sin θ₁ × v₂/v₁ ＝ ${fmt(Math.sin(th), 3)} × ${fmt(state.n, 2)} ＝ ${fmt(s2, 3)}<br>屈折角：<b></b>`;
  else html = `すき間の幅は波長の ${fmt(state.w, 1)} 倍<br>回折のようす：<b></b>`;
  $('calc').innerHTML = html;
  hideable($('calc').querySelector('b'), state.mode === 'reflect' ? `${fmt(state.ang, 0)}°（入射角と同じ）` : state.mode === 'refract' ? (s2 <= 1 ? `${fmt((Math.asin(s2) * 180) / Math.PI, 1)}°` : '屈折波ができない（全反射）') : state.w <= 1.2 ? 'ほぼ円形に大きく広がる' : state.w <= 3 ? 'かげの部分にもかなり回りこむ' : 'まっすぐ進み、はしだけ少し回りこむ', hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.t += dt * 0.12; if (state.t > 1) state.t = 0; $('tR').value = state.t; $('tV').textContent = fmt(state.t, 2); draw(); } requestAnimationFrame(loop); }
$('playBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; sketch.clear(); update(); }));
for (const [id, k] of [['tR', 't'], ['aR', 'ang'], ['nR', 'n'], ['wR', 'w']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('waveletChk').addEventListener('change', (e) => { state.wavelet = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('huygens', (v, { entered }) => {
  if (entered) { if (['reflect', 'refract', 'diffract'].includes(v.mode)) state.mode = v.mode; for (const [k, key] of [['t', 't'], ['angle', 'ang'], ['ratio', 'n'], ['width', 'w']]) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[key] = x; } state.playing = false; if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
