'use strict';

/*
 * 電力と発熱・エネルギーの変換（中2 理科 (3) 電流のはたらき／中3 (7) エネルギーと科学技術）
 * 電熱線で水をあたためる：発生する熱量〔J〕＝ 電力〔W〕× 時間〔s〕。上昇温度は電力と時間に比例する
 * （水 100 g を 1 ℃ 上げるのに約 420 J。熱が逃げないとしたときの値）。
 * エネルギーの変換：器具はエネルギーを目的の形に変えるが、一部は熱などとして出ていく。変換効率＝目的のエネルギー÷もとのエネルギー。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const DEVICES = {
  bulb: { name: '白熱電球', from: '電気', to: '光', eff: 10, loss: '熱' },
  led: { name: 'LED 電球', from: '電気', to: '光', eff: 30, loss: '熱' },
  motor: { name: 'モーター', from: '電気', to: '運動', eff: 70, loss: '熱・音' },
  gen: { name: '手回し発電機', from: '運動', to: '電気', eff: 50, loss: '熱・音' },
  thermal: { name: '火力発電所', from: '化学', to: '電気', eff: 40, loss: '熱' },
  solar: { name: '太陽電池', from: '光', to: '電気', eff: 20, loss: '熱' },
  stove: { name: '電気ストーブ', from: '電気', to: '熱', eff: 100, loss: '' },
};
const FORM_COLOR = { 電気: '#f2b01e', 光: '#ffd84d', 運動: '#1f7ad1', 熱: '#d0402b', 化学: '#8a4fd1', '熱・音': '#9aa5b1' };

const state = { mode: 'heat', P: 6, t: 0, done: { 6: 0, 9: 0, 18: 0 }, playing: false, dev: 'bulb' };
const lesson = { answer: 'show', graph: 'show' };

const dT = (P, t) => (P * t) / 420;

// ---------- 電熱線 ----------
function drawScene() {
  const c = $('scene');
  const r = c.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr);
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height;
  ctx.clearRect(0, 0, W, H);
  // 発ぽうポリスチレンのカップと水
  const cx = W * 0.42, cw = W * 0.26, top = H * 0.32, bot = H * 0.9;
  ctx.fillStyle = '#f3f0e6';
  ctx.fillRect(cx - cw / 2 - 8, top, cw + 16, bot - top + 8);
  ctx.fillStyle = 'rgba(80,160,230,0.3)';
  ctx.fillRect(cx - cw / 2, top + 16, cw, bot - top - 16);
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(cx - cw / 2 - 8, top, cw + 16, bot - top + 8);
  // 電熱線（コイル）
  const on = state.playing;
  ctx.strokeStyle = on ? '#e2703a' : '#7a5c3a';
  ctx.lineWidth = state.P === 18 ? 4 : state.P === 9 ? 3 : 2;
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const x = cx - cw * 0.3 + (cw * 0.6 * i) / 40;
    const y = bot - 30 + Math.sin(i * 1.2) * 10;
    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.stroke();
  // 導線と電源
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - cw * 0.3, bot - 30); ctx.lineTo(cx - cw * 0.3, top - 30); ctx.lineTo(W * 0.08, top - 30); ctx.lineTo(W * 0.08, H * 0.6);
  ctx.moveTo(cx + cw * 0.3, bot - 30); ctx.lineTo(cx + cw * 0.3, top - 50); ctx.lineTo(W * 0.16, top - 50); ctx.lineTo(W * 0.16, H * 0.6);
  ctx.stroke();
  ctx.fillStyle = '#e8ebef';
  ctx.fillRect(W * 0.04, H * 0.6, W * 0.16, H * 0.22);
  ctx.strokeRect(W * 0.04, H * 0.6, W * 0.16, H * 0.22);
  ctx.fillStyle = COLORS.ink;
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('電源 6 V', W * 0.12, H * 0.73);
  ctx.fillText(`${fmt(state.P / 6, 2)} A`, W * 0.12, H * 0.79);
  // 温度計
  const tx = cx + cw * 0.22, ty0 = top - 40, ty1 = bot - 50;
  ctx.fillStyle = '#fff';
  ctx.fillRect(tx - 5, ty0, 10, ty1 - ty0);
  ctx.strokeRect(tx - 5, ty0, 10, ty1 - ty0);
  const T = 20 + dT(state.P, state.t);
  const frac = Math.min(1, (T - 15) / 25);
  ctx.fillStyle = COLORS.red;
  ctx.fillRect(tx - 3, ty1 - (ty1 - ty0) * frac, 6, (ty1 - ty0) * frac);
  ctx.beginPath(); ctx.arc(tx, ty1 + 6, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'left';
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillText(`${fmt(T, 1)} ℃`, tx + 16, ty1 - (ty1 - ty0) * frac + 6);
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = COLORS.soft;
  ctx.fillText('水 100 g（はじめ 20 ℃）', cx - cw / 2, bot + 26);
  ctx.textAlign = 'right';
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(`${Math.floor(state.t / 60)} 分 ${state.t % 60} 秒`, W - 10, 24);
}

// ---------- 変換 ----------
function drawFlow() {
  const c = $('flow');
  const r = c.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr);
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height;
  ctx.clearRect(0, 0, W, H);
  const d = DEVICES[state.dev];
  const show = lesson.answer === 'show';
  const total = H * 0.6, y0 = H * 0.18;
  const x0 = W * 0.08, xm = W * 0.42, x1 = W * 0.8;
  const useful = total * (d.eff / 100), loss = total - useful;
  // もとのエネルギー
  ctx.fillStyle = FORM_COLOR[d.from];
  ctx.fillRect(x0, y0, xm - x0, total);
  ctx.fillStyle = COLORS.ink;
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`${d.from}エネルギー 100`, (x0 + xm) / 2 - 10, y0 + total / 2);
  // 装置
  ctx.fillStyle = '#e8ebef';
  ctx.fillRect(xm - 20, y0 - 20, 40, total + 40);
  ctx.strokeStyle = COLORS.ink;
  ctx.strokeRect(xm - 20, y0 - 20, 40, total + 40);
  ctx.save();
  ctx.translate(xm, y0 + total / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(d.name, 0, 5);
  ctx.restore();
  // 目的のエネルギー（まっすぐ）
  ctx.fillStyle = FORM_COLOR[d.to];
  ctx.beginPath();
  ctx.moveTo(xm + 20, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1 + 24, y0 + useful / 2); ctx.lineTo(x1, y0 + useful); ctx.lineTo(xm + 20, y0 + useful);
  ctx.fill();
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'left';
  ctx.fillText(`${d.to}エネルギー ${show ? d.eff : '?'}`, xm + 30, y0 + Math.max(16, useful / 2 + 5));
  // 熱などとして出ていく（下に曲がる）
  if (loss > 0.5) {
    ctx.fillStyle = FORM_COLOR[d.loss] || '#9aa5b1';
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    // 外側（上の辺）から大きく曲がり、内側（下の辺）は小さく曲がる帯
    ctx.moveTo(xm + 20, y0 + useful);
    ctx.quadraticCurveTo(xm + 60 + loss, y0 + useful, xm + 60 + loss, H - 4);
    ctx.lineTo(xm + 60, H - 4);
    ctx.quadraticCurveTo(xm + 60, y0 + total, xm + 20, y0 + total);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(`${d.loss}エネルギー ${show ? 100 - d.eff : '?'}（目的以外）`, xm + 70 + loss, H - 14);
  }
}

// ---------- グラフ ----------
const graph = new Plane($('graph'), { equal: false, xmin: 0, xmax: 5.2, ymin: 0, ymax: 14, xStep: 1, yStep: 2, xLabel: '時間〔分〕', yLabel: '上昇温度〔℃〕', pad: { l: 36, r: 12, t: 22, b: 28 } });
const sketch = new Sketch(graph, { onChange: () => redrawAll() });
const predict = predictTools(sketch, { onChange: () => redrawAll() });
const P_COLOR = { 6: COLORS.main, 9: COLORS.second, 18: COLORS.red };

function drawGraph() {
  graph.begin();
  graph.grid();
  graph.axes();
  if (lesson.graph === 'show') {
    for (const P of [6, 9, 18]) {
      const to = P === state.P ? state.t : state.done[P];
      if (to > 0) {
        graph.func((m) => dT(P, m * 60), { color: P_COLOR[P], width: 3, from: 0, to: to / 60 });
        graph.text(`${P} W`, to / 60, dT(P, to), { dx: 6, dy: -8, size: 12, bold: true, color: P_COLOR[P] });
      }
    }
  }
  sketch.draw();
}

function draw() {
  if (state.mode === 'heat') { drawScene(); drawGraph(); } else drawFlow();
}
const redrawAll = redrawer(draw);

function update() {
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.mode === state.mode));
  const heat = state.mode === 'heat';
  $('heatView').hidden = !heat;
  $('convView').hidden = heat;
  $('graphBox').hidden = !heat;
  $('devBox').hidden = heat;
  $('tRange').value = state.t;
  $('tVal').textContent = `${fmt(state.t / 60, 2)} 分`;
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 電流を流す';
  document.querySelectorAll('#powSeg button').forEach((b) => b.classList.toggle('active', Number(b.dataset.p) === state.P));
  $('graphStage').classList.toggle('covered', lesson.graph === 'hide');
  const hidden = lesson.answer !== 'show';
  if (heat) {
    const Q = state.P * state.t;
    $('readout').innerHTML = `電力 ${state.P} W（電流 ${fmt(state.P / 6, 2)} A）<br>電力量（発生した熱量）＝ ${state.P} W × ${state.t} s ＝ <b></b><br>水の上昇温度：<b></b>`;
    const bs = $('readout').querySelectorAll('b');
    hideable(bs[0], `${Q} J`, hidden);
    hideable(bs[1], `${fmt(dT(state.P, state.t), 1)} ℃`, hidden);
    $('hint').textContent = '電熱線の電力を変えて、5 分間ずつ電流を流してみよう。上昇温度は時間・電力とどんな関係？';
  } else {
    const d = DEVICES[state.dev];
    $('devSel').value = state.dev;
    $('readout').innerHTML = `${d.name}：${d.from}エネルギー → ${d.to}エネルギー<br>変換効率：<b></b>`;
    hideable($('readout').querySelector('b'), `${d.eff}%`, hidden);
    $('hint').textContent = 'エネルギーは変換されても、全体の量は変わらない（エネルギーの保存）。目的以外のエネルギー（おもに熱）が少ないほど効率がよい。';
  }
  redrawAll();
}

// ---------- 操作 ----------
for (const [id, d] of Object.entries(DEVICES)) {
  const o = document.createElement('option');
  o.value = id;
  o.textContent = d.name;
  $('devSel').append(o);
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.mode; state.playing = false; update(); }));
document.querySelectorAll('#powSeg button').forEach((b) => b.addEventListener('click', () => {
  state.done[state.P] = Math.max(state.done[state.P], state.t);
  state.P = Number(b.dataset.p);
  state.t = 0;
  state.playing = false;
  update();
}));
$('devSel').addEventListener('change', (e) => { state.dev = e.target.value; update(); });
$('tRange').addEventListener('input', (e) => { state.t = Number(e.target.value); state.playing = false; update(); });
$('resetBtn').addEventListener('click', () => { state.t = 0; state.done = { 6: 0, 9: 0, 18: 0 }; state.playing = false; update(); });
let last = 0, acc = 0;
function loop(now) {
  if (!state.playing) return;
  acc += Math.max(0, Math.min(0.05, (now - last) / 1000)) * 30; // 1 秒で 30 秒進む
  last = now;
  if (acc >= 5) { state.t = Math.min(300, state.t + 5 * Math.floor(acc / 5)); acc %= 5; }
  if (state.t >= 300) { state.playing = false; state.done[state.P] = 300; }
  update();
  if (state.playing) requestAnimationFrame(loop);
}
$('playBtn').addEventListener('click', () => {
  if (state.t >= 300) state.t = 0;
  state.playing = !state.playing;
  last = performance.now();
  if (state.playing) requestAnimationFrame(loop);
  update();
});

new ResizeObserver(redrawAll).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('energy-conversion', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    if (v.P) { state.P = Number(v.P); state.t = 0; }
    if (v.dev && DEVICES[v.dev]) state.dev = v.dev;
    if (v.reset) { state.t = 0; state.done = { 6: 0, 9: 0, 18: 0 }; }
    state.playing = false;
    // 予想は、新しくかき始めるとき・使わないときだけ消す（確かめるステップでは残してくらべる）
    if (v.predict !== 'on') sketch.clear();
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.mode && !!v.lock && b.dataset.mode !== v.mode; });
  document.querySelectorAll('#powSeg button').forEach((b) => { b.disabled = !!v.lock && Number(b.dataset.p) !== state.P; });
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});
