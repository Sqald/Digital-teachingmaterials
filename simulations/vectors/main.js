'use strict';

/*
 * ベクトルの演算と内分点（数学C (1) 平面上のベクトル）
 * 和：a の終点に b の始点をつなぐ（平行四辺形の対角線）。差 a − b：b の終点から a の終点へ。
 * 実数倍 ka：向きは同じ（k ＜ 0 なら反対）で長さ |k| 倍。
 * sa ＋ tb：a・b が平行でなければ、平面のどの点も（s, t）の組でただ1通りに表せる。
 * 内分点：AB を m : n に内分する点 P は OP ＝ (n·OA ＋ m·OB)/(m ＋ n)。
 * 内積：a·b ＝ |a||b|cos θ ＝ a₁b₁ ＋ a₂b₂。
 */

const { Plane, draggable, hideable, COLORS, fmt, fracText, redrawer } = window.Plot;
const G = window.Geom;
const $ = (id) => document.getElementById(id);

const state = { mode: 'sum', a: { x: 3, y: 1 }, b: { x: 1, y: 2.5 }, k: 2, s: 1.5, t: 1, m: 2, n: 1 };
const lesson = { answer: 'show' };
const plane = new Plane($('plane'), { xmin: -7, xmax: 7, ymin: -6, ymax: 6 });
const O = { x: 0, y: 0 };
const SL = {
  scalar: [['k', -3, 3, 0.5]],
  combo: [['s', -3, 3, 0.5], ['t', -3, 3, 0.5]],
  internal: [['m', 1, 5, 1], ['n', 1, 5, 1]],
};
const F = (v) => fracText(Math.round(v * 1e6) / 1e6, 12);
// 係数つきのベクトル（1a は a、−1a は −a と書く）
const coef = (k, v) => (k === 1 ? v : k === -1 ? `−${v}` : `${F(k)}${v}`);
const vec = (p) => `(${F(p.x)}, ${F(p.y)})`;
const norm = (p) => {
  const s = p.x * p.x + p.y * p.y;
  const r = Math.sqrt(s);
  if (Math.abs(r - Math.round(r)) < 1e-9) return fmt(r);
  // 0.5 きざみなので 4 倍すると整数
  return `√${F(s)}（≒ ${fmt(r, 2)}）`;
};

const arrow = (p, q, col, opts = {}) => plane.vector(p.x, p.y, q.x, q.y, { color: col, width: opts.width || 3, dash: opts.dash, head: 12 });
const lab = (s, p, q, col, side = 1) => {
  const m = G.mid(p, q), d = G.unit(G.sub(q, p));
  plane.text(s, m.x - d.y * 0.35 * side, m.y + d.x * 0.35 * side, { bold: true, color: col, size: 16, align: 'center' });
};

function draw() {
  plane.begin();
  plane.grid();
  plane.axes();
  const { a, b, mode } = state;
  const show = lesson.answer === 'show';
  if (mode === 'sum') {
    const c = G.add(a, b);
    plane.poly([[0, 0], [a.x, a.y], [c.x, c.y], [b.x, b.y]], { close: true, fill: 'rgba(31,122,209,0.06)', color: COLORS.soft, width: 1, dash: [4, 4] });
    arrow(a, c, COLORS.warm, { dash: [6, 4], width: 2.5 });
    if (show) { arrow(O, c, COLORS.red, { width: 3.5 }); lab('a＋b', O, c, COLORS.red, -1); }
  } else if (mode === 'diff') {
    const nb = G.mul(b, -1);
    arrow(O, nb, COLORS.warm, { dash: [6, 4], width: 2 });
    lab('−b', O, nb, COLORS.warm);
    if (show) {
      arrow(b, a, COLORS.red, { width: 3.5 });
      lab('a−b', b, a, COLORS.red);
      arrow(O, G.sub(a, b), COLORS.red, { dash: [6, 4], width: 2 });
    }
  } else if (mode === 'scalar') {
    const c = G.mul(a, state.k);
    plane.line(0, 0, a.x, a.y, { color: COLORS.soft, width: 1, dash: [4, 4] });
    arrow(O, c, COLORS.red, { width: 5 });
    lab(coef(state.k, 'a'), O, c, COLORS.red, -1);
  } else if (mode === 'combo') {
    // a・b を基にした斜めの方眼
    for (let i = -8; i <= 8; i++) {
      const p = G.mul(b, i), q = G.mul(a, i);
      if (Math.abs(G.cross(a, b)) > 1e-9) {
        plane.line(p.x, p.y, p.x + a.x, p.y + a.y, { color: 'rgba(31,122,209,0.22)', width: 1 });
        plane.line(q.x, q.y, q.x + b.x, q.y + b.y, { color: 'rgba(226,112,58,0.22)', width: 1 });
      }
    }
    const sa = G.mul(a, state.s), P = G.add(sa, G.mul(b, state.t));
    arrow(O, sa, COLORS.main, { width: 2.5, dash: [6, 4] });
    arrow(sa, P, COLORS.warm, { width: 2.5, dash: [6, 4] });
    arrow(O, P, COLORS.red, { width: 3.5 });
    plane.point(P.x, P.y, { r: 6, color: COLORS.red, label: 'P', labelColor: COLORS.red });
  } else if (mode === 'internal') {
    const { m, n } = state;
    const P = G.add(G.mul(a, n / (m + n)), G.mul(b, m / (m + n)));
    plane.segment(a.x, a.y, b.x, b.y, { color: COLORS.ink, width: 2 });
    arrow(O, P, COLORS.red, { width: 3 });
    // m : n の目もり
    for (let i = 1; i < m + n; i++) { const q = G.lerp(a, b, i / (m + n)); plane.point(q.x, q.y, { r: 3, color: COLORS.soft }); }
    plane.text(`${m}`, (a.x + P.x) / 2, (a.y + P.y) / 2, { dx: 10, dy: -10, bold: true, color: COLORS.third, size: 16 });
    plane.text(`${n}`, (P.x + b.x) / 2, (P.y + b.y) / 2, { dx: 10, dy: -10, bold: true, color: COLORS.third, size: 16 });
    plane.point(P.x, P.y, { r: 6.5, color: COLORS.red, label: 'P', labelColor: COLORS.red, dx: -14, align: 'right' });
    plane.text('A', a.x, a.y, { dx: 12, dy: 12, bold: true });
    plane.text('B', b.x, b.y, { dx: 12, dy: 12, bold: true });
  } else if (mode === 'dot') {
    const la = G.dot(a, a);
    if (la > 1e-9) {
      const pr = G.mul(a, G.dot(a, b) / la);
      plane.line(0, 0, a.x, a.y, { color: COLORS.soft, width: 1, dash: [4, 4] });
      plane.segment(b.x, b.y, pr.x, pr.y, { color: COLORS.soft, width: 1.5, dash: [4, 4] });
      plane.segment(0, 0, pr.x, pr.y, { color: COLORS.third, width: 6 });
      if (G.dist(b, pr) > 0.2 && G.len(pr) > 0.2) G.angleMark(plane, O, pr, b, { r: 9, color: COLORS.soft });
    }
    if (G.len(a) > 0.1 && G.len(b) > 0.1) G.angleMark(plane, a, O, b, { r: 26, color: COLORS.second, label: 'θ' });
  }
  arrow(O, a, COLORS.main);
  arrow(O, b, COLORS.warm);
  if (mode !== 'internal') { lab('a', O, a, COLORS.main); lab('b', O, b, COLORS.warm, -1); }
  plane.point(a.x, a.y, { r: 5, color: COLORS.main, halo: 'rgba(31,122,209,0.15)' });
  plane.point(b.x, b.y, { r: 5, color: COLORS.warm, halo: 'rgba(226,112,58,0.15)' });
}
const redraw = redrawer(draw);

function buildSliders() {
  $('sliders').innerHTML = '';
  for (const [k, lo, hi, st] of SL[state.mode] || []) {
    const row = document.createElement('div');
    row.className = 'slider';
    row.dataset.k = k;
    row.innerHTML = `<span class="name">${k}</span><input type="range" min="${lo}" max="${hi}" step="${st}" aria-label="${k}"><span class="val"></span>`;
    row.querySelector('input').addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
    $('sliders').append(row);
  }
}

function update() {
  document.querySelectorAll('#modeSeg button').forEach((bt) => bt.classList.toggle('active', bt.dataset.mode === state.mode));
  for (const row of $('sliders').querySelectorAll('.slider')) {
    const k = row.dataset.k;
    row.querySelector('input').value = state[k];
    row.querySelector('.val').textContent = F(state[k]);
  }
  const { a, b, mode } = state;
  const hidden = lesson.answer !== 'show';
  const head = `a ＝ ${vec(a)}、b ＝ ${vec(b)}`;
  let f = '', ans = '', extra = '', note = '';
  if (mode === 'sum') { f = 'a ＋ b'; ans = vec(G.add(a, b)); note = 'a の終点に b の始点をつなぐ。a と b でできる平行四辺形の対角線になる。'; }
  if (mode === 'diff') { f = 'a − b'; ans = vec(G.sub(a, b)); note = 'a − b ＝ a ＋ (−b)。b の終点から a の終点に向かうベクトル。'; }
  if (mode === 'scalar') { f = coef(state.k, 'a'); ans = vec(G.mul(a, state.k)); extra = `|${F(state.k)}a| ＝ ${fmt(Math.abs(state.k), 1)} × |a|`; note = 'k ＞ 0 なら a と同じ向き、k ＜ 0 なら反対の向き。長さは |k| 倍。'; }
  if (mode === 'combo') {
    f = `${coef(state.s, 'a')} ${state.t < 0 ? '−' : '＋'} ${coef(Math.abs(state.t), 'b')}`;
    ans = vec(G.add(G.mul(a, state.s), G.mul(b, state.t)));
    note = Math.abs(G.cross(a, b)) < 1e-9 ? 'a と b が平行なので、P は1本の直線の上しか動けない。' : 'a と b が平行でなければ、平面のどの点も sa ＋ tb の形で表せる。';
  }
  if (mode === 'internal') {
    const { m, n } = state;
    f = `OP ＝ (${n}a ＋ ${m}b) / ${m + n}`;
    ans = vec(G.add(G.mul(a, n / (m + n)), G.mul(b, m / (m + n))));
    extra = `AB を ${m} : ${n} に内分する点 P（a ＝ OA、b ＝ OB）`;
    note = '内分点は、A に近い方の係数が大きくなる（比の数と係数が入れかわる）。m ＝ n なら中点。';
  }
  if (mode === 'dot') {
    f = 'a · b';
    const d = G.dot(a, b);
    const th = G.len(a) && G.len(b) ? G.angleAt(a, O, b) : NaN;
    ans = `${F(a.x)}×${F(b.x)} ＋ ${F(a.y)}×${F(b.y)} ＝ ${F(d)}`;
    extra = `|a| ＝ ${norm(a)}、|b| ＝ ${norm(b)}、θ ≒ ${fmt(th, 1)}°<br>${d > 1e-9 ? '鋭角（a·b ＞ 0）' : d < -1e-9 ? '鈍角（a·b ＜ 0）' : '垂直（a·b ＝ 0）'}`;
    note = 'a·b ＝ |a||b|cos θ。紫の線は b を a の向きに映した影（正射影）で、長さ × |a| が内積になる。';
  }
  $('formula').textContent = f;
  $('readout').innerHTML = `${head}<br>${f} ＝ <b></b>${extra ? `<br>${extra}` : ''}`;
  hideable($('readout').querySelector('b'), ans, hidden);
  $('note').textContent = note;
  redraw();
}

// ---------- 操作 ----------
document.querySelectorAll('#modeSeg button').forEach((bt) => bt.addEventListener('click', () => { state.mode = bt.dataset.mode; buildSliders(); update(); }));
const snapP = (x, y) => ({ x: Math.max(-6, Math.min(6, Math.round(x * 2) / 2)), y: Math.max(-5, Math.min(5, Math.round(y * 2) / 2)) });
draggable(plane, ['a', 'b'].map((k) => ({
  get: () => state[k],
  set: (x, y) => { const p = snapP(x, y); if (p.x || p.y) state[k] = p; },
  enabled: () => !lesson.lock,
})), () => update());
buildSliders();
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('vectors', (v, { entered }) => {
  if (entered) {
    if (v.mode) { state.mode = v.mode; buildSliders(); }
    const nums = ['ax', 'ay', 'bx', 'by'].map((k) => Number(v[k]));
    if (['ax', 'ay', 'bx', 'by'].every((k) => v[k] !== null && v[k] !== '') && nums.every(Number.isFinite)) {
      state.a = { x: nums[0], y: nums[1] };
      state.b = { x: nums[2], y: nums[3] };
    }
  }
  document.querySelectorAll('#modeSeg button').forEach((bt) => { bt.disabled = !!v.mode && !!v.modeLock && bt.dataset.mode !== v.mode; });
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
