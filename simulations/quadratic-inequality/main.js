'use strict';

/*
 * 二次方程式・二次不等式とグラフ（数学Ⅰ (3) 二次関数）
 * y ＝ ax² ＋ bx ＋ c のグラフと x 軸の共有点の個数は、判別式 D ＝ b² − 4ac の符号で決まる。
 * ax² ＋ bx ＋ c ＞ 0 の解は、グラフが x 軸より上にある x の範囲（＜ 0 なら下）。
 */

const { Plane, hideable, COLORS, fmt, fracText, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const state = { a: 1, b: -2, c: -3, ineq: 'gt' };
const lesson = { answer: 'show' };

const plane = new Plane($('plane'), { xmin: -8, xmax: 8, ymin: -9, ymax: 9 });
const f = (x) => state.a * x * x + state.b * x + state.c;

function roots() {
  const { a, b, c } = state;
  const D = b * b - 4 * a * c;
  if (D < 0) return { D, xs: [] };
  if (D === 0) return { D, xs: [-b / (2 * a)] };
  const s = Math.sqrt(D);
  return { D, xs: [(-b - s) / (2 * a), (-b + s) / (2 * a)].sort((u, v) => u - v) };
}

// √ を使った正確な値（分母 2a）
function exact(sign) {
  const { a, b } = state;
  const { D } = roots();
  const s = Math.sqrt(D);
  if (Number.isInteger(s)) return fracText((-b + sign * s) / (2 * a), 8);
  let k = 1, m = D;
  for (let i = 2; i * i <= m; i++) while (m % (i * i) === 0) { m /= i * i; k *= i; }
  const den = 2 * a;
  // (−b ± k√m) / 2a を、2a が負なら符号をそろえて
  const sgn = den < 0 ? -1 : 1;
  // (top ± kk√m) / d を約分する
  const gcd = (x, y) => (y ? gcd(y, x % y) : x);
  const g = gcd(gcd(Math.abs(b), k), Math.abs(den)) || 1;
  const top = (-b * sgn) / g, kk = (k * sign * sgn) / g, d = Math.abs(den) / g;
  const rad = `${Math.abs(kk) === 1 ? '' : Math.abs(kk)}√${m}`;
  const num = top === 0 ? `${kk < 0 ? '−' : ''}${rad}` : `${fmt(top)} ${kk < 0 ? '−' : '＋'} ${rad}`;
  return d === 1 ? num : `(${num})/${d}`;
}

// 解の区間：{ text, segs: [[lo, hi, 端を含む?左, 右]], pts }
function solution() {
  const { xs } = roots();
  const a = state.a, q = state.ineq;
  const strict = q === 'gt' || q === 'lt';
  const above = q === 'gt' || q === 'ge';
  const wantOutside = (a > 0) === above; // 下に凸で上側 → 2つの解の外側
  const [al, be] = xs;
  // 小さい方・大きい方の解（2a が負のときは ± の向きが入れかわる）
  const sLo = xs.length ? exact(a > 0 ? -1 : 1) : '';
  const sHi = xs.length === 2 ? exact(a > 0 ? 1 : -1) : sLo;
  if (q === 'eq') {
    if (!xs.length) return { text: '実数解なし（x 軸と共有点なし）', segs: [], pts: [] };
    return { text: xs.length === 1 ? `x ＝ ${sLo}（重解）` : `x ＝ ${sLo}，${sHi}`, segs: [], pts: xs };
  }
  if (xs.length === 2) {
    if (wantOutside) return { text: `x ${strict ? '＜' : '≦'} ${sLo}，${sHi} ${strict ? '＜' : '≦'} x`, segs: [[-Infinity, al, false, !strict], [be, Infinity, !strict, false]] };
    return { text: `${sLo} ${strict ? '＜' : '≦'} x ${strict ? '＜' : '≦'} ${sHi}`, segs: [[al, be, !strict, !strict]] };
  }
  if (xs.length === 1) {
    if (wantOutside) return strict
      ? { text: `${sLo} 以外のすべての実数`, segs: [[-Infinity, al, false, false], [al, Infinity, false, false]] }
      : { text: 'すべての実数', segs: [[-Infinity, Infinity, false, false]] };
    return strict ? { text: '解なし', segs: [] } : { text: `x ＝ ${sLo}`, segs: [], pts: [al] };
  }
  return wantOutside ? { text: 'すべての実数', segs: [[-Infinity, Infinity, false, false]] } : { text: '解なし', segs: [] };
}

function draw() {
  plane.begin();
  plane.grid();
  plane.axes();
  const show = lesson.answer === 'show';
  const sol = solution();
  const { r } = plane;
  if (show && state.ineq !== 'eq') {
    for (const [lo, hi] of sol.segs) {
      const L = Math.max(r.xmin, lo), H = Math.min(r.xmax, hi);
      const pts = [[L, 0]];
      for (let i = 0; i <= 80; i++) { const x = L + ((H - L) * i) / 80; pts.push([x, Math.max(r.ymin, Math.min(r.ymax, f(x)))]); }
      pts.push([H, 0]);
      plane.poly(pts, { close: true, fill: 'rgba(226,112,58,0.22)', clip: true });
    }
  }
  plane.func(f, { color: COLORS.main, width: 3.5 });
  if (show) {
    for (const [lo, hi, inL, inH] of sol.segs) {
      const L = Math.max(r.xmin, lo), H = Math.min(r.xmax, hi);
      plane.segment(L, 0, H, 0, { color: COLORS.red, width: 6 });
      if (Number.isFinite(lo)) plane.point(lo, 0, { r: 6, color: COLORS.red, hollow: !inL });
      if (Number.isFinite(hi)) plane.point(hi, 0, { r: 6, color: COLORS.red, hollow: !inH });
    }
    for (const x of sol.pts || []) plane.point(x, 0, { r: 7, color: COLORS.red });
    if (state.ineq === 'eq') for (const x of roots().xs) plane.point(x, 0, { r: 7, color: COLORS.red, label: fmt(x, 2) });
  }
}
const redraw = redrawer(draw);

const SIGN = { eq: '＝', gt: '＞', ge: '≧', lt: '＜', le: '≦' };
function polyText() {
  const { a, b, c } = state;
  const t = [a === 1 ? 'x²' : a === -1 ? '−x²' : `${fmt(a)}x²`];
  if (b) t.push(`${b > 0 ? '＋' : '−'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}x`);
  if (c) t.push(`${c > 0 ? '＋' : '−'} ${Math.abs(c)}`);
  return t.join(' ');
}

function update() {
  $('aRange').value = state.a; $('aVal').textContent = fmt(state.a);
  $('bRange').value = state.b; $('bVal').textContent = fmt(state.b);
  $('cRange').value = state.c; $('cVal').textContent = fmt(state.c);
  document.querySelectorAll('#ineqSeg button').forEach((b) => b.classList.toggle('active', b.dataset.ineq === state.ineq));
  $('formula').textContent = `${polyText()} ${SIGN[state.ineq]} 0`;
  const { D, xs } = roots();
  const hidden = lesson.answer !== 'show';
  const kind = D > 0 ? '異なる2点で交わる' : D === 0 ? '1点で接する' : '共有点をもたない';
  $('readout').innerHTML = `判別式 D ＝ b² − 4ac ＝ ${fmt(D)}<br>グラフと x 軸：<b></b><br>${state.ineq === 'eq' ? '方程式の解' : '不等式の解'}：<b></b>`;
  const bs = $('readout').querySelectorAll('b');
  hideable(bs[0], `${kind}（共有点 ${xs.length} 個）`, hidden);
  hideable(bs[1], solution().text, hidden);
  redraw();
}

// ---------- 操作 ----------
$('aRange').addEventListener('input', (e) => { const v = Number(e.target.value); state.a = v === 0 ? (state.a > 0 ? -0.5 : 0.5) : v; update(); });
$('bRange').addEventListener('input', (e) => { state.b = Number(e.target.value); update(); });
$('cRange').addEventListener('input', (e) => { state.c = Number(e.target.value); update(); });
document.querySelectorAll('#ineqSeg button').forEach((b) => b.addEventListener('click', () => { state.ineq = b.dataset.ineq; update(); }));

new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('quadratic-inequality', (v, { entered }) => {
  if (entered) {
    const num = (k) => (v[k] === null || v[k] === '' || !Number.isFinite(Number(v[k])) ? null : Number(v[k]));
    if (num('a') !== null && num('a') !== 0) state.a = Math.max(-2, Math.min(2, num('a')));
    if (num('b') !== null) state.b = Math.max(-8, Math.min(8, Math.round(num('b'))));
    if (num('c') !== null) state.c = Math.max(-9, Math.min(9, Math.round(num('c'))));
    if (v.ineq) state.ineq = v.ineq;
  }
  ['aRange', 'bRange', 'cRange'].forEach((id) => { $(id).disabled = !!v.lock; });
  lesson.answer = v.answer;
  update();
});
