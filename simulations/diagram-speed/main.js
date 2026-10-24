'use strict';

/*
 * 速さとダイヤグラム（中2 C(1) 一次関数の利用）
 * 2人の進み方を、横軸を時間・縦軸を道のりとするグラフ（ダイヤグラム）に表す。
 * 2つのグラフの交点が、出会う（追いつく）時刻と場所。傾きは速さを表す。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const PRESETS = {
  catch: {
    name: '弟が自転車で兄を追いかける',
    text: '兄は家から 2400 m はなれた駅へ、分速 80 m で歩いて向かいました。弟は兄が出発してから 10 分後に、自転車で分速 240 m で同じ道を追いかけました。弟が兄に追いつくのは何分後？',
    D: 2400, places: ['家', '駅'], names: ['兄', '弟'], va: 80, vb: 240, tb: 10, from: 'start',
  },
  meet: {
    name: '2人が反対側から出発して出会う',
    text: 'A さんは家から 3000 m はなれた図書館へ分速 60 m で、B さんは同時に図書館から家へ分速 90 m で向かいました。2人が出会うのは何分後？',
    D: 3000, places: ['家', '図書館'], names: ['A', 'B'], va: 60, vb: 90, tb: 0, from: 'end',
  },
  late: {
    name: 'あとから出発しても先に着く？',
    text: '姉は家から 1800 m はなれた学校へ分速 60 m で歩きました。妹は姉が出発してから 6 分後に分速 100 m で走って向かいました。妹は姉に追いつけるかな？',
    D: 1800, places: ['家', '学校'], names: ['姉', '妹'], va: 60, vb: 100, tb: 6, from: 'start',
  },
};

const state = { preset: 'catch', va: 80, vb: 240, tb: 10, from: 'start', t: 0, playing: false };
const lesson = { answer: 'show', graph: 'show' };

const pre = () => PRESETS[state.preset];

// 時刻 t の位置（家からの道のり）。着いたら止まる
function posA(t) { return Math.min(pre().D, state.va * Math.max(0, t)); }
function posB(t) {
  const d = state.vb * Math.max(0, t - state.tb);
  return state.from === 'start' ? Math.min(pre().D, d) : Math.max(0, pre().D - d);
}
const arriveA = () => pre().D / state.va;
const arriveB = () => state.tb + pre().D / state.vb;
const tMax = () => Math.ceil(Math.max(arriveA(), arriveB()) / 5) * 5;

// 出会う（追いつく）時刻：2人とも動いている間で、位置が同じになるとき
function meeting() {
  const D = pre().D;
  let t;
  if (state.from === 'start') {
    if (state.vb <= state.va || state.tb === 0) return null;
    t = (state.vb * state.tb) / (state.vb - state.va);
  } else {
    t = (D + state.vb * state.tb) / (state.va + state.vb);
    if (t < state.tb) t = null;
  }
  if (t === null || t > arriveA() + 1e-9 || t > arriveB() + 1e-9) return null;
  return { t, x: posA(t) };
}

// ---------- 道 ----------

function drawRoad() {
  const c = $('road');
  const r = c.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  if (c.width !== Math.round(r.width * dpr)) { c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); }
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, r.width, r.height);
  const p = pre();
  const L = 50, R = r.width - 60;
  const X = (d) => L + ((R - L) * d) / p.D;
  ctx.strokeStyle = '#c9ced4';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(L, 50); ctx.lineTo(R, 50); ctx.stroke();
  ctx.fillStyle = COLORS.ink;
  ctx.font = `bold 14px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`🏠 ${p.places[0]}`, L, 80);
  ctx.fillText(p.places[1], R, 80);
  ctx.fillText(`${p.D} m`, R, 18);
  const who = [[posA(state.t), COLORS.main, p.names[0]], [posB(state.t), COLORS.second, p.names[1]]];
  for (const [d, color, name] of who) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(X(d), 50, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = `bold 12px ${FONT}`;
    ctx.textBaseline = 'middle';
    ctx.fillText(name, X(d), 50);
    ctx.textBaseline = 'alphabetic';
  }
}

// ---------- グラフ ----------

const plane = new Plane($('plane'), { equal: false, xLabel: '時間〔分〕', yLabel: '家からの道のり〔m〕', pad: { l: 50, r: 14, t: 24, b: 28 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

function draw() {
  const p = pre();
  plane.setView({ xmin: 0, xmax: tMax(), ymin: 0, ymax: p.D * 1.08, xStep: tMax() > 40 ? 5 : tMax() > 20 ? 2 : 1, yStep: p.D >= 3000 ? 500 : 200 });
  plane.begin();
  plane.grid();
  plane.axes();
  if (lesson.graph === 'show') {
    const t = state.t;
    plane.func(posA, { color: COLORS.main, width: 3, from: 0, to: Math.min(t, arriveA()) });
    if (t > state.tb) plane.func(posB, { color: COLORS.second, width: 3, from: state.tb, to: Math.min(t, arriveB()) });
    plane.point(Math.min(t, arriveA()), posA(t), { r: 5, color: COLORS.main });
    if (t >= state.tb) plane.point(Math.min(t, arriveB()), posB(t), { r: 5, color: COLORS.second });
    const m = meeting();
    if (m && lesson.answer === 'show' && t >= m.t) {
      plane.segment(m.t, 0, m.t, m.x, { color: COLORS.red, width: 1.2, dash: [4, 4] });
      plane.segment(0, m.x, m.t, m.x, { color: COLORS.red, width: 1.2, dash: [4, 4] });
      plane.point(m.t, m.x, { r: 8, color: COLORS.red, halo: 'rgba(208,64,43,0.18)', label: `(${fmt(m.t, 1)}分, ${fmt(m.x, 0)}m)` });
    }
  }
  sketch.draw();
}
const redraw = redrawer(draw);

function update() {
  const p = pre();
  $('presetSel').value = state.preset;
  $('problem').textContent = p.text;
  $('vaRange').value = state.va;
  $('vaVal').textContent = `分速 ${state.va} m`;
  $('vbRange').value = state.vb;
  $('vbVal').textContent = `分速 ${state.vb} m`;
  $('tbRange').value = state.tb;
  $('tbVal').textContent = `${state.tb} 分後`;
  document.querySelectorAll('#fromSeg button').forEach((b) => b.classList.toggle('active', b.dataset.from === state.from));
  $('tRange').max = tMax();
  $('tRange').value = state.t;
  $('tVal').textContent = `${fmt(state.t, 1)} 分`;
  $('graphStage').classList.toggle('covered', lesson.graph === 'hide');
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 動かす';
  $('now').innerHTML = `${p.names[0]}：家から <b>${fmt(posA(state.t), 0)}</b> m　${p.names[1]}：家から <b>${fmt(posB(state.t), 0)}</b> m<br>2人の間の道のり <b>${fmt(Math.abs(posA(state.t) - posB(state.t)), 0)}</b> m`;
  const m = meeting();
  const word = state.from === 'start' ? '追いつく' : '出会う';
  $('meet').innerHTML = `${word}のは：<b></b>`;
  hideable($('meet').querySelector('b'), m ? `${fmt(m.t, 1)} 分後、家から ${fmt(m.x, 0)} m の地点` : `${p.places[1]}に着くまでに${word}ことはない`, lesson.answer !== 'show');
  $('hint').textContent = 'グラフの傾きは速さ（分速）を表します。2つのグラフの交点の座標が、' + word + '時刻と場所です。';
  drawRoad();
  redraw();
}

// ---------- 操作 ----------

for (const [id, p] of Object.entries(PRESETS)) {
  const o = document.createElement('option');
  o.value = id;
  o.textContent = p.name;
  $('presetSel').append(o);
}
function loadPreset(id) {
  const p = PRESETS[id];
  Object.assign(state, { preset: id, va: p.va, vb: p.vb, tb: p.tb, from: p.from, t: 0, playing: false });
}
$('presetSel').addEventListener('change', (e) => { loadPreset(e.target.value); sketch.clear(); update(); });
$('vaRange').addEventListener('input', (e) => { state.va = Number(e.target.value); update(); });
$('vbRange').addEventListener('input', (e) => { state.vb = Number(e.target.value); update(); });
$('tbRange').addEventListener('input', (e) => { state.tb = Number(e.target.value); update(); });
document.querySelectorAll('#fromSeg button').forEach((b) => b.addEventListener('click', () => { state.from = b.dataset.from; update(); }));
$('tRange').addEventListener('input', (e) => { state.t = Number(e.target.value); update(); });

let last = 0;
function loop(now) {
  if (!state.playing) return;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  state.t = Math.min(tMax(), state.t + dt * tMax() / 8); // 8 秒くらいで最後まで
  if (state.t >= tMax()) state.playing = false;
  update();
  if (state.playing) requestAnimationFrame(loop);
}
$('playBtn').addEventListener('click', () => {
  if (state.t >= tMax()) state.t = 0;
  state.playing = !state.playing;
  last = performance.now();
  if (state.playing) requestAnimationFrame(loop);
  update();
});

loadPreset('catch');
new ResizeObserver(() => { drawRoad(); redraw(); }).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('diagram-speed', (v, { entered }) => {
  if (entered) {
    if (v.preset) loadPreset(v.preset);
    state.t = v.startAt === 'end' ? tMax() : 0;
    state.playing = false;
    // 予想は、新しくかき始めるとき・使わないときだけ消す（確かめるステップでは残してくらべる）
    if (v.predict !== 'on') sketch.clear();
  }
  $('presetSel').disabled = !!v.lock;
  ['vaRange', 'vbRange', 'tbRange'].forEach((id) => { $(id).disabled = !!v.lock; });
  document.querySelectorAll('#fromSeg button').forEach((b) => { b.disabled = !!v.lock; });
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});
