'use strict';

/*
 * 一次関数の利用（中2 C(1) 一次関数）
 * 基本料金と使った量あたりの料金で決まるプラン（y ＝ ax ＋ b）を2〜3つくらべる。
 * 料金を無段階で変えると、グラフの交点（料金が同じになる量）が動き、どちらが得になるかの境目がわかる。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const PC = [COLORS.main, COLORS.red, COLORS.second];
const CTX = {
  phone: { name: '携帯電話の料金（通話時間）', x: '通話時間', xu: '分', y: '料金', yu: '円', xmax: 120, plans: [['A 基本料金が安い', 500, 30], ['B かけ放題に近い', 2000, 10], ['C 中くらい', 1200, 18]], bmax: 4000, amax: 60, astep: 1, bstep: 50 },
  rent: { name: 'レンタサイクル（時間）', x: '時間', xu: '時間', y: '料金', yu: '円', xmax: 12, plans: [['A 1時間ごと', 0, 300], ['B 1日券＋少し', 1200, 100], ['C 会員', 500, 200]], bmax: 3000, amax: 500, astep: 10, bstep: 100 },
  elec: { name: '電気料金（使った電気の量）', x: '使った量', xu: 'kWh', y: '料金', yu: '円', xmax: 600, plans: [['A ふつう', 900, 30], ['B 基本料金が高い', 3000, 24], ['C 安いが上がる', 0, 36]], bmax: 6000, amax: 50, astep: 0.5, bstep: 100 },
  candle: { name: 'ろうそくの長さ（時間）', x: '時間', xu: '分', y: '長さ', yu: 'cm', xmax: 60, plans: [['A 長いが速く燃える', 24, -0.5], ['B 短いがゆっくり', 18, -0.2], ['C', 20, -0.3]], bmax: 40, amax: 2, astep: 0.05, bstep: 1, signed: true },
};
const state = { ctx: 'phone', plans: {}, x: 30, useC: false };
const lesson = { answer: 'show', graph: 'show', lock: false };
for (const [k, c] of Object.entries(CTX)) state.plans[k] = c.plans.map(([, b, a]) => ({ a, b }));

const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 120, ymin: 0, ymax: 6000, pad: { l: 52, r: 14, t: 14, b: 28 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const cx = () => CTX[state.ctx];
const P = () => state.plans[state.ctx].slice(0, state.useC ? 3 : 2);
const val = (p, x) => p.b + p.a * x;

function crossings() {
  const ps = P(), out = [];
  for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
    const da = ps[i].a - ps[j].a;
    if (Math.abs(da) < 1e-12) continue;
    const x = (ps[j].b - ps[i].b) / da;
    if (x >= 0 && x <= cx().xmax) out.push({ i, j, x, y: val(ps[i], x) });
  }
  return out;
}

function draw() {
  const c = cx(), ps = P(), hidden = lesson.answer !== 'show';
  const ys = ps.flatMap((p) => [val(p, 0), val(p, c.xmax)]);
  const ymax = Math.max(...ys) * 1.1, ymin = Math.min(0, ...ys);
  plane.xLabel = `${c.x}〔${c.xu}〕`; plane.yLabel = `${c.y}〔${c.yu}〕`;
  plane.setView({ xmin: 0, xmax: c.xmax, ymin, ymax });
  plane.begin(); plane.grid(); plane.axes();
  if (lesson.graph === 'show') {
    ps.forEach((p, i) => { plane.func((x) => val(p, x), { color: PC[i], from: 0, to: c.xmax }); plane.text(c.plans[i][0][0], c.xmax, val(p, c.xmax), { dx: -6, dy: -10, align: 'right', color: PC[i], bold: true }); });
    if (!hidden) for (const q of crossings()) plane.point(q.x, q.y, { r: 6, color: COLORS.ink, label: `(${fmt(q.x, 2)}, ${fmt(q.y, 1)})` });
    plane.segment(state.x, ymin, state.x, ymax, { color: 'rgba(91,102,114,0.5)', width: 1.5, dash: [4, 4] });
    ps.forEach((p, i) => plane.point(state.x, val(p, state.x), { r: 5, color: PC[i] }));
  }
  sketch.draw();
}
const redraw = redrawer(draw);

let built = null;
function build() {
  const c = cx();
  $('plans').innerHTML = c.plans.map(([name], i) => `<div class="plan" id="plan${i}" style="border-color:${PC[i]}"><span class="pn" style="color:${PC[i]}">プラン ${name}</span>
    <div class="slider"><span class="name" style="font-size:0.95rem">基本</span><input type="range" id="b${i}" min="0" max="${c.bmax}" step="${c.bstep}" aria-label="プラン${name[0]}の${c.signed ? 'はじめの値' : '基本料金'}"><span class="val" id="bv${i}"></span></div>
    <div class="slider"><span class="name" style="font-size:0.95rem">1${c.xu}</span><input type="range" id="a${i}" min="${c.signed ? -c.amax : 0}" max="${c.amax}" step="${c.astep}" aria-label="プラン${name[0]}の1${c.xu}あたり"><span class="val" id="av${i}"></span></div>
    <div class="formula" style="font-size:1.2rem" id="f${i}"></div></div>`).join('');
  c.plans.forEach((_, i) => {
    Plot.enhanceRange($(`b${i}`)); Plot.enhanceRange($(`a${i}`));
    $(`b${i}`).addEventListener('input', (e) => { state.plans[state.ctx][i].b = Number(e.target.value); update(); });
    $(`a${i}`).addEventListener('input', (e) => { state.plans[state.ctx][i].a = Number(e.target.value); update(); });
  });
  const xr = $('xR'); xr.max = c.xmax; xr.step = c.xmax / 20;
}
function update() {
  if (built !== state.ctx) { build(); built = state.ctx; state.x = Math.min(state.x, cx().xmax); }
  const c = cx(), ps = state.plans[state.ctx], hidden = lesson.answer !== 'show';
  $('ctxSel').value = state.ctx; $('ctxSel').disabled = lesson.lock;
  $('cChk').checked = state.useC;
  ps.forEach((p, i) => {
    $(`plan${i}`).hidden = i === 2 && !state.useC;
    $(`b${i}`).value = p.b; $(`a${i}`).value = p.a;
    $(`b${i}`).disabled = $(`a${i}`).disabled = lesson.lock;
    $(`bv${i}`).textContent = `${fmt(p.b, 2)} ${c.yu}`; $(`av${i}`).textContent = `${fmt(p.a, 3)} ${c.yu}`;
    $(`f${i}`).innerHTML = `<i>y</i> ＝ ${fmt(p.a, 3)}<i>x</i> ${p.b < 0 ? '−' : '＋'} ${fmt(Math.abs(p.b), 2)}`;
  });
  $('xR').value = state.x; $('xV').textContent = `${fmt(state.x, 2)} ${c.xu}`;
  const vis = P();
  const vals = vis.map((p) => val(p, state.x));
  const best = c.signed ? null : vals.indexOf(Math.min(...vals));
  $('read').innerHTML = `${c.x}が ${fmt(state.x, 2)} ${c.xu} のとき<br>` + vis.map((p, i) => `<span style="color:${PC[i]};font-weight:700">${c.plans[i][0][0]}</span>：${fmt(p.a, 3)} × ${fmt(state.x, 2)} ＋ ${fmt(p.b, 2)} ＝ <b></b>`).join('<br>') + (best !== null ? '<br>いちばん安いのは <b></b>' : '');
  const rb = [...$('read').querySelectorAll('b')];
  vis.forEach((p, i) => hideable(rb[i], `${fmt(vals[i], 2)} ${c.yu}`, hidden));
  if (best !== null) hideable(rb[vis.length], `プラン ${c.plans[best][0][0]}`, hidden);
  const cr = crossings();
  $('cross').innerHTML = cr.length ? cr.map((q) => `${c.plans[q.i][0][0]} と ${c.plans[q.j][0][0]} が同じになるのは：<b></b>`).join('<br>') : '範囲の中で同じになる所はありません';
  [...$('cross').querySelectorAll('b')].forEach((b, k) => { const q = cr[k], pi = vis[q.i], pj = vis[q.j]; hideable(b, `${fmt(pi.a, 3)}x ＋ ${fmt(pi.b, 2)} ＝ ${fmt(pj.a, 3)}x ＋ ${fmt(pj.b, 2)} を解いて x ＝ ${fmt(q.x, 3)} ${c.xu}（${fmt(q.y, 2)} ${c.yu}）`, hidden); });
  // 表
  const xs = Array.from({ length: 7 }, (_, k) => (c.xmax * k) / 6);
  $('tbl').innerHTML = `<tr><th>${c.x}〔${c.xu}〕</th>${xs.map((x) => `<td>${fmt(x, 2)}</td>`).join('')}</tr>` + vis.map((p, i) => `<tr><th style="color:${PC[i]}">${c.plans[i][0][0]}</th>${xs.map((x) => { const y = val(p, x), m = !c.signed && Math.min(...vis.map((q) => val(q, x))) === y; return `<td class="${m && !hidden ? 'min' : ''}">${fmt(y, 1)}</td>`; }).join('')}</tr>`).join('');
  $('graphStage').classList.toggle('covered', lesson.graph !== 'show');
  redraw();
}

for (const [k, c] of Object.entries(CTX)) { const o = document.createElement('option'); o.value = k; o.textContent = c.name; $('ctxSel').append(o); }
$('ctxSel').addEventListener('change', (e) => { state.ctx = e.target.value; sketch.clear(); update(); });
$('xR').addEventListener('input', (e) => { state.x = Number(e.target.value); update(); });
$('cChk').addEventListener('change', (e) => { state.useC = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('linear-apps', (v, { entered }) => {
  if (entered) {
    if (v.ctx && CTX[v.ctx]) state.ctx = v.ctx;
    built = null;
    state.useC = !!v.useC;
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});
