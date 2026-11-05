'use strict';

/*
 * 色の表し方（情報Ⅰ (2)）
 * RGB の値から色と 16 進コードを出す。お題の色に合わせるゲームで、3 色の混ざり方を手で覚える。
 */
const { $, canvas, seg, rng, num } = window.Kit;
const { hideable, redrawer, FONT } = window.Plot;
const state = { mode: 'rgb', c: [255, 128, 0], t: [64, 160, 200], bits: 8, seed: 7, hits: 0 };
const lesson = { answer: 'show', game: true };
let R = rng(state.seed);
const hex = (a) => '#' + a.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
const quant = (v) => { if (state.bits >= 8) return Math.round(v); const L = 2 ** state.bits - 1; return Math.round(Math.round((v / 255) * L) / L * 255); };
const shown = () => state.c.map(quant);
// CMY は値の意味が逆（インクの量）
const rgbOf = (slider) => (state.mode === 'rgb' ? slider : slider.map((v) => 255 - v));
const css = (a) => `rgb(${a.map(Math.round).join(',')})`;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const cv = $('cv');
function draw() {
  const { ctx, W, H } = canvas(cv), cols = state.mode === 'rgb' ? [[255, 0, 0], [0, 255, 0], [0, 0, 255]] : [[0, 255, 255], [255, 0, 255], [255, 255, 0]], names = state.mode === 'rgb' ? ['R', 'G', 'B'] : ['C', 'M', 'Y'];
  const r = Math.min(H * 0.32, W * 0.15), cx = W / 2, cy = H * 0.5, pos = [[cx - r * 0.65, cy - r * 0.4], [cx + r * 0.65, cy - r * 0.4], [cx, cy + r * 0.62]];
  ctx.fillStyle = state.mode === 'rgb' ? '#000' : '#fff'; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = state.mode === 'rgb' ? 'lighter' : 'multiply';
  const vals = shown();
  pos.forEach(([x, y], i) => { const k = vals[i] / 255; ctx.fillStyle = state.mode === 'rgb' ? css(cols[i].map((v) => v * k)) : css(cols[i].map((v) => 255 - (255 - v) * k)); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); });
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = state.mode === 'rgb' ? '#fff' : '#1f2933'; ctx.font = `700 14px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(names[0], pos[0][0] - r * 0.55, pos[0][1] - r * 0.45); ctx.fillText(names[1], pos[1][0] + r * 0.55, pos[1][1] - r * 0.45); ctx.fillText(names[2], pos[2][0], pos[2][1] + r * 0.7);
  ctx.textAlign = 'left'; ctx.fillText(state.mode === 'rgb' ? '光を足す（加法混色）' : 'インクを重ねる（減法混色）', 12, 16);
}
const redraw = redrawer(draw);
function update() {
  const names = state.mode === 'rgb' ? ['R（赤）', 'G（緑）', 'B（青）'] : ['C（シアン）', 'M（マゼンタ）', 'Y（イエロー）'];
  const vals = shown(), rgb = rgbOf(vals);
  [0, 1, 2].forEach((i) => { $(`n${i}`).textContent = names[i]; $(`r${i}`).value = state.c[i]; $(`v${i}`).textContent = vals[i]; });
  $('mineBox').style.background = css(rgb);
  const light = rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114 > 140;
  $('mineBox').style.color = light ? '#1f2933' : '#fff';
  $('mineBox').textContent = hex(rgb);
  if (document.activeElement !== $('hexIn')) $('hexIn').value = hex(rgb);
  $('targetBox').style.background = css(state.t);
  const d = dist(rgb, state.t), score = Math.max(0, Math.round(100 - (d / 441.7) * 100 * 2.2));
  $('score').textContent = d < 12 ? `ぴったり！ ${score} 点` : `近さ ${score} 点`;
  $('score').className = `pill ${d < 12 ? 'ok' : ''}`;
  $('calc').innerHTML = `${hex(rgb)} の読み方<br>${rgb.map((v, i) => `<span class="mono">${hex(rgb).slice(1 + i * 2, 3 + i * 2)}</span>（16 進）＝ ${Math.floor(v / 16)}×16＋${v % 16} ＝ <b>${Math.round(v)}</b>`).join('<br>')}`;
  const n = 2 ** state.bits;
  $('bitR').value = state.bits; $('bitV').textContent = `${state.bits} ビット`;
  $('bitsCalc').innerHTML = `1 色 ${n} 段階 → 全部で ${n}<sup>3</sup> ＝ <b id="cnt"></b> 色<br>1 画素 ${state.bits}×3 ＝ ${state.bits * 3} ビット。1920×1080 の画像は <b id="mb"></b>`;
  hideable($('cnt'), (n ** 3).toLocaleString('ja-JP'), lesson.answer !== 'show');
  hideable($('mb'), `${((1920 * 1080 * state.bits * 3) / 8 / 1e6).toFixed(1)} MB（圧縮なし）`, lesson.answer !== 'show');
  redraw();
}
const newTarget = () => { state.t = [R.int(256), R.int(256), R.int(256)]; state.c = state.mode === 'rgb' ? [128, 128, 128] : [128, 128, 128]; update(); };
[0, 1, 2].forEach((i) => $(`r${i}`).addEventListener('input', (e) => { state.c[i] = Number(e.target.value); update(); }));
$('hexIn').addEventListener('input', (e) => { const m = e.target.value.trim().match(/^#?([0-9a-fA-F]{6})$/); if (m) { const a = [0, 2, 4].map((k) => parseInt(m[1].slice(k, k + 2), 16)); state.c = state.mode === 'rgb' ? a : a.map((v) => 255 - v); update(); } });
$('newBtn').addEventListener('click', newTarget);
$('answerBtn').addEventListener('click', () => { state.c = state.mode === 'rgb' ? state.t.slice() : state.t.map((v) => 255 - v); state.bits = 8; update(); });
$('bitR').addEventListener('input', (e) => { state.bits = Number(e.target.value); update(); });
const setMode = seg('modeSeg', (v) => { const rgb = rgbOf(state.c); state.mode = v; state.c = v === 'rgb' ? rgb : rgb.map((x) => 255 - x); update(); });
new ResizeObserver(redraw).observe(cv);
update();
window.Steps.init('color-model', (v, { entered }) => {
  if (entered) {
    if (v.mode) { state.mode = v.mode; setMode(v.mode); }
    if (num(v.seed) !== null) R = rng(num(v.seed));
    if (v.hex) { const m = String(v.hex).match(/^#?([0-9a-fA-F]{6})$/); if (m) state.c = [0, 2, 4].map((k) => parseInt(m[1].slice(k, k + 2), 16)); }
    if (num(v.bits)) state.bits = num(v.bits);
    if (v.newTarget) newTarget();
  }
  lesson.answer = v.answer;
  update();
});
