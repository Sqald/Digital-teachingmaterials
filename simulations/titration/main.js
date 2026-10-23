'use strict';

/*
 * 中和滴定と滴定曲線（化学基礎 (3) 酸・塩基と中和）
 * 0.10 mol/L の酸 10.0 mL に 0.10 mol/L の塩基を加えていく。中和点は 10.0 mL（acV ＝ bc′V′ の関係）。
 * pH は電荷のつり合い [H⁺] ＋ [陽イオン] ＝ [OH⁻] ＋ [陰イオン] を、[H⁺] について二分法で解いて求める。
 *   弱酸：[A⁻] ＝ C·Ka/(Ka ＋ [H⁺])、弱塩基：[NH₄⁺] ＝ C·[H⁺]/([H⁺] ＋ Kw/Kb)
 * 中和点の近くで pH が急に変わる（pH ジャンプ）。指示薬は、変色域が pH ジャンプの中にあるものを選ぶ。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const Kw = 1e-14, CA = 0.1, VA = 10, CB = 0.1;
const ACID = { HCl: { name: '塩酸', Ka: Infinity }, AcOH: { name: '酢酸', Ka: 1.8e-5 } };
const BASE = { NaOH: { name: '水酸化ナトリウム水溶液', Kb: Infinity }, NH3: { name: 'アンモニア水', Kb: 1.8e-5 } };
// 指示薬：変色域 [lo, hi]、酸性側の色 → 塩基性側の色
const IND = {
  pp: { name: 'フェノールフタレイン', lo: 8.0, hi: 9.8, c0: [255, 255, 255, 0.15], c1: [230, 40, 140, 0.7] },
  mo: { name: 'メチルオレンジ', lo: 3.1, hi: 4.4, c0: [230, 60, 50, 0.75], c1: [245, 200, 40, 0.75] },
  btb: { name: 'BTB', lo: 6.0, hi: 7.6, c0: [240, 210, 40, 0.75], c1: [40, 100, 220, 0.75] },
};

const state = { acid: 'HCl', base: 'NaOH', ind: 'pp', v: 0, playing: false };
const lesson = { answer: 'show', graph: 'show' };

function pH(vb, acid = state.acid, base = state.base) {
  const V = VA + vb, Ca = (CA * VA) / V, Cb = (CB * vb) / V;
  const { Ka } = ACID[acid], { Kb } = BASE[base];
  const f = (h) => {
    const cat = Kb === Infinity ? Cb : (Cb * h) / (h + Kw / Kb);
    const an = Ka === Infinity ? Ca : (Ca * Ka) / (Ka + h);
    return h + cat - Kw / h - an;
  };
  let lo = -15, hi = 1; // log10 [H⁺]
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (f(10 ** mid) > 0) hi = mid; else lo = mid;
  }
  return -(lo + hi) / 2;
}

const graph = new Plane($('graph'), { equal: false, xmin: 0, xmax: 25.5, ymin: 0, ymax: 14, xStep: 2, yStep: 1, xLabel: '加えた塩基〔mL〕', yLabel: 'pH', pad: { l: 32, r: 12, t: 16, b: 26 } });
const flask = new Plane($('flask'), { equal: false, xmin: 0, xmax: 12, ymin: 0, ymax: 9, pad: { l: 0, r: 0, t: 0, b: 0 } });
const sketch = new Sketch(graph, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

function indColor(p) {
  const d = IND[state.ind];
  const t = Math.max(0, Math.min(1, (p - d.lo) / (d.hi - d.lo)));
  const c = d.c0.map((x, i) => x + (d.c1[i] - x) * t);
  return `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${c[3].toFixed(2)})`;
}

function drawGraph() {
  graph.begin();
  graph.grid();
  const d = IND[state.ind];
  graph.rect(0, d.lo, 25.5, d.hi, { fill: indColor((d.lo + d.hi) / 2).replace(/[\d.]+\)$/, '0.18)') });
  graph.text(`${d.name}の変色域`, 25.5, d.hi, { dx: -6, dy: -9, align: 'right', size: 11, color: COLORS.soft });
  graph.axes();
  graph.segment(10, 0, 10, 14, { color: COLORS.soft, width: 1, dash: [4, 4] });
  if (lesson.graph === 'show') {
    graph.func((v) => pH(v), { from: 0, to: state.v, color: COLORS.main, width: 3 });
    if (lesson.answer === 'show') graph.point(10, pH(10), { r: 5, color: COLORS.third, label: '中和点', dx: 8, dy: 0 });
    graph.point(state.v, pH(state.v), { r: 6, color: COLORS.red });
  }
  sketch.draw();
}

function drawFlask() {
  flask.begin();
  const p = pH(state.v);
  // ビュレット
  const bx = 6, top = 8.8, bot = 4.6;
  flask.rect(bx - 0.35, bot, bx + 0.35, top, { fill: '#fff', stroke: COLORS.ink, width: 1.5 });
  const left = 1 - state.v / 25;
  flask.rect(bx - 0.3, bot + (top - bot) * (1 - left), bx + 0.3, top - 0.05, { fill: 'rgba(80,160,230,0.35)' });
  flask.rect(bx - 0.3, bot, bx + 0.3, bot + (top - bot) * (1 - left), { fill: '#fff' });
  flask.segment(bx, bot, bx, bot - 0.4, { color: COLORS.ink, width: 2 });
  flask.text(`${fmt(state.v, 1)} mL`, bx + 0.5, bot + 0.3, { size: 12, bold: true });
  // コニカルビーカー
  const vol = (VA + state.v) / 35;
  flask.poly([[bx - 0.6, 4], [bx + 0.6, 4], [bx + 2.6, 0.4], [bx - 2.6, 0.4]], { close: true, color: COLORS.ink, width: 2 });
  const h = 0.4 + vol * 2.8, w = 2.6 - ((h - 0.4) / 3.6) * 2;
  flask.poly([[bx - w, h], [bx + w, h], [bx + 2.55, 0.45], [bx - 2.55, 0.45]], { close: true, fill: indColor(p) });
  flask.text(`pH ${fmt(p, 2)}`, 1.6, 2, { align: 'center', size: 18, bold: true, color: COLORS.ink });
}

function draw() { drawGraph(); drawFlask(); }
const redraw = redrawer(draw);

function update() {
  const s = state, hidden = lesson.answer !== 'show', p = pH(s.v), peq = pH(10);
  document.querySelectorAll('#acidSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.a === s.acid); b.disabled = !!lesson.pairLock && b.dataset.a !== s.acid; });
  document.querySelectorAll('#baseSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.b === s.base); b.disabled = !!lesson.pairLock && b.dataset.b !== s.base; });
  document.querySelectorAll('#indSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.i === s.ind); b.disabled = !!lesson.indLock && b.dataset.i !== s.ind; });
  $('vRange').value = s.v;
  $('vVal').textContent = `${fmt(s.v, 1)} mL`;
  $('playBtn').textContent = s.playing ? '❚❚ 止める' : '▶ 1 滴ずつ加える';
  document.querySelector('#graph').parentElement.classList.toggle('covered', lesson.graph !== 'show');
  // 中和点前後 ±0.05 mL（1 滴）で pH がとぶ範囲に、変色域のまん中が入れば使える
  const jlo = pH(9.95), jhi = pH(10.05), d = IND[s.ind];
  const mid = (d.lo + d.hi) / 2, ok = mid >= Math.min(jlo, jhi) && mid <= Math.max(jlo, jhi);
  $('readout').innerHTML = `${ACID[s.acid].name} ＋ ${BASE[s.base].name}<br>いまの pH ＝ ${fmt(p, 2)}<br>中和点の体積：<b></b><br>中和点の pH：<b></b><br>${d.name}は使える？：<b></b>`;
  const bs = $('readout').querySelectorAll('b');
  hideable(bs[0], '10.0 mL（0.10 × 10.0 ＝ 0.10 × V）', hidden);
  hideable(bs[1], `${fmt(peq, 2)}（${peq > 7.5 ? '塩基性' : peq < 6.5 ? '酸性' : 'ほぼ中性'}）`, hidden);
  hideable(bs[2], ok ? '使える（変色域が pH ジャンプの中にある）' : '使えない（中和点の前後で色が変わらない、または早く変わる）', hidden);
  redraw();
}

// ---------- 操作 ----------
let last = 0;
function loop(now) {
  if (!state.playing) return;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  // 中和点の近くはゆっくり
  const near = Math.abs(state.v - 10) < 1.5;
  state.v = Math.min(25, state.v + dt * (near ? 0.6 : 3));
  if (state.v >= 25) state.playing = false;
  update();
  if (state.playing) requestAnimationFrame(loop);
}
$('playBtn').addEventListener('click', () => {
  if (state.v >= 25) state.v = 0;
  state.playing = !state.playing;
  last = performance.now();
  if (state.playing) requestAnimationFrame(loop);
  update();
});
$('resetBtn').addEventListener('click', () => { state.v = 0; state.playing = false; update(); });
$('vRange').addEventListener('input', (e) => { state.v = Number(e.target.value); state.playing = false; update(); });
document.querySelectorAll('#acidSeg button').forEach((b) => b.addEventListener('click', () => { state.acid = b.dataset.a; state.v = 0; update(); }));
document.querySelectorAll('#baseSeg button').forEach((b) => b.addEventListener('click', () => { state.base = b.dataset.b; state.v = 0; update(); }));
document.querySelectorAll('#indSeg button').forEach((b) => b.addEventListener('click', () => { state.ind = b.dataset.i; update(); }));
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('titration', (v, { entered }) => {
  if (entered) {
    if (v.acid && ACID[v.acid]) state.acid = v.acid;
    if (v.base && BASE[v.base]) state.base = v.base;
    if (v.ind && IND[v.ind]) state.ind = v.ind;
    const x = Number(v.v);
    state.v = v.v !== null && v.v !== '' && Number.isFinite(x) ? Math.max(0, Math.min(25, x)) : 0;
    state.playing = false;
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.pairLock = !!v.pairLock;
  lesson.indLock = !!v.indLock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});
