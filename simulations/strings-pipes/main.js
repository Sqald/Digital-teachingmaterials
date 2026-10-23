'use strict';

/*
 * 弦・気柱の振動とうなり（物理基礎 (2) 音と振動）
 * 弦（両端が節）：λₙ ＝ 2L/n、fₙ ＝ nv/(2L)（n ＝ 1, 2, 3, …）
 * 開管（両端が腹）：fₙ ＝ nV/(2L)。閉管（閉じた端が節、開いた端が腹）：f ＝ (2m − 1)V/(4L)（奇数倍だけ）
 * 気柱の図は、空気の変位（左右のゆれ）を横波のように上下にかいたもの。管の中の点は実際の左右の動き。
 * うなり：振動数が少しちがう2つの音を重ねると、1 秒に |f₁ − f₂| 回、大きくなったり小さくなったりする。
 * 開口端補正は考えない。音速 V ＝ 340 m/s。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const VS = 340;

const SL = {
  string: [['L', 0.3, 1, 0.05, 'L', '弦の長さ', 'm'], ['v', 100, 400, 10, 'v', '弦を伝わる波の速さ', 'm/s']],
  open: [['Lp', 0.2, 1, 0.05, 'L', '管の長さ', 'm']],
  closed: [['Lp', 0.2, 1, 0.05, 'L', '管の長さ', 'm']],
  beat: [['f1', 400, 480, 1, 'f₁', '音 1 の振動数', 'Hz'], ['f2', 400, 480, 1, 'f₂', '音 2 の振動数', 'Hz']],
};
const state = { mode: 'string', n: 1, L: 0.6, v: 240, Lp: 0.5, f1: 440, f2: 444, sound: false };
const lesson = { answer: 'show' };
const plane = new Plane($('plane'), { equal: false, xmin: -0.08, xmax: 1.08, ymin: -1.5, ymax: 1.5, pad: { l: 8, r: 8, t: 8, b: 8 } });

const ns = () => (state.mode === 'closed' ? [1, 3, 5, 7] : [1, 2, 3, 4, 5, 6]);
function freq() {
  const s = state;
  if (s.mode === 'string') return (s.n * s.v) / (2 * s.L);
  if (s.mode === 'open') return (s.n * VS) / (2 * s.Lp);
  if (s.mode === 'closed') return (s.n * VS) / (4 * s.Lp);
  return null;
}
const wavelength = () => (state.mode === 'string' ? (2 * state.L) / state.n : state.mode === 'open' ? (2 * state.Lp) / state.n : (4 * state.Lp) / state.n);
// 定在波の形（x は 0〜1 にそろえた位置）
function shape(x) {
  const n = state.n;
  if (state.mode === 'string') return Math.sin(n * Math.PI * x);
  if (state.mode === 'open') return Math.cos(n * Math.PI * x);
  return Math.sin((n * Math.PI * x) / 2); // 閉管：x ＝ 0 が閉じた端
}

let phase = 0;
function draw() {
  plane.begin();
  const s = state, show = lesson.answer === 'show';
  if (s.mode === 'beat') { drawBeat(); return; }
  const c = Math.cos(phase);
  const amp = 0.9;
  if (s.mode === 'string') {
    plane.rect(-0.06, -0.9, 0, 0.9, { fill: '#c9cfd6', stroke: COLORS.ink });
    plane.rect(1, -0.9, 1.06, 0.9, { fill: '#c9cfd6', stroke: COLORS.ink });
  } else {
    // 管
    plane.segment(0, 1.15, 1, 1.15, { color: COLORS.ink, width: 3 });
    plane.segment(0, -1.15, 1, -1.15, { color: COLORS.ink, width: 3 });
    if (s.mode === 'closed') plane.rect(-0.03, -1.15, 0, 1.15, { fill: COLORS.ink });
    // 空気の粒（左右にゆれる）
    for (let i = 0; i <= 40; i++) {
      const x0 = i / 40;
      const d = shape(x0) * c * 0.012;
      for (const yy of [-0.95, 0.95]) plane.point(x0 + d, yy, { r: 2.5, color: 'rgba(31,122,209,0.5)' });
    }
  }
  plane.func((x) => amp * shape(x), { from: 0, to: 1, color: 'rgba(91,102,114,0.4)', width: 1.5, dash: [5, 4] });
  plane.func((x) => -amp * shape(x), { from: 0, to: 1, color: 'rgba(91,102,114,0.4)', width: 1.5, dash: [5, 4] });
  plane.func((x) => amp * shape(x) * c, { from: 0, to: 1, color: COLORS.red, width: 3.5 });
  if (show) {
    // 節と腹の位置
    const n = s.n, nodes = [], anti = [];
    for (let k = 0; k <= 2 * n; k++) {
      const x = s.mode === 'closed' ? k / n : k / (2 * n);
      if (x > 1 + 1e-9) break;
      const isNode = s.mode === 'closed' ? k % 2 === 0 : (s.mode === 'string') === (k % 2 === 0);
      (isNode ? nodes : anti).push(x);
    }
    for (const x of nodes) plane.text('節', x, -1.32, { align: 'center', size: 12, bold: true, color: COLORS.third });
    for (const x of anti) plane.text('腹', x, 1.32, { align: 'center', size: 12, bold: true, color: COLORS.warm });
  }
}

function drawBeat() {
  const s = state, df = Math.abs(s.f1 - s.f2);
  const W = df > 0 ? Math.min(1, 3 / df) : 0.1;
  plane.setView({ xmin: 0, xmax: W, ymin: -2.4, ymax: 2.4 });
  plane.begin();
  plane.segment(0, 0, W, 0, { color: COLORS.soft, width: 1 });
  const y = (t) => Math.sin(2 * Math.PI * s.f1 * t) + Math.sin(2 * Math.PI * s.f2 * t);
  plane.func(y, { from: 0, to: W, color: 'rgba(208,64,43,0.7)', width: 1 });
  if (lesson.answer === 'show' && df > 0) {
    const env = (t) => 2 * Math.abs(Math.cos(Math.PI * df * t));
    plane.func(env, { from: 0, to: W, color: COLORS.main, width: 2.5 });
    plane.func((t) => -env(t), { from: 0, to: W, color: COLORS.main, width: 2.5 });
  }
  plane.text(`横の長さ：${fmt(W, 2)} 秒`, W, -2.4, { dx: -8, dy: -12, align: 'right', size: 13, bold: true });
  plane.text('2つの音を重ねた波形', 0, 2.4, { dx: 8, dy: 12, size: 13, bold: true });
}
const redraw = redrawer(draw);

// ---------- 音 ----------
let audio = null, oscs = [];
function stopSound() {
  for (const o of oscs) { try { o.stop(); } catch { /* もう止まっている */ } }
  oscs = [];
}
function startSound() {
  stopSound();
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const fs = state.mode === 'beat' ? [state.f1, state.f2] : [freq()];
    const gain = audio.createGain();
    gain.gain.value = 0.06;
    gain.connect(audio.destination);
    for (const f of fs) {
      const o = audio.createOscillator();
      o.type = 'sine';
      o.frequency.value = Math.max(30, Math.min(4000, f));
      o.connect(gain);
      o.start();
      oscs.push(o);
    }
  } catch { /* 音が出せない環境 */ }
}

function buildSliders() {
  $('sliders').innerHTML = '';
  for (const [k, lo, hi, st, sym, name] of SL[state.mode]) {
    const box = document.createElement('div');
    box.innerHTML = `<div class="label">${name}</div><div class="slider" data-k="${k}"><span class="name">${sym}</span><input type="range" min="${lo}" max="${hi}" step="${st}" aria-label="${name}"><span class="val"></span></div>`;
    box.querySelector('input').addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); if (state.sound) startSound(); });
    $('sliders').append(box);
  }
  $('nSeg').innerHTML = state.mode === 'beat' ? '' : ns().map((n) => `<button type="button" data-n="${n}">${n === 1 ? '基本振動' : `${n} 倍振動`}</button>`).join('');
  $('nSeg').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { state.n = Number(b.dataset.n); update(); if (state.sound) startSound(); }));
}

function update() {
  const s = state, hidden = lesson.answer !== 'show';
  if (!ns().includes(s.n)) s.n = 1;
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.m === s.mode));
  $('nSeg').querySelectorAll('button').forEach((b) => { b.classList.toggle('active', Number(b.dataset.n) === s.n); b.disabled = !!lesson.nLock && Number(b.dataset.n) !== s.n; });
  $('nSeg').hidden = s.mode === 'beat';
  for (const row of $('sliders').querySelectorAll('.slider')) {
    const k = row.dataset.k, def = SL[s.mode].find((d) => d[0] === k);
    row.querySelector('input').value = s[k];
    row.querySelector('input').disabled = !!lesson.lock;
    row.querySelector('.val').textContent = `${fmt(s[k], 2)} ${def[6]}`;
  }
  $('soundBtn').setAttribute('aria-pressed', String(s.sound));
  $('soundBtn').textContent = s.sound ? '■ 音を止める' : '♪ 音を出す';
  if (s.mode === 'beat') {
    $('readout').innerHTML = `1 秒あたりのうなりの回数：<b></b>`;
    hideable($('readout').querySelector('b'), `|f₁ − f₂| ＝ ${Math.abs(s.f1 - s.f2)} 回`, hidden);
    $('hint').textContent = '2つの振動数を近づけたり離したりして、うなりの回数がどう変わるか聞いてみよう。';
  } else {
    const v = s.mode === 'string' ? s.v : VS;
    $('readout').innerHTML = `${s.n === 1 ? '基本振動' : `${s.n} 倍振動`}<br>波長 λ ＝ <b></b><br>振動数 f ＝ v/λ ＝ <b></b>`;
    const bs = $('readout').querySelectorAll('b');
    const lamText = s.mode === 'string' || s.mode === 'open' ? `2L/${s.n} ＝ ${fmt(wavelength(), 3)} m` : `4L/${s.n} ＝ ${fmt(wavelength(), 3)} m`;
    hideable(bs[0], lamText, hidden);
    hideable(bs[1], `${fmt(v, 0)}/${fmt(wavelength(), 3)} ≒ ${fmt(freq(), 1)} Hz`, hidden);
    $('hint').textContent = s.mode === 'string' ? '弦の両端はいつも節。腹が n 個できるとき、波長は？　弦を短くすると音はどうなる？'
      : s.mode === 'open' ? '開いた端は腹になる（空気が大きくゆれる）。図の赤い線は空気の左右のゆれを上下にかいたもの。'
        : '閉じた端は節、開いた端は腹。閉管では偶数倍の振動はできない。なぜかな？';
  }
  redraw();
}

// ---------- 操作 ----------
let last = performance.now();
function tick(now) {
  phase += Math.max(0, Math.min(0.05, (now - last) / 1000)) * 2 * Math.PI * 0.8;
  last = now;
  if (state.mode !== 'beat') redraw();
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => {
  state.mode = b.dataset.m;
  plane.setView({ xmin: -0.08, xmax: 1.08, ymin: -1.5, ymax: 1.5 });
  buildSliders(); update(); if (state.sound) startSound();
}));
$('soundBtn').addEventListener('click', () => {
  state.sound = !state.sound;
  if (state.sound) startSound(); else stopSound();
  update();
});
buildSliders();
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('strings-pipes', (v, { entered }) => {
  if (entered) {
    if (v.mode && SL[v.mode]) { state.mode = v.mode; plane.setView({ xmin: -0.08, xmax: 1.08, ymin: -1.5, ymax: 1.5 }); }
    for (const k of ['n', 'L', 'v', 'Lp', 'f1', 'f2']) {
      const x = Number(v[k]);
      if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x;
    }
    buildSliders();
    state.sound = false;
    stopSound();
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.modeLock && b.dataset.m !== state.mode; });
  lesson.lock = !!v.lock;
  lesson.nLock = !!v.nLock;
  lesson.answer = v.answer;
  update();
});
