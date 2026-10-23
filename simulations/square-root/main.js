'use strict';

/*
 * 平方根の大きさ（中3 A(1) 平方根）
 * 方眼の上に、面積が 2・5・8・10 などの正方形をかく（ななめの正方形）。1辺の長さが √2 など。
 * コンパスで1辺を数直線にうつすと、√2 の位置がわかる。2乗して調べて、小数のけたをしぼりこむ。
 */

const { Plane, hideable, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

// 面積 n → 1辺のベクトル (p, q)（p² + q² = n）
const SQUARES = { 1: [1, 0], 2: [1, 1], 4: [2, 0], 5: [2, 1], 8: [2, 2], 9: [3, 0], 10: [3, 1] };

const state = { n: 2, split: false, move: 0, digits: 1 };
const lesson = { answer: 'show' };

const plane = new Plane($('plane'), { xmin: -3.6, xmax: 4.6, ymin: -1, ymax: 4.4 });

const root = () => Math.sqrt(state.n);
const isSquare = () => Number.isInteger(root());

function draw() {
  plane.begin();
  const [p, q] = SQUARES[state.n];
  // 方眼の点
  for (let x = -3; x <= 4; x++) for (let y = 0; y <= 4; y++) plane.point(x, y, { r: 2.2, color: '#b9c4cf' });
  const S = [[0, 0], [p, q], [p - q, p + q], [-q, p]];
  if (state.split && q > 0) {
    plane.rect(-q, 0, p, p + q, { stroke: COLORS.soft, width: 1.5, dash: [5, 4] });
    const tris = [
      [[-q, 0], [0, 0], [-q, p]], [[0, 0], [p, 0], [p, q]],
      [[p, q], [p, p + q], [p - q, p + q]], [[p - q, p + q], [-q, p + q], [-q, p]],
    ];
    for (const t of tris) plane.poly(t, { close: true, fill: 'rgba(226,112,58,0.22)', color: COLORS.warm, width: 1.5 });
  }
  plane.poly(S, { close: true, fill: 'rgba(31,122,209,0.22)', color: COLORS.main, width: 3 });
  plane.text(`${state.n}`, (p - q) / 2, (p + q) / 2, { align: 'center', bold: true, size: 22, color: COLORS.main });

  // 数直線
  const { r } = plane;
  plane.segment(r.xmin + 0.2, 0, r.xmax - 0.2, 0, { color: COLORS.ink, width: 2 });
  for (let x = -3; x <= 4; x++) {
    plane.segment(x, -0.1, x, 0.1, { color: COLORS.ink, width: 2 });
    plane.text(fmt(x), x, 0, { dy: 16, align: 'center', size: 14, color: COLORS.ink });
  }
  // コンパスで1辺をうつす
  const L = root();
  const a0 = Math.atan2(q, p);
  const t = state.move;
  if (t > 0) {
    const a = a0 * (1 - t);
    const { ctx } = plane;
    ctx.save();
    ctx.strokeStyle = COLORS.third;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(plane.X(0), plane.Y(0), L * plane.sx, -a0, -a, false);
    ctx.stroke();
    ctx.restore();
    plane.segment(0, 0, L * Math.cos(a), L * Math.sin(a), { color: COLORS.red, width: 4 });
    if (t >= 1) {
      const show = lesson.answer === 'show';
      plane.point(L, 0, { r: 6, color: COLORS.red });
      plane.text(isSquare() ? `${L}` : `√${state.n}`, L, 0, { dy: 34, align: 'center', bold: true, size: 17, color: COLORS.red });
      if (show && !isSquare()) plane.text(`≒ ${fmt(L, 3)}`, L, 0, { dy: 54, align: 'center', bold: true, size: 13, color: COLORS.red });
    }
  } else {
    plane.segment(0, 0, p, q, { color: COLORS.red, width: 4 });
  }
}
const redraw = redrawer(draw);

// 拡大した数直線（いま調べている区間）
function drawZoom() {
  const c = $('zoom');
  const rect = c.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  c.width = Math.round(rect.width * dpr);
  c.height = Math.round(rect.height * dpr);
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, rect.width, rect.height);
  if (isSquare()) {
    ctx.fillStyle = COLORS.soft;
    ctx.font = `14px ${FONT}`;
    ctx.fillText(`${state.n} は ${root()} の2乗なので、√${state.n} ＝ ${root()}（整数）`, 8, 40);
    return;
  }
  const k = state.digits - 1;
  const step = 10 ** -k;
  const lo = Math.floor(root() / step) * step;
  const hi = lo + step;
  const L = 24, R = rect.width - 24, Y = 44;
  const X = (v) => L + ((v - lo) / (hi - lo)) * (R - L);
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(L - 10, Y); ctx.lineTo(R + 10, Y); ctx.stroke();
  ctx.font = `13px ${FONT}`;
  ctx.textAlign = 'center';
  for (let i = 0; i <= 10; i++) {
    const v = lo + (step / 10) * i;
    ctx.lineWidth = i % 5 === 0 ? 2 : 1;
    ctx.beginPath(); ctx.moveTo(X(v), Y - (i % 5 === 0 ? 8 : 5)); ctx.lineTo(X(v), Y + (i % 5 === 0 ? 8 : 5)); ctx.stroke();
    if (i === 0 || i === 10) { ctx.fillStyle = COLORS.ink; ctx.fillText(fmt(v, k + 1), X(v), Y + 24); }
  }
  if (lesson.answer === 'show') {
    const x = X(root());
    ctx.fillStyle = COLORS.red;
    ctx.beginPath(); ctx.arc(x, Y, 6, 0, Math.PI * 2); ctx.fill();
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillText(`√${state.n}`, x, Y - 14);
  }
}

function update() {
  document.querySelectorAll('#areas button').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.n) === state.n)));
  $('splitChk').checked = state.split;
  $('splitChk').disabled = SQUARES[state.n][1] === 0;
  $('moveBtn').textContent = state.move >= 1 ? 'もとにもどす' : '1辺を数直線にうつす';
  const hidden = lesson.answer !== 'show';
  const [p, q] = SQUARES[state.n];
  let html = `面積が <b>${state.n}</b> の正方形`;
  if (q > 0 && state.split) html += `<br>${p + q}×${p + q} − (${p}×${q}÷2)×4 ＝ ${state.n}`;
  html += `<br>1辺の長さ ＝ <b></b>`;
  $('readout').innerHTML = html;
  const bs = $('readout').querySelectorAll('b');
  hideable(bs[bs.length - 1], isSquare() ? `${root()}（${root()}² ＝ ${state.n}）` : `√${state.n}（2乗すると ${state.n} になる正の数）`, hidden);
  // はさみうちの表
  $('nLabel').textContent = state.n;
  const t = $('table');
  t.innerHTML = '';
  if (!isSquare()) {
    t.innerHTML = '<tr><th>小さい方</th><th></th><th>大きい方</th></tr>';
    for (let k = 0; k < state.digits; k++) {
      const step = 10 ** -k;
      const lo = Math.floor(root() / step + 1e-9) * step;
      const hi = lo + step;
      const tr = document.createElement('tr');
      const cells = [`${fmt(lo, k)}² ＝ ${fmt(lo * lo, 2 * k)}`, `&lt; ${state.n} &lt;`, `${fmt(hi, k)}² ＝ ${fmt(hi * hi, 2 * k)}`];
      cells.forEach((c, j) => {
        const td = document.createElement('td');
        td.innerHTML = c;
        if (k === state.digits - 1) td.classList.add('now');
        if (hidden && j !== 1 && k === state.digits - 1) {
          td.classList.add('hidden', 'reveal');
          td.addEventListener('click', () => td.classList.remove('hidden', 'reveal'));
        }
        tr.append(td);
      });
      t.append(tr);
    }
    const last = 10 ** -(state.digits - 1);
    const lo = Math.floor(root() / last + 1e-9) * last;
    const p2 = document.createElement('caption');
    p2.style.captionSide = 'bottom';
    p2.style.paddingTop = '6px';
    p2.innerHTML = hidden ? `√${state.n} は どの数の間？` : `${fmt(lo, state.digits - 1)} ＜ √${state.n} ＜ ${fmt(lo + last, state.digits - 1)}`;
    t.append(p2);
  }
  $('digitBtn').disabled = isSquare() || state.digits >= 4;
  $('digitReset').disabled = isSquare();
  drawZoom();
  redraw();
}

// ---------- 操作 ----------

for (const n of Object.keys(SQUARES)) {
  const b = document.createElement('button');
  b.className = 'btn';
  b.type = 'button';
  b.dataset.n = n;
  b.textContent = n;
  b.addEventListener('click', () => { state.n = Number(n); state.move = 0; state.digits = 1; update(); });
  $('areas').append(b);
}
$('splitChk').addEventListener('change', (e) => { state.split = e.target.checked; update(); });
$('digitBtn').addEventListener('click', () => { state.digits = Math.min(4, state.digits + 1); update(); });
$('digitReset').addEventListener('click', () => { state.digits = 1; update(); });
$('moveBtn').addEventListener('click', () => {
  const from = state.move >= 1 ? 1 : 0, to = 1 - from;
  const start = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - start) / 1200);
    state.move = from + (to - from) * k;
    redraw();
    if (k < 1) requestAnimationFrame(step);
    else update();
  };
  requestAnimationFrame(step);
});

new ResizeObserver(() => { redraw(); drawZoom(); }).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('square-root', (v, { entered }) => {
  if (entered) {
    if (v.n && SQUARES[v.n]) state.n = Number(v.n);
    state.move = v.moved ? 1 : 0;
    state.split = !!v.split;
    state.digits = 1;
  }
  document.querySelectorAll('#areas button').forEach((b) => { b.disabled = !!v.lock && Number(b.dataset.n) !== state.n; });
  lesson.answer = v.answer;
  update();
});
