'use strict';

/*
 * 電磁誘導とレンツの法則・交流（物理 (3) 電磁誘導）
 * コイルをつらぬく磁束 Φ が変化すると、誘導起電力 V ＝ −N ΔΦ/Δt が生じる（ファラデーの法則）。
 * 誘導電流は、磁束の変化をさまたげる向きに流れる（レンツの法則）。
 * 磁場中を速さ v で動く長さ l の導体棒：V ＝ vBl。流れる電流は磁場から力を受け、その力は運動をさまたげる向き。
 * 発電機：磁場中でコイルを回すと Φ ＝ BS cos ωt、V ＝ BSω sin ωt（交流）。
 * 図の値は目安の単位。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const TW = 6;

const SL = {
  magnet: [],
  rod: [['v', -3, 3, 0.5, 'v', '棒の速さ（右向きを正）', 'm/s'], ['B', 0.2, 1, 0.1, 'B', '磁束密度', 'T'], ['l', 0.5, 1.5, 0.25, 'l', '棒の長さ（レールの間かく）', 'm']],
  gen: [['f', 0.2, 1, 0.1, 'f', '1 秒あたりの回転数', '回/s'], ['B', 0.2, 1, 0.1, 'B', '磁束密度', 'T']],
};
const state = { mode: 'magnet', x: 7, pole: 'N', bdir: 'in', v: 1, B: 0.5, l: 1, f: 0.5, R: 2, t: 0, playing: false, hist: [], xr: -3, th: 0, lastPhi: null };
const lesson = { answer: 'show', graph: 'show' };
const scene = new Plane($('scene'), { xmin: -7, xmax: 11, ymin: -4, ymax: 5, xLabel: '', yLabel: '', pad: { l: 0, r: 0, t: 0, b: 0 } });
const graph = new Plane($('graph'), { equal: false, xmin: 0, xmax: TW, ymin: -1.2, ymax: 1.2, xStep: 1, yStep: 0.5, xLabel: 't〔s〕', yLabel: '', pad: { l: 30, r: 10, t: 12, b: 22 } });
const sketch = new Sketch(graph, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

// 磁石とコイル：コイル（x ＝ 0）をつらぬく左向きの磁束（N を向けると ＋）
const phiMag = (x) => (state.pole === 'N' ? 1 : -1) / (1 + ((x - 0.9) / 1.6) ** 2) ** 1.5;
// dPhi：磁束の変化の割合（なめらかにしたもの）。誘導起電力は −dPhi
let dPhi = 0;

function drawMagnet() {
  scene.setView({ xmin: -7, xmax: 11, ymin: -4, ymax: 5 });
  scene.begin();
  const show = lesson.answer === 'show';
  // コイル
  for (let i = 0; i < 9; i++) {
    const x = -1 + i * 0.25;
    scene.segment(x, -1.3, x + 0.12, 1.3, { color: '#b5651d', width: 3 });
  }
  scene.rect(-1.1, -1.3, 1.1, 1.3, { stroke: '#8a4b14', width: 1.5 });
  // 検流計
  scene.poly([[-1, -1.3], [-1, -3], [-0.6, -3]], { color: COLORS.ink, width: 2 });
  scene.poly([[1, -1.3], [1, -3], [0.6, -3]], { color: COLORS.ink, width: 2 });
  scene.circle(0, -3, 0.6, { fill: '#fff', color: COLORS.ink, width: 2 });
  const ang = Math.max(-1.2, Math.min(1.2, -dPhi * 0.5));
  scene.segment(0, -3.3, 0 + 0.55 * Math.sin(ang), -3.3 + 0.55 * Math.cos(ang), { color: COLORS.red, width: 2.5 });
  scene.text('検流計', 0, -3.6, { dy: 6, align: 'center', size: 11, color: COLORS.soft });
  // 磁石
  const x = state.x, nearN = state.pole === 'N';
  scene.rect(x, -0.6, x + 1.6, 0.6, { fill: nearN ? COLORS.red : COLORS.main, stroke: COLORS.ink, width: 1.5 });
  scene.rect(x + 1.6, -0.6, x + 3.2, 0.6, { fill: nearN ? COLORS.main : COLORS.red, stroke: COLORS.ink, width: 1.5 });
  scene.text(nearN ? 'N' : 'S', x + 0.8, 0, { align: 'center', size: 16, bold: true, color: '#fff', bg: false });
  scene.text(nearN ? 'S' : 'N', x + 2.4, 0, { align: 'center', size: 16, bold: true, color: '#fff', bg: false });
  // 誘導電流（コイルの手前の線で、上向き・下向き）
  if (show && Math.abs(dPhi) > 0.03) {
    // 誘導電流のつくる磁場の向き（右向き ＝ ＋）。左向きの磁束が増えるとき右向き
    const bdir = dPhi > 0 ? 1 : -1;
    for (let i = 0; i < 3; i++) {
      const xx = -0.6 + i * 0.6, y1 = bdir > 0 ? 0.9 : -0.9;
      scene.vector(xx, y1, xx, -y1, { color: COLORS.warm, width: 3 });
    }
    scene.text(`コイルの右はし：${bdir > 0 ? 'N' : 'S'} 極`, 0, 1.3, { dy: -16, align: 'center', size: 14, bold: true, color: COLORS.warm });
    scene.vector(bdir > 0 ? -2.2 : 2.2, 2.4, bdir > 0 ? 2.2 : -2.2, 2.4, { color: COLORS.third, width: 2.5 });
    scene.text('誘導電流のつくる磁場', 0, 2.4, { dy: -12, align: 'center', size: 12, color: COLORS.third });
  }
}

function drawRod() {
  scene.setView({ xmin: -7, xmax: 7, ymin: -3.2, ymax: 3.6 });
  scene.begin();
  const hl = state.l * 1.4, show = lesson.answer === 'show';
  // 磁場の記号
  for (let x = -6; x <= 6; x += 1) for (let y = -2.6; y <= 2.6; y += 1) {
    if (state.bdir === 'in') scene.text('×', x, y, { align: 'center', size: 14, color: 'rgba(91,102,114,0.5)', bg: false });
    else scene.circle(x, y, 2.5, { px: true, fill: 'rgba(91,102,114,0.5)' });
  }
  scene.segment(-6, hl, 6.5, hl, { color: COLORS.ink, width: 3 });
  scene.segment(-6, -hl, 6.5, -hl, { color: COLORS.ink, width: 3 });
  scene.rect(-6.3, -0.5, -5.7, 0.5, { fill: '#fff', stroke: COLORS.ink, width: 2 });
  scene.segment(-6, hl, -6, 0.5, { color: COLORS.ink, width: 3 });
  scene.segment(-6, -hl, -6, -0.5, { color: COLORS.ink, width: 3 });
  scene.text('R', -6, 0, { dx: -14, size: 13, bold: true });
  const xr = state.xr;
  scene.rect(xr - 0.12, -hl - 0.2, xr + 0.12, hl + 0.2, { fill: '#c8814a', stroke: COLORS.ink, width: 1.5 });
  if (state.v !== 0) scene.vector(xr, hl + 0.7, xr + state.v * 0.6, hl + 0.7, { color: COLORS.second, width: 3 });
  scene.text('v', xr + state.v * 0.6, hl + 0.7, { dx: 6, size: 13, bold: true, color: COLORS.second });
  // 誘導電流：B が裏向き・右へ動くと、棒の中を上向き（q v × B）
  const s = Math.sign(state.v) * (state.bdir === 'in' ? 1 : -1);
  if (show && s !== 0) {
    scene.vector(xr + 0.4, -s * 0.8, xr + 0.4, s * 0.8, { color: COLORS.warm, width: 3 });
    scene.vector((xr - 6) / 2 + 0.6 * s, s * hl, (xr - 6) / 2 - 0.6 * s, s * hl, { color: COLORS.warm, width: 3 });
    scene.text('誘導電流', xr + 0.5, 0, { dx: 6, size: 12, bold: true, color: COLORS.warm });
    scene.vector(xr, -hl - 0.8, xr - Math.sign(state.v) * 1.2, -hl - 0.8, { color: COLORS.red, width: 3 });
    scene.text('電流が磁場から受ける力', xr, -hl - 0.8, { dy: 14, align: 'center', size: 12, bold: true, color: COLORS.red });
  }
}

function drawGen() {
  scene.setView({ xmin: -7, xmax: 7, ymin: -3.5, ymax: 3.5 });
  scene.begin();
  scene.rect(-6.5, -2, -4.5, 2, { fill: COLORS.red, stroke: COLORS.ink, width: 1.5 });
  scene.rect(4.5, -2, 6.5, 2, { fill: COLORS.main, stroke: COLORS.ink, width: 1.5 });
  scene.text('N', -5.5, 0, { align: 'center', size: 18, bold: true, color: '#fff', bg: false });
  scene.text('S', 5.5, 0, { align: 'center', size: 18, bold: true, color: '#fff', bg: false });
  for (const y of [-1.5, -0.5, 0.5, 1.5]) scene.vector(-4.4, y, 4.4, y, { color: 'rgba(91,102,114,0.35)', width: 1.5, mid: 0.5 });
  // コイル（縦の軸のまわりに回る。横から見た幅は cos θ）
  const th = state.th, w = 2.6 * Math.cos(th);
  scene.poly([[-w, -1.8], [w, -1.8], [w, 1.8], [-w, 1.8]], { close: true, fill: Math.cos(th) * Math.sin(th) >= 0 ? 'rgba(200,129,74,0.25)' : 'rgba(200,129,74,0.12)', color: '#b5651d', width: 3 });
  scene.segment(0, -3.2, 0, 3.2, { color: COLORS.soft, width: 1, dash: [4, 4] });
  scene.text(`回転角 θ ＝ ${fmt(((th * 180) / Math.PI) % 360, 0)}°`, -6.8, 3.2, { size: 13, bold: true });
}

function drawGraph() {
  graph.begin();
  graph.grid();
  graph.axes();
  if (lesson.graph === 'show' && state.hist.length) {
    const tn = state.hist[state.hist.length - 1][0], off = Math.max(0, tn - TW);
    const vis = state.hist.filter(([t]) => t >= off);
    graph.poly(vis.map(([t, p]) => [t - off, p]), { color: COLORS.main, width: 2.5 });
    graph.poly(vis.map(([t, , e]) => [t - off, Math.max(-1.2, Math.min(1.2, e))]), { color: COLORS.red, width: 2.5 });
  }
  sketch.draw();
}

function draw() {
  if (state.mode === 'magnet') drawMagnet(); else if (state.mode === 'rod') drawRod(); else drawGen();
  drawGraph();
}
const redraw = redrawer(draw);

function buildSliders() {
  $('sliders').innerHTML = SL[state.mode].length ? '' : '<p class="note">磁石を左右に動かす（スライダー、または ▶ で往復）。コイルに近づけたり遠ざけたりすると、検流計はどちらにふれる？</p>';
  for (const [k, lo, hi, st, sym, name] of SL[state.mode]) {
    const box = document.createElement('div');
    box.innerHTML = `<div class="label">${name}</div><div class="slider" data-k="${k}"><span class="name">${sym}</span><input type="range" min="${lo}" max="${hi}" step="${st}" aria-label="${name}"><span class="val"></span></div>`;
    box.querySelector('input').addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
    $('sliders').append(box);
  }
}

function update() {
  const s = state, hidden = lesson.answer !== 'show';
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.m === s.mode));
  document.querySelectorAll('#poleSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.p === s.pole); b.disabled = !!lesson.lock && b.dataset.p !== s.pole; });
  document.querySelectorAll('#bSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.b === s.bdir); b.disabled = !!lesson.lock && b.dataset.b !== s.bdir; });
  $('poleSeg').hidden = s.mode !== 'magnet';
  $('bSeg').hidden = s.mode !== 'rod';
  $('xRow').hidden = s.mode !== 'magnet';
  $('xRange').value = s.x; $('xVal').textContent = fmt(s.x, 1);
  for (const row of $('sliders').querySelectorAll('.slider')) {
    const k = row.dataset.k, def = SL[s.mode].find((d) => d[0] === k);
    row.querySelector('input').value = s[k];
    row.querySelector('input').disabled = !!lesson.lock;
    row.querySelector('.val').textContent = `${fmt(s[k], 2)} ${def[6]}`;
  }
  $('playBtn').textContent = s.playing ? '❚❚ 止める' : s.mode === 'magnet' ? '▶ 往復させる' : s.mode === 'rod' ? '▶ 棒を動かす' : '▶ 回す';
  $('graphStage').classList.toggle('covered', lesson.graph !== 'show');
  if (s.mode === 'magnet') {
    const inc = dPhi > 0.03, dec = dPhi < -0.03;
    $('readout').innerHTML = `コイルをつらぬく磁束（左向き）：${fmt(phiMag(s.x), 2)}<br>磁束の変化：${inc ? '増えている' : dec ? '減っている' : '変わらない'}<br>誘導電流のつくる磁場の向き：<b></b>`;
    hideable($('readout').querySelector('b'), inc ? '右向き（増加をさまたげる）' : dec ? '左向き（減少をさまたげる）' : '電流は流れない', hidden);
    $('hint').textContent = '磁石を近づけるとき・遠ざけるとき・止めたとき、検流計の針はどうなる？　N 極と S 極を入れかえると？';
  } else if (s.mode === 'rod') {
    const V = Math.abs(s.v) * s.B * s.l, I = V / s.R;
    $('readout').innerHTML = `誘導起電力 V ＝ vBl ＝ <b></b><br>電流 I ＝ V/R ＝ <b></b>（R ＝ ${s.R} Ω）<br>棒が受ける力 F ＝ IBl ＝ <b></b>（運動をさまたげる向き）`;
    const bs = $('readout').querySelectorAll('b');
    hideable(bs[0], `${fmt(V, 2)} V`, hidden);
    hideable(bs[1], `${fmt(I, 2)} A`, hidden);
    hideable(bs[2], `${fmt(I * s.B * s.l, 3)} N`, hidden);
    $('hint').textContent = '棒を右へ動かすと、回路をつらぬく磁束が増える。電流はどちら向きに流れる？　棒が受ける力の向きは？';
  } else {
    const w = 2 * Math.PI * s.f, S = 1;
    $('readout').innerHTML = `Φ ＝ BS cos ωt、V ＝ BSω sin ωt<br>起電力の最大値 BSω ＝ <b></b>（S ＝ ${S} m²）<br>周期 T ＝ 1/f ＝ <b></b>`;
    const bs = $('readout').querySelectorAll('b');
    hideable(bs[0], `${fmt(s.B * S * w, 2)} V`, hidden);
    hideable(bs[1], `${fmt(1 / s.f, 2)} s`, hidden);
    $('hint').textContent = '磁束が最大のとき、起電力はいくら？　起電力が最大になるのはコイルがどの向きのとき？';
  }
  redraw();
}

// ---------- 操作 ----------
let last = performance.now(), simT = 0, prevX = state.x;
function tick(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  const s = state;
  let phi = 0, emf = 0;
  if (s.mode === 'magnet') {
    if (s.playing) { s.t += dt; s.x = 5.2 + 3.5 * Math.cos(s.t * 1.4); }
    const dx = s.x - prevX;
    prevX = s.x;
    phi = phiMag(s.x);
    const dphi = dt > 0 ? (phiMag(s.x) - phiMag(s.x - dx)) / dt : 0;
    dPhi = 0.6 * dPhi + 0.4 * dphi;
    emf = -dPhi * 0.35; // グラフに入るように縮める
  } else if (s.mode === 'rod') {
    if (s.playing) { s.xr += s.v * dt; if (s.xr > 6) s.xr = -5.5; if (s.xr < -5.5) s.xr = 6; }
    phi = ((s.xr + 6) / 12) * (s.bdir === 'in' ? 1 : -1);
    emf = s.playing ? (s.v * s.B * s.l) / 4.5 * (s.bdir === 'in' ? -1 : 1) : 0;
  } else {
    if (s.playing) s.th += 2 * Math.PI * s.f * dt;
    phi = Math.cos(s.th) * s.B;
    emf = s.playing ? Math.sin(s.th) * s.B * (s.f / 1) : 0;
  }
  if (dt > 0 && (s.playing || s.mode === 'magnet')) {
    simT += dt;
    s.hist.push([simT, phi, emf]);
    while (s.hist.length && s.hist[0][0] < simT - TW - 1) s.hist.shift();
  }
  draw();
  if (Math.floor(now / 200) !== Math.floor((now - dt * 1000) / 200)) update();
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
$('playBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
$('xRange').addEventListener('input', (e) => { state.x = Number(e.target.value); state.playing = false; });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.playing = false; state.hist = []; dPhi = 0; buildSliders(); update(); }));
document.querySelectorAll('#poleSeg button').forEach((b) => b.addEventListener('click', () => { state.pole = b.dataset.p; state.hist = []; update(); }));
document.querySelectorAll('#bSeg button').forEach((b) => b.addEventListener('click', () => { state.bdir = b.dataset.b; update(); }));
buildSliders();
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('induction-lenz', (v, { entered }) => {
  if (entered) {
    if (v.mode && SL[v.mode]) { state.mode = v.mode; buildSliders(); }
    if (v.pole) state.pole = v.pole;
    if (v.bdir) state.bdir = v.bdir;
    for (const k of ['v', 'B', 'l', 'f']) {
      const x = Number(v[k]);
      if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x;
    }
    state.playing = false; state.hist = []; dPhi = 0;
    if (v.predict !== 'on') sketch.clear();
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.modeLock && b.dataset.m !== state.mode; });
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});
