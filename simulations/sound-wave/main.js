'use strict';

/*
 * 音の大小と高低（中1 理科 第1分野 (1) 光と音）
 * モノコードの弦をはじき、オシロスコープの波形で調べる。
 * はじく強さ → 振幅（音の大小）。弦の長さ・張り・太さ → 振動数（音の高低）。
 * 振動数は f ＝ 330 × (40 / 長さ) × √(おもりの数 / 2)（太い弦は半分）としている（教材用の目安）。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const state = { len: 40, ten: 2, amp: 3, thick: 'thin', sound: true, keep: false, plucked: null, prev: null };
const lesson = { answer: 'show', scope: 'show' };

const freqOf = (p) => 330 * (40 / p.len) * Math.sqrt(p.ten / 2) * (p.thick === 'thick' ? 0.5 : 1);
const params = () => ({ len: state.len, ten: state.ten, amp: state.amp, thick: state.thick });

// ---------- 音 ----------
let audio = null;
function playTone(f, amp) {
  if (!state.sound) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const t = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'triangle';
    osc.frequency.value = f;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.05 * amp, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + 1.9);
  } catch { /* 音が出せない環境では何もしない */ }
}

// ---------- モノコード ----------
function drawMono(now) {
  const c = $('mono');
  const r = c.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  if (c.width !== Math.round(r.width * dpr)) { c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); }
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, r.width, r.height);
  const W = r.width;
  const x0 = 40, scale = (W - 170) / 60; // 60 cm を画面に
  const baseY = 100;
  // 箱
  ctx.fillStyle = '#e9d9b8';
  ctx.strokeStyle = '#a58b5c';
  ctx.lineWidth = 2;
  ctx.fillRect(20, baseY, W - 110, 34);
  ctx.strokeRect(20, baseY, W - 110, 34);
  // ことじ（2つ）
  const xa = x0, xb = x0 + state.len * scale;
  const bridge = (x) => { ctx.fillStyle = '#6b5a3a'; ctx.beginPath(); ctx.moveTo(x - 8, baseY); ctx.lineTo(x, baseY - 30); ctx.lineTo(x + 8, baseY); ctx.fill(); };
  bridge(xa); bridge(xb);
  // 弦（右の滑車からおもりへ）
  const sy = baseY - 30;
  const px = W - 70, py = sy + 8;
  ctx.strokeStyle = '#555';
  ctx.lineWidth = state.thick === 'thick' ? 3.5 : 1.6;
  ctx.beginPath();
  ctx.moveTo(24, sy + 4); ctx.lineTo(xa, sy);
  // 振動する部分
  const pl = state.plucked;
  const tSince = pl ? (now - pl.at) / 1000 : 99;
  const A = pl && tSince < 2 ? pl.amp * 4 * Math.exp(-tSince * 1.6) : 0;
  const phase = now / 1000 * 2 * Math.PI * 9;
  for (let i = 0; i <= 40; i++) {
    const x = xa + ((xb - xa) * i) / 40;
    ctx.lineTo(x, sy - A * Math.sin((Math.PI * i) / 40) * Math.cos(phase));
  }
  ctx.lineTo(px - 10, py - 10);
  ctx.stroke();
  // 滑車とおもり
  ctx.strokeStyle = '#555';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(px, py, 10, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(px + 10, py); ctx.lineTo(px + 10, py + 30); ctx.stroke();
  for (let i = 0; i < state.ten; i++) {
    ctx.fillStyle = '#5b6672';
    ctx.fillRect(px + 2, py + 30 + i * 18, 16, 15);
  }
  // 長さのめもり
  ctx.fillStyle = COLORS.ink;
  ctx.font = `bold 14px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.strokeStyle = COLORS.main;
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(xa, sy - 34); ctx.lineTo(xb, sy - 34); ctx.stroke();
  ctx.fillStyle = COLORS.main;
  ctx.fillText(`振動する部分 ${state.len} cm`, (xa + xb) / 2, sy - 40);
  ctx.fillStyle = COLORS.soft;
  ctx.font = `13px ${FONT}`;
  ctx.fillText(`おもり ${state.ten} 個`, px + 10, py + 30 + state.ten * 18 + 14);
}

// ---------- オシロスコープ ----------
const scope = new Plane($('scope'), { equal: false, xmin: 0, xmax: 10, ymin: -6, ymax: 6, xStep: 1, yStep: 1, pad: { l: 4, r: 4, t: 4, b: 4 } });
const sketch = new Sketch(scope, { onChange: () => redraw(), color: '#ffd166' });
const predict = predictTools(sketch, { onChange: () => redraw() });

function wave(p, color, width, now) {
  const f = freqOf(p);
  const shift = now ? (now / 1000) * 0.6 : 0;
  scope.func((t) => p.amp * Math.sin(2 * Math.PI * f * (t / 1000) + shift), { color, width });
}

function drawScope(now) {
  scope.begin();
  const { ctx } = scope;
  ctx.save();
  ctx.fillStyle = '#0f2a1f';
  ctx.fillRect(0, 0, scope.w, scope.h);
  ctx.restore();
  for (let x = 0; x <= 10; x++) scope.segment(x, -6, x, 6, { color: 'rgba(120,200,160,0.25)', width: 1 });
  for (let y = -6; y <= 6; y++) scope.segment(0, y, 10, y, { color: y === 0 ? 'rgba(120,200,160,0.55)' : 'rgba(120,200,160,0.25)', width: 1 });
  // 波形を隠すときは、予想をかけるように目もりだけ見せる
  if (lesson.scope !== 'hide') {
    if (state.keep && state.prev) wave(state.prev, 'rgba(200,200,200,0.6)', 2);
    if (state.plucked) wave(state.plucked, '#5cf2a0', 3, now);
    else scope.segment(0, 0, 10, 0, { color: '#5cf2a0', width: 2.5 });
  }
  sketch.draw();
}

function frame(now) {
  drawMono(now);
  drawScope(now);
  const pl = state.plucked;
  if (pl && (now - pl.at) / 1000 < 2.2) requestAnimationFrame(frame);
}
const redraw = redrawer(() => frame(performance.now()));

function update() {
  $('lenRange').value = state.len; $('lenVal').textContent = `${state.len} cm`;
  $('tenRange').value = state.ten; $('tenVal').textContent = `${state.ten} 個`;
  $('ampRange').value = state.amp; $('ampVal').textContent = ['', '弱い', 'やや弱い', 'ふつう', 'やや強い', '強い'][state.amp];
  document.querySelectorAll('#thickSeg button').forEach((b) => b.classList.toggle('active', b.dataset.thick === state.thick));
  $('soundChk').checked = state.sound;
  $('keepChk').checked = state.keep;
  $('scopeStage').classList.toggle('covered', lesson.scope === 'hide');
  const hidden = lesson.answer !== 'show';
  const pl = state.plucked;
  if (pl) {
    const f = freqOf(pl);
    $('readout').innerHTML = `振動数：<b></b><br>振幅：<b></b><br>画面（10 ミリ秒）の中の波の数：<b></b>`;
    const bs = $('readout').querySelectorAll('b');
    hideable(bs[0], `${fmt(f, 0)} Hz（1 秒間に ${fmt(f, 0)} 回）`, hidden);
    hideable(bs[1], `${pl.amp} 目もり`, hidden);
    hideable(bs[2], `約 ${fmt(f / 100, 1)} 個`, hidden);
  } else {
    $('readout').textContent = '「弦をはじく」を押してみよう。';
  }
  redraw();
}

// ---------- 操作 ----------

function changed() { update(); }
$('lenRange').addEventListener('input', (e) => { state.len = Number(e.target.value); changed(); });
$('tenRange').addEventListener('input', (e) => { state.ten = Number(e.target.value); changed(); });
$('ampRange').addEventListener('input', (e) => { state.amp = Number(e.target.value); changed(); });
document.querySelectorAll('#thickSeg button').forEach((b) => b.addEventListener('click', () => { state.thick = b.dataset.thick; changed(); }));
$('soundChk').addEventListener('change', (e) => { state.sound = e.target.checked; });
$('keepChk').addEventListener('change', (e) => { state.keep = e.target.checked; update(); });
$('pluckBtn').addEventListener('click', () => {
  if (state.plucked) state.prev = { ...state.plucked };
  state.plucked = { ...params(), at: performance.now() };
  playTone(freqOf(state.plucked), state.amp);
  update();
  requestAnimationFrame(frame);
});

new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('sound-wave', (v, { entered }) => {
  if (entered) {
    const num = (k, lo, hi) => (v[k] === null || v[k] === '' || !Number.isFinite(Number(v[k])) ? null : Math.max(lo, Math.min(hi, Number(v[k]))));
    if (num('len', 20, 60) !== null) state.len = Math.round(num('len', 20, 60) / 5) * 5;
    if (num('ten', 1, 4) !== null) state.ten = Math.round(num('ten', 1, 4));
    if (v.thick) state.thick = v.thick;
    if (v.clear) { state.plucked = null; state.prev = null; }
    state.keep = !!v.keep;
    // 予想は、新しくかき始めるとき・使わないときだけ消す（確かめるステップでは残してくらべる）
    if (v.predict !== 'on') sketch.clear();
  }
  const lock = v.lock;
  $('lenRange').disabled = lock === 'all' || lock === 'pitch';
  $('tenRange').disabled = lock === 'all' || lock === 'pitch';
  document.querySelectorAll('#thickSeg button').forEach((b) => { b.disabled = lock === 'all' || lock === 'pitch'; });
  $('ampRange').disabled = lock === 'all' || lock === 'amp';
  lesson.answer = v.answer;
  lesson.scope = v.scope;
  predict.apply(v.predict, entered);
  update();
});
