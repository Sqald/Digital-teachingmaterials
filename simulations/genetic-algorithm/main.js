'use strict';

/*
 * 進化で答えを探す（遺伝的アルゴリズム）。適応度＝目標と一致する文字の数。トーナメント選択（3 体）・一点交叉・1 文字ごとの突然変異で次の世代を作る。最良の 1 体はそのまま残す（エリート）。選択を切ると親はでたらめに選ぶ。
 */
const { $, canvas, rng, loop, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const AL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ ';
const state = { target: 'HELLO WORLD', n: 100, mut: 2, sel: true, cross: true, pop: [], gen: 0, hist: [], seed: 1, done: false };
const lesson = { answer: 'show' };
const cv = $('cv');
let R = rng(1);
const fit = (s) => { let f = 0; for (let i = 0; i < s.length; i++) if (s[i] === state.target[i]) f++; return f; };
const rnd = () => Array.from({ length: state.target.length }, () => AL[R.int(AL.length)]).join('');
function reset() { R = rng(state.seed); state.pop = Array.from({ length: state.n }, rnd); state.gen = 0; state.hist = []; state.done = false; record(); }
function record() { const f = state.pop.map(fit); state.hist.push([Math.max(...f), f.reduce((a, b) => a + b, 0) / f.length]); state.done = Math.max(...f) === state.target.length; }
function pick(F) { if (!state.sel) return state.pop[R.int(state.pop.length)]; let b = R.int(state.pop.length); for (let k = 0; k < 2; k++) { const c = R.int(state.pop.length); if (F[c] > F[b]) b = c; } return state.pop[b]; }
function step() {
  const F = state.pop.map(fit), bi = F.indexOf(Math.max(...F)), next = [state.pop[bi]];
  while (next.length < state.n) {
    const a = pick(F), b = pick(F); let c = a;
    if (state.cross) { const cut = 1 + R.int(a.length - 1); c = a.slice(0, cut) + b.slice(cut); }
    c = [...c].map((ch) => (R() < state.mut / 100 ? AL[R.int(AL.length)] : ch)).join('');
    next.push(c);
  }
  state.pop = next; state.gen++; record();
}
function draw() {
  const { ctx, W, H } = canvas(cv), Hs = state.hist, n = Math.max(20, Hs.length - 1), L = 30, X = (i) => L + (i / n) * (W - L - 8), Y = (v) => H - 18 - (v / state.target.length) * (H - 30);
  ctx.strokeStyle = '#e6e9ed'; [0, 0.5, 1].forEach((k) => { ctx.beginPath(); ctx.moveTo(L, Y(k * state.target.length)); ctx.lineTo(W - 8, Y(k * state.target.length)); ctx.stroke(); });
  ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(state.target.length, L - 4, Y(state.target.length)); ctx.fillText('0', L - 4, Y(0));
  [[0, COLORS.warm], [1, COLORS.main]].forEach(([k, c]) => { ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.beginPath(); Hs.forEach((h, i) => { if (i) ctx.lineTo(X(i), Y(h[k])); else ctx.moveTo(X(i), Y(h[k])); }); ctx.stroke(); });
  ctx.lineWidth = 1; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = COLORS.warm; ctx.fillText('一番よい点', L + 4, 2); ctx.fillStyle = COLORS.main; ctx.fillText('平均の点', L + 74, 2); ctx.fillStyle = '#5b6672'; ctx.textAlign = 'right'; ctx.fillText(`世代 ${Hs.length - 1}`, W - 8, H - 14);
}
const redraw = redrawer(draw);
const mark = (s) => [...s].map((ch, i) => (ch === state.target[i] ? `<span class="hit">${ch === ' ' ? '·' : ch}</span>` : ch === ' ' ? '·' : ch)).join('');
function render() {
  const hide = lesson.answer !== 'show', F = state.pop.map(fit), order = state.pop.map((s, i) => [s, F[i]]).sort((a, b) => b[1] - a[1]), best = order[0];
  $('nR').value = state.n; $('nV').textContent = state.n; $('mR').value = state.mut; $('mV').textContent = `${state.mut}%`; $('selC').checked = state.sel; $('xC').checked = state.cross;
  $('best').innerHTML = mark(best[0]); $('sGen').textContent = `${state.gen}`; $('sBest').textContent = hide ? '？' : `${best[1]} ／ ${state.target.length}`;
  $('pop').innerHTML = order.slice(0, 20).map(([s, f]) => `<div>${mark(s)}  ${f}</div>`).join('');
  $('calc').innerHTML = `でたらめに 1 つ作って全部当たる確率 ＝ 1 ÷ 27<sup>${state.target.length}</sup> ≒ 1 ÷ ${window.Kit.big(27 ** state.target.length)}<br>ここまでに作った個体 ${(state.n * (state.gen + 1)).toLocaleString()} 個${state.done ? `<br><span class="pill ok">完成</span> ${state.gen} 世代で目標の文ができた` : ''}`;
  redraw();
}
const anim = loop(() => { for (let k = 0; k < 2; k++) if (!state.done && state.gen < 2000) step(); render(); if (state.done || state.gen >= 2000) { $('playBtn').textContent = '進化させる'; return false; } });
$('playBtn').addEventListener('click', () => { if (anim.running) { anim.stop(); $('playBtn').textContent = '進化させる'; } else { anim.start(); $('playBtn').textContent = '止める'; } });
$('stepBtn').addEventListener('click', () => { step(); render(); });
$('resetBtn').addEventListener('click', () => { anim.stop(); $('playBtn').textContent = '進化させる'; state.seed++; reset(); render(); });
$('tIn').addEventListener('change', (e) => { const t = e.target.value.toUpperCase().replace(/[^A-Z ]/g, '').slice(0, 30); if (t.length >= 2) { state.target = t; reset(); render(); } });
$('nR').addEventListener('input', (e) => { state.n = Math.round(Number(e.target.value)); reset(); render(); });
$('mR').addEventListener('input', (e) => { state.mut = Number(e.target.value); render(); });
$('selC').addEventListener('change', (e) => { state.sel = e.target.checked; render(); });
$('xC').addEventListener('change', (e) => { state.cross = e.target.checked; render(); });
new ResizeObserver(redraw).observe(cv);
$('tIn').value = state.target; reset(); render();
window.Steps.init('genetic-algorithm', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { anim.stop(); $('playBtn').textContent = '進化させる'; if (v.target) { state.target = v.target.toUpperCase().replace(/[^A-Z ]/g, ''); $('tIn').value = state.target; } if (num(v.n)) state.n = num(v.n); if (num(v.mut) !== null) state.mut = num(v.mut); if (v.sel) state.sel = v.sel === 'on'; if (v.cross) state.cross = v.cross === 'on'; reset(); }
  render();
});
