'use strict';

/*
 * 標識再捕法と区画法（生物 (5) 個体群）
 * 池の魚 N 匹（200〜1000 のどれか、隠す）。2 回目は全体から n 匹を無作為に選ぶ（よくまざった、とする）。
 * 草原は 10 × 10 ＝ 100 区画、植物は場所によって少しかたよって生える。区画を無作為に q 個選んで数える。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 'mr', M: 50, n: 50, q: 5, N: 0, fish: [], plants: [], last: null, est: [] };
const lesson = { answer: 'show', lock: false };
function newWorld() {
  state.N = 200 + Math.floor(Math.random() * 801); state.fish = Array.from({ length: state.N }, () => ({ x: Math.random(), y: Math.random(), mk: false, got: false }));
  const P = 300 + Math.floor(Math.random() * 500); state.plants = Array.from({ length: P }, () => { const cx = Math.random() < 0.5 ? 0.3 : 0.7; return { x: Math.min(0.999, Math.max(0, cx + (Math.random() - 0.5) * 0.9)), y: Math.random() }; });
  state.last = null; state.est = [];
}
function trialMR(keep) {
  state.fish.forEach((f) => { f.mk = false; f.got = false; });
  const idx = [...state.fish.keys()].sort(() => Math.random() - 0.5); idx.slice(0, state.M).forEach((i) => { state.fish[i].mk = true; });
  const idx2 = [...state.fish.keys()].sort(() => Math.random() - 0.5).slice(0, state.n); let m = 0; idx2.forEach((i) => { state.fish[i].got = true; if (state.fish[i].mk) m++; });
  const est = m ? (state.M * state.n) / m : Infinity; if (keep) state.last = { m, est }; state.est.push(est); return est;
}
function trialQ(keep) {
  const cells = [...Array(100).keys()].sort(() => Math.random() - 0.5).slice(0, state.q), cnt = cells.map((c) => state.plants.filter((p) => Math.floor(p.x * 10) + Math.floor(p.y * 10) * 10 === c).length), mean = cnt.reduce((a, b) => a + b, 0) / state.q, est = mean * 100;
  if (keep) state.last = { cells, cnt, mean, est }; state.est.push(est); return est;
}
const cv = $('plane'), ctx = cv.getContext('2d'), hc = $('hist'), hctx = hc.getContext('2d');
const fit = (c, x) => { const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; c.width = Math.max(1, r.width * dpr); c.height = Math.max(1, r.height * dpr); x.setTransform(dpr, 0, 0, dpr, 0, 0); return [r.width, r.height]; };
function draw() {
  const hidden = lesson.answer !== 'show';
  let [W, H] = fit(cv, ctx); ctx.clearRect(0, 0, W, H);
  if (state.mode === 'mr') {
    ctx.fillStyle = '#cfe6f7'; ctx.beginPath(); ctx.ellipse(W / 2, H / 2, W * 0.47, H * 0.45, 0, 0, 7); ctx.fill();
    state.fish.forEach((f) => { const a = f.x * Math.PI * 2, rr = Math.sqrt(f.y) * 0.95, x = W / 2 + Math.cos(a) * rr * W * 0.45, y = H / 2 + Math.sin(a) * rr * H * 0.43; ctx.fillStyle = f.got ? (f.mk ? COLORS.red : '#1f7ad1') : f.mk ? 'rgba(208,64,43,0.45)' : 'rgba(90,110,130,0.35)'; ctx.beginPath(); ctx.arc(x, y, f.got ? 3.2 : 2, 0, 7); ctx.fill(); });
    ctx.fillStyle = '#1f2933'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText('赤：印のある魚　こい色：2 回目に捕まえた魚', 6, H - 6);
  } else {
    const s = Math.min(W, H) - 10, x0 = (W - s) / 2, y0 = 5, g = s / 10; ctx.fillStyle = '#e8f2dc'; ctx.fillRect(x0, y0, s, s);
    state.plants.forEach((p) => { ctx.fillStyle = '#4a8a2a'; ctx.beginPath(); ctx.arc(x0 + p.x * s, y0 + p.y * s, 1.8, 0, 7); ctx.fill(); });
    ctx.strokeStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i <= 10; i++) { ctx.beginPath(); ctx.moveTo(x0 + i * g, y0); ctx.lineTo(x0 + i * g, y0 + s); ctx.moveTo(x0, y0 + i * g); ctx.lineTo(x0 + s, y0 + i * g); ctx.stroke(); }
    if (state.last && state.last.cells) state.last.cells.forEach((c, i) => { const cx = c % 10, cy = Math.floor(c / 10); ctx.strokeStyle = COLORS.red; ctx.lineWidth = 2.5; ctx.strokeRect(x0 + cx * g, y0 + cy * g, g, g); ctx.fillStyle = COLORS.red; ctx.font = `700 11px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(state.last.cnt[i], x0 + (cx + 0.5) * g, y0 + (cy + 0.5) * g + 4); });
  }
  [W, H] = fit(hc, hctx); hctx.clearRect(0, 0, W, H);
  const truth = state.mode === 'mr' ? state.N : state.plants.length, lo = 0, hi = truth * 2.5, B = 25, bins = new Array(B).fill(0); state.est.filter(Number.isFinite).forEach((e) => { const k = Math.min(B - 1, Math.floor(((e - lo) / (hi - lo)) * B)); if (k >= 0) bins[k]++; });
  const mx = Math.max(1, ...bins), bw = (W - 20) / B; bins.forEach((c, i) => { hctx.fillStyle = '#7aa8d8'; hctx.fillRect(10 + i * bw, H - 24 - ((H - 40) * c) / mx, bw - 1, ((H - 40) * c) / mx); });
  hctx.strokeStyle = '#1f2933'; hctx.beginPath(); hctx.moveTo(10, H - 24); hctx.lineTo(W - 10, H - 24); hctx.stroke(); hctx.fillStyle = '#5b6672'; hctx.font = `10px ${Plot.FONT}`; hctx.textAlign = 'center'; for (const v of [0, 0.5, 1, 1.5, 2]) hctx.fillText(fmt(truth * v * 1.25 / 1.25 * 1, 0), 10 + ((truth * v - lo) / (hi - lo)) * (W - 20), H - 10);
  if (!hidden) { const x = 10 + ((truth - lo) / (hi - lo)) * (W - 20); hctx.strokeStyle = COLORS.red; hctx.lineWidth = 2; hctx.beginPath(); hctx.moveTo(x, 10); hctx.lineTo(x, H - 24); hctx.stroke(); hctx.fillStyle = COLORS.red; hctx.fillText('本当の数', x, 10); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', mr = state.mode === 'mr';
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('mRow').hidden = $('nRow').hidden = !mr; $('qRow').hidden = mr;
  for (const [id, k] of [['mR', 'M'], ['nR', 'n'], ['qR', 'q']]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = state[k]; }
  const L = state.last, ok = state.est.filter(Number.isFinite), avg = ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length : null, truth = mr ? state.N : state.plants.length;
  $('calc').innerHTML = (mr ? (L && L.m !== undefined ? `2 回目 ${state.n} 匹のうち印あり ${L.m} 匹<br>N ≒ ${state.M} × ${state.n} ÷ ${L.m} ＝ ${Number.isFinite(L.est) ? fmt(L.est, 0) : '求められない（印が 0）'}` : '「1 回ためす」を押そう') : L && L.cells ? `区画 ${state.q} 個の平均 ${fmt(L.mean, 2)} 本<br>全体 ≒ ${fmt(L.mean, 2)} × 100 区画 ＝ ${fmt(L.est, 0)} 本` : '「1 回ためす」を押そう') + `<br>${ok.length} 回の推定の平均：${avg === null ? '－' : fmt(avg, 0)}<br>本当の数：<b></b>`;
  hideable($('calc').querySelector('b'), `${truth}`, hidden);
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.last = null; state.est = []; update(); }));
for (const [id, k] of [['mR', 'M'], ['nR', 'n'], ['qR', 'q']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.est = []; state.last = null; update(); });
$('runBtn').addEventListener('click', () => { if (state.mode === 'mr') trialMR(true); else trialQ(true); update(); });
$('run50Btn').addEventListener('click', () => { for (let i = 0; i < 50; i++) (state.mode === 'mr' ? trialMR : trialQ)(i === 49); update(); });
$('newBtn').addEventListener('click', () => { newWorld(); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
newWorld(); update();

window.Steps.init('mark-recapture', (v, { entered }) => {
  if (entered) { if (v.mode === 'mr' || v.mode === 'q') state.mode = v.mode; for (const k of ['M', 'n', 'q']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } state.last = null; state.est = []; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
