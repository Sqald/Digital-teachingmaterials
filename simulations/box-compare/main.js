'use strict';

/*
 * 箱ひげ図で集団をくらべる（中2 D(1) データの分布）
 * 3〜4つの集団の箱ひげ図を並べ、中央値・四分位範囲・範囲から「どの集団の記録がよいといえるか」を考える。
 * 集団を1つ選んで中心・散らばりを無段階で変えると箱ひげ図がどう変わるかを見る。
 * 基準の線を動かすと、「中央値が基準より上 → 半分以上の人が基準以上」のような読み方ができる。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const S = window.Stats;
const $ = (id) => document.getElementById(id);

const SETS = {
  jump: { unit: 'cm', lo: 200, hi: 480, ref: 350, groups: [['1組', 340, 45, 101, 31], ['2組', 355, 30, 202, 30], ['3組', 345, 60, 303, 32]] },
  temp: { unit: '℃', lo: 24, hi: 40, ref: 35, digits: 1, groups: [['2021年', 31.5, 2.2, 11, 31], ['2022年', 32.5, 1.8, 12, 31], ['2023年', 34, 2.0, 13, 31], ['2024年', 34.5, 1.5, 14, 31]] },
  game: { unit: '点', lo: 0, hi: 100, ref: 60, groups: [['A', 55, 18, 21, 20], ['B', 60, 8, 22, 20], ['C', 50, 25, 23, 20], ['D', 62, 14, 24, 20]] },
};
const state = { ds: 'jump', g: 0, shift: {}, spread: {}, dots: false, mean: false, ref: true, refV: 350 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 100, ymin: 0, ymax: 4, pad: { l: 64, r: 16, t: 10, b: 28 }, xLabel: '', yLabel: '' });

function values(i) {
  const D = SETS[state.ds], [, m, sd, seed, n] = D.groups[i], r = S.rng(seed), f = 10 ** (D.digits || 0);
  const sh = state.shift[`${state.ds}${i}`] || 0, sp = state.spread[`${state.ds}${i}`] || 1;
  const step = (D.hi - D.lo) / 100;
  const out = [];
  for (let k = 0; k < n; k++) out.push(Math.min(D.hi, Math.max(D.lo, Math.round((m + sh * step * 2 + (S.normal(r, 0, sd)) * sp) * f) / f)));
  return out;
}

function draw() {
  const D = SETS[state.ds], G = D.groups.length;
  plane.setView({ xmin: D.lo, xmax: D.hi, ymin: 0, ymax: G + 0.4 });
  plane.begin(); plane.grid();
  const { ctx } = plane;
  const xs = plane.steps().xs;
  for (let x = Math.ceil(D.lo / xs) * xs; x <= D.hi; x += xs) plane.text(fmt(x, 1), x, 0, { dy: 12, align: 'center', size: 11, color: COLORS.soft });
  const cols = [COLORS.main, COLORS.warm, COLORS.second, COLORS.third];
  D.groups.forEach(([name], i) => {
    const vs = values(i), q = S.quartiles(vs), y = G - i - 0.3, col = cols[i];
    plane.text(name, D.lo, y, { dx: -8, align: 'right', bold: true, color: col });
    const h = 0.28;
    plane.segment(q.min, y, q.q1, y, { color: col, width: 2 });
    plane.segment(q.q3, y, q.max, y, { color: col, width: 2 });
    plane.segment(q.min, y - h / 2, q.min, y + h / 2, { color: col, width: 2 });
    plane.segment(q.max, y - h / 2, q.max, y + h / 2, { color: col, width: 2 });
    plane.rect(q.q1, y - h, q.q3, y + h, { fill: `${col}22`, stroke: col, width: 2.2 });
    plane.segment(q.q2, y - h, q.q2, y + h, { color: col, width: 3.5 });
    if (state.mean) { const X = plane.X(S.mean(vs)), Y = plane.Y(y); ctx.strokeStyle = COLORS.red; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(X - 6, Y); ctx.lineTo(X + 6, Y); ctx.moveTo(X, Y - 6); ctx.lineTo(X, Y + 6); ctx.stroke(); }
    if (state.dots) vs.forEach((v, k) => plane.point(v, y - 0.42 - (k % 3) * 0.05, { r: 2.5, color: col }));
    if (i === state.g) plane.rect(D.lo, y - 0.48, D.hi, y + 0.42, { stroke: 'rgba(31,41,51,0.25)', width: 1, dash: [4, 4] });
  });
  if (state.ref) {
    plane.segment(state.refV, 0, state.refV, G + 0.3, { color: COLORS.red, width: 2, dash: [6, 4] });
    plane.text(`${fmt(state.refV, 1)}`, state.refV, G + 0.3, { dy: 6, dx: 4, size: 12, color: COLORS.red, bold: true });
  }
}
const redraw = redrawer(draw);

function update() {
  const D = SETS[state.ds], hidden = lesson.answer !== 'show', key = `${state.ds}${state.g}`;
  $('dsSel').value = state.ds; $('dsSel').disabled = lesson.lock;
  $('grpSeg').innerHTML = D.groups.map(([n], i) => `<button type="button" data-i="${i}" class="${i === state.g ? 'active' : ''}">${n}</button>`).join('');
  $('grpSeg').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { state.g = Number(b.dataset.i); update(); }));
  $('cR').value = state.shift[key] || 0; $('cV').textContent = fmt(state.shift[key] || 0, 1);
  $('sR').value = state.spread[key] || 1; $('sV').textContent = `×${fmt(state.spread[key] || 1, 2)}`;
  $('cR').disabled = $('sR').disabled = lesson.lock;
  $('dotChk').checked = state.dots; $('meanChk').checked = state.mean; $('refChk').checked = state.ref; $('refRow').hidden = !state.ref;
  $('refR').min = D.lo; $('refR').max = D.hi; $('refR').step = D.digits ? 0.5 : (D.hi - D.lo) / 100 * 5; $('refR').value = state.refV; $('refV').textContent = fmt(state.refV, 1);
  const st = D.groups.map((_, i) => { const vs = values(i); return { vs, q: S.quartiles(vs), mean: S.mean(vs) }; });
  const rows = [['最小値', (s) => s.q.min], ['第1四分位数', (s) => s.q.q1], ['中央値', (s) => s.q.q2], ['第3四分位数', (s) => s.q.q3], ['最大値', (s) => s.q.max], ['四分位範囲', (s) => s.q.q3 - s.q.q1], ['範囲', (s) => s.q.max - s.q.min], ['平均値', (s) => s.mean]];
  $('tbl').innerHTML = `<tr><th></th>${D.groups.map(([n]) => `<th>${n}</th>`).join('')}</tr>` + rows.map(([n]) => `<tr><th>${n}</th>${D.groups.map(() => '<td></td>').join('')}</tr>`).join('');
  [...$('tbl').rows].slice(1).forEach((tr, r) => st.forEach((s, i) => hideable(tr.cells[i + 1], fmt(rows[r][1](s), 1), hidden)));
  $('share').innerHTML = D.groups.map(([n], i) => {
    const q = st[i].q, v = state.refV;
    const t = v <= q.min ? 'ほぼ全員' : v <= q.q1 ? '75％以上' : v <= q.q2 ? '50％以上' : v <= q.q3 ? '25％以上' : v <= q.max ? '25％未満' : '0人';
    return `${n}：<b data-v="${t}"></b>`;
  }).join('<br>');
  $('share').querySelectorAll('b').forEach((b) => { hideable(b, b.dataset.v, hidden); b.style.fontSize = '1rem'; });
  redraw();
}
$('dsSel').addEventListener('change', (e) => { state.ds = e.target.value; state.g = 0; state.refV = SETS[state.ds].ref; update(); });
$('cR').addEventListener('input', (e) => { state.shift[`${state.ds}${state.g}`] = Number(e.target.value); update(); });
$('sR').addEventListener('input', (e) => { state.spread[`${state.ds}${state.g}`] = Number(e.target.value); update(); });
$('refR').addEventListener('input', (e) => { state.refV = Number(e.target.value); update(); });
for (const [id, k] of [['dotChk', 'dots'], ['meanChk', 'mean'], ['refChk', 'ref']]) $(id).addEventListener('change', (e) => { state[k] = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('box-compare', (v, { entered }) => {
  if (entered) {
    if (v.data && SETS[v.data]) { state.ds = v.data; state.g = 0; state.refV = SETS[v.data].ref; }
    if (v.reset) { state.shift = {}; state.spread = {}; }
    if (v.dots === 'on') state.dots = true; else if (v.dots === 'off') state.dots = false;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
