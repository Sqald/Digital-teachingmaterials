'use strict';

/*
 * 沸点上昇・凝固点降下（化学 (1) 溶液の性質）
 * 水：Kb 0.52、Kf 1.85、沸点 100℃、凝固点 0℃。ベンゼン：Kb 2.53、Kf 5.12、沸点 80.1℃、凝固点 5.5℃。電解質は完全に電離するとする。
 * 蒸気圧曲線は p ＝ 1.013×10⁵ exp(L(1/Tb − 1/T)) のめやす。溶液の曲線は Δtb だけ右にずらしてかく。
 * 冷却曲線：過冷却のあと凝固がはじまり、溶液は凝固が進むにつれて濃くなるので温度が下がり続ける。凝固点は直線部分をのばして求める。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const SOLV = { water: { n: '水', Kb: 0.52, Kf: 1.85, bp: 100, fp: 0, L: 4890 }, benz: { n: 'ベンゼン', Kb: 2.53, Kf: 5.12, bp: 80.1, fp: 5.5, L: 3700 } };
const SOLU = { glc: ['グルコース C₆H₁₂O₆', 180, 1], suc: ['スクロース C₁₂H₂₂O₁₁', 342, 1], nacl: ['塩化ナトリウム NaCl', 58.5, 2], cacl2: ['塩化カルシウム CaCl₂', 111, 3], naph: ['ナフタレン C₁₀H₈', 128, 1] };
const state = { solv: 'water', solu: 'glc', g: 18, w: 1000 };
const lesson = { answer: 'show', lock: false };
$('soluteSel').innerHTML = Object.entries(SOLU).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
function calc() { const S = SOLV[state.solv], [, M, i] = SOLU[state.solu], n = state.g / M, m = n / (state.w / 1000); return { S, M, i, n, m, dtb: S.Kb * m * i, dtf: S.Kf * m * i }; }
const vp = new Plane($('vp'), { equal: false, xmin: 96, xmax: 106, ymin: 0.85, ymax: 1.15, pad: { l: 40, r: 10, t: 10, b: 26 } });
const cool = new Plane($('cool'), { equal: false, xmin: 0, xmax: 10, ymin: -6, ymax: 4, pad: { l: 40, r: 10, t: 10, b: 26 } });
const pv = (T, S) => Math.exp(S.L * (1 / (S.bp + 273.15) - 1 / (T + 273.15)));
function coolCurve(t, fp, solution) {
  // 0〜2：液体が冷える、2〜3：過冷却、3〜：凝固（純溶媒は一定、溶液はゆっくり下がる）
  const T0 = fp + 4, sc = fp - 1.2;
  if (t < 2.6) return T0 - ((T0 - sc) * t) / 2.6;
  if (t < 3) return sc + ((fp - sc) * (t - 2.6)) / 0.4;
  if (t < 8.5) return solution ? fp - 0.25 * (t - 3) : fp;
  return (solution ? fp - 0.25 * 5.5 : fp) - 1.2 * (t - 8.5);
}
function draw() {
  const hidden = lesson.answer !== 'show', c = calc(), S = c.S;
  const hw = Math.max(0.4, c.dtb * 2.5), x0 = S.bp - hw, x1 = S.bp + c.dtb + hw, y0 = pv(x0, S) - 0.002, y1 = pv(x1, S) + 0.002;
  vp.setView({ xmin: x0, xmax: x1, ymin: y0, ymax: y1 }); vp.begin(); vp.grid(); vp.axes({ ox: x0, oy: y0, xFormat: (v) => `${fmt(v, 2)}℃`, yFormat: (v) => `${fmt(v, 3)}` });
  vp.text('× 1.013×10⁵ Pa', x0 + hw * 0.05, y1 - (y1 - y0) * 0.04, { size: 11, color: '#5b6672' });
  vp.segment(vp.r.xmin, 1, vp.r.xmax, 1, { color: '#9aa5b1', dash: [5, 4], width: 1.2 });
  vp.func((T) => pv(T, S), { color: '#1f2933', width: 2.5 });
  vp.func((T) => pv(T - c.dtb, S), { color: COLORS.main, width: 2.5 });
  vp.point(S.bp, 1, { r: 4, color: '#1f2933' });
  if (!hidden) { vp.point(S.bp + c.dtb, 1, { r: 5, color: COLORS.main }); const yb = 1 - (y1 - y0) * 0.12; vp.segment(S.bp, yb, S.bp + c.dtb, yb, { color: COLORS.red, width: 2 }); vp.text(`Δt ＝ ${fmt(c.dtb, 3)} K`, S.bp, yb - (y1 - y0) * 0.06, { size: 12, bold: true, color: COLORS.red }); }
  const fpS = S.fp - c.dtf;
  cool.setView({ xmin: 0, xmax: 10, ymin: Math.min(S.fp - 4, fpS - 3), ymax: S.fp + 5 }); cool.begin(); cool.grid(); cool.axes({ ox: 0, oy: cool.r.ymin, xFormat: (v) => `${v}`, yFormat: (v) => `${fmt(v, 0)}℃` });
  cool.text('時間 →', 9.8, cool.r.ymin + 0.3, { size: 11, color: '#5b6672', align: 'right' });
  cool.func((t) => coolCurve(t, S.fp, false), { color: '#1f2933', width: 2.5, from: 0, to: 10 });
  cool.func((t) => coolCurve(t, fpS, true), { color: COLORS.main, width: 2.5, from: 0, to: 10 });
  if (!hidden) { cool.segment(0.5, fpS + 0.25 * 2.5, 8.5, fpS - 0.25 * 5.5, { color: 'rgba(208,64,43,0.6)', dash: [4, 4], width: 1.5 }); cool.point(3, fpS, { r: 5, color: COLORS.red, label: `凝固点 ${fmt(fpS, 2)}℃` }); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', c = calc(), S = c.S;
  document.querySelectorAll('#solvSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.s === state.solv); b.disabled = lesson.lock && b.dataset.s !== state.solv; });
  $('soluteSel').value = state.solu; $('soluteSel').disabled = lesson.lock;
  $('gR').value = state.g; $('gV').textContent = `${fmt(state.g, 2)} g`; $('wR').value = state.w; $('wV').textContent = `${state.w} g`;
  $('calc').innerHTML = `物質量 ${fmt(state.g, 2)} ÷ ${c.M} ＝ ${fmt(c.n, 4)} mol<br>質量モル濃度 m ＝ ${fmt(c.n, 4)} ÷ ${fmt(state.w / 1000, 3)} ＝ ${fmt(c.m, 4)} mol/kg${c.i > 1 ? `<br>電離して粒子は ${c.i} 倍 → ${fmt(c.m * c.i, 4)} mol/kg` : ''}<br>沸点：<b></b><br>凝固点：<span></span>`;
  hideable($('calc').querySelector('b'), `${S.Kb} × ${fmt(c.m * c.i, 4)} ＝ ${fmt(c.dtb, 3)} K 上がって ${fmt(S.bp + c.dtb, 3)}℃`, hidden);
  hideable($('calc').querySelector('span'), `${S.Kf} × ${fmt(c.m * c.i, 4)} ＝ ${fmt(c.dtf, 3)} K 下がって ${fmt(S.fp - c.dtf, 3)}℃`, hidden);
  redraw();
}
document.querySelectorAll('#solvSeg button').forEach((b) => b.addEventListener('click', () => { state.solv = b.dataset.s; update(); }));
$('soluteSel').addEventListener('change', (e) => { state.solu = e.target.value; update(); });
for (const [id, k] of [['gR', 'g'], ['wR', 'w']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('colligative', (v, { entered }) => {
  if (entered) { if (SOLV[v.solvent]) state.solv = v.solvent; if (SOLU[v.solute]) state.solu = v.solute; for (const k of ['g', 'w']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
