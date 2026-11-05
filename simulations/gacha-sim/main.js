'use strict';

/*
 * くじを何回引けば当たる？（情報Ⅰ (3)）
 * 自分で引く → 多人数のシミュレーション → 計算（1 − (1 − p)ⁿ）の順に確かめる。
 */
const { $, canvas, chart, range, rng, num } = window.Kit;
const { hideable, redrawer, COLORS, FONT } = window.Plot;
const state = { p: 1, n: 100, y: 300, c: 0, people: 10000, seed: 11, mine: [], hits: 0, res: null };
const lesson = { answer: 'show' };
const cv = $('cv');
let myR = rng((Date.now() & 0xffff) + 1);
function draws(R) { const p = state.p / 100, cap = state.c || Infinity; let k = 0; for (;;) { k++; if (R() < p || k >= cap) return k; if (k > 200000) return k; } }
function simulate() {
  const R = rng(state.seed), arr = new Uint32Array(state.people); let sum = 0, no = 0;
  for (let i = 0; i < state.people; i++) { const d = draws(R); arr[i] = d; sum += d; if (d > state.n) no++; }
  arr.sort(); state.res = { arr, avg: sum / state.people, no: no / state.people, med: arr[Math.floor(state.people / 2)] };
  update();
}
function pull(k) {
  const p = state.p / 100;
  for (let i = 0; i < k; i++) { const since = state.mine.length - (state.mine.lastIndexOf(1) + 1), hit = myR() < p || (state.c && since + 1 >= state.c) ? 1 : 0; state.mine.push(hit); if (hit) state.hits++; }
  update();
}
function draw() {
  const { ctx, W, H } = canvas(cv), hidden = lesson.answer !== 'show', p = state.p / 100, res = state.res;
  const xm = Math.max(state.n * 1.3, Math.min(5 / p, 2000));
  const bins = 40, bw = xm / bins, counts = new Array(bins).fill(0);
  if (res) { for (const d of res.arr) { const b = Math.floor((d - 1) / bw); if (b < bins) counts[b]++; } }
  const ym = Math.max(0.0001, ...counts.map((c) => c / (res ? state.people : 1))) * 1.2;
  const th = []; for (let x = 0; x <= xm; x += xm / 200) th.push([x, (1 - p) ** x * p * bw]);
  const c = chart(ctx, { x: 0, y: 0, w: W, h: H }, { x: [0, xm], y: [0, Math.max(ym, p * bw * 1.2)], xLabel: '当たるまでの回数', yLabel: '人の割合', padL: 46, yFmt: (v) => `${Math.round(v * 1000) / 10}%`, series: [] });
  if (!hidden && res) counts.forEach((n, i) => { const v = n / state.people, x0 = c.X(i * bw), x1 = c.X((i + 1) * bw); ctx.fillStyle = (i + 1) * bw <= state.n ? COLORS.main : '#bcd6ef'; ctx.fillRect(x0 + 0.5, c.Y(v), Math.max(1, x1 - x0 - 1), c.y0 - c.Y(v)); });
  if (!hidden && !state.c) { ctx.strokeStyle = COLORS.warm; ctx.lineWidth = 2; ctx.beginPath(); th.forEach(([x, y], i) => (i ? ctx.lineTo(c.X(x), c.Y(y)) : ctx.moveTo(c.X(x), c.Y(y)))); ctx.stroke(); ctx.lineWidth = 1; }
  const nx = c.X(state.n); ctx.strokeStyle = COLORS.red; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(nx, c.y0); ctx.lineTo(nx, c.y1); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = COLORS.red; ctx.font = `700 12px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(`${state.n} 回`, nx + 4, c.y1 + 12);
}
const redraw = redrawer(draw);
function update() {
  $('pR').value = state.p; $('pV').textContent = `${state.p}%`; $('nR').value = state.n; $('nV').textContent = `${state.n} 回`; $('yR').value = state.y; $('yV').textContent = `${state.y} 円`; $('cR').value = state.c; $('cV').textContent = state.c ? `${state.c} 回` : 'なし'; $('peopleR').value = state.people; $('peopleV').textContent = `${state.people.toLocaleString('ja-JP')} 人`;
  const p = state.p / 100, noHit = state.c && state.n >= state.c ? 0 : (1 - p) ** state.n, hidden = lesson.answer !== 'show', res = state.res;
  $('calc').innerHTML = `1 回もはずれ続ける確率 ＝ (1 − ${p})<sup>${state.n}</sup> ＝ <b id="n1"></b><br>少なくとも 1 回当たる確率 ＝ 1 − 上の値 ＝ <b id="n2"></b><br>${state.n} 回のお金 ＝ ${(state.n * state.y).toLocaleString('ja-JP')} 円`;
  hideable($('n1'), `${(noHit * 100).toFixed(1)}%`, hidden); hideable($('n2'), `${((1 - noHit) * 100).toFixed(1)}%`, hidden);
  hideable($('thNo'), `${(noHit * 100).toFixed(1)}%`, hidden);
  hideable($('simNo'), res ? `${(res.no * 100).toFixed(1)}%` : '—', hidden);
  hideable($('avg'), res ? `${res.avg.toFixed(1)} 回` : `計算：${(1 / p).toFixed(1)} 回`, hidden);
  hideable($('med'), res ? `${res.med} 回` : '—', hidden);
  const m = state.mine; $('me').textContent = `${m.length} 回引いて ${state.hits} 回当たり（${(m.length * state.y).toLocaleString('ja-JP')} 円）`;
  const st = $('strip'); st.innerHTML = m.slice(-160).map((h) => `<span style="width:12px;height:12px;border-radius:50%;background:${h ? '#e2703a' : '#dfe3e8'}"></span>`).join('');
  redraw();
}
$('p1').addEventListener('click', () => pull(1)); $('p10').addEventListener('click', () => pull(10)); $('p100').addEventListener('click', () => pull(100));
$('resetBtn').addEventListener('click', () => { state.mine = []; state.hits = 0; update(); });
$('simBtn').addEventListener('click', simulate);
$('seedBtn').addEventListener('click', () => { state.seed++; simulate(); });
for (const [k, r] of [['p', 'pR'], ['n', 'nR'], ['y', 'yR'], ['c', 'cR'], ['people', 'peopleR']]) range(r, (v) => { state[k] = k === 'p' ? v : Math.round(v); if (k !== 'y') state.res = null; if (k === 'p' || k === 'c' || k === 'n' || k === 'people') simulate(); else update(); });
new ResizeObserver(redraw).observe(cv);
simulate();
window.Steps.init('gacha-sim', (v, { entered }) => {
  if (entered) {
    for (const k of ['p', 'n', 'y', 'c', 'people', 'seed']) if (num(v[k]) !== null) state[k] = num(v[k]);
    state.mine = []; state.hits = 0; simulate();
  }
  lesson.answer = v.answer;
  update();
});
