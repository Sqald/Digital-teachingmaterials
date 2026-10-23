'use strict';

/*
 * 不等式の表す領域（数学Ⅱ (2) 図形と方程式）
 * 連立1次不等式の表す領域を図示し、px ＋ qy ＝ k とおいて直線を平行に動かし、
 * 領域と共有点をもつ k の最大・最小を求める（線形計画法）。最大・最小は領域の頂点でとる。
 * 不等式は [p, q, c, 'le' | 'ge', 表示（省略可）] で p x ＋ q y ≦ c（≧ c）を表す。
 */

const { Plane, hideable, COLORS, fmt, fracText, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const SETS = {
  factory: {
    name: '工場で2つの製品をつくる',
    story: '製品 A を x 個、B を y 個つくる。材料は A に 1 kg、B に 2 kg 使い、8 kg まで。作業時間は A に 3 時間、B に 1 時間かかり、9 時間まで。利益 px ＋ qy（万円）を最大にするには？',
    ineqs: [[1, 0, 0, 'ge'], [0, 1, 0, 'ge'], [1, 2, 8, 'le'], [3, 1, 9, 'le']],
    p: 1, q: 1,
  },
  simple: {
    name: '4つの不等式（基本）',
    story: 'x ≧ 0、y ≧ 0、x ＋ y ≦ 4、x ＋ 3y ≦ 6 をみたすとき、px ＋ qy の最大値と最小値は？',
    ineqs: [[1, 0, 0, 'ge'], [0, 1, 0, 'ge'], [1, 1, 4, 'le'], [1, 3, 6, 'le']],
    p: 2, q: 1,
  },
  triangle: {
    name: '三角形の領域',
    story: 'y ≧ 0、y ≦ 2x、x ＋ 2y ≦ 10 をみたすとき、px ＋ qy の最大値と最小値は？',
    ineqs: [[0, 1, 0, 'ge'], [-2, 1, 0, 'le', '<i>y</i> ≦ 2<i>x</i>'], [1, 2, 10, 'le']],
    p: 1, q: -1,
  },
  open: {
    name: '栄養をとる（領域が閉じていない）',
    story: '食品 X を x 袋、Y を y 袋とる。栄養素 1 は X に 2、Y に 1 ふくまれ 8 以上、栄養素 2 は X に 1、Y に 3 ふくまれ 9 以上ほしい。値段 px ＋ qy を最小にするには？',
    ineqs: [[1, 0, 0, 'ge'], [0, 1, 0, 'ge'], [2, 1, 8, 'ge'], [1, 3, 9, 'ge']],
    p: 2, q: 3,
  },
};
const LCOL = [COLORS.soft, COLORS.soft, COLORS.second, COLORS.third, COLORS.warm];

const state = { set: 'factory', show: [true, true, true, true], region: true, p: 1, q: 1, k: 0 };
const lesson = { answer: 'show' };
const VIEW = { xmin: -1, xmax: 11, ymin: -1, ymax: 9 };
const plane = new Plane($('plane'), { ...VIEW });

const S = () => SETS[state.set];
// p x ＋ q y ≦ c の形に
const norm = ([p, q, c, op]) => (op === 'ge' ? [-p, -q, -c] : [p, q, c]);

function clip(poly, [p, q, c]) {
  const out = [];
  const inside = (v) => p * v.x + q * v.y <= c + 1e-9;
  for (let i = 0; i < poly.length; i++) {
    const A = poly[i], B = poly[(i + 1) % poly.length];
    const ia = inside(A), ib = inside(B);
    if (ia) out.push(A);
    if (ia !== ib) {
      const fa = p * A.x + q * A.y - c, fb = p * B.x + q * B.y - c;
      const t = fa / (fa - fb);
      out.push({ x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t });
    }
  }
  return out;
}
const BIG = 1000;
const box = (b) => [{ x: -b, y: -b }, { x: b, y: -b }, { x: b, y: b }, { x: -b, y: b }];
function region(idx) {
  let poly = box(BIG);
  for (const i of idx) poly = clip(poly, norm(S().ineqs[i]));
  return poly;
}
// 領域の頂点（大きな箱のふちは除く）
function vertices() {
  const poly = region(S().ineqs.map((_, i) => i));
  const vs = [];
  for (const v of poly) {
    if (Math.abs(v.x) > BIG - 1 || Math.abs(v.y) > BIG - 1) continue;
    if (!vs.some((w) => Math.hypot(w.x - v.x, w.y - v.y) < 1e-6)) vs.push({ x: Math.round(v.x * 1e6) / 1e6, y: Math.round(v.y * 1e6) / 1e6 });
  }
  return { poly, vs, open: poly.some((v) => Math.abs(v.x) > BIG - 1 || Math.abs(v.y) > BIG - 1) };
}
const val = (v) => state.p * v.x + state.q * v.y;
function extremes() {
  const { poly, vs } = vertices();
  let max = -Infinity, min = Infinity;
  for (const v of poly) { max = Math.max(max, val(v)); min = Math.min(min, val(v)); }
  const vmax = Math.max(...vs.map(val)), vmin = Math.min(...vs.map(val));
  return { max: Math.abs(max - vmax) < 1e-6 ? vmax : null, min: Math.abs(min - vmin) < 1e-6 ? vmin : null, vs, poly };
}

function ineqText([p, q, c, op, text]) {
  if (text) return text;
  const term = (a, s, first) => {
    if (!a) return '';
    const sign = a < 0 ? '−' : first ? '' : ' ＋ ';
    const mag = Math.abs(a) === 1 ? '' : Math.abs(a);
    return `${first ? sign : a < 0 ? ' − ' : sign}${mag}<i>${s}</i>`;
  };
  const lhs = term(p, 'x', true) + term(q, 'y', !p);
  return `${lhs} ${op === 'le' ? '≦' : '≧'} ${c < 0 ? '−' : ''}${Math.abs(c)}`;
}

function draw() {
  plane.begin();
  plane.grid();
  const set = S();
  // 1つずつの不等式の領域（うすく）
  set.ineqs.forEach((ineq, i) => {
    if (!state.show[i] || state.region) return;
    plane.poly(clip(box(BIG), norm(ineq)).map((v) => [v.x, v.y]), { close: true, fill: 'rgba(31,122,209,0.08)', clip: true });
  });
  const shownIdx = set.ineqs.map((_, i) => i).filter((i) => state.show[i]);
  if (state.region && shownIdx.length) {
    plane.poly(region(shownIdx).map((v) => [v.x, v.y]), { close: true, fill: 'rgba(31,122,209,0.22)', clip: true });
  }
  plane.axes();
  set.ineqs.forEach(([p, q, c], i) => {
    if (!state.show[i]) return;
    const col = LCOL[i % LCOL.length];
    if (Math.abs(q) < 1e-12) plane.segment(c / p, plane.r.ymin, c / p, plane.r.ymax, { color: col, width: 2.5 });
    else plane.func((x) => (c - p * x) / q, { color: col, width: 2.5 });
  });
  // px ＋ qy ＝ k
  const { p, q, k } = state;
  if (p || q) {
    const on = k >= (extremes().min ?? -Infinity) - 1e-9 && k <= (extremes().max ?? Infinity) + 1e-9;
    const col = on ? COLORS.red : COLORS.warm;
    if (Math.abs(q) < 1e-12) plane.segment(k / p, plane.r.ymin, k / p, plane.r.ymax, { color: col, width: 3, dash: [8, 5] });
    else plane.func((x) => (k - p * x) / q, { color: col, width: 3, dash: [8, 5] });
  }
  if (state.region && shownIdx.length === set.ineqs.length) {
    const e = extremes();
    for (const v of e.vs) {
      const best = lesson.answer === 'show' && (Math.abs(val(v) - e.max) < 1e-9 || Math.abs(val(v) - e.min) < 1e-9);
      plane.point(v.x, v.y, { r: best ? 7 : 5, color: best ? COLORS.red : COLORS.main, ring: '#fff', label: `(${fracText(v.x, 12)}, ${fracText(v.y, 12)})`, labelColor: best ? COLORS.red : COLORS.ink, dx: 8, dy: -6 });
    }
  }
}
const redraw = redrawer(draw);

function kRange() {
  const cs = [[VIEW.xmin, VIEW.ymin], [VIEW.xmax, VIEW.ymin], [VIEW.xmax, VIEW.ymax], [VIEW.xmin, VIEW.ymax]].map(([x, y]) => val({ x, y }));
  return [Math.floor(Math.min(...cs)), Math.ceil(Math.max(...cs))];
}

function buildSliders() {
  $('sliders').innerHTML = '';
  for (const [k, lo, hi, st] of [['p', -3, 3, 1], ['q', -3, 3, 1], ['k', -30, 30, 0.5]]) {
    const row = document.createElement('div');
    row.className = 'slider';
    row.dataset.k = k;
    row.innerHTML = `<span class="name">${k}</span><input type="range" min="${lo}" max="${hi}" step="${st}" aria-label="${k}"><span class="val"></span>`;
    row.querySelector('input').addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
    $('sliders').append(row);
  }
}

function update() {
  const set = S();
  $('setSel').value = state.set;
  $('story').textContent = set.story;
  const [lo, hi] = kRange();
  state.k = Math.max(lo, Math.min(hi, state.k));
  for (const row of $('sliders').querySelectorAll('.slider')) {
    const k = row.dataset.k;
    const inp = row.querySelector('input');
    if (k === 'k') { inp.min = lo; inp.max = hi; }
    inp.value = state[k];
    inp.disabled = k !== 'k' && !!lesson.lock;
    row.querySelector('.val').textContent = fmt(state[k], 1);
  }
  // 不等式のチェック
  if ($('ineqs').childElementCount !== set.ineqs.length) {
    $('ineqs').innerHTML = set.ineqs.map((q, i) => `<label><input type="checkbox" data-i="${i}"><i style="background:${LCOL[i % LCOL.length]}"></i><span>${ineqText(q)}</span></label>`).join('');
    $('ineqs').querySelectorAll('input').forEach((c) => c.addEventListener('change', () => { state.show[Number(c.dataset.i)] = c.checked; update(); }));
  }
  $('ineqs').querySelectorAll('input').forEach((c) => { c.checked = !!state.show[Number(c.dataset.i)]; });
  $('regionChk').checked = state.region;
  const term = (a, s, first) => (!a ? '' : `${a < 0 ? (first ? '−' : ' − ') : first ? '' : ' ＋ '}${Math.abs(a) === 1 ? '' : Math.abs(a)}<i>${s}</i>`);
  const lhs = term(state.p, 'x', true) + term(state.q, 'y', !state.p) || '0';
  $('objEq').innerHTML = `${lhs} ＝ k`;
  const e = extremes();
  const touch = state.k >= (e.min ?? -Infinity) - 1e-9 && state.k <= (e.max ?? Infinity) + 1e-9;
  $('kOut').innerHTML = `k ＝ ${fmt(state.k, 1)}：${touch ? '<span style="color:#d0402b;font-weight:700">直線が領域を通っている</span>' : '直線が領域を通っていない'}`;
  const hidden = lesson.answer !== 'show';
  $('vt').innerHTML = `<tr><th>頂点</th>${e.vs.map((v) => `<td>(${fracText(v.x, 12)}, ${fracText(v.y, 12)})</td>`).join('')}</tr><tr><th>${lhs}</th>${e.vs.map(() => '<td></td>').join('')}</tr>`;
  [...$('vt').rows[1].cells].slice(1).forEach((td, i) => hideable(td, fracText(val(e.vs[i]), 12), hidden));
  const at = (x) => e.vs.filter((v) => Math.abs(val(v) - x) < 1e-9).map((v) => `x ＝ ${fracText(v.x, 12)}, y ＝ ${fracText(v.y, 12)}`).join('、');
  $('result').innerHTML = '最大値：<b></b><br>最小値：<b></b>';
  const bs = $('result').querySelectorAll('b');
  hideable(bs[0], e.max === null ? 'なし（いくらでも大きくなる）' : `${fracText(e.max, 12)}（${at(e.max)} のとき）`, hidden);
  hideable(bs[1], e.min === null ? 'なし（いくらでも小さくなる）' : `${fracText(e.min, 12)}（${at(e.min)} のとき）`, hidden);
  redraw();
}

// ---------- 操作 ----------
for (const [id, d] of Object.entries(SETS)) {
  const o = document.createElement('option');
  o.value = id;
  o.textContent = d.name;
  $('setSel').append(o);
}
function loadSet(id) {
  state.set = id;
  state.p = SETS[id].p; state.q = SETS[id].q;
  state.show = SETS[id].ineqs.map(() => true);
  state.k = 0;
  $('ineqs').innerHTML = '';
}
$('setSel').addEventListener('change', (e) => { loadSet(e.target.value); update(); });
$('regionChk').addEventListener('change', (e) => { state.region = e.target.checked; update(); });
buildSliders();
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('linear-programming', (v, { entered }) => {
  if (entered) {
    if (v.set && SETS[v.set]) loadSet(v.set);
    const n = Number(v.shown);
    if (v.shown !== null && v.shown !== '' && Number.isFinite(n)) state.show = S().ineqs.map((_, i) => i < n);
    state.region = v.region !== false;
    state.k = Number.isFinite(Number(v.k)) && v.k !== null && v.k !== '' ? Number(v.k) : 0;
  }
  lesson.lock = !!v.lock;
  $('setSel').disabled = !!v.lock;
  lesson.answer = v.answer;
  update();
});
