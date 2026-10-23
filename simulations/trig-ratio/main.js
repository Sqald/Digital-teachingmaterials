'use strict';

/*
 * 三角比と単位円（数学Ⅰ (2) 図形と計量）
 * 単位円の上の点 P(cos θ, sin θ)。x 座標が cos θ、y 座標が sin θ、直線 OP と直線 x ＝ 1 の交点の y 座標が tan θ。
 * 直角三角形：斜辺の長さを変えても、辺の比（三角比）は角だけで決まる。
 * sin(180° − θ) ＝ sin θ、cos(180° − θ) ＝ −cos θ。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const G = window.Geom;
const $ = (id) => document.getElementById(id);

const EXACT = {
  0: ['0', '1', '0'], 30: ['1/2', '√3/2', '1/√3'], 45: ['1/√2', '1/√2', '1'], 60: ['√3/2', '1/2', '√3'], 90: ['1', '0', 'なし'],
  120: ['√3/2', '−1/2', '−√3'], 135: ['1/√2', '−1/√2', '−1'], 150: ['1/2', '−√3/2', '−1/√3'], 180: ['0', '−1', '0'],
};
const state = { mode: 'circle', th: 30, r: 3, tan: true, sup: false };
const lesson = { answer: 'show', table: 'show' };

const plane = new Plane($('plane'), { xmin: -1.5, xmax: 1.8, ymin: -1.2, ymax: 1.6 });
const rad = () => G.rad(state.th);

function value(i) {
  const e = EXACT[state.th];
  const t = rad();
  const num = [Math.sin(t), Math.cos(t), Math.tan(t)][i];
  if (e) return e[i] === 'なし' ? 'なし（定義されない）' : `${e[i]}${e[i].includes('√') ? `（≒ ${fmt(num, 3)}）` : ''}`;
  return `≒ ${fmt(num, 3)}`;
}

function drawCircle() {
  plane.setView({ xmin: -1.5, xmax: 1.8, ymin: -1.25, ymax: 1.6, xStep: 0.5, yStep: 0.5 });
  plane.begin();
  plane.grid();
  plane.axes();
  const show = lesson.answer === 'show';
  plane.circle(0, 0, 1, { color: COLORS.ink, width: 2 });
  const t = rad();
  const P = { x: Math.cos(t), y: Math.sin(t) };
  if (state.sup) {
    const Q = { x: -P.x, y: P.y };
    plane.segment(0, 0, Q.x, Q.y, { color: COLORS.third, width: 2, dash: [5, 4] });
    plane.segment(Q.x, 0, Q.x, Q.y, { color: COLORS.third, width: 2, dash: [5, 4] });
    plane.point(Q.x, Q.y, { r: 6, color: COLORS.third, label: `180°−θ`, labelColor: COLORS.third, dx: Q.x < 0 ? -70 : 10 });
  }
  // tan
  if (state.tan && Math.abs(P.x) > 1e-6) {
    const T = { x: 1, y: Math.tan(t) };
    plane.segment(1, plane.r.ymin, 1, plane.r.ymax, { color: COLORS.soft, width: 1, dash: [3, 4] });
    plane.line(0, 0, P.x, P.y, { color: COLORS.second, width: 1.5, dash: [6, 5] });
    plane.segment(1, 0, 1, T.y, { color: COLORS.second, width: 5 });
    if (Math.abs(T.y) < 1.5) plane.point(1, T.y, { r: 5, color: COLORS.second, label: show ? `tan θ ${fmt(T.y, 2)}` : 'tan θ', labelColor: COLORS.second, dx: 8, dy: T.y >= 0 ? -6 : 18 });
  }
  plane.segment(0, 0, P.x, P.y, { color: COLORS.ink, width: 2.5 });
  plane.segment(0, 0, P.x, 0, { color: COLORS.main, width: 5 });
  plane.segment(P.x, 0, P.x, P.y, { color: COLORS.red, width: 5 });
  // 角θ
  const { ctx } = plane;
  ctx.save();
  ctx.strokeStyle = COLORS.warm;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(plane.X(0), plane.Y(0), 30, 0, -t, true);
  ctx.stroke();
  ctx.restore();
  plane.text('θ', 0, 0, { dx: Math.cos(t / 2) * 44, dy: -Math.sin(t / 2) * 44, align: 'center', bold: true, color: COLORS.warm, size: 16 });
  plane.text(show ? `cos θ ${fmt(P.x, 2)}` : 'cos θ', P.x / 2, 0, { dy: 16, align: 'center', bold: true, color: COLORS.main });
  plane.text(show ? `sin θ ${fmt(P.y, 2)}` : 'sin θ', P.x, P.y / 2, { dx: P.x >= 0 ? 8 : -8, align: P.x >= 0 ? 'left' : 'right', bold: true, color: COLORS.red });
  plane.point(P.x, P.y, { r: 8, color: COLORS.ink, halo: 'rgba(31,41,51,0.15)', label: 'P', dx: P.x >= 0 ? 10 : -22 });
  plane.text('1', 0.5 * P.x, 0.5 * P.y, { dx: -10, dy: -10, size: 13, color: COLORS.soft });
}

function drawTriangle() {
  const r = state.r;
  plane.setView({ xmin: -0.6, xmax: 5.6, ymin: -0.8, ymax: 5, xStep: 1, yStep: 1 });
  plane.begin();
  plane.grid();
  const t = rad();
  const A = { x: 0, y: 0 }, B = { x: r * Math.cos(t), y: 0 }, C = { x: r * Math.cos(t), y: r * Math.sin(t) };
  plane.poly([[A.x, A.y], [B.x, B.y], [C.x, C.y]], { close: true, fill: 'rgba(31,122,209,0.12)', color: COLORS.ink, width: 2.5 });
  G.angleMark(plane, A, B, C, { r: 14, color: COLORS.ink });
  G.angleMark(plane, C, A, B, { r: 30, color: COLORS.warm, label: 'θ' });
  const g = G.centroid(A, B, C);
  const show = lesson.answer === 'show';
  G.edgeLabel(plane, show ? `斜辺 ${fmt(r, 2)}` : '斜辺', A, C, g, { bold: true, color: COLORS.ink });
  G.edgeLabel(plane, show ? `底辺 ${fmt(B.x, 2)}` : '底辺', A, B, g, { bold: true, color: COLORS.main });
  G.edgeLabel(plane, show ? `高さ ${fmt(C.y, 2)}` : '高さ', B, C, g, { bold: true, color: COLORS.red });
}

function draw() { if (state.mode === 'circle') drawCircle(); else drawTriangle(); }
const redraw = redrawer(draw);

function update() {
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.mode === state.mode));
  const tri = state.mode === 'triangle';
  if (tri) state.th = Math.max(5, Math.min(85, state.th));
  $('thRange').min = tri ? 5 : 0; $('thRange').max = tri ? 85 : 180;
  $('thRange').value = state.th; $('thVal').textContent = `${state.th}°`;
  $('rRow').hidden = !tri;
  $('rRange').value = state.r; $('rVal').textContent = fmt(state.r, 1);
  $('tanChk').checked = state.tan;
  $('supChk').checked = state.sup;
  $('supRow').hidden = tri;
  $('tanChk').closest('label').hidden = tri;
  $('note').textContent = tri ? '斜辺の長さ r を変えても、辺の比（三角比）は変わるかな？' : '点 P をドラッグして、角 θ を 0° から 180° まで動かせます。';
  const hidden = lesson.answer !== 'show';
  if (tri) {
    const t = rad();
    const r = state.r;
    $('readout').innerHTML = `sin θ ＝ 高さ ÷ 斜辺 ＝ ${fmt(r * Math.sin(t), 2)} ÷ ${fmt(r, 2)} ＝ <b></b><br>cos θ ＝ 底辺 ÷ 斜辺 ＝ ${fmt(r * Math.cos(t), 2)} ÷ ${fmt(r, 2)} ＝ <b></b><br>tan θ ＝ 高さ ÷ 底辺 ＝ <b></b>`;
  } else {
    $('readout').innerHTML = `sin ${state.th}° ＝ <b></b><br>cos ${state.th}° ＝ <b></b><br>tan ${state.th}° ＝ <b></b>${state.sup ? `<br><span class="note">sin(180°−θ) ＝ sin θ、cos(180°−θ) ＝ −cos θ</span>` : ''}`;
  }
  [...$('readout').querySelectorAll('b')].forEach((b, i) => hideable(b, value(i), hidden));
  // 表
  $('tableBox').hidden = lesson.table === 'hide';
  const t = $('table');
  t.innerHTML = '<tr><th>θ</th><th>sin</th><th>cos</th><th>tan</th></tr>';
  for (const [deg, e] of Object.entries(EXACT)) {
    const tr = document.createElement('tr');
    [`${deg}°`, ...e].forEach((c, j) => {
      const td = document.createElement('td');
      td.textContent = c;
      if (lesson.table === 'hideY' && j > 0) {
        td.classList.add('hidden', 'reveal');
        td.addEventListener('click', () => td.classList.remove('hidden', 'reveal'));
      }
      if (Number(deg) === state.th) td.classList.add('now');
      tr.append(td);
    });
    t.append(tr);
  }
  $('tableNote').textContent = lesson.table === 'hideY' ? '（押すと開きます）' : '';
  redraw();
}

// ---------- 操作 ----------
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.mode; update(); }));
$('thRange').addEventListener('input', (e) => { state.th = Number(e.target.value); update(); });
$('rRange').addEventListener('input', (e) => { state.r = Number(e.target.value); update(); });
$('tanChk').addEventListener('change', (e) => { state.tan = e.target.checked; update(); });
$('supChk').addEventListener('change', (e) => { state.sup = e.target.checked; update(); });
draggable(plane, [{
  get: () => (state.mode === 'circle' ? { x: Math.cos(rad()), y: Math.sin(rad()) } : { x: 1e9, y: 1e9 }),
  set: (x, y) => {
    let d = Math.round(G.deg(Math.atan2(Math.max(0, y), x)));
    // 30°・45° などの近くではそこにすいつく
    for (const k of Object.keys(EXACT).map(Number)) if (Math.abs(d - k) <= 2) d = k;
    state.th = Math.max(0, Math.min(180, d));
  },
  enabled: () => state.mode === 'circle' && !lesson.lock,
}], () => update());

new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('trig-ratio', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    const th = Number(v.th);
    if (v.th !== null && v.th !== '' && Number.isFinite(th)) state.th = Math.max(0, Math.min(180, Math.round(th)));
    state.sup = !!v.sup;
  }
  lesson.lock = !!v.lock;
  $('thRange').disabled = !!v.lock;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.mode && !!v.modeLock && b.dataset.mode !== v.mode; });
  lesson.answer = v.answer;
  lesson.table = v.table;
  update();
});
