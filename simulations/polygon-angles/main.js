'use strict';

/*
 * 多角形の内角の和・外角の和（中2 B(1) 図形の調べ方）
 * n 角形は、1つの頂点から対角線をひくと (n−2) 個の三角形に分けられるので、内角の和は 180°×(n−2)。
 * 外角を1か所に集めるとちょうど1回転するので、外角の和は n に関係なく 360°。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const TRI_COLORS = ['rgba(31,122,209,0.22)', 'rgba(35,136,91,0.22)', 'rgba(226,112,58,0.22)', 'rgba(138,79,209,0.22)'];
const EXT_COLORS = ['#1f7ad1', '#23885b', '#e2703a', '#8a4fd1', '#d0402b', '#c98b3a', '#3d8fa8', '#7a5c3a', '#b84d8a', '#5b6672'];

const state = { n: 5, view: 'interior', V: [], angles: false, collect: 0 };
const lesson = { sum: 'show', table: 'show' };

const plane = new Plane($('plane'), { xmin: -6, xmax: 6, ymin: -5, ymax: 5 });

function regular() {
  state.V = Array.from({ length: state.n }, (_, i) => {
    const a = Math.PI / 2 + (2 * Math.PI * i) / state.n + (state.n % 2 ? 0 : Math.PI / state.n);
    return { x: 3.4 * Math.cos(a), y: 3.4 * Math.sin(a) - 0.3 };
  });
  state.collect = 0;
}

function shake() {
  regular();
  state.V = state.V.map((p) => {
    const k = 0.7 + Math.random() * 0.45;
    return { x: p.x * k + (Math.random() - 0.5) * 0.6, y: p.y * k + (Math.random() - 0.5) * 0.6 };
  });
  if (!convex()) regular();
}

function cross(o, a, b) {
  return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
}
function convex() {
  const V = state.V;
  const s = V.map((_, i) => Math.sign(cross(V[i], V[(i + 1) % V.length], V[(i + 2) % V.length])));
  return s.every((x) => x === s[0] && x !== 0);
}

const ang = (c, p) => Math.atan2(p.y - c.y, p.x - c.x);
function interiorAngle(i) {
  const V = state.V, n = V.length;
  const a = V[(i - 1 + n) % n], b = V[i], c = V[(i + 1) % n];
  let d = ang(b, a) - ang(b, c);
  while (d < 0) d += 2 * Math.PI;
  while (d > 2 * Math.PI) d -= 2 * Math.PI;
  return d > Math.PI ? 2 * Math.PI - d : d;
}

function wedge(c, a1, sweep, r, fill, stroke) {
  const { ctx } = plane;
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(plane.X(c.x), plane.Y(c.y));
  ctx.arc(plane.X(c.x), plane.Y(c.y), r, -a1, -(a1 + sweep), sweep > 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function draw() {
  plane.begin();
  const V = state.V, n = V.length;
  const ccw = cross(V[0], V[1], V[2]) > 0 ? 1 : -1;
  if (state.view === 'interior') {
    // 1つの頂点から対角線で三角形に分ける
    for (let i = 1; i < n - 1; i++) {
      plane.poly([[V[0].x, V[0].y], [V[i].x, V[i].y], [V[i + 1].x, V[i + 1].y]], { close: true, fill: TRI_COLORS[(i - 1) % TRI_COLORS.length] });
    }
    for (let i = 2; i < n - 1; i++) plane.segment(V[0].x, V[0].y, V[i].x, V[i].y, { color: COLORS.soft, width: 1.8, dash: [6, 5] });
    plane.poly(V.map((p) => [p.x, p.y]), { close: true, color: COLORS.ink, width: 3 });
    for (let i = 1; i < n - 1; i++) {
      const g = { x: (V[0].x + V[i].x + V[i + 1].x) / 3, y: (V[0].y + V[i].y + V[i + 1].y) / 3 };
      plane.text(`${i}`, g.x, g.y, { align: 'center', bold: true, size: 18, color: COLORS.soft });
    }
    if (state.angles) V.forEach((p, i) => {
      const deg = (interiorAngle(i) * 180) / Math.PI;
      // 角の二等分線の向き（内側）に数値をかく
      const u = (q) => { const dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy); return { x: dx / l, y: dy / l }; };
      const a = u(V[(i - 1 + n) % n]), b = u(V[(i + 1) % n]);
      const mid = Math.atan2(a.y + b.y, a.x + b.x);
      plane.text(`${fmt(deg, 0)}°`, p.x, p.y, { dx: Math.cos(mid) * 32, dy: -Math.sin(mid) * 32, align: 'center', size: 13, bold: true, color: COLORS.main });
    });
  } else {
    plane.poly(V.map((p) => [p.x, p.y]), { close: true, color: COLORS.ink, width: 3, fill: 'rgba(31,122,209,0.06)' });
    const C = { x: 0, y: -0.3 };
    const t = state.collect;
    V.forEach((p, i) => {
      const prev = V[(i - 1 + n) % n];
      // 辺をのばした線
      const d = { x: p.x - prev.x, y: p.y - prev.y };
      const L = Math.hypot(d.x, d.y);
      plane.segment(p.x, p.y, p.x + (d.x / L) * 2, p.y + (d.y / L) * 2, { color: COLORS.soft, width: 1.5, dash: [5, 4] });
      const a1 = Math.atan2(d.y, d.x);
      const ext = Math.PI - interiorAngle(i);
      const at = { x: p.x + (C.x - p.x) * t, y: p.y + (C.y - p.y) * t };
      wedge(at, a1, ccw * ext, 30 + t * 40, `${EXT_COLORS[i % EXT_COLORS.length]}55`, EXT_COLORS[i % EXT_COLORS.length]);
      if (state.angles && t === 0) {
        const m = a1 + (ccw * ext) / 2;
        plane.text(`${fmt((ext * 180) / Math.PI, 0)}°`, p.x, p.y, { dx: Math.cos(m) * 46, dy: -Math.sin(m) * 46, align: 'center', size: 13, bold: true, color: EXT_COLORS[i % EXT_COLORS.length] });
      }
    });
    if (t === 1) plane.text('ちょうど1回転', C.x, C.y, { dy: -86, align: 'center', bold: true, color: COLORS.ink });
  }
  V.forEach((p) => plane.point(p.x, p.y, { r: 6, color: COLORS.ink, halo: 'rgba(31,41,51,0.12)' }));
}
const redraw = redrawer(draw);

function update() {
  const n = state.n;
  document.querySelectorAll('#viewSeg button').forEach((b) => b.classList.toggle('active', b.dataset.view === state.view));
  $('nRange').value = n;
  $('nVal').textContent = `${n}`;
  $('collectBtn').hidden = state.view !== 'exterior';
  $('anglesChk').checked = state.angles;
  const hidden = lesson.sum !== 'show';
  const name = `${n === 3 ? '三' : n === 4 ? '四' : n === 5 ? '五' : n === 6 ? '六' : n === 7 ? '七' : n === 8 ? '八' : n === 9 ? '九' : '十'}角形`;
  if (state.view === 'interior') {
    $('readout').innerHTML = `${name}：三角形 <b>${n - 2}</b> 個に分けられる<br>内角の和 ＝ 180° × <b></b> ＝ <b></b>`;
    const bs = $('readout').querySelectorAll('b');
    hideable(bs[1], `${n - 2}`, hidden);
    hideable(bs[2], `${180 * (n - 2)}°`, hidden);
    $('hint').textContent = '1つの頂点から対角線をひくと、三角形はいくつできるかな？';
  } else {
    $('readout').innerHTML = `${name}の外角の和 ＝ <b></b>`;
    hideable($('readout').querySelector('b'), '360°', hidden);
    $('hint').textContent = '1つの頂点の内角と外角の和は 180°。外角を集めるとどうなるかな？';
  }
  if (!convex()) $('hint').textContent = 'へこんだ形になっています。へこみのない多角形にもどしてね。';
  // 表
  $('tableBox').hidden = lesson.table === 'hide';
  const t = $('table');
  t.innerHTML = '<tr><th>頂点の数</th><th>三角形の数</th><th>内角の和</th><th>外角の和</th></tr>';
  for (let k = 3; k <= 10; k++) {
    const tr = document.createElement('tr');
    const cells = [k, k - 2, `${180 * (k - 2)}°`, '360°'];
    cells.forEach((c, j) => {
      const td = document.createElement('td');
      td.textContent = c;
      if (lesson.table === 'hideY' && j >= 1) {
        td.classList.add('hidden', 'reveal');
        td.addEventListener('click', () => td.classList.remove('hidden', 'reveal'));
      }
      if (k === n) td.classList.add('now');
      tr.append(td);
    });
    t.append(tr);
  }
  $('tableNote').textContent = lesson.table === 'hideY' ? '（押すと開きます）' : '';
  redraw();
}

// ---------- 操作 ----------

document.querySelectorAll('#viewSeg button').forEach((b) => b.addEventListener('click', () => { state.view = b.dataset.view; state.collect = 0; update(); }));
$('nRange').addEventListener('input', (e) => { state.n = Number(e.target.value); regular(); update(); });
$('shakeBtn').addEventListener('click', () => { shake(); update(); });
$('regularBtn').addEventListener('click', () => { regular(); update(); });
$('anglesChk').addEventListener('change', (e) => { state.angles = e.target.checked; update(); });
$('collectBtn').addEventListener('click', () => {
  const from = state.collect >= 1 ? 1 : 0;
  const to = 1 - from;
  const start = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - start) / 1400);
    state.collect = from + (to - from) * k;
    redraw();
    if (k < 1) requestAnimationFrame(step);
    else update();
  };
  requestAnimationFrame(step);
});

draggable(plane, Array.from({ length: 10 }, (_, i) => ({
  get: () => state.V[i] || { x: 1e9, y: 1e9 },
  set: (x, y) => { if (state.V[i]) { state.V[i] = { x, y }; state.collect = 0; } },
  enabled: () => i < state.V.length,
})), () => update());

regular();
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('polygon-angles', (v, { entered }) => {
  if (entered) {
    const n = v.n === null || v.n === '' ? NaN : Number(v.n);
    if (Number.isFinite(n)) { state.n = Math.max(3, Math.min(10, Math.round(n))); regular(); }
    if (v.view) state.view = v.view;
    state.angles = !!v.angles;
    state.collect = 0;
  }
  $('nRange').disabled = !!v.nLock;
  document.querySelectorAll('#viewSeg button').forEach((b) => { b.disabled = !!v.view && !!v.viewLock && b.dataset.view !== v.view; });
  lesson.sum = v.sum;
  lesson.table = v.table;
  update();
});
