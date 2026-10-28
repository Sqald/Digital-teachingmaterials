'use strict';

/*
 * わり算の筆算（算数 小3〜小4）
 * 日本の筆算の形：わる数）わられる数、商は上。上の位から、わる数以上になったところから商を立てる。
 * 手順を「書くもの」の列にして、step 番目までをかく。
 */

const { hideable, COLORS, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { a: 756, b: 3, step: 0 };
const lesson = { answer: 'show', lock: false };
function plan() {
  const D = String(state.a).split('').map(Number), v = state.b, W = []; let cur = 0, started = false, row = 2;
  D.forEach((d, i) => {
    cur = cur * 10 + d;
    if (!started && cur < v && i < D.length - 1) return;
    if (started) { const pv = W[W.length - 1]; if (pv.rem === 0) pv.zero = true; W.push({ k: 'おろす', row: row - 1, col: i, text: String(d), cur }); }
    started = true;
    const q = Math.floor(cur / v), p = q * v, rem = cur - p;
    W.push({ k: 'たてる', row: 0, col: i, text: String(q), q, cur });
    W.push({ k: 'かける', row, col: i, text: String(p), line: true, p });
    W.push({ k: 'ひく', row: row + 1, col: i, text: String(rem), rem });
    cur = rem; row += 2;
  });
  return W;
}
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, P = plan(), digs = String(state.a).length, rows = Math.max(...P.map((w) => w.row), 2) + 2, cs = Math.min(W / (digs + 5), H / (rows + 1.5), 64), bw = String(state.b).length * cs, x0 = (W - (digs * cs + bw + cs)) / 2 + bw + cs * 0.6, y0 = cs * 0.6;
  ctx.clearRect(0, 0, W, H); ctx.font = `700 ${Math.round(cs * 0.7)}px ui-monospace, monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const X = (col) => x0 + (col + 0.5) * cs, Y = (row) => y0 + (row + 0.5) * cs;
  ctx.fillStyle = '#1f2933'; String(state.a).split('').forEach((d, i) => ctx.fillText(d, X(i), Y(1))); ctx.textAlign = 'right'; ctx.fillText(String(state.b), x0 - cs * 0.35, Y(1)); ctx.textAlign = 'center';
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x0 - cs * 0.15, Y(1) + cs * 0.5); ctx.quadraticCurveTo(x0 + cs * 0.1, Y(1), x0 - cs * 0.15, y0 + cs); ctx.lineTo(x0 + digs * cs + cs * 0.2, y0 + cs); ctx.stroke();
  P.slice(0, state.step).forEach((w, i) => {
    const cur = i === state.step - 1; ctx.fillStyle = cur ? COLORS.red : '#1f2933';
    if (w.zero && i < state.step - 1 && P[i + 1] && P[i + 1].k === 'おろす' && i + 1 < state.step) return;
    const s = w.text, end = w.col; for (let k = 0; k < s.length; k++) ctx.fillText(s[k], X(end - (s.length - 1 - k)), Y(w.row));
    if (w.line) { ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(X(end - s.length + 1) - cs * 0.5, Y(w.row) + cs * 0.5); ctx.lineTo(X(end) + cs * 0.5, Y(w.row) + cs * 0.5); ctx.stroke(); }
    if (cur && w.k === 'おろす') { ctx.strokeStyle = 'rgba(208,64,43,0.6)'; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(X(w.col), Y(1) + cs * 0.4); ctx.lineTo(X(w.col), Y(w.row) - cs * 0.4); ctx.stroke(); ctx.setLineDash([]); }
  });
  ctx.textBaseline = 'alphabetic';
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', P = plan(), done = state.step >= P.length, q = Math.floor(state.a / state.b), r = state.a % state.b, w = P[state.step - 1];
  $('aR').value = state.a; $('aV').textContent = state.a; $('bR').value = state.b; $('bV').textContent = state.b; $('aR').disabled = $('bR').disabled = lesson.lock;
  $('prevBtn').disabled = state.step <= 0; $('nextBtn').disabled = done;
  document.querySelectorAll('#kinds span').forEach((s) => s.classList.toggle('on', !!w && s.dataset.k === w.k));
  const say = !w ? '「つぎへ」をおして はじめよう' : w.k === 'たてる' ? `${w.cur} の中に ${state.b} はいくつ？ → ${w.q} をたてる` : w.k === 'かける' ? `${state.b} × ${P[state.step - 2].q} ＝ ${w.p}` : w.k === 'ひく' ? `${P[state.step - 3].cur} − ${P[state.step - 2].p} ＝ ${w.rem}` : `つぎの位の ${w.text} をおろして ${w.cur}`;
  $('calc').innerHTML = `${say}<br>こたえ：<b></b>`;
  hideable($('calc').querySelector('b'), `${state.a} ÷ ${state.b} ＝ ${q}${r ? ` あまり ${r}` : ''}<br>たしかめ：${state.b} × ${q}${r ? ` ＋ ${r}` : ''} ＝ ${state.a}`, hidden && !done);
  redraw();
}
$('nextBtn').addEventListener('click', () => { state.step++; update(); });
$('prevBtn').addEventListener('click', () => { state.step = Math.max(0, state.step - 1); update(); });
$('allBtn').addEventListener('click', () => { state.step = plan().length; update(); });
for (const [id, k] of [['aR', 'a'], ['bR', 'b']]) $(id).addEventListener('input', (e) => { state[k] = Math.round(Number(e.target.value)); state.step = 0; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('long-division', (v, { entered }) => {
  if (entered) { for (const k of ['a', 'b']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = Math.round(x); } state.step = 0; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
