'use strict';

/*
 * 二次方程式の解の配置（数Ⅰ (3) 二次関数）
 * f(x) ＝ x² ＋ Bx ＋ C（下に凸）。軸 x ＝ −B/2、判別式 D ＝ B² − 4C。
 * 条件：ともに k より大きい ⇔ D ≧ 0 かつ 軸 ＞ k かつ f(k) ＞ 0、ともに k より小さい ⇔ D ≧ 0 かつ 軸 ＜ k かつ f(k) ＞ 0、
 *       k が間 ⇔ f(k) ＜ 0、ともに (p, q) の中 ⇔ D ≧ 0 かつ p ＜ 軸 ＜ q かつ f(p) ＞ 0 かつ f(q) ＞ 0（重解も 2 つの解と数える）。
 * 文字 a をふくむ式 x² − 2ax ＋ a ＋ 2 では、a を細かく動かして条件をみたす a の範囲を数直線に示す。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 'param', cond: 'gt', a: 2.5, b: -3, c: 1, k: 1, p: -1, q: 3 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: -5, xmax: 7, ymin: -6, ymax: 10 });
const apl = new Plane($('aLine'), { equal: false, xmin: -5, xmax: 5, ymin: -1, ymax: 1, pad: { l: 12, r: 12, t: 6, b: 6 } });
const coefs = (a = state.a) => (state.mode === 'param' ? { B: -2 * a, C: a + 2 } : { B: state.b, C: state.c });
function check(a) {
  const { B, C } = coefs(a), f = (x) => x * x + B * x + C, D = B * B - 4 * C, ax = -B / 2, { k, p, q } = state;
  const items = [];
  if (state.cond === 'gt') items.push(['D ≧ 0', D >= -1e-9, `D ＝ ${fmt(D, 2)}`], [`軸 ＞ ${fmt(k, 1)}`, ax > k, `軸 x ＝ ${fmt(ax, 2)}`], [`f(${fmt(k, 1)}) ＞ 0`, f(k) > 0, `f(${fmt(k, 1)}) ＝ ${fmt(f(k), 2)}`]);
  if (state.cond === 'lt') items.push(['D ≧ 0', D >= -1e-9, `D ＝ ${fmt(D, 2)}`], [`軸 ＜ ${fmt(k, 1)}`, ax < k, `軸 x ＝ ${fmt(ax, 2)}`], [`f(${fmt(k, 1)}) ＞ 0`, f(k) > 0, `f(${fmt(k, 1)}) ＝ ${fmt(f(k), 2)}`]);
  if (state.cond === 'sep') items.push([`f(${fmt(k, 1)}) ＜ 0`, f(k) < 0, `f(${fmt(k, 1)}) ＝ ${fmt(f(k), 2)}`]);
  if (state.cond === 'in') items.push(['D ≧ 0', D >= -1e-9, `D ＝ ${fmt(D, 2)}`], [`${fmt(p, 1)} ＜ 軸 ＜ ${fmt(q, 1)}`, p < ax && ax < q, `軸 x ＝ ${fmt(ax, 2)}`], [`f(${fmt(p, 1)}) ＞ 0`, f(p) > 0, `f(${fmt(p, 1)}) ＝ ${fmt(f(p), 2)}`], [`f(${fmt(q, 1)}) ＞ 0`, f(q) > 0, `f(${fmt(q, 1)}) ＝ ${fmt(f(q), 2)}`]);
  return { items, ok: items.every((i) => i[1]), f, D, ax, B, C };
}
function aRanges() {
  const out = []; let start = null;
  for (let i = 0; i <= 1000; i++) { const a = -5 + i * 0.01, ok = check(a).ok; if (ok && start === null) start = a; if (!ok && start !== null) { out.push([start, a - 0.01]); start = null; } }
  if (start !== null) out.push([start, 5]);
  return out;
}
// はしを細かく求め、きりのよい値にして、ふくむ（≦）かどうかも調べる
function edge(inside, outside) {
  let a = inside, b = outside;
  for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (check(m).ok) a = m; else b = m; }
  const r = Math.round(a * 100) / 100;
  return { v: r, closed: check(r).ok };
}
function rangeText() {
  const parts = aRanges().map(([lo, hi]) => {
    const L = lo <= -5 + 1e-9 ? null : edge(lo, lo - 0.01), H = hi >= 5 - 1e-9 ? null : edge(hi, hi + 0.01);
    if (L && H && Math.abs(L.v - H.v) < 1e-9) return `a ＝ ${fmt(L.v, 2)}`;
    const left = L ? `${fmt(L.v, 2)} ${L.closed ? '≦' : '＜'} ` : '', right = H ? ` ${H.closed ? '≦' : '＜'} ${fmt(H.v, 2)}` : '';
    if (!L && !H) return 'すべての a（−5〜5 の範囲で）';
    return `${left}a${right}`;
  });
  return parts.join('、') || 'なし';
}
function draw() {
  const hidden = lesson.answer !== 'show', r = check(state.a);
  plane.begin(); plane.grid(); plane.axes();
  plane.func(r.f, { color: COLORS.main, width: 3 });
  plane.segment(r.ax, -6, r.ax, 10, { color: COLORS.third, width: 1.5, dash: [5, 4] });
  plane.text(`軸 x ＝ ${fmt(r.ax, 2)}`, r.ax, 9.4, { align: 'center', size: 12, color: COLORS.third });
  if (state.cond === 'in') { plane.rect(state.p, -6, state.q, 10, { fill: 'rgba(35,136,91,0.08)' }); for (const x of [state.p, state.q]) { plane.segment(x, -6, x, 10, { color: COLORS.second, width: 2 }); plane.point(x, r.f(x), { r: 5, color: r.f(x) > 0 ? COLORS.second : COLORS.red }); } }
  else { plane.segment(state.k, -6, state.k, 10, { color: COLORS.second, width: 2 }); plane.point(state.k, r.f(state.k), { r: 5, color: COLORS.warm }); plane.text(`k ＝ ${fmt(state.k, 1)}`, state.k, -5.6, { dx: 4, size: 12, bold: true, color: COLORS.second }); }
  if (!hidden && r.D >= 0) for (const x of [(-r.B - Math.sqrt(r.D)) / 2, (-r.B + Math.sqrt(r.D)) / 2]) plane.point(x, 0, { r: 6, color: COLORS.red });
  // a の範囲
  const wrap = state.mode === 'param';
  if (wrap) {
    apl.begin();
    apl.segment(-5, 0, 5, 0, { color: COLORS.ink, width: 2 });
    for (let x = -5; x <= 5; x++) { apl.segment(x, -0.12, x, 0.12, { color: COLORS.ink }); apl.text(String(x).replace('-', '−'), x, -0.55, { align: 'center', size: 11 }); }
    if (!hidden) for (const [lo, hi] of aRanges()) { apl.segment(lo, 0.3, hi, 0.3, { color: COLORS.warm, width: 6 }); }
    apl.point(state.a, 0, { r: 6, color: r.ok ? COLORS.second : COLORS.red });
  }
}
const redraw = redrawer(draw);

function update() {
  const hidden = lesson.answer !== 'show', r = check(state.a);
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  document.querySelectorAll('#condSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.c === state.cond); b.disabled = lesson.lock && b.dataset.c !== state.cond; });
  $('aRow').hidden = state.mode !== 'param'; $('bRow').hidden = $('cRow').hidden = state.mode !== 'free';
  $('kRow').hidden = state.cond === 'in'; $('pRow').hidden = $('qRow').hidden = state.cond !== 'in';
  $('aWrap').hidden = state.mode !== 'param';
  for (const k of ['a', 'b', 'c', 'k', 'p', 'q']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = fmt(state[k], 2); }
  for (const k of ['k', 'p', 'q']) $(`${k}R`).disabled = lesson.lock;
  const eq = `f(x) ＝ x² ${r.B >= 0 ? '＋' : '−'} ${fmt(Math.abs(r.B), 2)}x ${r.C >= 0 ? '＋' : '−'} ${fmt(Math.abs(r.C), 2)}`;
  const roots = r.D >= 0 ? `x ＝ ${fmt((-r.B - Math.sqrt(r.D)) / 2, 3)}, ${fmt((-r.B + Math.sqrt(r.D)) / 2, 3)}` : '実数の解はない';
  $('calc').innerHTML = `${eq}<br>${r.items.map(([t, ok, v]) => `${t}：${v} → <span class="${ok ? 'ok' : 'ng'}">${ok ? '○' : '×'}</span>`).join('<br>')}<br>解：<b></b><br>条件を<span id="okS"></span>${state.mode === 'param' ? '<br>a の範囲：<i></i>' : ''}`;
  hideable($('calc').querySelector('b'), roots, hidden);
  hideable($('okS'), r.ok ? 'みたす' : 'みたさない', hidden);
  if (state.mode === 'param') hideable($('calc').querySelector('i'), rangeText(), hidden);
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
document.querySelectorAll('#condSeg button').forEach((b) => b.addEventListener('click', () => { state.cond = b.dataset.c; update(); }));
for (const k of ['a', 'b', 'c', 'k', 'p', 'q']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('root-location', (v, { entered }) => {
  if (entered) {
    if (v.mode === 'param' || v.mode === 'free') state.mode = v.mode;
    if (['gt', 'lt', 'sep', 'in'].includes(v.cond)) state.cond = v.cond;
    for (const k of ['a', 'k']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; }
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
