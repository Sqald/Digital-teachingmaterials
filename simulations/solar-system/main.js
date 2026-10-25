'use strict';

/*
 * 太陽系の惑星（中3 理2-(6) 太陽系と恒星）
 * 惑星の値は理科年表などのおよその値（距離 au、赤道直径 km、公転周期 年、密度 g/cm³、質量 地球 ＝ 1）。太陽の直径 1392700 km、1 au ＝ 1.496 億 km。
 * 縮尺の計算機：太陽の模型の直径 D cm のとき、縮尺 ＝ D ÷ 1392700 km。惑星の直径 ＝ 実際 × 縮尺、太陽からの距離 ＝ 距離 × 1.496×10⁸ km × 縮尺。
 * ケプラーの第 3 法則：T² ＝ a³（T 年、a au）。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const PL = [
  ['水星', 0.387, 4879, 0.241, 5.43, 0.055, '#b5a99a', 0], ['金星', 0.723, 12104, 0.615, 5.24, 0.815, '#e8cf8c', 0], ['地球', 1, 12756, 1, 5.51, 1, '#3d7fd8', 1], ['火星', 1.524, 6792, 1.881, 3.93, 0.107, '#d06a3a', 2],
  ['木星', 5.203, 142984, 11.86, 1.33, 317.8, '#d8b48a', 95], ['土星', 9.537, 120536, 29.46, 0.69, 95.2, '#e6d39a', 146], ['天王星', 19.19, 51118, 84.0, 1.27, 14.5, '#9fd6e0', 28], ['海王星', 30.07, 49528, 164.8, 1.64, 17.1, '#4f6fd8', 16],
].map(([n, a, d, T, rho, m, c, moons]) => ({ n, a, d, T, rho, m, c, moons }));
const SUN = 1392700, AU = 1.496e8;
const state = { tab: 'orbit', zoom: 'inner', t: 0, playing: true, S: 30 };
const lesson = { answer: 'show', lock: false };
function setup(c) { const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; c.width = Math.max(1, r.width * dpr); c.height = Math.max(1, r.height * dpr); const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, r.width, r.height); return { x, W: r.width, H: r.height }; }
function len(km) { if (km >= 1000) return `${fmt(km, km >= 1e4 ? 0 : 1)} km`; const m = km * 1000; if (m >= 1) return `${fmt(m, m >= 100 ? 0 : 1)} m`; const mm = m * 1000; if (mm >= 10) return `${fmt(mm / 10, 1)} cm`; return `${fmt(mm, mm < 1 ? 2 : 1)} mm`; }

function draw() {
  const { x, W, H } = setup($('plane')), hidden = lesson.answer !== 'show';
  x.font = `12px ${Plot.FONT}`; x.textAlign = 'center';
  if (state.tab === 'orbit') {
    const list = state.zoom === 'inner' ? PL.slice(0, 4) : PL, amax = list[list.length - 1].a, R = Math.min(W, H) * 0.46, cx = W / 2, cy = H / 2;
    x.fillStyle = '#ffcc33'; x.beginPath(); x.arc(cx, cy, state.zoom === 'inner' ? 10 : 6, 0, Math.PI * 2); x.fill();
    for (const p of list) {
      const r = (p.a / amax) * R, th = (2 * Math.PI * state.t) / p.T;
      x.strokeStyle = 'rgba(255,255,255,0.18)'; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.stroke();
      const px = cx + Math.cos(th) * r, py = cy - Math.sin(th) * r;
      x.fillStyle = p.c; x.beginPath(); x.arc(px, py, state.zoom === 'inner' ? 6 : 4 + Math.min(4, p.d / 40000), 0, Math.PI * 2); x.fill();
      x.fillStyle = '#dde'; x.fillText(p.n, px, py - 10);
    }
    x.fillStyle = '#fff'; x.textAlign = 'left'; x.fillText(`${fmt(state.t, 2)} 年後（距離は実際の比、惑星の大きさは大きくかいている）`, 8, 16);
  } else if (state.tab === 'size') {
    // 太陽の一部と、惑星を同じ縮尺で
    const k = Math.min(H * 0.42, (W - 110) / 3.3) / 142984, base = H * 0.55;
    x.fillStyle = '#ffcc33'; const rs = (SUN / 2) * k; x.beginPath(); x.arc(-rs + 30, base, rs, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#7a5a00'; x.textAlign = 'left'; x.fillText('太陽（ほんの一部）', 6, 18);
    let px = 50;
    PL.forEach((p, i) => {
      const r = (p.d / 2) * k; px += Math.max(r, 5);
      x.fillStyle = p.c; x.beginPath(); x.arc(px, base, Math.max(1.5, r), 0, Math.PI * 2); x.fill();
      if (p.n === '土星') { x.strokeStyle = 'rgba(230,211,154,0.8)'; x.lineWidth = 2; x.beginPath(); x.ellipse(px, base, r * 2.0, r * 0.45, -0.3, 0, Math.PI * 2); x.stroke(); }
      // 小さい惑星は名前を上下にずらす
      const dy = i < 4 ? (i % 2 ? -1 : 1) * (28 + 16 * Math.floor(i / 2)) : Math.max(r, 6) + 16;
      x.fillStyle = '#dde'; x.textAlign = 'center'; x.fillText(p.n, px, base + dy);
      if (!hidden) x.fillText(`${fmt(p.d / 12756, 2)} 倍`, px, base + dy + (i < 4 && i % 2 ? -14 : 14));
      px += Math.max(r, 5) + (i < 4 ? 14 : 10);
    });
    x.fillStyle = '#aab'; x.textAlign = 'left'; x.fillText('数字は地球の直径の何倍か', 6, H - 8);
  } else {
    // log–log：距離と公転周期
    const L = 56, B = 34, T = 14, Rr = 14, X = (a) => L + ((Math.log10(a) + 0.6) / 2.3) * (W - L - Rr), Y = (t) => H - B - ((Math.log10(t) + 0.8) / 3.2) * (H - B - T);
    x.strokeStyle = 'rgba(255,255,255,0.15)'; x.fillStyle = '#aab'; x.font = `11px ${Plot.FONT}`;
    for (const a of [0.3, 1, 3, 10, 30]) { x.beginPath(); x.moveTo(X(a), T); x.lineTo(X(a), H - B); x.stroke(); x.textAlign = 'center'; x.fillText(`${a} au`, X(a), H - 18); }
    for (const t of [0.2, 1, 10, 100]) { x.beginPath(); x.moveTo(L, Y(t)); x.lineTo(W - Rr, Y(t)); x.stroke(); x.textAlign = 'right'; x.fillText(`${t} 年`, L - 4, Y(t) + 4); }
    x.textAlign = 'center'; x.fillText('太陽からの距離（目もりは 10 倍ずつ）', (L + W) / 2, H - 4);
    if (!hidden) { x.strokeStyle = '#e2703a'; x.lineWidth = 2; x.beginPath(); x.moveTo(X(0.3), Y(0.3 ** 1.5)); x.lineTo(X(40), Y(40 ** 1.5)); x.stroke(); x.fillStyle = '#e2703a'; x.textAlign = 'left'; x.fillText('T² ＝ a³（T ＝ a^1.5）', X(1.3), Y(1.3 ** 1.5) - 10); }
    for (const p of PL) { x.fillStyle = p.c; x.beginPath(); x.arc(X(p.a), Y(p.T), 6, 0, Math.PI * 2); x.fill(); x.fillStyle = '#dde'; x.textAlign = 'left'; x.fillText(p.n, X(p.a) + 8, Y(p.T) + 4); }
  }
}
const redraw = redrawer(draw);

function update() {
  const hidden = lesson.answer !== 'show';
  document.querySelectorAll('#tabSeg button').forEach((b) => b.classList.toggle('active', b.dataset.t === state.tab));
  document.querySelectorAll('#zoomSeg button').forEach((b) => b.classList.toggle('active', b.dataset.z === state.zoom));
  $('orbitCtl').hidden = state.tab !== 'orbit';
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 動かす';
  $('sR').value = state.S; $('sV').textContent = `${fmt(state.S, 0)} cm`; $('sR').disabled = lesson.lock;
  $('tbl').innerHTML = '<tr><th>惑星</th><th>太陽からの距離（au）</th><th>直径（地球＝1）</th><th>公転周期（年）</th><th>密度（g/cm³）</th><th>質量（地球＝1）</th><th>衛星の数</th></tr>'
    + PL.map((p, i) => `<tr class="${p.n === '地球' ? 'earth' : ''}"><th>${p.n}${i < 4 ? '<br><small>地球型</small>' : '<br><small>木星型</small>'}</th><td>${fmt(p.a, 2)}</td><td>${fmt(p.d / 12756, 2)}</td><td>${fmt(p.T, 2)}</td><td>${fmt(p.rho, 2)}</td><td>${fmt(p.m, 2)}</td><td>${p.moons}</td></tr>`).join('');
  if (hidden) $('tbl').querySelectorAll('td').forEach((td, i) => { if (i % 6 !== 0) hideable(td, td.innerHTML, true); });
  const sc = state.S / 1e5 / SUN; // km あたり（km の模型の長さ）
  $('calc').innerHTML = `縮尺：1 ÷ ${fmt(SUN / (state.S / 1e5), 0)}<br>` + PL.map((p) => `${p.n}：直径 <b></b>、太陽から <span></span>`).join('<br>');
  const bs = $('calc').querySelectorAll('b'), ss = $('calc').querySelectorAll('span');
  PL.forEach((p, i) => { hideable(bs[i], len(p.d * sc), hidden); hideable(ss[i], len(p.a * AU * sc), hidden); });
  redraw();
}
let last = performance.now();
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing && state.tab === 'orbit') { state.t += dt * (state.zoom === 'inner' ? 0.25 : 4); draw(); } requestAnimationFrame(loop); }
document.querySelectorAll('#tabSeg button').forEach((b) => b.addEventListener('click', () => { state.tab = b.dataset.t; update(); }));
document.querySelectorAll('#zoomSeg button').forEach((b) => b.addEventListener('click', () => { state.zoom = b.dataset.z; update(); }));
$('playBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
$('sR').addEventListener('input', (e) => { state.S = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();
requestAnimationFrame(loop);

window.Steps.init('solar-system', (v, { entered }) => {
  if (entered) {
    if (['orbit', 'size', 'kepler'].includes(v.tab)) state.tab = v.tab;
    const s = Number(v.sun);
    if (v.sun !== null && v.sun !== '' && Number.isFinite(s)) state.S = Math.max(1, Math.min(200, s));
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
