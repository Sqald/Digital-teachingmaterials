'use strict';

/*
 * ヒストグラムと代表値（中1 D(1)）
 * 階級の幅を変えるとヒストグラムの形が変わる。平均値・中央値・最頻値の位置を線で示す。
 * 2つの組を相対度数の度数折れ線でくらべる。
 */

const { Plane, Sketch, COLORS, redrawer } = window.Plot;
const S = window.Stats;
const $ = (id) => document.getElementById(id);

const DATA_IDS = ['handball1', 'handball2', 'run50', 'commute', 'test'];
const PARTNER = { handball1: 'handball2', handball2: 'handball1' };
const REP_COLORS = { mean: COLORS.red, med: COLORS.second, mode: COLORS.third };

const state = {
  data: 'handball1',
  width: 5,
  poly: false,
  compare: false,
  show: { mean: false, med: false, mode: false },
};
const lesson = {
  values: 'show', // show | hideValues | hide
  table: 'show',
};

const plane = new Plane($('plane'), {
  xmin: 0, xmax: 40, ymin: 0, ymax: 10, equal: false,
  xLabel: '', yLabel: '（人）', pad: { l: 44, r: 16, t: 30, b: 30 },
});
const sketch = new Sketch(plane, { onChange: () => redraw() });

const ds = () => S.dataset(state.data);
const partner = () => (PARTNER[state.data] ? S.dataset(PARTNER[state.data]) : null);
const comparing = () => state.compare && !!partner();
const dg = () => ds().digits;

function startOf(values, w) {
  return S.round(Math.floor(Math.min(...values) / w + 1e-9) * w);
}

function stats() {
  const d = ds();
  const w = state.width;
  // くらべるときは、2つの組で階級をそろえる
  const all = comparing() ? [...d.values, ...partner().values] : d.values;
  const start = startOf(all, w);
  const cls = S.classes(d.values, w, start);
  const cls2 = comparing() ? S.classes(partner().values, w, start) : null;
  if (cls2) {
    while (cls.length < cls2.length) cls.push({ from: S.round(cls[cls.length - 1].to), to: S.round(cls[cls.length - 1].to + w), mid: S.round(cls[cls.length - 1].to + w / 2), count: 0, rel: 0, cum: d.values.length });
    while (cls2.length < cls.length) cls2.push({ ...cls[cls2.length], count: 0, rel: 0 });
  }
  return {
    cls,
    cls2,
    mean: S.mean(d.values),
    med: S.median(d.values),
    mode: S.modeOfClasses(cls),
    min: Math.min(...d.values),
    max: Math.max(...d.values),
  };
}

// ---------- 描画 ----------

function draw() {
  const st = stats();
  const w = state.width;
  const rel = comparing();
  const val = (c) => (rel ? c.rel : c.count);
  const top = Math.max(...st.cls.map(val), ...(st.cls2 ? st.cls2.map(val) : [0]));
  const first = st.cls[0].from;
  const last = st.cls[st.cls.length - 1].to;
  plane.yLabel = rel ? '相対度数' : '度数（人）';
  plane.xLabel = `（${ds().unit}）`;
  plane.setView({
    xmin: S.round(first - w), xmax: S.round(last + w), xStep: w,
    ymin: 0, ymax: top * 1.3 || 1,
    yStep: rel ? (top > 0.5 ? 0.1 : 0.05) : top > 12 ? 2 : 1,
  });
  plane.begin();
  plane.grid();
  plane.axes();

  for (const c of st.cls) {
    if (!val(c)) continue;
    plane.rect(c.from, 0, c.to, val(c), { fill: rel ? 'rgba(31,122,209,0.18)' : 'rgba(31,122,209,0.32)', stroke: COLORS.main, width: 1.5 });
  }
  const polyline = (cls, color, dash) => {
    const pts = [[cls[0].from - w / 2, 0], ...cls.map((c) => [c.mid, val(c)]), [cls[cls.length - 1].to + w / 2, 0]];
    plane.poly(pts, { color, width: 3, dash });
    cls.forEach((c) => plane.point(c.mid, val(c), { r: 4, color }));
  };
  if (state.poly || rel) polyline(st.cls, COLORS.main);
  if (st.cls2) polyline(st.cls2, COLORS.warm, [9, 6]);

  // 代表値の線
  if (lesson.values !== 'hide') {
    const marks = [];
    if (state.show.mean) marks.push(['mean', '平均値', st.mean]);
    if (state.show.med) marks.push(['med', '中央値', st.med]);
    if (state.show.mode) st.mode.forEach((m) => marks.push(['mode', '最頻値', m]));
    const ytop = plane.r.ymax;
    marks.forEach(([key, name, x], i) => {
      const h = ytop * (0.95 - i * 0.09);
      plane.segment(x, 0, x, h, { color: REP_COLORS[key], width: 3 });
      plane.text(name, x, h, { color: REP_COLORS[key], bold: true, align: 'center', dy: -9 });
    });
  }
  sketch.draw();
}
const redraw = redrawer(draw);

function fmtVal(v) {
  return `${S.fmt(v, Math.max(1, dg() + 1))} ${ds().unit}`;
}

function renderRep(st) {
  const hideNum = lesson.values !== 'show';
  const put = (id, text) => {
    const el = $(id);
    el.classList.toggle('reveal', hideNum);
    el.textContent = hideNum ? '？' : text;
    el.onclick = hideNum ? () => { el.textContent = text; el.classList.remove('reveal'); } : null;
    el.title = hideNum ? '押すと開きます' : '';
  };
  put('meanVal', fmtVal(st.mean));
  put('medVal', fmtVal(st.med));
  put('modeVal', st.mode.map((m) => `${S.fmt(m, dg() + 1)}`).join('・') + ` ${ds().unit}`);
  put('rangeVal', `${S.fmt(st.max - st.min, dg())} ${ds().unit}`);
  $('meanChk').checked = state.show.mean;
  $('medChk').checked = state.show.med;
  $('modeChk').checked = state.show.mode;
  ['meanChk', 'medChk', 'modeChk'].forEach((id) => { $(id).disabled = lesson.values === 'hide'; });
  $('repNote').textContent = lesson.values === 'hide'
    ? '代表値は、このステップでは隠してあります。'
    : '最頻値は、度数がいちばん多い階級の階級値です。';
}

function renderTable(st) {
  $('tableBox').hidden = lesson.table === 'hide';
  const t = $('table');
  const unit = ds().unit;
  const two = !!st.cls2;
  t.innerHTML = `<tr><th>階級（${unit}）</th><th>階級値</th><th>度数${two ? `（${ds().short}）` : ''}</th><th>相対度数</th>${two ? `<th>度数（${partner().short}）</th><th>相対度数</th>` : '<th>累積度数</th>'}</tr>`;
  const d = Math.max(dg(), String(state.width).split('.')[1]?.length || 0);
  st.cls.forEach((c, i) => {
    const tr = document.createElement('tr');
    const cells = [`${S.fmt(c.from, d)} 以上 ${S.fmt(c.to, d)} 未満`, S.fmt(c.mid, d + 1), c.count, S.fmt(c.rel, 2)];
    if (two) cells.push(st.cls2[i].count, S.fmt(st.cls2[i].rel, 2));
    else cells.push(c.cum);
    tr.innerHTML = cells.map((v) => `<td>${v}</td>`).join('');
    t.append(tr);
  });
  const tr = document.createElement('tr');
  tr.innerHTML = `<th>合計</th><td></td><td>${ds().values.length}</td><td>1.00</td>${two ? `<td>${partner().values.length}</td><td>1.00</td>` : '<td></td>'}`;
  t.append(tr);
}

function update() {
  const d = ds();
  if (!d.widths.includes(state.width)) state.width = d.width;
  const st = stats();
  $('chartTitle').textContent = comparing() ? `${d.title} と ${partner().short}（相対度数）` : d.title;
  $('dataSel').value = state.data;
  $('widthSeg').innerHTML = '';
  for (const w of d.widths) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = `${w} ${d.unit}`;
    b.classList.toggle('active', w === state.width);
    b.disabled = widthLocked && w !== state.width;
    b.addEventListener('click', () => { state.width = w; update(); });
    $('widthSeg').append(b);
  }
  $('polyChk').checked = state.poly || comparing();
  $('polyChk').disabled = comparing();
  $('compareLabel').hidden = !partner();
  $('compareText').textContent = partner() ? `${partner().short}とくらべる（相対度数）` : '';
  $('compareChk').checked = state.compare;
  $('raw').textContent = d.values.map((v) => S.fmt(v, d.digits)).join('  ');
  $('nText').textContent = `${d.values.length} 人・単位 ${d.unit}`;
  $('legend').innerHTML = [
    `<span><i style="border-color:${COLORS.main}"></i>${d.short}</span>`,
    comparing() ? `<span><i style="border-color:${COLORS.warm};border-top-style:dashed"></i>${partner().short}</span>` : '',
    sketch.strokes.length ? `<span><i style="border-color:${COLORS.predict};border-top-style:dashed"></i>予想</span>` : '',
  ].join('');
  renderRep(st);
  renderTable(st);
  redraw();
}

// ---------- 操作 ----------

let widthLocked = false;
for (const id of DATA_IDS) {
  const o = document.createElement('option');
  o.value = id;
  o.textContent = S.DATASETS[id].title;
  $('dataSel').append(o);
}
$('dataSel').addEventListener('change', (e) => {
  state.data = e.target.value;
  state.width = ds().width;
  sketch.clear();
  update();
});
$('polyChk').addEventListener('change', (e) => { state.poly = e.target.checked; update(); });
$('compareChk').addEventListener('change', (e) => { state.compare = e.target.checked; update(); });
[['meanChk', 'mean'], ['medChk', 'med'], ['modeChk', 'mode']].forEach(([id, key]) => {
  $(id).addEventListener('change', (e) => { state.show[key] = e.target.checked; update(); });
});

function setPredictMode(on) {
  sketch.enabled = on;
  $('predictBtn').setAttribute('aria-pressed', String(on));
  $('plane').style.cursor = on ? 'crosshair' : '';
}
$('predictBtn').addEventListener('click', () => setPredictMode(!sketch.enabled));
$('clearPredictBtn').addEventListener('click', () => { sketch.clear(); update(); });
$('plane').addEventListener('pointerup', () => update());

new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('histogram', (v, { entered }) => {
  if (entered) {
    // 予想は、新しくかき始めるとき・使わないときだけ消す（確かめるステップでは残してくらべる）
    if (v.predict !== 'on') sketch.clear();
    if (v.dataset && v.dataset !== state.data) { state.data = v.dataset; sketch.clear(); }
    const w = v.width === null || v.width === '' ? NaN : Number(v.width);
    if (Number.isFinite(w) && ds().widths.includes(w)) state.width = w;
    else if (v.dataset) state.width = ds().width;
    state.poly = !!v.polygon;
    state.compare = !!v.compare;
    const on = v.values === 'show';
    state.show = { mean: on && !!v.lines, med: on && !!v.lines, mode: on && !!v.lines };
  }
  $('dataSel').disabled = !!v.datasetLock;
  widthLocked = !!v.widthLock;
  lesson.values = v.values;
  lesson.table = v.table;
  $('predictTools').hidden = v.predict === 'off';
  if (v.predict === 'off') setPredictMode(false);
  else if (entered) setPredictMode(v.predict === 'start');
  update();
});
