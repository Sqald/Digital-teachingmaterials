'use strict';

/*
 * 力とばねののび（中1 理1-(1) 力の働き）
 * おもりを1個ずつつるして、ばねを引く力とばねののびを記録し、グラフにする。
 * のびは力に比例する（フックの法則）。月では同じおもりでも重力が約 1/6 になる。
 */

const { Plane, Sketch, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const MASS = 20;          // おもり1個の質量 [g]
const NATURAL = 8;        // ばねの自然の長さ [cm]
const SPRINGS = {
  soft: { name: 'ばねA', perN: 8, color: COLORS.main, coils: 16 },   // 1 N で 8 cm のびる
  hard: { name: 'ばねB', perN: 3, color: COLORS.second, coils: 22 },
};
const PLACES = { earth: { name: '地球', g: 1 }, moon: { name: '月', g: 1 / 6 } };

const state = {
  spring: 'soft',
  place: 'earth',
  n: 0,
  error: true,
  fit: false,
  records: [], // { spring, place, f, x }
};
const lesson = { maxW: 8, graph: 'show', table: 'show', readouts: true, fitLock: false };

const force = () => (state.n * MASS * PLACES[state.place].g) / 100; // [N]
const stretch = () => force() * SPRINGS[state.spring].perN;           // [cm]

// ---------- ばねの図 ----------

const rig = $('rig');
const rctx = rig.getContext('2d');
let shown = 0;  // 表示しているのび（ゆれながら近づく）
let vel = 0;

function drawRig() {
  const rect = rig.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  if (rig.width !== Math.round(rect.width * dpr)) { rig.width = Math.round(rect.width * dpr); rig.height = Math.round(rect.height * dpr); }
  const W = rect.width, H = rect.height;
  const ctx = rctx;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const top = 30;
  const cm = (H - top - 40) / 30; // 30 cm 分
  const cx = W * 0.3;

  // スタンドとものさし
  ctx.fillStyle = '#8a96a3';
  ctx.fillRect(cx - W * 0.22, top - 12, W * 0.6, 10);
  const rx = W * 0.5;
  ctx.fillStyle = '#fbf3d8';
  ctx.strokeStyle = '#c9b77a';
  ctx.fillRect(rx, top, 30, cm * 30);
  ctx.strokeRect(rx, top, 30, cm * 30);
  ctx.fillStyle = COLORS.ink;
  ctx.font = `11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (let i = 0; i <= 30; i++) {
    const y = top + i * cm;
    ctx.beginPath();
    ctx.moveTo(rx, y);
    ctx.lineTo(rx + (i % 5 ? 6 : 12), y);
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 1;
    ctx.stroke();
    if (i % 5 === 0) ctx.fillText(String(i), rx + 14, y);
  }
  ctx.fillText('cm', rx + 2, top + cm * 30 + 12);

  // ばね
  const sp = SPRINGS[state.spring];
  const len = (NATURAL + shown) * cm;
  const coilW = state.spring === 'soft' ? 16 : 20;
  ctx.strokeStyle = sp.color;
  ctx.lineWidth = state.spring === 'soft' ? 2 : 3.2;
  ctx.beginPath();
  ctx.moveTo(cx, top);
  ctx.lineTo(cx, top + 8);
  const body = len - 16;
  for (let i = 0; i <= sp.coils; i++) {
    ctx.lineTo(cx + (i % 2 ? coilW : -coilW) * (i === 0 || i === sp.coils ? 0 : 1), top + 8 + (body * i) / sp.coils);
  }
  ctx.lineTo(cx, top + len);
  ctx.stroke();

  // 目もりを読む線（ばねの下のはし）
  const yEnd = top + len;
  ctx.strokeStyle = COLORS.red;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(cx, yEnd);
  ctx.lineTo(rx + 30, yEnd);
  ctx.stroke();
  ctx.setLineDash([]);
  // 自然の長さの位置
  const yNat = top + NATURAL * cm;
  ctx.strokeStyle = COLORS.soft;
  ctx.beginPath();
  ctx.moveTo(rx + 30, yNat);
  ctx.lineTo(rx + 40, yNat);
  ctx.stroke();
  ctx.fillStyle = COLORS.soft;
  ctx.textAlign = 'left';
  ctx.fillText('← 自然の長さ', rx + 42, yNat);

  // おもり
  ctx.textAlign = 'center';
  for (let i = 0; i < state.n; i++) {
    const y = yEnd + 4 + i * 15;
    ctx.fillStyle = '#5b6672';
    ctx.fillRect(cx - 18, y, 36, 13);
    ctx.fillStyle = '#fff';
    ctx.font = `10px ${FONT}`;
    ctx.fillText('20g', cx, y + 7);
  }
  if (state.place === 'moon') {
    ctx.fillStyle = COLORS.soft;
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('🌙 月面', 8, H - 14);
  }
}

function animate() {
  const target = stretch();
  // ばねがのびたり縮んだりしながら止まる（見た目だけ）
  vel = (vel + (target - shown) * 0.18) * 0.78;
  shown += vel;
  if (Math.abs(target - shown) < 0.002 && Math.abs(vel) < 0.002) { shown = target; vel = 0; }
  drawRig();
  animating = shown !== target || vel !== 0;
  if (animating) requestAnimationFrame(animate);
}
let animating = false;
function kick() {
  if (animating) return;
  animating = true;
  requestAnimationFrame(animate);
}

// ---------- グラフ ----------

const plane = new Plane($('plane'), {
  xmin: 0, xmax: 1.8, ymin: 0, ymax: 15, equal: false, xStep: 0.2, yStep: 1,
  xLabel: '力の大きさ〔N〕', yLabel: 'ばねののび〔cm〕', pad: { l: 40, r: 16, t: 24, b: 28 },
});
const sketch = new Sketch(plane, { onChange: () => { syncPredicting(); redraw(); } });
// グラフを隠すおおいがあっても、予想をかいている間とかいた予想があるときは、おおいをどけて予想が見えるようにする
function syncPredicting() {
  const st = $('plane').closest('.stage');
  if (st) st.classList.toggle('predicting', sketch.enabled || sketch.strokes.length > 0);
}

function groups() {
  const g = {};
  for (const r of state.records) (g[`${r.spring}-${r.place}`] ||= []).push(r);
  return g;
}

function draw() {
  plane.begin();
  plane.grid();
  plane.axes();
  if (lesson.graph === 'show') {
    for (const rs of Object.values(groups())) {
      const sp = SPRINGS[rs[0].spring];
      if (state.fit) {
        // 原点を通る直線（最小二乗）
        const k = rs.reduce((s, r) => s + r.f * r.x, 0) / (rs.reduce((s, r) => s + r.f * r.f, 0) || 1);
        if (rs.some((r) => r.f > 0)) plane.func((x) => k * x, { color: sp.color, width: 2, from: 0 });
      }
      for (const r of rs) plane.point(r.f, r.x, { r: 6, color: sp.color, hollow: r.place === 'moon' });
    }
  }
  sketch.draw();
}
const redraw = redrawer(draw);

function renderTable() {
  $('tableBox').hidden = lesson.table === 'hide';
  const rs = state.records.filter((r) => r.spring === state.spring && r.place === state.place).sort((a, b) => a.f - b.f);
  $('tableNote').textContent = `（${SPRINGS[state.spring].name}・${PLACES[state.place].name}）`;
  const t = $('table');
  t.textContent = '';
  const tr1 = document.createElement('tr');
  const tr2 = document.createElement('tr');
  tr1.innerHTML = '<th>力〔N〕</th>';
  tr2.innerHTML = '<th>のび〔cm〕</th>';
  for (const r of rs) {
    tr1.insertAdjacentHTML('beforeend', `<td>${fmt(r.f, 2)}</td>`);
    const td = document.createElement('td');
    td.textContent = fmt(r.x, 1);
    if (lesson.table === 'hideY') {
      td.classList.add('hidden', 'reveal');
      td.addEventListener('click', () => td.classList.remove('hidden', 'reveal'));
    }
    tr2.append(td);
  }
  if (!rs.length) tr1.insertAdjacentHTML('beforeend', '<td class="note">「● 記録する」で記録します</td>');
  t.append(tr1, tr2);
}

function update() {
  document.querySelectorAll('#springSeg button').forEach((b) => b.classList.toggle('active', b.dataset.spring === state.spring));
  document.querySelectorAll('#placeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.place === state.place));
  $('addBtn').disabled = state.n >= lesson.maxW;
  $('removeBtn').disabled = state.n <= 0;
  $('errorChk').checked = state.error;
  $('fitChk').checked = state.fit;
  $('fitChk').disabled = lesson.fitLock;
  document.querySelector('#plane').parentElement.classList.toggle('covered', lesson.graph === 'hide');
  const f = force();
  $('readout').innerHTML = `おもり <b>${state.n}</b> 個（質量 ${state.n * MASS} g）<br>ばねを引く力 <b>${fmt(f, 3)}</b> N`
    + (lesson.readouts ? `<br>ばねののび <b>${fmt(stretch(), 1)}</b> cm` : '<br>ばねののび：ものさしで読もう');
  renderTable();
  redraw();
  kick();
}

// ---------- 操作 ----------

$('addBtn').addEventListener('click', () => { if (state.n < lesson.maxW) { state.n++; update(); } });
$('removeBtn').addEventListener('click', () => { if (state.n > 0) { state.n--; update(); } });
$('recordBtn').addEventListener('click', () => {
  const f = Math.round(force() * 1000) / 1000;
  let x = stretch();
  if (state.error && state.n > 0) x += (Math.random() - 0.5) * 0.5;
  x = Math.max(0, Math.round(x * 10) / 10);
  // 同じ条件・同じ力の記録は上書き
  state.records = state.records.filter((r) => !(r.spring === state.spring && r.place === state.place && Math.abs(r.f - f) < 1e-9));
  state.records.push({ spring: state.spring, place: state.place, f, x });
  update();
});
$('clearBtn').addEventListener('click', () => { state.records = []; update(); });
$('errorChk').addEventListener('change', (e) => { state.error = e.target.checked; });
$('fitChk').addEventListener('change', (e) => { state.fit = e.target.checked; update(); });
document.querySelectorAll('#springSeg button').forEach((b) => b.addEventListener('click', () => { state.spring = b.dataset.spring; update(); }));
document.querySelectorAll('#placeSeg button').forEach((b) => b.addEventListener('click', () => { state.place = b.dataset.place; update(); }));

function setPredictMode(on) {
  sketch.enabled = on;
  syncPredicting();
  $('predictBtn').setAttribute('aria-pressed', String(on));
  $('plane').style.cursor = on ? 'crosshair' : '';
}
$('predictBtn').addEventListener('click', () => setPredictMode(!sketch.enabled));
$('clearPredictBtn').addEventListener('click', () => sketch.clear());

new ResizeObserver(() => { redraw(); drawRig(); }).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('spring-force', (v, { entered }) => {
  const max = v.maxWeights === null || v.maxWeights === '' ? NaN : Number(v.maxWeights);
  lesson.maxW = Number.isFinite(max) ? Math.max(1, Math.min(8, Math.round(max))) : 8;
  if (entered) {
    // 予想は、新しくかき始めるとき・使わないときだけ消す（確かめるステップでは残してくらべる）
    if (v.predict !== 'on') sketch.clear();
    if (v.spring) state.spring = v.spring;
    if (v.place) state.place = v.place;
    if (v.reset) { state.records = []; state.n = 0; sketch.clear(); }
    state.error = !!v.error;
    state.fit = v.fit === 'show';
  }
  state.n = Math.min(state.n, lesson.maxW);
  document.querySelectorAll('#springSeg button').forEach((b) => { b.disabled = !!v.springLock && b.dataset.spring !== state.spring; });
  document.querySelectorAll('#placeSeg button').forEach((b) => { b.disabled = !!v.placeLock && b.dataset.place !== state.place; });
  lesson.fitLock = v.fit === 'hide';
  if (lesson.fitLock) state.fit = false;
  lesson.graph = v.graph;
  lesson.table = v.table;
  lesson.readouts = !!v.readouts;
  $('predictTools').hidden = v.predict === 'off';
  if (v.predict === 'off') setPredictMode(false);
  else if (entered) setPredictMode(v.predict === 'start');
  update();
});
