'use strict';

/*
 * 代表値と散らばり（中1 D(1) データの分布）
 * 2つの集団をドットプロットに並べ、平均値・中央値・最頻値・範囲をくらべる。
 * 点をドラッグして値を変えられるので、外れ値を1つ動かすと平均値と範囲は大きく変わるが、中央値と最頻値はあまり変わらないことを確かめる。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const S = window.Stats;
const $ = (id) => document.getElementById(id);

const DATA = {
  test: { unit: '点', step: 1, lo: 0, hi: 10, A: [3, 5, 6, 6, 7, 7, 7, 8, 8, 9, 10, 4, 6, 7, 8], B: [2, 4, 5, 5, 6, 6, 6, 6, 7, 8, 9, 10, 10, 10, 3, 5] },
  jump: { unit: 'cm', step: 5, lo: 120, hi: 240, A: [150, 165, 170, 175, 180, 180, 185, 190, 195, 200, 205, 160, 185, 175], B: [140, 155, 160, 170, 170, 175, 180, 185, 190, 210, 220, 230, 165, 150] },
  sleep: { unit: '時間', step: 0.5, lo: 5, hi: 10, A: [6, 6.5, 7, 7, 7.5, 7.5, 7.5, 8, 8, 8.5, 9, 7, 6.5, 8], B: [5.5, 6, 6.5, 7, 7, 7, 8, 8, 8.5, 9, 9.5, 6, 7.5, 8] },
  outlier: { unit: '百円', step: 1, lo: 0, hi: 60, A: [5, 8, 10, 10, 10, 12, 15, 15, 20, 20, 25, 50], B: [8, 10, 12, 12, 15, 15, 15, 18, 18, 20, 20, 22] },
};
const state = { ds: 'test', A: [], B: [], mean: true, med: true, mode: false, range: false, guess: null };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 10, ymin: -10, ymax: 10, pad: { l: 30, r: 16, t: 10, b: 28 }, xLabel: '', yLabel: '' });
function load() { const d = DATA[state.ds]; state.A = d.A.slice(); state.B = d.B.slice(); state.guess = null; }
load();

function modes(vs) {
  const m = new Map(); vs.forEach((v) => m.set(v, (m.get(v) || 0) + 1));
  const top = Math.max(...m.values());
  return top > 1 ? [...m].filter(([, c]) => c === top).map(([v]) => v).sort((a, b) => a - b) : [];
}
function stats(vs) { return { n: vs.length, mean: S.mean(vs), med: S.median(vs), mode: modes(vs), min: Math.min(...vs), max: Math.max(...vs) }; }

// 点の位置（同じ値は上に積む）
function layout(vs, base, dir) {
  const cnt = new Map();
  return vs.map((v, i) => { const k = cnt.get(v) || 0; cnt.set(v, k + 1); return { i, x: v, y: base + dir * (0.6 + k * 0.9) }; });
}
const d = () => DATA[state.ds];
let drag = null;
function hit(e) {
  const p = plane.eventPos(e);
  for (const g of ['A', 'B']) for (const q of layout(state[g], g === 'A' ? 0.6 : -9.4, 1)) if (plane.distPx(p, q.x, q.y) < 12) return { g, i: q.i };
  return null;
}
$('plane').addEventListener('pointerdown', (e) => { if (lesson.lock) return; drag = hit(e); if (drag) $('plane').setPointerCapture(e.pointerId); });
$('plane').addEventListener('pointermove', (e) => {
  if (!drag) { $('plane').style.cursor = hit(e) ? 'grab' : ''; return; }
  const x = plane.eventPos(e).x, D = d();
  state[drag.g][drag.i] = Math.min(D.hi, Math.max(D.lo, Math.round(x / D.step) * D.step));
  update();
});
const end = () => { drag = null; };
$('plane').addEventListener('pointerup', end); $('plane').addEventListener('pointercancel', end);

function draw() {
  const D = d(), hidden = lesson.answer !== 'show';
  plane.setView({ xmin: D.lo - D.step, xmax: D.hi + D.step, ymin: -11.6, ymax: 10, xStep: D.step * (D.hi - D.lo > 40 * D.step ? 4 : D.hi - D.lo > 20 * D.step ? 2 : 1) });
  plane.begin(); plane.grid();
  for (const [g, base, col] of [['A', 0.6, COLORS.main], ['B', -9.4, COLORS.warm]]) {
    const st = stats(state[g]), y0 = base - 0.2;
    plane.segment(plane.r.xmin, y0, plane.r.xmax, y0, { color: COLORS.ink, width: 1.5 });
    for (let x = D.lo; x <= D.hi + 1e-9; x += plane.steps().xs) plane.text(fmt(x, 2), x, y0, { dy: 12, align: 'center', size: 11, color: COLORS.soft });
    plane.text(`${g}`, plane.r.xmin, base + 8, { dx: 6, bold: true, size: 18, color: col });
    for (const q of layout(state[g], base, 1)) plane.point(q.x, q.y, { r: 7, color: col });
    if (hidden) continue;
    if (state.range) { plane.segment(st.min, base + 8.3, st.max, base + 8.3, { color: COLORS.soft, width: 3 }); plane.text(`範囲 ${fmt(st.max - st.min, 2)}`, (st.min + st.max) / 2, base + 8.3, { dy: -10, align: 'center', size: 12, color: COLORS.soft }); }
    if (state.med) { plane.segment(st.med, y0, st.med, base + 7.8, { color: COLORS.second, width: 2.5 }); plane.text(`中央値 ${fmt(st.med, 2)}`, st.med, base + 7.8, { dy: -8, align: 'center', size: 12, color: COLORS.second, bold: true }); }
    if (state.mean) {
      const { ctx } = plane, X = plane.X(st.mean), Y = plane.Y(y0);
      ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.moveTo(X, Y + 2); ctx.lineTo(X - 8, Y + 16); ctx.lineTo(X + 8, Y + 16); ctx.fill();
      plane.text(`平均 ${fmt(st.mean, 2)}`, st.mean, y0, { dy: 28, align: 'center', size: 12, color: COLORS.red, bold: true });
    }
    if (state.mode) for (const m of st.mode) { const { ctx } = plane, X = plane.X(m), Y = plane.Y(base + 7); ctx.fillStyle = COLORS.third; ctx.beginPath(); ctx.moveTo(X, Y - 7); ctx.lineTo(X + 6, Y); ctx.lineTo(X, Y + 7); ctx.lineTo(X - 6, Y); ctx.fill(); }
  }
}
const redraw = redrawer(draw);

function update() {
  const hidden = lesson.answer !== 'show', a = stats(state.A), b = stats(state.B), u = d().unit;
  $('dsSel').value = state.ds; $('dsSel').disabled = lesson.lock; $('resetBtn').disabled = lesson.lock;
  $('meanChk').checked = state.mean; $('medChk').checked = state.med; $('modeChk').checked = state.mode; $('rangeChk').checked = state.range;
  const rows = [['人数', (s) => `${s.n} 人`, false], ['平均値', (s) => `${fmt(s.mean, 2)} ${u}`, true], ['中央値', (s) => `${fmt(s.med, 2)} ${u}`, true], ['最頻値', (s) => (s.mode.length ? s.mode.map((m) => fmt(m, 2)).join('・') : 'なし'), true], ['範囲', (s) => `${fmt(s.max - s.min, 2)} ${u}`, true]];
  $('tbl').innerHTML = `<tr><th></th><th style="color:#1f7ad1">A</th><th style="color:#e2703a">B</th></tr>` + rows.map(([n]) => `<tr><th>${n}</th><td></td><td></td></tr>`).join('');
  [...$('tbl').rows].slice(1).forEach((tr, i) => { hideable(tr.cells[1], rows[i][1](a), hidden && rows[i][2]); hideable(tr.cells[2], rows[i][1](b), hidden && rows[i][2]); });
  document.querySelectorAll('#guess button').forEach((x) => x.setAttribute('aria-pressed', String(state.guess === x.dataset.g)));
  const verdict = [];
  verdict.push(`平均値は ${a.mean > b.mean + 1e-9 ? 'A' : b.mean > a.mean + 1e-9 ? 'B' : '同じ'}`);
  verdict.push(`中央値は ${a.med > b.med + 1e-9 ? 'A' : b.med > a.med + 1e-9 ? 'B' : '同じ'}`);
  $('hint').textContent = state.guess ? `${verdict.join('、')}が大きい。どの代表値を使うかで判断が変わることもある。理由を説明しよう。` : '代表値と散らばりを根拠に、理由をつけて判断しよう。';
  redraw();
}
$('dsSel').addEventListener('change', (e) => { state.ds = e.target.value; load(); update(); });
$('resetBtn').addEventListener('click', () => { load(); update(); });
for (const [id, k] of [['meanChk', 'mean'], ['medChk', 'med'], ['modeChk', 'mode'], ['rangeChk', 'range']]) $(id).addEventListener('change', (e) => { state[k] = e.target.checked; update(); });
document.querySelectorAll('#guess button').forEach((x) => x.addEventListener('click', () => { state.guess = x.dataset.g; update(); }));
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('representative-values', (v, { entered }) => {
  if (entered) {
    if (v.data && DATA[v.data]) { state.ds = v.data; load(); }
    if (v.marks === 'all') { state.mean = state.med = state.mode = state.range = true; } else if (v.marks === 'none') { state.mean = state.med = state.mode = state.range = false; }
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
