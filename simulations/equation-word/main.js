'use strict';

/*
 * 一次方程式の利用（中1 A(3)）
 * 過不足・速さ（追いつき）・割引き・代金・年齢の問題で、数量の関係を図と表に整理し、方程式をつくって解く。
 * 問題の数をスライダーで変えると問題がつくりかわる。解が問題に合っているか（人数が整数か、負でないか など）も確かめる。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const X = '<i>x</i>';
const f = (v) => fmt(v, 3).replace('-', '−');

const PROBS = {
  pencil: {
    name: '過不足（鉛筆を配る）',
    params: [['a', '1人に配る本数（少ないとき）', 1, 8, 1, 3], ['b', '余る本数', 0, 30, 1, 8], ['c', '1人に配る本数（多いとき）', 2, 10, 1, 5], ['d', '足りない本数', 0, 30, 1, 4]],
    text: (p) => `鉛筆を子どもに配ります。1人に <b>${p.a}</b> 本ずつ配ると <b>${p.b}</b> 本余り、<b>${p.c}</b> 本ずつ配ると <b>${p.d}</b> 本足りません。子どもの人数と鉛筆の本数を求めましょう。`,
    eq: (p) => `${p.a}${X} ＋ ${p.b} ＝ ${p.c}${X} − ${p.d}`,
    solve: (p) => (p.b + p.d) / (p.c - p.a),
    ans: (p, x) => `子ども ${f(x)} 人、鉛筆 ${f(p.a * x + p.b)} 本`,
    check: (p, x) => (p.c <= p.a ? '多いときの本数を、少ないときより大きくしてください' : Number.isInteger(Math.round(x * 1e9) / 1e9) && x > 0 ? '' : '人数が整数にならないので、この問題は成り立ちません'),
    table: (p) => [['', '1人あたり', '人数', '鉛筆の本数'], ['少なく配る', `${p.a} 本`, X, `${p.a}${X} ＋ ${p.b}`], ['多く配る', `${p.c} 本`, X, `${p.c}${X} − ${p.d}`]],
  },
  chase: {
    name: '速さ（弟に追いつく）',
    params: [['a', '弟の速さ〔m/分〕', 40, 120, 10, 60], ['t', '兄が出るまでの時間〔分〕', 1, 20, 1, 10], ['b', '兄の速さ〔m/分〕', 60, 300, 10, 180]],
    text: (p) => `弟が家を出て分速 <b>${p.a}</b> m で歩いていきました。その <b>${p.t}</b> 分後に、兄が分速 <b>${p.b}</b> m で同じ道を追いかけました。兄は出発してから何分後に弟に追いつきますか。`,
    eq: (p) => `${p.b}${X} ＝ ${p.a}(${X} ＋ ${p.t})`,
    solve: (p) => (p.a * p.t) / (p.b - p.a),
    ans: (p, x) => `${f(x)} 分後（家から ${f(p.b * x)} m の所）`,
    check: (p) => (p.b <= p.a ? '兄の方が速くないと追いつけません' : ''),
    table: (p) => [['', '速さ', '時間', '道のり'], ['弟', `分速 ${p.a} m`, `(${X} ＋ ${p.t}) 分`, `${p.a}(${X} ＋ ${p.t}) m`], ['兄', `分速 ${p.b} m`, `${X} 分`, `${p.b}${X} m`]],
  },
  discount: {
    name: '割合（定価の何割引き）',
    params: [['a', '何割引きか', 1, 9, 1, 2], ['b', '売り値〔円〕', 100, 5000, 10, 960]],
    text: (p) => `ある品物を定価の <b>${p.a}</b> 割引きで買ったら、<b>${p.b}</b> 円でした。定価はいくらですか。`,
    eq: (p) => `${X} × (1 − ${fmt(p.a / 10, 1)}) ＝ ${p.b}`,
    solve: (p) => p.b / (1 - p.a / 10),
    ans: (p, x) => `定価 ${f(x)} 円`,
    check: (p, x) => (Math.abs(x - Math.round(x)) < 1e-9 ? '' : '定価が1円単位にならない（ふつうはこうならない）'),
    table: (p) => [['', '割合', '金額'], ['定価', '1', `${X} 円`], ['割引き', fmt(p.a / 10, 1), `${fmt(p.a / 10, 1)}${X} 円`], ['売り値', fmt(1 - p.a / 10, 1), `${p.b} 円`]],
  },
  fruit: {
    name: '代金（りんごとみかん）',
    params: [['a', 'りんご1個の値段〔円〕', 80, 250, 10, 150], ['b', 'みかん1個の値段〔円〕', 30, 120, 10, 60], ['n', '合わせた個数', 2, 20, 1, 12], ['c', '代金の合計〔円〕', 100, 4000, 10, 1170]],
    text: (p) => `1個 <b>${p.a}</b> 円のりんごと1個 <b>${p.b}</b> 円のみかんを、合わせて <b>${p.n}</b> 個買ったら、代金は <b>${p.c}</b> 円でした。りんごを何個買いましたか。`,
    eq: (p) => `${p.a}${X} ＋ ${p.b}(${p.n} − ${X}) ＝ ${p.c}`,
    solve: (p) => (p.c - p.b * p.n) / (p.a - p.b),
    ans: (p, x) => `りんご ${f(x)} 個、みかん ${f(p.n - x)} 個`,
    check: (p, x) => (p.a === p.b ? '値段がちがわないと決まりません' : Math.abs(x - Math.round(x)) > 1e-9 || x < 0 || x > p.n ? '個数が 0〜合計 の整数にならないので、この問題は成り立ちません' : ''),
    table: (p) => [['', '1個の値段', '個数', '代金'], ['りんご', `${p.a} 円`, X, `${p.a}${X} 円`], ['みかん', `${p.b} 円`, `${p.n} − ${X}`, `${p.b}(${p.n} − ${X}) 円`], ['合計', '', String(p.n), `${p.c} 円`]],
  },
  age: {
    name: '年齢（何年後に何倍）',
    params: [['a', '父の年齢', 25, 60, 1, 40], ['b', '子の年齢', 1, 20, 1, 8], ['k', '何倍になるか', 2, 6, 1, 3]],
    text: (p) => `いま父は <b>${p.a}</b> 歳、子は <b>${p.b}</b> 歳です。父の年齢が子の年齢の <b>${p.k}</b> 倍になるのは何年後ですか。`,
    eq: (p) => `${p.a} ＋ ${X} ＝ ${p.k}(${p.b} ＋ ${X})`,
    solve: (p) => (p.a - p.k * p.b) / (p.k - 1),
    ans: (p, x) => (x >= 0 ? `${f(x)} 年後（父 ${f(p.a + x)} 歳、子 ${f(p.b + x)} 歳）` : `x ＝ ${f(x)}、つまり ${f(-x)} 年前`),
    check: (p, x) => (x < 0 ? '解が負の数：「何年後」の問題としては合わない（何年前ならよい）' : Math.abs(x - Math.round(x)) > 1e-9 ? '整数にならない' : ''),
    table: (p) => [['', 'いま', `${X} 年後`], ['父', `${p.a} 歳`, `${p.a} ＋ ${X}`], ['子', `${p.b} 歳`, `${p.b} ＋ ${X}`]],
  },
};
const state = { prob: 'pencil', p: Object.fromEntries(Object.entries(PROBS).map(([k, P]) => [k, Object.fromEntries(P.params.map(([key, , , , , d]) => [key, d]))])), time: 0 };
const lesson = { answer: 'show', eq: 'show', probLock: false, valLock: false };

// ---------- 図 ----------
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 10, ymin: 0, ymax: 5, pad: { l: 12, r: 12, t: 12, b: 12 } });
function draw() {
  const P = PROBS[state.prob], p = state.p[state.prob], x = P.solve(p);
  const hidden = lesson.answer !== 'show';
  plane.begin();
  if (state.prob === 'pencil') {
    // x 人ぶんのかたまり（人数がわからないときは「？人」）
    const n = Number.isFinite(x) && x > 0 && x <= 15 && Number.isInteger(Math.round(x * 1e9) / 1e9) ? Math.round(x) : 4;
    const W = n * p.c + Math.max(p.b, 0) + 2;
    plane.setView({ xmin: -0.5, xmax: W + 0.5, ymin: 0, ymax: 6 });
    plane.begin();
    const row = (y, per, extra, col, label) => {
      for (let i = 0; i < n; i++) {
        plane.rect(i * per, y, (i + 1) * per, y + 1, { fill: i % 2 ? 'rgba(31,122,209,0.25)' : 'rgba(31,122,209,0.12)', stroke: col, width: 1.5 });
        plane.text(`${per}`, i * per + per / 2, y + 0.5, { align: 'center', size: 11, bg: false });
      }
      if (extra > 0) { plane.rect(n * per, y, n * per + extra, y + 1, { fill: 'rgba(35,136,91,0.3)', stroke: COLORS.second, width: 1.5 }); plane.text(`余り ${extra}`, n * per + extra / 2, y + 0.5, { align: 'center', size: 11, bold: true, bg: false }); }
      if (extra < 0) { plane.rect(n * per + extra, y, n * per, y + 1, { fill: 'rgba(208,64,43,0.12)', stroke: COLORS.red, width: 1.5, dash: [4, 3] }); plane.text(`不足 ${-extra}`, n * per + extra / 2, y + 0.5, { align: 'center', size: 11, bold: true, color: COLORS.red, bg: false }); }
      plane.text(label, 0, y + 1, { dy: -10, size: 12, color: COLORS.soft });
    };
    row(3.6, p.a, p.b, COLORS.main, `${p.a} 本ずつ（${hidden ? '？' : n} 人）`);
    row(0.8, p.c, -p.d, COLORS.main, `${p.c} 本ずつ（${hidden ? '？' : n} 人）`);
    const tot = n * p.a + p.b;
    plane.segment(tot, 0.4, tot, 5.2, { color: COLORS.warm, width: 2, dash: [6, 4] });
    plane.text(hidden ? '鉛筆の全部の本数' : `鉛筆 ${tot} 本`, tot, 5.2, { dy: -8, align: 'center', color: COLORS.warm, bold: true, size: 12 });
    return;
  }
  if (state.prob === 'chase') {
    const T = Math.max(1, Number.isFinite(x) && x > 0 ? x * 1.4 : 30);
    $('timeR').max = Math.ceil(T);
    const t = Math.min(state.time, T);
    const D = p.a * (T + p.t);
    plane.setView({ xmin: -D * 0.04, xmax: D * 1.06, ymin: 0, ymax: 5 });
    plane.begin();
    plane.segment(0, 2, D, 2, { color: COLORS.ink, width: 3 });
    plane.text('家', 0, 2, { dy: 16, align: 'center', bold: true });
    const yo = p.a * (t + p.t), el = p.b * t;
    plane.point(yo, 2.6, { r: 8, color: COLORS.main, label: `弟 ${fmt(yo, 0)} m`, labelColor: COLORS.main });
    plane.point(el, 1.4, { r: 8, color: COLORS.red, label: `兄 ${fmt(el, 0)} m`, labelColor: COLORS.red, dy: 26 });
    if (!hidden && Number.isFinite(x) && x > 0) {
      plane.segment(p.b * x, 0.6, p.b * x, 3.4, { color: COLORS.warm, width: 2, dash: [6, 4] });
      plane.text(`追いつく所 ${fmt(p.b * x, 0)} m`, p.b * x, 3.4, { dy: -10, align: 'center', color: COLORS.warm, bold: true, size: 12 });
    }
    plane.text(`兄が出発してから ${fmt(t, 1)} 分`, D * 0.5, 4.5, { align: 'center', bold: true });
    return;
  }
  if (state.prob === 'discount') {
    const price = Number.isFinite(x) ? x : 1000;
    plane.setView({ xmin: -0.3, xmax: 10.6, ymin: 0, ymax: 5 });
    plane.begin();
    plane.rect(0, 2.6, 10, 3.8, { fill: 'rgba(31,122,209,0.15)', stroke: COLORS.main, width: 2 });
    plane.text(`定価 ${hidden ? 'x' : f(price)} 円（1）`, 5, 3.2, { align: 'center', bold: true, bg: false });
    plane.rect(0, 0.8, 10 - p.a, 2, { fill: 'rgba(35,136,91,0.25)', stroke: COLORS.second, width: 2 });
    plane.rect(10 - p.a, 0.8, 10, 2, { fill: 'rgba(208,64,43,0.12)', stroke: COLORS.red, width: 1.5, dash: [4, 3] });
    plane.text(`売り値 ${p.b} 円（${fmt(1 - p.a / 10, 1)}）`, (10 - p.a) / 2, 1.4, { align: 'center', bold: true, bg: false, size: 12 });
    plane.text(`${p.a} 割引き`, 10 - p.a / 2, 1.4, { align: 'center', color: COLORS.red, bg: false, size: 12 });
    for (let i = 1; i < 10; i++) plane.segment(i, 2.6, i, 3.8, { color: 'rgba(31,122,209,0.3)', width: 1 });
    return;
  }
  if (state.prob === 'fruit') {
    const n = p.n, k = Number.isFinite(x) ? Math.max(0, Math.min(n, x)) : n / 2;
    plane.setView({ xmin: -0.5, xmax: n + 0.5, ymin: 0, ymax: 5 });
    plane.begin();
    for (let i = 0; i < n; i++) {
      const apple = !hidden && i < Math.round(k);
      plane.circle(i + 0.5, 2.5, Math.min(18, 300 / n), { px: true, fill: hidden ? '#e6e9ed' : apple ? '#f2b8ae' : '#fde0b8', color: hidden ? '#c3cad1' : apple ? COLORS.red : COLORS.warm, width: 2 });
    }
    plane.text(hidden ? `合わせて ${n} 個（りんご x 個、みかん ${n} − x 個）` : `りんご ${fmt(k, 2)} 個 ＋ みかん ${fmt(n - k, 2)} 個`, n / 2, 4.2, { align: 'center', bold: true });
    plane.text(`代金の合計 ${p.c} 円`, n / 2, 0.8, { align: 'center', color: COLORS.soft });
    return;
  }
  // 年齢：年数を横軸にした2本の直線
  const xs = Number.isFinite(x) ? x : 10;
  const lo = Math.min(0, xs) - 3, hi = Math.max(0, xs) + 6;
  plane.setView({ xmin: lo, xmax: hi, ymin: 0, ymax: Math.max(p.a + hi, p.k * (p.b + hi)) * 1.05 });
  plane.begin();
  plane.grid();
  plane.axes({ ox: lo });
  plane.func((t) => p.a + t, { color: COLORS.main, from: lo, to: hi });
  plane.func((t) => p.k * (p.b + t), { color: COLORS.red, from: Math.max(lo, -p.b), to: hi, dash: [6, 4] });
  plane.func((t) => p.b + t, { color: COLORS.second, from: Math.max(lo, -p.b), to: hi, width: 2 });
  plane.text('父の年齢', hi, p.a + hi, { align: 'right', dy: -10, color: COLORS.main, bold: true });
  plane.text(`子の年齢の ${p.k} 倍`, hi, p.k * (p.b + hi), { align: 'right', dy: 14, color: COLORS.red, bold: true });
  if (!hidden && Number.isFinite(x)) plane.point(x, p.a + x, { r: 6, color: COLORS.ink, label: `${fmt(x, 2)} 年後` });
}
const redraw = redrawer(draw);

// ---------- 表示 ----------
let built = null;
function build() {
  const P = PROBS[state.prob];
  $('params').innerHTML = P.params.map(([k, label, min, max, step]) => `<div class="label">${label}</div><div class="slider"><span class="name">${k}</span><input type="range" id="p-${k}" min="${min}" max="${max}" step="${step}" data-int aria-label="${label}"><span class="val" id="pv-${k}"></span></div>`).join('');
  for (const [k] of P.params) { Plot.enhanceRange($(`p-${k}`)); $(`p-${k}`).addEventListener('input', (e) => { state.p[state.prob][k] = Number(e.target.value); update(); }); }
}
function update() {
  if (built !== state.prob) { build(); built = state.prob; state.time = 0; }
  const P = PROBS[state.prob], p = state.p[state.prob];
  const hidden = lesson.answer !== 'show';
  $('pSel').value = state.prob; $('pSel').disabled = lesson.probLock;
  for (const [k] of P.params) { $(`p-${k}`).value = p[k]; $(`p-${k}`).disabled = lesson.valLock; $(`pv-${k}`).textContent = p[k]; }
  $('prob').innerHTML = P.text(p);
  hideable($('eq'), P.eq(p), lesson.eq !== 'show');
  const x = P.solve(p);
  const bad = P.check(p, x);
  $('sol').innerHTML = '解：<b></b>';
  hideable($('sol').querySelector('b'), Number.isFinite(x) ? `${X} ＝ ${f(x)}　→　${P.ans(p, x)}` : '解けません', hidden);
  $('chk').className = `check-msg ${bad ? 'ng' : 'ok'}`;
  $('chk').textContent = hidden ? '' : bad ? `⚠ ${bad}` : '✔ 解は問題に合っています';
  const rows = P.table(p);
  $('tbl').innerHTML = rows.map((r, i) => `<tr>${r.map((c) => (i === 0 ? `<th>${c}</th>` : `<td>${c}</td>`)).join('')}</tr>`).join('');
  $('timeRow').hidden = state.prob !== 'chase';
  $('timeR').value = state.time;
  $('timeV').textContent = `${fmt(state.time, 1)} 分`;
  redraw();
}
for (const [k, P] of Object.entries(PROBS)) { const o = document.createElement('option'); o.value = k; o.textContent = P.name; $('pSel').append(o); }
$('pSel').addEventListener('change', (e) => { state.prob = e.target.value; update(); });
$('timeR').addEventListener('input', (e) => { state.time = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('equation-word', (v, { entered }) => {
  if (entered) {
    if (v.prob && PROBS[v.prob]) state.prob = v.prob;
    const P = PROBS[state.prob];
    P.params.forEach(([k, , min, max], i) => {
      const n = Number(v[`p${i + 1}`]);
      if (v[`p${i + 1}`] !== null && v[`p${i + 1}`] !== '' && Number.isFinite(n)) state.p[state.prob][k] = Math.min(max, Math.max(min, n));
    });
    state.time = 0;
  }
  lesson.probLock = !!v.probLock;
  lesson.valLock = !!v.valLock;
  lesson.answer = v.answer;
  lesson.eq = v.eq;
  update();
});
