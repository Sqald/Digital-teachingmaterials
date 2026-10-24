'use strict';

/*
 * 天びんと一次方程式（中1 A(3) 一元一次方程式）
 * 両方の皿に同じ操作（同じものを取る・同じ数でわる）をしても、天びんはつり合ったまま（等式の性質）。
 * 片方だけ取ると、天びんはかたむく。x だけが残るようにすると、方程式が解ける。
 */

const { Plane, COLORS, FONT, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

// [左の x の数, 左の 1 の数, 右の x の数, 右の 1 の数, x の値]
const EQUATIONS = {
  e1: [3, 2, 1, 8, 3],
  e2: [2, 5, 0, 11, 3],
  e3: [4, 0, 1, 9, 3],
  e4: [5, 1, 2, 10, 3],
  e5: [2, 7, 4, 1, 3],
  e6: [3, 0, 0, 12, 4],
};

const state = { eq: 'e1', L: { x: 3, n: 2 }, R: { x: 1, n: 8 }, X: 3, history: [], mode: 'pair', showX: false, tilt: 0 };
const lesson = { answer: 'show' };

const plane = new Plane($('plane'), { xmin: -10, xmax: 10, ymin: -1, ymax: 9 });

function term(x, n) {
  const parts = [];
  if (x) parts.push(`${x === 1 ? '' : x}<i>x</i>`);
  if (n || !x) parts.push(String(n));
  return parts.join(' ＋ ');
}
const eqText = (L, R) => `${term(L.x, L.n)} ＝ ${term(R.x, R.n)}`;
const weight = (s) => s.x * state.X + s.n;

function load(id) {
  const [a, b, c, d, X] = EQUATIONS[id];
  state.eq = id;
  state.L = { x: a, n: b };
  state.R = { x: c, n: d };
  state.X = X;
  state.history = [{ L: { ...state.L }, R: { ...state.R }, op: '' }];
}

function apply(L, R, op) {
  state.L = L;
  state.R = R;
  state.history.push({ L: { ...L }, R: { ...R }, op });
  update();
}

const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));

// ---------- 描画 ----------

function drawPan(side, cx, cy) {
  const s = state[side];
  // 皿
  plane.poly([[cx - 3.6, cy], [cx - 3, cy - 0.5], [cx + 3, cy - 0.5], [cx + 3.6, cy]], { color: '#5b6672', width: 3, fill: '#e6e9ed', close: true });
  plane.segment(cx - 3.4, cy, cx, cy + 3.6, { color: '#8a96a3', width: 1.5 });
  plane.segment(cx + 3.4, cy, cx, cy + 3.6, { color: '#8a96a3', width: 1.5 });
  // のせるもの：箱 x と おもり 1（下から積む）
  const items = [...Array(s.x).fill('x'), ...Array(s.n).fill('1')];
  const perRow = 6;
  items.forEach((k, i) => {
    const col = i % perRow, row = Math.floor(i / perRow);
    const x = cx - 2.75 + col * 1.1, y = cy + 0.1 + row * 1.05;
    if (k === 'x') {
      plane.rect(x - 0.48, y, x + 0.48, y + 0.95, { fill: '#cfe3f4', stroke: COLORS.main, width: 2 });
      plane.text(state.showX ? String(state.X) : 'x', x, y + 0.48, { align: 'center', bold: true, color: COLORS.main, size: 16, bg: false });
    } else {
      plane.circle(x, y + 0.4, 0.4, { fill: '#9aa5b1', color: '#5b6672', width: 1.5 });
      plane.text('1', x, y + 0.4, { align: 'center', bold: true, color: '#fff', size: 14, bg: false });
    }
  });
  return items.length;
}

function draw() {
  plane.begin();
  // 台
  plane.poly([[-1.2, -0.8], [0, 5.6], [1.2, -0.8]], { close: true, fill: '#c9b77a', color: '#a99f88', width: 2 });
  const a = state.tilt;
  const half = 6.5;
  const lx = -half * Math.cos(a), ly = 5.6 + half * Math.sin(a);
  const rx = half * Math.cos(a), ry = 5.6 - half * Math.sin(a);
  plane.segment(lx, ly, rx, ry, { color: '#5b6672', width: 6 });
  plane.circle(0, 5.6, 0.25, { fill: '#3d4852' });
  drawPan('L', lx, ly - 3.6);
  drawPan('R', rx, ry - 3.6);
  const balanced = weight(state.L) === weight(state.R);
  plane.text(balanced ? 'つり合っている' : 'かたむいた！', 0, 8.4, { align: 'center', bold: true, size: 16, color: balanced ? COLORS.second : COLORS.red });
}
const redraw = redrawer(draw);

// ---------- 操作ボタン ----------

function opsList() {
  const { L, R } = state;
  const list = [];
  if (state.mode === 'pair') {
    if (L.n > 0 && R.n > 0) list.push(['両方から おもり 1 を取る', () => apply({ ...L, n: L.n - 1 }, { ...R, n: R.n - 1 }, '両方から 1 をひく')]);
    const k = Math.min(L.n, R.n);
    if (k > 1) list.push([`両方から おもり ${k} を取る`, () => apply({ ...L, n: L.n - k }, { ...R, n: R.n - k }, `両方から ${k} をひく`)]);
    if (L.x > 0 && R.x > 0) list.push(['両方から 箱 x を取る', () => apply({ ...L, x: L.x - 1 }, { ...R, x: R.x - 1 }, '両方から x をひく')]);
    const g = [L.x, L.n, R.x, R.n].filter((v) => v > 0).reduce((p, v) => gcd(p, v), 0);
    if (g > 1) list.push([`両方を ${g} でわる（${g}等分の1つ分にする）`, () => apply({ x: L.x / g, n: L.n / g }, { x: R.x / g, n: R.n / g }, `両方を ${g} でわる`)]);
  } else {
    for (const [side, name] of [['L', '左'], ['R', '右']]) {
      const s = state[side];
      if (s.n > 0) list.push([`${name}だけ 1 を取る`, () => apply(side === 'L' ? { ...L, n: L.n - 1 } : L, side === 'R' ? { ...R, n: R.n - 1 } : R, `${name}だけ 1 をひく`)]);
      if (s.x > 0) list.push([`${name}だけ x を取る`, () => apply(side === 'L' ? { ...L, x: L.x - 1 } : L, side === 'R' ? { ...R, x: R.x - 1 } : R, `${name}だけ x をひく`)]);
    }
  }
  return list;
}

function solved() {
  const { L, R } = state;
  return (L.x === 1 && L.n === 0 && R.x === 0) || (R.x === 1 && R.n === 0 && L.x === 0);
}

function update() {
  const { L, R } = state;
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.mode === state.mode));
  $('eqSel').value = state.eq;
  $('showXChk').checked = state.showX;
  $('formula').innerHTML = eqText(L, R);
  const box = $('ops');
  box.innerHTML = '';
  for (const [label, fn] of opsList()) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn';
    b.textContent = label;
    b.addEventListener('click', fn);
    box.append(b);
  }
  $('log').innerHTML = state.history.map((h) => `<li>${eqText(h.L, h.R)}${h.op ? `<small>← ${h.op}</small>` : ''}</li>`).join('');
  $('undoBtn').disabled = state.history.length <= 1;
  const balanced = weight(L) === weight(R);
  $('note').textContent = state.mode === 'pair'
    ? '両方の皿に同じ操作をすると、天びんはつり合ったままです（等式の性質）。'
    : '片方だけから取ると、天びんはどうなるかな？';
  $('result').innerHTML = !balanced
    ? '<b style="color:#d0402b">つり合わなくなりました。</b>「1つもどす」でもどそう。'
    : solved()
      ? (lesson.answer === 'show' ? `解：<b><i>x</i> ＝ ${L.x ? R.n : L.n}</b>　（箱 x の重さはおもり ${state.X} 個分）` : '<b>x だけが残りました。</b>x はいくつかな？')
      : 'x だけが片方に残るようにしよう。';
  redraw();
}

// ---------- 操作 ----------

for (const id of Object.keys(EQUATIONS)) {
  const o = document.createElement('option');
  o.value = id;
  const [a, b, c, d] = EQUATIONS[id];
  o.textContent = eqText({ x: a, n: b }, { x: c, n: d }).replace(/<\/?i>/g, '');
  $('eqSel').append(o);
}
$('eqSel').addEventListener('change', (e) => { load(e.target.value); update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.mode; update(); }));
$('showXChk').addEventListener('change', (e) => { state.showX = e.target.checked; update(); });
$('undoBtn').addEventListener('click', () => {
  if (state.history.length <= 1) return;
  state.history.pop();
  const h = state.history[state.history.length - 1];
  state.L = { ...h.L };
  state.R = { ...h.R };
  update();
});
$('resetBtn').addEventListener('click', () => { load(state.eq); update(); });

// かたむきはなめらかに
let last = performance.now();
function loop(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  const diff = weight(state.L) - weight(state.R);
  const target = Math.max(-0.25, Math.min(0.25, -diff * 0.05));
  if (Math.abs(target - state.tilt) > 1e-4) {
    state.tilt += (target - state.tilt) * Math.min(1, dt * 6);
    redraw();
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

load('e1');
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('balance-equation', (v, { entered }) => {
  if (entered) {
    if (v.equation) load(v.equation);
    else if (v.reset) load(state.eq);
    if (v.mode) state.mode = v.mode;
    state.showX = !!v.showX;
  }
  $('eqSel').disabled = !!v.eqLock;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.mode && !!v.modeLock && b.dataset.mode !== v.mode; });
  $('showXChk').disabled = !v.showXFree;
  lesson.answer = v.answer;
  update();
});
