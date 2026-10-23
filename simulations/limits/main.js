'use strict';

/*
 * 数列・関数の極限（数学Ⅲ (1) 極限）
 * 数列の極限：n を大きくすると aₙ がある値 α に限りなく近づく（収束）、限りなく大きくなる（正の無限大に発散）、
 *   どちらでもない（振動）。どんな幅 ε をとっても、ある番号から先の項はすべて α ± ε の帯に入る。
 * はさみうち：bₙ ≦ aₙ ≦ cₙ で bₙ、cₙ が同じ値に収束すれば aₙ もその値に収束する。
 * 無限級数：部分和 Sₙ ＝ a₁ ＋ … ＋ aₙ の極限。等比級数は |r| ＜ 1 のとき 1/(1 − r) に収束。
 * 関数の極限：x を a に近づけたときの f(x) の値。右から・左からで違うこともある。
 */

const { Plane, hideable, COLORS, fmt, niceStep, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const geoLim = (r) => (Math.abs(r) < 1 ? { v: 0, text: '0 に収束' } : r === 1 ? { v: 1, text: '1 に収束' } : r > 1 ? { text: '正の無限大に発散' } : { text: '振動する（極限はない）' });
const SEQS = {
  inv: { name: '1/n', f: (n) => 1 / n, lim: () => ({ v: 0, text: '0 に収束' }) },
  alt: { name: '(−1)ⁿ/n', f: (n) => (-1) ** n / n, lim: () => ({ v: 0, text: '0 に収束（上下にゆれながら）' }) },
  frac: { name: '(2n ＋ 1)/(n ＋ 3)', f: (n) => (2 * n + 1) / (n + 3), lim: () => ({ v: 2, text: '2 に収束' }) },
  geo: { name: 'rⁿ', f: (n, r) => r ** n, lim: (r) => geoLim(r), r: true },
  e: { name: '(1 ＋ 1/n)ⁿ', f: (n) => (1 + 1 / n) ** n, lim: () => ({ v: Math.E, text: 'e ＝ 2.71828… に収束' }) },
  sinn: { name: 'sin n / n', f: (n) => Math.sin(n) / n, lim: () => ({ v: 0, text: '0 に収束（はさみうち）' }), squeeze: [(n) => -1 / n, (n) => 1 / n, '−1/n ≦ sin n / n ≦ 1/n'] },
  sq: { name: 'n² − 10n', f: (n) => n * n - 10 * n, lim: () => ({ text: '正の無限大に発散' }) },
  osc: { name: '(−1)ⁿ', f: (n) => (-1) ** n, lim: () => ({ text: '振動する（極限はない）' }) },
};
const SERIES = {
  geo: { name: 'Σ rᵏ⁻¹（等比級数）', term: (k, r) => r ** (k - 1), lim: (r) => (Math.abs(r) < 1 ? { v: 1 / (1 - r), text: `1/(1 − r) ＝ ${fmt(1 / (1 - r), 3)} に収束` } : { text: r >= 1 ? '正の無限大に発散' : '振動する（和はない）' }), r: true },
  half: { name: '1/2 ＋ 1/4 ＋ 1/8 ＋ …', term: (k) => 0.5 ** k, lim: () => ({ v: 1, text: '1 に収束' }) },
  harm: { name: 'Σ 1/k（調和級数）', term: (k) => 1 / k, lim: () => ({ text: '正の無限大に発散（とてもゆっくり）' }) },
  sq: { name: 'Σ 1/k²', term: (k) => 1 / (k * k), lim: () => ({ v: (Math.PI ** 2) / 6, text: 'π²/6 ＝ 1.6449… に収束' }) },
  alt: { name: 'Σ (−1)ᵏ⁺¹/k', term: (k) => (-1) ** (k + 1) / k, lim: () => ({ v: Math.LN2, text: 'log 2 ＝ 0.6931… に収束' }) },
};
const FUNCS = {
  sinx: { name: 'sin x / x（x → 0）', a: 0, f: (x) => Math.sin(x) / x, lim: () => ({ v: 1, text: '1（右からも左からも）' }), squeeze: [(x) => Math.cos(x), () => 1, 'cos x ≦ sin x / x ≦ 1'], view: [-4, 4, -0.6, 1.6] },
  hole: { name: '(x² − 1)/(x − 1)（x → 1）', a: 1, f: (x) => (x * x - 1) / (x - 1), lim: () => ({ v: 2, text: '2（x ＝ 1 では定義されないが、近づける値は 2）' }), view: [-2, 4, -1, 5] },
  inv: { name: '1/x（x → 0）', a: 0, f: (x) => 1 / x, lim: (s) => ({ text: s > 0 ? '右から：正の無限大（左からは負の無限大なので、極限はない）' : '左から：負の無限大（右からは正の無限大なので、極限はない）' }), view: [-4, 4, -6, 6] },
  xsin: { name: 'x sin(1/x)（x → 0）', a: 0, f: (x) => x * Math.sin(1 / x), lim: () => ({ v: 0, text: '0（はさみうち）' }), squeeze: [(x) => -Math.abs(x), (x) => Math.abs(x), '−|x| ≦ x sin(1/x) ≦ |x|'], view: [-1, 1, -0.8, 0.8] },
  exp: { name: '(1 ＋ x)^(1/x)（x → 0）', a: 0, f: (x) => (1 + x) ** (1 / x), lim: () => ({ v: Math.E, text: 'e ＝ 2.71828…' }), view: [-0.9, 3, 0, 4.5] },
};

const state = { mode: 'seq', seq: 'inv', series: 'geo', func: 'sinx', n: 10, r: 0.5, eps: 0.1, epsOn: false, squeeze: false, h: 0, side: 1, playing: false };
const lesson = { answer: 'show' };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 20, ymin: -1, ymax: 2, pad: { l: 44, r: 14, t: 20, b: 26 } });
const hOf = (k) => 10 ** (-k / 25); // 1 → 0.0001
const cur = () => (state.mode === 'seq' ? SEQS[state.seq] : state.mode === 'series' ? SERIES[state.series] : FUNCS[state.func]);
const partial = (n) => { let s = 0; for (let k = 1; k <= n; k++) s += SERIES[state.series].term(k, state.r); return s; };
const val = (n) => (state.mode === 'seq' ? SEQS[state.seq].f(n, state.r) : partial(n));
const limit = () => cur().lim(state.mode === 'func' ? state.side : state.r);
const show = () => lesson.answer === 'show';

// 帯 α ± ε に入ったまま出なくなる番号（2000 項目まで調べる）
function enterN(alpha, eps) {
  let last = 0, S = 0;
  for (let n = 1; n <= 2000; n++) {
    const v = state.mode === 'seq' ? SEQS[state.seq].f(n, state.r) : (S += SERIES[state.series].term(n, state.r));
    if (Math.abs(v - alpha) >= eps) last = n;
  }
  return last >= 2000 ? null : last + 1;
}

function drawSeq() {
  const N = Math.max(20, state.n), L = limit();
  const vals = [];
  for (let n = 1; n <= N; n++) vals.push(val(n));
  const ok = vals.filter((v) => Number.isFinite(v) && Math.abs(v) < 1e4);
  let lo = Math.min(0, ...ok, L.v ?? 0), hi = Math.max(...ok, L.v ?? 0);
  if (state.mode === 'seq' && state.seq === 'sq') hi = Math.min(hi, 400);
  if (hi - lo < 1) hi = lo + 1;
  const pad = (hi - lo) * 0.08;
  plane.setView({ xmin: 0, xmax: N + 1, ymin: lo - pad, ymax: hi + pad, xStep: niceStep(N, 10), yStep: niceStep(hi - lo, 8) });
  plane.xLabel = 'n';
  plane.yLabel = state.mode === 'seq' ? 'aₙ' : 'Sₙ';
  plane.begin();
  plane.grid();
  plane.axes();
  if (L.v !== undefined && show()) {
    if (state.epsOn) plane.rect(0, L.v - state.eps, N + 1, L.v + state.eps, { fill: 'rgba(35,136,91,0.13)' });
    plane.segment(0, L.v, N + 1, L.v, { color: COLORS.second, width: 2, dash: [7, 5] });
    plane.text(state.mode === 'series' ? 'S' : 'α', N + 1, L.v, { dx: -6, dy: -10, align: 'right', color: COLORS.second, bold: true });
  }
  const sq = state.mode === 'seq' && SEQS[state.seq].squeeze;
  if (sq && state.squeeze) {
    plane.func(sq[0], { from: 1, to: N, color: COLORS.third, width: 1.8 });
    plane.func(sq[1], { from: 1, to: N, color: COLORS.third, width: 1.8 });
  }
  if (state.mode === 'series') {
    for (let k = 1; k <= state.n; k++) {
      const t = SERIES[state.series].term(k, state.r);
      if (Math.abs(t) < 1e4) plane.rect(k - 0.3, 0, k + 0.3, t, { fill: 'rgba(226,112,58,0.35)' });
    }
    const pts = [];
    for (let n = 1; n <= state.n; n++) if (Math.abs(val(n)) < 1e4) pts.push([n, val(n)]);
    plane.poly(pts, { color: COLORS.main, width: 1.5, clip: true });
  }
  const r = state.n > 60 ? 3 : 4.5;
  for (let n = 1; n <= state.n; n++) {
    const v = val(n);
    if (v < plane.r.ymin || v > plane.r.ymax) continue;
    const inside = state.epsOn && L.v !== undefined && show() && Math.abs(v - L.v) < state.eps;
    plane.point(n, v, { r: n === state.n ? r + 2 : r, color: n === state.n ? COLORS.red : inside ? COLORS.second : COLORS.main });
  }
}

function drawFunc() {
  const F = FUNCS[state.func], [x0, x1, y0, y1] = F.view, L = limit();
  plane.setView({ xmin: x0, xmax: x1, ymin: y0, ymax: y1, xStep: niceStep(x1 - x0, 8), yStep: niceStep(y1 - y0, 8) });
  plane.xLabel = 'x';
  plane.yLabel = 'y';
  plane.begin();
  plane.grid();
  plane.axes();
  if (F.squeeze && state.squeeze) {
    plane.func(F.squeeze[0], { color: COLORS.third, width: 1.8 });
    plane.func(F.squeeze[1], { color: COLORS.third, width: 1.8 });
  }
  plane.func((x) => (Math.abs(x - F.a) < 1e-9 ? NaN : F.f(x)), { color: COLORS.main, width: 3 });
  plane.segment(F.a, y0, F.a, y1, { color: COLORS.soft, width: 1, dash: [3, 4] });
  if (L.v !== undefined && show()) {
    plane.point(F.a, L.v, { r: 6, hollow: true, color: COLORS.second });
    plane.text(`${fmt(L.v, 3)}`, F.a, L.v, { dx: 10, dy: -12, color: COLORS.second, bold: true });
  }
  const x = F.a + state.side * hOf(state.h), y = F.f(x);
  if (Number.isFinite(y) && y > y0 && y < y1) {
    plane.segment(x, 0, x, y, { color: COLORS.red, width: 1.5, dash: [4, 3] });
    plane.segment(x, y, x0, y, { color: COLORS.red, width: 1.5, dash: [4, 3] });
    plane.point(x, y, { r: 7, color: COLORS.red });
  }
  plane.point(x, 0, { r: 5, color: COLORS.red });
}

function draw() { if (state.mode === 'func') drawFunc(); else drawSeq(); }
const redraw = redrawer(draw);

function fillChoices() {
  const list = state.mode === 'seq' ? SEQS : state.mode === 'series' ? SERIES : FUNCS;
  $('choiceSel').innerHTML = Object.entries(list).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join('');
}

function update() {
  const s = state, m = s.mode, c = cur(), L = limit();
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.m === m));
  document.querySelectorAll('#sideSeg button').forEach((b) => b.classList.toggle('active', Number(b.dataset.s) === s.side));
  $('choiceSel').value = s[m];
  $('choiceSel').disabled = !!lesson.choiceLock;
  const isFunc = m === 'func';
  $('nRow').hidden = isFunc;
  $('hRow').hidden = !isFunc;
  $('sideSeg').hidden = !isFunc;
  $('epsWrap').hidden = isFunc;
  $('epsRow').hidden = isFunc || !s.epsOn;
  $('rRow').hidden = !c.r;
  $('squeezeWrap').hidden = !c.squeeze;
  $('nRange').value = s.n; $('nVal').textContent = s.n;
  $('hRange').value = s.h; $('hVal').textContent = fmt(hOf(s.h), 4);
  $('rRange').value = s.r; $('rVal').textContent = fmt(s.r, 1);
  $('rRange').disabled = !!lesson.choiceLock;
  $('epsRange').value = s.eps; $('epsVal').textContent = fmt(s.eps, 2);
  $('epsChk').checked = s.epsOn;
  $('squeezeChk').checked = s.squeeze;
  $('playBtn').textContent = s.playing ? '❚❚ 止める' : isFunc ? '▶ 近づける' : '▶ n を大きく';
  const name = c.name.replace(/（.*）$/, '');
  $('formula').innerHTML = m === 'seq' ? `a<sub>n</sub> ＝ ${name}` : m === 'series' ? c.name : `f(x) ＝ ${name}`;
  let html = '';
  if (isFunc) {
    const x = c.a + s.side * hOf(s.h);
    html = `x ＝ ${fmt(x, 5)} のとき f(x) ＝ ${fmt(c.f(x), 5)}<br>x → ${c.a}${s.side > 0 ? '＋0' : '−0'} の極限：<span></span>`;
  } else {
    const v = val(s.n);
    html = `${m === 'seq' ? `a<sub>${s.n}</sub>` : `S<sub>${s.n}</sub>`} ＝ ${fmt(v, 5)}<br>n → ∞ のとき：<span></span>`;
    if (s.epsOn && L.v !== undefined && show()) {
      const N0 = enterN(L.v, s.eps);
      html += `<br>ε ＝ ${fmt(s.eps, 2)} の帯に、${N0 ? `n ≧ ${N0} の項はすべて入る` : '入りきらない'}`;
    }
  }
  if (c.squeeze && s.squeeze) html += `<br>はさみうち：${c.squeeze[2]}`;
  $('readout').innerHTML = html;
  hideable($('readout').querySelector('span'), L.text, !show());
  // 値の表
  const rows = isFunc ? [1, 0.1, 0.01, 0.001, 0.0001].map((h) => [fmt(c.a + s.side * h, 5), c.f(c.a + s.side * h)])
    : [1, 2, 5, 10, 100, 1000, 10000].map((n) => [n, m === 'seq' ? c.f(n, s.r) : partial(n)]);
  const vs = (y) => (!Number.isFinite(y) || Math.abs(y) > 1e9 ? (y > 0 ? 'とても大きい' : 'とても小さい') : fmt(y, 5));
  $('table').innerHTML = `<tr><th>${isFunc ? 'x' : 'n'}</th><th>${isFunc ? 'f(x)' : m === 'seq' ? 'aₙ' : 'Sₙ'}</th></tr>${rows.map(([a, b]) => `<tr><td>${a}</td><td>${vs(b)}</td></tr>`).join('')}`;
  $('hint').textContent = isFunc ? 'h を小さくして x を a に近づけよう。表の値はどんな数に近づく？　左右から近づけてくらべよう。'
    : m === 'seq' ? '「幅 ε の帯」を表示して ε を小さくしても、ある番号から先の項はすべて帯に入るかな？'
      : '棒は足していく項 aₖ、点は部分和 Sₙ。項が 0 に近づいても、和が収束するとはかぎらない。';
  redraw();
}

// ---------- 操作 ----------
let last = 0;
function loop(now) {
  if (!state.playing) return;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  if (state.mode === 'func') state.h = Math.min(100, state.h + dt * 20);
  else state.n = Math.min(100, state.n + Math.max(1, Math.round(dt * 20)));
  if ((state.mode === 'func' ? state.h : state.n) >= 100) state.playing = false;
  state.h = Math.round(state.h * 10) / 10;
  update();
  if (state.playing) requestAnimationFrame(loop);
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.playing = false; fillChoices(); update(); }));
document.querySelectorAll('#sideSeg button').forEach((b) => b.addEventListener('click', () => { state.side = Number(b.dataset.s); update(); }));
$('choiceSel').addEventListener('change', (e) => { state[state.mode] = e.target.value; update(); });
$('nRange').addEventListener('input', (e) => { state.n = Number(e.target.value); state.playing = false; update(); });
$('hRange').addEventListener('input', (e) => { state.h = Number(e.target.value); state.playing = false; update(); });
$('rRange').addEventListener('input', (e) => { state.r = Number(e.target.value); update(); });
$('epsRange').addEventListener('input', (e) => { state.eps = Number(e.target.value); update(); });
$('epsChk').addEventListener('change', (e) => { state.epsOn = e.target.checked; update(); });
$('squeezeChk').addEventListener('change', (e) => { state.squeeze = e.target.checked; update(); });
$('playBtn').addEventListener('click', () => {
  if (state.mode === 'func' ? state.h >= 100 : state.n >= 100) { if (state.mode === 'func') state.h = 0; else state.n = 1; }
  state.playing = !state.playing;
  last = performance.now();
  if (state.playing) requestAnimationFrame(loop);
  update();
});
fillChoices();
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('limits', (v, { entered }) => {
  if (entered) {
    if (v.mode) { state.mode = v.mode; fillChoices(); }
    if (v.seq && SEQS[v.seq]) state.seq = v.seq;
    if (v.series && SERIES[v.series]) state.series = v.series;
    if (v.func && FUNCS[v.func]) state.func = v.func;
    const r = Number(v.r);
    if (v.r !== null && v.r !== '' && Number.isFinite(r)) state.r = r;
    const n = Number(v.n);
    state.n = v.n !== null && v.n !== '' && Number.isFinite(n) ? Math.max(1, Math.min(100, Math.round(n))) : state.n;
    state.h = 0;
    state.epsOn = !!v.eps;
    state.squeeze = !!v.squeeze;
    state.playing = false;
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.modeLock && b.dataset.m !== state.mode; });
  lesson.choiceLock = !!v.choiceLock;
  lesson.answer = v.answer;
  update();
});
