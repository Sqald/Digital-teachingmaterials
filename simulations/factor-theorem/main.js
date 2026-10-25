'use strict';

/*
 * 因数定理と高次方程式（数Ⅱ (1) 高次方程式）
 * 候補 ± p/q（p | c₀、q | c₃）について P(a) を計算し、0 になるものを見つける。x − a で組立除法をして二次式 Q(x) を解の公式で解く。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const PRE = [[1, -6, 11, -6], [2, -3, -3, 2], [1, 0, 0, -1], [1, 1, 0, -2]];
const state = { c: [1, -6, 11, -6], tried: new Set(), pre: 0 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: -4, xmax: 5, ymin: -12, ymax: 12 });
const P = (x) => state.c[0] * x ** 3 + state.c[1] * x * x + state.c[2] * x + state.c[3];
const divs = (n) => { n = Math.abs(n); const out = []; for (let d = 1; d <= n; d++) if (n % d === 0) out.push(d); return out; };
function gcd(a, b) { return b ? gcd(b, a % b) : Math.abs(a); }
function cands() {
  const c0 = state.c[3], c3 = state.c[0];
  if (c0 === 0) return [{ p: 0, q: 1 }];
  const out = [], seen = new Set();
  for (const p of divs(c0)) for (const q of divs(c3)) for (const s of [1, -1]) { const g = gcd(p, q), pp = (s * p) / g, qq = q / g, k = `${pp}/${qq}`; if (!seen.has(k)) { seen.add(k); out.push({ p: pp, q: qq }); } }
  return out.sort((a, b) => a.p / a.q - b.p / b.q);
}
const frac = ({ p, q }) => (q === 1 ? String(p) : `${p}/${q}`).replace('-', '−');
function poly(cs) { const deg = cs.length - 1; let s = ''; cs.forEach((c, i) => { const e = deg - i; if (Math.abs(c) < 1e-12) return; const ac = Math.abs(c); s += `${c < 0 ? (s ? ' − ' : '−') : s ? ' ＋ ' : ''}${ac === 1 && e > 0 ? '' : fmt(ac, 3)}${e > 0 ? 'x' : ''}${e > 1 ? `<sup>${e}</sup>` : ''}`; }); return s || '0'; }
function factorInfo() {
  const root = cands().find((r) => Math.abs(P(r.p / r.q)) < 1e-9);
  if (!root) return null;
  const a = root.p / root.q, [c3, c2, c1] = state.c, b2 = c3, b1 = c2 + a * b2, b0 = c1 + a * b1, D = b1 * b1 - 4 * b2 * b0;
  let rest;
  if (D > 1e-12) rest = `x ＝ (${fmt(-b1, 3)} ± √${fmt(D, 3)}) ÷ ${fmt(2 * b2, 3)} ＝ ${fmt((-b1 - Math.sqrt(D)) / (2 * b2), 4)}, ${fmt((-b1 + Math.sqrt(D)) / (2 * b2), 4)}`;
  else if (Math.abs(D) <= 1e-12) rest = `x ＝ ${fmt(-b1 / (2 * b2), 4)}（重解）`;
  else rest = `x ＝ ${fmt(-b1 / (2 * b2), 4)} ± ${fmt(Math.sqrt(-D) / (2 * b2), 4)}i（虚数解）`;
  return { root, a, Q: [b2, b1, b0], rest };
}
function draw() {
  const hidden = lesson.answer !== 'show';
  plane.begin(); plane.grid(); plane.axes();
  plane.func(P, { color: COLORS.main, width: 3 });
  for (const k of state.tried) { const [p, q] = k.split('/').map(Number), a = p / q, v = P(a); if (a < -4 || a > 5) continue; plane.point(a, Math.max(-12, Math.min(12, v)), { r: 5, color: Math.abs(v) < 1e-9 ? COLORS.second : COLORS.soft, label: Math.abs(v) < 1e-9 ? frac({ p, q }) : '' }); }
  if (!hidden) { let prev = P(-4); for (let x = -4 + 0.002; x <= 5; x += 0.002) { const v = P(x); if (prev * v <= 0 && prev !== v) plane.point(x, 0, { r: 4, color: COLORS.red }); prev = v; } }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', F = factorInfo();
  document.querySelectorAll('#preSeg button').forEach((b) => b.classList.toggle('active', Number(b.dataset.p) === state.pre));
  ['c3', 'c2', 'c1', 'c0'].forEach((k, i) => { $(`${k}R`).value = state.c[i]; $(`${k}V`).textContent = state.c[i]; $(`${k}R`).disabled = lesson.lock; });
  $('cands').innerHTML = cands().map((r) => { const k = `${r.p}/${r.q}`, t = state.tried.has(k), z = Math.abs(P(r.p / r.q)) < 1e-9; return `<button type="button" data-k="${k}" class="${t ? (z ? 'zero' : 'no') : ''}">${frac(r)}${t ? `：P ＝ ${fmt(P(r.p / r.q), 3)}` : ''}</button>`; }).join('');
  $('cands').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { state.tried.add(b.dataset.k); update(); }));
  $('calc').innerHTML = `P(x) ＝ ${poly(state.c)}<br>` + (F ? `P(${frac(F.root)}) ＝ 0 なので x ${F.a >= 0 ? '−' : '＋'} ${frac({ p: Math.abs(F.root.p), q: F.root.q })} で割り切れる<br>P(x) ＝ <b></b><br>残りの解：<span></span>` : '有理数の解はない（候補はすべて P ≠ 0）');
  if (F) { hideable($('calc').querySelector('b'), `(x ${F.a >= 0 ? '−' : '＋'} ${frac({ p: Math.abs(F.root.p), q: F.root.q })})(${poly(F.Q)})`, hidden); hideable($('calc').querySelector('span'), F.rest, hidden); }
  redraw();
}
document.querySelectorAll('#preSeg button').forEach((b) => b.addEventListener('click', () => { state.pre = Number(b.dataset.p); state.c = PRE[state.pre].slice(); state.tried = new Set(); update(); }));
['c3', 'c2', 'c1', 'c0'].forEach((k, i) => $(`${k}R`).addEventListener('input', (e) => { state.c[i] = Number(e.target.value); state.pre = -1; state.tried = new Set(); update(); }));
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('factor-theorem', (v, { entered }) => {
  if (entered && v.preset !== undefined && v.preset !== '' && PRE[Number(v.preset)]) { state.pre = Number(v.preset); state.c = PRE[state.pre].slice(); state.tried = new Set(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
