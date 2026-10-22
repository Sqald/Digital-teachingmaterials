'use strict';

/*
 * 正の数・負の数の加法と減法（中1 A(1)）
 * 数直線の上で、たす数は「その数の向きに進む」、ひく数は「その数と反対の向きに進む」。
 * だから、ひき算は ひく数の符号を変えたたし算になおせる：a − (−b) ＝ a ＋ (＋b)。
 */

const { Plane, hideable, COLORS, FONT, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const state = { a: 3, op: 'sub', b: -5, rewrite: true, t: 2 }; // t：矢印のかけた本数（0〜2）
const lesson = { answer: 'show' };

const plane = new Plane($('plane'), { equal: false, xmin: -16.5, xmax: 16.5, ymin: -1.6, ymax: 3.2, pad: { l: 10, r: 10, t: 10, b: 10 } });

const signed = (v) => (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : '0');
const step2 = () => (state.op === 'add' ? state.b : -state.b);
const answer = () => state.a + step2();

function draw() {
  plane.begin();
  const { ctx } = plane;
  // 数直線
  plane.vector(-16.2, 0, 16.3, 0, { color: COLORS.ink, width: 2, head: 12 });
  ctx.save();
  ctx.font = `13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const every = plane.sx > 30 ? 1 : 2; // せまい画面では1つおきに数をかく
  for (let x = -16; x <= 16; x++) {
    const big = x % 5 === 0;
    plane.segment(x, -0.12 * (big ? 2 : 1), x, 0.12 * (big ? 2 : 1), { color: COLORS.ink, width: big ? 2 : 1 });
    if (big || x % every === 0) {
      ctx.fillStyle = x === 0 ? COLORS.ink : COLORS.soft;
      ctx.font = `${x === 0 ? '700 ' : ''}${big ? 14 : 12}px ${FONT}`;
      ctx.fillText(String(x).replace('-', '−'), plane.X(x), plane.Y(-0.35));
    }
  }
  ctx.restore();
  plane.text('負の方向', -14, -1.2, { color: COLORS.soft, size: 12, align: 'center' });
  plane.text('正の方向', 14, -1.2, { color: COLORS.soft, size: 12, align: 'center' });

  const a = state.a;
  const p1 = Math.min(1, state.t);
  const p2 = Math.max(0, Math.min(1, state.t - 1));
  if (p1 > 0 && a !== 0) {
    plane.vector(0, 1, a * p1, 1, { color: COLORS.main, width: 5, head: 14 });
    plane.text(signed(a), (a * p1) / 2, 1, { dy: -16, align: 'center', bold: true, color: COLORS.main, size: 16 });
  }
  plane.segment(a, 0, a, 1, { color: COLORS.main, width: 1, dash: [3, 3] });
  const d = step2();
  if (p2 > 0 && d !== 0) {
    plane.vector(a, 2.1, a + d * p2, 2.1, { color: COLORS.warm, width: 5, head: 14 });
    const label = state.op === 'add' ? `${signed(state.b)} をたす` : `${signed(state.b)} をひく`;
    plane.text(label, a + (d * p2) / 2, 2.1, { dy: -16, align: 'center', bold: true, color: COLORS.warm, size: 15 });
  }
  if (state.t >= 2 && lesson.answer === 'show') {
    const r = answer();
    plane.segment(r, 0, r, 2.1, { color: COLORS.red, width: 1.5, dash: [4, 3] });
    plane.point(r, 0, { r: 8, color: COLORS.red, label: signed(r), dy: 24, dx: 0, align: 'center' });
  }
}
const redraw = redrawer(draw);

function par(v) {
  return `(${signed(v)})`;
}

function update() {
  const { a, b, op } = state;
  document.querySelectorAll('#opSeg button').forEach((x) => x.classList.toggle('active', x.dataset.op === op));
  $('aRange').value = a;
  $('aVal').textContent = signed(a);
  $('bRange').value = b;
  $('bVal').textContent = signed(b);
  $('rewriteChk').checked = state.rewrite;
  const hidden = lesson.answer !== 'show';
  $('formula').innerHTML = `${par(a)} <span class="op">${op === 'add' ? '＋' : '−'}</span> ${par(b)} ＝ <b></b>`;
  hideable($('formula').querySelector('b'), signed(answer()), hidden);
  $('rewrite').hidden = !(state.rewrite && op === 'sub');
  $('rewrite').innerHTML = `<span class="rewrite">ひく数の符号を変えてたし算に：</span> ${par(a)} ＋ ${par(-b)}`;
  $('hint').textContent = op === 'add'
    ? (b >= 0 ? '正の数をたすと、正の方向（右）に進みます。' : '負の数をたすと、負の方向（左）に進みます。')
    : (b >= 0 ? '正の数をひくと、負の方向（左）に進みます。' : '負の数をひくと、正の方向（右）に進みます。ひく数と反対の向きです。');
  redraw();
}

function play() {
  const start = performance.now();
  const step = (now) => {
    state.t = Math.min(2, (now - start) / 900);
    redraw();
    if (state.t < 2) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ---------- 操作 ----------

$('aRange').addEventListener('input', (e) => { state.a = Number(e.target.value); state.t = startT; update(); });
$('bRange').addEventListener('input', (e) => { state.b = Number(e.target.value); state.t = startT; update(); });
document.querySelectorAll('#opSeg button').forEach((x) => x.addEventListener('click', () => { state.op = x.dataset.op; state.t = startT; update(); }));
$('rewriteChk').addEventListener('change', (e) => { state.rewrite = e.target.checked; update(); });
$('playBtn').addEventListener('click', play);

let startT = 2;
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('number-line', (v, { entered }) => {
  const num = (x) => (x === null || x === '' ? NaN : Number(x));
  startT = v.process === 'play' ? 0 : 2;
  if (entered) {
    if (Number.isFinite(num(v.a))) state.a = Math.max(-8, Math.min(8, Math.round(num(v.a))));
    if (Number.isFinite(num(v.b))) state.b = Math.max(-8, Math.min(8, Math.round(num(v.b))));
    if (v.op) state.op = v.op;
    state.rewrite = !!v.rewrite;
    state.t = startT;
  }
  $('aRange').disabled = !!v.lock;
  $('bRange').disabled = !!v.lock;
  document.querySelectorAll('#opSeg button').forEach((x) => { x.disabled = !!v.lock && x.dataset.op !== state.op; });
  lesson.answer = v.answer;
  update();
});
