'use strict';

/*
 * 絶対値と方程式・不等式（数Ⅰ (1) 数と式）
 * |px ＋ q| ＝ k（k ＞ 0）：px ＋ q ＝ ±k → x ＝ (±k − q) ÷ p。不等式は x₁ ＝ (−k − q)/p、x₂ ＝ (k − q)/p の間か外。
 * 数直線では |x − a|（a ＝ −q/p、p ＝ 1 のとき）が x と a の距離になることを見せる。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { p: 1, q: -2, k: 3, rel: 'lt', x: 4.5 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: -8, xmax: 8, ymin: -2, ymax: 9 });
const nl = new Plane($('lineC'), { equal: false, xmin: -8, xmax: 8, ymin: -1, ymax: 1.4, pad: { l: 10, r: 10, t: 4, b: 4 } });
draggable(nl, [{ get: () => ({ x: state.x, y: 0 }), set: (x) => { state.x = Math.max(-8, Math.min(8, Math.round(x * 2) / 2)); update(); } }], () => {});
const cf = (v) => (v === 1 ? '' : v === -1 ? '−' : fmt(v, 1));
const REL = { eq: '＝', lt: '＜', le: '≦', gt: '＞', ge: '≧' };
const f = (x) => Math.abs(state.p * x + state.q);
function solve() {
  const { p, q, k, rel } = state;
  if (p === 0) { const v = Math.abs(q); const ok = { eq: v === k, lt: v < k, le: v <= k, gt: v > k, ge: v >= k }[rel]; return { text: ok ? 'すべての実数' : '解なし', set: ok ? [[-Infinity, Infinity]] : [], pts: [] }; }
  if (k < 0) { const ok = rel === 'gt' || rel === 'ge'; return { text: ok ? 'すべての実数（|A| ≧ 0 ＞ k）' : '解なし（|A| は負にならない）', set: ok ? [[-Infinity, Infinity]] : [], pts: [] }; }
  const a = (-k - q) / p, b = (k - q) / p, x1 = Math.min(a, b), x2 = Math.max(a, b);
  if (k === 0) { const x0 = -q / p; return { eq: `x ＝ ${fmt(x0, 3)}`, text: { eq: `x ＝ ${fmt(x0, 3)}`, lt: '解なし', le: `x ＝ ${fmt(x0, 3)}`, gt: `x ≠ ${fmt(x0, 3)} のすべての実数`, ge: 'すべての実数' }[rel], set: rel === 'gt' || rel === 'ge' ? [[-Infinity, Infinity]] : [], pts: [x0], open: rel === 'gt' }; }
  const t = { eq: `x ＝ ${fmt(x1, 3)}, ${fmt(x2, 3)}`, lt: `${fmt(x1, 3)} ＜ x ＜ ${fmt(x2, 3)}`, le: `${fmt(x1, 3)} ≦ x ≦ ${fmt(x2, 3)}`, gt: `x ＜ ${fmt(x1, 3)}、${fmt(x2, 3)} ＜ x`, ge: `x ≦ ${fmt(x1, 3)}、${fmt(x2, 3)} ≦ x` }[rel];
  const set = { eq: [], lt: [[x1, x2]], le: [[x1, x2]], gt: [[-Infinity, x1], [x2, Infinity]], ge: [[-Infinity, x1], [x2, Infinity]] }[rel];
  return { text: t, set, pts: [x1, x2], open: rel === 'lt' || rel === 'gt', x1, x2 };
}
function draw() {
  const hidden = lesson.answer !== 'show', s = solve();
  plane.begin(); plane.grid(); plane.axes();
  plane.func((x) => state.p * x + state.q, { color: 'rgba(31,122,209,0.3)', width: 1.5, dash: [5, 4] });
  plane.func(f, { color: COLORS.main, width: 3 });
  plane.func(() => state.k, { color: COLORS.red, width: 2.5 });
  plane.text(`y ＝ |${cf(state.p)}x ${state.q >= 0 ? '＋' : '−'} ${fmt(Math.abs(state.q), 1)}|`, 7.8, f(7.8), { dy: -12, align: 'right', size: 13, bold: true, color: COLORS.main });
  plane.text(`y ＝ ${fmt(state.k, 1)}`, -7.8, state.k, { dy: -10, size: 13, bold: true, color: COLORS.red });
  if (!hidden) {
    for (const [a, b] of s.set) plane.segment(Math.max(-8, a), 0, Math.min(8, b), 0, { color: COLORS.warm, width: 7 });
    for (const x of s.pts) { plane.segment(x, 0, x, f(x), { color: COLORS.soft, width: 1, dash: [3, 3] }); plane.point(x, 0, { r: 6, color: COLORS.warm, hollow: !!s.open && state.rel !== 'eq' }); plane.point(x, f(x), { r: 4, color: COLORS.red }); }
  }
  // 数直線
  nl.begin();
  nl.segment(-8, 0, 8, 0, { color: COLORS.ink, width: 2 });
  for (let x = -8; x <= 8; x++) { nl.segment(x, -0.1, x, 0.1, { color: COLORS.ink, width: 1.2 }); if (x % 2 === 0) nl.text(String(x).replace('-', '−'), x, -0.45, { align: 'center', size: 11 }); }
  const a = state.p !== 0 ? -state.q / state.p : 0;
  nl.point(a, 0, { r: 6, color: COLORS.main, label: `a ＝ ${fmt(a, 2)}`, dy: -14 });
  nl.segment(a, 0.55, state.x, 0.55, { color: COLORS.warm, width: 3 });
  nl.text(`|x − a| ＝ ${fmt(Math.abs(state.x - a), 2)}`, (a + state.x) / 2, 0.55, { dy: -12, align: 'center', size: 13, bold: true, color: COLORS.warm });
  nl.point(state.x, 0, { r: 7, color: COLORS.warm, label: `x ＝ ${fmt(state.x, 1)}`, dy: 30 });
}
const redraw = redrawer(draw);

function update() {
  const hidden = lesson.answer !== 'show', s = solve(), { p, q, k } = state;
  document.querySelectorAll('#relSeg button').forEach((b) => b.classList.toggle('active', b.dataset.r === state.rel));
  for (const key of ['p', 'q', 'k']) { $(`${key}R`).value = state[key]; $(`${key}V`).textContent = fmt(state[key], 2); $(`${key}R`).disabled = lesson.lock; }
  const eq = `|${cf(p)}x ${q >= 0 ? '＋' : '−'} ${fmt(Math.abs(q), 1)}| ${REL[state.rel]} ${fmt(k, 1)}`;
  let steps = '';
  if (p !== 0 && k > 0) {
    const inner = `${cf(p)}x ${q >= 0 ? '＋' : '−'} ${fmt(Math.abs(q), 1)}`;
    steps = { eq: `${inner} ＝ ±${fmt(k, 1)}`, lt: `−${fmt(k, 1)} ＜ ${inner} ＜ ${fmt(k, 1)}`, le: `−${fmt(k, 1)} ≦ ${inner} ≦ ${fmt(k, 1)}`, gt: `${inner} ＜ −${fmt(k, 1)} または ${inner} ＞ ${fmt(k, 1)}`, ge: `${inner} ≦ −${fmt(k, 1)} または ${inner} ≧ ${fmt(k, 1)}` }[state.rel];
    if (p < 0) steps += '<br><small>（p ＜ 0 なので、p でわると不等号の向きが変わる）</small>';
  }
  $('calc').innerHTML = `${eq}<br>${steps ? `${steps}<br>` : ''}解：<b></b>`;
  hideable($('calc').querySelector('b'), s.text, hidden);
  redraw();
}
document.querySelectorAll('#relSeg button').forEach((b) => b.addEventListener('click', () => { state.rel = b.dataset.r; update(); }));
for (const k of ['p', 'q', 'k']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('absolute-value', (v, { entered }) => {
  if (entered) {
    for (const k of ['p', 'q', 'k']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; }
    if (REL[v.rel]) state.rel = v.rel;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
