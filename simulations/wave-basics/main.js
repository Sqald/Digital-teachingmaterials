'use strict';

/*
 * 波の表し方（物理基礎 (2) 波）
 * 正弦波 y ＝ A sin 2π(t/T − x/λ)（右へ進むとき）。媒質の各点はその場で単振動し、波形だけが速さ v ＝ λ/T で進む。
 * 横波：媒質は進む向きと垂直に振動する。縦波：進む向きに振動し、密・疎ができる。
 * 縦波の変位（右向きを ＋）を、反時計回りに 90° 回して上向きにかくと横波と同じ形（y-x グラフ）で表せる。
 * y-x グラフ：ある時刻の波形。y-t グラフ：ある点の時間変化。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const XMAX = 16, N = 33;

const state = { kind: 'trans', A: 1, lam: 8, T: 2, dir: 1, t: 0, playing: false, conv: false, sel: 8 };
const lesson = { answer: 'show', yt: 'show' };
const y = (x, t) => state.A * Math.sin(2 * Math.PI * (t / state.T - (state.dir * x) / state.lam));
const xs = Array.from({ length: N }, (_, i) => (i * XMAX) / (N - 1));

const plane = new Plane($('plane'), { equal: false, xmin: -0.5, xmax: XMAX + 0.5, ymin: -3, ymax: 3, xStep: 1, yStep: 1, xLabel: 'x', yLabel: 'y', pad: { l: 30, r: 10, t: 14, b: 22 } });
const yt = new Plane($('yt'), { equal: false, xmin: 0, xmax: 8.4, ymin: -2.6, ymax: 2.6, xStep: 1, yStep: 1, xLabel: 't', yLabel: 'y', pad: { l: 30, r: 10, t: 14, b: 22 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

function draw() {
  const s = state, t = s.t, show = lesson.answer === 'show';
  plane.begin();
  plane.grid();
  plane.axes();
  const trans = s.kind === 'trans';
  if (trans || s.conv) plane.func((x) => y(x, t), { from: 0, to: XMAX, color: trans ? 'rgba(31,122,209,0.45)' : COLORS.main, width: trans ? 2 : 3 });
  if (trans) {
    xs.forEach((x, i) => plane.point(x, y(x, t), { r: i === s.sel ? 7 : 5, color: i === s.sel ? COLORS.red : COLORS.ink }));
  } else {
    // 縦波：媒質の点は x 方向にずれる。見やすいように3段に並べる
    const rowY = s.conv ? -2.4 : 0;
    for (const dy of [-0.5, 0, 0.5]) {
      xs.forEach((x, i) => plane.point(x + y(x, t), rowY + dy * (s.conv ? 0.6 : 1.4), { r: i === s.sel ? 6 : 4, color: i === s.sel ? COLORS.red : COLORS.ink }));
    }
    if (s.conv) {
      // 変位の矢印を回して y-x グラフの点に対応させる
      xs.forEach((x, i) => {
        if (i % 2) return;
        const d = y(x, t);
        if (Math.abs(d) > 0.08) plane.vector(x, -2.4, x + d, -2.4, { color: 'rgba(208,64,43,0.7)', width: 1.8, head: 7 });
        if (Math.abs(d) > 0.08) plane.vector(x, 0, x, d, { color: 'rgba(31,122,209,0.6)', width: 1.8, head: 7 });
      });
    }
    if (show) {
      // 密・疎の位置：du/dx ＝ −dir·kA cos θ（θ ＝ 2πt/T − dir·kx）が最小（密）・最大（疎）になるところ
      const k = (2 * Math.PI) / s.lam, ph = (2 * Math.PI * t) / s.T;
      for (let m = -12; m <= 12; m++) {
        for (const [name, off, col] of [['密', 0, COLORS.red], ['疎', Math.PI, COLORS.main]]) {
          const th = (s.dir === 1 ? 0 : Math.PI) + off + 2 * Math.PI * m;
          const x = s.dir * (ph - th) / k;
          if (x >= 0 && x <= XMAX) plane.text(name, x, s.conv ? -1.5 : 1.5, { align: 'center', size: 14, bold: true, color: col });
        }
      }
    }
  }
  sketch.draw();
  // 波の進む向き
  plane.vector(XMAX / 2 - s.dir * 1, 2.6, XMAX / 2 + s.dir * 1, 2.6, { color: COLORS.warm, width: 3 });
  plane.text(`v ＝ ${fmt(s.lam / s.T, 2)}`, XMAX / 2, 2.6, { dx: 30, size: 13, bold: true, color: COLORS.warm });
  // y-t グラフ（選んだ点）
  yt.begin();
  yt.grid();
  yt.axes();
  if (lesson.yt === 'show') {
    const x0 = xs[s.sel];
    yt.func((tt) => y(x0, tt), { from: 0, to: Math.min(t, 8.4), color: COLORS.red, width: 3 });
    if (t <= 8.4) yt.point(t, y(x0, t), { r: 5, color: COLORS.red });
  }
}
const redraw = redrawer(draw);

function update() {
  const s = state;
  document.querySelectorAll('#kindSeg button').forEach((b) => b.classList.toggle('active', b.dataset.k === s.kind));
  document.querySelectorAll('#dirSeg button').forEach((b) => b.classList.toggle('active', Number(b.dataset.d) === s.dir));
  for (const [k, id, u] of [['A', 'A', ''], ['lam', 'lam', ''], ['T', 'T', ' s']]) {
    $(`${id}Range`).value = s[k];
    $(`${id}Range`).disabled = !!lesson.lock;
    $(`${id}Val`).textContent = fmt(s[k]) + u;
  }
  document.querySelectorAll('#dirSeg button').forEach((b) => { b.disabled = !!lesson.lock && Number(b.dataset.d) !== s.dir; });
  $('convWrap').hidden = s.kind !== 'long';
  $('convChk').checked = s.conv;
  $('playBtn').textContent = s.playing ? '❚❚ 止める' : '▶ 動かす';
  $('ytStage').classList.toggle('covered', lesson.yt !== 'show');
  const hidden = lesson.answer !== 'show';
  $('readout').innerHTML = `t ＝ ${fmt(s.t, 2)} s（${fmt(s.t / s.T, 2)} 周期）<br>振動数 f ＝ 1/T ＝ <b></b><br>波の速さ v ＝ λ/T ＝ <b></b><br>赤い点の変位 y ＝ ${fmt(y(xs[s.sel], s.t), 2)}`;
  const bs = $('readout').querySelectorAll('b');
  hideable(bs[0], `${fmt(1 / s.T, 2)} Hz`, hidden);
  hideable(bs[1], `${fmt(s.lam / s.T, 2)} m/s`, hidden);
  $('hint').textContent = s.kind === 'trans'
    ? '点はその場で上下に動くだけ。波形は 1 周期 T の間に 1 波長 λ だけ進む。¼ 周期後の波形を予想しよう。'
    : '縦波では、点は左右に動き、点が集まる「密」と、まばらな「疎」が進んでいく。右へのずれを上向きにかくと横波の形になる。';
  redraw();
}

// ---------- 操作 ----------
let last = 0;
function loop(now) {
  if (!state.playing) return;
  state.t += Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  if (state.t > 400) state.t = 0;
  update();
  if (state.playing) requestAnimationFrame(loop);
}
$('playBtn').addEventListener('click', () => {
  state.playing = !state.playing;
  last = performance.now();
  if (state.playing) requestAnimationFrame(loop);
  update();
});
$('stepBtn').addEventListener('click', () => { state.playing = false; state.t = Math.round((state.t + state.T / 4) / (state.T / 4)) * (state.T / 4); update(); });
$('resetBtn').addEventListener('click', () => { state.playing = false; state.t = 0; update(); });
document.querySelectorAll('#kindSeg button').forEach((b) => b.addEventListener('click', () => { state.kind = b.dataset.k; update(); }));
document.querySelectorAll('#dirSeg button').forEach((b) => b.addEventListener('click', () => { state.dir = Number(b.dataset.d); update(); }));
for (const k of ['A', 'lam', 'T']) $(`${k}Range`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('convChk').addEventListener('change', (e) => { state.conv = e.target.checked; update(); });
$('plane').addEventListener('pointerdown', (e) => {
  if (sketch.enabled) return;
  const p = plane.eventPos(e);
  let best = 0;
  xs.forEach((x, i) => { if (Math.abs(x - p.x) < Math.abs(xs[best] - p.x)) best = i; });
  state.sel = best;
  update();
});
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('wave-basics', (v, { entered }) => {
  if (entered) {
    if (v.kind) state.kind = v.kind;
    for (const k of ['A', 'lam', 'T']) {
      const x = Number(v[k]);
      if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x;
    }
    if (v.dir) state.dir = Number(v.dir);
    state.conv = !!v.conv;
    state.t = 0;
    state.playing = false;
    if (v.predict !== 'on') sketch.clear();
  }
  document.querySelectorAll('#kindSeg button').forEach((b) => { b.disabled = !!v.kindLock && b.dataset.k !== state.kind; });
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  lesson.yt = v.yt;
  predict.apply(v.predict, entered);
  update();
});
