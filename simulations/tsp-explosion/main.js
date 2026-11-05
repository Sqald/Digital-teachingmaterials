'use strict';

/*
 * 巡回セールスマンと組み合わせ爆発（情報Ⅰ (3)）。手で道を作る → 全部試す（本当に計算）→ 近似解法 の順にくらべる。
 */
const { $, canvas, seg, range, rng, num, big, duration } = window.Kit;
const { hideable, redrawer, COLORS, FONT } = window.Plot;
const state = { n: 8, seed: 3, towns: [], route: [], mode: 'hand', log: [], bestRoute: null, bestLen: null, tried: 0, show: null };
const lesson = { answer: 'show' };
const cv = $('cv');
function gen() { const R = rng(state.seed); state.towns = Array.from({ length: state.n }, () => [0.05 + R() * 0.9, 0.08 + R() * 0.84]); state.route = []; state.bestRoute = null; state.bestLen = null; state.tried = 0; state.show = null; }
const dist = (a, b) => Math.hypot((state.towns[a][0] - state.towns[b][0]) * 1.6, state.towns[a][1] - state.towns[b][1]) * 100;
const lenOf = (r) => { let s = 0; for (let i = 0; i < r.length; i++) s += dist(r[i], r[(i + 1) % r.length]); return s; };
const fact = (n) => { let v = 1; for (let i = 2; i <= n; i++) v *= i; return v; };
const count = (n) => (n < 3 ? 1 : fact(n - 1) / 2);
function draw() {
  const { ctx, W, H } = canvas(cv), X = (v) => v * W, Y = (v) => v * H;
  ctx.fillStyle = '#fbfcfd'; ctx.fillRect(0, 0, W, H);
  const path = (r, col, wd, closed) => { if (r.length < 2) return; ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.beginPath(); r.forEach((t, i) => { const [x, y] = state.towns[t]; if (i) ctx.lineTo(X(x), Y(y)); else ctx.moveTo(X(x), Y(y)); }); if (closed) ctx.closePath(); ctx.stroke(); ctx.lineWidth = 1; };
  if (state.bestRoute && lesson.answer === 'show') path(state.bestRoute, '#a8dcc0', 7, true);
  if (state.show) path(state.show, COLORS.warm, 2, true);
  path(state.route, COLORS.main, 3, state.route.length === state.towns.length);
  state.towns.forEach(([x, y], i) => { const on = state.route.includes(i); ctx.fillStyle = on ? COLORS.main : COLORS.warm; ctx.beginPath(); ctx.arc(X(x), Y(y), 8, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `700 10px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(i + 1, X(x), Y(y)); });
}
const redraw = redrawer(draw);
function update() {
  const n = state.towns.length; $('nR').value = Math.min(60, n); $('nV').textContent = `${n} こ`; const hidden = lesson.answer !== 'show';
  const complete = state.route.length === n && n > 2; $('mine').textContent = complete ? lenOf(state.route).toFixed(1) : `${state.route.length}/${n} こ`;
  hideable($('best'), state.bestLen === null ? '—' : state.bestLen.toFixed(1), hidden); $('tried').textContent = big(state.tried);
  const C = count(n);
  $('calc').innerHTML = `順番の数 ＝ (${n}−1)! ÷ 2 ＝ <b>${big(C)}</b> 通り<br>1 秒 10 億通りでも <b id="tm"></b>`; hideable($('tm'), duration(C / 1e9), hidden);
  $('log').innerHTML = `<tr><th>方法</th><th class="num">長さ</th><th class="num">最短との差</th><th class="num">時間</th></tr>${state.log.map((l) => `<tr><td>${l.m}</td><td class="num">${l.l.toFixed(1)}</td><td class="num">${state.bestLen ? `${(((l.l - state.bestLen) / state.bestLen) * 100).toFixed(1)}%` : '—'}</td><td class="num">${l.t}</td></tr>`).join('')}`;
  $('grow').innerHTML = `<tr><th>町</th><th class="num">順番の数</th><th class="num">時間</th></tr>${[5, 8, 10, 12, 15, 20, 30].map((k) => `<tr class="${k === n ? 'on' : ''}"><td>${k}</td><td class="num">${big(count(k))}</td><td class="num">${hidden ? '？' : duration(count(k) / 1e9)}</td></tr>`).join('')}`;
  $('stopBtn').disabled = !brute; $('bruteBtn').disabled = !!brute || n > 12;
  $('bruteBtn').title = n > 12 ? '町が多すぎて終わりません（12 こまで）' : '';
  redraw();
}
const addLog = (m, l, t) => { state.log.unshift({ m, l, t }); if (state.log.length > 6) state.log.pop(); };
let brute = null;
function startBrute() {
  const n = state.towns.length, perm = Array.from({ length: n - 1 }, (_, i) => i + 1), c = new Array(n - 1).fill(0); let i = 0, best = Infinity, tried = 0; const t0 = performance.now();
  const check = () => { tried++; const r = [0, ...perm], l = lenOf(r); if (l < best - 1e-9) { best = l; state.bestRoute = r.slice(); state.bestLen = l; } state.show = r; };
  check();
  const tick = () => { const end = performance.now() + 16; while (performance.now() < end) { for (let z = 0; z < 2000; z++) { if (i >= perm.length) { state.tried = tried; state.show = null; addLog('全部試す', best, duration((performance.now() - t0) / 1000)); brute = null; update(); return; } if (c[i] < i) { if (i % 2 === 0) [perm[0], perm[i]] = [perm[i], perm[0]]; else [perm[c[i]], perm[i]] = [perm[i], perm[c[i]]]; check(); c[i]++; i = 0; } else { c[i] = 0; i++; } } } state.tried = tried; update(); brute = requestAnimationFrame(tick); };
  brute = requestAnimationFrame(tick); update();
}
function nn() { const n = state.towns.length, left = new Set(Array.from({ length: n }, (_, i) => i).slice(1)), r = [0]; const t0 = performance.now(); while (left.size) { const c = r[r.length - 1]; let b = -1, bd = Infinity; left.forEach((t) => { const d = dist(c, t); if (d < bd) { bd = d; b = t; } }); r.push(b); left.delete(b); } return { r, t: performance.now() - t0 }; }
function twoOpt(r) { let best = r.slice(), imp = true, rounds = 0; while (imp && rounds < 50) { imp = false; rounds++; for (let i = 1; i < best.length - 1; i++) for (let k = i + 1; k < best.length; k++) { const c = best.slice(0, i).concat(best.slice(i, k + 1).reverse(), best.slice(k + 1)); if (lenOf(c) < lenOf(best) - 1e-9) { best = c; imp = true; } } } return best; }
$('nnBtn').addEventListener('click', () => { const q = nn(); state.show = q.r; addLog('近い町から順に', lenOf(q.r), duration(q.t / 1000)); update(); });
$('optBtn').addEventListener('click', () => { const base = state.show && state.show.length === state.towns.length ? state.show : state.route.length === state.towns.length ? state.route : nn().r, t0 = performance.now(), r = twoOpt(base); state.show = r; addLog('交差をなくす', lenOf(r), duration((performance.now() - t0) / 1000)); update(); });
$('bruteBtn').addEventListener('click', () => { if (state.towns.length <= 12) startBrute(); });
$('stopBtn').addEventListener('click', () => { cancelAnimationFrame(brute); brute = null; state.show = null; update(); });
$('clearRoute').addEventListener('click', () => { state.route = []; state.show = null; update(); });
$('seedBtn').addEventListener('click', () => { cancelAnimationFrame(brute); brute = null; state.seed++; state.log = []; gen(); update(); });
range('nR', (v) => { cancelAnimationFrame(brute); brute = null; state.n = Math.round(v); state.log = []; gen(); update(); });
const setMode = seg('modeSeg', (v) => { state.mode = v; });
cv.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; if (state.mode === 'town') { state.towns.push([x, y]); state.route = []; state.bestRoute = null; state.bestLen = null; state.log = []; update(); return; } let b = -1, bd = 22; state.towns.forEach(([tx, ty], i) => { const d = Math.hypot((tx - x) * r.width, (ty - y) * r.height); if (d < bd) { bd = d; b = i; } }); if (b < 0) return; const at = state.route.indexOf(b); if (at >= 0) state.route = state.route.slice(0, at + 1); else state.route.push(b); if (state.route.length === state.towns.length) addLog('あなた', lenOf(state.route), '—'); update(); });
new ResizeObserver(redraw).observe(cv);
gen(); update();
window.Steps.init('tsp-explosion', (v, { entered }) => {
  if (entered) { cancelAnimationFrame(brute); brute = null; if (num(v.n)) state.n = num(v.n); if (num(v.seed) !== null) state.seed = num(v.seed); state.log = []; gen(); }
  lesson.answer = v.answer;
  update();
});
