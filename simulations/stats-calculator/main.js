'use strict';

/*
 * データの統計計算機（中1 D(1)〜数Ⅰ データの分析・計算ツール）
 * データを入力・はりつけると、平均値・中央値・最頻値・四分位数・分散・標準偏差・外れ値を求め、
 * ヒストグラム（階級の幅と始まりを無段階で）・箱ひげ図・ドットプロットをかく。2つのデータをくらべられる。
 */

const { Plane, hideable, COLORS, fmt, niceStep, redrawer } = window.Plot;
const S = window.Stats;
const $ = (id) => document.getElementById(id);
const CA = COLORS.main, CB = COLORS.warm;

const state = { A: '', B: '', view: 'both', w: 5, start: 0, meanLine: true, outliers: true, autoBins: true };
const lesson = { answer: 'show', calc: 'show', dataLock: false };
let dA = [], dB = [];

function parse(text) {
  const parts = String(text || '').normalize('NFKC').replace(/−/g, '-').split(/[\s,、，;；\t]+/).filter((t) => t !== '');
  const vals = [], bad = [];
  for (const p of parts) { const v = Number(p); if (Number.isFinite(v)) vals.push(v); else bad.push(p); }
  return { vals, bad };
}

function summary(d) {
  if (!d.length) return null;
  const q = S.quartiles(d);
  const n = d.length, sum = S.sum(d), mean = sum / n;
  const dev2 = d.map((x) => (x - mean) ** 2);
  const v = S.sum(dev2) / n;
  const iqr = q.q3 - q.q1;
  const lo = q.q1 - 1.5 * iqr, hi = q.q3 + 1.5 * iqr;
  const out = d.filter((x) => x < lo - 1e-12 || x > hi + 1e-12);
  const inner = q.sorted.filter((x) => x >= lo - 1e-12 && x <= hi + 1e-12);
  // 最頻値（いちばん多く出てくる値）
  const cnt = new Map();
  for (const x of d) cnt.set(x, (cnt.get(x) || 0) + 1);
  const maxc = Math.max(...cnt.values());
  const modes = maxc > 1 ? [...cnt].filter(([, c]) => c === maxc).map(([x]) => x).sort((a, b) => a - b) : [];
  return { n, sum, mean, ...q, iqr, v, sd: Math.sqrt(v), out, lo, hi, wlo: inner[0], whi: inner[inner.length - 1], modes, maxc };
}

// ---------- かく ----------
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 10, ymin: 0, ymax: 10, xLabel: '', yLabel: '度数', pad: { l: 40, r: 16, t: 14, b: 28 } });

function draw() {
  const all = dA.concat(dB);
  plane.begin();
  if (!all.length) { plane.setView({ xmin: 0, xmax: 10, ymin: 0, ymax: 10 }); plane.begin(); plane.text('データを入れてください', 5, 5, { align: 'center', color: COLORS.soft, size: 16 }); return; }
  const sA = summary(dA), sB = summary(dB);
  const mn = Math.min(...all), mx = Math.max(...all);
  const w = state.w;
  const binsA = dA.length ? S.classes(dA, w, state.start) : [];
  const binsB = dB.length ? S.classes(dB, w, state.start) : [];
  const xmin = Math.min(state.start, mn) - w * 0.5, xmax = Math.max(mx, state.start + w) + w * 0.8;
  const showHist = state.view === 'both' || state.view === 'hist';
  const showBox = state.view === 'both' || state.view === 'box';
  const showDot = state.view === 'dot';
  const maxC = Math.max(1, ...binsA.map((b) => b.count), ...binsB.map((b) => b.count));
  const nBox = (sA ? 1 : 0) + (sB ? 1 : 0);
  let ymax, ymin;
  if (showDot) {
    const cnt = new Map();
    for (const x of all) cnt.set(x, (cnt.get(x) || 0) + 1);
    ymax = Math.max(4, ...cnt.values()) + 1; ymin = 0;
  } else if (showHist) { ymax = maxC * 1.18; ymin = showBox ? -ymax * 0.18 * nBox - ymax * 0.04 : 0; }
  else { ymax = nBox * 1.2 + 0.4; ymin = 0; }
  plane.setView({ xmin, xmax, ymin, ymax, yStep: showHist ? niceStep(maxC, 6) : 1 });
  plane.begin();
  plane.grid();
  // 箱ひげ図の場所は白く
  if (ymin < 0) plane.rect(plane.r.xmin, ymin, plane.r.xmax, 0, { fill: '#fff' });
  plane.axes({ yFormat: (y) => (y < 0 || !showHist ? '' : fmt(y)), ox: plane.r.xmin });
  if (showHist) {
    for (const b of binsA) if (b.count) plane.rect(b.from, 0, b.to, b.count, { fill: 'rgba(31,122,209,0.35)', stroke: CA, width: 1.5 });
    for (const b of binsB) if (b.count) plane.rect(b.from, 0, b.to, b.count, { stroke: CB, width: 2.5 });
  }
  if (showDot) {
    // 同じ値は上に積む（A のあとに B を積む）
    const seen = new Map();
    for (const [d, col] of [[dA, CA], [dB, CB]]) {
      for (const x of [...d].sort((a, b) => a - b)) {
        const k = (seen.get(x) || 0) + 1; seen.set(x, k);
        plane.point(x, k - 0.5, { r: 5, color: col });
      }
    }
  }
  const boxes = [];
  if (sA) boxes.push([sA, CA, 'A']);
  if (sB) boxes.push([sB, CB, 'B']);
  if (showBox) {
    const H = showHist ? ymax * 0.12 : 0.7;
    boxes.forEach(([s, col, name], i) => {
      const yc = showHist ? -ymax * 0.04 - ymax * 0.18 * (i + 0.5) : nBox * 1.2 - (i + 0.5) * 1.2;
      const lo = state.outliers ? s.wlo : s.min, hi = state.outliers ? s.whi : s.max;
      plane.segment(lo, yc, s.q1, yc, { color: col, width: 2 });
      plane.segment(s.q3, yc, hi, yc, { color: col, width: 2 });
      plane.segment(lo, yc - H / 3, lo, yc + H / 3, { color: col, width: 2 });
      plane.segment(hi, yc - H / 3, hi, yc + H / 3, { color: col, width: 2 });
      plane.rect(s.q1, yc - H / 2, s.q3, yc + H / 2, { fill: col === CA ? 'rgba(31,122,209,0.18)' : 'rgba(226,112,58,0.18)', stroke: col, width: 2 });
      plane.segment(s.q2, yc - H / 2, s.q2, yc + H / 2, { color: col, width: 3 });
      if (state.outliers) for (const x of s.out) plane.point(x, yc, { r: 4.5, color: col, hollow: true });
      if (state.meanLine && lesson.answer === 'show') plane.text('＋', s.mean, yc, { align: 'center', color: COLORS.ink, bold: true, size: 15 });
      plane.text(name, plane.r.xmin, yc, { dx: -18, align: 'center', bold: true, color: col });
    });
  }
  if (state.meanLine && lesson.answer === 'show' && (showHist || showDot)) {
    for (const [s, col] of boxes) {
      plane.segment(s.mean, 0, s.mean, ymax * 0.97, { color: col, width: 2, dash: [6, 4] });
      plane.segment(s.q2, 0, s.q2, ymax * 0.97, { color: col, width: 1.5, dash: [2, 3] });
    }
  }
}
const redraw = redrawer(draw);

// ---------- 表示 ----------
function syncSliders() {
  const all = dA.concat(dB);
  if (!all.length) return;
  const mn = Math.min(...all), mx = Math.max(...all), range = Math.max(mx - mn, 1e-9);
  const lo = niceStep(range, 40), hi = Math.max(lo * 2, niceStep(range, 2));
  const r = $('wRange');
  r.min = lo; r.max = hi; r.step = lo;
  if (state.autoBins) { state.w = niceStep(range, 7); state.start = Math.floor(mn / state.w) * state.w; state.autoBins = false; }
  state.w = Math.min(hi, Math.max(lo, state.w));
  r.value = state.w;
  const s = $('sRange');
  s.min = Math.floor(mn / state.w) * state.w - state.w; s.max = mn; s.step = lo;
  state.start = Math.min(mn, Math.max(Number(s.min), state.start));
  s.value = state.start;
}

function update() {
  const pa = parse(state.A), pb = parse(state.B);
  dA = pa.vals; dB = pb.vals;
  $('errA').textContent = pa.bad.length ? `数として読めないもの：${pa.bad.slice(0, 5).join('、')}` : '';
  $('errB').textContent = pb.bad.length ? `数として読めないもの：${pb.bad.slice(0, 5).join('、')}` : '';
  for (const [id, k] of [['dataA', 'A'], ['dataB', 'B']]) {
    const t = $(id);
    if (document.activeElement !== t) t.value = state[k];
    t.disabled = lesson.dataLock;
  }
  $('exSel').disabled = lesson.dataLock;
  document.querySelectorAll('#viewSeg button').forEach((b) => b.classList.toggle('active', b.dataset.v === state.view));
  syncSliders();
  const histOn = state.view === 'both' || state.view === 'hist';
  $('wRow').hidden = !histOn; $('sRow').hidden = !histOn;
  $('wVal').textContent = fmt(state.w, 3);
  $('sVal').textContent = fmt(state.start, 3);
  $('meanChk').checked = state.meanLine;
  $('outChk').checked = state.outliers;

  const hidden = lesson.answer !== 'show';
  const sA = summary(dA), sB = summary(dB);
  const rows = [
    ['データの個数', (s) => s.n, false],
    ['合計', (s) => fmt(s.sum, 4), false],
    ['平均値', (s) => fmt(s.mean, 4), true],
    ['中央値（第2四分位数）', (s) => fmt(s.q2, 4), true],
    ['最頻値', (s) => (s.modes.length ? `${s.modes.map((x) => fmt(x, 4)).join('、')}（${s.maxc} 個）` : 'なし（同じ値がない）'), true],
    ['最小値', (s) => fmt(s.min, 4), false],
    ['最大値', (s) => fmt(s.max, 4), false],
    ['範囲', (s) => fmt(s.max - s.min, 4), true],
    ['第1四分位数', (s) => fmt(s.q1, 4), true],
    ['第3四分位数', (s) => fmt(s.q3, 4), true],
    ['四分位範囲', (s) => fmt(s.iqr, 4), true],
    ['分散', (s) => fmt(s.v, 4), true],
    ['標準偏差', (s) => fmt(s.sd, 4), true],
    ['外れ値', (s) => (s.out.length ? s.out.map((x) => fmt(x, 4)).join('、') : 'なし'), true],
  ];
  const t = $('result');
  if (!sA && !sB) t.innerHTML = '';
  else {
    t.innerHTML = `<tr><th></th>${sA ? `<th style="color:${CA}">A</th>` : ''}${sB ? `<th style="color:${CB}">B</th>` : ''}</tr>`
      + rows.map(([name]) => `<tr><th>${name}</th>${sA ? '<td><b></b></td>' : ''}${sB ? '<td><b></b></td>' : ''}</tr>`).join('');
    const bs = [...t.querySelectorAll('b')];
    let k = 0;
    for (const [, f, ans] of rows) for (const s of [sA, sB]) if (s) hideable(bs[k++], String(f(s)), hidden && ans);
  }
  // 計算のしかた
  $('calcPanel').hidden = lesson.calc === 'hide' || !sA;
  if (sA) {
    const shown = dA.slice(0, 8);
    const more = dA.length > 8 ? ' ＋ …' : '';
    $('calc').innerHTML = `平均値 ＝ 合計 ÷ 個数 ＝ (${shown.map((x) => fmt(x, 4)).join(' ＋ ')}${more}) ÷ ${sA.n} ＝ <b></b><br>`
      + '偏差 ＝ 値 − 平均値：<b></b><br>'
      + `分散 ＝ (偏差)² の平均 ＝ <b></b> ÷ ${sA.n} ＝ <b></b><br>`
      + '標準偏差 ＝ √分散 ＝ <b></b>';
    const bs = $('calc').querySelectorAll('b');
    hideable(bs[0], fmt(sA.mean, 4), hidden);
    hideable(bs[1], `${shown.map((x) => fmt(x - sA.mean, 3)).join('、')}${dA.length > 8 ? '、…' : ''}`, hidden);
    hideable(bs[2], fmt(S.sum(dA.map((x) => (x - sA.mean) ** 2)), 4), hidden);
    hideable(bs[3], fmt(sA.v, 4), hidden);
    hideable(bs[4], fmt(sA.sd, 4), hidden);
  }
  redraw();
}

// ---------- 操作 ----------
for (const [id, d] of Object.entries(S.DATASETS)) {
  const o = document.createElement('option');
  o.value = id; o.textContent = d.title;
  $('exSel').append(o);
}
function loadExample(id, pair) {
  const d = S.dataset(id);
  if (!d) return;
  state.A = d.values.join(', ');
  state.B = pair && S.dataset(pair) ? S.dataset(pair).values.join(', ') : '';
  state.autoBins = true;
}
$('exSel').addEventListener('change', (e) => {
  if (!e.target.value) return;
  loadExample(e.target.value, e.target.value === 'handball1' ? 'handball2' : '');
  e.target.value = '';
  update();
});
$('dataA').addEventListener('input', (e) => { state.A = e.target.value; state.autoBins = true; update(); });
$('dataB').addEventListener('input', (e) => { state.B = e.target.value; update(); });
document.querySelectorAll('#viewSeg button').forEach((b) => b.addEventListener('click', () => { state.view = b.dataset.v; update(); }));
$('wRange').addEventListener('input', (e) => { state.w = Number(e.target.value); update(); });
$('sRange').addEventListener('input', (e) => { state.start = Number(e.target.value); update(); });
$('meanChk').addEventListener('change', (e) => { state.meanLine = e.target.checked; update(); });
$('outChk').addEventListener('change', (e) => { state.outliers = e.target.checked; update(); });
loadExample('handball1', '');
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('stats-calculator', (v, { entered }) => {
  if (entered) {
    if (v.data === 'custom') { state.A = v.dataA || ''; state.B = v.dataB || ''; state.autoBins = true; }
    else if (v.data === 'pair') loadExample('handball1', 'handball2');
    else if (v.data && S.DATASETS[v.data]) loadExample(v.data, '');
    if (v.view) state.view = v.view;
    const w = Number(v.width);
    if (v.width !== null && v.width !== '' && Number.isFinite(w) && w > 0) { state.autoBins = false; update(); state.w = w; }
  }
  lesson.dataLock = !!v.dataLock;
  lesson.answer = v.answer;
  lesson.calc = v.calc;
  update();
});
