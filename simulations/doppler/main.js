'use strict';

/*
 * ドップラー効果（物理 (2) 音の伝わり方）
 * 音源が動くと、進む向きの前では波面の間隔（波長）がつまり、後ろでは広がる。観測者が動くと、受けとる波面の数が変わる。
 *   f′ ＝ f (V − v_o)/(V − v_s)（音源→観測者の向きを正とする）
 * 音源の速さが音速をこえると、波面が重なって円すい形の衝撃波（マッハ円すい）ができる。
 * 図では、音速を 1 秒に 1 目もり、音源の周期を 0.4 秒にしてゆっくりかく。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const V = 340, F = 440, TV = 0.4;

const state = { vs: 170, vo: 0, t: 0, playing: true, wave: true };
const lesson = { answer: 'show' };
const plane = new Plane($('plane'), { xmin: -8, xmax: 10, ymin: -4.5, ymax: 4.5, xLabel: '', yLabel: '' });
const X0 = -5, XA = 8, XB = -7.2;

const fA = () => (F * (V - state.vo)) / (V - state.vs);
const fB = () => (F * V) / (V + state.vs);
const xs = (t) => X0 + (state.vs / V) * t;
const xa = (t) => XA + (state.vo / V) * t;

function draw() {
  plane.begin();
  const t = state.t, M = state.vs / V, show = lesson.answer === 'show';
  // 波面（過去に出した波の円）
  const kmax = Math.floor(t / TV);
  for (let k = Math.max(0, kmax - 40); k <= kmax; k++) {
    const te = k * TV, r = t - te;
    if (r > 20) continue;
    plane.circle(xs(te), 0, r, { color: `rgba(31,122,209,${Math.max(0.15, 0.8 - r * 0.05)})`, width: 1.8 });
  }
  // マッハ円すい
  if (M > 1 && show && t > 0) {
    const th = Math.asin(1 / M), L = 20;
    const x = xs(t);
    plane.segment(x, 0, x - L * Math.cos(th), L * Math.sin(th), { color: COLORS.red, width: 2, dash: [6, 4] });
    plane.segment(x, 0, x - L * Math.cos(th), -L * Math.sin(th), { color: COLORS.red, width: 2, dash: [6, 4] });
    plane.text('衝撃波', x - 2.5, 2.2, { size: 13, bold: true, color: COLORS.red });
  }
  // 音源
  const sx = xs(t);
  plane.circle(sx, 0, 10, { px: true, fill: COLORS.warm, color: COLORS.ink, width: 1.5 });
  plane.text('音源', sx, 0, { dy: 22, align: 'center', size: 12, bold: true });
  if (state.vs > 0) plane.vector(sx, 0.6, sx + M * 1.2, 0.6, { color: COLORS.warm, width: 2.5 });
  // 観測者
  for (const [x, name, col] of [[xa(t), 'A', COLORS.second], [XB, 'B', COLORS.third]]) {
    plane.circle(x, -0.0, 9, { px: true, fill: col, color: COLORS.ink, width: 1.5 });
    plane.text(name, x, 0, { dy: -20, align: 'center', size: 15, bold: true, color: col });
  }
  if (state.vo !== 0) plane.vector(xa(t), -0.7, xa(t) + (state.vo / V) * 1.5, -0.7, { color: COLORS.second, width: 2.5 });
}
const redraw = redrawer(draw);

function update() {
  const s = state, hidden = lesson.answer !== 'show';
  $('vsRange').value = s.vs; $('vsVal').textContent = s.vs;
  $('voRange').value = s.vo; $('voVal').textContent = s.vo;
  $('vsRange').disabled = !!lesson.lock; $('voRange').disabled = !!lesson.lock;
  $('playBtn').textContent = s.playing ? '❚❚ 止める' : '▶ 動かす';
  const sup = s.vs >= V;
  $('soundA').disabled = sup; $('soundB').disabled = false;
  $('readout').innerHTML = sup
    ? `音源の速さが音速以上（マッハ数 ${fmt(s.vs / V, 2)}）<br>前にいる A に音がとどくのは：<b></b>`
    : `前の A が聞く振動数 f′ ＝ f (V − v<sub>o</sub>)/(V − v<sub>s</sub>) ＝ <b></b><br>後ろの B が聞く振動数 ＝ f V/(V ＋ v<sub>s</sub>) ＝ <b></b><br>前の波長 ＝ (V − v<sub>s</sub>)/f ＝ <b></b>`;
  const bs = $('readout').querySelectorAll('b');
  if (sup) hideable(bs[0], '音源が通りすぎたあと（衝撃波がとどいたとき）', hidden);
  else {
    hideable(bs[0], `${fmt(fA(), 0)} Hz（高く聞こえる）`, hidden);
    hideable(bs[1], `${fmt(fB(), 0)} Hz（低く聞こえる）`, hidden);
    hideable(bs[2], `${fmt((V - s.vs) / F, 3)} m（止まっているときは ${fmt(V / F, 3)} m）`, hidden);
  }
  $('hint').textContent = '音源が動いても、波面は音源が出した場所を中心に広がる。前と後ろで、波面の間かくはどうなっている？';
  redraw();
}

// ---------- 音 ----------
let audio = null, osc = null;
function play(f) {
  stopTone();
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const g = audio.createGain();
    g.gain.value = 0.05;
    g.connect(audio.destination);
    osc = audio.createOscillator();
    osc.frequency.value = Math.max(50, Math.min(4000, f));
    osc.connect(g);
    osc.start();
    osc.stop(audio.currentTime + 1.2);
  } catch { /* 音が出せない環境 */ }
}
function stopTone() { if (osc) { try { osc.stop(); } catch { /* もう止まっている */ } osc = null; } }
$('soundA').addEventListener('click', () => play(fA()));
$('soundB').addEventListener('click', () => play(fB()));

// ---------- 操作 ----------
let last = performance.now();
function tick(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  if (state.playing) {
    state.t += dt;
    if (xs(state.t) > 11 || xa(state.t) > 11 || xa(state.t) < -9) state.t = 0;
    redraw();
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
$('playBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { state.t = 0; update(); });
$('vsRange').addEventListener('input', (e) => { state.vs = Number(e.target.value); state.t = 0; update(); });
$('voRange').addEventListener('input', (e) => { state.vo = Number(e.target.value); state.t = 0; update(); });
update();
new ResizeObserver(redraw).observe($('plane'));

// ---------- 授業の流れ ----------
window.Steps.init('doppler', (v, { entered }) => {
  if (entered) {
    const vs = Number(v.vs), vo = Number(v.vo);
    if (v.vs !== null && v.vs !== '' && Number.isFinite(vs)) state.vs = vs;
    if (v.vo !== null && v.vo !== '' && Number.isFinite(vo)) state.vo = vo;
    state.t = 0;
    state.playing = true;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
