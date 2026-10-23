'use strict';

/*
 * 二次方程式（中3 A(3) 二次方程式）
 * 面積図：x² ＋ px ＝ q の左辺（正方形と長方形）の長方形を半分に分けて L 字に並べ、
 * 欠けたすみの (p/2)² をたすと、1辺 x ＋ p/2 の正方形になる（平方完成）。
 * グラフ：y ＝ ax² ＋ bx ＋ c と x 軸の交点が、ax² ＋ bx ＋ c ＝ 0 の解。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, fracText, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const EQS = [[6, 7], [4, 12], [8, 9], [2, 4], [10, 11], [4, 1]];
const state = { mode: 'complete', eq: 0, stage: 0, anim: 1, a: 1, b: -2, c: -3 };
const lesson = { answer: 'show' };

const plane = new Plane($('plane'), { xmin: -1, xmax: 8, ymin: -1, ymax: 8 });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

// √n を k√m の形に
function surd(n) {
  let k = 1;
  for (let i = 2; i * i <= n; i++) while (n % (i * i) === 0) { n /= i * i; k *= i; }
  return { k, m: n };
}
const surdText = (n) => {
  const { k, m } = surd(n);
  if (m === 1) return `${k}`;
  return `${k === 1 ? '' : k}√${m}`;
};
const I = (s) => `<i>${s}</i>`;
const X = I('x');

// ---------- 面積図 ----------

function drawComplete() {
  const [p] = EQS[state.eq];
  const h = p / 2;
  const s = 0.55; // 数の長さ 1 を図では 0.55 にする（x は 4）
  const x = 4, w = h * s;
  plane.setView({ xmin: -1.4, xmax: x + p * s + 0.6, ymin: -1.2, ymax: x + w + 0.8 });
  plane.begin();
  const st = state.stage;
  const t = st === 1 ? state.anim : st > 1 ? 1 : 0;
  plane.rect(0, 0, x, x, { fill: 'rgba(31,122,209,0.25)', stroke: COLORS.main, width: 2 });
  plane.text('x²', x / 2, x / 2, { align: 'center', bold: true, size: 22, color: COLORS.main });
  // 右に残る半分
  plane.rect(x, 0, x + w, x, { fill: 'rgba(35,136,91,0.25)', stroke: COLORS.second, width: 2 });
  plane.text(`${h}x`, x + w / 2, x / 2, { align: 'center', bold: true, size: 16, color: COLORS.second });
  // 動く半分：はじめは右（x+w〜x+2w）、t=1 で上（0〜x, x〜x+w）へ回る
  const ang = (Math.PI / 2) * t;
  const pivot = { x: x, y: x }; // 左上のかどを中心に回すと上にのる
  const corners0 = [[x + w, 0], [x + 2 * w, 0], [x + 2 * w, x], [x + w, x]];
  // 回転＋移動：まず右の位置から、上の位置 [[0,x],[0,x+w],[x,x+w],[x,x]] へ
  const target = [[x, x], [x, x + w], [0, x + w], [0, x]];
  const pts = corners0.map((c, i) => {
    // 回転で角度をつけつつ、目標へ近づける
    const cx = c[0] - pivot.x, cy = c[1] - pivot.y;
    const rx = pivot.x + cx * Math.cos(ang) - cy * Math.sin(ang);
    const ry = pivot.y + cx * Math.sin(ang) + cy * Math.cos(ang);
    const k = t * t;
    return [rx + (target[i][0] - rx) * k, ry + (target[i][1] - ry) * k];
  });
  plane.poly(pts, { close: true, fill: 'rgba(35,136,91,0.25)', color: COLORS.second, width: 2 });
  const cxm = pts.reduce((a, q) => a + q[0], 0) / 4, cym = pts.reduce((a, q) => a + q[1], 0) / 4;
  plane.text(`${h}x`, cxm, cym, { align: 'center', bold: true, size: 16, color: COLORS.second });
  if (st === 0) {
    plane.text(`${p}x`, x + w, x, { dy: -14, align: 'center', bold: true, size: 15, color: COLORS.second });
  }
  // 欠けたすみ
  if (st >= 2) {
    plane.rect(x, x, x + w, x + w, { fill: 'rgba(226,112,58,0.35)', stroke: COLORS.warm, width: 2.5 });
    plane.text(`${h * h}`, x + w / 2, x + w / 2, { align: 'center', bold: true, size: 15, color: '#b4471a' });
  } else if (st === 1 && state.anim >= 1) {
    plane.rect(x, x, x + w, x + w, { stroke: COLORS.warm, width: 2, dash: [5, 4] });
    plane.text('？', x + w / 2, x + w / 2, { align: 'center', bold: true, size: 16, color: COLORS.warm });
  }
  if (st >= 3) plane.rect(0, 0, x + w, x + w, { stroke: COLORS.red, width: 4 });
  // 辺の長さ
  plane.text('x', x / 2, 0, { dy: 16, align: 'center', bold: true, size: 16 });
  plane.text(st === 0 ? `${p}` : `${h}`, st === 0 ? x + w : x + w / 2, 0, { dy: 16, align: 'center', bold: true, size: 16, color: COLORS.second });
  plane.text('x', 0, x / 2, { dx: -14, align: 'center', bold: true, size: 16 });
  if (st >= 1 && state.anim >= 1) plane.text(`${h}`, 0, x + w / 2, { dx: -14, align: 'center', bold: true, size: 16, color: COLORS.second });
}

function completeLines() {
  const [p, q] = EQS[state.eq];
  const h = p / 2, h2 = h * h, R = q + h2;
  const r = Math.sqrt(R);
  const sols = Number.isInteger(r)
    ? `${X} ＝ ${fmt(-h + r)}，${fmt(-h - r)}`
    : `${X} ＝ −${h} ± ${surdText(R)}`;
  return [
    `${X}<sup>2</sup> ＋ ${p}${X} ＝ ${q}`,
    `${X}<sup>2</sup> ＋ ${h}${X} ＋ ${h}${X} ＝ ${q}`,
    `${X}<sup>2</sup> ＋ ${p}${X} ＋ <b style="color:#b4471a">${h2}</b> ＝ ${q} ＋ <b style="color:#b4471a">${h2}</b>`,
    `(${X} ＋ ${h})<sup>2</sup> ＝ ${R}`,
    `${X} ＋ ${h} ＝ ±${surdText(R)}`,
    sols,
  ];
}

// ---------- グラフ ----------

function roots() {
  const { a, b, c } = state;
  const D = b * b - 4 * a * c;
  if (D < 0) return { D, xs: [] };
  if (D === 0) return { D, xs: [-b / (2 * a)] };
  const s = Math.sqrt(D);
  return { D, xs: [(-b - s) / (2 * a), (-b + s) / (2 * a)].sort((u, v) => u - v) };
}

function drawGraph() {
  plane.setView({ xmin: -8, xmax: 8, ymin: -10, ymax: 10 });
  plane.begin();
  plane.grid();
  plane.axes();
  const { a, b, c } = state;
  const show = lesson.answer === 'show';
  plane.func((x) => a * x * x + b * x + c, { color: COLORS.main, width: 3 });
  if (show) for (const x of roots().xs) plane.point(x, 0, { r: 7, color: COLORS.red, halo: 'rgba(208,64,43,0.18)', label: fmt(x, 2) });
  sketch.draw();
}

function draw() {
  if (state.mode === 'complete') drawComplete();
  else drawGraph();
}
const redraw = redrawer(draw);

function poly(a, b, c) {
  const t = [];
  t.push(a === 1 ? `${X}<sup>2</sup>` : a === -1 ? `−${X}<sup>2</sup>` : `${fmt(a)}${X}<sup>2</sup>`);
  if (b) t.push(`${b > 0 ? '＋' : '−'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}${X}`);
  if (c) t.push(`${c > 0 ? '＋' : '−'} ${Math.abs(c)}`);
  return t.join(' ');
}

function update() {
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.mode === state.mode));
  const comp = state.mode === 'complete';
  $('completeBox').hidden = !comp;
  $('completeTools').hidden = !comp;
  $('graphBox').hidden = comp;
  const hidden = lesson.answer !== 'show';
  if (comp) {
    $('predictTools').hidden = true;
    sketch.enabled = false;
    $('eqSel').value = state.eq;
    const lines = completeLines();
    const shownUpTo = [0, 1, 2, 5][state.stage];
    $('lines').innerHTML = lines.map((l, i) => `<div class="${i <= shownUpTo ? 'on' : ''}">${i <= shownUpTo ? l : '…'}</div>`).join('');
    if (hidden && state.stage === 3) {
      const last = $('lines').lastElementChild;
      hideable(last, lines[5], true);
    }
    $('formula').innerHTML = lines[0];
    $('stepNote').textContent = [
      '左辺 x² ＋ px を、正方形と長方形で表しました',
      '長方形を半分に分けて、上に移します',
      'すみの正方形をたすと、大きな正方形になります（両辺に同じ数をたす）',
      '（x ＋ p/2）² の形になったので、平方根を考えて解きます',
    ][state.stage];
    $('nextBtn').disabled = state.stage >= 3;
    $('backBtn').disabled = state.stage <= 0;
  } else {
    predict.apply(lesson.predict, false);
    const { a, b, c } = state;
    $('aRange').value = a; $('aVal').textContent = fmt(a);
    $('bRange').value = b; $('bVal').textContent = fmt(b);
    $('cRange').value = c; $('cVal').textContent = fmt(c);
    $('formula').innerHTML = `${poly(a, b, c)} ＝ 0`;
    const { D, xs } = roots();
    const den = 2 * a;
    let solHTML;
    if (D < 0) solHTML = '実数の解はない（グラフが x 軸と交わらない）';
    else {
      const sq = Math.sqrt(D);
      const exact = Number.isInteger(sq)
        ? xs.map((x) => fracText(x, 8)).join('，')
        : `${fracText(-b / den, 8)} ± ${surdText(D)}${Math.abs(den) === 1 ? '' : ` ÷ ${fmt(Math.abs(den))}`}`;
      solHTML = `${X} ＝ ${exact}${Number.isInteger(sq) ? '' : `<br>（≒ ${xs.map((x) => fmt(x, 2)).join('，')}）`}${D === 0 ? '<br>（解が1つ：グラフが x 軸に接する）' : ''}`;
    }
    $('sol').innerHTML = `解の公式：${X} ＝ (−b ± √(b² − 4ac)) ÷ 2a<br>b² − 4ac ＝ ${fmt(b * b)} − ${fmt(4 * a * c).replace('−', '(−') + (4 * a * c < 0 ? ')' : '')} ＝ ${fmt(D)}<br>解：<b></b>`;
    hideable($('sol').querySelector('b'), solHTML, hidden);
  }
  redraw();
}

// ---------- 操作 ----------

EQS.forEach(([p, q], i) => {
  const o = document.createElement('option');
  o.value = i;
  o.textContent = `x² ＋ ${p}x ＝ ${q}`;
  $('eqSel').append(o);
});
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.mode; update(); }));
$('eqSel').addEventListener('change', (e) => { state.eq = Number(e.target.value); state.stage = 0; update(); });
$('nextBtn').addEventListener('click', () => {
  state.stage = Math.min(3, state.stage + 1);
  if (state.stage === 1) {
    state.anim = 0;
    const start = performance.now();
    const step = (now) => {
      state.anim = Math.min(1, (now - start) / 1100);
      redraw();
      if (state.anim < 1) requestAnimationFrame(step);
      else update();
    };
    requestAnimationFrame(step);
  }
  update();
});
$('backBtn').addEventListener('click', () => { state.stage = Math.max(0, state.stage - 1); state.anim = 1; update(); });
$('aRange').addEventListener('input', (e) => { const v = Number(e.target.value); state.a = v === 0 ? (state.a > 0 ? -0.5 : 0.5) : v; update(); });
$('bRange').addEventListener('input', (e) => { state.b = Number(e.target.value); update(); });
$('cRange').addEventListener('input', (e) => { state.c = Number(e.target.value); update(); });

lesson.predict = 'on';
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('quadratic-equation', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    if (v.eq !== '' && v.eq !== null && v.eq !== undefined) state.eq = Number(v.eq);
    state.stage = Math.max(0, Math.min(3, Number(v.stage) || 0));
    state.anim = 1;
    // 予想は、新しくかき始めるとき・使わないときだけ消す（確かめるステップでは残してくらべる）
    if (v.predict !== 'on') sketch.clear();
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.mode && !!v.lock && b.dataset.mode !== v.mode; });
  $('eqSel').disabled = !!v.lock;
  ['aRange', 'bRange', 'cRange'].forEach((id) => { $(id).disabled = !!v.lock; });
  lesson.answer = v.answer;
  lesson.predict = v.predict;
  if (state.mode === 'graph') predict.apply(v.predict, entered);
  update();
});
