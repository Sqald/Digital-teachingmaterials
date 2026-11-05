'use strict';

/*
 * A/B テスト（情報Ⅱ (2)）
 * 2 つの比率の差の z 検定（両側）で p 値を求める。必要な人数の目安は α＝5%、検出力 80%。
 */
const { $, canvas, chart, seg, range, rng, num } = window.Kit;
const { hideable, redrawer, COLORS, FONT } = window.Plot;
const erf = (x) => { const s = Math.sign(x), a = Math.abs(x), t = 1 / (1 + 0.5 * a), r = 1 - t * Math.exp(-a * a - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))); return s * r; };
const pOf = (nA, xA, nB, xB) => { if (!nA || !nB) return { z: 0, p: 1 }; const a = xA / nA, b = xB / nB, q = (xA + xB) / (nA + nB), se = Math.sqrt(q * (1 - q) * (1 / nA + 1 / nB)); if (!se) return { z: 0, p: 1, se: 0 }; const z = (b - a) / se; return { z, se, p: 1 - erf(Math.abs(z) / Math.SQRT2) }; };
const state = { mode: 'run', pa: 0.08, pb: 0.1, nA: 0, xA: 0, nB: 0, xB: 0, hist: [], reveal: false, base: 10, eff: 2, seed: 3, aa: null };
const lesson = { answer: 'show' };
let R = rng(3);
const cv = $('cv');
function newExp() { R = rng(state.seed++ * 31); state.pa = 0.05 + R() * 0.1; state.pb = R() < 0.3 ? state.pa : state.pa + 0.01 + R() * 0.03; state.nA = state.xA = state.nB = state.xB = 0; state.hist = []; state.reveal = false; update(); }
function add(n) { for (let i = 0; i < n; i++) { if (R() < 0.5) { state.nA++; if (R() < state.pa) state.xA++; } else { state.nB++; if (R() < state.pb) state.xB++; } if ((i + 1) % Math.max(1, Math.floor(n / 25)) === 0) state.hist.push([state.nA + state.nB, state.nA ? state.xA / state.nA : 0, state.nB ? state.xB / state.nB : 0]); } update(); }
function runAA() { const r = rng(state.seed++), res = []; for (let k = 0; k < 100; k++) { let a = 0, b = 0; const n = 500; for (let i = 0; i < n; i++) { if (r() < 0.1) a++; if (r() < 0.1) b++; } res.push(pOf(n, a, n, b).p); } state.aa = res; update(); }
function draw() {
  if (state.mode === 'run') {
    const { ctx, W, H } = canvas(cv), h = state.hist, xm = Math.max(200, state.nA + state.nB), ym = Math.max(0.2, ...h.map((p) => Math.max(p[1], p[2]))) * 1.1, hidden = lesson.answer !== 'show';
    chart(ctx, { x: 0, y: 0, w: W, h: H }, { x: [0, xm], y: [0, ym], xLabel: '集めた人数', yLabel: 'クリック率', padL: 44, yFmt: (v) => `${Math.round(v * 100)}%`, series: [{ data: h.map((p) => [p[0], p[1]]), color: COLORS.main }, { data: h.map((p) => [p[0], p[2]]), color: COLORS.warm }, ...(state.reveal ? [{ data: [[0, state.pa], [xm, state.pa]], color: COLORS.main, dash: [4, 4], width: 1 }, { data: [[0, state.pb], [xm, state.pb]], color: COLORS.warm, dash: [4, 4], width: 1 }] : [])] });
  } else if (state.mode === 'aa' && state.aa) {
    const { ctx, W, H } = canvas($('aaCv')), s = Math.min((W - 8) / 20, (H - 8) / 5);
    state.aa.forEach((p, i) => { const sig = p < 0.05; ctx.fillStyle = sig ? COLORS.red : '#dfe3e8'; ctx.fillRect(4 + (i % 20) * s, 4 + Math.floor(i / 20) * s, s - 2, s - 2); ctx.fillStyle = sig ? '#fff' : COLORS.soft; ctx.font = `${Math.max(9, s * 0.28)}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.toFixed(2).slice(1), 4 + (i % 20) * s + (s - 2) / 2, 4 + Math.floor(i / 20) * s + (s - 2) / 2); });
  }
}
const redraw = redrawer(draw);
const needN = () => { const p1 = state.base / 100, p2 = p1 + state.eff / 100, q = (p1 + p2) / 2, n = ((1.96 * Math.sqrt(2 * q * (1 - q)) + 0.84 * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) ** 2) / (p2 - p1) ** 2; return Math.ceil(n); };
function update() {
  $('runBox').hidden = state.mode !== 'run'; $('aaBox').hidden = state.mode !== 'aa'; $('calcBox').hidden = state.mode !== 'calc';
  let a = [state.nA, state.xA], b = [state.nB, state.xB];
  if (state.mode === 'calc') { a = [Number($('nA').value) || 0, Number($('xA').value) || 0]; b = [Number($('nB').value) || 0, Number($('xB').value) || 0]; }
  const rA = a[0] ? a[1] / a[0] : 0, rB = b[0] ? b[1] / b[0] : 0, t = pOf(a[0], a[1], b[0], b[1]), hidden = lesson.answer !== 'show';
  $('aStat').textContent = `${a[1]} / ${a[0]} 人 ＝ ${(rA * 100).toFixed(1)}%`; $('bStat').textContent = `${b[1]} / ${b[0]} 人 ＝ ${(rB * 100).toFixed(1)}%`;
  $('diff').textContent = `${((rB - rA) * 100).toFixed(2)} ポイント`;
  hideable($('pv'), t.p < 0.0001 ? '0.0001 未満' : t.p.toFixed(4), hidden);
  $('work').innerHTML = t.se ? `A ＝ ${(rA * 100).toFixed(2)}%、B ＝ ${(rB * 100).toFixed(2)}%<br>z ＝ 差 ÷ 標準誤差 ＝ ${(rB - rA).toFixed(4)} ÷ ${t.se.toFixed(4)} ＝ <b>${t.z.toFixed(2)}</b>` : '人を集めよう。';
  $('verdict').innerHTML = !a[0] || !b[0] || hidden ? 'どちらがよい？ 差は本物？' : t.p < 0.05 ? `<span class="pill ok">差があるといえそう</span>（${rB > rA ? 'B' : 'A'} がよい）` : '<span class="pill warn">偶然かもしれない</span> まだ差があるとはいえない';
  $('truth').textContent = state.reveal ? `本当は A ${(state.pa * 100).toFixed(1)}%、B ${(state.pb * 100).toFixed(1)}%` : '本当の確率は隠してある';
  $('baseR').value = state.base; $('baseV').textContent = `${state.base}%`; $('effR').value = state.eff; $('effV').textContent = `${state.eff} ポイント`;
  $('need').innerHTML = `${state.base}% を ${state.base + state.eff}% に上げた差を見つけるには、1 つのページに約 <b>${needN().toLocaleString('ja-JP')}</b> 人（有意水準 5%・検出力 80%）`;
  if (state.aa) { const c = state.aa.filter((p) => p < 0.05).length; $('aaRes').innerHTML = `赤が「差がある」と出た実験：<b>${c} 回</b>／100 回。本当は差がなくても、5% くらいは偶然そう出る。これをたくさんためして 1 つだけ報告すると、うそになる。`; } else $('aaRes').textContent = '';
  redraw();
}
const setMode = seg('modeSeg', (v) => { state.mode = v; if (v === 'aa' && !state.aa) runAA(); update(); });
$('add100').addEventListener('click', () => add(100)); $('add1000').addEventListener('click', () => add(1000)); $('newBtn').addEventListener('click', newExp);
$('revealBtn').addEventListener('click', () => { state.reveal = true; update(); }); $('aaBtn').addEventListener('click', runAA);
for (const i of ['nA', 'xA', 'nB', 'xB']) $(i).addEventListener('input', update);
range('baseR', (v) => { state.base = v; update(); }); range('effR', (v) => { state.eff = v; update(); });
new ResizeObserver(redraw).observe(cv); new ResizeObserver(redraw).observe($('aaCv'));
newExp();
window.Steps.init('ab-test', (v, { entered }) => {
  if (entered) { if (v.mode) { state.mode = v.mode; setMode(v.mode); } if (num(v.seed) !== null) { state.seed = num(v.seed); newExp(); } if (num(v.base)) state.base = num(v.base); if (num(v.eff)) state.eff = num(v.eff); }
  lesson.answer = v.answer;
  update();
});
