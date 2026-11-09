'use strict';

/*
 * ウォーターフォールとアジャイル。機能 1 つ ＝ 10 人日の仕事として、ウォーターフォールは 要件 10%・設計 20%・実装 40%・テスト 30% を順に進め、変更が出た時点の工程に応じて手直しの仕事（要件 2・設計 5・実装 10・テスト 20 人日／件）を足す。アジャイルは 2 週間（10 人日）のスプリントで機能を 1 つずつ作り、毎回の打ち合わせの手間（%）を足し、変更はすでに作った機能なら 5 人日の作り直し、まだなら 1 人日を足す。変更の時刻は決まった種の乱数。
 */
const { $, canvas, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const state = { c: 3, f: 10, o: 15, seed: 1 };
const lesson = { answer: 'show' };
const cv = $('cv');
const PH = [['要件', 0.1, 2], ['設計', 0.2, 5], ['実装', 0.4, 10], ['テスト', 0.3, 20]];
function sim() {
  const R = rng(state.seed * 13 + state.c), base = state.f * 10, times = Array.from({ length: state.c }, () => R() * base * 0.9).sort((a, b) => a - b);
  // ウォーターフォール
  let t = 0, ci = 0; const wf = []; PH.forEach(([n, r, cost]) => { let len = base * r; const s = t; while (ci < times.length && times[ci] < t + len) { len += cost; ci++; } t += len; wf.push([n, s, t]); });
  const wfEnd = t, wfVal = [[0, 0], [wfEnd, 0], [wfEnd, state.f]];
  // アジャイル
  const sprint = 10 * (1 + state.o / 100); let at = 0, done = 0, extra = 0; const ag = [], agVal = [[0, 0]]; let cj = 0;
  while (done < state.f) { let work = 10; while (cj < times.length && times[cj] < at + sprint) { work += done > 0 && R() < 0.6 ? 5 : 1; cj++; } const len = work * (1 + state.o / 100); ag.push([at, at + len, done + 1]); at += len; done++; agVal.push([at, done]); }
  while (cj < times.length) { at += 5 * (1 + state.o / 100); cj++; }
  return { wf, wfEnd, wfVal, ag, agEnd: at, agVal, times, firstAg: ag[0][1] };
}
function draw() {
  const { ctx, W, H } = canvas(cv), S = sim(), hide = lesson.answer !== 'show', mx = Math.max(S.wfEnd, S.agEnd) * 1.05, L = 84, R = W - 10, X = (t) => L + (t / mx) * (R - L), cols = ['#1f7ad1', '#23885b', '#8e44ad', '#b4521f'];
  ctx.fillStyle = '#1f2933'; ctx.font = '700 11px sans-serif'; ctx.textAlign = 'right'; ctx.fillText('ウォーター', L - 6, 26); ctx.fillText('フォール', L - 6, 39); ctx.fillText('アジャイル', L - 6, 70);
  S.wf.forEach(([n, s, e], i) => { ctx.fillStyle = cols[i]; ctx.fillRect(X(s), 18, X(e) - X(s), 24); ctx.fillStyle = '#fff'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; if (X(e) - X(s) > 26) ctx.fillText(n, (X(s) + X(e)) / 2, 34); });
  S.ag.forEach(([s, e, k], i) => { ctx.fillStyle = i % 2 ? '#e2703a' : '#f0a070'; ctx.fillRect(X(s), 56, X(e) - X(s) - 1, 24); if (X(e) - X(s) > 14) { ctx.fillStyle = '#fff'; ctx.font = '9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(k, (X(s) + X(e)) / 2, 72); } });
  S.times.forEach((t) => { ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.moveTo(X(t), 46); ctx.lineTo(X(t) - 5, 52); ctx.lineTo(X(t) + 5, 52); ctx.fill(); });
  ctx.fillStyle = '#c0392b'; ctx.font = '9px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('▲ 仕様の変更', L, 92);
  const T2 = 104, B2 = H - 22, Y = (v) => B2 - (v / state.f) * (B2 - T2);
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L, T2); ctx.lineTo(L, B2); ctx.lineTo(R, B2); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.textAlign = 'right'; ctx.fillText(`${state.f} 機能`, L - 4, T2 + 6); ctx.fillText('使える機能', L - 4, (T2 + B2) / 2); ctx.textAlign = 'center'; [0, 0.25, 0.5, 0.75, 1].forEach((k) => ctx.fillText(`${Math.round(mx * k)} 日`, X(mx * k), H - 6));
  if (!hide) [[S.wfVal, COLORS.main], [S.agVal, COLORS.warm]].forEach(([pts, col]) => { ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.beginPath(); pts.forEach(([t, v], i) => { if (i) { ctx.lineTo(X(t), Y(pts[i - 1][1])); ctx.lineTo(X(t), Y(v)); } else ctx.moveTo(X(t), Y(v)); }); ctx.stroke(); ctx.lineWidth = 1; });
}
const redraw = redrawer(draw);
function render() {
  const S = sim(), hide = lesson.answer !== 'show', base = state.f * 10;
  $('cR').value = state.c; $('cV').textContent = `${state.c} 件`; $('fR').value = state.f; $('fV').textContent = `${state.f} 個`; $('oR').value = state.o; $('oV').textContent = `${state.o}%`;
  $('sW').textContent = hide ? '？' : `${Math.round(S.wfEnd)} 日`; $('sA').textContent = hide ? '？' : `${Math.round(S.agEnd)} 日`; $('sF').textContent = hide ? '？' : `WF ${Math.round(S.wfEnd)} 日・AG ${Math.round(S.firstAg)} 日`;
  const faster = S.wfEnd < S.agEnd ? 'ウォーターフォール' : 'アジャイル';
  $('calc').innerHTML = hide ? 'どちらが早く終わる？ 予想してから開こう。' : `もとの仕事 ${base} 人日。ウォーターフォールは変更で ${Math.round(S.wfEnd - base)} 人日ふえ、アジャイルは打ち合わせと変更で ${Math.round(S.agEnd - base)} 人日ふえた<br>全部できるのは ${faster} が早い（${Math.round(Math.abs(S.wfEnd - S.agEnd))} 日差）<br>最初の機能が使えるのは：ウォーターフォール ${Math.round(S.wfEnd)} 日目、アジャイル ${Math.round(S.firstAg)} 日目`;
  redraw();
}
[['c', 'cR'], ['f', 'fR'], ['o', 'oR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Math.round(Number(e.target.value)); render(); }));
$('newBtn').addEventListener('click', () => { state.seed++; render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('dev-process', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (num(v.c) !== null) state.c = num(v.c); if (num(v.f)) state.f = num(v.f); if (num(v.o) !== null) state.o = num(v.o); }
  render();
});
