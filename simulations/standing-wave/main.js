'use strict';

/*
 * 波の重ね合わせ・反射と定在波（物理基礎 (2) 波）
 * 重ね合わせの原理：2つの波が出会うと、変位は2つの和になる。通りすぎると、もとの形のまま進む（独立性）。
 * 反射：固定端では山が谷になって（位相が π ずれて）もどり、自由端では山は山のままもどる。
 * 定在波：同じ波長・振幅の波が逆向きに進んで重なると、y ＝ 2A sin(2πt/T) cos(2πx/λ)。
 *   まったく振動しない点（節）と大きく振動する点（腹）が λ/2 ごとにならぶ。
 * ここでは波の速さ v ＝ 1、波長 λ ＝ 4、周期 T ＝ 4 とする。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const V = 1, LAM = 4, T = 4, A = 1, XMAX = 16, L = 12;
const TMAX = { pulse: 12, reflect: 30, standing: 16 };

const state = { mode: 'pulse', sign: 1, end: 'fixed', wave: 'pulse', t: 0, playing: false, comp: true };
const lesson = { answer: 'show' };
const plane = new Plane($('plane'), { equal: false, xmin: -0.3, xmax: XMAX + 0.3, ymin: -2.6, ymax: 2.6, xStep: 1, yStep: 1, xLabel: 'x', yLabel: 'y', pad: { l: 30, r: 10, t: 14, b: 22 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

// 幅 2 の山（中心 0、高さ A）
const bump = (u) => (Math.abs(u) < 1 ? A * Math.cos((Math.PI * u) / 2) ** 2 : 0);
const sinW = (phase) => A * Math.sin(2 * Math.PI * phase);

// 2つの成分（入射波・反射波など）を返す
function parts(t) {
  const s = state;
  if (s.mode === 'pulse') return [(x) => bump(x - (3 + V * t)), (x) => s.sign * bump(x - (13 - V * t))];
  if (s.mode === 'standing') return [(x) => sinW(t / T - x / LAM), (x) => sinW(t / T + x / LAM)];
  const r = s.end === 'fixed' ? -1 : 1;
  if (s.wave === 'pulse') {
    const c = -1 + V * t;
    return [(x) => (x <= L ? bump(x - c) : NaN), (x) => (x <= L ? r * bump(2 * L - x - c) : NaN)];
  }
  return [
    (x) => (x > L ? NaN : x <= V * t ? sinW(t / T - x / LAM) : 0),
    (x) => (x > L ? NaN : 2 * L - x <= V * t ? r * sinW(t / T - (2 * L - x) / LAM) : 0),
  ];
}

function nodesAntinodes() {
  // [節の x の並び, 腹の x の並び]
  const s = state, nodes = [], anti = [];
  if (s.mode === 'standing') {
    for (let x = LAM / 4; x <= XMAX; x += LAM / 2) nodes.push(x);
    for (let x = 0; x <= XMAX; x += LAM / 2) anti.push(x);
  } else if (s.mode === 'reflect' && s.wave === 'cont') {
    const first = s.end === 'fixed' ? nodes : anti, second = s.end === 'fixed' ? anti : nodes;
    for (let x = L; x >= 0; x -= LAM / 2) first.push(x);
    for (let x = L - LAM / 4; x >= 0; x -= LAM / 2) second.push(x);
  }
  return [nodes, anti];
}

function draw() {
  const s = state, t = s.t, show = lesson.answer === 'show';
  plane.begin();
  plane.grid();
  plane.axes();
  const [p1, p2] = parts(t);
  if (s.mode === 'reflect') {
    plane.rect(L, -2.6, L + 0.4, 2.6, { fill: s.end === 'fixed' ? 'rgba(31,41,51,0.25)' : 'rgba(31,41,51,0.06)' });
    plane.segment(L, -2.6, L, 2.6, { color: COLORS.ink, width: s.end === 'fixed' ? 4 : 1.5, dash: s.end === 'fixed' ? null : [5, 4] });
    plane.text(s.end === 'fixed' ? '固定端' : '自由端', L, 2.4, { dx: 8, size: 13, bold: true });
  }
  const steady = s.mode === 'standing' || (s.mode === 'reflect' && s.wave === 'cont' && t >= (2 * L) / V);
  if (show && steady) {
    const [nodes, anti] = nodesAntinodes();
    for (const x of nodes) { plane.point(x, 0, { r: 5, color: COLORS.third }); plane.text('節', x, -2.25, { align: 'center', size: 12, bold: true, color: COLORS.third }); }
    for (const x of anti) { plane.segment(x, -2, x, 2, { color: 'rgba(226,112,58,0.35)', width: 1.5 }); plane.text('腹', x, 2.3, { align: 'center', size: 12, bold: true, color: COLORS.warm }); }
    const env = s.mode === 'standing' ? (x) => 2 * A * Math.abs(Math.cos((2 * Math.PI * x) / LAM)) : (x) => 2 * A * Math.abs(s.end === 'fixed' ? Math.sin((2 * Math.PI * (L - x)) / LAM) : Math.cos((2 * Math.PI * (L - x)) / LAM));
    const to = s.mode === 'standing' ? XMAX : L;
    plane.func(env, { from: 0, to, color: 'rgba(138,79,209,0.3)', width: 1.5, dash: [4, 4] });
    plane.func((x) => -env(x), { from: 0, to, color: 'rgba(138,79,209,0.3)', width: 1.5, dash: [4, 4] });
  }
  const showSecond = show || s.mode !== 'reflect';
  if (s.comp || !show) {
    plane.func(p1, { color: COLORS.main, width: 2, dash: [6, 4] });
    if (showSecond) plane.func(p2, { color: COLORS.second, width: 2, dash: [6, 4] });
  }
  if (show) plane.func((x) => p1(x) + p2(x), { color: COLORS.red, width: 3.5 });
  sketch.draw();
}
const redraw = redrawer(draw);

function update() {
  const s = state;
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.m === s.mode));
  document.querySelectorAll('#signSeg button').forEach((b) => b.classList.toggle('active', Number(b.dataset.s) === s.sign));
  document.querySelectorAll('#endSeg button').forEach((b) => b.classList.toggle('active', b.dataset.e === s.end));
  document.querySelectorAll('#waveSeg button').forEach((b) => b.classList.toggle('active', b.dataset.w === s.wave));
  for (const b of document.querySelectorAll('#signSeg button, #endSeg button, #waveSeg button')) b.disabled = !!lesson.lock && !b.classList.contains('active');
  $('pulseOpts').hidden = s.mode !== 'pulse';
  $('reflectOpts').hidden = s.mode !== 'reflect';
  $('opts').hidden = s.mode === 'standing';
  $('tRange').max = TMAX[s.mode];
  s.t = Math.min(s.t, TMAX[s.mode]);
  $('tRange').value = s.t;
  $('tVal').textContent = fmt(s.t, 2);
  $('compChk').checked = s.comp;
  $('stepBtn').hidden = s.mode === 'pulse';
  $('playBtn').textContent = s.playing ? '❚❚ 止める' : '▶ 動かす';
  const names = s.mode === 'reflect' ? ['入射波', '反射波'] : s.mode === 'pulse' ? ['左からのパルス', '右からのパルス'] : ['右へ進む波', '左へ進む波'];
  $('legend').innerHTML = `<span><i style="border-color:${COLORS.main};border-top-style:dashed"></i>${names[0]}</span><span><i style="border-color:${COLORS.second};border-top-style:dashed"></i>${names[1]}</span><span><i style="border-color:${COLORS.red}"></i>合成波</span>`;
  const hidden = lesson.answer !== 'show';
  if (s.mode === 'pulse') {
    $('readout').innerHTML = `重なったとき、合成波の高さは：<b></b>`;
    hideable($('readout').querySelector('b'), s.sign > 0 ? '2つの和（2 倍の山）' : '打ち消しあって 0', hidden);
    $('hint').textContent = '2つのパルスが重なると、どんな形になる？　通りすぎたあと、それぞれの形はどうなる？';
  } else if (s.mode === 'reflect') {
    $('readout').innerHTML = `${s.end === 'fixed' ? '固定端' : '自由端'}で反射した波：<b></b>`;
    hideable($('readout').querySelector('b'), s.end === 'fixed' ? '山が谷になってもどる（位相が π ずれる）' : '山は山のままもどる', hidden);
    $('hint').textContent = s.wave === 'pulse' ? '反射した波はどんな形でもどってくる？　予想をかいてから確かめよう。' : '入射波と反射波が重なると、定在波ができる。端は節？腹？';
  } else {
    $('readout').innerHTML = `λ ＝ ${LAM}、v ＝ ${V}<br>となりあう節と節の間：<b></b><br>腹の振幅：<b></b>`;
    const bs = $('readout').querySelectorAll('b');
    hideable(bs[0], `λ/2 ＝ ${LAM / 2}`, hidden);
    hideable(bs[1], `2A ＝ ${2 * A}`, hidden);
    $('hint').textContent = '逆向きに進む2つの波を重ねると、波形は進まずにその場でふるえる。まったく動かない点はどこ？';
  }
  redraw();
}

// ---------- 操作 ----------
let last = 0;
function loop(now) {
  if (!state.playing) return;
  state.t = Math.min(TMAX[state.mode], state.t + Math.max(0, Math.min(0.05, (now - last) / 1000)) * 1.5);
  last = now;
  if (state.t >= TMAX[state.mode]) state.playing = false;
  update();
  if (state.playing) requestAnimationFrame(loop);
}
$('playBtn').addEventListener('click', () => {
  if (state.t >= TMAX[state.mode]) state.t = 0;
  state.playing = !state.playing;
  last = performance.now();
  if (state.playing) requestAnimationFrame(loop);
  update();
});
$('stepBtn').addEventListener('click', () => { state.playing = false; state.t = Math.min(TMAX[state.mode], Math.round((state.t + T / 8) / (T / 8)) * (T / 8)); update(); });
$('resetBtn').addEventListener('click', () => { state.playing = false; state.t = 0; update(); });
$('tRange').addEventListener('input', (e) => { state.t = Number(e.target.value); state.playing = false; update(); });
$('compChk').addEventListener('change', (e) => { state.comp = e.target.checked; update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.t = 0; state.playing = false; update(); }));
document.querySelectorAll('#signSeg button').forEach((b) => b.addEventListener('click', () => { state.sign = Number(b.dataset.s); update(); }));
document.querySelectorAll('#endSeg button').forEach((b) => b.addEventListener('click', () => { state.end = b.dataset.e; update(); }));
document.querySelectorAll('#waveSeg button').forEach((b) => b.addEventListener('click', () => { state.wave = b.dataset.w; state.t = 0; update(); }));
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('standing-wave', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    if (v.sign) state.sign = Number(v.sign);
    if (v.end) state.end = v.end;
    if (v.wave) state.wave = v.wave;
    const t = Number(v.t);
    state.t = v.t !== null && v.t !== '' && Number.isFinite(t) ? Math.max(0, t) : 0;
    state.comp = v.comp !== false;
    state.playing = false;
    if (v.predict !== 'on') sketch.clear();
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.modeLock && b.dataset.m !== state.mode; });
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
