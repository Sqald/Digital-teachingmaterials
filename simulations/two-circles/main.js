'use strict';

/*
 * 2つの円の位置関係と共通接線（数A (3) 図形の性質）
 * O₁(0, 0) 半径 r₁、O₂(d, 0) 半径 r₂。d と r₁ ＋ r₂、|r₁ − r₂| をくらべて 5 つの位置関係。
 * 共通接線 ax ＋ by ＋ c ＝ 0（a² ＋ b² ＝ 1）は、O₁ からの符号つき距離 ±r₁、O₂ から ±r₂ の組み合わせ 4 通りを解いて求める（重なるものは 1 本にまとめる）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { r1: 3, r2: 2, d: 7, tan: true };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -6, xmax: 13, ymin: -6, ymax: 6 });
const dpl = new Plane($('dLine'), { equal: false, xmin: 0, xmax: 12, ymin: -1, ymax: 1.2, pad: { l: 14, r: 14, t: 4, b: 4 } });
const EPS = 1e-6;
const close = (a, b) => Math.abs(a - b) < 0.051;
function relation() {
  const { r1, r2, d } = state, s = r1 + r2, df = Math.abs(r1 - r2);
  if (d < EPS && close(r1, r2)) return { name: '2 つの円が重なっている', n: Infinity };
  if (d > s + 0.05) return { name: '離れている', n: 4 };
  if (close(d, s)) return { name: '外接する', n: 3 };
  if (d > df + 0.05) return { name: '2 点で交わる', n: 2 };
  if (close(d, df)) return { name: '内接する', n: 1 };
  return { name: '一方が他方の内部にある', n: 0 };
}
function tangents() {
  // O₁ からの符号つき距離 c ＝ R₁、O₂ からの符号つき距離 ad ＋ c ＝ R₂ → a ＝ (R₂ − R₁) ÷ d、b ＝ ±√(1 − a²)
  const { r1, r2, d } = state, out = [];
  if (d < 1e-9) return out;
  for (const R1 of [r1, -r1]) for (const R2 of [r2, -r2]) {
    const a = (R2 - R1) / d;
    if (Math.abs(a) > 1 + 1e-9) continue;
    const bb = Math.sqrt(Math.max(0, 1 - a * a));
    out.push({ a, b: bb, c: R1 }, { a, b: -bb, c: R1 });
  }
  return out;
}
function uniq(ls) { const res = []; for (const l of ls) { const k = l.c < 0 || (Math.abs(l.c) < 1e-9 && l.a < 0) ? { a: -l.a, b: -l.b, c: -l.c } : l; if (!res.some((m) => Math.abs(m.a - k.a) < 1e-5 && Math.abs(m.b - k.b) < 1e-5 && Math.abs(m.c - k.c) < 1e-5)) res.push(k); } return res; }
function draw() {
  const hidden = lesson.answer !== 'show', { r1, r2, d } = state;
  plane.begin(); plane.grid();
  if (state.tan && !hidden) for (const l of uniq(tangents())) {
    if (Math.abs(l.b) > 1e-9) plane.func((x) => -(l.a * x + l.c) / l.b, { color: COLORS.warm, width: 2 });
    else plane.segment(-l.c / l.a, -6, -l.c / l.a, 6, { color: COLORS.warm, width: 2 });
  }
  plane.circle(0, 0, r1, { color: COLORS.main, width: 3, fill: 'rgba(31,122,209,0.08)' });
  plane.circle(d, 0, r2, { color: COLORS.red, width: 3, fill: 'rgba(208,64,43,0.08)' });
  plane.segment(0, 0, d, 0, { color: COLORS.soft, width: 1.5, dash: [4, 4] });
  plane.point(0, 0, { r: 4, color: COLORS.main, label: 'O₁' }); plane.point(d, 0, { r: 4, color: COLORS.red, label: 'O₂' });
  // d の数直線
  dpl.begin();
  dpl.segment(0, 0, 12, 0, { color: COLORS.ink, width: 2 });
  for (let x = 0; x <= 12; x++) { dpl.segment(x, -0.1, x, 0.1, { color: COLORS.ink }); dpl.text(String(x), x, -0.5, { align: 'center', size: 10 }); }
  const s = r1 + r2, df = Math.abs(r1 - r2);
  dpl.point(df, 0, { r: 5, color: COLORS.third, label: `|r₁−r₂| ＝ ${fmt(df, 1)}`, dy: -10 });
  dpl.point(s, 0, { r: 5, color: COLORS.second, label: `r₁＋r₂ ＝ ${fmt(s, 1)}`, dy: -10 });
  dpl.point(d, 0, { r: 7, color: COLORS.warm, label: `d ＝ ${fmt(d, 1)}`, dy: 30 });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', rel = relation(), { r1, r2, d } = state;
  for (const k of ['r1', 'r2', 'd']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = fmt(state[k], 2); $(`${k}R`).disabled = lesson.lock && k !== 'd'; }
  $('dR').dataset.snap = [r1 + r2, Math.abs(r1 - r2)].map((v) => Math.round(v * 10) / 10).join(',');
  $('tanChk').checked = state.tan;
  $('calc').innerHTML = `r₁ ＋ r₂ ＝ ${fmt(r1 + r2, 2)}、|r₁ − r₂| ＝ ${fmt(Math.abs(r1 - r2), 2)}、d ＝ ${fmt(d, 2)}<br>位置関係：<b></b><br>共通接線：<span></span>`;
  hideable($('calc').querySelector('b'), rel.name, hidden);
  hideable($('calc').querySelector('span'), rel.n === Infinity ? '無数' : `${rel.n} 本`, hidden);
  redraw();
}
for (const k of ['r1', 'r2', 'd']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('tanChk').addEventListener('change', (e) => { state.tan = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('two-circles', (v, { entered }) => {
  if (entered) for (const k of ['r1', 'r2', 'd']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
