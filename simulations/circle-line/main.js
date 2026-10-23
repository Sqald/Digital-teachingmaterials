'use strict';

/*
 * 円と直線の位置関係（数学Ⅱ (2) 図形と方程式）
 * 円 (x − a)² ＋ (y − b)² ＝ r² と直線 y ＝ mx ＋ n。
 * 中心と直線の距離 d ＝ |ma − b ＋ n| ÷ √(m² ＋ 1) と r をくらべる：d ＜ r で2点、d ＝ r で接する、d ＞ r で共有点なし。
 * y を消去した x の2次方程式の判別式 D の符号でも同じことがわかる。
 * 円周上の点 P(x₀, y₀) での接線：(x₀ − a)(x − a) ＋ (y₀ − b)(y − b) ＝ r²
 */

const { Plane, draggable, hideable, COLORS, fmt, fracHTML, redrawer } = window.Plot;
const G = window.Geom;
const $ = (id) => document.getElementById(id);

const state = { a: 0, b: 0, r: 2, m: 0.75, n: 1, way: 'd', dist: true, tan: false, t: Math.PI / 3 };
const lesson = { answer: 'show' };
const plane = new Plane($('plane'), { xmin: -7, xmax: 7, ymin: -6, ymax: 6 });
const F = (v) => fracHTML(v, 4);
const EPS = 1e-9;

const SL = {
  circle: [['a', -4, 4, 0.5], ['b', -4, 4, 0.5], ['r', 0.5, 5, 0.5]],
  line: [['m', -3, 3, 0.25], ['n', -6, 6, 0.5]],
};
function buildSliders(box, defs) {
  $(box).innerHTML = '';
  for (const [k, lo, hi, st] of defs) {
    const row = document.createElement('div');
    row.className = 'slider';
    row.dataset.k = k;
    row.innerHTML = `<span class="name">${k}</span><input type="range" min="${lo}" max="${hi}" step="${st}" aria-label="${k}"><span class="val"></span>`;
    row.querySelector('input').addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
    $(box).append(row);
  }
}

function geo() {
  const { a, b, r, m, n } = state;
  const d = Math.abs(m * a - b + n) / Math.sqrt(m * m + 1);
  // (1 + m²)x² + 2(m(n − b) − a)x + a² + (n − b)² − r² ＝ 0
  const A = 1 + m * m, B2 = m * (n - b) - a, C = a * a + (n - b) ** 2 - r * r;
  const D4 = B2 * B2 - A * C;
  const kind = Math.abs(d - r) < EPS ? 1 : d < r ? 2 : 0;
  const pts = [];
  if (kind === 1) { const x = -B2 / A; pts.push({ x, y: m * x + n }); }
  if (kind === 2) for (const s of [-1, 1]) { const x = (-B2 + s * Math.sqrt(Math.max(0, D4))) / A; pts.push({ x, y: m * x + n }); }
  return { d, A, B2, C, D4, kind, pts, H: G.foot({ x: a, y: b }, { x: 0, y: n }, { x: 1, y: m + n }) };
}

function signed(v, first = false) {
  if (Math.abs(v) < EPS) return first ? '0' : '';
  const s = v < 0 ? '−' : first ? '' : '＋';
  return first ? `${s}${F(Math.abs(v))}` : ` ${s} ${F(Math.abs(v))}`;
}
function circleEq() {
  const { a, b, r } = state;
  const part = (v, x) => (Math.abs(v) < EPS ? `<i>${x}</i><sup>2</sup>` : `(<i>${x}</i> ${v > 0 ? '−' : '＋'} ${F(Math.abs(v))})<sup>2</sup>`);
  return `${part(a, 'x')} ＋ ${part(b, 'y')} ＝ ${F(r * r)}`;
}
function lineEq() {
  const { m, n } = state;
  const mx = Math.abs(m) < EPS ? '' : `${m < 0 ? '−' : ''}${Math.abs(m) === 1 ? '' : F(Math.abs(m))}<i>x</i>`;
  const nn = Math.abs(n) < EPS ? (mx ? '' : '0') : mx ? signed(n) : signed(n, true);
  return `<i>y</i> ＝ ${mx}${nn}`;
}
const P = () => ({ x: state.a + state.r * Math.cos(state.t), y: state.b + state.r * Math.sin(state.t) });

function draw() {
  plane.begin();
  plane.grid();
  plane.axes();
  const g = geo();
  const { a, b, r, m, n } = state;
  plane.circle(a, b, r, { color: COLORS.main, width: 3, fill: 'rgba(31,122,209,0.06)' });
  plane.line(0, n, 1, m + n, { color: COLORS.warm, width: 3 });
  if (state.dist) {
    plane.segment(a, b, g.H.x, g.H.y, { color: COLORS.third, width: 2.5, dash: [6, 4] });
    if (G.dist({ x: a, y: b }, g.H) > 0.2) G.angleMark(plane, { x: a, y: b }, g.H, { x: g.H.x + 1, y: g.H.y + m }, { r: 10, color: COLORS.third });
    plane.text('d', (a + g.H.x) / 2, (a === g.H.x && b === g.H.y) ? b : (b + g.H.y) / 2, { dx: 8, dy: -8, bold: true, color: COLORS.third, size: 16 });
    plane.point(g.H.x, g.H.y, { r: 4, color: COLORS.third, label: 'H', labelColor: COLORS.third });
  }
  if (lesson.answer === 'show') for (const p of g.pts) plane.point(p.x, p.y, { r: 6.5, color: COLORS.red, ring: '#fff' });
  if (state.tan) {
    const p = P();
    const u = { x: -(p.y - b), y: p.x - a };
    plane.line(p.x, p.y, p.x + u.x, p.y + u.y, { color: COLORS.second, width: 2.5 });
    plane.segment(a, b, p.x, p.y, { color: COLORS.second, width: 1.5 });
    G.angleMark(plane, { x: a, y: b }, p, G.add(p, u), { r: 10, color: COLORS.second });
    plane.point(p.x, p.y, { r: 7, color: COLORS.second, halo: 'rgba(35,136,91,0.15)', label: 'P', labelColor: COLORS.second });
  }
  plane.point(a, b, { r: 6, color: COLORS.main, halo: 'rgba(31,122,209,0.15)', label: 'C', labelColor: COLORS.main, dx: -18 });
}
const redraw = redrawer(draw);

function update() {
  for (const box of ['circleSliders', 'lineSliders']) {
    for (const row of $(box).querySelectorAll('.slider')) {
      const k = row.dataset.k;
      row.querySelector('input').value = state[k];
      row.querySelector('input').disabled = box === 'circleSliders' ? !!lesson.lockCircle : !!lesson.lockLine;
      row.querySelector('.val').textContent = fmt(state[k], 2);
    }
  }
  $('circleEq').innerHTML = circleEq();
  $('lineEq').innerHTML = lineEq();
  $('distChk').checked = state.dist;
  $('tanChk').checked = state.tan;
  document.querySelectorAll('#wayseg button').forEach((bt) => bt.classList.toggle('active', bt.dataset.way === state.way));
  const g = geo();
  const hidden = lesson.answer !== 'show';
  const { a, b, r, m, n } = state;
  if (state.way === 'd') {
    $('readout').innerHTML = `中心 C(${fmt(a)}, ${fmt(b)})　半径 r ＝ ${fmt(r)}<br>直線を ${fmt(m)}<i>x</i> − <i>y</i> ${n < 0 ? '−' : '＋'} ${fmt(Math.abs(n))} ＝ 0 として<br>d ＝ |${fmt(m)}×${fmt(a)} − ${fmt(b)} ${n < 0 ? '−' : '＋'} ${fmt(Math.abs(n))}| ÷ √(${fmt(m)}² ＋ 1) ＝ <b></b>`;
    hideable($('readout').querySelector('b'), `${fmt(g.d, 3)}`, hidden);
  } else {
    $('readout').innerHTML = `y ＝ ${fmt(m)}x ${n < 0 ? '−' : '＋'} ${fmt(Math.abs(n))} を円の式に代入して整理すると<br>${fmt(g.A, 4)}x² ${g.B2 < 0 ? '−' : '＋'} ${fmt(Math.abs(2 * g.B2), 3)}x ${g.C < 0 ? '−' : '＋'} ${fmt(Math.abs(g.C), 3)} ＝ 0<br>D/4 ＝ <b></b>`;
    hideable($('readout').querySelector('b'), `${fmt(g.D4, 3)}`, hidden);
  }
  const rel = state.way === 'd' ? ['d ＞ r', 'd ＝ r', 'd ＜ r'][g.kind] : ['D ＜ 0', 'D ＝ 0', 'D ＞ 0'][g.kind];
  const how = ['共有点なし（離れている）', '接する（共有点1個）', '2点で交わる（共有点2個）'][g.kind];
  const pts = g.pts.map((p) => `(${fmt(p.x, 2)}, ${fmt(p.y, 2)})`).join('、');
  $('result').innerHTML = `判定：<b></b>${g.pts.length ? `<br>共有点：<span></span>` : ''}`;
  hideable($('result').querySelector('b'), `${rel} → ${how}`, hidden);
  if (g.pts.length) hideable($('result').querySelector('span'), pts, hidden);
  $('tanOut').hidden = !state.tan;
  if (state.tan) {
    const p = P();
    const x0 = p.x - a, y0 = p.y - b;
    $('tanOut').innerHTML = `P(${fmt(p.x, 2)}, ${fmt(p.y, 2)}) での接線<br>(${fmt(x0, 2)})(x ${a < 0 ? '＋' : '−'} ${fmt(Math.abs(a))}) ＋ (${fmt(y0, 2)})(y ${b < 0 ? '＋' : '−'} ${fmt(Math.abs(b))}) ＝ ${fmt(r * r, 2)}<br>接線は半径 CP に垂直`;
  }
  redraw();
}

// ---------- 操作 ----------
buildSliders('circleSliders', SL.circle);
buildSliders('lineSliders', SL.line);
document.querySelectorAll('#wayseg button').forEach((bt) => bt.addEventListener('click', () => { state.way = bt.dataset.way; update(); }));
$('distChk').addEventListener('change', (e) => { state.dist = e.target.checked; update(); });
$('tanChk').addEventListener('change', (e) => { state.tan = e.target.checked; update(); });
draggable(plane, [
  { get: P, set: (x, y) => { state.t = Math.atan2(y - state.b, x - state.a); }, enabled: () => state.tan },
  { get: () => ({ x: state.a, y: state.b }), set: (x, y) => { state.a = Math.max(-4, Math.min(4, Math.round(x * 2) / 2)); state.b = Math.max(-4, Math.min(4, Math.round(y * 2) / 2)); }, enabled: () => !lesson.lockCircle },
], () => update());

new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('circle-line', (v, { entered }) => {
  if (entered) {
    for (const k of ['a', 'b', 'r', 'm', 'n']) {
      const x = Number(v[k]);
      if (v[k] !== null && v[k] !== '' && Number.isFinite(x)) state[k] = x;
    }
    if (v.way) state.way = v.way;
    state.dist = v.dist !== false;
    state.tan = !!v.tan;
  }
  lesson.lockCircle = !!v.lockCircle;
  lesson.lockLine = !!v.lockLine;
  document.querySelectorAll('#wayseg button').forEach((bt) => { bt.disabled = !!v.way && !!v.wayLock && bt.dataset.way !== v.way; });
  lesson.answer = v.answer;
  update();
});
