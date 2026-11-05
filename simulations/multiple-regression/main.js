'use strict';

/*
 * 重回帰分析（情報Ⅱ (3)）。かき氷屋の架空のデータ。真の式は 売上 ＝ −60 ＋ 8×気温 ＋ 45×休日 − 55×雨 ＋ 誤差。
 * 正規方程式をガウスの消去法で解く。別の種で作った新しいデータでも誤差を計算する。
 */
const { $, canvas, chart, seg, range, rng, num } = window.Kit;
const { hideable, redrawer, COLORS, fmt } = window.Plot;
const VARS = [
  { k: 'temp', name: '気温（℃）' }, { k: 'hol', name: '休日（1＝休日）' }, { k: 'rain', name: '雨（1＝雨）' }, { k: 'tempHol', name: '気温 × 休日（交互作用）' },
  { k: 'noise1', name: 'でたらめな数 1（サイコロ）' }, { k: 'noise2', name: 'でたらめな数 2（前の日のくじ）' }, { k: 'noise3', name: 'でたらめな数 3（通行人の靴の色）' },
];
const state = { use: new Set(['temp']), seed: 1, plot: 'fit', log: [], pT: 30, pW: false, pR: false };
const lesson = { answer: 'show' };
const cv = $('cv');
function gen(seed, n) { const R = rng(seed), out = []; for (let i = 0; i < n; i++) { const temp = 14 + R() * 22, hol = R() < 0.3 ? 1 : 0, rain = R() < 0.25 ? 1 : 0, o = { temp, hol, rain, tempHol: temp * hol, noise1: R.int(6) + 1, noise2: R() * 10, noise3: R.int(5) }; o.y = -60 + 8 * temp + 45 * hol - 55 * rain + R.normal() * 22; out.push(o); } return out; }
function solve(A, b) { const n = b.length, M = A.map((r, i) => [...r, b[i]]); for (let i = 0; i < n; i++) { let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r; [M[i], M[p]] = [M[p], M[i]]; if (Math.abs(M[i][i]) < 1e-9) continue; for (let r = 0; r < n; r++) if (r !== i) { const f = M[r][i] / M[i][i]; for (let c = i; c <= n; c++) M[r][c] -= f * M[i][c]; } } return M.map((r, i) => (Math.abs(r[i]) < 1e-9 ? 0 : r[n] / r[i])); }
function fit(train, keys) { const X = train.map((o) => [1, ...keys.map((k) => o[k])]), d = keys.length + 1, A = Array.from({ length: d }, () => new Array(d).fill(0)), b = new Array(d).fill(0); X.forEach((x, n) => { for (let i = 0; i < d; i++) { b[i] += x[i] * train[n].y; for (let j = 0; j < d; j++) A[i][j] += x[i] * x[j]; } }); return solve(A, b); }
const predict = (c, keys, o) => c[0] + keys.reduce((s, k, i) => s + c[i + 1] * o[k], 0);
function stats() {
  const keys = VARS.filter((v) => state.use.has(v.k)).map((v) => v.k), train = gen(state.seed, 40), test = gen(state.seed + 1000, 200), c = fit(train, keys), my = train.reduce((a, o) => a + o.y, 0) / train.length;
  const sse = train.reduce((a, o) => a + (o.y - predict(c, keys, o)) ** 2, 0), sst = train.reduce((a, o) => a + (o.y - my) ** 2, 0), n = train.length, p = keys.length;
  return { keys, c, train, r2: 1 - sse / sst, ar2: 1 - (sse / (n - p - 1)) / (sst / (n - 1)), rmse: Math.sqrt(sse / n), trmse: Math.sqrt(test.reduce((a, o) => a + (o.y - predict(c, keys, o)) ** 2, 0) / test.length) };
}
function draw() {
  const { ctx, W, H } = canvas(cv), s = stats(), hidden = lesson.answer !== 'show';
  if (state.plot === 'fit') { const pts = s.train.map((o) => [predict(s.c, s.keys, o), o.y]); const lim = [-50, 320]; chart(ctx, { x: 0, y: 0, w: W, h: H }, { x: lim, y: lim, xLabel: '予測した売上', yLabel: '実際の売上', padL: 42, series: [{ data: [lim, lim], color: '#9aa5b1', dash: [5, 4], width: 1.5 }, ...(hidden ? [] : [{ data: pts, color: COLORS.main, noLine: true, dots: 4 }])] }); }
  else { const pts = s.train.map((o) => [predict(s.c, s.keys, o), o.y - predict(s.c, s.keys, o)]); chart(ctx, { x: 0, y: 0, w: W, h: H }, { x: [-50, 320], y: [-100, 100], xLabel: '予測した売上', yLabel: '残差（実際 − 予測）', padL: 42, series: [{ data: [[-50, 0], [320, 0]], color: '#9aa5b1', width: 1.5 }, ...(hidden ? [] : [{ data: pts, color: COLORS.warm, noLine: true, dots: 4 }])] }); }
}
const redraw = redrawer(draw);
function update() {
  const s = stats(), hidden = lesson.answer !== 'show', names = Object.fromEntries(VARS.map((v) => [v.k, v.name.replace(/（.*/, '')]));
  $('eq').innerHTML = `売上 ＝ ${fmt(s.c[0], 1)}${s.keys.map((k, i) => ` ${s.c[i + 1] >= 0 ? '＋' : '−'} ${fmt(Math.abs(s.c[i + 1]), 2)}×${names[k]}`).join('')}`;
  hideable($('rmse'), `${s.rmse.toFixed(1)} 個`, hidden); hideable($('r2'), s.r2.toFixed(3), hidden); hideable($('ar2'), s.ar2.toFixed(3), hidden); hideable($('test'), `${s.trmse.toFixed(1)} 個`, hidden);
  $('log').innerHTML = `<tr><th>変数</th><th class="num">R²</th><th class="num">調整 R²</th><th class="num">新データ誤差</th></tr>${state.log.map((l) => `<tr><td>${l.v}</td><td class="num">${l.r}</td><td class="num">${l.a}</td><td class="num">${l.t}</td></tr>`).join('')}`;
  $('pT').value = state.pT; $('pTV').textContent = `${state.pT}℃`; $('pW').checked = state.pW; $('pR').checked = state.pR;
  const o = { temp: state.pT, hol: state.pW ? 1 : 0, rain: state.pR ? 1 : 0, tempHol: state.pT * (state.pW ? 1 : 0), noise1: 3.5, noise2: 5, noise3: 2 };
  $('pred').innerHTML = `予測：約 <b>${Math.max(0, Math.round(predict(s.c, s.keys, o)))}</b> 個<br><span class="note">今の式に数を入れて計算した（でたらめな数は平均を入れた）</span>`;
  redraw();
}
function record() { const s = stats(), label = s.keys.map((k) => VARS.find((v) => v.k === k).name.replace(/（.*/, '').replace('でたらめな数 ', '乱')).join('・') || '（なし）'; if (state.log[state.log.length - 1]?.v === label) return; state.log.push({ v: label, r: s.r2.toFixed(3), a: s.ar2.toFixed(3), t: s.trmse.toFixed(1) }); if (state.log.length > 8) state.log.shift(); }
function renderVars() { const b = $('vars'); b.innerHTML = ''; VARS.forEach((v) => { const l = document.createElement('label'); l.className = 'check'; l.innerHTML = `<input type="checkbox" ${state.use.has(v.k) ? 'checked' : ''} aria-label="${v.name}">${v.name}`; l.querySelector('input').addEventListener('change', (e) => { if (e.target.checked) state.use.add(v.k); else state.use.delete(v.k); record(); update(); }); b.append(l); }); }
seg('plotSeg', (v) => { state.plot = v; redraw(); });
$('seedBtn').addEventListener('click', () => { state.seed++; state.log = []; record(); update(); });
$('clearLog').addEventListener('click', () => { state.log = []; update(); });
range('pT', (v) => { state.pT = Math.round(v); update(); }); $('pW').addEventListener('change', (e) => { state.pW = e.target.checked; update(); }); $('pR').addEventListener('change', (e) => { state.pR = e.target.checked; update(); });
new ResizeObserver(redraw).observe(cv);
renderVars(); record(); update();
window.Steps.init('multiple-regression', (v, { entered }) => {
  if (entered) { if (v.vars !== undefined && v.vars !== null && v.vars !== '') { state.use = new Set(String(v.vars).split(',').map((x) => x.trim()).filter(Boolean)); renderVars(); record(); } if (num(v.seed) !== null) state.seed = num(v.seed); }
  lesson.answer = v.answer;
  update();
});
