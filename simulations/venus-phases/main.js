'use strict';

/*
 * 金星の見え方（中3 理2-(6) 月や金星の運動と見え方）
 * 円軌道で、金星（半径 0.723 au、225 日）・地球（1 au、365 日）が反時計回りに公転する。d 日目の角度は 360° × d ÷ 周期（はじめは内合）。
 * 地球から見た金星の、太陽からの離角 E と、位相角 α（太陽−金星−地球の角）から、明るい部分の割合 k ＝ (1 ＋ cos α) ÷ 2。
 * 見かけの大きさは距離に反比例する（距離 0.28 au で約 60″、1.72 au で約 10″）。
 * 太陽の東にあれば夕方の西の空（よいの明星）、西にあれば明け方の東の空（明けの明星）。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const RV = 0.723, TV = 224.7, TE = 365.25;
const state = { d: 70, fix: false, ve: null, playing: false, revealed: false };
const lesson = { answer: 'show', lock: false };
const deg = (r) => (r * 180) / Math.PI;
function pos() {
  const ae = state.fix ? 0 : (2 * Math.PI * state.d) / TE, av = state.fix ? (2 * Math.PI * state.d) / TV - (2 * Math.PI * state.d) / TE : (2 * Math.PI * state.d) / TV;
  const E = { x: Math.cos(ae), y: Math.sin(ae) }, V = { x: RV * Math.cos(av), y: RV * Math.sin(av) };
  const ev = { x: V.x - E.x, y: V.y - E.y }, es = { x: -E.x, y: -E.y }, dist = Math.hypot(ev.x, ev.y);
  // 離角（地球から見て太陽と金星の間の角。反時計回り＝東がプラス）
  const elong = deg(Math.atan2(es.x * ev.y - es.y * ev.x, es.x * ev.x + es.y * ev.y));
  const vs = { x: -V.x, y: -V.y }, ve = { x: -ev.x, y: -ev.y };
  const alpha = Math.acos((vs.x * ve.x + vs.y * ve.y) / (Math.hypot(vs.x, vs.y) * dist));
  return { E, V, dist, elong, k: (1 + Math.cos(alpha)) / 2, size: 16.6 / dist };
}
function setup(c) { const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; c.width = Math.max(1, r.width * dpr); c.height = Math.max(1, r.height * dpr); const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, r.width, r.height); return { x, W: r.width, H: r.height }; }
function phase(x, cx, cy, r, k, right) {
  x.fillStyle = '#2b2f3a'; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#fff3c8'; x.beginPath(); x.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2, !right); x.fill();
  x.fillStyle = k > 0.5 ? '#fff3c8' : '#2b2f3a'; x.beginPath(); x.ellipse(cx, cy, r * Math.abs(2 * k - 1), r, 0, 0, Math.PI * 2); x.fill();
}
let geo = null;
function draw() {
  const hidden = lesson.answer !== 'show' && !state.revealed, p = pos();
  const { x, W, H } = setup($('plane')), cx = W / 2, cy = H / 2, S = Math.min(W, H) * 0.42;
  geo = { cx, cy, S };
  x.strokeStyle = 'rgba(255,255,255,0.25)'; x.setLineDash([4, 5]);
  x.beginPath(); x.arc(cx, cy, S, 0, Math.PI * 2); x.stroke(); x.beginPath(); x.arc(cx, cy, S * RV, 0, Math.PI * 2); x.stroke(); x.setLineDash([]);
  x.fillStyle = '#ffcc33'; x.beginPath(); x.arc(cx, cy, 16, 0, Math.PI * 2); x.fill();
  const P = (v) => ({ X: cx + v.x * S, Y: cy - v.y * S });
  const e = P(p.E), v = P(p.V);
  // 地球から太陽・金星への線
  x.strokeStyle = 'rgba(255,220,120,0.5)'; x.beginPath(); x.moveTo(e.X, e.Y); x.lineTo(cx, cy); x.stroke();
  x.strokeStyle = 'rgba(255,255,255,0.7)'; x.beginPath(); x.moveTo(e.X, e.Y); x.lineTo(v.X, v.Y); x.stroke();
  // 地球から見た接線（最大離角）
  x.strokeStyle = 'rgba(255,255,255,0.15)';
  const de = Math.hypot(p.E.x, p.E.y), tA = Math.asin(RV / de), base = Math.atan2(-p.E.y, -p.E.x);
  for (const s of [-1, 1]) { x.beginPath(); x.moveTo(e.X, e.Y); x.lineTo(e.X + Math.cos(base + s * tA) * S * 1.4, e.Y - Math.sin(base + s * tA) * S * 1.4); x.stroke(); }
  // 金星（太陽側が明るい）
  const sa = Math.atan2(cy - v.Y, cx - v.X);
  x.fillStyle = '#2b2f3a'; x.beginPath(); x.arc(v.X, v.Y, 9, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#fff3c8'; x.beginPath(); x.arc(v.X, v.Y, 9, sa - Math.PI / 2, sa + Math.PI / 2); x.fill();
  x.fillStyle = '#2a6bd1'; x.beginPath(); x.arc(e.X, e.Y, 10, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#fff'; x.font = `12px ${Plot.FONT}`; x.textAlign = 'center'; x.fillText('金星', v.X, v.Y - 14); x.fillText('地球', e.X, e.Y + 24);
  x.fillText('北極の上から見た図', 70, H - 10);
  // 望遠鏡
  const L = setup($('look'));
  if (hidden) { L.x.fillStyle = '#fff'; L.x.font = `700 15px ${Plot.FONT}`; L.x.textAlign = 'center'; L.x.fillText('？　どう見える？', L.W / 2, L.H / 2); }
  else { const r = Math.min(L.H * 0.46, p.size * 1.4); phase(L.x, L.W / 2, L.H / 2, r, p.k, p.elong > 0); } // 夕方の西の空では右側（太陽の側）が光る
  // 空
  drawSky(p, hidden);
}
function drawSky(p, hidden) {
  const { x, W, H } = setup($('skyC')), evening = p.elong > 0;
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1b2a4a'); g.addColorStop(1, evening ? '#e98a4a' : '#d8a0c0');
  x.fillStyle = g; x.fillRect(0, 0, W, H * 0.8);
  x.fillStyle = '#26301f'; x.fillRect(0, H * 0.8, W, H * 0.2);
  x.fillStyle = '#fff'; x.font = `700 13px ${Plot.FONT}`; x.textAlign = 'center';
  x.fillText(evening ? '夕方の西の空' : '明け方の東の空', W / 2, H - 6);
  if (hidden) return;
  const alt = Math.min(0.75, Math.abs(p.elong) / 55);
  if (Math.abs(p.elong) < 8) { x.fillText('太陽に近すぎて見えない', W / 2, H * 0.4); return; }
  x.fillStyle = '#fffbe0'; x.beginPath(); x.arc(W / 2 + (evening ? -1 : 1) * W * 0.12, H * 0.8 - alt * H * 0.8, 3 + p.size / 15, 0, Math.PI * 2); x.fill();
}
const redraw = redrawer(draw);

function update() {
  const hidden = lesson.answer !== 'show' && !state.revealed, p = pos();
  $('dR').value = state.d; $('dV').textContent = `${state.d} 日目`; $('fixChk').checked = state.fix;
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 日にちを進める';
  $('revealBtn').hidden = !hidden;
  $('calc').innerHTML = `地球からの距離：${fmt(p.dist, 2)} au（${fmt(p.dist * 1.496, 2)} 億 km）<br>太陽からの離角：${fmt(Math.abs(p.elong), 1)}°（太陽の${p.elong > 0 ? '東' : '西'}）<br>明るい部分の割合：<b></b><br>見かけの大きさ：<span></span><br>見える時間帯：<i></i>`;
  const bs = $('calc').querySelectorAll('b, span, i');
  hideable(bs[0], `${fmt(p.k * 100, 0)}％`, hidden);
  hideable(bs[1], `${fmt(p.size * 3.6, 0)}″（いちばん遠いときの ${fmt(1.723 / p.dist, 1)} 倍）`, hidden);
  hideable(bs[2], Math.abs(p.elong) < 8 ? '太陽に近く見えない' : p.elong > 0 ? '夕方の西の空（よいの明星）' : '明け方の東の空（明けの明星）', hidden);
  redraw();
}
let last = 0;
function tick(now) { if (!state.playing) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; state.d = (state.d + dt * 30) % 584; state.d = Math.round(state.d); update(); requestAnimationFrame(tick); }
$('playBtn').addEventListener('click', () => { state.playing = !state.playing; if (state.playing) { last = performance.now(); requestAnimationFrame(tick); } update(); });
$('dR').addEventListener('input', (e) => { state.d = Number(e.target.value); update(); });
$('fixChk').addEventListener('change', (e) => { state.fix = e.target.checked; update(); });
$('revealBtn').addEventListener('click', () => { state.revealed = true; update(); });
$('plane').addEventListener('pointerdown', (e) => {
  if (lesson.lock) return;
  const c = $('plane'); c.setPointerCapture(e.pointerId);
  // 動かすときは地球を止めて、金星だけを動かす（地球から見た位置関係が変わる）
  state.fix = true;
  const mv = (ev) => {
    const r = c.getBoundingClientRect(); let a = Math.atan2(-(ev.clientY - r.top - geo.cy), ev.clientX - r.left - geo.cx);
    if (a < 0) a += 2 * Math.PI;
    state.d = Math.round(((a / (2 * Math.PI)) / (1 / TV - 1 / TE)) % 584); update();
  };
  mv(e); c.onpointermove = mv; c.onpointerup = () => { c.onpointermove = null; };
});
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('venus-phases', (v, { entered }) => {
  if (entered) {
    const d = Number(v.day);
    if (v.day !== null && v.day !== '' && Number.isFinite(d)) state.d = Math.max(0, Math.min(584, Math.round(d)));
    state.fix = !!v.fix; state.playing = false; state.revealed = false;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
