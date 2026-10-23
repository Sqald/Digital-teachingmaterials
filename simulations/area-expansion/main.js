'use strict';

/*
 * 展開と因数分解の面積図（中3 A(2) 式の展開と因数分解）
 * (x＋a)(x＋b) を、たて x＋b・横 x＋a の長方形の面積として x²・ax・bx・ab の4つに分ける。
 * 因数分解は逆に、x² のタイル1枚・x のぼう p 本・1 のタイル q 枚を長方形に並べる。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const FACTORS = [
  [5, 6], [7, 12], [8, 12], [6, 9], [7, 10], [9, 20], [8, 15], [10, 16],
];
const state = { mode: 'expand', a: 2, b: 3, x: 5, f: 0, pair: null };
const lesson = { formula: 'show' };

const plane = new Plane($('plane'), { xmin: 0, xmax: 10, ymin: 0, ymax: 10 });

const C = {
  x2: ['rgba(31,122,209,0.28)', COLORS.main],
  ax: ['rgba(35,136,91,0.28)', COLORS.second],
  bx: ['rgba(226,112,58,0.28)', COLORS.warm],
  ab: ['rgba(138,79,209,0.28)', COLORS.third],
};

function tile(x1, y1, x2, y2, kind, label, grid) {
  plane.rect(x1, y1, x2, y2, { fill: C[kind][0], stroke: C[kind][1], width: 2 });
  if (grid) {
    for (let x = x1 + 1; x < x2 - 1e-9; x++) plane.segment(x, y1, x, y2, { color: C[kind][1], width: 0.8 });
    for (let y = y1 + 1; y < y2 - 1e-9; y++) plane.segment(x1, y, x2, y, { color: C[kind][1], width: 0.8 });
  }
  if (label) plane.text(label, (x1 + x2) / 2, (y1 + y2) / 2, { align: 'center', bold: true, size: Math.min(22, 10 + Math.min(x2 - x1, y2 - y1) * 3), color: C[kind][1] });
}

// 辺の長さのめもり（下と左）
function dimBottom(x1, x2, y, label, color) {
  plane.segment(x1, y, x2, y, { color, width: 1.5 });
  plane.segment(x1, y - 0.15, x1, y + 0.15, { color, width: 1.5 });
  plane.segment(x2, y - 0.15, x2, y + 0.15, { color, width: 1.5 });
  plane.text(label, (x1 + x2) / 2, y, { dy: 12, align: 'center', bold: true, size: 16, color });
}
function dimLeft(y1, y2, x, label, color) {
  plane.segment(x, y1, x, y2, { color, width: 1.5 });
  plane.segment(x - 0.15, y1, x + 0.15, y1, { color, width: 1.5 });
  plane.segment(x - 0.15, y2, x + 0.15, y2, { color, width: 1.5 });
  plane.text(label, x, (y1 + y2) / 2, { dx: -12, align: 'right', bold: true, size: 16, color });
}

const sign = (v) => (v === 1 ? '' : v);

function drawExpand() {
  const { a, b, x } = state;
  plane.setView({ xmin: -1.6, xmax: x + a + 0.8, ymin: -1.4, ymax: x + b + 0.6 });
  plane.begin();
  tile(0, 0, x, x, 'x2', 'x²');
  tile(x, 0, x + a, x, 'ax', `${sign(a)}x`, false);
  tile(0, x, x, x + b, 'bx', `${sign(b)}x`, false);
  tile(x, x, x + a, x + b, 'ab', `${a * b}`, true);
  // ax・bx の帯を 1 ずつに区切る
  for (let i = 1; i < a; i++) plane.segment(x + i, 0, x + i, x, { color: COLORS.second, width: 0.8, dash: [3, 3] });
  for (let i = 1; i < b; i++) plane.segment(0, x + i, x, x + i, { color: COLORS.warm, width: 0.8, dash: [3, 3] });
  dimBottom(0, x, -0.5, 'x', COLORS.ink);
  dimBottom(x, x + a, -0.5, `${a}`, COLORS.second);
  dimLeft(0, x, -0.4, 'x', COLORS.ink);
  dimLeft(x, x + b, -0.4, `${b}`, COLORS.warm);
}

function drawFactor() {
  const [p, q] = FACTORS[state.f];
  const { x } = state;
  const pr = state.pair;
  if (!pr) {
    // ばらばらのタイル（x² とぼうを上の段、1 のタイルを下の段に）
    const cols = Math.max(p, 4);
    const perRow = Math.max(4, cols) + Math.floor(x / 1.3);
    plane.setView({ xmin: -0.6, xmax: x + 1 + cols * 1.4 + 0.4, ymin: -0.6 - Math.ceil(q / perRow) * 1.3 - 0.4, ymax: x + 0.8 });
    plane.begin();
    tile(0, 0, x, x, 'x2', 'x²');
    for (let i = 0; i < p; i++) tile(x + 1 + i * 1.4, 0, x + 2 + i * 1.4, x, 'ax', i === 0 ? 'x' : '', false);
    for (let i = 0; i < q; i++) {
      const cx = (i % perRow) * 1.3, cy = -1.3 - Math.floor(i / perRow) * 1.3;
      tile(cx, cy, cx + 1, cy + 1, 'ab', i === 0 ? '1' : '', false);
    }
    plane.text('ばらばらのタイル', 0, x + 0.4, { bold: true, color: COLORS.soft });
    return;
  }
  const [m, n] = pr;
  const used = m + n;
  const extra = p - used;
  const W = x + m, H = x + n;
  plane.setView({ xmin: -1.6, xmax: W + 0.8 + (extra > 0 ? extra * 1.4 + 0.6 : 0), ymin: -1.4, ymax: H + 0.6 });
  plane.begin();
  tile(0, 0, x, x, 'x2', 'x²');
  const shown = Math.min(p, used);
  // 横に m 本、上に n 本。足りないぶんは点線
  for (let i = 0; i < m; i++) {
    if (i < Math.min(m, shown)) tile(x + i, 0, x + i + 1, x, 'ax', '', false);
    else plane.rect(x + i, 0, x + i + 1, x, { stroke: COLORS.red, dash: [5, 4], width: 2 });
  }
  for (let i = 0; i < n; i++) {
    if (m + i < shown) tile(0, x + i, x, x + i + 1, 'bx', '', false);
    else plane.rect(0, x + i, x, x + i + 1, { stroke: COLORS.red, dash: [5, 4], width: 2 });
  }
  tile(x, x, W, H, 'ab', '', true);
  for (let i = 0; i < extra; i++) tile(W + 0.6 + i * 1.4, 0, W + 1.6 + i * 1.4, x, 'ax', '', false);
  if (extra > 0) plane.text(`あまり ${extra} 本`, W + 0.6, x, { dy: -12, bold: true, color: COLORS.red });
  if (extra < 0) plane.text(`ぼうが ${-extra} 本足りない`, 0, H, { dy: -12, bold: true, color: COLORS.red });
  dimBottom(0, x, -0.5, 'x', COLORS.ink);
  dimBottom(x, W, -0.5, `${m}`, COLORS.second);
  dimLeft(0, x, -0.4, 'x', COLORS.ink);
  dimLeft(x, H, -0.4, `${n}`, COLORS.warm);
}

function draw() {
  if (state.mode === 'expand') drawExpand();
  else drawFactor();
}
const redraw = redrawer(draw);

const term = (k, s) => (k === 1 ? s : `${k}${s}`);
const X = '<i>x</i>';

function update() {
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.mode === state.mode));
  $('expandBox').hidden = state.mode !== 'expand';
  $('factorBox').hidden = state.mode !== 'factor';
  $('aRange').value = state.a; $('aVal').textContent = state.a;
  $('bRange').value = state.b; $('bVal').textContent = state.b;
  $('xRange').value = state.x; $('xVal').textContent = state.x;
  const hidden = lesson.formula !== 'show';
  const { x } = state;
  if (state.mode === 'expand') {
    const { a, b } = state;
    $('formula').innerHTML = `(${X} ＋ ${a})(${X} ＋ ${b}) ＝ <span></span>`;
    hideable($('formula').querySelector('span'),
      `${X}<sup>2</sup> ＋ ${term(a, X)} ＋ ${term(b, X)} ＋ ${a * b} ＝ ${X}<sup>2</sup> ＋ ${term(a + b, X)} ＋ ${a * b}`, hidden);
    $('note').textContent = '長方形の面積を、4つの部分の面積の和で表そう。';
    $('check').innerHTML = `x ＝ ${x} のとき<br>(${x}＋${a})×(${x}＋${b}) ＝ <b>${(x + a) * (x + b)}</b><br>${x}² ＋ ${a + b}×${x} ＋ ${a * b} ＝ <b>${x * x + (a + b) * x + a * b}</b>`;
  } else {
    const [p, q] = FACTORS[state.f];
    $('factorSel').value = state.f;
    $('qLabel').textContent = q;
    const pr = state.pair;
    const ok = pr && pr[0] + pr[1] === p;
    $('formula').innerHTML = `${X}<sup>2</sup> ＋ ${term(p, X)} ＋ ${q} ＝ <span></span>`;
    const sp = $('formula').querySelector('span');
    if (ok) hideable(sp, `(${X} ＋ ${pr[0]})(${X} ＋ ${pr[1]})`, false);
    else sp.innerHTML = '<span class="hidden-box"></span>';
    $('note').textContent = !pr
      ? `x² が1枚、x のぼうが ${p} 本、1 のタイルが ${q} 枚。すきまなく長方形に並べられるかな？`
      : ok ? 'ぴったり長方形になった！ たて・横の長さが因数になります。'
        : pr[0] + pr[1] < p ? `1 のタイルは並んだけど、x のぼうが ${p - pr[0] - pr[1]} 本あまります。`
          : `1 のタイルは並んだけど、x のぼうが ${pr[0] + pr[1] - p} 本足りません。`;
    // 組のボタン
    const box = $('pairs');
    box.innerHTML = '';
    for (let m = 1; m * m <= q; m++) {
      if (q % m) continue;
      const btn = document.createElement('button');
      btn.className = 'btn';
      btn.type = 'button';
      btn.textContent = `${m} と ${q / m}`;
      btn.setAttribute('aria-pressed', String(!!pr && pr[0] === m));
      btn.addEventListener('click', () => { state.pair = [m, q / m]; update(); });
      box.append(btn);
    }
    const reset = document.createElement('button');
    reset.className = 'btn';
    reset.type = 'button';
    reset.textContent = 'ばらばらにもどす';
    reset.addEventListener('click', () => { state.pair = null; update(); });
    box.append(reset);
    if (!hidden && !ok) {
      const tip = document.createElement('p');
      tip.className = 'note';
      tip.textContent = `ヒント：かけて ${q}、たして ${p} になる2つの数をさがそう。`;
      box.append(tip);
    }
    $('check').innerHTML = pr
      ? `x ＝ ${x} のとき<br>${x}² ＋ ${p}×${x} ＋ ${q} ＝ <b>${x * x + p * x + q}</b><br>(${x}＋${pr[0]})×(${x}＋${pr[1]}) ＝ <b>${(x + pr[0]) * (x + pr[1])}</b>`
      : `x ＝ ${x} のとき　${x}² ＋ ${p}×${x} ＋ ${q} ＝ <b>${x * x + p * x + q}</b>`;
  }
  redraw();
}

// ---------- 操作 ----------

FACTORS.forEach(([p, q], i) => {
  const o = document.createElement('option');
  o.value = i;
  o.textContent = `x² ＋ ${p}x ＋ ${q}`;
  $('factorSel').append(o);
});
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.mode; update(); }));
$('aRange').addEventListener('input', (e) => { state.a = Number(e.target.value); update(); });
$('bRange').addEventListener('input', (e) => { state.b = Number(e.target.value); update(); });
$('xRange').addEventListener('input', (e) => { state.x = Number(e.target.value); update(); });
$('factorSel').addEventListener('change', (e) => { state.f = Number(e.target.value); state.pair = null; update(); });

new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('area-expansion', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    const num = (k, lo, hi) => (v[k] === null || v[k] === '' || !Number.isFinite(Number(v[k])) ? null : Math.max(lo, Math.min(hi, Math.round(Number(v[k])))));
    if (num('a', 1, 6) !== null) state.a = num('a', 1, 6);
    if (num('b', 1, 6) !== null) state.b = num('b', 1, 6);
    if (v.factor !== '' && v.factor !== null && v.factor !== undefined) { state.f = Number(v.factor); state.pair = null; }
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.mode && !!v.lock && b.dataset.mode !== v.mode; });
  $('aRange').disabled = !!v.lock;
  $('bRange').disabled = !!v.lock;
  $('factorSel').disabled = !!v.lock;
  lesson.formula = v.formula;
  update();
});
