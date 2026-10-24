'use strict';

/*
 * 化学変化と質量（中2 理1-(4) 化学変化と物質の質量）
 * 金属の粉を加熱すると酸素と結びついて質量が増え、やがて増えなくなる。
 * 結びつく金属と酸素の質量の比は一定（銅 4：1、マグネシウム 3：2）。
 * 密閉した容器の中で反応させると、全体の質量は変わらない（質量保存の法則）。
 */

const { Plane, Sketch, predictTools, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const METALS = {
  cu: { name: '銅', oxide: '酸化銅', ratio: 0.25, metal: '#c8673b', ox: '#2b2b2b', eq: '2Cu ＋ O₂ → 2CuO' },
  mg: { name: 'マグネシウム', oxide: '酸化マグネシウム', ratio: 2 / 3, metal: '#b9bec4', ox: '#ffffff', eq: '2Mg ＋ O₂ → 2MgO' },
};
const MASSES = [0.4, 0.8, 1.2, 1.6, 2.0];
const DISH = 15.0; // ステンレス皿の質量 [g]

const state = {
  mode: 'oxide',
  metal: 'cu',
  m0: 1.2,
  reacted: 0,    // 酸素と結びついた金属の割合
  heats: [],     // 加熱ごとの粉の質量
  records: [],   // { metal, m0, ox }
  chart: 'count',
  // 密閉容器
  closed: { reacted: false, open: false, t: 0 },
  flame: 0,
};
const lesson = { graph: 'show', readouts: true };

const metal = () => METALS[state.metal];
const powderMass = () => state.m0 * (1 + metal().ratio * state.reacted);

// ---------- 金属の加熱 ----------

function heat() {
  // 1回の加熱で、残っている金属の 6 割くらいが酸素と結びつく（よくかき混ぜた場合）
  state.reacted = Math.min(1, state.reacted + (1 - state.reacted) * (0.55 + Math.random() * 0.1));
  if (1 - state.reacted < 0.004) state.reacted = 1;
  if (state.heats.length === 0) state.heats.push(state.m0);
  state.heats.push(Math.round(powderMass() * 100) / 100);
  state.flame = 1;
  update();
}

function newPowder() {
  state.reacted = 0;
  state.heats = [];
  update();
}

function record() {
  const ox = Math.round(powderMass() * 100) / 100;
  state.records = state.records.filter((r) => !(r.metal === state.metal && r.m0 === state.m0));
  state.records.push({ metal: state.metal, m0: state.m0, ox });
  if (state.chart === 'count') state.chart = 'oxygen';
  update();
}

// ---------- 描画 ----------

function fitCanvas(c) {
  const r = c.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  if (c.width !== Math.round(r.width * dpr)) { c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); }
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, r.width, r.height);
  return { ctx, W: r.width, H: r.height };
}

function balance(ctx, x, y, w, text) {
  ctx.fillStyle = '#e6e9ed';
  ctx.fillRect(x, y, w, 26);
  ctx.fillStyle = '#3d4852';
  ctx.fillRect(x + 8, y + 26, w - 16, 44);
  ctx.fillStyle = '#c9f0c9';
  ctx.fillRect(x + w / 2 - 60, y + 36, 120, 26);
  ctx.fillStyle = '#1f2933';
  ctx.font = `bold 18px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + 50);
}

function drawOxide(ctx, W, H) {
  const m = metal();
  const cx = W * 0.32;
  // ガスバーナーと皿
  if (state.flame > 0.02) {
    ctx.fillStyle = `rgba(80,140,255,${state.flame})`;
    ctx.beginPath();
    ctx.moveTo(cx - 18, H * 0.86);
    ctx.quadraticCurveTo(cx, H * 0.55, cx + 18, H * 0.86);
    ctx.fill();
  }
  ctx.fillStyle = '#8a96a3';
  ctx.fillRect(cx - 10, H * 0.86, 20, H * 0.12);
  ctx.fillStyle = '#c9ced4';
  ctx.beginPath();
  ctx.ellipse(cx, H * 0.5, W * 0.14, H * 0.06, 0, 0, Math.PI);
  ctx.fill();
  // 粉（色がだんだん変わる）
  const n = 90;
  for (let i = 0; i < n; i++) {
    const a = (i * 2.399) % (Math.PI * 2);
    const rr = Math.sqrt(i / n);
    const x = cx + Math.cos(a) * rr * W * 0.1;
    const y = H * 0.5 + Math.abs(Math.sin(a)) * rr * H * 0.03 + 2;
    ctx.fillStyle = i / n < state.reacted ? m.ox : m.metal;
    ctx.strokeStyle = '#7d8790';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.arc(x, y, 3.2, 0, Math.PI * 2);
    ctx.fill();
    if (m.ox === '#ffffff') ctx.stroke();
  }
  ctx.fillStyle = COLORS.soft;
  ctx.font = `13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`${m.name}の粉 → ${m.oxide}`, cx, H * 0.36);
  // 電子てんびん
  const shown = lesson.readouts ? `${fmt(DISH + powderMass(), 2)} g` : '？ g';
  balance(ctx, W * 0.6, H * 0.55, W * 0.3, shown);
  ctx.fillStyle = COLORS.soft;
  ctx.font = `12px ${FONT}`;
  ctx.fillText(`（皿 ${fmt(DISH, 2)} g をふくむ）`, W * 0.75, H * 0.97);
  ctx.fillText('冷ましてからはかる', W * 0.75, H * 0.48);
}

function drawClosed(ctx, W, H) {
  const c = state.closed;
  const cx = W * 0.5;
  // ペットボトル
  ctx.save();
  const by = H * 0.68 - 61; // てんびんの上にのせる
  ctx.translate(cx, by);
  ctx.rotate(c.reacted && !c.open && c.t < 1 ? -0.5 * Math.sin(c.t * Math.PI) : 0);
  ctx.fillStyle = 'rgba(200,225,245,0.5)';
  ctx.strokeStyle = '#5b6672';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-50, -60, 100, 120, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = c.open ? '#9aa5b1' : '#1f7ad1';
  ctx.fillRect(-16, c.open ? -82 : -74, 32, 14);
  // 塩酸と、炭酸水素ナトリウムを入れた小さな容器
  ctx.fillStyle = 'rgba(74,155,222,0.3)';
  ctx.fillRect(-48, 20, 96, 38);
  if (!c.reacted) {
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#5b6672';
    ctx.fillRect(-14, -10, 28, 30);
    ctx.strokeRect(-14, -10, 28, 30);
    ctx.fillStyle = '#eee';
    ctx.fillRect(-12, 6, 24, 12);
  } else {
    // 発生した気体（二酸化炭素）
    ctx.fillStyle = 'rgba(120,130,140,0.5)';
    const k = c.open ? Math.max(0, 1 - c.t) : 1;
    for (let i = 0; i < 14 * k; i++) {
      ctx.beginPath();
      ctx.arc(-38 + ((i * 37) % 76), -50 + ((i * 23) % 60), 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  if (c.open && c.t < 1.5) {
    ctx.fillStyle = 'rgba(120,130,140,0.5)';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(cx - 10 + i * 4, by - 80 - c.t * 40 - i * 6, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const mass = 85.4 - (c.reacted && c.open ? 0.52 : 0);
  balance(ctx, cx - W * 0.17, H * 0.68, W * 0.34, lesson.readouts ? `${fmt(mass, 2)} g` : '？ g');
}

function drawScene() {
  const { ctx, W, H } = fitCanvas($('scene'));
  if (state.mode === 'oxide') drawOxide(ctx, W, H);
  else drawClosed(ctx, W, H);
}

// ---------- グラフ ----------

const plane = new Plane($('plane'), { equal: false, pad: { l: 42, r: 14, t: 24, b: 28 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

function draw() {
  const m = metal();
  if (state.chart === 'count') {
    plane.xLabel = '加熱の回数〔回〕';
    plane.yLabel = '粉の質量〔g〕';
    plane.setView({ xmin: 0, xmax: 6, ymin: 0, ymax: 3.5, xStep: 1, yStep: 0.5 });
  } else {
    plane.xLabel = `${m.name}の質量〔g〕`;
    plane.yLabel = state.chart === 'oxygen' ? '結びついた酸素〔g〕' : `${m.oxide}〔g〕`;
    plane.setView({ xmin: 0, xmax: 2.2, ymin: 0, ymax: state.chart === 'oxygen' ? 1.5 : 3.5, xStep: 0.4, yStep: state.chart === 'oxygen' ? 0.25 : 0.5 });
  }
  plane.begin();
  plane.grid();
  plane.axes();
  if (lesson.graph === 'show') {
    if (state.chart === 'count') {
      const pts = state.heats.map((v, i) => [i, v]);
      if (pts.length > 1) plane.poly(pts, { color: m.metal === '#b9bec4' ? COLORS.soft : COLORS.warm, width: 2.5 });
      pts.forEach(([x, y]) => plane.point(x, y, { r: 5, color: COLORS.red }));
    } else {
      const rs = state.records.filter((r) => r.metal === state.metal);
      rs.forEach((r) => plane.point(r.m0, state.chart === 'oxygen' ? r.ox - r.m0 : r.ox, { r: 6, color: COLORS.main }));
      if (rs.length >= 2) plane.func((x) => x * (state.chart === 'oxygen' ? m.ratio : 1 + m.ratio), { color: COLORS.main, width: 2, from: 0, dash: [6, 4] });
    }
  }
  sketch.draw();
}
const redraw = redrawer(draw);

function update() {
  const oxide = state.mode === 'oxide';
  const m = metal();
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.mode === state.mode));
  document.querySelectorAll('#metalSeg button').forEach((b) => b.classList.toggle('active', b.dataset.metal === state.metal));
  document.querySelectorAll('#chartSeg button').forEach((b) => b.classList.toggle('active', b.dataset.chart === state.chart));
  document.querySelectorAll('#massSeg button').forEach((b) => b.classList.toggle('active', Number(b.dataset.m) === state.m0));
  $('oxideCtl').hidden = !oxide;
  $('closedCtl').hidden = oxide;
  $('oxidePanel').hidden = !oxide;
  $('graphPanel').hidden = !oxide;
  $('graphStage').classList.toggle('covered', lesson.graph === 'hide');
  $('heatBtn').disabled = state.heats.length > 6;
  const c = state.closed;
  $('reactBtn').disabled = c.reacted;
  $('openBtn').disabled = !c.reacted || c.open;
  if (oxide) {
    const n = Math.max(0, state.heats.length - 1);
    $('readout').innerHTML = `${m.name} ${fmt(state.m0, 1)} g を ${n} 回加熱　粉の質量 <b>${lesson.readouts ? `${fmt(powderMass(), 2)} g` : '？'}</b>`
      + `<br><small>${m.eq}</small>`;
  } else {
    $('readout').innerHTML = !c.reacted
      ? '炭酸水素ナトリウムとうすい塩酸を入れて、ふたをしめました。反応させると質量はどうなるかな？'
      : c.open
        ? 'ふたをゆるめると、発生した二酸化炭素が出ていって、そのぶん質量が小さくなりました。'
        : '気体（二酸化炭素）が発生しましたが、ふたをしめたままなので全体の質量は変わりません。';
  }
  $('chartNote').textContent = state.chart === 'count'
    ? '何回か加熱すると、質量がそれ以上増えなくなります。'
    : '質量が増えなくなるまで加熱してから「結果を記録する」。いろいろな質量の粉で結果を集めよう。';
  redraw();
}

// ---------- 操作 ----------

MASSES.forEach((v) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.m = v;
  b.textContent = `${fmt(v, 1)} g`;
  b.addEventListener('click', () => { state.m0 = v; newPowder(); });
  $('massSeg').append(b);
});
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.mode; update(); }));
document.querySelectorAll('#metalSeg button').forEach((b) => b.addEventListener('click', () => { state.metal = b.dataset.metal; sketch.clear(); newPowder(); }));
document.querySelectorAll('#chartSeg button').forEach((b) => b.addEventListener('click', () => { state.chart = b.dataset.chart; sketch.clear(); update(); }));
$('heatBtn').addEventListener('click', heat);
$('recordBtn').addEventListener('click', record);
$('newBtn').addEventListener('click', newPowder);
$('reactBtn').addEventListener('click', () => { state.closed.reacted = true; state.closed.t = 0; update(); });
$('openBtn').addEventListener('click', () => { state.closed.open = true; state.closed.t = 0; update(); });
$('closedResetBtn').addEventListener('click', () => { state.closed = { reacted: false, open: false, t: 0 }; update(); });

let last = performance.now();
function loop(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  state.flame = Math.max(0, state.flame - dt * 0.8);
  state.closed.t += dt;
  drawScene();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('mass-conservation', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    if (v.metal && v.metal !== state.metal) { state.metal = v.metal; newPowder(); }
    if (v.chart) state.chart = v.chart;
    if (v.reset) { state.records = []; newPowder(); state.closed = { reacted: false, open: false, t: 0 }; }
    // 予想は、新しくかき始めるとき・使わないときだけ消す（確かめるステップでは残してくらべる）
    if (v.predict !== 'on') sketch.clear();
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.mode && !!v.modeLock && b.dataset.mode !== v.mode; });
  document.querySelectorAll('#metalSeg button').forEach((b) => { b.disabled = !!v.metalLock && b.dataset.metal !== state.metal; });
  document.querySelectorAll('#chartSeg button').forEach((b) => { b.disabled = !!v.chartLock && b.dataset.chart !== state.chart; });
  lesson.graph = v.graph;
  lesson.readouts = !!v.readouts;
  predict.apply(v.predict, entered);
  update();
});
