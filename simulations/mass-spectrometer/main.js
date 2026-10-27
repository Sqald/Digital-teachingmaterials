'use strict';

/*
 * 質量分析器とサイクロトロン（物理 (3) 電磁気）
 * 1 価のイオン（q ＝ e）。r ＝ √(2mV/q) / B。質量は u ＝ 1.6605 × 10⁻²⁷ kg を単位として整数（同位体の質量数）とした。
 * サイクロトロン：k 回すき間を通ったあとの半径 rₖ ＝ √(2m k qV)/(qB)。半径 0.5 m に達するまでかく。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const U = 1.6605e-27, E = 1.602e-19;
const IONS = { ne: [['²⁰Ne⁺', 20, '#d0402b'], ['²²Ne⁺', 22, '#1f7ad1']], c: [['¹²C⁺', 12, '#d0402b'], ['¹³C⁺', 13, '#1f7ad1']], h: [['¹H⁺', 1, '#d0402b'], ['²H⁺', 2, '#1f7ad1']], cl: [['³⁵Cl⁺', 35, '#d0402b'], ['³⁷Cl⁺', 37, '#1f7ad1']] };
const state = { mode: 'ms', ion: 'ne', V: 1000, B: 0.2, t: -1 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -2, xmax: 22, ymin: -4, ymax: 14 });
const radius = (A) => Math.sqrt((2 * A * U * state.V) / E) / state.B; // m
function draw() {
  const hidden = lesson.answer !== 'show', L = IONS[state.ion];
  if (state.mode === 'ms') {
    const rs = L.map(([, A]) => radius(A)), sc = 18 / (2 * Math.max(...rs)) ; // 画面の単位 / m（大きい方が x ＝ 18 に着くように）
    plane.setView({ xmin: -2, xmax: 22, ymin: -4, ymax: 14 }); plane.begin();
    plane.rect(0, 0, 21, 13, { fill: 'rgba(31,122,209,0.06)' });
    for (let x = 1; x < 21; x += 1.6) for (let y = 1; y < 13; y += 1.6) plane.circle(x, y, 0.08, { fill: 'rgba(31,122,209,0.35)' });
    plane.text('磁場（紙面から手前向き）', 20.8, 12.6, { align: 'right', size: 11, color: COLORS.main, bg: false });
    plane.rect(-0.6, -3.5, -0.3, -0.4, { fill: '#d0402b' }); plane.rect(0.3, -3.5, 0.6, -0.4, { fill: '#1f7ad1' }); plane.text(`加速 ${state.V} V`, 0, -3.8, { align: 'center', size: 11, bg: false, dy: 12 });
    plane.rect(0.5, -0.2, 21, 0, { fill: COLORS.ink }); plane.text('検出板', 21, -0.4, { align: 'right', size: 11, bg: false, dy: 12 });
    L.forEach(([name, A, col], i) => {
      const R = rs[i] * sc, prog = state.t < 0 ? (hidden ? 0 : 1) : Math.min(1, state.t / 2);
      const pts = [[0, -3], [0, 0]]; for (let k = 0; k <= 60 * prog; k++) { const a = (Math.PI * k) / 60; pts.push([R - R * Math.cos(a), R * Math.sin(a)]); }
      plane.poly(pts, { color: col, width: 2.5 });
      if (prog >= 1 && !hidden) { plane.point(2 * R, 0, { r: 6, color: col }); plane.text(name, 2 * R, 0, { dy: 20, align: 'center', size: 12, bold: true, color: col, bg: false }); }
      if (prog > 0 && prog < 1) { const a = Math.PI * prog; plane.point(R - R * Math.cos(a), R * Math.sin(a), { r: 5, color: col }); }
    });
  } else {
    const [name, A] = L[0], m = A * U, rmax = 0.5, Vd = state.V, rk = (k) => Math.sqrt(2 * m * k * E * Vd) / (E * state.B);
    let K = 0; while (rk(K + 1) < rmax && K < 400) K++;
    const sc = 10 / rmax; plane.setView({ xmin: -12, xmax: 12, ymin: -10, ymax: 10 }); plane.begin();
    plane.circle(0, 0, 10.4, { fill: 'rgba(31,122,209,0.06)' });
    plane.poly(Array.from({ length: 61 }, (_, k) => [-0.4 - 10 * Math.sin((Math.PI * k) / 60), 10 * Math.cos((Math.PI * k) / 60)]), { color: '#5b6672', width: 3 });
    plane.poly(Array.from({ length: 61 }, (_, k) => [0.4 + 10 * Math.sin((Math.PI * k) / 60), 10 * Math.cos((Math.PI * k) / 60)]), { color: '#5b6672', width: 3 });
    plane.text('D', -6, 0, { align: 'center', size: 18, bold: true, color: '#5b6672', bg: false }); plane.text('D', 6, 0, { align: 'center', size: 18, bold: true, color: '#5b6672', bg: false });
    const shown = state.t < 0 ? (hidden ? 0 : K) : Math.min(K, Math.floor(state.t * 6));
    let cx = 0; const pts = [[0, 0]];
    for (let k = 1; k <= shown; k++) { const r = rk(k) * sc, dir = k % 2 ? 1 : -1, c = [dir > 0 ? 0.4 : -0.4, 0]; for (let j = 0; j <= 20; j++) { const a = (Math.PI * j) / 20; pts.push([c[0] + dir * r * Math.sin(a), (dir > 0 ? -1 : 1) * r * Math.cos(a) * -1]); } void cx; }
    if (pts.length > 1) plane.poly(pts, { color: COLORS.warm, width: 1.5 });
    plane.text(`${name}：すき間を ${shown} 回通過`, 11.5, -9.5, { align: 'right', size: 12, bold: true, bg: false });
  }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', L = IONS[state.ion];
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  document.querySelectorAll('#ionSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.i === state.ion); b.disabled = lesson.lock && b.dataset.i !== state.ion; });
  for (const [id, k, f] of [['vR', 'V', (x) => `${x} V`], ['bR', 'B', (x) => `${fmt(x, 3)} T`]]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = f(state[k]); $(id).disabled = lesson.lock; }
  if (state.mode === 'ms') {
    const r = L.map(([, A]) => radius(A));
    $('calc').innerHTML = `${L.map(([n, A], i) => `${n}：v ＝ √(2qV/m) ＝ ${fmt(Math.sqrt((2 * E * state.V) / (A * U)) / 1000, 1)} km/s`).join('<br>')}<br>着く位置（入口から 2r）：<b></b><br>2 つの間かく：<span></span>`;
    hideable($('calc').querySelector('b'), L.map(([n], i) => `${n} ${fmt(2 * r[i] * 100, 2)} cm`).join('、'), hidden);
    hideable($('calc').querySelector('span'), `${fmt(2 * Math.abs(r[1] - r[0]) * 100, 2)} cm（質量の平方根に比例して半径が変わる）`, hidden);
  } else {
    const [n, A] = L[0], m = A * U, T = (2 * Math.PI * m) / (E * state.B), Emax = (E * E * state.B ** 2 * 0.5 ** 2) / (2 * m);
    $('calc').innerHTML = `${n}（半径 0.5 m の装置）<br>周期 T ＝ 2πm/(qB) ＝ <b></b><br>電圧を切りかえる周波数 ＝ 1/T ＝ <span></span><br>とり出すときの運動エネルギー ＝ q²B²R²/(2m) ＝ <i></i>`;
    hideable($('calc').querySelector('b'), `${T.toExponential(3)} s（速さによらない）`, hidden);
    hideable($('calc').querySelector('span'), `${fmt(1 / T / 1e6, 3)} MHz`, hidden);
    hideable($('calc').querySelector('i'), `${(Emax / E / 1e6).toPrecision(3)} MeV`, hidden);
  }
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.t >= 0 && state.t < 40) { state.t += dt; draw(); } requestAnimationFrame(loop); }
$('goBtn').addEventListener('click', () => { state.t = 0; update(); });
$('resetBtn').addEventListener('click', () => { state.t = -1; update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.t = -1; update(); }));
document.querySelectorAll('#ionSeg button').forEach((b) => b.addEventListener('click', () => { state.ion = b.dataset.i; state.t = -1; update(); }));
for (const [id, k] of [['vR', 'V'], ['bR', 'B']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.t = -1; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('mass-spectrometer', (v, { entered }) => {
  if (entered) { if (v.mode === 'ms' || v.mode === 'cyc') state.mode = v.mode; if (IONS[v.ion]) state.ion = v.ion; for (const k of ['V', 'B']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } state.t = -1; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
