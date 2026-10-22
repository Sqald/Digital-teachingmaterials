'use strict';

/*
 * 文字式と規則性（中1 A(2) 文字を用いた式）
 * マッチ棒や碁石を規則的に並べるとき、n 番目の個数を、いろいろな数え方で文字式に表す。
 * 数え方がちがっても、式を整理すると同じ式になる。
 */

const { Plane, hideable, COLORS, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const GROUP = ['#1f7ad1', '#e2703a', '#23885b', '#8a4fd1', '#d0402b'];

// 棒：{ a:[x,y], b:[x,y], g: 色の番号 }、碁石：{ p:[x,y], g, twice: 2回数える点 }
const PATTERNS = {
  squares: {
    unit: '本', thing: 'マッチ棒', nName: '正方形の数', min: 1,
    count: (n) => 3 * n + 1,
    simple: '3n＋1',
    methods: [
      { name: 'はじめの1本＋3本ずつ', expr: '1 ＋ 3 × n', g: (e) => (e.kind === 'v' && e.i === 0 ? 0 : 1 + (e.sq % 2)) },
      { name: '正方形ごとに4本、重なりをひく', expr: '4 × n − (n − 1)', g: (e) => (e.kind === 'v' && e.i > 0 && e.i < e.n ? 4 : 1 + (e.sq % 2)) },
      { name: '横の棒と たての棒', expr: '2 × n ＋ (n ＋ 1)', g: (e) => (e.kind === 'h' ? 0 : 2) },
    ],
    build(n) {
      const out = [];
      for (let i = 0; i < n; i++) {
        out.push({ a: [i, 1], b: [i + 1, 1], kind: 'h', sq: i });
        out.push({ a: [i, 0], b: [i + 1, 0], kind: 'h', sq: i });
      }
      for (let i = 0; i <= n; i++) out.push({ a: [i, 0], b: [i, 1], kind: 'v', i, sq: Math.max(0, i - 1), n });
      return out;
    },
  },
  triangles: {
    unit: '本', thing: 'マッチ棒', nName: '三角形の数', min: 1,
    count: (n) => 2 * n + 1,
    simple: '2n＋1',
    methods: [
      { name: 'はじめの1本＋2本ずつ', expr: '1 ＋ 2 × n', g: (e) => (e.kind === 's' && e.i === 0 ? 0 : 1 + (e.tri % 2)) },
      { name: '三角形ごとに3本、重なりをひく', expr: '3 × n − (n − 1)', g: (e) => (e.kind === 's' && e.i > 0 && e.i < e.n ? 4 : 1 + (e.tri % 2)) },
      { name: '横の棒と ななめの棒', expr: 'n ＋ (n ＋ 1)', g: (e) => (e.kind === 'h' ? 0 : 2) },
    ],
    build(n) {
      const h = 0.87;
      const B = (j) => [j, 0], T = (j) => [j + 0.5, h];
      const out = [];
      for (let k = 0; k < n; k++) {
        const m = Math.floor(k / 2);
        if (k % 2 === 0) out.push({ a: B(m), b: B(m + 1), kind: 'h', tri: k });
        else out.push({ a: T(m), b: T(m + 1), kind: 'h', tri: k });
      }
      for (let i = 0; i <= n; i++) {
        const seg = i % 2 === 0 ? { a: B(i / 2), b: T(i / 2) } : { a: T((i - 1) / 2), b: B((i + 1) / 2) };
        out.push({ ...seg, kind: 's', i, n, tri: Math.max(0, i - 1) });
      }
      return out;
    },
  },
  stones: {
    unit: '個', thing: '碁石', nName: '1辺の碁石の数', min: 2,
    count: (n) => 4 * (n - 1),
    simple: '4n−4',
    methods: [
      { name: '1辺から1個ずつ除いて4組', expr: '4 × (n − 1)', g: (s) => s.side },
      { name: '1辺 n 個が4辺、かどの重なりをひく', expr: '4 × n − 4', g: (s) => (s.corner ? 4 : 0) },
      { name: 'かどの4個と、かど以外', expr: '4 × (n − 2) ＋ 4', g: (s) => (s.corner ? 1 : 0) },
      { name: '上下の2列と、左右のかど以外', expr: '2 × n ＋ 2 × (n − 2)', g: (s) => (s.y === 0 || s.y === s.n - 1 ? 0 : 2) },
    ],
    build(n) {
      const out = [];
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          if (x !== 0 && y !== 0 && x !== n - 1 && y !== n - 1) continue;
          // 4組に分ける：下の辺（右はし以外）・右の辺（上はし以外）・上の辺（左はし以外）・左の辺（下はし以外）
          let side;
          if (y === 0 && x < n - 1) side = 0;
          else if (x === n - 1 && y < n - 1) side = 1;
          else if (y === n - 1 && x > 0) side = 2;
          else side = 3;
          const corner = (x === 0 || x === n - 1) && (y === 0 || y === n - 1);
          out.push({ p: [x, y], side, corner, x, y, n });
        }
      }
      return out;
    },
  },
};

const state = { pattern: 'squares', n: 4, method: 0 };
const lesson = { formula: 'show', count: 'show', table: 'show' };

const plane = new Plane($('plane'), { xmin: -1, xmax: 11, ymin: -1, ymax: 2 });
const pat = () => PATTERNS[state.pattern];

function draw() {
  const P = pat();
  const n = state.n;
  const m = P.methods[state.method];
  const items = P.build(n);
  if (state.pattern === 'stones') plane.setView({ xmin: -1, xmax: n, ymin: -1, ymax: n });
  else plane.setView({ xmin: -0.6, xmax: Math.max(4, state.pattern === 'triangles' ? n / 2 + 1 : n) + 0.6, ymin: -0.8, ymax: 1.8 });
  plane.begin();
  for (const it of items) {
    if (it.p) {
      const g = m.g(it);
      plane.circle(it.p[0], it.p[1], 0.36, { fill: GROUP[g % GROUP.length], color: '#1f2933', width: 1.5 });
      if (state.method === 1 && it.corner) plane.text('×2', it.p[0], it.p[1], { align: 'center', bold: true, color: '#fff', size: 12, bg: false });
    } else {
      const g = m.g(it);
      plane.segment(it.a[0], it.a[1], it.b[0], it.b[1], { color: GROUP[g % GROUP.length], width: 7 });
      // マッチの頭
      plane.circle(it.b[0] - (it.b[0] - it.a[0]) * 0.08, it.b[1] - (it.b[1] - it.a[1]) * 0.08, 5, { px: true, fill: '#7a2e1d' });
    }
  }
}
const redraw = redrawer(draw);

function update() {
  const P = pat();
  if (state.n < P.min) state.n = P.min;
  if (state.method >= P.methods.length) state.method = 0;
  document.querySelectorAll('#patternSeg button').forEach((b) => b.classList.toggle('active', b.dataset.pattern === state.pattern));
  $('nRange').min = P.min;
  $('nRange').value = state.n;
  $('nVal').textContent = state.n;
  $('nNote').textContent = `n は${P.nName}です。`;
  $('methods').innerHTML = '';
  P.methods.forEach((m, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.classList.toggle('active', i === state.method);
    b.disabled = methodLocked && i !== state.method;
    b.innerHTML = `${m.name}<br><b>${lesson.formula === 'show' ? m.expr : '？'}</b>`;
    b.addEventListener('click', () => { state.method = i; update(); });
    $('methods').append(b);
  });
  const m = P.methods[state.method];
  const total = P.count(state.n);
  const hiddenF = lesson.formula !== 'show';
  $('formula').innerHTML = `${P.thing}の数 ＝ <span id="expr"></span>`;
  hideable($('expr'), `${m.expr.replace(/n/g, '<i>n</i>')}　＝ ${P.simple.replace('n', '<i>n</i>')}`, hiddenF);
  $('count').innerHTML = `n ＝ ${state.n} のとき：${P.thing} <b></b>`;
  hideable($('count').querySelector('b'), `${total} ${P.unit}`, lesson.count !== 'show');

  $('tableBox').hidden = lesson.table === 'hide';
  const t = $('table');
  const r1 = document.createElement('tr');
  const r2 = document.createElement('tr');
  r1.innerHTML = '<th>n</th>';
  r2.innerHTML = `<th>${P.unit === '本' ? '本数' : '個数'}</th>`;
  for (let k = P.min; k <= P.min + 6; k++) {
    r1.insertAdjacentHTML('beforeend', `<td class="${k === state.n ? 'now' : ''}">${k}</td>`);
    const td = document.createElement('td');
    td.textContent = P.count(k);
    if (k === state.n) td.classList.add('now');
    if (lesson.table === 'hideY') {
      td.classList.add('hidden', 'reveal');
      td.addEventListener('click', () => td.classList.remove('hidden', 'reveal'));
    }
    r2.append(td);
  }
  t.textContent = '';
  t.append(r1, r2);
  $('tableNote').textContent = lesson.table === 'hideY' ? '（押すと開きます）' : '';
  redraw();
}

// ---------- 操作 ----------

let methodLocked = false;
document.querySelectorAll('#patternSeg button').forEach((b) => b.addEventListener('click', () => { state.pattern = b.dataset.pattern; state.method = 0; update(); }));
$('nRange').addEventListener('input', (e) => { state.n = Number(e.target.value); update(); });

new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('matchstick-pattern', (v, { entered }) => {
  if (entered) {
    if (v.pattern) state.pattern = v.pattern;
    const n = v.n === null || v.n === '' ? NaN : Number(v.n);
    if (Number.isFinite(n)) state.n = Math.max(1, Math.min(10, Math.round(n)));
    if (v.method !== '' && v.method !== null && v.method !== undefined) state.method = Number(v.method);
  }
  document.querySelectorAll('#patternSeg button').forEach((b) => { b.disabled = !!v.patternLock && b.dataset.pattern !== state.pattern; });
  $('nRange').disabled = !!v.nLock;
  methodLocked = !!v.methodLock;
  lesson.formula = v.formula;
  lesson.count = v.count;
  lesson.table = v.table;
  update();
});
