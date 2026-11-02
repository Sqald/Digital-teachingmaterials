'use strict';

/*
 * 音のデジタル化（標本化・量子化）（情報Ⅰ (2) デジタル化）
 * もとの音：y ＝ sin(2πft)（倍音をまぜると ＋ 0.35 sin(2π·3ft)）。見る時間は 5 ミリ秒。
 * 標本化：1 ÷ 標本化周波数 ごとに値を取り出す。量子化：−1.35〜1.35 を 2^ビット 段階に分け、いちばん近い段階に丸める。
 * 再現：次の標本点まで同じ値を保つ（階段の形）。データ量 ＝ 標本化周波数 × ビット数 × 秒数 × チャンネル数。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const VIEW = 5; // ミリ秒
const state = { f: 440, fs: 8000, bits: 3, sec: 60, ch: 1, harm: false, orig: true };
const lesson = { graph: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: VIEW, ymin: -1.6, ymax: 1.6, xLabel: '時間（ミリ秒）', yLabel: '波の高さ', pad: { l: 34, r: 10, t: 10, b: 24 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const wave = (ms) => { const t = ms / 1000; return Math.sin(2 * Math.PI * state.f * t) + (state.harm ? 0.35 * Math.sin(2 * Math.PI * 3 * state.f * t) : 0); };
const levels = () => 2 ** state.bits;
const quant = (y) => { const L = levels(), step = 2.7 / (L - 1 || 1); if (L === 1) return 0; return Math.max(-1.35, Math.min(1.35, -1.35 + Math.round((y + 1.35) / step) * step)); };
function samples() { const dt = 1000 / state.fs, out = []; for (let t = 0; t <= VIEW + 1e-9; t += dt) out.push([t, wave(t), quant(wave(t))]); return out; }

function draw() {
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0 });
  // 量子化の段階（多すぎるときはかかない）
  if (levels() <= 32) { const L = levels(), step = 2.7 / (L - 1 || 1); for (let k = 0; k < L; k++) plane.segment(0, -1.35 + k * step, VIEW, -1.35 + k * step, { color: 'rgba(31,122,209,0.12)', width: 1 }); }
  if (state.orig) plane.func(wave, { color: '#9aa5b1', width: 2 });
  sketch.draw();
  if (lesson.graph !== 'hide') {
    const S = samples(), dt = 1000 / state.fs, pts = [];
    S.forEach(([t, , q]) => { pts.push([t, q], [Math.min(VIEW, t + dt), q]); });
    plane.poly(pts, { color: COLORS.main, width: 2.5 });
    if (S.length <= 260) S.forEach(([t, y]) => plane.point(t, y, { color: COLORS.warm, r: 3 }));
  }
}
const redraw = redrawer(draw);
const size = (bits) => { const B = bits / 8; return B >= 1024 * 1024 ? `${fmt(B / 1024 / 1024, 2)} MB` : B >= 1024 ? `${fmt(B / 1024, 1)} KB` : `${fmt(B, 0)} B`; };
function update() {
  $('fR').value = state.f; $('fV').textContent = `${fmt(state.f, 0)} Hz`; $('sR').value = state.fs; $('sV').textContent = `${fmt(state.fs / 1000, 1)} kHz`; $('bR').value = state.bits; $('bV').textContent = `${state.bits} ビット`; $('tR').value = state.sec; $('tV').textContent = `${fmt(state.sec, 0)} 秒`;
  document.querySelectorAll('#chSeg button').forEach((b) => b.classList.toggle('active', Number(b.dataset.c) === state.ch));
  $('harmChk').checked = state.harm; $('origChk').checked = state.orig;
  ['sR', 'bR'].forEach((id) => { $(id).disabled = lesson.lock; });
  $('graphStage').classList.toggle('covered', lesson.graph === 'hide');
  const bits = state.fs * state.bits * state.sec * state.ch, nyq = state.fs / 2, top = state.harm ? state.f * 3 : state.f;
  $('calc').innerHTML = `5 ミリ秒の標本点：${samples().length} こ、段階：2^${state.bits} ＝ ${levels().toLocaleString()} 段階<br>データ量：<b></b><br><span></span>`;
  hideable($('calc').querySelector('b'), `${state.fs.toLocaleString()} × ${state.bits} × ${state.sec} × ${state.ch} ＝ ${bits.toLocaleString()} ビット ＝ ${size(bits)}`, lesson.graph === 'hide');
  $('calc').querySelector('span').textContent = top > nyq ? `⚠ ${fmt(top, 0)} Hz の音は、標本化周波数の半分（${fmt(nyq, 0)} Hz）をこえるので正しく再現できない` : `再現できる音の高さは ${fmt(nyq, 0)} Hz まで`;
  redraw();
}
const bind = (id, k, f = Number) => $(id).addEventListener('input', (e) => { state[k] = f(Number(e.target.value)); update(); });
bind('fR', 'f'); bind('sR', 'fs', (v) => Math.round(v)); bind('bR', 'bits', (v) => Math.round(v)); bind('tR', 'sec', (v) => Math.round(v));
document.querySelectorAll('#chSeg button').forEach((b) => b.addEventListener('click', () => { state.ch = Number(b.dataset.c); update(); }));
$('harmChk').addEventListener('change', (e) => { state.harm = e.target.checked; update(); });
$('origChk').addEventListener('change', (e) => { state.orig = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('sound-digital', (v, { entered }) => {
  if (entered) {
    if (num(v.f) !== null) state.f = Math.max(100, Math.min(2000, num(v.f)));
    if (num(v.fs) !== null) state.fs = Math.max(1000, Math.min(48000, Math.round(num(v.fs))));
    if (num(v.bits) !== null) state.bits = Math.max(1, Math.min(16, Math.round(num(v.bits))));
    if (typeof v.harm === 'boolean') state.harm = v.harm;
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.lock = !!v.lock;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});
