'use strict';

/*
 * 一次不等式と連立不等式（数Ⅰ (1) 一次不等式）
 * 一次不等式 ax ＋ b ＜ cx ＋ d → (a − c)x ＜ d − b。a − c が負なら、わったときに不等号の向きが変わる。
 * 連立：上の不等式と x ≧ e の共通部分。
 * 整数解の個数：2 ＜ x ＜ a（または x ≦ a）の整数解は 3, 4, …。ちょうど K 個になる a の範囲は
 *   x ＜ a のとき K ＋ 2 ＜ a ≦ K ＋ 3、x ≦ a のとき K ＋ 2 ≦ a ＜ K ＋ 3（はしをふくむかどうかが大事）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 'one', a: 3, b: -2, c: 1, d: 4, e: -1, ia: 5.5, K: 3, eq: false };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: -10, xmax: 10, ymin: -1.2, ymax: 2.2, pad: { l: 10, r: 10, t: 6, b: 6 } });
const cpl = new Plane($('cntC'), { equal: false, xmin: 1, xmax: 10, ymin: 0, ymax: 8, pad: { l: 34, r: 10, t: 8, b: 24 } });
const cf = (v) => (v === 1 ? '' : v === -1 ? '−' : fmt(v, 1));
const s = (v) => (v >= 0 ? `＋ ${fmt(v, 1)}` : `− ${fmt(-v, 1)}`);
function one() {
  const A = state.a - state.c, B = state.d - state.b;
  if (A === 0) return { text: 0 < B ? 'すべての実数' : '解なし', iv: 0 < B ? [-Infinity, Infinity] : null, A, B };
  const x0 = B / A;
  return A > 0 ? { text: `x ＜ ${fmt(x0, 3)}`, iv: [-Infinity, x0], open: [true, true], A, B, x0 } : { text: `x ＞ ${fmt(x0, 3)}`, iv: [x0, Infinity], A, B, x0 };
}
function sys() {
  const o = one();
  if (!o.iv) return { text: '解なし', iv: null, o };
  const lo = Math.max(o.iv[0], state.e), hi = o.iv[1];
  if (lo >= hi && !(lo === state.e && hi > lo)) return { text: '解なし（共通部分がない）', iv: null, o };
  const loStr = lo === state.e ? `${fmt(state.e, 2)} ≦ x` : `${fmt(lo, 3)} ＜ x`;
  return { text: hi === Infinity ? (lo === state.e ? `x ≧ ${fmt(state.e, 2)}` : `x ＞ ${fmt(lo, 3)}`) : `${loStr} ＜ ${fmt(hi, 3)}`, iv: [lo, hi], o };
}
function ints() { const out = []; for (let n = 3; n <= 30; n++) if (state.eq ? n <= state.ia : n < state.ia) out.push(n); return out; }

function numberLine() {
  plane.begin();
  plane.segment(-10, 0, 10, 0, { color: COLORS.ink, width: 2 });
  for (let x = -10; x <= 10; x++) { plane.segment(x, -0.1, x, 0.1, { color: COLORS.ink, width: 1.2 }); plane.text(String(x).replace('-', '−'), x, -0.45, { align: 'center', size: 11 }); }
}
function band(lo, hi, y, col, openLo, openHi) {
  const a = Math.max(-10, lo), b = Math.min(10, hi);
  if (a > b) return;
  plane.poly([[a, 0], [a, y], [b, y], [b, 0]].filter((p, i) => (i === 0 || i === 1 ? lo > -10 : true) && (i === 2 || i === 3 ? hi < 10 : true)), { color: col, width: 2.5 });
  plane.segment(a, y, b, y, { color: col, width: 2.5 });
  plane.rect(a, 0, b, y, { fill: col === COLORS.main ? 'rgba(31,122,209,0.12)' : col === COLORS.red ? 'rgba(208,64,43,0.12)' : 'rgba(226,112,58,0.3)' });
  if (lo > -10) plane.point(lo, 0, { r: 6, color: col, hollow: openLo });
  if (hi < 10) plane.point(hi, 0, { r: 6, color: col, hollow: openHi });
}
function draw() {
  const hidden = lesson.answer !== 'show';
  numberLine();
  if (state.mode === 'one' && !hidden) { const o = one(); if (o.iv) band(o.iv[0], o.iv[1], 1.2, COLORS.main, true, true); }
  if (state.mode === 'sys') {
    const r = sys();
    if (!hidden) {
      if (r.o.iv) band(r.o.iv[0], r.o.iv[1], 0.9, COLORS.main, true, true);
      band(state.e, Infinity, 1.6, COLORS.red, false, true);
      if (r.iv) band(r.iv[0], r.iv[1], 0.35, COLORS.warm, r.iv[0] !== state.e, true);
    } else band(state.e, Infinity, 1.6, COLORS.red, false, true);
  }
  if (state.mode === 'int') {
    band(2, state.ia, 1.0, COLORS.main, true, !state.eq);
    plane.text(`a ＝ ${fmt(state.ia, 1)}`, state.ia, 1.0, { dy: -12, align: 'center', size: 13, bold: true, color: COLORS.main });
    if (!hidden) for (const n of ints()) plane.point(n, 0, { r: 7, color: COLORS.warm });
    drawCount(hidden);
  }
}
function drawCount(hidden) {
  cpl.begin(); cpl.grid(); cpl.axes({ ox: 1, oy: 0, xFormat: () => '', yFormat: () => '' });
  const { ctx } = cpl;
  ctx.save(); ctx.font = `10px ${Plot.FONT}`; ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center';
  for (let a = 1; a <= 10; a++) ctx.fillText(`a＝${a}`, cpl.X(a), cpl.h - 6);
  ctx.textAlign = 'right'; for (let k = 0; k <= 8; k += 2) ctx.fillText(`${k}個`, cpl.pad.l - 3, cpl.Y(k) + 3);
  ctx.restore();
  // 階段（はしの白丸・黒丸）
  if (!hidden) for (let k = 0; k <= 7; k++) {
    const lo = k + 2, hi = k + 3;
    if (hi < 1 || lo > 10) continue;
    const a = Math.max(1, lo), b = Math.min(10, hi);
    cpl.segment(a, k, b, k, { color: k === state.K ? COLORS.red : COLORS.main, width: k === state.K ? 4 : 2.5 });
    if (lo >= 1) cpl.point(lo, k, { r: 5, color: k === state.K ? COLORS.red : COLORS.main, hollow: !state.eq });
    if (hi <= 10) cpl.point(hi, k, { r: 5, color: k === state.K ? COLORS.red : COLORS.main, hollow: state.eq });
  }
  cpl.segment(state.ia, 0, state.ia, 8, { color: COLORS.warm, width: 1.5, dash: [4, 4] });
}
const redraw = redrawer(draw);

function update() {
  const hidden = lesson.answer !== 'show';
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('oneCtl').hidden = state.mode === 'int'; $('intCtl').hidden = state.mode !== 'int'; $('eRow').hidden = state.mode !== 'sys'; $('cntWrap').hidden = state.mode !== 'int';
  for (const k of ['a', 'b', 'c', 'd', 'e']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = fmt(state[k], 2); $(`${k}R`).disabled = lesson.lock; }
  $('iaR').value = state.ia; $('iaV').textContent = fmt(state.ia, 2); $('kR').value = state.K; $('kV').textContent = `${state.K} 個`; $('eqChk').checked = state.eq;
  $('kR').disabled = $('eqChk').disabled = lesson.lock;
  const l1 = `${cf(state.a)}x ${s(state.b)} ＜ ${cf(state.c)}x ${s(state.d)}`;
  $('ineq1').innerHTML = state.mode === 'sys' ? `<span style="color:#1f7ad1">① ${l1}</span><br><span style="color:#d0402b">② x ≧ e</span>` : `<span style="color:#1f7ad1">${l1}</span>`;
  $('ineq3').textContent = `2 ＜ x ${state.eq ? '≦' : '＜'} a の整数解`;
  let html = '';
  if (state.mode !== 'int') {
    const o = one();
    html = `${l1}<br>${fmt(state.a, 1)}x − ${fmt(state.c, 1)}x ＜ ${fmt(state.d, 1)} − (${fmt(state.b, 1)})<br>${cf(o.A)}x ＜ ${fmt(o.B, 1)}<br>${o.A < 0 ? `<small style="color:#d0402b">${fmt(o.A, 1)}（負の数）でわるので、不等号の向きが変わる</small><br>` : ''}①の解：<b></b>`;
    if (state.mode === 'sys') html += `<br>②の解：x ≧ ${fmt(state.e, 2)}<br>連立不等式の解：<i></i>`;
    $('calc').innerHTML = html;
    hideable($('calc').querySelector('b'), o.text, hidden);
    if (state.mode === 'sys') hideable($('calc').querySelector('i'), sys().text, hidden);
  } else {
    const list = ints(), K = state.K;
    html = `今の整数解：<b></b>（<span></span>）<br>ちょうど ${K} 個になる a の範囲：<i></i><br><small>はしの a でちょうど何個か、白丸・黒丸で確かめよう</small>`;
    $('calc').innerHTML = html;
    hideable($('calc').querySelector('b'), list.length ? list.join(', ') : 'なし', hidden);
    hideable($('calc').querySelector('span'), `${list.length} 個`, hidden);
    hideable($('calc').querySelector('i'), state.eq ? `${K + 2} ≦ a ＜ ${K + 3}` : `${K + 2} ＜ a ≦ ${K + 3}`, hidden);
  }
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
for (const k of ['a', 'b', 'c', 'd', 'e']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('iaR').addEventListener('input', (e) => { state.ia = Number(e.target.value); update(); });
$('kR').addEventListener('input', (e) => { state.K = Number(e.target.value); update(); });
$('eqChk').addEventListener('change', (e) => { state.eq = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('linear-inequality', (v, { entered }) => {
  if (entered) {
    if (['one', 'sys', 'int'].includes(v.mode)) state.mode = v.mode;
    for (const k of ['a', 'b', 'c', 'd', 'e']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; }
    const K = Number(v.count); if (v.count !== null && v.count !== '' && Number.isFinite(K)) state.K = Math.max(1, Math.min(6, Math.round(K)));
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
