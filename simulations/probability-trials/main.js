'use strict';

/*
 * 確率の実験（中1 D(2)）
 * コイン・さいころ・ペットボトルのキャップ・画びょうを何回も投げ、
 * 「あることがらが起こった相対度数」が回数を増やすと一定の値に近づくことを確かめる。
 * キャップと画びょうは、計算では確率を求められない（実験で求める）例。
 */

const { Plane, Sketch, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const DIE = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const OBJECTS = {
  coin: {
    name: 'コイン', event: '表が出る', p: 0.5,
    toss: (r) => (r < 0.5 ? 1 : 0),
    face: (v) => (v ? '表' : '裏'),
  },
  die: {
    name: 'さいころ', event: '1の目が出る', p: 1 / 6, theoryText: '1/6',
    toss: (r) => 1 + Math.floor(r * 6),
    hit: (v) => v === 1,
    face: (v) => DIE[v],
  },
  cap: {
    name: 'ペットボトルのキャップ', event: '表（口が上）になる', p: 0.38,
    toss: (r) => (r < 0.38 ? 1 : 0),
    face: (v) => (v ? '表' : '裏'),
  },
  tack: {
    name: '画びょう', event: '針が上を向く', p: 0.62,
    toss: (r) => (r < 0.62 ? 1 : 0),
    face: (v) => (v ? '上' : '横'),
  },
};
const CHECKPOINTS = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000];
const RANGES = [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000];

const state = {
  obj: 'coin',
  n: 0,
  hits: 0,
  faces: [0, 0, 0, 0, 0, 0, 0],
  rel: [],      // rel[i] = i+1 回目までの相対度数
  last: null,
  auto: false,
  theory: false,
};

const lesson = {
  max: Infinity,
  freq: 'show',   // show | hide
  graph: 'show',  // show | blank | hide
};

const plane = new Plane($('plane'), {
  xmin: 0, xmax: 20, ymin: 0, ymax: 1, equal: false, yStep: 0.1,
  xLabel: '回数', yLabel: '相対度数', pad: { l: 46, r: 16, t: 14, b: 28 },
});
const sketch = new Sketch(plane, { onChange: () => { syncPredicting(); redraw(); } });
// グラフを隠すおおいがあっても、予想をかいている間とかいた予想があるときは、おおいをどけて予想が見えるようにする
function syncPredicting() {
  const st = $('plane').closest('.stage');
  if (st) st.classList.toggle('predicting', sketch.enabled || sketch.strokes.length > 0);
}

const obj = () => OBJECTS[state.obj];
const isHit = (v) => (obj().hit ? obj().hit(v) : v === 1);
const hasTheory = () => state.obj === 'coin' || state.obj === 'die';

function xRange() {
  if (Number.isFinite(lesson.max)) return lesson.max;
  return RANGES.find((r) => r >= state.n) || RANGES[RANGES.length - 1];
}

// ---------- 投げる ----------

function toss(count) {
  const limit = Math.min(count, lesson.max - state.n);
  for (let i = 0; i < limit; i++) {
    const v = obj().toss(Math.random());
    state.faces[v]++;
    state.n++;
    if (isHit(v)) state.hits++;
    state.rel.push(state.hits / state.n);
    state.last = v;
  }
  if (state.n >= lesson.max) setAuto(false);
  if (limit > 0) {
    const el = $('last');
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
  }
  update();
}

function reset() {
  state.n = 0;
  state.hits = 0;
  state.faces = [0, 0, 0, 0, 0, 0, 0];
  state.rel = [];
  state.last = null;
  sketch.clear();
  update();
}

let autoTimer = 0;
function setAuto(on) {
  state.auto = on && state.n < lesson.max;
  $('autoBtn').setAttribute('aria-pressed', String(state.auto));
  $('autoBtn').textContent = state.auto ? '■ とめる' : '▶ 自動で投げつづける';
  cancelAnimationFrame(autoTimer);
  if (!state.auto) return;
  const loop = () => {
    // 回数が増えるほど1回に投げる数を増やす（だいたい10秒で1000回）
    const k = state.n < 50 ? 1 : state.n < 500 ? 3 : state.n < 3000 ? 15 : 60;
    toss(k);
    if (state.auto) autoTimer = requestAnimationFrame(loop);
  };
  autoTimer = requestAnimationFrame(loop);
}

// ---------- 描画 ----------

function draw() {
  plane.setView({ xmin: 0, xmax: xRange() });
  plane.begin();
  plane.grid();
  plane.axes();
  if (state.theory && hasTheory()) {
    const p = obj().p;
    plane.segment(0, p, xRange(), p, { color: COLORS.second, width: 2.5, dash: [8, 6] });
    plane.text(obj().theoryText || fmt(p, 2), xRange(), p, { color: COLORS.second, bold: true, align: 'right', dy: -12 });
  }
  if (lesson.graph === 'show' && state.n > 0) {
    const n = state.rel.length;
    const stepK = Math.max(1, Math.floor(n / 1500));
    const pts = [];
    for (let i = 0; i < n; i += stepK) pts.push([i + 1, state.rel[i]]);
    pts.push([n, state.rel[n - 1]]);
    plane.poly(pts, { color: COLORS.main, width: 2.5, clip: true });
    plane.point(n, state.rel[n - 1], { r: 5, color: COLORS.main });
  }
  sketch.draw();
}
const redraw = redrawer(draw);

function relText(n, hits) {
  return lesson.freq === 'hide' ? '？' : fmt(hits / n, 3);
}

function renderTable() {
  // 区切りの回数ごとに、その時点の相対度数を記録する
  const rows = CHECKPOINTS.filter((c) => c <= state.n && c <= lesson.max);
  if (state.n && !rows.includes(state.n)) rows.push(state.n);
  const t = $('table');
  t.innerHTML = '<tr><th>投げた回数</th><th>起こった回数</th><th>相対度数</th></tr>';
  for (const c of rows.slice(-8)) {
    const hits = Math.round(state.rel[c - 1] * c);
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${c}</td><td>${hits}</td><td>${relText(c, hits)}</td>`;
    if (c === state.n) tr.querySelectorAll('td').forEach((td) => td.classList.add('now'));
    if (lesson.freq === 'hide') {
      const td = tr.lastElementChild;
      td.classList.add('reveal');
      td.title = '押すと開きます';
      td.addEventListener('click', () => { td.textContent = fmt(hits / c, 3); td.classList.remove('reveal'); });
    }
    t.append(tr);
  }
  $('tableNote').textContent = '相対度数 ＝（起こった回数）÷（投げた回数）';
}

function renderFaces() {
  const box = $('faces');
  box.hidden = state.obj !== 'die' || !state.n;
  if (box.hidden) return;
  const max = Math.max(...state.faces.slice(1), 1);
  box.innerHTML = state.faces.slice(1).map((c, i) =>
    `<div class="bar"><small>${c}</small><i style="height:${(c / max) * 64}px"></i><span>${DIE[i + 1]}</span></div>`).join('');
}

function update() {
  const o = obj();
  document.querySelectorAll('#objectSeg button').forEach((b) => b.classList.toggle('active', b.dataset.obj === state.obj));
  const last = $('last');
  last.textContent = state.last === null ? '?' : o.face(state.last);
  last.classList.toggle('die', state.obj === 'die');
  last.classList.toggle('hit', state.last !== null && isHit(state.last));
  $('eventText').innerHTML = `${o.name}を投げて<br><b>「${o.event}」</b>回数を数えます`;
  $('summary').innerHTML = state.n
    ? `${state.n} 回中 <b>${state.hits}</b> 回　相対度数 <b>${relText(state.n, state.hits)}</b>`
    : 'ボタンを押して投げてみよう';

  const full = state.n >= lesson.max;
  document.querySelectorAll('[data-n]').forEach((b) => { b.disabled = full; });
  $('autoBtn').disabled = full;
  $('limitNote').hidden = !Number.isFinite(lesson.max);
  $('limitNote').textContent = full ? `${lesson.max} 回投げました。次のステップまで待とう。` : `このステップでは ${lesson.max} 回まで投げられます。`;

  $('theoryLabel').hidden = !hasTheory() || $('theoryChk').disabled && !state.theory;
  $('theoryChk').checked = state.theory;
  $('stage').classList.toggle('covered', lesson.graph === 'hide');
  $('legend').innerHTML = [
    `<span><i style="border-color:${COLORS.main}"></i>「${o.event}」相対度数</span>`,
    state.theory && hasTheory() ? `<span><i style="border-color:${COLORS.second};border-top-style:dashed"></i>計算で求めた確率</span>` : '',
    sketch.strokes.length ? `<span><i style="border-color:${COLORS.predict};border-top-style:dashed"></i>予想</span>` : '',
  ].join('');
  renderTable();
  renderFaces();
  redraw();
}

// ---------- 操作 ----------

document.querySelectorAll('[data-n]').forEach((b) => b.addEventListener('click', () => toss(Number(b.dataset.n))));
$('autoBtn').addEventListener('click', () => setAuto(!state.auto));
$('resetBtn').addEventListener('click', () => { setAuto(false); reset(); });
document.querySelectorAll('#objectSeg button').forEach((b) => b.addEventListener('click', () => {
  if (b.dataset.obj === state.obj) return;
  setAuto(false);
  state.obj = b.dataset.obj;
  reset();
}));
$('theoryChk').addEventListener('change', (e) => { state.theory = e.target.checked; update(); });

function setPredictMode(on) {
  sketch.enabled = on;
  syncPredicting();
  $('predictBtn').setAttribute('aria-pressed', String(on));
  $('plane').style.cursor = on ? 'crosshair' : '';
}
$('predictBtn').addEventListener('click', () => setPredictMode(!sketch.enabled));
$('clearPredictBtn').addEventListener('click', () => { sketch.clear(); update(); });
$('plane').addEventListener('pointerup', () => update());

new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('probability-trials', (v, { entered }) => {
  const max = v.maxTrials === null || v.maxTrials === '' ? NaN : Number(v.maxTrials);
  lesson.max = Number.isFinite(max) && max > 0 ? Math.round(max) : Infinity;
  if (entered) {
    // 予想は、新しくかき始めるとき・使わないときだけ消す（確かめるステップでは残してくらべる）
    if (v.predict !== 'on') sketch.clear();
    setAuto(false);
    if (v.object && v.object !== state.obj) { state.obj = v.object; reset(); }
    if (v.reset) reset();
    state.theory = v.theory === 'show';
  }
  document.querySelectorAll('#objectSeg button').forEach((b) => { b.disabled = !!v.objectLock && b.dataset.obj !== state.obj; });
  $('theoryChk').disabled = v.theory === 'hide';
  if (v.theory === 'hide') state.theory = false;
  lesson.freq = v.freq;
  lesson.graph = v.graph;
  $('predictTools').hidden = v.predict === 'off';
  if (v.predict === 'off') setPredictMode(false);
  else if (entered) setPredictMode(v.predict === 'start');
  if (state.n > lesson.max) reset();
  update();
});
