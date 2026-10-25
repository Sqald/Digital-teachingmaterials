'use strict';

/*
 * 雲のでき方（中2 理2-(4) 気象とその変化）
 * 上昇する空気は膨張して温度が下がる（乾燥断熱減率 1℃／100 m）。空気のかたまりの露点も 0.2℃／100 m 下がるので、
 * 気温と露点が等しくなる高さ（雲ができ始める高さ）は 125 m ×（気温 − 露点）。雲ができると 0.5℃／100 m（湿潤断熱減率）。
 * 山をこえて下りる空気は、雨で水分を落としたとして 1℃／100 m で上がる（フェーン現象）。露点はテテンスの式から求める。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const sat = (T) => (217 * 6.1078 * 10 ** ((7.5 * T) / (T + 237.3))) / (T + 273.15);
function dewOf(v) { let lo = -60, hi = 50; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (sat(m) < v) lo = m; else hi = m; } return (lo + hi) / 2; }
const state = { T0: 25, rh: 70, M: 2000, pos: 0, running: false };
const lesson = { answer: 'show', lock: false };

function model() {
  const Td0 = dewOf((sat(state.T0) * state.rh) / 100), zc = 125 * (state.T0 - Td0), M = state.M, cloud = M > zc;
  const Ts = cloud ? state.T0 - zc / 100 - (0.5 * (M - zc)) / 100 : state.T0 - M / 100;
  const Tds = cloud ? Ts : Td0 - (0.2 * M) / 100;
  const Tl = Ts + M / 100, Tdl = Tds + (0.2 * M) / 100;
  const rhl = Math.min(100, (sat(Tdl) / sat(Tl)) * 100);
  return { Td0, zc, cloud, Ts, Tds, Tl, Tdl, rhl };
}
const ground = (x) => state.M * Math.exp(-((x / 0.36) ** 2));
const xOf = (p) => -1 + 2 * p;
function parcel(p, m) {
  const x = xOf(p), z = ground(x);
  if (x <= 0) { const T = z < m.zc ? state.T0 - z / 100 : state.T0 - m.zc / 100 - (0.5 * (z - m.zc)) / 100; return { x, z, T, Td: z < m.zc ? m.Td0 - (0.2 * z) / 100 : T }; }
  return { x, z, T: m.Ts + (state.M - z) / 100, Td: m.Tds + (0.2 * (state.M - z)) / 100 };
}

const plane = new Plane($('plane'), { equal: false, xmin: -1, xmax: 1, ymin: 0, ymax: 3600, pad: { l: 46, r: 8, t: 8, b: 8 } });
const graph = new Plane($('graph'), { equal: false, xmin: -20, xmax: 40, ymin: 0, ymax: 3600, pad: { l: 46, r: 12, t: 8, b: 26 } });

function draw() {
  const m = model(), hidden = lesson.answer !== 'show';
  plane.begin();
  const { ctx } = plane;
  for (let z = 0; z <= 3600; z += 500) { plane.segment(-1, z, 1, z, { color: 'rgba(255,255,255,0.7)', width: 1 }); plane.text(`${z} m`, -1, z, { dx: -4, align: 'right', size: 11, color: COLORS.soft, bg: false }); }
  // 雲（風上の、雲ができる高さより上）と雨
  if (m.cloud) {
    for (let x = -0.9; x <= 0.02; x += 0.035) {
      const zg = ground(x);
      if (zg + 80 < m.zc) continue;
      const zb = Math.max(m.zc, zg), zt = Math.min(3500, state.M + 500);
      for (let z = zb; z < zt; z += 220) plane.circle(x, z + 90, 0.05, { fill: 'rgba(255,255,255,0.9)' });
    }
    for (let x = -0.8; x < -0.05; x += 0.06) { const zg = ground(x); if (m.zc > zg + 60) plane.segment(x, m.zc, x - 0.02, zg + 10, { color: 'rgba(31,122,209,0.5)', width: 1.5, dash: [6, 6] }); }
  }
  const pts = []; for (let x = -1; x <= 1.0001; x += 0.01) pts.push([x, ground(x)]);
  plane.poly([...pts, [1, 0], [-1, 0]], { close: true, fill: '#7a9a5a', color: '#5d7a42', width: 2 });
  if (!hidden && m.zc < 3600) { plane.segment(-1, m.zc, 1, m.zc, { color: COLORS.main, width: 1.5, dash: [7, 5] }); plane.text(`雲ができ始める高さ ${fmt(m.zc, 0)} m`, 0.98, m.zc, { dy: -10, align: 'right', size: 12, bold: true, color: COLORS.main }); }
  plane.text('風 →', -0.95, 3400, { size: 14, bold: true, color: COLORS.soft });
  // 空気のかたまり
  const p = parcel(state.pos, m);
  const inCloud = p.x <= 0 && p.z >= m.zc;
  plane.circle(p.x, p.z + 160, 0.055, { fill: inCloud ? 'rgba(255,255,255,0.95)' : 'rgba(255,190,150,0.85)', color: COLORS.ink, width: 1.5 });
  plane.text(`${fmt(p.T, 1)}℃`, p.x, p.z + 160, { align: 'center', size: 12, bold: true });
  plane.text('ふもと A', -0.98, 0, { dy: -12, size: 12, bold: true, color: '#fff', bg: 'rgba(0,0,0,0.35)' });
  plane.text('ふもと B', 0.98, 0, { dy: -12, align: 'right', size: 12, bold: true, color: '#fff', bg: 'rgba(0,0,0,0.35)' });
  void ctx;
  drawGraph(m, p, hidden);
}
function drawGraph(m, cur, hidden) {
  graph.begin(); graph.grid();
  const { ctx } = graph;
  ctx.save(); ctx.font = `10px ${Plot.FONT}`; ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center';
  for (let t = -20; t <= 40; t += 10) ctx.fillText(`${t}℃`, graph.X(t), graph.h - 8);
  ctx.textAlign = 'right'; for (let z = 0; z <= 3600; z += 1000) ctx.fillText(`${z} m`, graph.pad.l - 4, graph.Y(z) + 3);
  ctx.restore();
  const up = [], dn = [], dew = [];
  for (let p = 0; p <= 1.0001; p += 0.005) { const q = parcel(p, m); (q.x <= 0 ? up : dn).push([q.T, q.z]); if (q.x <= 0) dew.push([q.Td, q.z]); }
  graph.poly(dew, { color: COLORS.second, width: 2, dash: [6, 4] });
  graph.poly(up, { color: COLORS.main, width: 3 });
  if (!hidden || state.pos > 0.5) graph.poly(dn, { color: COLORS.red, width: 3 });
  if (!hidden && m.cloud) graph.point(m.T0 - m.zc / 100 + 0 * m.zc, m.zc, { r: 5, color: COLORS.main, label: '露点に達した', dx: 8 });
  graph.point(cur.T, cur.z, { r: 7, color: COLORS.warm });
  graph.text('青：上る　赤：下りる　緑の点線：露点', 39, 3450, { align: 'right', size: 11, color: COLORS.soft });
}
const redraw = redrawer(draw);

function update() {
  const m = model(), hidden = lesson.answer !== 'show';
  $('tR').value = state.T0; $('hR').value = state.rh; $('mR').value = state.M; $('posR').value = state.pos;
  for (const id of ['tR', 'hR', 'mR']) $(id).disabled = lesson.lock || state.running;
  $('tV').textContent = `${fmt(state.T0, 1)}℃`; $('hV').textContent = `${fmt(state.rh, 0)}％`; $('mV').textContent = `${fmt(state.M, 0)} m`;
  const p = parcel(state.pos, m);
  $('posV').textContent = `${fmt(p.z, 0)} m`;
  $('goBtn').textContent = state.running ? '❚❚ 止める' : '▶ 空気のかたまりを動かす';
  $('calc').innerHTML = `ふもと A の露点：${fmt(m.Td0, 1)}℃<br>雲ができ始める高さ ＝ 125 ×（${fmt(state.T0, 1)} − ${fmt(m.Td0, 1)}）＝ <b></b><br>山頂の気温：<span></span><br>ふもと B の気温：<i></i><br>ふもと B の湿度：<u></u>`;
  const bs = $('calc').querySelectorAll('b, span, i, u');
  hideable(bs[0], m.cloud ? `${fmt(m.zc, 0)} m` : `${fmt(m.zc, 0)} m（山より高いので雲はできない）`, hidden);
  hideable(bs[1], `${fmt(m.Ts, 1)}℃`, hidden);
  hideable(bs[2], `${fmt(m.Tl, 1)}℃${m.cloud ? `（A より ${fmt(m.Tl - state.T0, 1)}℃ 高い：フェーン現象）` : ''}`, hidden);
  hideable(bs[3], `${fmt(m.rhl, 0)}％`, hidden);
  redraw();
}
let last = 0;
function tick(now) { if (!state.running) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; state.pos = Math.min(1, state.pos + dt / 8); if (state.pos >= 1) state.running = false; update(); requestAnimationFrame(tick); }
$('goBtn').addEventListener('click', () => { state.running = !state.running; if (state.running) { if (state.pos >= 1) state.pos = 0; last = performance.now(); requestAnimationFrame(tick); } update(); });
$('resetBtn').addEventListener('click', () => { state.running = false; state.pos = 0; update(); });
$('posR').addEventListener('input', (e) => { state.pos = Number(e.target.value); update(); });
for (const [id, k] of [['tR', 'T0'], ['hR', 'rh'], ['mR', 'M']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('cloud-formation', (v, { entered }) => {
  if (entered) {
    for (const [k, key, lo, hi] of [['temp', 'T0', 0, 35], ['humidity', 'rh', 20, 100], ['mountain', 'M', 0, 3000]]) {
      const x = Number(v[k]);
      if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[key] = Math.max(lo, Math.min(hi, x));
    }
    state.pos = 0; state.running = false;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
