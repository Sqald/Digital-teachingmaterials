'use strict';

/*
 * 断面積から立体の体積（数Ⅲ (4) 積分法の応用）
 * 高さ 0〜4 の立体を n 枚の板（中点の断面でつくった柱）で近似し、ΣS(zₖ)Δz と ∫S(z)dz をくらべる。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const H = 4;
const circ = (r, z, k = 36) => Array.from({ length: k }, (_, i) => [r * Math.cos((2 * Math.PI * i) / k), r * Math.sin((2 * Math.PI * i) / k), z]);
const sq = (s, z, th = 0) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => [(s / 2) * (a * Math.cos(th) - b * Math.sin(th)), (s / 2) * (a * Math.sin(th) + b * Math.cos(th)), z]);
const S = {
  cone: { s: '円錐（底面の半径 2、高さ 4）', shape: (z, at) => circ(2 * (1 - z / H), at), A: (z) => Math.PI * (2 * (1 - z / H)) ** 2, As: 'π{2(1 − z/4)}²', V: (16 * Math.PI) / 3, Vs: '16π/3' },
  sphere: { s: '球（半径 2）', shape: (z, at) => circ(Math.sqrt(Math.max(0, 4 - (z - 2) ** 2)), at), A: (z) => Math.PI * (4 - (z - 2) ** 2), As: 'π{4 − (z − 2)²}', V: (32 * Math.PI) / 3, Vs: '32π/3' },
  pyramid: { s: '正四角錐（底面の 1 辺 3、高さ 4）', shape: (z, at) => sq(3 * (1 - z / H), at), A: (z) => (3 * (1 - z / H)) ** 2, As: '{3(1 − z/4)}²', V: 12, Vs: '12' },
  twist: { s: 'ねじれた四角柱（1 辺 2、高さ 4、90° ねじる）', shape: (z, at) => sq(2, at, (z / H) * (Math.PI / 2)), A: () => 4, As: '4（どの高さでも同じ）', V: 16, Vs: '16（ねじれていない四角柱と同じ）' },
};
const state = { s: 'cone', n: 8 };
const lesson = { answer: 'show', lock: false };
const view = new Solid3D.View($('plane'), { yaw: 30, pitch: 18, onChange: () => redraw() });
function draw() {
  const K = S[state.s], n = state.n, dz = H / n;
  view.begin(3.4, [0, 0, 2]);
  for (const [p, l] of [[[3, 0, 0], 'x'], [[0, 3, 0], 'y'], [[0, 0, 4.8], 'z']]) { view.line([0, 0, 0], p, { color: '#9aa5b1', width: 1.2 }); view.text(l, p, { bold: true }); }
  // もとの立体の輪郭（うすく）
  for (let k = 0; k <= 16; k++) { const z = (H * k) / 16; view.poly(K.shape(z, z), { close: true, color: 'rgba(31,122,209,0.18)', width: 1 }); }
  for (let i = 0; i < n; i++) {
    const zm = (i + 0.5) * dz, lo = K.shape(zm, i * dz), hi = K.shape(zm, (i + 1) * dz), hue = 200 + (i / n) * 120;
    const step = Math.max(1, Math.floor(lo.length / 12));
    for (let j = 0; j < lo.length; j += step) view.line(lo[j], hi[j], { color: `hsla(${hue},55%,45%,0.6)`, width: 1 });
    view.poly(lo, { close: true, color: `hsla(${hue},55%,40%,0.7)`, width: 1 });
    view.poly(hi, { close: true, fill: `hsla(${hue},65%,60%,0.35)`, color: `hsla(${hue},55%,40%,0.9)`, width: 1.5 });
  }
}
const redraw = redrawer(draw);
function update() {
  const K = S[state.s], hidden = lesson.answer !== 'show', n = state.n, dz = H / n;
  let sum = 0; for (let i = 0; i < n; i++) sum += K.A((i + 0.5) * dz) * dz;
  document.querySelectorAll('#solSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.s === state.s); b.disabled = lesson.lock && b.dataset.s !== state.s; });
  $('nR').value = n; $('nV').textContent = n;
  $('calc').innerHTML = `${K.s}<br>断面積 S(z) ＝ ${K.As}<br>板 ${n} 枚（厚さ ${fmt(dz, 3)}）の体積の和 ＝ ${fmt(sum, 5)}<br>V ＝ ∫₀⁴ S(z) dz ＝ <b></b>`;
  hideable($('calc').querySelector('b'), `${K.Vs} ＝ ${fmt(K.V, 5)}`, hidden);
  redraw();
}
document.querySelectorAll('#solSeg button').forEach((b) => b.addEventListener('click', () => { state.s = b.dataset.s; update(); }));
$('nR').addEventListener('input', (e) => { state.n = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('volume-slices', (v, { entered }) => {
  if (entered) { if (S[v.solid]) state.s = v.solid; const n = Number(v.n); if (v.n !== null && v.n !== '' && v.n !== undefined && Number.isFinite(n)) state.n = Math.max(1, Math.min(60, Math.round(n))); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
