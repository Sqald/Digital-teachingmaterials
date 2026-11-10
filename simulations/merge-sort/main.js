'use strict';

/*
 * マージソート（下から上へ：長さ 1・2・4… の組をまとめていく）。くらべる 1 回ごとを 1 コマとして記録し、再生する。
 * 記録：{ a: 配列の今の様子, lo, mid, hi, i, j（くらべている 2 つの位置）, cmp: 何回目, w: 段の幅 }
 * くらべる回数を、n·log₂n と、バブルソートの n(n−1)/2 とくらべる。
 */
const { $, canvas, seg, loop, num, rng } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const state = { n: 16, init: 'random', seed: 1, frames: [], k: 0, speed: 5 };
const lesson = { answer: 'show' };
const cv = $('cv');
function makeArray() {
  const R = rng(state.seed), a = Array.from({ length: state.n }, (_, i) => i + 1);
  if (state.init === 'reverse') return a.reverse();
  if (state.init === 'almost') { for (let k = 0; k < Math.max(1, state.n / 8); k++) { const i = R.int(state.n - 1); [a[i], a[i + 1]] = [a[i + 1], a[i]]; } return a; }
  return R.shuffle(a);
}
function record() {
  const a = makeArray(), n = a.length, F = [{ a: a.slice(), w: 0, cmp: 0 }]; let cmp = 0;
  for (let w = 1; w < n; w *= 2) for (let lo = 0; lo < n - w; lo += 2 * w) {
    const mid = lo + w, hi = Math.min(lo + 2 * w, n), L = a.slice(lo, mid), Rr = a.slice(mid, hi); let i = 0, j = 0, k = lo;
    while (i < L.length && j < Rr.length) {
      cmp++; const pickL = L[i] <= Rr[j];
      F.push({ a: a.slice(), lo, mid, hi, i: lo + i, j: mid + j, li: L[i], rj: Rr[j], pickL, w, cmp, merged: k - lo, Lr: L.slice(i), Rr: Rr.slice(j) });
      a[k++] = pickL ? L[i++] : Rr[j++];
    }
    while (i < L.length) a[k++] = L[i++]; while (j < Rr.length) a[k++] = Rr[j++];
    F.push({ a: a.slice(), lo, mid, hi, w, cmp, done: true });
  }
  F.push({ a: a.slice(), w: n, cmp, end: true });
  state.frames = F; state.k = 0;
}
const fr = () => state.frames[Math.min(state.k, state.frames.length - 1)];
function draw() {
  const { ctx, W, H } = canvas(cv); if (W < 40) return;
  const f = fr(), n = state.n, top = H * 0.62, bw = (W - 20) / n, mx = n;
  f.a.forEach((v, i) => {
    let col = '#9aa5b1';
    if (f.lo !== undefined && i >= f.lo && i < f.hi) col = i < f.mid ? COLORS.main : COLORS.warm;
    if (f.end) col = COLORS.second;
    if (!f.done && !f.end && (i === f.i || i === f.j)) col = '#1f2933';
    const h = (v / mx) * (top - 24);
    ctx.fillStyle = col; ctx.fillRect(10 + i * bw + 1, top - h, Math.max(1, bw - 2), h);
    if (bw > 16) { ctx.fillStyle = '#1f2933'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(v, 10 + i * bw + bw / 2, top + 12); }
  });
  // 分けてまとめる木（段ごとの区切り）
  const levels = Math.ceil(Math.log2(Math.max(2, n))), lh = (H - top - 24) / (levels + 1);
  for (let L = 0; L <= levels; L++) {
    const w = 2 ** L, y = top + 22 + L * lh;
    for (let lo = 0; lo < n; lo += w) {
      const hi = Math.min(n, lo + w); let col = '#e6e9ed'; // まだ
      if (w === 1 || w <= f.w || f.end) col = 'rgba(35,136,91,0.55)'; // 並び終わった組
      else if (w === 2 * f.w) { if (lo < f.lo || (lo === f.lo && f.done)) col = 'rgba(35,136,91,0.55)'; else if (lo === f.lo) col = 'rgba(226,112,58,0.6)'; } // 今まとめている組
      ctx.fillStyle = col; ctx.fillRect(10 + lo * bw + 1, y, (hi - lo) * bw - 2, Math.max(4, lh - 6));
    }
    ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'left'; if (lh > 10) ctx.fillText(`${w} こずつ`, 12, y + Math.max(4, lh - 6) - 2);
  }
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', f = fr(), n = state.n, total = state.frames[state.frames.length - 1].cmp, nlog = n * Math.log2(n), bub = (n * (n - 1)) / 2;
  $('nR').value = n; $('nV').textContent = `${n} こ`; $('spR').value = state.speed; $('spV').textContent = `${state.speed} 回/秒`;
  $('playBtn').textContent = anim.running ? '■ 止める' : '▶ 動かす';
  $('stats').innerHTML = [['くらべた回数', `${f.cmp} 回`], ['全部でくらべる回数', hide ? '？' : `${total} 回`], ['n × log₂n', `${nlog.toFixed(0)}`], ['バブルソート', `${bub} 回`]].map(([k, v]) => `<div class="stat"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
  let msg;
  if (f.end) msg = `並んだ！ くらべた回数 ${f.cmp} 回（n log₂n ＝ ${nlog.toFixed(0)} 以下、バブルソートの ${bub} 回の ${((f.cmp / bub) * 100).toFixed(0)}%）`;
  else if (f.done) msg = `${f.lo + 1}〜${f.hi} 番目をまとめ終わった（${f.w} こずつの組 2 つ → ${f.hi - f.lo} こ）`;
  else if (f.lo !== undefined) msg = `${f.w} こずつの組をまとめる：青の先頭 ${f.li} とオレンジの先頭 ${f.rj} をくらべる → ${f.pickL ? f.li : f.rj} を取り出す`;
  else msg = '「1 回くらべる」で 1 こずつ進めよう。まず 1 こずつの組を 2 こずつにまとめる。';
  const big = [100, 10000, 1000000].map((m) => `${m.toLocaleString('ja-JP')} こ：約 ${Math.round(m * Math.log2(m)).toLocaleString('ja-JP')} 回 対 ${((m * (m - 1)) / 2).toLocaleString('ja-JP')} 回`).join('<br>');
  $('calc').innerHTML = `${msg}<br><br>数がふえると（マージソート 対 バブルソート）<br>${big}`;
  redraw();
}
const anim = loop((dt) => { state.acc = (state.acc || 0) + (dt / 1000) * state.speed; while (state.acc >= 1) { state.acc -= 1; if (state.k < state.frames.length - 1) state.k++; } render(); if (state.k >= state.frames.length - 1) { render(); return false; } });
const setInit = seg('initSeg', (v) => { state.init = v; anim.stop(); record(); render(); });
$('stepBtn').addEventListener('click', () => { anim.stop(); if (state.k < state.frames.length - 1) { state.k++; while (state.k < state.frames.length - 1 && state.frames[state.k].done && state.frames[state.k + 1].done) state.k++; } render(); });
$('playBtn').addEventListener('click', () => { if (anim.running) anim.stop(); else { if (state.k >= state.frames.length - 1) state.k = 0; anim.start(); } render(); });
$('finBtn').addEventListener('click', () => { anim.stop(); state.k = state.frames.length - 1; render(); });
$('newBtn').addEventListener('click', () => { anim.stop(); state.seed++; record(); render(); });
$('nR').addEventListener('input', (e) => { state.n = Number(e.target.value); anim.stop(); record(); render(); });
$('spR').addEventListener('input', (e) => { state.speed = Number(e.target.value); render(); });
new ResizeObserver(redraw).observe(cv);
record(); render();
window.Steps.init('merge-sort', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    anim.stop();
    if (num(v.n) !== null) state.n = num(v.n);
    if (['random', 'reverse', 'almost'].includes(v.init)) { state.init = v.init; setInit(v.init); }
    record();
    if (v.finish) state.k = state.frames.length - 1;
  }
  render();
});
