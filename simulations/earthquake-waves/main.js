'use strict';

/*
 * 地震の伝わり方（中1 理2-(2) 火山と地震）
 * 震源で同時に P 波（速い・初期微動）と S 波（おそい・主要動）が出る。到着時刻の差（初期微動継続時間）は震源からの距離に比例する。
 * 距離 ＝ 初期微動継続時間 × (Vp × Vs) ÷ (Vp − Vs)。震央・P 波と S 波の速さ・震源の深さを無段階で変えられる。
 */

const { Plane, hideable, COLORS, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const ST = [['A', 40, 30], ['B', 140, 60], ['C', 90, 170], ['D', 220, 200]];
const state = { E: { x: 60, y: 90 }, vp: 6, vs: 3.5, depth: 10, t: 0, run: false, tt: 20 };
const lesson = { answer: 'show', graph: 'show', lock: false };
const dist = ([, x, y]) => Math.hypot(Math.hypot(x - state.E.x, y - state.E.y), state.depth);
const SIZE = 260; // 地図は 260 km 四方

const mc = $('map'), mctx = mc.getContext('2d');
let drag = false;
function toKm(e) { const r = mc.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * SIZE, y: ((e.clientY - r.top) / r.height) * SIZE }; }
mc.addEventListener('pointerdown', (e) => { if (lesson.lock) return; const p = toKm(e); if (Math.hypot(p.x - state.E.x, p.y - state.E.y) < 20) { drag = true; mc.setPointerCapture(e.pointerId); } });
mc.addEventListener('pointermove', (e) => { if (!drag) return; const p = toKm(e); state.E = { x: Math.max(0, Math.min(SIZE, Math.round(p.x / 5) * 5)), y: Math.max(0, Math.min(SIZE, Math.round(p.y / 5) * 5)) }; state.t = 0; update(); });
mc.addEventListener('pointerup', () => { drag = false; });
function drawMap() {
  const r = mc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  mc.width = r.width * dpr; mc.height = r.height * dpr;
  const c = mctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, k = W / SIZE;
  c.fillStyle = '#eef5e6'; c.fillRect(0, 0, W, W);
  c.strokeStyle = '#d3d9df'; c.lineWidth = 1; for (let v = 0; v <= SIZE; v += 50) { c.beginPath(); c.moveTo(v * k, 0); c.lineTo(v * k, W); c.moveTo(0, v * k); c.lineTo(W, v * k); c.stroke(); }
  // 波面（地表での広がり）
  const ring = (v, col) => { const R2 = (v * state.t) ** 2 - state.depth ** 2; if (R2 > 0) { c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); c.arc(state.E.x * k, state.E.y * k, Math.sqrt(R2) * k, 0, Math.PI * 2); c.stroke(); } };
  if (state.t > 0) { ring(state.vp, 'rgba(31,122,209,0.8)'); ring(state.vs, 'rgba(208,64,43,0.8)'); }
  for (const s of ST) { const [n, x, y] = s; const pArr = state.t >= dist(s) / state.vp, sArr = state.t >= dist(s) / state.vs; c.fillStyle = sArr ? '#d0402b' : pArr ? '#1f7ad1' : '#1f2933'; c.beginPath(); c.arc(x * k, y * k, 7, 0, Math.PI * 2); c.fill(); c.fillStyle = '#1f2933'; c.font = `700 13px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(n, x * k + 10, y * k); }
  c.strokeStyle = '#d0402b'; c.lineWidth = 3; const ex = state.E.x * k, ey = state.E.y * k; c.beginPath(); c.moveTo(ex - 8, ey - 8); c.lineTo(ex + 8, ey + 8); c.moveTo(ex + 8, ey - 8); c.lineTo(ex - 8, ey + 8); c.stroke();
  c.fillStyle = '#5b6672'; c.font = `11px ${FONT}`; c.textAlign = 'left'; c.fillText('1 目もり 50 km　青：P 波　赤：S 波', 6, W - 8);
}
const sc = $('seis'), sctx = sc.getContext('2d');
function drawSeis() {
  const r = sc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  sc.width = r.width * dpr; sc.height = r.height * dpr;
  const c = sctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, tmax = 90, X = (t) => 30 + (t / tmax) * (W - 40);
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#5b6672'; c.font = `11px ${FONT}`; c.textAlign = 'center';
  for (let t = 0; t <= tmax; t += 10) { c.fillRect(X(t), H - 18, 1, 4); c.fillText(String(t), X(t), H - 6); }
  ST.forEach((s, i) => {
    const y = 26 + i * (H - 50) / ST.length + 10, tp = dist(s) / state.vp, ts = dist(s) / state.vs;
    c.fillStyle = '#1f2933'; c.font = `700 12px ${FONT}`; c.textAlign = 'left'; c.fillText(s[0], 4, y);
    c.strokeStyle = '#1f2933'; c.lineWidth = 1; c.beginPath();
    for (let t = 0; t <= Math.min(tmax, state.t); t += 0.1) {
      let a = 0;
      if (t > tp) a = 3 * Math.sin(t * 25 + i) * Math.min(1, (t - tp));
      if (t > ts) a = 14 * Math.sin(t * 9 + i) * Math.exp(-(t - ts) / 25) * Math.min(1, (t - ts) * 2);
      const px = X(t), py = y + a;
      t === 0 ? c.moveTo(px, py) : c.lineTo(px, py);
    }
    c.stroke();
    if (lesson.answer === 'show' && state.t > ts) { c.fillStyle = 'rgba(31,122,209,0.12)'; c.fillRect(X(tp), y - 16, X(ts) - X(tp), 32); }
  });
  c.fillStyle = '#5b6672'; c.font = `11px ${FONT}`; c.textAlign = 'right'; c.fillText('時刻（秒）', W - 4, H - 22);
}
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 90, ymin: 0, ymax: 300, pad: { l: 44, r: 12, t: 10, b: 24 }, xLabel: '時刻（秒）', yLabel: '震源からの距離（km）' });
function drawGraph() {
  plane.setView({ xmin: 0, xmax: 90, ymin: 0, ymax: 320, xStep: 10, yStep: 50 });
  plane.begin(); plane.grid(); plane.axes();
  if (lesson.graph !== 'show') return;
  plane.func((t) => state.vp * t, { color: COLORS.main, width: 2.5 });
  plane.func((t) => state.vs * t, { color: COLORS.red, width: 2.5 });
  plane.text('P 波', 320 / state.vp, 300, { dx: 6, color: COLORS.main, bold: true });
  plane.text('S 波', 320 / state.vs, 300, { dx: 6, color: COLORS.red, bold: true });
  for (const s of ST) { const d = dist(s); plane.point(d / state.vp, d, { r: 4, color: COLORS.main }); plane.point(d / state.vs, d, { r: 4, color: COLORS.red, label: s[0], dx: 6 }); if (lesson.answer === 'show') plane.segment(d / state.vp, d, d / state.vs, d, { color: COLORS.soft, width: 1.5, dash: [3, 3] }); }
}
function update() {
  const hidden = lesson.answer !== 'show';
  for (const [k, id, u] of [['vp', 'p', ' km/s'], ['vs', 's', ' km/s'], ['depth', 'd', ' km'], ['tt', 't', ' 秒']]) { $(`${id}R`).value = state[k]; $(`${id}V`).textContent = `${fmt(state[k], 1)}${u}`; }
  $('pR').disabled = $('sR').disabled = $('dR').disabled = lesson.lock;
  $('clock').textContent = `${fmt(state.t, 1)} 秒`;
  $('tbl').innerHTML = '<tr><th>地点</th><th>震源から</th><th>P 波</th><th>S 波</th><th>初期微動</th></tr>' + ST.map((s) => `<tr><th>${s[0]}</th><td></td><td>${fmt(dist(s) / state.vp, 1)}</td><td>${fmt(dist(s) / state.vs, 1)}</td><td></td></tr>`).join('');
  [...$('tbl').rows].slice(1).forEach((tr, i) => { const d = dist(ST[i]); hideable(tr.cells[1], `${fmt(d, 0)} km`, hidden); hideable(tr.cells[4], `${fmt(d / state.vs - d / state.vp, 1)} 秒`, hidden); });
  const kk = (state.vp * state.vs) / (state.vp - state.vs);
  $('calc').innerHTML = `1 km あたりの差 ＝ 1/${fmt(state.vs, 1)} − 1/${fmt(state.vp, 1)} ＝ ${fmt(1 / state.vs - 1 / state.vp, 4)} 秒<br>距離 ＝ ${fmt(state.tt, 1)} × ${fmt(state.vp, 1)} × ${fmt(state.vs, 1)} ÷ (${fmt(state.vp, 1)} − ${fmt(state.vs, 1)}) ＝ <b></b>`;
  hideable($('calc').querySelector('b'), `${fmt(state.tt * kk, 1)} km`, hidden);
  $('graphStage').classList.toggle('covered', lesson.graph !== 'show');
  drawMap(); drawSeis(); drawGraph();
}
let last = 0;
function tick(now) { if (!state.run) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; state.t += dt * 12; if (state.t > 90) { state.t = 90; state.run = false; } update(); if (state.run) requestAnimationFrame(tick); }
$('goBtn').addEventListener('click', () => { state.t = 0; state.run = true; last = performance.now(); requestAnimationFrame(tick); });
for (const [k, id] of [['vp', 'p'], ['vs', 's'], ['depth', 'd'], ['tt', 't']]) $(`${id}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(() => { drawMap(); drawSeis(); drawGraph(); }).observe(document.querySelector('.sim'));
update();

window.Steps.init('earthquake-waves', (v, { entered }) => {
  if (entered && v.run === 'done') { state.t = 90; }
  else if (entered) state.t = 0;
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  update();
});
