'use strict';

/*
 * ひまわりの種の並び（フォーゲルのモデル）。n 番目の種を 向き n·θ、中心からの距離 c·√n に置く（c は外の半径 ÷ √種の数）。
 * 種の半径は 大きさ × 0.886c（1 粒の受けもつ面積 πc² の円と同じ広さになる大きさ）。
 * すき間の割合：外側 9 割の円の中に 1 万個の点をとり、大きさ 1 の種のどれにも入らない点の割合を数える（近くの種は格子で探す）。
 * らせんの色分けは n を k で割った余りで分け、となりのらせん（余りが前のフィボナッチ数だけちがう）の順に色を変える。
 * θ ÷ 360° を連分数にして、近い分数 p/q（q 本のまっすぐな列ができる）を出す。黄金角 ＝ 360° × (1 − 1/φ) ＝ 137.507…°。
 */
const { $, canvas, seg, loop, num } = window.Kit;
const { redrawer } = window.Plot;
const GOLD = 360 * (1 - 2 / (1 + Math.sqrt(5)));
const state = { a: 137.508, fine: 0, n: 600, size: 1, sp: 0, shown: 600 };
const lesson = { answer: 'show' };
const cv = $('cv');
const theta = () => state.a + state.fine;
function seeds(n = state.n) { const t = theta() * Math.PI / 180, out = []; for (let k = 1; k <= n; k++) out.push([Math.sqrt(k) * Math.cos(k * t), Math.sqrt(k) * Math.sin(k * t)]); return out; }
function gap() {
  const S = seeds(), R = Math.sqrt(state.n) * 0.9, rad = 0.886, cell = 1, grid = new Map();
  S.forEach(([x, y]) => { const key = `${Math.floor(x / cell)},${Math.floor(y / cell)}`; if (!grid.has(key)) grid.set(key, []); grid.get(key).push([x, y]); });
  let out = 0, tot = 0; const m = 100;
  for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) {
    const x = ((i + 0.5) / m) * 2 * R - R, y = ((j + 0.5) / m) * 2 * R - R; if (x * x + y * y > R * R) continue; tot++;
    const cx = Math.floor(x / cell), cy = Math.floor(y / cell); let hit = false;
    for (let dx = -1; dx <= 1 && !hit; dx++) for (let dy = -1; dy <= 1 && !hit; dy++) for (const [sx, sy] of grid.get(`${cx + dx},${cy + dy}`) || []) if ((sx - x) ** 2 + (sy - y) ** 2 <= rad * rad) { hit = true; break; }
    if (!hit) out++;
  }
  return tot ? out / tot : 0;
}
function convergents(x, maxQ = 400) {
  const out = []; let h0 = 0, h1 = 1, k0 = 1, k1 = 0, v = x;
  for (let i = 0; i < 12; i++) { const a = Math.floor(v); const h = a * h1 + h0, k = a * k1 + k0; if (k > maxQ) break; out.push([h, k, a]); h0 = h1; h1 = h; k0 = k1; k1 = k; const fr = v - a; if (fr < 1e-9) break; v = 1 / fr; }
  return out;
}

function draw() {
  const { ctx, W, H } = canvas(cv); if (W < 30 || H < 30) return; const S = seeds(Math.min(state.n, state.shown)), Rpx = Math.min(W, H) / 2 - 8, c = Rpx / Math.sqrt(state.n), cx = W / 2, cy = H / 2, r = Math.max(0.6, state.size * 0.886 * c);
  // 余り r のらせんを、となりのらせんの順に並べかえる（となりどうしは前のフィボナッチ数だけ余りがちがう）
  const k0 = state.sp, prev = { 8: 5, 13: 8, 21: 13, 34: 21, 55: 34 }[k0] || 1, order = []; for (let j = 0; j < k0; j++) order[(j * prev) % k0] = j;
  ctx.fillStyle = '#f7f3e3'; ctx.beginPath(); ctx.arc(cx, cy, Rpx + 6, 0, 7); ctx.fill();
  S.forEach(([x, y], i) => {
    const k = i + 1;
    ctx.fillStyle = state.sp ? `hsl(${(order[k % state.sp] / state.sp) * 300}, 65%, ${order[k % state.sp] % 2 ? 38 : 55}%)` : `hsl(${30 + (k / state.n) * 20}, 55%, ${30 + (k / state.n) * 15}%)`;
    ctx.beginPath(); ctx.arc(cx + x * c, cy + y * c, r, 0, 7); ctx.fill();
  });
  if (state.shown < state.n && S.length) { const [x, y] = S[S.length - 1]; ctx.strokeStyle = '#d0402b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx + x * c, cy + y * c, r + 3, 0, 7); ctx.stroke(); ctx.lineWidth = 1; }
}
const redraw = redrawer(draw);

function render() {
  const hide = lesson.answer !== 'show', th = theta(), x = (((th / 360) % 1) + 1) % 1, cf = convergents(x), g = gap();
  $('aR').value = state.a; $('aV').textContent = `${state.a.toFixed(3)}°`; $('fR').value = state.fine; $('fV').textContent = `${state.fine >= 0 ? '＋' : '−'}${Math.abs(state.fine).toFixed(3)}°`; $('nR').value = state.n; $('nV').textContent = `${state.n} 個`; $('sR').value = state.size; $('sV').textContent = state.size.toFixed(2);
  const close = cf.find(([p, q]) => q > 0 && q <= 21 && (state.n / q) * 2 * Math.PI * Math.abs(q * x - p) < 0.3); // 列にそって外へ行く間の向きのずれが小さいとき、まっすぐな列
  $('stats').innerHTML = [['回す角度', `${th.toFixed(3)}°`], ['黄金角とのちがい', `${(th - GOLD).toFixed(3)}°`], ['すき間の割合', hide ? '？' : `${(g * 100).toFixed(1)}%`], ['まっすぐな列', hide ? '？' : close ? `${close[1]} 本` : 'なし（らせん）']].map(([k, v]) => `<div class="stat"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
  $('calc').innerHTML = `${th.toFixed(3)}° ÷ 360° ＝ ${x.toFixed(6)}<br>近い分数（連分数）：${cf.filter(([, q]) => q > 0).slice(0, 8).map(([p, q]) => `${p}/${q}`).join('、')}<br>${hide ? 'どの角度のときすき間が一番少ない？' : close ? `${close[0]}/${close[1]} にとても近いので、${close[1]} 回でほぼ同じ向きにもどり、${close[1]} 本の列ができる。` : '近い簡単な分数がないので、列ができずにらせんになる。'}<br>黄金角 ＝ 360° × (1 − 1 ÷ 1.618…) ＝ ${GOLD.toFixed(3)}°。分数の分母はフィボナッチ数 1, 2, 3, 5, 8, 13, 21, 34, 55…`;
  redraw();
}
const anim = loop((dt) => { state.shown = Math.min(state.n, state.shown + Math.max(1, Math.round(dt / 16 * Math.max(1, state.n / 300)))); redraw(); if (state.shown >= state.n) { render(); return false; } });
$('playBtn').addEventListener('click', () => { if (anim.running) { anim.stop(); return; } state.shown = 0; anim.start(); });
const setSp = seg('spSeg', (v) => { state.sp = Number(v); redraw(); });
[['a', 'aR'], ['fine', 'fR'], ['n', 'nR'], ['size', 'sR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.shown = state.n; anim.stop(); render(); }));
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('phyllotaxis', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    anim.stop();
    if (num(v.angle) !== null) { state.a = num(v.angle); state.fine = 0; }
    if (num(v.n) !== null) state.n = num(v.n);
    if (v.sp !== '' && v.sp !== undefined && num(v.sp) !== null) { state.sp = num(v.sp); setSp(String(state.sp)); }
    state.shown = state.n;
  }
  render();
});
