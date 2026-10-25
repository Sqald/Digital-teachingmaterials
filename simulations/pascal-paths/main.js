'use strict';

/*
 * 最短経路の数え方（数A (1) 場合の数）
 * 横 m・たて n の格子で、A(0, 0) から B(m, n) へ右か上にだけ進む道の数は (m＋n)C(m)。
 * 交差点 (i, j) までの道の数 N(i, j) ＝ N(i−1, j)（左の道が通れれば）＋ N(i, j−1)（下の道が通れれば）。
 * 必ず通る点 P があるときは、A → P と P → B を別々に数えてかける。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { m: 5, n: 4, blocked: new Set(), P: null, tool: 'block', nums: true, walk: null, wt: 0 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -1, xmax: 6, ymin: -1, ymax: 5, pad: { l: 10, r: 10, t: 10, b: 10 } });
const C = (n, r) => { let v = 1; for (let i = 1; i <= r; i++) v = (v * (n - r + i)) / i; return Math.round(v); };
const ek = (i, j, d) => `${d}${i},${j}`; // 'h' は (i,j)→(i+1,j)、'v' は (i,j)→(i,j+1)
function count(from, to) {
  const N = {};
  for (let i = from[0]; i <= to[0]; i++) for (let j = from[1]; j <= to[1]; j++) {
    if (i === from[0] && j === from[1]) { N[`${i},${j}`] = 1; continue; }
    let v = 0;
    if (i > from[0] && !state.blocked.has(ek(i - 1, j, 'h'))) v += N[`${i - 1},${j}`];
    if (j > from[1] && !state.blocked.has(ek(i, j - 1, 'v'))) v += N[`${i},${j - 1}`];
    N[`${i},${j}`] = v;
  }
  return N;
}
function totals() {
  if (!state.P) { const N = count([0, 0], [state.m, state.n]); return { N, total: N[`${state.m},${state.n}`] }; }
  const N1 = count([0, 0], state.P), N2 = count(state.P, [state.m, state.n]);
  const a = N1[`${state.P[0]},${state.P[1]}`], b = N2[`${state.m},${state.n}`];
  return { N: N1, N2, a, b, total: a * b };
}
// 道を 1 つ（通れる道の中から、数の割合でえらぶ）
function randomPath() {
  const end = [state.m, state.n], segs = [];
  const go = (from, to) => {
    const N = count(from, to); let [i, j] = to; const pts = [[i, j]];
    if (!N[`${i},${j}`]) return null;
    while (i > from[0] || j > from[1]) {
      const l = i > from[0] && !state.blocked.has(ek(i - 1, j, 'h')) ? N[`${i - 1},${j}`] : 0, d = j > from[1] && !state.blocked.has(ek(i, j - 1, 'v')) ? N[`${i},${j - 1}`] : 0;
      if (Math.random() * (l + d) < l) i--; else j--;
      pts.push([i, j]);
    }
    return pts.reverse();
  };
  if (state.P) { const a = go([0, 0], state.P), b = go(state.P, end); if (!a || !b) return null; segs.push(...a, ...b.slice(1)); } else { const a = go([0, 0], end); if (!a) return null; segs.push(...a); }
  return segs;
}

function draw() {
  const hidden = lesson.answer !== 'show', t = totals();
  plane.setView({ xmin: -0.8, xmax: state.m + 0.8, ymin: -0.8, ymax: state.n + 0.8 });
  plane.begin();
  for (let i = 0; i <= state.m; i++) for (let j = 0; j <= state.n; j++) {
    if (i < state.m) { const b = state.blocked.has(ek(i, j, 'h')); plane.segment(i, j, i + 1, j, { color: b ? 'rgba(208,64,43,0.25)' : '#9aa5b1', width: b ? 2 : 3, dash: b ? [4, 4] : null }); if (b) plane.text('✕', i + 0.5, j, { align: 'center', size: 16, bold: true, color: COLORS.red, bg: false }); }
    if (j < state.n) { const b = state.blocked.has(ek(i, j, 'v')); plane.segment(i, j, i, j + 1, { color: b ? 'rgba(208,64,43,0.25)' : '#9aa5b1', width: b ? 2 : 3, dash: b ? [4, 4] : null }); if (b) plane.text('✕', i, j + 0.5, { align: 'center', size: 16, bold: true, color: COLORS.red, bg: false }); }
  }
  if (state.walk) {
    const k = Math.min(state.walk.length - 1, Math.floor(state.wt));
    plane.poly(state.walk.slice(0, k + 1), { color: COLORS.warm, width: 6 });
  }
  if (state.nums) for (let i = 0; i <= state.m; i++) for (let j = 0; j <= state.n; j++) {
    let v;
    if (state.P && (i > state.P[0] || j > state.P[1])) { if (i < state.P[0] || j < state.P[1]) continue; v = t.N2[`${i},${j}`] * t.a; }
    else { if (state.P && (i > state.P[0] || j > state.P[1])) continue; v = t.N[`${i},${j}`]; }
    if (v === undefined) continue;
    const show = !hidden || (i === 0 && j === 0);
    plane.circle(i, j, 14, { px: true, fill: '#fff', color: '#c3cad2', width: 1 });
    plane.text(show ? String(v) : '', i, j, { align: 'center', size: v > 999 ? 10 : 13, bold: true, color: COLORS.main, bg: false });
  }
  if (state.P) { plane.circle(state.P[0], state.P[1], 18, { px: true, color: COLORS.third, width: 3 }); plane.text('P', state.P[0], state.P[1], { dx: 16, dy: -16, size: 14, bold: true, color: COLORS.third }); }
  plane.text('A', 0, 0, { dx: -18, dy: 14, size: 16, bold: true }); plane.text('B', state.m, state.n, { dx: 16, dy: -14, size: 16, bold: true });
}
const redraw = redrawer(draw);

function update() {
  const hidden = lesson.answer !== 'show', t = totals();
  document.querySelectorAll('#toolSeg button').forEach((b) => b.classList.toggle('active', b.dataset.t === state.tool));
  $('mR').value = state.m; $('nR').value = state.n; $('mV').textContent = state.m; $('nV').textContent = state.n;
  $('mR').disabled = $('nR').disabled = lesson.lock;
  $('numChk').checked = state.nums;
  const base = C(state.m + state.n, state.m);
  let html = `通れない道がないとき：<sub>${state.m + state.n}</sub>C<sub>${state.m}</sub> ＝ ${base} 通り<br>`;
  if (state.P) html += `A → P：${t.a} 通り、P → B：${t.b} 通り<br>P を通る道：${t.a} × ${t.b} ＝ <b></b>`;
  else html += `${state.blocked.size ? '通れない道があるとき' : 'たし算で数えると'}：<b></b>`;
  $('calc').innerHTML = html;
  hideable($('calc').querySelector('b'), `${t.total} 通り`, hidden);
  redraw();
}
let last = 0;
function tick(now) { if (!state.walk) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; state.wt += dt * 4; redraw(); if (state.wt < state.walk.length) requestAnimationFrame(tick); }
$('walkBtn').addEventListener('click', () => { state.walk = randomPath(); state.wt = 0; last = performance.now(); if (state.walk) requestAnimationFrame(tick); update(); });
$('clearBtn').addEventListener('click', () => { state.blocked.clear(); state.P = null; state.walk = null; update(); });
document.querySelectorAll('#toolSeg button').forEach((b) => b.addEventListener('click', () => { state.tool = b.dataset.t; update(); }));
for (const [id, k] of [['mR', 'm'], ['nR', 'n']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.blocked.clear(); state.P = null; state.walk = null; update(); });
$('numChk').addEventListener('change', (e) => { state.nums = e.target.checked; update(); });
$('plane').addEventListener('pointerdown', (e) => {
  if (lesson.lock) return;
  const p = plane.eventPos(e);
  state.walk = null;
  if (state.tool === 'pass') {
    const i = Math.round(p.x), j = Math.round(p.y);
    if (i < 0 || j < 0 || i > state.m || j > state.n || plane.distPx(p, i, j) > 22) return;
    state.P = state.P && state.P[0] === i && state.P[1] === j ? null : [i, j];
    if (state.P && ((i === 0 && j === 0) || (i === state.m && j === state.n))) state.P = null;
  } else {
    let best = null, bd = 18;
    for (let i = 0; i <= state.m; i++) for (let j = 0; j <= state.n; j++) {
      if (i < state.m) { const d = plane.distPx(p, i + 0.5, j); if (d < bd) { bd = d; best = ek(i, j, 'h'); } }
      if (j < state.n) { const d = plane.distPx(p, i, j + 0.5); if (d < bd) { bd = d; best = ek(i, j, 'v'); } }
    }
    if (!best) return;
    if (state.blocked.has(best)) state.blocked.delete(best); else state.blocked.add(best);
  }
  update();
});
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('pascal-paths', (v, { entered }) => {
  if (entered) {
    const m = Number(v.m), n = Number(v.n);
    if (v.m !== null && v.m !== '' && Number.isFinite(m)) state.m = Math.max(1, Math.min(10, Math.round(m)));
    if (v.n !== null && v.n !== '' && Number.isFinite(n)) state.n = Math.max(1, Math.min(10, Math.round(n)));
    state.blocked.clear(); state.P = null; state.walk = null;
    if (v.pass === 'center') state.P = [Math.floor(state.m / 2), Math.floor(state.n / 2)];
    if (v.block === 'one') state.blocked.add(ek(Math.floor(state.m / 2), Math.floor(state.n / 2), 'h'));
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
