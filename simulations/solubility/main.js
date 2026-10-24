'use strict';

/*
 * 溶解度曲線と再結晶（中1 理1-(2) 水溶液）
 * 水の質量・温度・入れた量を変えると、とけ残りや出てくる結晶の量が変わる。
 * 冷やすと、とけきれなくなった分が結晶として出てくる（再結晶）。塩化ナトリウムはほとんど出てこない。
 * 質量パーセント濃度 ＝ 溶質 ÷（溶質＋溶媒）× 100
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

// 水 100 g にとける質量 [g]（理科年表などの値をもとにした教科書の値）
const DATA = {
  kno3: { name: '硝酸カリウム', color: '#1f7ad1', pts: [[0, 13.3], [10, 22], [20, 31.6], [30, 45.6], [40, 63.9], [50, 85.2], [60, 109], [70, 138], [80, 169]] },
  alum: { name: 'ミョウバン', color: '#8a4fd1', pts: [[0, 5.7], [10, 7.6], [20, 11.4], [30, 16.6], [40, 23.8], [50, 36.4], [60, 57.4], [70, 110], [80, 321]] },
  nacl: { name: '塩化ナトリウム', color: '#23885b', pts: [[0, 35.7], [10, 35.7], [20, 35.8], [30, 36.1], [40, 36.3], [50, 36.7], [60, 37.1], [70, 37.5], [80, 38]] },
};

const state = { sub: 'kno3', water: 100, mass: 60, temp: 60, all: true, dir: 0 };
const lesson = { answer: 'show', graph: 'show', conc: true };

// 溶解度（なめらかにつなぐ）
function solubility(id, T) {
  const p = DATA[id].pts;
  const t = Math.max(0, Math.min(80, T));
  const i = Math.min(p.length - 2, Math.floor(t / 10));
  const k = (t - p[i][0]) / 10;
  // 対数でつなぐと、急に増えるところもなめらかになる
  return Math.exp(Math.log(p[i][1]) * (1 - k) + Math.log(p[i + 1][1]) * k);
}

function result() {
  const max = (solubility(state.sub, state.temp) * state.water) / 100;
  const dissolved = Math.min(state.mass, max);
  return { max, dissolved, crystal: state.mass - dissolved, conc: (dissolved / (dissolved + state.water)) * 100 };
}

// ---------- グラフ ----------

const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 80, ymin: 0, ymax: 180, xStep: 10, yStep: 20, xLabel: '温度〔℃〕', yLabel: '溶解度〔g〕', pad: { l: 40, r: 16, t: 24, b: 28 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

function draw() {
  plane.begin();
  plane.grid();
  plane.axes();
  if (lesson.graph === 'show') {
    for (const id of Object.keys(DATA)) {
      if (!state.all && id !== state.sub) continue;
      plane.func((T) => solubility(id, T), { color: DATA[id].color, width: id === state.sub ? 3.5 : 2, from: 0, to: 80, dash: id === state.sub ? null : [6, 5] });
    }
  }
  // いまの状態（水 100 g あたりに直した量）
  const y = (state.mass * 100) / state.water;
  const s = solubility(state.sub, state.temp);
  plane.segment(state.temp, 0, state.temp, Math.min(y, plane.r.ymax), { color: COLORS.soft, width: 1.5, dash: [4, 4] });
  if (lesson.graph === 'show' && lesson.answer === 'show' && y > s) {
    plane.segment(state.temp, s, state.temp, Math.min(y, plane.r.ymax), { color: COLORS.warm, width: 5 });
    plane.text('出てくる', state.temp, (s + Math.min(y, plane.r.ymax)) / 2, { dx: 10, color: COLORS.warm, bold: true, size: 13 });
  }
  plane.point(state.temp, Math.min(y, plane.r.ymax), { r: 7, color: COLORS.red, label: state.water !== 100 ? '水100gあたり' : '', labelColor: COLORS.soft });
  sketch.draw();
}
const redraw = redrawer(draw);

// ---------- ビーカー ----------

const crystals = Array.from({ length: 80 }, () => ({ x: Math.random(), y: Math.random(), s: 0.6 + Math.random() * 0.8 }));
const dots = Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.random() }));

function drawBeaker() {
  const c = $('beaker');
  const rect = c.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  if (c.width !== Math.round(rect.width * dpr)) { c.width = Math.round(rect.width * dpr); c.height = Math.round(rect.height * dpr); }
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = rect.width, H = rect.height;
  ctx.clearRect(0, 0, W, H);
  const r = result();
  const bx = W * 0.15, bw = W * 0.6, bottom = H * 0.9;
  const waterH = H * 0.22 + (state.water / 200) * H * 0.4;
  ctx.fillStyle = 'rgba(74,155,222,0.18)';
  ctx.fillRect(bx, bottom - waterH, bw, waterH);
  // とけている粒子（見えないけれど、モデルとして点で表す）
  const color = DATA[state.sub].color;
  const nd = Math.round((r.dissolved / 120) * dots.length);
  ctx.fillStyle = color;
  for (let i = 0; i < nd; i++) {
    ctx.beginPath();
    ctx.arc(bx + 6 + dots[i].x * (bw - 12), bottom - 4 - dots[i].y * (waterH - 8), 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // とけ残り・結晶
  const nc = lesson.answer === 'show' ? Math.round(Math.min(1, r.crystal / 100) * crystals.length) : 0;
  for (let i = 0; i < nc; i++) {
    const k = crystals[i];
    const x = bx + 8 + k.x * (bw - 16);
    const y = bottom - 4 - k.y * Math.min(waterH * 0.35, 10 + nc * 0.6);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(k.s * 2);
    ctx.fillRect(-4 * k.s, -4 * k.s, 8 * k.s, 8 * k.s);
    ctx.strokeRect(-4 * k.s, -4 * k.s, 8 * k.s, 8 * k.s);
    ctx.restore();
  }
  ctx.strokeStyle = '#5b6672';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(bx, H * 0.15); ctx.lineTo(bx, bottom); ctx.lineTo(bx + bw, bottom); ctx.lineTo(bx + bw, H * 0.15);
  ctx.stroke();
  // 温度計
  const tx = bx + bw + W * 0.1;
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#5b6672';
  ctx.lineWidth = 1.5;
  ctx.fillRect(tx - 4, H * 0.1, 8, bottom - H * 0.1);
  ctx.strokeRect(tx - 4, H * 0.1, 8, bottom - H * 0.1);
  ctx.fillStyle = COLORS.red;
  const th = ((bottom - H * 0.1) * state.temp) / 90;
  ctx.fillRect(tx - 2, bottom - th, 4, th);
}

function update() {
  const r = result();
  document.querySelectorAll('#subSeg button').forEach((b) => b.classList.toggle('active', b.dataset.sub === state.sub));
  $('waterRange').value = state.water;
  $('waterVal').textContent = `${state.water} g`;
  $('massRange').value = state.mass;
  $('massVal').textContent = `${state.mass} g`;
  $('tempRange').value = Math.round(state.temp);
  $('tempVal').textContent = `${Math.round(state.temp)}℃`;
  $('allChk').checked = state.all;
  $('coolBtn').setAttribute('aria-pressed', String(state.dir < 0));
  $('heatBtn').setAttribute('aria-pressed', String(state.dir > 0));
  const hidden = lesson.answer !== 'show';
  $('readout').innerHTML = `${Math.round(state.temp)}℃ の水 ${state.water} g にとける最大の量：<b></b><br>`
    + `とけ残り・出てきた結晶：<b></b>`
    + (lesson.conc ? `<br>質量パーセント濃度：<b></b>` : '');
  const bs = $('readout').querySelectorAll('b');
  hideable(bs[0], `${fmt(r.max, 1)} g`, hidden);
  hideable(bs[1], `${fmt(r.crystal, 1)} g`, hidden);
  if (lesson.conc) hideable(bs[2], `${fmt(r.conc, 1)} %`, hidden);
  $('graphStage').classList.toggle('covered', lesson.graph === 'hide');
  $('legend').innerHTML = Object.entries(DATA).filter(([id]) => state.all || id === state.sub)
    .map(([id, d]) => `<span><i style="border-color:${d.color};${id === state.sub ? '' : 'border-top-style:dashed'}"></i>${d.name}</span>`).join('');
  redraw();
  drawBeaker();
}

// ---------- 操作 ----------

document.querySelectorAll('#subSeg button').forEach((b) => b.addEventListener('click', () => { state.sub = b.dataset.sub; update(); }));
$('waterRange').addEventListener('input', (e) => { state.water = Number(e.target.value); update(); });
$('massRange').addEventListener('input', (e) => { state.mass = Number(e.target.value); update(); });
$('tempRange').addEventListener('input', (e) => { state.temp = Number(e.target.value); state.dir = 0; update(); });
$('allChk').addEventListener('change', (e) => { state.all = e.target.checked; update(); });
$('coolBtn').addEventListener('click', () => { state.dir = state.dir < 0 ? 0 : -1; update(); });
$('heatBtn').addEventListener('click', () => { state.dir = state.dir > 0 ? 0 : 1; update(); });

let last = performance.now();
function loop(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  if (state.dir !== 0) {
    state.temp = Math.max(minTemp, Math.min(80, state.temp + state.dir * 8 * dt));
    if (state.temp === minTemp || state.temp === 80) state.dir = 0;
    update();
  }
  requestAnimationFrame(loop);
}
let minTemp = 0;
requestAnimationFrame(loop);
new ResizeObserver(() => { redraw(); drawBeaker(); }).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('solubility', (v, { entered }) => {
  const num = (x) => (x === null || x === '' ? NaN : Number(x));
  if (entered) {
    if (v.substance) state.sub = v.substance;
    if (Number.isFinite(num(v.water))) state.water = Math.max(50, Math.min(200, num(v.water)));
    if (Number.isFinite(num(v.mass))) state.mass = Math.max(0, Math.min(120, num(v.mass)));
    if (Number.isFinite(num(v.temp))) state.temp = Math.max(0, Math.min(80, num(v.temp)));
    state.dir = 0;
    // 予想は、新しくかき始めるとき・使わないときだけ消す（確かめるステップでは残してくらべる）
    if (v.predict !== 'on') sketch.clear();
  }
  minTemp = Number.isFinite(num(v.coolTo)) ? Math.max(0, Math.min(80, num(v.coolTo))) : 0;
  document.querySelectorAll('#subSeg button').forEach((b) => { b.disabled = !!v.subLock && b.dataset.sub !== state.sub; });
  $('waterRange').disabled = !!v.amountLock;
  $('massRange').disabled = !!v.amountLock;
  $('tempRange').disabled = !!v.tempLock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  lesson.conc = !!v.conc;
  predict.apply(v.predict, entered);
  update();
});
