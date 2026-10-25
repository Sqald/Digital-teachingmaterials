'use strict';

/*
 * 命題と必要条件・十分条件（数Ⅰ (1) 集合と命題）
 * 数直線：P ＝ [a, b]、Q ＝ [c, d]。P ⊂ Q ⇔ c ≦ a かつ b ≦ d（P が空でないとき）。
 * 平面：P は円 x² ＋ y² ≦ r²、Q は正方形 |x| ≦ s, |y| ≦ s。P ⊂ Q ⇔ r ≦ s、Q ⊂ P ⇔ s√2 ≦ r。
 * 含まれないときは、はみ出した点を反例として示す。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 'line', p1: 1, p2: 3, q1: 0, q2: 5, r: 2, s: 2.5 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -6.5, xmax: 6.5, ymin: -4, ymax: 4 });

function judge() {
  if (state.mode === 'line') {
    const pq = state.q1 <= state.p1 && state.p2 <= state.q2, qp = state.p1 <= state.q1 && state.q2 <= state.p2;
    const cpq = pq ? null : (state.p1 < state.q1 ? state.p1 : state.p2 > state.q2 ? state.p2 : null);
    const cqp = qp ? null : (state.q1 < state.p1 ? state.q1 : state.q2 > state.p2 ? state.q2 : null);
    return { pq, qp, cpq: cpq === null ? null : { x: cpq, y: 0 }, cqp: cqp === null ? null : { x: cqp, y: 0 } };
  }
  const pq = state.r <= state.s + 1e-9, qp = state.s * Math.SQRT2 <= state.r + 1e-9;
  return { pq, qp, cpq: pq ? null : { x: state.r, y: 0 }, cqp: qp ? null : { x: state.s, y: state.s } };
}
function verdict(j) {
  if (j.pq && j.qp) return 'p は q であるための必要十分条件（P ＝ Q）';
  if (j.pq) return 'p は q であるための十分条件であるが、必要条件ではない';
  if (j.qp) return 'p は q であるための必要条件であるが、十分条件ではない';
  return 'p は q であるための必要条件でも十分条件でもない';
}
const fx = (v) => (state.mode === 'line' ? `x ＝ ${fmt(v.x, 1)}` : `(${fmt(v.x, 2)}, ${fmt(v.y, 2)})`);

function draw() {
  const hidden = lesson.answer !== 'show', j = judge();
  plane.begin();
  if (state.mode === 'line') {
    plane.setView({ xmin: -6.5, xmax: 6.5, ymin: -3, ymax: 3 });
    plane.begin();
    plane.segment(-6.5, 0, 6.5, 0, { color: COLORS.ink, width: 2 });
    for (let x = -6; x <= 6; x++) { plane.segment(x, -0.12, x, 0.12, { color: COLORS.ink, width: 1.5 }); plane.text(String(x).replace('-', '−'), x, -0.45, { align: 'center', size: 12 }); }
    const bar = (a, b, y, col, name) => {
      if (a > b) { plane.text(`${name}：みたす x がない（空集合）`, -6, y, { size: 13, color: col }); return; }
      plane.poly([[a, 0.05], [a, y], [b, y], [b, 0.05]], { color: col, width: 3 });
      plane.rect(a, 0.05, b, y, { fill: col === COLORS.main ? 'rgba(31,122,209,0.12)' : 'rgba(208,64,43,0.12)' });
      plane.point(a, 0, { r: 6, color: col }); plane.point(b, 0, { r: 6, color: col });
      plane.text(name, (a + b) / 2, y, { dy: -10, align: 'center', size: 15, bold: true, color: col });
    };
    bar(state.p1, state.p2, 1.2, COLORS.main, 'P');
    bar(state.q1, state.q2, 2.2, COLORS.red, 'Q');
  } else {
    plane.setView({ xmin: -6, xmax: 6, ymin: -6, ymax: 6 });
    plane.begin(); plane.grid(); plane.axes();
    plane.rect(-state.s, -state.s, state.s, state.s, { fill: 'rgba(208,64,43,0.12)', stroke: COLORS.red, width: 3 });
    plane.circle(0, 0, state.r, { fill: 'rgba(31,122,209,0.15)', color: COLORS.main, width: 3 });
    plane.text('P', -state.r * 0.7, state.r * 0.7, { size: 15, bold: true, color: COLORS.main });
    plane.text('Q', state.s, state.s, { dx: 6, dy: -8, size: 15, bold: true, color: COLORS.red });
  }
  if (!hidden) {
    if (j.cpq) plane.point(j.cpq.x, j.cpq.y, { r: 7, color: COLORS.warm, label: 'p ⇒ q の反例', dy: 22 });
    if (j.cqp) plane.point(j.cqp.x, j.cqp.y, { r: 7, color: COLORS.third, label: 'q ⇒ p の反例', dy: state.mode === 'line' ? 40 : -10 });
  }
}
const redraw = redrawer(draw);

function update() {
  const hidden = lesson.answer !== 'show', j = judge();
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('lineCtl').hidden = state.mode !== 'line'; $('planeCtl').hidden = state.mode !== 'plane';
  for (const k of ['p1', 'p2', 'q1', 'q2', 'r', 's']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = fmt(state[k], 2); $(`${k}R`).disabled = lesson.lock; }
  const pdesc = state.mode === 'line' ? `${fmt(state.p1, 1)} ≦ x ≦ ${fmt(state.p2, 1)}` : `x² ＋ y² ≦ ${fmt(state.r * state.r, 2)}`;
  const qdesc = state.mode === 'line' ? `${fmt(state.q1, 1)} ≦ x ≦ ${fmt(state.q2, 1)}` : `|x| ≦ ${fmt(state.s, 1)} かつ |y| ≦ ${fmt(state.s, 1)}`;
  $('calc').innerHTML = `<span style="color:#1f7ad1">p：${pdesc}</span><br><span style="color:#d0402b">q：${qdesc}</span><br>「p ⇒ q」：<b></b><br>「q ⇒ p」：<i></i><br><span class="big"></span>`;
  hideable($('calc').querySelector('b'), j.pq ? '真（P ⊂ Q）' : `偽（反例：${fx(j.cpq)}）`, hidden);
  hideable($('calc').querySelector('i'), j.qp ? '真（Q ⊂ P）' : `偽（反例：${fx(j.cqp)}）`, hidden);
  hideable($('calc').querySelector('.big'), verdict(j), hidden);
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
for (const k of ['p1', 'p2', 'q1', 'q2', 'r', 's']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('logic-conditions', (v, { entered }) => {
  if (entered) {
    if (v.mode === 'line' || v.mode === 'plane') state.mode = v.mode;
    for (const k of ['p1', 'p2', 'q1', 'q2', 'r', 's']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; }
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
