'use strict';

/*
 * ヘスの法則とエンタルピー（化学 (2) 化学反応とエネルギー）
 * はじめ（H ＝ 0 とする）→ とちゅう（ΔH₁）→ おわり（ΔH₁ ＋ ΔH₂）。道 A の ΔH ＝ ΔH₁ ＋ ΔH₂ になることを図で見せる。
 * 「求める」に指定した 1 つの値を隠す（unknown：a・1・2）。値は 25℃・1.013×10⁵ Pa の一般的な値（kJ）。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const EX = [
  { n: '炭素の燃焼 C → CO → CO₂', s: ['C（黒鉛）＋ O₂', 'CO ＋ ½O₂', 'CO₂'], d1: -111, d2: -283, ask: 'a', note: 'C が CO で止まる反応だけを起こすのはむずかしい。測れる 2 つから求める。' },
  { n: '水の生成 H₂ → H₂O（気）→ H₂O（液）', s: ['H₂ ＋ ½O₂', 'H₂O（気）', 'H₂O（液）'], d1: -242, d2: -44, ask: 'a', note: '水蒸気が凝縮するときにも熱が出る（蒸発エンタルピー 44 kJ/mol）。' },
  { n: 'メタンの生成（燃焼エンタルピーから）', s: ['C ＋ 2H₂ ＋ 2O₂', 'CH₄ ＋ 2O₂', 'CO₂ ＋ 2H₂O（液）'], d1: -75, d2: -891, ask: '1', note: 'C と H₂ から CH₄ を直接つくる反応は測れない。燃焼エンタルピー（C −394、H₂ −286 × 2、CH₄ −891）から求める。' },
  { n: '中和と溶解 NaOH（固）→ NaOH aq → 中和', s: ['NaOH（固）＋ HCl aq', 'NaOH aq ＋ HCl aq', 'NaCl aq ＋ H₂O'], d1: -44, d2: -56, ask: '2', note: '固体の NaOH を塩酸に入れたときの熱 ＝ 溶解の熱 ＋ 中和の熱。' },
];
const state = { ex: 0, path: 'both', d1: -111, d2: -283 };
const lesson = { answer: 'show', lock: false };
$('exSel').innerHTML = EX.map((e, i) => `<option value="${i}">${e.n}</option>`).join('');
const cv = $('plane'), ctx = cv.getContext('2d');
const sg = (v) => (v > 0 ? `＋${fmt(v, 0)}` : v < 0 ? `−${fmt(-v, 0)}` : '0');
function draw() {
  const hidden = lesson.answer !== 'show', E = EX[state.ex], ask = E.ask;
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height; ctx.clearRect(0, 0, W, H);
  const h = [0, state.d1, state.d1 + state.d2], lo = Math.min(...h, -50), hi = Math.max(...h, 50), Y = (v) => H * 0.1 + ((hi - v) / (hi - lo)) * H * 0.75;
  const xs = [W * 0.08, W * 0.4, W * 0.62];
  ctx.strokeStyle = '#9aa5b1'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(30, H * 0.05); ctx.lineTo(30, H * 0.92); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText('H（エンタルピー）↑', 34, H * 0.05);
  E.s.forEach((name, i) => { const y = Y(h[i]), x = xs[i]; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + W * 0.28, y); ctx.stroke(); ctx.fillStyle = '#1f2933'; ctx.font = `700 13px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText(name, x + 4, y - 6); });
  const arrow = (x, y0, y1, col, label) => { ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke(); const d = Math.sign(y1 - y0) || 1; ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x - 7, y1 - d * 12); ctx.lineTo(x + 7, y1 - d * 12); ctx.closePath(); ctx.fill(); ctx.font = `700 13px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText(label, x + 10, (y0 + y1) / 2 + 4); };
  const lab = (key, v, pre) => `${pre} ${hidden && ask === key ? '？' : `${sg(v)} kJ`}`;
  if (state.path !== 'a') { arrow(xs[1] + W * 0.05, Y(h[0]), Y(h[1]), COLORS.main, lab('1', state.d1, 'ΔH₁')); arrow(xs[2] + W * 0.05, Y(h[1]), Y(h[2]), COLORS.second, lab('2', state.d2, 'ΔH₂')); ctx.strokeStyle = 'rgba(31,122,209,0.4)'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(xs[0] + W * 0.28, Y(h[0])); ctx.lineTo(xs[1] + W * 0.05, Y(h[0])); ctx.stroke(); ctx.setLineDash([]); }
  if (state.path !== 'b') { ctx.strokeStyle = 'rgba(208,64,43,0.4)'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(xs[0] + W * 0.05, Y(h[2])); ctx.lineTo(xs[2], Y(h[2])); ctx.stroke(); ctx.setLineDash([]); arrow(xs[0] + W * 0.05, Y(h[0]), Y(h[2]), COLORS.red, lab('a', h[2], 'ΔH（道 A）')); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', E = EX[state.ex], tot = state.d1 + state.d2;
  $('exSel').value = state.ex; $('exSel').disabled = lesson.lock;
  document.querySelectorAll('#pathSeg button').forEach((b) => b.classList.toggle('active', b.dataset.p === state.path));
  $('s1R').value = state.d1; $('s1V').textContent = E.ask === '1' && hidden ? '？' : `${sg(state.d1)} kJ`; $('s2R').value = state.d2; $('s2V').textContent = E.ask === '2' && hidden ? '？' : `${sg(state.d2)} kJ`;
  $('s1R').disabled = lesson.lock; $('s2R').disabled = lesson.lock;
  const known = E.ask === 'a' ? `ΔH ＝ ΔH₁ ＋ ΔH₂ ＝ (${sg(state.d1)}) ＋ (${sg(state.d2)})` : E.ask === '1' ? `ΔH₁ ＝ ΔH − ΔH₂ ＝ (${sg(tot)}) − (${sg(state.d2)})` : `ΔH₂ ＝ ΔH − ΔH₁ ＝ (${sg(tot)}) − (${sg(state.d1)})`;
  const ans = E.ask === 'a' ? tot : E.ask === '1' ? state.d1 : state.d2;
  $('calc').innerHTML = `${E.ask === 'a' ? '道 B の 2 つの値から道 A を求める' : E.ask === '1' ? 'ΔH（道 A）と ΔH₂ から ΔH₁ を求める' : 'ΔH（道 A）と ΔH₁ から ΔH₂ を求める'}<br>${E.ask === 'a' ? '' : `道 A の ΔH ＝ ${sg(tot)} kJ<br>`}<b></b><br>${E.note}`;
  hideable($('calc').querySelector('b'), `${known} ＝ ${sg(ans)} kJ`, hidden);
  redraw();
}
$('exSel').addEventListener('change', (e) => { state.ex = Number(e.target.value); state.d1 = EX[state.ex].d1; state.d2 = EX[state.ex].d2; snaps(); update(); });
document.querySelectorAll('#pathSeg button').forEach((b) => b.addEventListener('click', () => { state.path = b.dataset.p; update(); }));
for (const [id, k] of [['s1R', 'd1'], ['s2R', 'd2']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('realBtn').addEventListener('click', () => { state.d1 = EX[state.ex].d1; state.d2 = EX[state.ex].d2; update(); });
function snaps() { $('s1R').dataset.snap = String(EX[state.ex].d1); $('s2R').dataset.snap = String(EX[state.ex].d2); }
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
snaps(); update();

window.Steps.init('hess-law', (v, { entered }) => {
  if (entered) { const x = Number(v.example); if (v.example !== null && v.example !== '' && v.example !== undefined && Number.isFinite(x)) { state.ex = Math.max(0, Math.min(EX.length - 1, Math.round(x))); state.d1 = EX[state.ex].d1; state.d2 = EX[state.ex].d2; } if (['a', 'b', 'both'].includes(v.path)) state.path = v.path; snaps(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
