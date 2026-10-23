'use strict';

/*
 * 中和とイオン（中3 理科 第1分野 (6) 化学変化とイオン）
 * 酸の水素イオン H⁺ とアルカリの水酸化物イオン OH⁻ が結びついて水ができる（中和）。
 * 塩酸＋水酸化ナトリウム：Na⁺ と Cl⁻ は水溶液中に残る（塩化ナトリウム）。
 * 硫酸＋水酸化バリウム：Ba²⁺ と SO₄²⁻ は結びついて白い沈殿（硫酸バリウム）になり、ちょうど中和するとイオンがほとんどなくなる。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, FONT, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const ION = {
  H: { label: 'H⁺', color: '#ffffff', r: 9, text: '#d0402b' },
  Cl: { label: 'Cl⁻', color: '#9ed46a', r: 12 },
  Na: { label: 'Na⁺', color: '#b48ee0', r: 12 },
  OH: { label: 'OH⁻', color: '#6fa8e8', r: 12 },
  SO4: { label: 'SO₄²⁻', color: '#f2d23a', r: 15 },
  Ba: { label: 'Ba²⁺', color: '#f2a0c0', r: 15 },
};
const PAIRS = {
  hcl: {
    acid: '塩酸', base: '水酸化ナトリウム水溶液', max: 12, mL: 2,
    ions: (n) => ({ H: Math.max(0, 6 - n), Cl: 6, Na: n, OH: Math.max(0, n - 6), H2O: Math.min(n, 6), ppt: 0 }),
    lines: ['H', 'Cl', 'Na', 'OH'], salt: '塩化ナトリウム（Na⁺ と Cl⁻ は水溶液中にイオンのまま残る）',
  },
  h2so4: {
    acid: 'うすい硫酸', base: '水酸化バリウム水溶液', max: 6, mL: 4,
    ions: (n) => ({ H: Math.max(0, 6 - 2 * n), SO4: Math.max(0, 3 - n), Ba: Math.max(0, n - 3), OH: Math.max(0, 2 * n - 6), H2O: Math.min(2 * n, 6), ppt: Math.min(n, 3) }),
    lines: ['H', 'SO4', 'Ba', 'OH'], salt: '硫酸バリウム（水にとけにくく、白い沈殿になる）',
  },
};

const state = { pair: 'hcl', n: 0, ions: true };
const lesson = { answer: 'show', graph: 'show' };

const pair = () => PAIRS[state.pair];
const now = () => pair().ions(state.n);
function nature(c) {
  if (c.H > 0) return { name: '酸性', btb: '黄色', bg: 'rgba(240,205,50,0.38)' };
  if (c.OH > 0) return { name: 'アルカリ性', btb: '青色', bg: 'rgba(60,120,220,0.3)' };
  return { name: '中性', btb: '緑色', bg: 'rgba(70,170,90,0.32)' };
}

// ---------- ビーカー ----------
// 粒子ごとに決まった場所（数が変わっても他の粒子が飛ばないように）
const spots = {};
function spot(kind, i) {
  if (!spots[kind]) {
    const r = window.Stats.rng(kind.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
    spots[kind] = Array.from({ length: 16 }, () => [0.08 + r() * 0.84, 0.12 + r() * 0.7, r() * 6.28]);
  }
  return spots[kind][i];
}

function drawBeaker(time) {
  const c = $('beaker');
  const rect = c.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  if (c.width !== Math.round(rect.width * dpr)) { c.width = Math.round(rect.width * dpr); c.height = Math.round(rect.height * dpr); }
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, rect.width, rect.height);
  const W = rect.width, H = rect.height;
  const bx = W * 0.12, bw = W * 0.76, by = H * 0.14, bh = H * 0.8;
  const level = 0.45 + 0.4 * (state.n / pair().max);
  const top = by + bh * (1 - level);
  const c0 = now();
  // 液
  ctx.fillStyle = nature(c0).bg;
  ctx.fillRect(bx, top, bw, by + bh - top);
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(bx, by - 10); ctx.lineTo(bx, by + bh); ctx.lineTo(bx + bw, by + bh); ctx.lineTo(bx + bw, by - 10); ctx.stroke();
  // こまごめピペット
  ctx.fillStyle = '#e8ebef';
  ctx.fillRect(W / 2 - 6, 4, 12, by - 2);
  ctx.strokeRect(W / 2 - 6, 4, 12, by - 2);
  ctx.fillStyle = COLORS.soft;
  ctx.font = `13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`← ${pair().base}`, W / 2 + 14, 20);
  ctx.fillText(`${pair().acid} ＋ BTB 液`, bx + 6, by + bh - 8);
  if (!state.ions) return;
  const liqH = by + bh - top;
  const P = (fx, fy) => [bx + fx * bw, top + fy * liqH];
  const jig = (s, k) => Math.sin(time / 600 + s[2] + k) * 3;
  const drawIon = (kind, x, y) => {
    const d = ION[kind];
    ctx.beginPath();
    ctx.arc(x, y, d.r, 0, Math.PI * 2);
    ctx.fillStyle = d.color;
    ctx.fill();
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = d.text || COLORS.ink;
    ctx.font = `bold ${d.r > 12 ? 10 : 10}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(d.label, x, y + 0.5);
    ctx.textBaseline = 'alphabetic';
  };
  for (const kind of Object.keys(ION)) {
    const k = c0[kind] || 0;
    for (let i = 0; i < k; i++) {
      const s = spot(kind, i);
      const [x, y] = P(s[0], s[1]);
      drawIon(kind, x + jig(s, 0), y + jig(s, 1));
    }
  }
  // 水の分子
  for (let i = 0; i < c0.H2O; i++) {
    const s = spot('H2O', i);
    const [x, y] = P(s[0], s[1]);
    const xx = x + jig(s, 2), yy = y + jig(s, 3);
    ctx.fillStyle = '#e0503a';
    ctx.beginPath(); ctx.arc(xx, yy, 9, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = COLORS.ink; ctx.stroke();
    ctx.fillStyle = '#fff';
    for (const a of [-0.6, 0.6]) { ctx.beginPath(); ctx.arc(xx + Math.sin(a) * 10, yy + Math.cos(a) * 8, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  }
  // 沈殿
  for (let i = 0; i < c0.ppt; i++) {
    const x = bx + bw * 0.3 + i * 34, y = by + bh - 14;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#9aa5b1';
    ctx.fillRect(x, y, 30, 12);
    ctx.strokeRect(x, y, 30, 12);
    ctx.fillStyle = COLORS.soft;
    ctx.font = `9px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('BaSO₄', x + 15, y + 9);
  }
}

let running = true;
function loop(t) {
  drawBeaker(t);
  if (running) requestAnimationFrame(loop);
}
document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) requestAnimationFrame(loop); });

// ---------- グラフ ----------
const graph = new Plane($('graph'), { equal: false, xmin: 0, xmax: 24, ymin: 0, ymax: 8, xStep: 4, yStep: 1, xLabel: '加えた量〔cm³〕', yLabel: 'イオンの数', pad: { l: 34, r: 12, t: 22, b: 28 } });
const sketch = new Sketch(graph, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const LINE_COLOR = { H: COLORS.red, Cl: COLORS.second, Na: COLORS.third, OH: COLORS.main, SO4: '#c99a00', Ba: '#d1508a' };

function drawGraph() {
  const p = pair();
  graph.setView({ xmax: p.max * p.mL, xStep: p.mL * 2 > 8 ? 8 : 4 });
  graph.begin();
  graph.grid();
  graph.axes();
  if (lesson.graph === 'show') {
    p.lines.forEach((kind, j) => {
      const pts = [];
      for (let n = 0; n <= state.n; n++) pts.push([n * p.mL, p.ions(n)[kind] + (j - 1.5) * 0.06]);
      graph.poly(pts, { color: LINE_COLOR[kind], width: 3 });
    });
    graph.segment(state.n * p.mL, 0, state.n * p.mL, 8, { color: COLORS.soft, width: 1, dash: [4, 4] });
  }
  sketch.draw();
}
const redraw = redrawer(drawGraph);

function update() {
  const p = pair();
  $('pairSel').value = state.pair;
  $('addRange').max = p.max;
  $('addRange').value = state.n;
  $('addVal').textContent = `${state.n * p.mL} cm³`;
  $('ionChk').checked = state.ions;
  $('addBtn').disabled = state.n >= p.max;
  $('graphStage').classList.toggle('covered', lesson.graph === 'hide');
  const c = now();
  const na = nature(c);
  const hidden = lesson.answer !== 'show';
  const list = p.lines.map((k) => `${ION[k].label} <b></b>`).join('　');
  $('readout').innerHTML = `液の性質：<b></b>（BTB 液は<b></b>）<br>${list}<br>中和でできた水の分子：<b></b> 個<br>できた塩：${p.salt}`;
  const bs = [...$('readout').querySelectorAll('b')];
  const vals = [na.name, na.btb, ...p.lines.map((k) => `${c[k]}`), `${c.H2O}`];
  bs.forEach((b, i) => hideable(b, vals[i], hidden && i >= 2));
  const charge = (c.H || 0) + (c.Cl || 0) + (c.Na || 0) + (c.OH || 0) + 2 * ((c.SO4 || 0) + (c.Ba || 0));
  $('meter').style.width = `${Math.min(100, (charge / 20) * 100)}%`;
  $('legend').innerHTML = p.lines.map((k) => `<span><i style="border-color:${LINE_COLOR[k]}"></i>${ION[k].label}</span>`).join('');
  redraw();
}

// ---------- 操作 ----------
$('pairSel').addEventListener('change', (e) => { state.pair = e.target.value; state.n = 0; sketch.clear(); update(); });
$('addRange').addEventListener('input', (e) => { state.n = Number(e.target.value); update(); });
$('addBtn').addEventListener('click', () => { state.n = Math.min(pair().max, state.n + 1); update(); });
$('resetBtn').addEventListener('click', () => { state.n = 0; update(); });
$('ionChk').addEventListener('change', (e) => { state.ions = e.target.checked; update(); });

new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();
requestAnimationFrame(loop);

// ---------- 授業の流れ ----------
window.Steps.init('neutralization-ions', (v, { entered }) => {
  if (entered) {
    if (v.pair) state.pair = v.pair;
    if (v.reset) state.n = 0;
    // 予想は、新しくかき始めるとき・使わないときだけ消す（確かめるステップでは残してくらべる）
    if (v.predict !== 'on') sketch.clear();
  }
  $('pairSel').disabled = !!v.pairLock;
  state.ions = v.ions !== false;
  $('ionChk').disabled = v.ions === false;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});
