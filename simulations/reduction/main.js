'use strict';

/*
 * 酸化銅の還元（中2 理1-(4) 化学変化と物質の質量）
 * 酸化銅と炭素の混合物を加熱すると、炭素が酸素をうばって二酸化炭素になり、銅が残る（還元と酸化が同時に起こる）。
 * 酸化銅の質量を決め、炭素の質量を無段階で変えると、過不足（どちらが余るか）と、できる銅・出ていく二酸化炭素の質量がわかる。
 * 加熱後の固体の質量のグラフは、ちょうど反応する所でいちばん小さくなる。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, FONT, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { m: 2.0, c: 0.1 };
const lesson = { answer: 'show', graph: 'show', lock: false };
const need = (m) => (m / 80 / 2) * 12;
function react(m, c) {
  const nCuO = m / 80, nC = c / 12;
  if (nC >= nCuO / 2) return { cu: nCuO * 64, co2: (nCuO / 2) * 44, leftC: (nC - nCuO / 2) * 12, leftCuO: 0 };
  return { cu: 2 * nC * 64, co2: nC * 44, leftC: 0, leftCuO: (nCuO - 2 * nC) * 80 };
}
const solid = (m, c) => { const r = react(m, c); return r.cu + r.leftC + r.leftCuO; };

const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 0.6, ymin: 0, ymax: 2.5, pad: { l: 46, r: 14, t: 12, b: 26 }, xLabel: '炭素（g）', yLabel: '質量（g）' });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

function draw() {
  const { m, c } = state, show = lesson.graph === 'show', hidden = lesson.answer !== 'show';
  const xmax = Math.max(0.3, need(m) * 2.2);
  plane.setView({ xmin: 0, xmax, ymin: 0, ymax: m * 1.15 });
  plane.begin(); plane.grid(); plane.axes();
  if (show) {
    plane.func((x) => solid(m, x), { color: COLORS.main, width: 3 });
    plane.func((x) => react(m, x).co2, { color: COLORS.second, width: 2, dash: [6, 4] });
    plane.text('加熱後の固体', xmax, solid(m, xmax), { dx: -4, dy: -12, align: 'right', color: COLORS.main, bold: true, size: 12 });
    plane.text('出ていった CO₂', xmax, react(m, xmax).co2, { dx: -4, dy: -12, align: 'right', color: COLORS.second, bold: true, size: 12 });
    if (!hidden) { const n = need(m); plane.segment(n, 0, n, solid(m, n), { color: COLORS.red, width: 1.2, dash: [4, 4] }); plane.text(`${fmt(n, 3)} g`, n, 0, { dy: -10, dx: 4, color: COLORS.red, size: 12, bold: true }); }
    plane.point(c, solid(m, c), { r: 6, color: COLORS.red, halo: 'rgba(208,64,43,0.15)' });
  }
  sketch.draw();
  drawModel();
}
const redraw = redrawer(draw);

const mc = $('model'), mctx = mc.getContext('2d');
function atom(c, x, y, r, fill, label, tc = '#fff') { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#1f2933'; c.lineWidth = 1; c.stroke(); c.fillStyle = tc; c.font = `700 ${Math.round(r * 0.9)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, x, y + 0.5); }
function drawModel() {
  const r = mc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  mc.width = r.width * dpr; mc.height = r.height * dpr;
  const c = mctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height;
  c.clearRect(0, 0, W, H);
  // 酸化銅 8 個分のモデル。炭素の個数は質量の比で
  const N = 8, nC = Math.round((state.c / need(state.m)) * (N / 2));
  const used = Math.min(nC, N / 2), cLeft = Math.max(0, nC - N / 2);
  const R = Math.min(13, W / 60);
  c.fillStyle = '#5b6672'; c.font = `700 12px ${FONT}`; c.textAlign = 'left';
  c.fillText('加熱前', 8, 14); c.fillText('加熱後', W / 2 + 8, 14);
  c.strokeStyle = '#c3cad2'; c.beginPath(); c.moveTo(W / 2, 6); c.lineTo(W / 2, H - 6); c.stroke();
  for (let i = 0; i < N; i++) { const x = 24 + (i % 4) * R * 4.4, y = 36 + Math.floor(i / 4) * R * 2.8; atom(c, x, y, R, '#b5652b', 'Cu'); atom(c, x + R * 1.7, y, R * 0.8, '#d0402b', 'O'); }
  for (let i = 0; i < Math.ceil(nC); i++) atom(c, 24 + i * R * 2.4, 36 + R * 6, R * 0.85, '#2b2b2b', 'C');
  // 加熱後
  const x0 = W / 2 + 20;
  let k = 0;
  for (let i = 0; i < N; i++) {
    const x = x0 + (k % 4) * R * 4.4, y = 36 + Math.floor(k / 4) * R * 2.8; k++;
    if (i < used * 2) atom(c, x, y, R, '#c87533', 'Cu'); else { atom(c, x, y, R, '#b5652b', 'Cu'); atom(c, x + R * 1.7, y, R * 0.8, '#d0402b', 'O'); }
  }
  for (let i = 0; i < Math.ceil(cLeft); i++) atom(c, x0 + i * R * 2.4, 36 + R * 6, R * 0.85, '#2b2b2b', 'C');
  for (let i = 0; i < Math.floor(used); i++) { const x = W - 40 - (i % 2) * R * 4.2, y = 24 + Math.floor(i / 2) * R * 2.4; atom(c, x - R * 1.4, y, R * 0.75, '#d0402b', 'O'); atom(c, x, y, R * 0.85, '#2b2b2b', 'C'); atom(c, x + R * 1.4, y, R * 0.75, '#d0402b', 'O'); }
  c.fillStyle = '#23885b'; c.textAlign = 'right'; c.fillText('↑ CO₂ は出ていく', W - 8, H - 10);
}

function update() {
  const { m, c } = state, r = react(m, c), hidden = lesson.answer !== 'show';
  $('mR').value = m; $('mV').textContent = `${fmt(m, 2)} g`; $('cR').value = c; $('cV').textContent = `${fmt(c, 3)} g`;
  $('cR').max = Math.max(0.3, Math.round(need(m) * 2.2 * 100) / 100);
  $('cR').dataset.snap = String(Math.round(need(m) * 1000) / 1000);
  $('mR').disabled = $('cR').disabled = lesson.lock;
  const ex = Math.abs(c - need(m)) < 1e-6 ? 'ちょうど反応した（どちらも余らない）' : r.leftC > 0 ? `炭素が ${fmt(r.leftC, 3)} g 余った` : `酸化銅が ${fmt(r.leftCuO, 3)} g 余った`;
  $('res').innerHTML = `できた銅：<b></b><br>出ていった二酸化炭素：<b></b><br>試験管に残った固体：<b></b><br>過不足：<b></b><br><small>酸化銅 ${fmt(m, 2)} g とちょうど反応する炭素：<span id="needS"></span></small>`;
  const bs = $('res').querySelectorAll('b');
  [`${fmt(r.cu, 3)} g`, `${fmt(r.co2, 3)} g`, `${fmt(r.cu + r.leftC + r.leftCuO, 3)} g（${fmt(m + c, 3)} − ${fmt(r.co2, 3)}）`, ex].forEach((t, i) => { hideable(bs[i], t, hidden); bs[i].style.fontSize = '1rem'; });
  hideable($('needS'), `${fmt(m, 2)} ÷ 160 × 12 ＝ ${fmt(need(m), 3)} g`, hidden);
  $('graphStage').classList.toggle('covered', lesson.graph !== 'show');
  redraw();
}
$('mR').addEventListener('input', (e) => { state.m = Number(e.target.value); update(); });
$('cR').addEventListener('input', (e) => { state.c = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('reduction', (v, { entered }) => {
  if (entered) {
    for (const k of ['m', 'c']) { const t = Number(v[k]); if (v[k] !== null && v[k] !== '' && Number.isFinite(t)) state[k] = t; }
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});
