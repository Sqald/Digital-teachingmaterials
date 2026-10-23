'use strict';

/*
 * 波の干渉（物理 (2) 波の干渉／光の干渉）
 * 2つの波源 S₁・S₂ から同じ位相で出た波は、経路差 |S₁P − S₂P| ＝ mλ の点で強め合い、(m ＋ ½)λ の点で弱め合う。
 * 強め合う点・弱め合う点をつなぐと、S₁・S₂ を焦点とする双曲線になる。
 * ヤングの実験：スリットの間かく d、スクリーンまでの距離 L のとき、明線の間かく Δx ＝ Lλ/d。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const RANGE = { ripple: { lam: [1, 4, 0.5, 'cm'], d: [2, 8, 0.5, 'cm'] }, young: { lam: [400, 700, 10, 'nm'], d: [0.1, 1, 0.05, 'mm'] } };

const state = { mode: 'ripple', lam: 2, d: 5, L: 1, ylam: 600, yd: 0.5, t: 0, playing: true, lines: false, P: { x: 4, y: 8 } };
const lesson = { answer: 'show' };
const plane = new Plane($('plane'), { xmin: -10, xmax: 10, ymin: -2, ymax: 12, xLabel: '', yLabel: '' });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const off = document.createElement('canvas');

function wlColor(nm, a = 1) {
  // 波長〔nm〕からだいたいの色
  let r = 0, g = 0, b = 0;
  if (nm < 440) { r = (440 - nm) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = (510 - nm) / 20; } else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = (645 - nm) / 65; } else r = 1;
  return [r, g, b].map((x) => Math.round(255 * Math.min(1, x))).concat(a);
}

function drawRipple() {
  plane.setView({ xmin: -10, xmax: 10, ymin: -2, ymax: 12 });
  plane.begin();
  const { ctx } = plane;
  const c = state.d / 2, lam = state.lam, t = state.t;
  // 波の模様（小さい画像に計算して引きのばす）
  const W = 220, H = 150;
  off.width = W; off.height = H;
  const octx = off.getContext('2d'), img = octx.createImageData(W, H);
  const x0 = plane.r.xmin, x1 = plane.r.xmax, y0 = plane.r.ymin, y1 = plane.r.ymax;
  for (let j = 0; j < H; j++) {
    const y = y1 - ((j + 0.5) / H) * (y1 - y0);
    for (let i = 0; i < W; i++) {
      const x = x0 + ((i + 0.5) / W) * (x1 - x0);
      const r1 = Math.hypot(x + c, y), r2 = Math.hypot(x - c, y);
      const s = Math.sin(2 * Math.PI * (t - r1 / lam)) + Math.sin(2 * Math.PI * (t - r2 / lam));
      const v = s / 2; // −1〜1
      const k = (j * W + i) * 4;
      img.data[k] = Math.round(120 + 120 * v);
      img.data[k + 1] = Math.round(170 + 80 * v);
      img.data[k + 2] = Math.round(230 + 25 * v);
      img.data[k + 3] = 255;
    }
  }
  octx.putImageData(img, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(off, plane.X(x0), plane.Y(y1), plane.X(x1) - plane.X(x0), plane.Y(y0) - plane.Y(y1));
  ctx.restore();
  // 強め合う線（赤）・弱め合う線（青の点線）：S₁・S₂ を焦点とする双曲線
  if (state.lines && lesson.answer === 'show') {
    for (let m = 0; m * lam / 2 < c + 1e-9; m += 0.5) {
      const a = (m * lam) / 2, strong = Number.isInteger(m);
      const opt = { color: strong ? COLORS.red : '#1f2933', width: strong ? 2.5 : 1.8, dash: strong ? null : [6, 5] };
      if (a < 1e-9) { plane.segment(0, 0, 0, y1, opt); continue; }
      if (a >= c - 1e-9) continue;
      const b = Math.sqrt(c * c - a * a);
      for (const sx of [1, -1]) {
        const pts = [];
        for (let u = 0; u <= 3.2; u += 0.04) pts.push([sx * a * Math.cosh(u), b * Math.sinh(u)]);
        plane.poly(pts, { ...opt, clip: true });
      }
    }
  }
  sketch.draw();
  for (const [x, n] of [[-c, 'S₁'], [c, 'S₂']]) { plane.point(x, 0, { r: 6, color: COLORS.ink }); plane.text(n, x, 0, { dy: 16, align: 'center', size: 14, bold: true }); }
  // 点 P
  const P = state.P;
  plane.segment(-c, 0, P.x, P.y, { color: 'rgba(31,41,51,0.6)', width: 1.5 });
  plane.segment(c, 0, P.x, P.y, { color: 'rgba(31,41,51,0.6)', width: 1.5 });
  plane.point(P.x, P.y, { r: 6, color: COLORS.warm, label: 'P' });
}

function drawYoung() {
  plane.setView({ xmin: 0, xmax: 16, ymin: -5, ymax: 5 });
  plane.begin();
  const lamM = state.ylam * 1e-9, d = state.yd * 1e-3, L = state.L;
  const dx = (L * lamM) / d * 1000; // mm
  const col = wlColor(state.ylam);
  const ymm = 10; // スクリーンの表示範囲 ±10 mm
  // 光源と複スリット（図は大きさを変えてかく）
  plane.rect(0.4, -0.6, 1.4, 0.6, { fill: `rgb(${col[0]},${col[1]},${col[2]})`, stroke: COLORS.ink, width: 1 });
  plane.text('光源', 0.9, -0.6, { dy: 12, align: 'center', size: 12 });
  const sx = 3, half = 0.4 + state.yd * 1.2;
  plane.rect(sx - 0.1, -4.5, sx + 0.1, 4.5, { fill: COLORS.ink });
  for (const y of [-half, half]) plane.rect(sx - 0.12, y - 0.12, sx + 0.12, y + 0.12, { fill: '#fff' });
  plane.text(`d ＝ ${fmt(state.yd, 2)} mm`, sx, half, { dx: 8, dy: -14, size: 12, bold: true });
  const scrX = 4.5 + L * 4.5;
  for (const y of [-half, half]) for (const yy of [-3, -1.5, 0, 1.5, 3]) plane.segment(sx, y, scrX, yy, { color: `rgba(${col[0]},${col[1]},${col[2]},0.18)`, width: 1 });
  plane.segment(sx, -4.8, scrX, -4.8, { color: COLORS.soft, width: 1 });
  plane.text(`L ＝ ${fmt(L, 1)} m`, (sx + scrX) / 2, -4.8, { dy: -10, align: 'center', size: 12 });
  // スクリーン上のしま
  const { ctx } = plane;
  for (let i = 0; i < 300; i++) {
    const ym = -ymm + (2 * ymm * i) / 300, I = Math.cos((Math.PI * ym) / dx) ** 2;
    const y = (ym / ymm) * 4.5;
    ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${I.toFixed(3)})`;
    const top = plane.Y(y + 9 / 300);
    ctx.fillRect(plane.X(scrX), top, plane.X(scrX + 0.5) - plane.X(scrX), Math.max(1, plane.Y(y) - top + 0.5));
  }
  plane.rect(scrX, -4.5, scrX + 0.5, 4.5, { stroke: COLORS.ink, width: 1.5 });
  // 明るさのグラフ
  const gx = scrX + 1;
  const pts = [];
  for (let i = 0; i <= 300; i++) { const ym = -ymm + (2 * ymm * i) / 300; pts.push([gx + 2.2 * Math.cos((Math.PI * ym) / dx) ** 2, (ym / ymm) * 4.5]); }
  plane.segment(gx, -4.5, gx, 4.5, { color: COLORS.soft, width: 1 });
  plane.poly(pts, { color: COLORS.ink, width: 1.8 });
  plane.text('明るさ', gx + 1.1, 4.5, { dy: 10, align: 'center', size: 11, color: COLORS.soft });
  if (lesson.answer === 'show' && dx < ymm) {
    const y0 = 0, y1 = (dx / ymm) * 4.5;
    plane.segment(scrX - 0.4, y0, scrX - 0.4, y1, { color: COLORS.red, width: 2.5 });
    plane.text('Δx', scrX - 0.5, y1 / 2, { dx: -6, align: 'right', size: 13, bold: true, color: COLORS.red });
  }
  plane.text('スクリーン（±10 mm を拡大）', scrX + 0.25, -4.5, { dy: 12, align: 'center', size: 11, color: COLORS.soft });
}

function draw() { if (state.mode === 'ripple') drawRipple(); else drawYoung(); }
const redraw = redrawer(draw);

function update() {
  const s = state, rip = s.mode === 'ripple', R = RANGE[s.mode], hidden = lesson.answer !== 'show';
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.m === s.mode));
  const lamV = rip ? s.lam : s.ylam, dV = rip ? s.d : s.yd;
  for (const [id, val, r] of [['lam', lamV, R.lam], ['d', dV, R.d]]) {
    const el = $(`${id}Range`);
    el.min = r[0]; el.max = r[1]; el.step = r[2]; el.value = val; el.disabled = !!lesson.lock;
    $(`${id}Val`).textContent = `${fmt(val, 2)} ${r[3]}`;
  }
  $('LRow').hidden = rip;
  $('LRange').value = s.L; $('LRange').disabled = !!lesson.lock; $('LVal').textContent = `${fmt(s.L, 1)} m`;
  $('rippleCtl').hidden = !rip;
  $('linesChk').checked = s.lines;
  $('playBtn').textContent = s.playing ? '❚❚ 止める' : '▶ 動かす';
  $('note').textContent = rip ? '図をおすと点 P を動かせます。明るい（白い）ところが山、暗いところが谷。' : '';
  if (rip) {
    const c = s.d / 2, r1 = Math.hypot(s.P.x + c, s.P.y), r2 = Math.hypot(s.P.x - c, s.P.y), m = Math.abs(r1 - r2) / s.lam;
    const near = (x) => Math.abs(x - Math.round(x)) < 0.08;
    $('readout').innerHTML = `S₁P ＝ ${fmt(r1, 2)} cm、S₂P ＝ ${fmt(r2, 2)} cm<br>経路差 |S₁P − S₂P| ＝ ${fmt(Math.abs(r1 - r2), 2)} cm ＝ <b></b><br>P は：<b></b>`;
    const bs = $('readout').querySelectorAll('b');
    hideable(bs[0], `${fmt(m, 2)} λ`, hidden);
    hideable(bs[1], near(m) ? `強め合う（経路差 ＝ ${Math.round(m)}λ）` : near(m - 0.5) ? `弱め合う（経路差 ＝ ${Math.round(m - 0.5)}.5λ）` : 'その中間', hidden);
    $('hint').textContent = '2つの波源から同じ波を出す。いつも大きくゆれている所と、ほとんどゆれない所はどこ？';
  } else {
    const dx = ((s.L * s.ylam * 1e-9) / (s.yd * 1e-3)) * 1000;
    $('readout').innerHTML = `明線の間かく Δx ＝ Lλ/d ＝ <b></b>`;
    hideable($('readout').querySelector('b'), `${fmt(s.L, 1)} × ${s.ylam}×10⁻⁹ ÷ ${fmt(s.yd, 2)}×10⁻³ ＝ ${fmt(dx, 2)} mm`, hidden);
    $('hint').textContent = '波長（色）・スリットの間かく・スクリーンまでの距離を変えると、しまの間かくはどう変わる？';
  }
  redraw();
}

// ---------- 操作 ----------
let last = performance.now();
function tick(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  if (state.playing && state.mode === 'ripple') { state.t += dt * 0.8; draw(); }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
$('playBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
$('linesChk').addEventListener('change', (e) => { state.lines = e.target.checked; update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
$('lamRange').addEventListener('input', (e) => { state[state.mode === 'ripple' ? 'lam' : 'ylam'] = Number(e.target.value); update(); });
$('dRange').addEventListener('input', (e) => { state[state.mode === 'ripple' ? 'd' : 'yd'] = Number(e.target.value); update(); });
$('LRange').addEventListener('input', (e) => { state.L = Number(e.target.value); update(); });
$('plane').addEventListener('pointerdown', (e) => {
  if (sketch.enabled || state.mode !== 'ripple') return;
  const p = plane.eventPos(e);
  if (p.y > 0.3) { state.P = { x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 }; update(); }
});
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('interference', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    for (const [k, key] of [['lam', 'lam'], ['d', 'd'], ['ylam', 'ylam'], ['yd', 'yd'], ['L', 'L']]) {
      const x = Number(v[key]);
      if (v[key] !== null && v[key] !== '' && v[key] !== undefined && Number.isFinite(x)) state[k] = x;
    }
    state.lines = !!v.lines;
    state.playing = true;
    if (v.predict !== 'on') sketch.clear();
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.modeLock && b.dataset.m !== state.mode; });
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
