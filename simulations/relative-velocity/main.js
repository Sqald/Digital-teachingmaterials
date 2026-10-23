'use strict';

/*
 * 速度の合成と相対速度（物理基礎 (1) 運動の表し方）
 * 速度の合成：川を渡る船の地面に対する速度 ＝ 水に対する船の速度 ＋ 川の流れの速度（ベクトルの和）。
 * 相対速度：A から見た B の速度 ＝ v_B − v_A。電車から見た雨は、雨の速度から電車の速度を引いたもの。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const W = 100; // 川はば〔m〕

const SL = {
  boat: [['v', 0.5, 5, 0.5, '船の速さ（水に対して）', 'm/s'], ['u', 0, 4, 0.5, '川の流れの速さ', 'm/s'], ['phi', -60, 80, 5, '船の向き（上流側を＋）', '°']],
  rain: [['vr', 2, 10, 1, '雨の落ちる速さ', 'm/s'], ['vt', 0, 20, 1, '電車の速さ', 'm/s']],
  cars: [['vA', -20, 30, 5, '車 A の速度', 'm/s'], ['vB', -20, 30, 5, '車 B の速度', 'm/s']],
};
const state = { mode: 'boat', v: 2, u: 1.5, phi: 0, vr: 5, vt: 5, vA: 20, vB: 10, frame: 'ground', t: 0, playing: false, vec: true };
const lesson = { answer: 'show' };
const plane = new Plane($('plane'), { xmin: -60, xmax: 160, ymin: -10, ymax: 110 });
const rad = (d) => (d * Math.PI) / 180;

// 雨つぶの位置（決まった乱数）
const DROPS = Array.from({ length: 70 }, (_, i) => ({ x: ((i * 37) % 100) / 100, y: ((i * 61) % 100) / 100 }));

function boatV() {
  const p = rad(state.phi);
  return { rx: -state.v * Math.sin(p), ry: state.v * Math.cos(p), gx: state.u - state.v * Math.sin(p), gy: state.v * Math.cos(p) };
}
const tEnd = () => {
  if (state.mode === 'boat') { const b = boatV(); return b.gy > 0 ? W / b.gy : 60; }
  return state.mode === 'rain' ? 600 : 8;
};

function drawBoat() {
  plane.xLabel = ''; plane.yLabel = '';
  const b = boatV(), t = state.t;
  const x = b.gx * t, y = b.gy * t;
  plane.setView({ xmin: Math.min(-40, x - 30), xmax: Math.max(140, x + 30), ymin: -14, ymax: W + 14 });
  plane.begin();
  plane.rect(plane.r.xmin, 0, plane.r.xmax, W, { fill: 'rgba(80,160,230,0.18)' });
  plane.segment(plane.r.xmin, 0, plane.r.xmax, 0, { color: '#5b8c3a', width: 3 });
  plane.segment(plane.r.xmin, W, plane.r.xmax, W, { color: '#5b8c3a', width: 3 });
  // 流れの矢印（流れとともに動く）
  if (state.u > 0) {
    for (let j = 1; j <= 4; j++) for (let i = -2; i < 12; i++) {
      const xx = (((i * 25 + state.u * t * 3 + j * 9) % 300) + 300) % 300 + plane.r.xmin;
      if (xx < plane.r.xmax - 10) plane.vector(xx, j * 20, xx + 6 + state.u * 2, j * 20, { color: 'rgba(31,122,209,0.35)', width: 2, head: 7 });
    }
  }
  plane.text('出発点 O', 0, 0, { dy: 14, align: 'center', size: 12 });
  plane.segment(0, 0, 0, W, { color: COLORS.soft, width: 1, dash: [4, 4] });
  // 通った道
  plane.segment(0, 0, x, y, { color: COLORS.red, width: 3 });
  if (lesson.answer === 'show' && b.gy > 0) plane.segment(0, 0, b.gx * (W / b.gy), W, { color: 'rgba(208,64,43,0.3)', width: 2, dash: [6, 4] });
  // 船
  const ang = Math.atan2(b.ry, b.rx);
  const { ctx } = plane;
  ctx.save();
  ctx.translate(plane.X(x), plane.Y(y));
  ctx.rotate(-ang);
  ctx.fillStyle = '#f2b01e'; ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-10, -8); ctx.lineTo(-10, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  if (state.vec) {
    const k = 9;
    const sx = x + b.rx * k, sy = y + b.ry * k;
    plane.vector(x, y, sx, sy, { color: COLORS.main, width: 3 });
    plane.vector(sx, sy, sx + state.u * k, sy, { color: COLORS.second, width: 3 });
    plane.vector(x, y, x + state.u * k, y, { color: COLORS.second, width: 1.5, dash: [4, 3] });
    plane.segment(x + state.u * k, y, sx + state.u * k, sy, { color: COLORS.main, width: 1.5, dash: [4, 3] });
    plane.vector(x, y, x + b.gx * k, y + b.gy * k, { color: COLORS.red, width: 3.5 });
  }
}

function drawRain() {
  plane.xLabel = ''; plane.yLabel = '';
  plane.setView({ xmin: 0, xmax: 160, ymin: 0, ymax: 100 });
  plane.begin();
  const mover = state.frame === 'mover';
  const t = state.t;
  // 電車（地面から見ると右へ動く。電車から見ると止まっている）
  const trainX = mover ? 50 : ((state.vt * t * 4) % 220) - 60;
  plane.rect(trainX, 8, trainX + 70, 50, { fill: '#e8ebef', stroke: COLORS.ink, width: 2 });
  plane.rect(trainX + 10, 22, trainX + 60, 44, { fill: '#fff', stroke: COLORS.ink, width: 1.5 });
  plane.text('電車', trainX + 35, 14, { align: 'center', size: 13, bold: true });
  plane.circle(trainX + 15, 6, 4, { fill: COLORS.ink });
  plane.circle(trainX + 55, 6, 4, { fill: COLORS.ink });
  plane.segment(0, 2, 160, 2, { color: COLORS.ink, width: 2 });
  // 雨つぶ（相対速度で動く）
  const rx = mover ? -state.vt : 0, ry = -state.vr;
  const len = 1.6;
  for (const d of DROPS) {
    let x = (d.x * 200 + rx * t * 4) % 200; if (x < 0) x += 200; x -= 20;
    let y = (d.y * 110 + ry * t * 4) % 110; if (y < 0) y += 110; y -= 5;
    plane.segment(x, y, x - rx * len * 0.5, y - ry * len * 0.5, { color: 'rgba(31,122,209,0.6)', width: 2 });
  }
  if (state.vec) {
    const k = 3, ox = 150, oy = 96;
    plane.vector(ox, oy, ox, oy - state.vr * k, { color: COLORS.main, width: 3 });
    if (state.vt > 0) {
      plane.vector(ox, oy - state.vr * k, ox - state.vt * k, oy - state.vr * k, { color: COLORS.second, width: 3 });
      if (lesson.answer === 'show') plane.vector(ox, oy, ox - state.vt * k, oy - state.vr * k, { color: COLORS.red, width: 3.5 });
    }
    plane.text('雨', ox, oy - state.vr * k * 0.5, { dx: 6, size: 12, color: COLORS.main, bold: true });
    if (state.vt > 0) plane.text('−（電車）', ox - state.vt * k * 0.5, oy - state.vr * k, { dy: 12, align: 'center', size: 12, color: COLORS.second, bold: true });
  }
}

function drawCars() {
  const t = state.t, mover = state.frame === 'mover';
  const xA0 = 0, xB0 = 40;
  const xA = xA0 + state.vA * t, xB = xB0 + state.vB * t;
  const cx = mover ? xA + 40 : 80;
  plane.xLabel = ''; plane.yLabel = '';
  plane.setView({ xmin: cx - 130, xmax: cx + 130, ymin: -40, ymax: 60 });
  plane.begin();
  plane.rect(plane.r.xmin, -12, plane.r.xmax, 30, { fill: '#e8ebef' });
  // 道の白線（地面に止まっている）
  for (let x = Math.floor(plane.r.xmin / 20) * 20; x < plane.r.xmax; x += 20) plane.segment(x, 9, x + 10, 9, { color: '#fff', width: 3 });
  for (let x = Math.ceil(plane.r.xmin / 50) * 50; x < plane.r.xmax; x += 50) plane.text(`${x} m`, x, -12, { dy: 12, align: 'center', size: 11, color: COLORS.soft });
  const car = (x, y, color, name, v) => {
    plane.rect(x - 9, y - 4, x + 9, y + 4, { fill: color, stroke: COLORS.ink, width: 1.5 });
    plane.text(name, x, y, { align: 'center', size: 13, bold: true, color: '#fff', bg: false });
    if (state.vec && Math.abs(v) > 0) plane.vector(x, y + 10, x + v * 1.4, y + 10, { color, width: 3 });
  };
  const rel = state.vB - state.vA;
  car(xA, 0, COLORS.main, 'A', mover ? 0 : state.vA);
  car(xB, 20, COLORS.red, 'B', mover ? (lesson.answer === 'show' ? rel : 0) : state.vB);
  plane.text(mover ? 'A から見た様子（A はいつも同じところに見える）' : '地面から見た様子', plane.r.xmin, 52, { dx: 10, size: 14, bold: true });
}

function draw() {
  if (state.mode === 'boat') drawBoat();
  else if (state.mode === 'rain') drawRain();
  else drawCars();
}
const redraw = redrawer(draw);

function buildSliders() {
  $('sliders').innerHTML = '';
  for (const [k, lo, hi, st, name] of SL[state.mode]) {
    const box = document.createElement('div');
    box.innerHTML = `<div class="label">${name}</div><div class="slider" data-k="${k}"><span class="name"></span><input type="range" min="${lo}" max="${hi}" step="${st}" aria-label="${name}"><span class="val"></span></div>`;
    box.querySelector('input').addEventListener('input', (e) => { state[k] = Number(e.target.value); state.t = 0; state.playing = false; update(); });
    $('sliders').append(box);
  }
}

function update() {
  const s = state, hidden = lesson.answer !== 'show';
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.m === s.mode));
  document.querySelectorAll('#frameSeg button').forEach((b) => b.classList.toggle('active', b.dataset.f === s.frame));
  $('frameSeg').hidden = s.mode === 'boat';
  $('moverBtn').textContent = s.mode === 'rain' ? '電車から見る' : 'A から見る';
  for (const row of $('sliders').querySelectorAll('.slider')) {
    const k = row.dataset.k, def = SL[s.mode].find((d) => d[0] === k);
    row.querySelector('input').value = s[k];
    row.querySelector('input').disabled = !!lesson.lock;
    row.querySelector('.val').textContent = `${fmt(s[k])} ${def[5]}`;
  }
  $('vecChk').checked = s.vec;
  $('playBtn').textContent = s.playing ? '❚❚ 止める' : '▶ 動かす';
  let html = '', vals = [], hint = '';
  if (s.mode === 'boat') {
    const b = boatV();
    html = `<span style="color:${COLORS.main}">水に対する船の速度</span> ＋ <span style="color:${COLORS.second}">流れの速度</span> ＝ <span style="color:${COLORS.red}">地面に対する速度</span><br>地面に対する速さ：<b></b><br>向こう岸に着く時間：<b></b><br>下流へ流される距離：<b></b>`;
    const T = b.gy > 0 ? W / b.gy : Infinity;
    vals = [`${fmt(Math.hypot(b.gx, b.gy), 2)} m/s`, Number.isFinite(T) ? `${fmt(T, 1)} s` : '着かない', Number.isFinite(T) ? `${fmt(b.gx * T, 1)} m` : '−'];
    hint = '川はばは 100 m。船をどの向きに向けると、まっすぐ向こう岸（真正面）に着く？　いちばん早く着くのは？';
  } else if (s.mode === 'rain') {
    html = `電車から見た雨の速度 ＝ 雨の速度 − 電車の速度<br>電車から見た雨の速さ：<b></b><br>鉛直方向からの傾き：<b></b>`;
    vals = [`${fmt(Math.hypot(s.vr, s.vt), 2)} m/s`, `tan θ ＝ ${fmt(s.vt, 0)}/${fmt(s.vr, 0)}　θ ≒ ${fmt((Math.atan2(s.vt, s.vr) * 180) / Math.PI, 0)}°`];
    hint = '地面から見ると雨はまっすぐ落ちる。走る電車の中から見ると、雨はどちらに傾いて見える？';
  } else {
    html = `A から見た B の速度 ＝ v<sub>B</sub> − v<sub>A</sub> ＝ ${fmt(s.vB)} − (${fmt(s.vA)}) ＝ <b></b>`;
    vals = [`${fmt(s.vB - s.vA)} m/s（${s.vB - s.vA > 0 ? '前へ遠ざかる' : s.vB - s.vA < 0 ? '後ろへ近づく' : '止まって見える'}）`];
    hint = '速度は右向きを正。A から見ると、B はどちらへどんな速さで動いて見える？';
  }
  $('readout').innerHTML = html;
  $('readout').querySelectorAll('b').forEach((b, i) => hideable(b, vals[i], hidden));
  $('hint').textContent = hint;
  redraw();
}

// ---------- 操作 ----------
let last = 0;
function loop(now) {
  if (!state.playing) return;
  state.t = Math.min(tEnd(), state.t + Math.max(0, Math.min(0.05, (now - last) / 1000)) * (state.mode === 'boat' ? 8 : 1));
  last = now;
  if (state.t >= tEnd()) state.playing = false;
  update();
  if (state.playing) requestAnimationFrame(loop);
}
$('playBtn').addEventListener('click', () => {
  if (state.t >= tEnd() - 1e-9) state.t = 0;
  state.playing = !state.playing;
  last = performance.now();
  if (state.playing) requestAnimationFrame(loop);
  update();
});
$('resetBtn').addEventListener('click', () => { state.t = 0; state.playing = false; update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.t = 0; state.playing = false; buildSliders(); update(); }));
document.querySelectorAll('#frameSeg button').forEach((b) => b.addEventListener('click', () => { state.frame = b.dataset.f; update(); }));
$('vecChk').addEventListener('change', (e) => { state.vec = e.target.checked; update(); });
buildSliders();
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('relative-velocity', (v, { entered }) => {
  if (entered) {
    if (v.mode && SL[v.mode]) { state.mode = v.mode; buildSliders(); }
    for (const k of ['v', 'u', 'phi', 'vr', 'vt', 'vA', 'vB']) {
      const x = Number(v[k]);
      if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x;
    }
    if (v.frame) state.frame = v.frame;
    state.t = 0;
    state.playing = false;
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.modeLock && b.dataset.m !== state.mode; });
  document.querySelectorAll('#frameSeg button').forEach((b) => { b.disabled = !!v.frameLock && b.dataset.f !== state.frame; });
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
