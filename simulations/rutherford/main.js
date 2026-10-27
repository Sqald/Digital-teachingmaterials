'use strict';

/*
 * ラザフォードの散乱実験（物理 (4) 原子の構造）
 * 原子核モデル：クーロン散乱の角 θ ＝ 2 atan(D / 2b)（D ＝ k·2Ze²/K：まっすぐ向かうときの最接近距離、b：ねらいのずれ）。
 * トムソンモデル：原子（半径 R ＝ 10⁻¹⁰ m）に正の電気が一様に広がる → どこを通っても曲がる角はとても小さい（最大でも約 kZ·2e²/(K R)）。
 * 拡大図では D を見やすく大きくかいている。記録は金ぱくを 2000 層の原子として、原子核モデルはいちばん近くを通った原子核 1 つで、
 * トムソンモデルは小さな曲がりが重なるとして角度を決めた多数の α 粒子の分布（0.01° 〜 180°）。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const K = 8.988e9, E = 1.602e-19, MEV = 1.602e-13, R = 1e-10;
const state = { model: 'nucleus', Km: 5, Z: 79, rec: [], paths: [], playing: false };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: -2, xmax: Math.log10(180), ymin: 0, ymax: 1, pad: { l: 36, r: 10, t: 8, b: 24 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const Dmin = () => (K * 2 * state.Z * E * E) / (state.Km * MEV);
function angle(b) {
  if (state.model === 'nucleus') return 2 * Math.atan(Dmin() / (2 * b));
  // 一様な球の電荷：小さい角の近似で θ ≈ (D/R)·2x√(1 − x²)（x ＝ b/R）。最大でも D/R ぐらいでとても小さい
  const x = Math.min(1, b / R); return (Dmin() / R) * 2 * x * Math.sqrt(Math.max(0, 1 - x * x));
}
const LAYERS = 2000; // 金ぱく（厚さ約 0.4 μm）にならぶ原子の層の数
function fire(n) {
  for (let i = 0; i < n; i++) {
    let th;
    if (state.model === 'nucleus') { const b = (R * Math.sqrt(Math.random())) / Math.sqrt(LAYERS); th = angle(b); } // いちばん近くを通った 1 つの原子核で決まるとする
    else { const g = Math.sqrt(-2 * Math.log(Math.random() + 1e-12)) * Math.cos(2 * Math.PI * Math.random()); th = Math.abs(g) * (Dmin() / R) * Math.sqrt(LAYERS) * 0.7; } // 小さな曲がりが重なる
    state.rec.push((th * 180) / Math.PI);
  }
}
const cv = $('scene'), ctx = cv.getContext('2d');
function path(bpx, W, H) { // 拡大図の中の道すじ（ずれ bpx、最接近距離をかく大きさ Dp で計算）
  const Dp = state.model === 'nucleus' ? Math.min(40, 6 + Dmin() * 1e14 * 0.35) : 0, pts = []; let x = -W / 2, y = bpx, vx = 1, vy = 0;
  for (let k = 0; k < 2000; k++) { let ax = 0, ay = 0; if (state.model === 'nucleus') { const r = Math.hypot(x, y), f = (Dp * 0.5) / (r * r * r) * 1; ax = f * x; ay = f * y; } else { const r = Math.hypot(x, y), Rp = H * 0.32; if (r < Rp) { const f = 0.00002 * 0.4; ax = f * x; ay = f * y; } else { const f = (0.00002 * 0.4 * Rp ** 3) / r ** 3; ax = f * x; ay = f * y; } } vx += ax * 2; vy += ay * 2; const s = 2 / Math.hypot(vx, vy); x += vx * s; y += vy * s; pts.push([x, y]); if (Math.abs(x) > W / 2 + 10 || Math.abs(y) > H / 2 + 10) break; }
  return pts;
}
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height; ctx.clearRect(0, 0, W, H); ctx.save(); ctx.translate(W / 2, H / 2);
  if (state.model === 'nucleus') { ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(0, 0, H * 0.32, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#d0402b'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, 7); ctx.fill(); }
  else { ctx.fillStyle = 'rgba(208,64,43,0.25)'; ctx.beginPath(); ctx.arc(0, 0, H * 0.32, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(31,122,209,0.8)'; for (let k = 0; k < 12; k++) { const a = k * 2.4, rr = (H * 0.28 * ((k * 37) % 10)) / 10; ctx.beginPath(); ctx.arc(rr * Math.cos(a), rr * Math.sin(a), 2.5, 0, 7); ctx.fill(); } }
  for (const bpx of state.paths) { const pts = path(bpx, W, H); ctx.strokeStyle = 'rgba(255,211,77,0.75)'; ctx.lineWidth = 1.5; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); }
  ctx.restore();
  ctx.fillStyle = '#c3cad2'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText(state.model === 'nucleus' ? '点線：原子の大きさ。原子核は実際にはもっとずっと小さい' : '赤：正の電気（一様）、青：電子', 8, 16);
  // 分布
  plane.begin(); plane.grid(); const c2 = plane.ctx; c2.save(); c2.font = `10px ${Plot.FONT}`; c2.fillStyle = '#5b6672'; c2.textAlign = 'center'; for (const d of [0.01, 0.1, 1, 10, 90, 180]) c2.fillText(`${d}°`, plane.X(Math.log10(d)), plane.h - 6); c2.restore();
  sketch.draw();
  if (state.rec.length && (!hidden || state.rec.length > 0)) {
    const bins = 40, cnt = new Array(bins).fill(0), lo = -2, hi = Math.log10(180);
    for (const a of state.rec) { const k = Math.floor(((Math.log10(Math.max(a, 0.0101)) - lo) / (hi - lo)) * bins); if (k >= 0 && k < bins) cnt[k]++; }
    const m = Math.max(...cnt, 1);
    cnt.forEach((n, k) => { if (!n) return; const x0 = lo + ((hi - lo) * k) / bins, x1 = lo + ((hi - lo) * (k + 1)) / bins, h = Math.max(0.02, Math.log10(n + 1) / Math.log10(m + 1)); plane.rect(x0, 0, x1, h, { fill: k / bins > 0.75 ? 'rgba(208,64,43,0.8)' : 'rgba(31,122,209,0.6)' }); });
  }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', n = state.rec.length, big = state.rec.filter((a) => a > 90).length, d = Dmin();
  document.querySelectorAll('#modelSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.model); b.disabled = lesson.lock && b.dataset.m !== state.model; });
  $('kR').value = state.Km; $('kV').textContent = `${fmt(state.Km, 1)} MeV`; $('zR').value = state.Z; $('zV').textContent = state.Z; $('kR').disabled = $('zR').disabled = lesson.lock;
  $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ α 粒子を当てる';
  $('calc').innerHTML = `当てた α 粒子：${n} 個<br>90° より大きくはね返った数：<b></b><br>最も近づく距離 d ＝ k(2e)(Ze)/K ＝ <span></span>`;
  hideable($('calc').querySelector('b'), `${big} 個（${n ? fmt((big / n) * 100, 4) : 0}％）`, hidden);
  hideable($('calc').querySelector('span'), `${d.toExponential(2)} m（原子 10⁻¹⁰ m の ${fmt(d / R, 5)} 倍）`, hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { fire(400); if (Math.random() < 0.3) { state.paths.push((Math.random() - 0.5) * 2 * (cv.getBoundingClientRect().height * 0.34) * (Math.random() < 0.5 ? 0.15 : 1)); if (state.paths.length > 14) state.paths.shift(); } if (state.rec.length > 200000) state.playing = false; update(); } requestAnimationFrame(loop); }
$('goBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
$('clearBtn').addEventListener('click', () => { state.rec = []; state.paths = []; update(); });
document.querySelectorAll('#modelSeg button').forEach((b) => b.addEventListener('click', () => { state.model = b.dataset.m; state.rec = []; state.paths = []; update(); }));
for (const [id, k] of [['kR', 'Km'], ['zR', 'Z']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.rec = []; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('rutherford', (v, { entered }) => {
  if (entered) { if (v.model === 'nucleus' || v.model === 'pudding') state.model = v.model; state.rec = []; state.paths = []; state.playing = false; if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
