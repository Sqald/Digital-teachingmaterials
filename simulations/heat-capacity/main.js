'use strict';

/*
 * 熱量と比熱・熱平衡（物理基礎 (2) 熱）
 * 熱量 Q ＝ mcΔT（m〔g〕、比熱 c〔J/(g·K)〕）。熱容量 C ＝ mc。
 * 温度のちがう物体をふれさせると、高温の物体が失った熱量 ＝ 低温の物体が得た熱量（熱量の保存）。
 * 熱平衡の温度 T ＝ (m₁c₁T₁ ＋ m₂c₂T₂)/(m₁c₁ ＋ m₂c₂)。温度は指数関数的に近づくとしてかく（外へ熱は逃げない）。
 * 同じヒーター（20 W）であたためると、1 秒ごとの温度上昇は 20/(mc)。比熱が小さいものほど温度が上がりやすい。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const SUBS = {
  water: { name: '水', c: 4.19, color: 'rgba(80,160,230,0.55)' },
  oil: { name: 'サラダ油', c: 2.0, color: 'rgba(242,190,60,0.6)' },
  al: { name: 'アルミニウム', c: 0.9, color: '#c3cad1' },
  fe: { name: '鉄', c: 0.45, color: '#8a9096' },
  cu: { name: '銅', c: 0.38, color: '#c8814a' },
  pb: { name: '鉛', c: 0.13, color: '#6f7480' },
};
const P = 20, TAU = 25;
const TMAX = { mix: 150, heat: 300 };

const state = { mode: 'mix', A: { sub: 'fe', m: 200, T0: 90 }, B: { sub: 'water', m: 100, T0: 20 }, t: 0, playing: false };
const lesson = { answer: 'show', graph: 'show' };
const C = (o) => o.m * SUBS[o.sub].c;
const Tf = () => (C(state.A) * state.A.T0 + C(state.B) * state.B.T0) / (C(state.A) + C(state.B));
function temps(t) {
  if (state.mode === 'mix') {
    const f = Tf(), e = Math.exp(-t / TAU);
    return [f + (state.A.T0 - f) * e, f + (state.B.T0 - f) * e];
  }
  return [state.A, state.B].map((o) => Math.min(100, o.T0 + (P * t) / C(o)));
}

const scene = new Plane($('scene'), { equal: false, xmin: 0, xmax: 16, ymin: 0, ymax: 7, pad: { l: 0, r: 0, t: 0, b: 0 } });
const graph = new Plane($('graph'), { equal: false, xmin: 0, xmax: 160, ymin: 0, ymax: 100, xStep: 20, yStep: 10, xLabel: 't〔s〕', yLabel: 'T〔℃〕', pad: { l: 40, r: 12, t: 18, b: 26 } });
const sketch = new Sketch(graph, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const COL = [COLORS.red, COLORS.main];

function thermo(x, T, color, label) {
  const y0 = 1.2, y1 = 6.2, h = (Math.max(0, Math.min(100, T)) / 100) * (y1 - y0);
  scene.rect(x - 0.12, y0, x + 0.12, y1, { fill: '#fff', stroke: COLORS.ink, width: 1.2 });
  scene.rect(x - 0.07, y0, x + 0.07, y0 + h, { fill: color });
  scene.circle(x, y0 - 0.15, 9, { px: true, fill: color });
  scene.text(`${fmt(T, 1)} ℃`, x, y0 + h, { dx: 14, size: 15, bold: true, color });
  scene.text(label, x, y1, { dy: -12, align: 'center', size: 12, color: COLORS.soft });
}

function drawScene() {
  scene.begin();
  const [TA, TB] = temps(state.t);
  const A = SUBS[state.A.sub], B = SUBS[state.B.sub];
  if (state.mode === 'mix') {
    // 断熱容器
    scene.rect(2, 0.4, 10, 5.4, { fill: '#f3f0e6', stroke: COLORS.ink, width: 2.5 });
    scene.rect(2.4, 0.8, 9.6, 4.6, { fill: B.color });
    scene.text(`${B.name} ${state.B.m} g`, 6, 4.6, { dy: -12, align: 'center', size: 13, bold: true });
    scene.rect(4.6, 1.0, 7.4, 2.6, { fill: A.color, stroke: COLORS.ink, width: 2 });
    scene.text(`${A.name} ${state.A.m} g`, 6, 1.8, { align: 'center', size: 13, bold: true, color: '#fff', bg: 'rgba(0,0,0,0.35)' });
    if (lesson.answer === 'show' && Math.abs(TA - TB) > 0.5) {
      const dir = TA > TB ? 1 : -1;
      for (const x of [4.4, 7.6]) scene.vector(x, 1.8, x + dir * (x < 6 ? -0.7 : 0.7), 1.8 + 0.6, { color: COLORS.warm, width: 3 });
      scene.text('熱', 6, 3.0, { align: 'center', size: 14, bold: true, color: COLORS.warm });
    }
    thermo(12, TA, COL[0], A.name);
    thermo(14.2, TB, COL[1], B.name);
  } else {
    for (const [i, o, s, T] of [[0, state.A, A, TA], [1, state.B, B, TB]]) {
      const x = 1 + i * 7.4;
      scene.rect(x, 1.4, x + 3.2, 4.6, { fill: s.color, stroke: COLORS.ink, width: 2 });
      scene.text(`${s.name} ${o.m} g`, x + 1.6, 4.6, { dy: -12, align: 'center', size: 13, bold: true });
      // ヒーター
      scene.rect(x + 0.6, 0.6, x + 2.6, 1.2, { fill: state.playing ? '#f08a4b' : '#c9cfd6', stroke: COLORS.ink, width: 1.5 });
      scene.text(`${P} W`, x + 1.6, 0.9, { align: 'center', size: 11, bold: true, bg: false });
      thermo(x + 4.6, T, COL[i], s.name);
    }
  }
}

function drawGraph() {
  const tmax = TMAX[state.mode];
  graph.setView({ xmin: 0, xmax: tmax * 1.05, xStep: tmax / 6 });
  graph.begin();
  graph.grid();
  graph.axes();
  if (lesson.graph === 'show') {
    for (const i of [0, 1]) {
      graph.func((t) => temps(t)[i], { from: 0, to: state.t, color: COL[i], width: 3 });
      graph.point(state.t, temps(state.t)[i], { r: 5, color: COL[i] });
    }
    if (state.mode === 'mix' && lesson.answer === 'show' && state.t > 0) {
      graph.segment(0, Tf(), tmax * 1.05, Tf(), { color: COLORS.soft, width: 1.5, dash: [6, 4] });
    }
  }
  sketch.draw();
}

function draw() { drawScene(); drawGraph(); }
const redraw = redrawer(draw);

function buildObj(key, title) {
  const box = $(key === 'A' ? 'objA' : 'objB');
  const opts = Object.entries(SUBS).map(([k, s]) => `<option value="${k}">${s.name}（c ＝ ${s.c}）</option>`).join('');
  box.innerHTML = `<div class="label" style="color:${COL[key === 'A' ? 0 : 1]}">${title}</div>
    <div class="obj">
      <span>物質</span><select aria-label="${title}の物質">${opts}</select>
      <span>質量</span><div class="obj-row"><input type="range" data-k="m" min="50" max="500" step="50" aria-label="${title}の質量"><span class="v" data-v="m"></span></div>
      <span>はじめ</span><div class="obj-row"><input type="range" data-k="T0" min="0" max="100" step="5" aria-label="${title}のはじめの温度"><span class="v" data-v="T0"></span></div>
    </div>`;
  box.querySelector('select').addEventListener('change', (e) => { state[key].sub = e.target.value; stop(); update(); });
  box.querySelectorAll('input').forEach((inp) => inp.addEventListener('input', (e) => { state[key][e.target.dataset.k] = Number(e.target.value); stop(); update(); }));
}

function update() {
  const s = state, hidden = lesson.answer !== 'show';
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.m === s.mode));
  for (const key of ['A', 'B']) {
    const box = $(key === 'A' ? 'objA' : 'objB');
    box.querySelector('.label').textContent = s.mode === 'mix' ? (key === 'A' ? '入れる物体（高温）' : '容器の中（低温）') : (key === 'A' ? '左の容器' : '右の容器');
    box.querySelector('select').value = s[key].sub;
    box.querySelector('[data-k=m]').value = s[key].m;
    box.querySelector('[data-k=T0]').value = s[key].T0;
    box.querySelector('[data-v=m]').textContent = `${s[key].m} g`;
    box.querySelector('[data-v=T0]').textContent = `${s[key].T0} ℃`;
    for (const e of box.querySelectorAll('select, input')) e.disabled = !!lesson.lock;
  }
  $('graphStage').classList.toggle('covered', lesson.graph !== 'show');
  $('playBtn').textContent = s.playing ? '❚❚ 止める' : s.mode === 'mix' ? '▶ 入れる' : '▶ あたためる';
  $('tText').textContent = `t ＝ ${Math.round(s.t)} s`;
  const [TA, TB] = temps(s.t);
  const A = SUBS[s.A.sub], B = SUBS[s.B.sub];
  if (s.mode === 'mix') {
    const QA = C(s.A) * (s.A.T0 - TA), QB = C(s.B) * (TB - s.B.T0);
    $('readout').innerHTML = `熱容量：${A.name} ${fmt(C(s.A), 1)} J/K、${B.name} ${fmt(C(s.B), 1)} J/K<br>${A.name}が失った熱量：${fmt(QA, 0)} J<br>${B.name}が得た熱量：${fmt(QB, 0)} J<br>最後の温度（熱平衡）：<b></b>`;
    hideable($('readout').querySelector('b'), `${fmt(Tf(), 1)} ℃`, hidden);
    $('hint').textContent = '失った熱量と得た熱量をくらべよう。最後の温度は、はじめの2つの温度のちょうど真ん中になる？';
  } else {
    $('readout').innerHTML = `1 秒間に加える熱量：${P} J<br>${A.name}：1 秒に <b></b> 上がる<br>${B.name}：1 秒に <b></b> 上がる`;
    const bs = $('readout').querySelectorAll('b');
    hideable(bs[0], `${fmt(P / C(s.A), 3)} ℃`, hidden);
    hideable(bs[1], `${fmt(P / C(s.B), 3)} ℃`, hidden);
    $('hint').textContent = '同じ熱量を加えても、物質や質量によって温度の上がり方がちがう。比熱が大きいのはどっち？（100 ℃ で止める）';
  }
  redraw();
}

// ---------- 操作 ----------
let last = 0;
function loop(now) {
  if (!state.playing) return;
  const tmax = TMAX[state.mode];
  state.t = Math.min(tmax, state.t + Math.max(0, Math.min(0.05, (now - last) / 1000)) * (tmax / 12));
  last = now;
  if (state.t >= tmax) state.playing = false;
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
const stop = () => { state.t = 0; state.playing = false; };
$('resetBtn').addEventListener('click', () => { stop(); update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => {
  state.mode = b.dataset.m;
  if (state.mode === 'heat') { state.A = { sub: 'water', m: 100, T0: 20 }; state.B = { sub: 'oil', m: 100, T0: 20 }; }
  else { state.A = { sub: 'fe', m: 200, T0: 90 }; state.B = { sub: 'water', m: 100, T0: 20 }; }
  stop(); update();
}));
buildObj('A', 'A');
buildObj('B', 'B');
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('heat-capacity', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    for (const key of ['A', 'B']) {
      if (v[`sub${key}`] && SUBS[v[`sub${key}`]]) state[key].sub = v[`sub${key}`];
      for (const k of ['m', 'T0']) {
        const x = Number(v[`${k}${key}`]);
        if (v[`${k}${key}`] !== null && v[`${k}${key}`] !== '' && Number.isFinite(x)) state[key][k] = x;
      }
    }
    stop();
    if (v.predict !== 'on') sketch.clear();
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.modeLock && b.dataset.m !== state.mode; });
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});
