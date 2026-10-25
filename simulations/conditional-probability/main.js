'use strict';

/*
 * 条件付き確率（数A (2) 確率）
 * 10000 人のうち、病気の割合 p、病気の人が陽性になる確率（感度）se、病気でない人が陰性になる確率（特異度）sp。
 * 病気で陽性 TP ＝ 10000 p se、病気でないのに陽性 FP ＝ 10000 (1 − p)(1 − sp)。
 * P(病気 | 陽性) ＝ TP ÷ (TP ＋ FP)（ベイズの定理）。
 */

const { hideable, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { p: 1, se: 90, sp: 95, pos: false };
const lesson = { answer: 'show', lock: false };
const COL = { tp: '#d0402b', fn: '#f2b6a8', fp: '#8a4fd1', tn: '#d9dee4' };
function counts() {
  const N = 10000, sick = (N * state.p) / 100, tp = (sick * state.se) / 100, fn = sick - tp, fp = ((N - sick) * (100 - state.sp)) / 100, tn = N - sick - fp;
  return { N, sick, tp, fn, fp, tn, ppv: tp / (tp + fp), npv: tn / (tn + fn) };
}
function setup(c) { const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; c.width = Math.max(1, r.width * dpr); c.height = Math.max(1, r.height * dpr); const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, r.width, r.height); return { x, W: r.width, H: r.height }; }
function draw() {
  const k = counts();
  // 点（1000 個 ＝ 10 人ずつ）
  let { x, W, H } = setup($('dots'));
  const cols = 40, rows = 25, cw = W / cols, ch = H / rows, n = { tp: Math.round(k.tp / 10), fn: Math.round(k.fn / 10), fp: Math.round(k.fp / 10) };
  n.tn = 1000 - n.tp - n.fn - n.fp;
  const order = [...Array(n.tp).fill('tp'), ...Array(n.fn).fill('fn'), ...Array(n.fp).fill('fp'), ...Array(Math.max(0, n.tn)).fill('tn')];
  order.forEach((t, i) => { const c = i % cols, r = Math.floor(i / cols); const dim = state.pos && (t === 'fn' || t === 'tn'); x.fillStyle = COL[t]; x.globalAlpha = dim ? 0.15 : 1; x.beginPath(); x.arc((c + 0.5) * cw, (r + 0.5) * ch, Math.min(cw, ch) * 0.38, 0, Math.PI * 2); x.fill(); });
  x.globalAlpha = 1;
  // 面積図
  ({ x, W, H } = setup($('area')));
  const S = Math.min(W, H) - 30, ox = 24, oy = 6, ps = state.p / 100, hs = Math.max(S * ps, 2);
  x.fillStyle = COL.tp; x.fillRect(ox, oy, S * state.se / 100, hs);
  x.fillStyle = COL.fn; x.fillRect(ox + S * state.se / 100, oy, S * (1 - state.se / 100), hs);
  x.fillStyle = COL.fp; x.fillRect(ox, oy + hs, S * (1 - state.sp / 100), S - hs);
  x.fillStyle = COL.tn; x.fillRect(ox + S * (1 - state.sp / 100), oy + hs, S * state.sp / 100, S - hs);
  if (state.pos) { x.fillStyle = 'rgba(255,255,255,0.75)'; x.fillRect(ox + S * state.se / 100, oy, S * (1 - state.se / 100), hs); x.fillRect(ox + S * (1 - state.sp / 100), oy + hs, S * state.sp / 100, S - hs); }
  x.strokeStyle = '#1f2933'; x.lineWidth = 1.5; x.strokeRect(ox, oy, S, S);
  x.fillStyle = '#1f2933'; x.font = `11px ${Plot.FONT}`; x.save(); x.translate(12, oy + hs / 2); x.rotate(-Math.PI / 2); x.textAlign = 'center'; x.fillText('病気', 0, 0); x.restore();
  x.save(); x.translate(12, oy + hs + (S - hs) / 2); x.rotate(-Math.PI / 2); x.textAlign = 'center'; x.fillText('病気でない', 0, 0); x.restore();
  x.textAlign = 'center'; x.fillText('← 陽性 ｜ 陰性 →', ox + S / 2, oy + S + 16);
}
const redraw = redrawer(draw);
function update() {
  const k = counts(), hidden = lesson.answer !== 'show';
  for (const [id, key, u] of [['pR', 'p', '％'], ['seR', 'se', '％'], ['spR', 'sp', '％']]) { $(id).value = state[key]; $(id.replace('R', 'V')).textContent = `${fmt(state[key], 1)}${u}`; $(id).disabled = lesson.lock; }
  $('posChk').checked = state.pos;
  const r = (v) => fmt(v, 0);
  $('calc').innerHTML = `10000 人のうち<br>病気で陽性：${r(k.tp)} 人　病気でないのに陽性：${r(k.fp)} 人<br>陽性の人：${r(k.tp)} ＋ ${r(k.fp)} ＝ ${r(k.tp + k.fp)} 人<br><b>陽性のとき本当に病気の確率</b><br>${r(k.tp)} ÷ ${r(k.tp + k.fp)} ＝ <span></span><br><small>陰性のとき本当に病気でない確率：<i></i></small>`;
  hideable($('calc').querySelector('span'), `${fmt(k.ppv * 100, 1)}％`, hidden);
  hideable($('calc').querySelector('i'), `${fmt(k.npv * 100, 2)}％`, hidden);
  redraw();
}
for (const [id, key] of [['pR', 'p'], ['seR', 'se'], ['spR', 'sp']]) $(id).addEventListener('input', (e) => { state[key] = Number(e.target.value); update(); });
$('posChk').addEventListener('change', (e) => { state.pos = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('conditional-probability', (v, { entered }) => {
  if (entered) {
    for (const [k, key, lo, hi] of [['prev', 'p', 0.1, 50], ['sens', 'se', 50, 100], ['spec', 'sp', 50, 100]]) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[key] = Math.max(lo, Math.min(hi, x)); }
    state.pos = !!v.posOnly;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
