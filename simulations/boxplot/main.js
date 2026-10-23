'use strict';

/*
 * 箱ひげ図と四分位数（中2 D(1)）
 * データを小さい順に並べ → 中央値 → 前半・後半の中央値（四分位数）→ 箱ひげ図、と1つずつ進める。
 * 「対応させる」モードでは、3つのヒストグラムと箱ひげ図を見くらべて、同じデータの組を考える。
 */

const { Plane, Sketch, COLORS, niceStep, redrawer } = window.Plot;
const S = window.Stats;
const $ = (id) => document.getElementById(id);

const DATA_IDS = ['handball1', 'handball2', 'run50', 'commute', 'test'];
const MATCH_COLORS = [COLORS.main, COLORS.warm, COLORS.second];

// 対応させるモードのデータ（0〜20点の小テスト3回分。形がちがう）
const MATCH = (() => {
  const make = (seed, gen) => {
    const r = S.rng(seed);
    return Array.from({ length: 34 }, () => Math.min(20, Math.max(0, Math.round(gen(r)))));
  };
  return [
    { name: '1回目', values: make(41, (r) => S.normal(r, 10.5, 2.6)) },                  // 左右対称
    { name: '2回目', values: make(42, (r) => 20.5 - Math.exp(S.normal(r, 1.1, 0.75))) }, // 高い方にかたよる
    { name: '3回目', values: S.dataset('test').values },                                // 山が2つ
  ];
})();

const state = {
  mode: 'one',
  data: 'handball1',
  stage: 4,
  hist: true,
  order: [0, 1, 2],   // ア・イ・ウ に並べるデータの順
  answer: false,
};
const lesson = { values: 'show' };

const plane = new Plane($('plane'), { xmin: 0, xmax: 40, ymin: 0, ymax: 10, equal: false, pad: { l: 34, r: 20, t: 12, b: 34 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });

const ds = () => S.dataset(state.data);

// ---------- 描画の部品 ----------

function xAxis(lo, hi, unit) {
  const { ctx } = plane;
  const y = 0.5;
  plane.segment(lo, y, hi, y, { color: COLORS.ink, width: 1.6 });
  const step = niceStep(hi - lo, plane.w / 60);
  ctx.save();
  ctx.font = `13px ${window.Plot.FONT}`;
  ctx.fillStyle = COLORS.soft;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let x = Math.ceil(lo / step) * step; x <= hi + 1e-9; x += step) {
    plane.segment(x, y, x, y - 0.12, { color: COLORS.ink, width: 1 });
    ctx.fillText(S.fmt(x, 2), plane.X(x), plane.Y(y) + 6);
  }
  ctx.textAlign = 'right';
  ctx.fillText(`（${unit}）`, plane.X(hi), plane.Y(y) + 20);
  ctx.restore();
}

// ヒストグラムを y0〜y1 の高さにおさめてかく
function histogram(values, width, start, y0, y1, color) {
  const cls = S.classes(values, width, start);
  const max = Math.max(...cls.map((c) => c.count));
  for (const c of cls) {
    if (!c.count) continue;
    plane.rect(c.from, y0, c.to, y0 + (c.count / max) * (y1 - y0), { fill: `${color}44`, stroke: color, width: 1.3 });
  }
  plane.segment(cls[0].from, y0, cls[cls.length - 1].to, y0, { color: COLORS.soft, width: 1 });
}

function boxplot(q, yc, h, color, opts = {}) {
  plane.segment(q.min, yc, q.q1, yc, { color, width: 2.5 });
  plane.segment(q.q3, yc, q.max, yc, { color, width: 2.5 });
  plane.segment(q.min, yc - h * 0.3, q.min, yc + h * 0.3, { color, width: 2.5 });
  plane.segment(q.max, yc - h * 0.3, q.max, yc + h * 0.3, { color, width: 2.5 });
  plane.rect(q.q1, yc - h / 2, q.q3, yc + h / 2, { fill: opts.fill || '#ffffff', stroke: color, width: 2.5 });
  plane.segment(q.q2, yc - h / 2, q.q2, yc + h / 2, { color: opts.medColor || color, width: 3.5 });
  if (opts.mean !== undefined) plane.text('+', opts.mean, yc, { color, bold: true, align: 'center', size: 18, bg: false });
}

function rowLabel(text, x, y, color) {
  plane.text(text, x, y, { color, bold: true, size: 18, align: 'right', dx: -10 });
}

// ---------- 箱ひげ図をつくる ----------

function drawOne() {
  const d = ds();
  const q = S.quartiles(d.values);
  const w = d.width;
  const lo = Math.floor(q.min / w) * w - w;
  const hi = Math.ceil(q.max / w) * w + w;
  plane.setView({ xmin: lo, xmax: hi, ymin: 0, ymax: 10 });
  plane.begin();
  xAxis(lo, hi, d.unit);

  if (state.hist) histogram(d.values, w, Math.floor(q.min / w) * w, 4.6, 9.4, COLORS.main);
  else plane.text('ヒストグラム（隠してあります）', (lo + hi) / 2, 7, { color: COLORS.soft, align: 'center' });

  const st = state.stage;
  const vline = (x, color, label, dy) => {
    plane.segment(x, 0.5, x, 9.7, { color, width: 2, dash: [6, 5] });
    if (lesson.values === 'show') plane.text(label, x, 9.7, { color, bold: true, align: 'center', dy, size: 13 });
  };
  if (st >= 2) vline(q.q2, COLORS.second, `中央値 ${S.fmt(q.q2, 2)}`, 0);
  if (st >= 3) {
    vline(q.q1, COLORS.ink, `Q1 ${S.fmt(q.q1, 2)}`, 0);
    vline(q.q3, COLORS.ink, `Q3 ${S.fmt(q.q3, 2)}`, 0);
  }
  if (st >= 4) boxplot(q, 2.2, 1.6, COLORS.main, { medColor: COLORS.second });
  else {
    // 箱ひげ図をかく前は、データを点で並べておく
    // 同じ値は上に積む（ドットプロット）
    const seen = {};
    q.sorted.forEach((v) => {
      const k = (seen[v] = (seen[v] || 0) + 1) - 1;
      plane.point(v, 1.2 + k * 0.42, { r: 5, color: st >= 1 ? COLORS.main : COLORS.soft });
    });
  }
  sketch.draw();
}

// ---------- ヒストグラムと対応させる ----------

function drawMatch() {
  plane.setView({ xmin: -1.2, xmax: 23, ymin: 0, ymax: 13 });
  plane.begin();
  xAxis(0, 22, '点');
  const labelsH = ['A', 'B', 'C'];
  const labelsB = ['ア', 'イ', 'ウ'];
  MATCH.forEach((m, i) => {
    const y0 = 12.6 - (i + 1) * 2.6;
    if (state.hist) histogram(m.values, 2, 0, y0 + 0.2, y0 + 2.3, MATCH_COLORS[i]);
    rowLabel(labelsH[i], 0, y0 + 1.2, MATCH_COLORS[i]);
  });
  if (!state.hist) plane.text('ヒストグラム（隠してあります）', 11, 8.6, { color: COLORS.soft, align: 'center' });
  plane.segment(-1, 4.65, 22.5, 4.65, { color: COLORS.grid, width: 2 });
  state.order.forEach((di, j) => {
    const yc = 3.9 - j * 1.2;
    const color = state.answer ? MATCH_COLORS[di] : COLORS.ink;
    boxplot(S.quartiles(MATCH[di].values), yc, 0.75, color);
    rowLabel(labelsB[j], 0, yc, color);
  });
  sketch.draw();
}

function draw() {
  if (state.mode === 'match') drawMatch();
  else drawOne();
}
const redraw = redrawer(draw);

// ---------- 数値・カード ----------

function renderCards() {
  const d = ds();
  const st = state.stage;
  const q = S.quartiles(d.values);
  const vals = st >= 1 ? q.sorted : d.values;
  const n = vals.length;
  const half = Math.floor(n / 2);
  const medIdx = n % 2 ? [half] : [half - 1, half];
  const qIdx = (offset) => (half % 2 ? [offset + (half - 1) / 2] : [offset + half / 2 - 1, offset + half / 2]);
  const q1Idx = qIdx(0);
  const q3Idx = qIdx(n - half);
  const box = $('cards');
  box.textContent = '';
  vals.forEach((v, i) => {
    if (st >= 2 && n % 2 === 0 && i === half) box.append(Object.assign(document.createElement('i'), { className: 'mid' }));
    const s = document.createElement('span');
    s.textContent = S.fmt(v, d.digits);
    if (st >= 3) {
      if (i < half) s.classList.add('lower');
      if (i >= n - half) s.classList.add('upper');
      if (q1Idx.includes(i) || q3Idx.includes(i)) s.classList.add('q');
    }
    if (st >= 2 && medIdx.includes(i)) s.classList.add('med');
    box.append(s);
  });
  const titles = [
    `データ（${n} 人・調べた順）`,
    `小さい順に並べた（${n} 人）`,
    `中央値：${n % 2 ? `${half + 1} 番目の値` : `${half} 番目と ${half + 1} 番目の平均`}`,
    `前半 ${half} 人・後半 ${half} 人のそれぞれの中央値が 第1・第3四分位数${n % 2 ? '（中央値は前半にも後半にも入れない）' : ''}`,
    '最小値・第1四分位数・中央値・第3四分位数・最大値 で箱ひげ図をかく',
  ];
  $('cardsTitle').textContent = titles[st];
}

function renderFive() {
  const hidden = lesson.values !== 'show';
  const t = $('five');
  if (state.mode === 'match') { t.textContent = ''; $('iqr').textContent = ''; return; }
  const d = ds();
  const q = S.quartiles(d.values);
  const st = state.stage;
  const known = { min: st >= 1, q1: st >= 3, q2: st >= 2, q3: st >= 3, max: st >= 1 };
  const names = [['min', '最小値'], ['q1', '第1四分位数'], ['q2', '中央値'], ['q3', '第3四分位数'], ['max', '最大値']];
  t.innerHTML = `<tr>${names.map(([, n]) => `<th>${n}</th>`).join('')}</tr>`;
  const tr = document.createElement('tr');
  for (const [k] of names) {
    const td = document.createElement('td');
    const text = S.fmt(q[k], 2);
    if (!known[k]) td.textContent = '';
    else if (hidden) {
      td.textContent = '？';
      td.classList.add('reveal');
      td.title = '押すと開きます';
      td.addEventListener('click', () => { td.textContent = text; td.classList.remove('reveal'); });
    } else td.textContent = text;
    tr.append(td);
  }
  t.append(tr);
  $('iqr').innerHTML = st >= 3
    ? `四分位範囲 ＝ Q3 − Q1 ＝ <b>${hidden ? '？' : S.fmt(q.q3 - q.q1, 2)}</b>　範囲 ＝ <b>${hidden ? '？' : S.fmt(q.max - q.min, 2)}</b> ${d.unit}`
    : '四分位範囲 ＝ 第3四分位数 − 第1四分位数';
}

function update() {
  const one = state.mode === 'one';
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.mode === state.mode));
  $('dataPanel').hidden = !one;
  $('numPanel').hidden = !one;
  $('cardsBox').hidden = !one;
  $('matchPanel').hidden = one;
  $('answerBtn').hidden = one;
  $('answerBtn').textContent = state.answer ? '答えを隠す' : '答えを見る';
  $('histChk').checked = state.hist;
  $('dataSel').value = state.data;
  document.querySelectorAll('#process li').forEach((li) => {
    const s = Number(li.dataset.stage);
    li.classList.toggle('done', s < state.stage);
    li.classList.toggle('now', s === state.stage);
  });
  $('prevBtn').disabled = state.stage <= 0;
  $('nextBtn').disabled = state.stage >= 4;
  $('allBtn').disabled = state.stage >= 4;
  const labelsB = ['ア', 'イ', 'ウ'];
  $('matchAnswer').innerHTML = state.answer
    ? ['A', 'B', 'C'].map((h, i) => `<b style="color:${MATCH_COLORS[i]}">${h} → ${labelsB[state.order.indexOf(i)]}</b>`).join('　')
    : '答え：？';
  if (one) renderCards();
  renderFive();
  redraw();
}

// ---------- 操作 ----------

for (const id of DATA_IDS) {
  const o = document.createElement('option');
  o.value = id;
  o.textContent = S.DATASETS[id].title;
  $('dataSel').append(o);
}
$('dataSel').addEventListener('change', (e) => { state.data = e.target.value; sketch.clear(); update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => {
  state.mode = b.dataset.mode;
  sketch.clear();
  update();
}));
$('prevBtn').addEventListener('click', () => { state.stage = Math.max(0, state.stage - 1); update(); });
$('nextBtn').addEventListener('click', () => { state.stage = Math.min(4, state.stage + 1); update(); });
$('allBtn').addEventListener('click', () => { state.stage = 4; update(); });
$('histChk').addEventListener('change', (e) => { state.hist = e.target.checked; update(); });
$('answerBtn').addEventListener('click', () => { state.answer = !state.answer; update(); });
function shuffle() {
  // 同じ並び（A→ア, B→イ, C→ウ）にならないように並べかえる
  let o;
  do { o = [0, 1, 2].sort(() => Math.random() - 0.5); } while (o.every((v, i) => v === i));
  state.order = o;
  state.answer = false;
}
$('shuffleBtn').addEventListener('click', () => { shuffle(); update(); });

function setPredictMode(on) {
  sketch.enabled = on;
  $('predictBtn').setAttribute('aria-pressed', String(on));
  $('plane').style.cursor = on ? 'crosshair' : '';
}
$('predictBtn').addEventListener('click', () => setPredictMode(!sketch.enabled));
$('clearPredictBtn').addEventListener('click', () => sketch.clear());

shuffle();
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('boxplot', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    if (v.dataset) state.data = v.dataset;
    state.stage = v.process === 'step' ? 0 : 4;
    state.hist = v.hist !== 'hide';
    state.answer = false;
    // 予想は、新しくかき始めるとき・使わないときだけ消す（確かめるステップでは残してくらべる）
    if (v.predict !== 'on') sketch.clear();
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.mode && !!v.modeLock && b.dataset.mode !== v.mode; });
  $('dataSel').disabled = !!v.datasetLock;
  $('histChk').disabled = v.hist === 'hide';
  if (v.hist === 'hide') state.hist = false;
  $('answerBtn').disabled = !v.answer;
  if (!v.answer) state.answer = false;
  lesson.values = v.values;
  $('predictTools').hidden = v.predict === 'off';
  if (v.predict === 'off') setPredictMode(false);
  else if (entered) setPredictMode(v.predict === 'start');
  update();
});
