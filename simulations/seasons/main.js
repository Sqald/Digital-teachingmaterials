'use strict';

/*
 * 季節の変化と地軸の傾き（中3 理2-(6) 地球の公転と季節）
 * 太陽の赤緯 δ ≈ −ε cos(2π (日数 ＋ 10) ÷ 365)（ε：地軸の傾き。夏至 6/21 ごろ ＋ε）。
 * 南中高度 ＝ 90° − φ ＋ δ、昼の長さ ＝ 2H₀ ÷ 15°（cos H₀ ＝ −tan φ tan δ）。
 * 1 日に地面 1 m² が受ける日射量 ∝ H₀ sin φ sin δ ＋ cos φ cos δ sin H₀（大気がないとして、赤道の春分の日を 100 にする）。
 * 光の帯の幅が同じでも、高度 h が低いと当たる面積が 1 ÷ sin h 倍に広がり、面積あたりの光が少なくなる。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const rad = (d) => (d * Math.PI) / 180, deg = (r) => (r * 180) / Math.PI;
const state = { d: 172, tilt: 23.4, lat: 35, playing: false };
const lesson = { answer: 'show', lock: false };
const MD = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function dateText(n) { n = Math.round(n); let m = 0; while (n > MD[m]) { n -= MD[m]; m++; } return `${m + 1}月${n}日`; }
const decl = (d) => -state.tilt * Math.cos((2 * Math.PI * (d + 10)) / 365);
function sunData(d, lat = state.lat) {
  const de = rad(decl(d)), p = rad(lat), c = -Math.tan(p) * Math.tan(de);
  const H0 = c <= -1 ? Math.PI : c >= 1 ? 0 : Math.acos(c);
  const Q = H0 * Math.sin(p) * Math.sin(de) + Math.cos(p) * Math.cos(de) * Math.sin(H0);
  return { dec: deg(de), noon: 90 - lat + deg(de), len: (2 * deg(H0)) / 15, Q: (Q / 1) * 100 };
}
function setup(c) { const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; c.width = Math.max(1, r.width * dpr); c.height = Math.max(1, r.height * dpr); const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, r.width, r.height); return { x, W: r.width, H: r.height }; }

// 公転（上から見た図、少しななめ）
const ang = (d) => (2 * Math.PI * (d - 80)) / 365; // 春分で地球は太陽から見て −x 方向…ここでは角度 0
let orbitGeo = null;
function drawOrbit() {
  const { x, W, H } = setup($('orbit')), cx = W / 2, cy = H / 2, a = W * 0.38, b = H * 0.3;
  orbitGeo = { cx, cy, a, b };
  x.strokeStyle = 'rgba(255,255,255,0.35)'; x.beginPath(); x.ellipse(cx, cy, a, b, 0, 0, Math.PI * 2); x.stroke();
  x.fillStyle = '#ffcc33'; x.beginPath(); x.arc(cx, cy, 16, 0, Math.PI * 2); x.fill();
  x.font = `12px ${Plot.FONT}`; x.fillStyle = '#fff'; x.textAlign = 'center';
  for (const [d, n] of [[80, '春分'], [172, '夏至'], [266, '秋分'], [355, '冬至']]) { const t = ang(d); x.fillText(n, cx - Math.cos(t) * (a + 26), cy + Math.sin(t) * (b + 18) + 4); }
  const t = ang(state.d), ex = cx - Math.cos(t) * a, ey = cy + Math.sin(t) * b;
  // 夏至（6 月）で地球は太陽の下側にあり、地軸はいつも画面の上（夏至の太陽の方）へ傾く
  const tl = rad(state.tilt);
  x.save(); x.translate(ex, ey);
  x.fillStyle = '#2a6bd1'; x.beginPath(); x.arc(0, 0, 13, 0, Math.PI * 2); x.fill();
  // 太陽側を明るく
  const sa = Math.atan2(cy - ey, cx - ex);
  x.fillStyle = 'rgba(0,0,0,0.5)'; x.beginPath(); x.arc(0, 0, 13, sa + Math.PI / 2, sa + (3 * Math.PI) / 2); x.fill();
  // 地軸（上から見ると、北極が画面の上へ sin ε だけずれて見える）
  x.strokeStyle = '#ff6b6b'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(0, 6 + 16 * Math.sin(tl)); x.lineTo(0, -6 - 16 * Math.sin(tl)); x.stroke();
  x.fillStyle = '#ff6b6b'; x.beginPath(); x.arc(0, -6 - 16 * Math.sin(tl), 3, 0, Math.PI * 2); x.fill();
  x.restore();
  // 地軸の傾きは画面の奥行きなので、文字で示す
  x.fillStyle = '#ff9a9a'; x.textAlign = 'left'; x.fillText(`地軸は いつも ↑ の方へ ${fmt(state.tilt, 1)}° 傾く`, 8, 16);
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.fillText(dateText(state.d), ex, ey + 32);
}
// 太陽から見た地球
function drawSide() {
  const { x, W, H } = setup($('side')), cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.36;
  const dec = rad(decl(state.d));
  // 太陽の光は画面の手前から。地軸を太陽の方へ dec だけ傾けた地球を、太陽の方向から見る → 北極が上に、昼の半球のまん中が緯度 dec
  x.fillStyle = '#2a6bd1'; x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.fill();
  // 緯線（太陽の方向から見ると、緯度 φ の線は 高さ R sin(φ − dec) の横線に近い楕円）
  const yOf = (lat) => cy - R * Math.sin(rad(lat) - dec) * 1;
  x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 1;
  for (const L of [-60, -30, 0, 30, 60]) { const y = yOf(L), w = R * Math.cos(rad(L) - dec); x.beginPath(); x.ellipse(cx, y, Math.abs(w), Math.abs(R * Math.sin(dec) * Math.cos(rad(L))) + 0.5, 0, 0, Math.PI * 2); x.stroke(); }
  // 地軸
  const nx = cx, ny = cy - R * Math.cos(dec);
  x.strokeStyle = '#ff6b6b'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(nx, ny - 18); x.lineTo(cx, cy + R * Math.cos(dec) + 18); x.stroke();
  x.fillStyle = '#ff9a9a'; x.font = `12px ${Plot.FONT}`; x.textAlign = 'center'; x.fillText('北極', nx, ny - 22);
  // 選んだ緯度
  const y = yOf(state.lat);
  x.strokeStyle = '#ffd84a'; x.lineWidth = 2.5; x.beginPath(); x.ellipse(cx, y, Math.abs(R * Math.cos(rad(state.lat) - dec)), Math.abs(R * Math.sin(dec) * Math.cos(rad(state.lat))) + 0.5, 0, 0, Math.PI * 2); x.stroke();
  x.fillStyle = '#ffd84a'; x.textAlign = 'left'; x.fillText(`緯度 ${state.lat}°`, cx + R * 0.2, y - 6);
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.fillText('☀ 太陽は手前（光がまっすぐ当たるのは赤緯の所）', cx, H - 8);
  // 光が真上から当たる所
  const sy = yOf(deg(dec));
  x.fillStyle = '#ffcc33'; x.beginPath(); x.arc(cx, sy, 5, 0, Math.PI * 2); x.fill();
}
function drawGraph() {
  const { x, W, H } = setup($('graph')), L = 40, R = 46, T = 10, B = 22;
  const X = (d) => L + ((d - 1) / 364) * (W - L - R), Ya = (v) => H - B - (v / 90) * (H - B - T), Yl = (h) => H - B - (h / 24) * (H - B - T);
  x.font = `10px ${Plot.FONT}`; x.fillStyle = '#5b6672'; x.strokeStyle = '#e6e9ed';
  let acc = 1; for (let m = 0; m < 12; m++) { x.beginPath(); x.moveTo(X(acc), T); x.lineTo(X(acc), H - B); x.stroke(); x.textAlign = 'left'; x.fillText(`${m + 1}月`, X(acc) + 2, H - 8); acc += MD[m]; }
  for (let v = 0; v <= 90; v += 30) { x.textAlign = 'right'; x.fillText(`${v}°`, L - 4, Ya(v) + 3); }
  for (let h = 0; h <= 24; h += 6) { x.textAlign = 'left'; x.fillText(`${h}時間`, W - R + 4, Yl(h) + 3); }
  const hidden = lesson.answer !== 'show';
  const line = (f, Y, col, dash) => { x.strokeStyle = col; x.lineWidth = 2.5; x.setLineDash(dash || []); x.beginPath(); for (let d = 1; d <= 365; d++) { const v = Y(f(d)); if (d === 1) x.moveTo(X(d), v); else x.lineTo(X(d), v); } x.stroke(); x.setLineDash([]); };
  if (!hidden) {
    line((d) => Math.max(0, Math.min(90, sunData(d).noon > 90 ? 180 - sunData(d).noon : sunData(d).noon)), Ya, COLORS.red);
    line((d) => sunData(d).len, Yl, COLORS.main);
    line((d) => Math.max(0, sunData(d).Q) * 0.9, Ya, COLORS.second, [6, 4]);
  }
  x.strokeStyle = 'rgba(0,0,0,0.4)'; x.setLineDash([4, 4]); x.beginPath(); x.moveTo(X(state.d), T); x.lineTo(X(state.d), H - B); x.stroke(); x.setLineDash([]);
  x.font = `11px ${Plot.FONT}`; x.textAlign = 'left';
  x.fillStyle = COLORS.red; x.fillText('赤：南中高度（左の目もり）', L + 4, T + 10);
  x.fillStyle = COLORS.main; x.fillText('青：昼の長さ（右の目もり）', L + 160, T + 10);
  x.fillStyle = COLORS.second; x.fillText('緑の点線：1 日の日射量', L + 316, T + 10);
}
function draw() { drawOrbit(); drawSide(); drawGraph(); }
const redraw = redrawer(draw);

function update() {
  const hidden = lesson.answer !== 'show', s = sunData(state.d);
  $('dR').value = state.d; $('tiltR').value = state.tilt; $('latR').value = state.lat;
  $('tiltR').disabled = $('latR').disabled = lesson.lock;
  $('dV').textContent = dateText(state.d); $('tiltV').textContent = `${fmt(state.tilt, 1)}°`; $('latV').textContent = state.lat >= 0 ? `北緯 ${state.lat}°` : `南緯 ${-state.lat}°`;
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 1 年を動かす';
  const sinh = Math.sin(rad(Math.max(0, Math.min(90, s.noon))));
  $('calc').innerHTML = `太陽の赤緯：${fmt(s.dec, 1)}°<br>南中高度 ＝ 90° − ${state.lat}° ＋ (${fmt(s.dec, 1)}°) ＝ <b></b><br>昼の長さ：<span></span><br>光が当たる面積（真上を 1）：<i></i><br>1 日の日射量（赤道の春分を 100）：<u></u>`;
  const bs = $('calc').querySelectorAll('b, span, i, u');
  hideable(bs[0], s.noon <= 0 ? '0°（太陽がのぼらない）' : `${fmt(s.noon > 90 ? 180 - s.noon : s.noon, 1)}°`, hidden);
  hideable(bs[1], `${fmt(s.len, 2)} 時間`, hidden);
  hideable(bs[2], sinh > 0.01 ? `1 ÷ sin ${fmt(Math.min(90, s.noon), 1)}° ＝ ${fmt(1 / sinh, 2)} 倍に広がる` : '－', hidden);
  hideable(bs[3], fmt(Math.max(0, s.Q), 0), hidden);
  redraw();
}
let last = 0;
function tick(now) { if (!state.playing) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; state.d += dt * 30; if (state.d > 365) state.d -= 365; state.d = Math.round(state.d * 10) / 10; update(); requestAnimationFrame(tick); }
$('playBtn').addEventListener('click', () => { state.playing = !state.playing; if (state.playing) { last = performance.now(); requestAnimationFrame(tick); } update(); });
for (const [id, k] of [['dR', 'd'], ['tiltR', 'tilt'], ['latR', 'lat']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
// 公転の図をドラッグして日付を変える
$('orbit').addEventListener('pointerdown', (e) => { const c = $('orbit'); c.setPointerCapture(e.pointerId); const mv = (ev) => { const r = c.getBoundingClientRect(), g = orbitGeo; const t = Math.atan2((ev.clientY - r.top - g.cy) / g.b, -(ev.clientX - r.left - g.cx) / g.a); let d = 80 + (t / (2 * Math.PI)) * 365; d = ((d - 1) % 365 + 365) % 365 + 1; state.d = Math.round(d); update(); }; mv(e); c.onpointermove = mv; c.onpointerup = () => { c.onpointermove = null; }; });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('seasons', (v, { entered }) => {
  if (entered) {
    for (const [k, key, lo, hi] of [['day', 'd', 1, 365], ['tilt', 'tilt', 0, 45], ['lat', 'lat', -90, 90]]) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[key] = Math.max(lo, Math.min(hi, x)); }
    state.playing = false;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
