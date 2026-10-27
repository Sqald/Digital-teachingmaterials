'use strict';

/*
 * 平衡定数の計算（化学 (2) 化学平衡）
 * 反応の進んだ量 x（右向きを正）を二分法で求める：Q(x) ＝ K。x の範囲は物質量が負にならない所。
 * K：H₂ ＋ I₂ ⇄ 2HI は 64（約 450℃ の教科書の値）、酢酸エチルの生成は 4.0、N₂O₄ ⇄ 2NO₂ は 0.20 mol/L（めやす）。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const RX = [
  { n: 'H₂ ＋ I₂ ⇄ 2HI（K ＝ 64）', sp: ['H₂', 'I₂', 'HI'], co: [-1, -1, 2], K: 64, n0: [1, 1, 0], V: 10, col: ['#7a8a9a', '#9a4ab0', '#c86a3a'], unit: '（単位なし）' },
  { n: 'CH₃COOH ＋ C₂H₅OH ⇄ CH₃COOC₂H₅ ＋ H₂O（K ＝ 4.0）', sp: ['酢酸', 'エタノール', '酢酸エチル', '水'], co: [-1, -1, 1, 1], K: 4, n0: [1, 1, 0, 0], V: 1, col: ['#c8a640', '#1f7ad1', '#2f9a4a', '#5bb0e0'], unit: '（単位なし）' },
  { n: 'N₂O₄ ⇄ 2NO₂（K ＝ 0.20 mol/L）', sp: ['N₂O₄', 'NO₂'], co: [-1, 2], K: 0.2, n0: [1, 0], V: 1, col: ['#c9b48a', '#a0501e'], unit: 'mol/L' },
];
const state = { rx: 0, n0: [1, 1, 0, 0], V: 10 };
const lesson = { answer: 'show', lock: false };
$('rxSel').innerHTML = RX.map((r, i) => `<option value="${i}">${r.n}</option>`).join('');
function Q(R, n) { let num = 1, den = 1; R.co.forEach((c, i) => { const conc = n[i] / state.V; if (c > 0) num *= conc ** c; else den *= conc ** -c; }); return den === 0 ? Infinity : num / den; }
function solve() {
  const R = RX[state.rx], n0 = state.n0.slice(0, R.sp.length);
  let lo = -Infinity, hi = Infinity; R.co.forEach((c, i) => { const lim = -n0[i] / c; if (c < 0) hi = Math.min(hi, lim); else lo = Math.max(lo, lim); });
  const g = (x) => Math.log(Q(R, n0.map((v, i) => v + R.co[i] * x))) - Math.log(R.K);
  let a = lo + 1e-12, b = hi - 1e-12; for (let k = 0; k < 200; k++) { const m = (a + b) / 2, gm = g(m); if (Number.isNaN(gm)) break; if (gm > 0) b = m; else a = m; }
  const x = (a + b) / 2; return { x, n: n0.map((v, i) => Math.max(0, v + R.co[i] * x)), n0, q0: Q(R, n0) };
}
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show', R = RX[state.rx], S = solve();
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height; ctx.clearRect(0, 0, W, H);
  const mx = Math.max(...S.n0, ...S.n, 0.5), base = H - 34, sc = (H - 70) / mx, k = R.sp.length, gw = W / 2 - 30, bw = Math.min(46, gw / k - 10);
  [['はじめ', S.n0, false], ['平衡', S.n, hidden]].forEach(([t, arr, hid], g) => { const x0 = 20 + g * (W / 2); ctx.fillStyle = '#1f2933'; ctx.font = `700 13px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(t, x0 + gw / 2, 16); arr.forEach((v, i) => { const x = x0 + i * (gw / k) + (gw / k - bw) / 2, h = hid ? 0 : v * sc; ctx.fillStyle = R.col[i]; ctx.fillRect(x, base - h, bw, h); if (hid) { ctx.strokeStyle = '#c3cad2'; ctx.strokeRect(x, base - 30, bw, 30); } ctx.fillStyle = '#1f2933'; ctx.font = `11px ${Plot.FONT}`; ctx.fillText(R.sp[i], x + bw / 2, base + 14); ctx.fillText(hid ? '？' : fmt(v, 3), x + bw / 2, base - h - 4); }); });
  ctx.fillStyle = '#5b6672'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText('物質量〔mol〕', 20, H - 6);
  ctx.font = `700 20px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#9aa5b1'; ctx.fillText('⇒', W / 2, H / 2);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', R = RX[state.rx], S = solve(), k = R.sp.length;
  $('rxSel').value = state.rx; $('rxSel').disabled = lesson.lock;
  for (let i = 0; i < 4; i++) { const row = $(`n${i}R`).closest('.slider'); row.hidden = i >= k; if (i < k) { $(`n${i}Name`).textContent = R.sp[i]; $(`n${i}R`).value = state.n0[i]; $(`n${i}V`).textContent = `${fmt(state.n0[i], 2)} mol`; } }
  $('vR').value = state.V; $('vV').textContent = `${fmt(state.V, 1)} L`;
  const xs = (c) => (c === -1 ? '−x' : c === 1 ? '＋x' : c > 0 ? `＋${c}x` : `${c}x`);
  const cell = (v) => (hidden ? '？' : fmt(v, 4));
  $('tbl').innerHTML = `<table class="tbl"><tr><th></th>${R.sp.map((s) => `<th>${s}</th>`).join('')}</tr><tr><th>はじめ〔mol〕</th>${S.n0.map((v) => `<td>${fmt(v, 2)}</td>`).join('')}</tr><tr><th>変化〔mol〕</th>${R.co.map((c) => `<td>${xs(c)}</td>`).join('')}</tr><tr><th>平衡〔mol〕</th>${S.n.map((v) => `<td>${cell(v)}</td>`).join('')}</tr><tr><th>濃度〔mol/L〕</th>${S.n.map((v) => `<td>${cell(v / state.V)}</td>`).join('')}</tr></table>`;
  const dir = !Number.isFinite(S.q0) ? '左へ（生成物だけなので）' : S.q0 < R.K ? '右へ' : S.q0 > R.K ? '左へ' : 'すでに平衡';
  $('calc').innerHTML = `K ＝ ${R.K} ${R.unit}<br>はじめの Q ＝ ${Number.isFinite(S.q0) ? fmt(S.q0, 4) : '∞'} → 反応が進む向き：<b></b><br>反応した量 x：<span></span>`;
  hideable($('calc').querySelector('b'), dir, hidden);
  hideable($('calc').querySelector('span'), `${fmt(S.x, 4)} mol（K の式に入れて解く）`, hidden);
  redraw();
}
$('rxSel').addEventListener('change', (e) => { state.rx = Number(e.target.value); const R = RX[state.rx]; state.n0 = [...R.n0, 0, 0].slice(0, 4); state.V = R.V; update(); });
for (let i = 0; i < 4; i++) $(`n${i}R`).addEventListener('input', (e) => { state.n0[i] = Number(e.target.value); update(); });
$('vR').addEventListener('input', (e) => { state.V = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('equilibrium-constant', (v, { entered }) => {
  if (entered) {
    const x = Number(v.reaction); if (v.reaction !== null && v.reaction !== '' && v.reaction !== undefined && Number.isFinite(x)) { state.rx = Math.max(0, Math.min(RX.length - 1, Math.round(x))); const R = RX[state.rx]; state.n0 = [...R.n0, 0, 0].slice(0, 4); state.V = R.V; }
    if (v.amounts) String(v.amounts).split(',').forEach((s, i) => { const y = Number(s); if (i < 4 && Number.isFinite(y)) state.n0[i] = y; });
    const V = Number(v.V); if (v.V !== null && v.V !== '' && v.V !== undefined && Number.isFinite(V) && V > 0) state.V = V;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
