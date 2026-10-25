'use strict';

/*
 * 第2次導関数と曲線の凹凸（数Ⅲ (3) 微分法の応用）
 * f′ と f″ の零点を数値的に求め（二分法）、増減・凹凸の表をつくる。区間を下に凸（青）・上に凸（赤）でぬり分ける。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const FN = {
  cubic: { s: 'x³ − 3x', f: (x) => x ** 3 - 3 * x, d: (x) => 3 * x * x - 3, dd: (x) => 6 * x, x: [-2.5, 2.5], y: [-4, 4] },
  quart: { s: 'x⁴ − 4x³', f: (x) => x ** 4 - 4 * x ** 3, d: (x) => 4 * x ** 3 - 12 * x * x, dd: (x) => 12 * x * x - 24 * x, x: [-1.5, 4.5], y: [-32, 12] },
  xexp: { s: 'x e⁻ˣ', f: (x) => x * Math.exp(-x), d: (x) => (1 - x) * Math.exp(-x), dd: (x) => (x - 2) * Math.exp(-x), x: [-1, 6], y: [-1, 0.6] },
  gauss: { s: 'e^(−x²/2)', f: (x) => Math.exp(-x * x / 2), d: (x) => -x * Math.exp(-x * x / 2), dd: (x) => (x * x - 1) * Math.exp(-x * x / 2), x: [-3.5, 3.5], y: [-0.3, 1.3] },
  sin: { s: 'sin x（0 ≦ x ≦ 2π）', f: Math.sin, d: Math.cos, dd: (x) => -Math.sin(x), x: [0, 6.2832], y: [-1.5, 1.5] },
};
const state = { f: 'cubic', x: -1.5 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: -2.5, xmax: 2.5, ymin: -4, ymax: 4 });
function zeros(g, a, b) {
  const out = [], N = 600;
  let px = a, pv = g(a);
  if (Math.abs(pv) < 1e-12) out.push(a);
  for (let i = 1; i <= N; i++) {
    const x = a + ((b - a) * i) / N, v = g(x);
    if (Math.abs(v) < 1e-12) { if (!out.length || Math.abs(out[out.length - 1] - x) > 1e-6) out.push(x); }
    else if (pv * v < 0 && Math.abs(pv) > 1e-12) { let lo = px, hi = x; for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (g(lo) * g(m) <= 0) hi = m; else lo = m; } out.push((lo + hi) / 2); }
    px = x; pv = v;
  }
  return out.filter((z) => z > a + 1e-9 && z < b - 1e-9);
}
function table(F) {
  const [a, b] = F.x, zd = zeros(F.d, a, b), zdd = zeros(F.dd, a, b);
  const pts = [...zd.map((x) => ({ x, t: 'd' })), ...zdd.map((x) => ({ x, t: 'dd' }))].sort((p, q) => p.x - q.x);
  const merged = []; for (const p of pts) { const last = merged[merged.length - 1]; if (last && Math.abs(last.x - p.x) < 1e-6) last.t += p.t; else merged.push({ ...p }); }
  return merged;
}
const sg = (v) => (Math.abs(v) < 1e-9 ? '0' : v > 0 ? '＋' : '−');
const shape = (d, dd) => (d > 0 ? (dd > 0 ? '↗（下に凸）' : '↗（上に凸）') : (dd > 0 ? '↘（下に凸）' : '↘（上に凸）'));
function draw() {
  const F = FN[state.f], hidden = lesson.answer !== 'show', x = state.x;
  plane.setView({ xmin: F.x[0], xmax: F.x[1], ymin: F.y[0], ymax: F.y[1] });
  plane.begin(); plane.grid(); plane.axes();
  if (!hidden) {
    const T = table(F), cuts = [F.x[0], ...T.filter((p) => p.t.includes('dd')).map((p) => p.x), F.x[1]];
    for (let i = 0; i + 1 < cuts.length; i++) { const mid = (cuts[i] + cuts[i + 1]) / 2, up = F.dd(mid) > 0; plane.rect(cuts[i], F.y[0], cuts[i + 1], F.y[1], { fill: up ? 'rgba(31,122,209,0.08)' : 'rgba(208,64,43,0.08)' }); plane.text(up ? '下に凸' : '上に凸', mid, F.y[1], { dy: 14, align: 'center', size: 12, bold: true, color: up ? COLORS.main : COLORS.red, bg: false }); }
    T.forEach((p) => { if (p.t.includes('dd')) plane.point(p.x, F.f(p.x), { r: 5, color: COLORS.second, label: '変曲点' }); if (p.t.includes('d') && !p.t.startsWith('dd') || p.t === 'ddd' || p.t === 'dd d') plane.point(p.x, F.f(p.x), { r: 5, color: COLORS.ink }); });
  }
  plane.func(F.f, { color: COLORS.ink, width: 3 });
  const y = F.f(x), m = F.d(x), up = F.dd(x) > 0;
  plane.func((t) => y + m * (t - x), { color: up ? COLORS.main : COLORS.red, width: 2 });
  plane.point(x, y, { r: 6, color: COLORS.warm });
}
const redraw = redrawer(draw);
function update() {
  const F = FN[state.f], hidden = lesson.answer !== 'show', x = state.x;
  document.querySelectorAll('#fnSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.f === state.f); b.disabled = lesson.lock && b.dataset.f !== state.f; });
  const r = $('xR'); r.min = F.x[0]; r.max = F.x[1]; r.value = x; $('xV').textContent = fmt(x, 2);
  $('calc').innerHTML = `f(x) ＝ ${F.s}<br>f′(${fmt(x, 2)}) ＝ ${fmt(F.d(x), 3)}（接線の傾き）<br>f″(${fmt(x, 2)}) ＝ ${fmt(F.dd(x), 3)}<br>この点では：<b></b>`;
  hideable($('calc').querySelector('b'), Math.abs(F.dd(x)) < 1e-6 ? '変曲点の候補' : F.dd(x) > 0 ? '傾きが増えている → 下に凸' : '傾きが減っている → 上に凸', hidden);
  // 増減・凹凸の表
  const T = table(F), cols = [];
  let prev = F.x[0];
  for (const p of [...T, { x: F.x[1], end: true }]) { const mid = (prev + p.x) / 2; cols.push({ x: '', d: sg(F.d(mid)), dd: sg(F.dd(mid)), f: shape(F.d(mid), F.dd(mid)) }); if (!p.end) cols.push({ x: fmt(p.x, 3), d: sg(F.d(p.x)), dd: sg(F.dd(p.x)), f: fmt(F.f(p.x), 3) + (p.t.includes('dd') ? '（変曲点）' : F.d(p.x - 1e-4) * F.d(p.x + 1e-4) < 0 ? (F.dd(p.x) < 0 ? '（極大）' : '（極小）') : '') }); prev = p.x; }
  const row = (h, k) => `<tr><th>${h}</th>${cols.map((c) => `<td>${c[k]}</td>`).join('')}</tr>`;
  $('tblWrap').innerHTML = hidden ? '<p class="stage-note">増減・凹凸の表は、答えを見せると出ます。</p>' : `<table class="tbl">${row('x', 'x')}${row('f′(x)', 'd')}${row('f″(x)', 'dd')}${row('f(x)', 'f')}</table>`;
  redraw();
}
let raf = 0;
function tick() { const F = FN[state.f]; state.x += (F.x[1] - F.x[0]) / 300; if (state.x >= F.x[1]) { state.x = F.x[1]; update(); return; } update(); raf = requestAnimationFrame(tick); }
$('playBtn').addEventListener('click', () => { cancelAnimationFrame(raf); state.x = FN[state.f].x[0]; raf = requestAnimationFrame(tick); });
document.querySelectorAll('#fnSeg button').forEach((b) => b.addEventListener('click', () => { cancelAnimationFrame(raf); state.f = b.dataset.f; state.x = FN[state.f].x[0] + 0.3; update(); }));
$('xR').addEventListener('input', (e) => { state.x = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('concavity', (v, { entered }) => {
  if (entered && FN[v.fn]) { cancelAnimationFrame(raf); state.f = v.fn; state.x = FN[state.f].x[0] + 0.3; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
