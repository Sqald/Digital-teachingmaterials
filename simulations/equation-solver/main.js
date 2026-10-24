'use strict';

/*
 * 方程式・連立方程式の計算機（中1 一次方程式・中2 連立方程式・中3 二次方程式・計算ツール）
 * 係数を無段階で変えると、解を分数・根号の正確な形で求め、解き方（移項・加減法・解の公式）を順に見せる。
 * グラフでは、一次方程式は2本の直線の交点の x 座標、連立方程式は2直線の交点、二次方程式は放物線と x 軸の交点が解になる。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

// ---------- 分数 ----------
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
function F(n, d = 1) {
  if (d < 0) { n = -n; d = -d; }
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
}
function toF(x) {
  for (let k = 0; k <= 6; k++) {
    const d = 10 ** k, n = Math.round(x * d);
    if (Math.abs(x * d - n) < 1e-7) return F(n, d);
  }
  return F(Math.round(x * 1e6), 1e6);
}
const add = (a, b) => F(a.n * b.d + b.n * a.d, a.d * b.d);
const sub = (a, b) => F(a.n * b.d - b.n * a.d, a.d * b.d);
const mul = (a, b) => F(a.n * b.n, a.d * b.d);
const div = (a, b) => F(a.n * b.d, a.d * b.n);
const val = (a) => a.n / a.d;
const isZero = (a) => a.n === 0;
function fs(a) { // 分数の文字
  const s = a.n < 0 ? '−' : '';
  return a.d === 1 ? `${s}${Math.abs(a.n)}` : `${s}${Math.abs(a.n)}/${a.d}`;
}
function fh(a) { // 分数の HTML
  const s = a.n < 0 ? '−' : '';
  return a.d === 1 ? `${s}${Math.abs(a.n)}` : `${s}<span class="frac"><span>${Math.abs(a.n)}</span><span>${a.d}</span></span>`;
}
// 項：係数と文字（はじめの項なら ＋ をつけない、1 は省く）
function term(c, v, first) {
  if (isZero(c)) return '';
  const neg = c.n < 0, a = F(Math.abs(c.n), c.d);
  const num = v && a.n === 1 && a.d === 1 ? '' : fh(a);
  const sign = neg ? (first ? '−' : ' − ') : (first ? '' : ' ＋ ');
  return `${sign}${num}${v ? `<i>${v}</i>` : ''}`;
}
function side(terms) {
  let out = '', first = true;
  for (const [c, v] of terms) { const t = term(c, v, first); if (t) { out += t; first = false; } }
  return out || '0';
}
// √n を k√m に
function sqrtSimp(n) {
  let k = 1, m = n;
  for (let f = 2; f * f <= m; f++) while (m % (f * f) === 0) { m /= f * f; k *= f; }
  return { k, m };
}

const TYPES = {
  lin: { keys: ['a', 'b', 'c', 'd'], names: ['a', 'b', 'c', 'd'], help: 'ax ＋ b ＝ cx ＋ d' },
  sim: { keys: ['a', 'b', 'c', 'd', 'e', 'f'], names: ['a', 'b', 'c', 'd', 'e', 'f'], help: 'ax ＋ by ＝ c、dx ＋ ey ＝ f' },
  quad: { keys: ['a', 'b', 'c'], names: ['a', 'b', 'c'], help: 'ax² ＋ bx ＋ c ＝ 0' },
};
const DEF = { lin: { a: 3, b: 2, c: 1, d: 8 }, sim: { a: 2, b: 3, c: 12, d: 1, e: -1, f: 1 }, quad: { a: 1, b: -5, c: 6 } };
const state = { type: 'lin', k: { lin: { ...DEF.lin }, sim: { ...DEF.sim }, quad: { ...DEF.quad } } };
const lesson = { answer: 'show', steps: 'show', graph: 'show', typeLock: false, coefLock: false };

// ---------- 解く ----------
function solve() {
  const k = state.k[state.type];
  const c = Object.fromEntries(Object.entries(k).map(([key, v]) => [key, toF(v)]));
  const steps = [];
  if (state.type === 'lin') {
    const eq = `${side([[c.a, 'x'], [c.b, '']])} ＝ ${side([[c.c, 'x'], [c.d, '']])}`;
    const A = sub(c.a, c.c), B = sub(c.d, c.b);
    steps.push(['x の項を左辺に、数の項を右辺に移項する', `${side([[c.a, 'x'], [F(-c.c.n, c.c.d), 'x']])} ＝ ${side([[c.d, ''], [F(-c.b.n, c.b.d), '']])}`]);
    steps.push(['まとめる', `${side([[A, 'x']])} ＝ ${fh(B)}`]);
    if (isZero(A)) {
      return { eq: [eq], steps, ans: isZero(B) ? 'x はどんな数でも成り立つ' : '解はない（0 ＝ 0 以外の数 になる）', pts: [] };
    }
    const x = div(B, A);
    steps.push([`両辺を ${fh(A)} でわる`, `<i>x</i> ＝ ${fh(B)} ÷ ${A.n < 0 ? `(${fh(A)})` : fh(A)} ＝ ${fh(x)}`]);
    return { eq: [eq], steps, ans: `<i>x</i> ＝ ${fh(x)}`, x: val(x), pts: [[val(x), val(c.a) * val(x) + val(c.b)]] };
  }
  if (state.type === 'sim') {
    const e1 = `${side([[c.a, 'x'], [c.b, 'y']])} ＝ ${fh(c.c)}`, e2 = `${side([[c.d, 'x'], [c.e, 'y']])} ＝ ${fh(c.f)}`;
    const det = sub(mul(c.a, c.e), mul(c.d, c.b));
    steps.push([`y を消す：①×(${fs(c.e)}) − ②×(${fs(c.b)})`, `${side([[mul(c.a, c.e), 'x'], [mul(c.b, c.e), 'y']])} ＝ ${fh(mul(c.c, c.e))}<br>${side([[mul(c.d, c.b), 'x'], [mul(c.e, c.b), 'y']])} ＝ ${fh(mul(c.f, c.b))}`]);
    const rx = sub(mul(c.c, c.e), mul(c.f, c.b));
    steps.push(['ひくと', `${side([[det, 'x']])} ＝ ${fh(rx)}`]);
    if (isZero(det)) {
      const ry = sub(mul(c.a, c.f), mul(c.d, c.c));
      const same = isZero(rx) && isZero(ry);
      return { eq: [e1, e2], steps, ans: same ? '解は無数にある（2つの式が同じ直線）' : '解はない（2つの直線が平行）', pts: [] };
    }
    const x = div(rx, det);
    steps.push(['x を求める', `<i>x</i> ＝ ${fh(x)}`]);
    let y;
    if (!isZero(c.b)) {
      y = div(sub(c.c, mul(c.a, x)), c.b);
      steps.push(['①に代入して y を求める', `${fh(c.b)}<i>y</i> ＝ ${fh(c.c)} − ${c.a.n < 0 ? `(${fh(c.a)})` : fh(c.a)} × ${x.n < 0 ? `(${fh(x)})` : fh(x)}　→　<i>y</i> ＝ ${fh(y)}`]);
    } else {
      y = div(sub(c.f, mul(c.d, x)), c.e);
      steps.push(['②に代入して y を求める', `<i>y</i> ＝ ${fh(y)}`]);
    }
    return { eq: [e1, e2], steps, ans: `<i>x</i> ＝ ${fh(x)}、<i>y</i> ＝ ${fh(y)}`, pts: [[val(x), val(y)]] };
  }
  // 二次方程式
  const eq = `${side([[c.a, 'x²'], [c.b, 'x'], [c.c, '']])} ＝ 0`;
  if (isZero(c.a)) {
    if (isZero(c.b)) return { eq: [eq], steps, ans: isZero(c.c) ? 'x はどんな数でも成り立つ' : '解はない', pts: [] };
    const x = div(F(-c.c.n, c.c.d), c.b);
    steps.push(['a ＝ 0 なので一次方程式', `<i>x</i> ＝ ${fh(x)}`]);
    return { eq: [eq], steps, ans: `<i>x</i> ＝ ${fh(x)}`, pts: [[val(x), 0]] };
  }
  // 係数を整数にする
  const L = [c.a, c.b, c.c].reduce((m, f) => (m * f.d) / gcd(m, f.d), 1);
  let A = (c.a.n * L) / c.a.d, B = (c.b.n * L) / c.b.d, Cc = (c.c.n * L) / c.c.d;
  const g = gcd(gcd(A, B), Cc);
  A /= g; B /= g; Cc /= g;
  if (A < 0) { A = -A; B = -B; Cc = -Cc; }
  if (L !== 1 || g !== 1 || c.a.n < 0) steps.push(['係数を整数にして、x² の係数を正にする', `${side([[F(A), 'x²'], [F(B), 'x'], [F(Cc), '']])} ＝ 0`]);
  const D = B * B - 4 * A * Cc;
  steps.push(['判別式', `D ＝ b² − 4ac ＝ ${B < 0 ? `(${fs(F(B))})` : B}² − 4 × ${A} × ${Cc < 0 ? `(${fs(F(Cc))})` : Cc} ＝ ${fs(F(D))}`]);
  if (D < 0) {
    const { k: kk, m } = sqrtSimp(-D);
    const g2 = gcd(gcd(B, kk), 2 * A);
    const re = F(-B, 2 * A), im = `${kk / g2 === 1 ? '' : kk / g2}${m === 1 ? '' : `√${m}`}`;
    steps.push(['D ＜ 0 なので実数の解はない', `（数Ⅱ：虚数を使うと <i>x</i> ＝ ${fh(re)} ± ${im}${(2 * A) / g2 === 1 ? '' : `/${(2 * A) / g2}`} <i>i</i>）`]);
    return { eq: [eq], steps, ans: '実数の解はない（グラフが x 軸と交わらない）', pts: [] };
  }
  const { k: kk, m } = sqrtSimp(D);
  steps.push(['解の公式', `<i>x</i> ＝ (−b ± √D) ÷ 2a ＝ (${fs(F(-B))} ± √${D}) ÷ ${2 * A}`]);
  if (m === 1) {
    const x1 = F(-B - kk, 2 * A), x2 = F(-B + kk, 2 * A);
    if (D === 0) {
      steps.push(['D ＝ 0 なので重解', `<i>x</i> ＝ ${fh(x1)}`]);
      return { eq: [eq], steps, ans: `<i>x</i> ＝ ${fh(x1)}（重解）`, pts: [[val(x1), 0]] };
    }
    const [lo, hi] = val(x1) < val(x2) ? [x1, x2] : [x2, x1];
    const fac = (r) => {
      // (dx − n)
      const s = r.n < 0 ? ' ＋ ' : ' − ';
      return `(${r.d === 1 ? '' : r.d}<i>x</i>${s}${Math.abs(r.n)})`;
    };
    steps.push(['√D が整数なので、因数分解もできる', `${A / (lo.d * hi.d) === 1 ? '' : fs(F(A, lo.d * hi.d))}${fac(lo)}${fac(hi)} ＝ 0`]);
    return { eq: [eq], steps, ans: `<i>x</i> ＝ ${fh(lo)}、${fh(hi)}`, pts: [[val(lo), 0], [val(hi), 0]] };
  }
  const g2 = gcd(gcd(B, kk), 2 * A);
  const top = `${-B / g2 === 0 ? '' : fs(F(-B / g2))} ± ${kk / g2 === 1 ? '' : kk / g2}√${m}`;
  const den = (2 * A) / g2;
  const ansTxt = den === 1 ? top : `<span class="frac"><span>${top}</span><span>${den}</span></span>`;
  steps.push(['√ の中を簡単にして約分する', `√${D} ＝ ${kk === 1 ? '' : kk}√${m}　→　<i>x</i> ＝ ${ansTxt}`]);
  const r1 = (-B - Math.sqrt(D)) / (2 * A), r2 = (-B + Math.sqrt(D)) / (2 * A);
  return { eq: [eq], steps, ans: `<i>x</i> ＝ ${ansTxt}<br><small>（${fmt(r1, 4)}、${fmt(r2, 4)}）</small>`, pts: [[r1, 0], [r2, 0]] };
}

// ---------- かく ----------
const plane = new Plane($('plane'), { xmin: -8, xmax: 8, ymin: -8, ymax: 8 });
let last = null;
function draw() {
  const k = state.k[state.type];
  const r = last || { pts: [] };
  // 解が見えるように範囲を決める
  const xs = r.pts.map((p) => p[0]), ys = r.pts.map((p) => p[1]);
  const span = Math.max(8, ...xs.map((x) => Math.abs(x) * 1.4), ...ys.map((y) => Math.abs(y) * 1.4));
  plane.setView({ xmin: -span, xmax: span, ymin: -span, ymax: span });
  if (state.type === 'quad' && Math.abs(k.a) > 1e-9) {
    const vx = -k.b / (2 * k.a), vy = k.c - (k.b * k.b) / (4 * k.a);
    const s2 = Math.max(span, Math.abs(vx) * 1.4 + 2);
    plane.setView({ xmin: -s2, xmax: s2, ymin: Math.min(-s2 * 0.4, vy - 2), ymax: Math.max(s2 * 0.6, vy + 2) });
  }
  plane.begin();
  plane.grid();
  plane.axes();
  if (lesson.graph !== 'show') return;
  if (state.type === 'lin') {
    plane.func((x) => k.a * x + k.b, { color: COLORS.main });
    plane.func((x) => k.c * x + k.d, { color: COLORS.red });
  } else if (state.type === 'sim') {
    for (const [a, b, c, col] of [[k.a, k.b, k.c, COLORS.main], [k.d, k.e, k.f, COLORS.red]]) {
      if (Math.abs(b) > 1e-9) plane.func((x) => (c - a * x) / b, { color: col });
      else if (Math.abs(a) > 1e-9) plane.segment(c / a, plane.r.ymin, c / a, plane.r.ymax, { color: col, width: 3 });
    }
  } else {
    plane.func((x) => k.a * x * x + k.b * x + k.c, { color: COLORS.main });
  }
  if (lesson.answer === 'show') {
    for (const [x, y] of r.pts) {
      plane.point(x, y, { r: 6, color: COLORS.ink, label: state.type === 'sim' ? `(${fmt(x, 2)}, ${fmt(y, 2)})` : `x ＝ ${fmt(x, 2)}`, dy: 18 });
      if (state.type === 'lin') plane.segment(x, 0, x, y, { color: COLORS.soft, width: 1.5, dash: [4, 4] });
    }
  }
}
const redraw = redrawer(draw);

function buildCoefs() {
  const t = TYPES[state.type];
  $('coefs').innerHTML = t.keys.map((key) => `<div class="slider"><span class="name">${key}</span><input type="range" id="k-${key}" min="-10" max="10" step="1" aria-label="係数 ${key}"><span class="val" id="v-${key}"></span></div>`).join('');
  for (const key of t.keys) {
    const r = $(`k-${key}`);
    Plot.enhanceRange(r);
    r.addEventListener('input', () => { state.k[state.type][key] = Number(r.value); update(); });
  }
}

let builtFor = null;
function update() {
  if (builtFor !== state.type) { buildCoefs(); builtFor = state.type; }
  document.querySelectorAll('#typeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.t === state.type); b.disabled = lesson.typeLock && b.dataset.t !== state.type; });
  const k = state.k[state.type];
  for (const key of TYPES[state.type].keys) {
    $(`k-${key}`).value = k[key];
    $(`k-${key}`).disabled = lesson.coefLock;
    $(`k-${key}`).closest('.slider').classList.toggle('locked', lesson.coefLock);
    $(`v-${key}`).textContent = fmt(k[key], 3);
  }
  last = solve();
  const hidden = lesson.answer !== 'show';
  $('eq').innerHTML = last.eq.map((e, i) => `<div>${last.eq.length > 1 ? `${'①②'[i]}　` : ''}${e}</div>`).join('');
  hideable($('ans'), last.ans, hidden);
  $('stepPanel').hidden = lesson.steps === 'hide';
  $('steps').innerHTML = last.steps.map(([h]) => `<div class="h">${h}</div><div class="s"></div>`).join('');
  [...$('steps').querySelectorAll('.s')].forEach((d, i) => hideable(d, last.steps[i][1], hidden));
  $('graphStage').classList.toggle('covered', lesson.graph !== 'show');
  $('graphNote').textContent = {
    lin: '青：y ＝ 左辺、赤：y ＝ 右辺。2本の直線の交点の x 座標が解。',
    sim: '青：①の直線、赤：②の直線。2本の直線の交点の座標が解。',
    quad: 'y ＝ 左辺のグラフ（放物線）と x 軸の交点の x 座標が解。',
  }[state.type];
  redraw();
}

document.querySelectorAll('#typeSeg button').forEach((b) => b.addEventListener('click', () => { state.type = b.dataset.t; update(); }));
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('equation-solver', (v, { entered }) => {
  if (entered) {
    if (v.type && TYPES[v.type]) state.type = v.type;
    for (const key of TYPES[state.type].keys) {
      const n = Number(v[key]);
      if (v[key] !== null && v[key] !== '' && v[key] !== undefined && Number.isFinite(n)) state.k[state.type][key] = Math.min(10, Math.max(-10, n));
    }
  }
  lesson.typeLock = !!v.typeLock;
  lesson.coefLock = !!v.coefLock;
  lesson.answer = v.answer;
  lesson.steps = v.steps;
  lesson.graph = v.graph;
  update();
});
