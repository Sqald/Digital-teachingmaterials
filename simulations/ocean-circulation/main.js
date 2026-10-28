'use strict';

/*
 * 海流と深層循環（地学基礎 (3) 海洋の構造と海水の運動）
 * 海水の密度（めやすの式、kg/m³）：ρ ＝ 1028.1 − 0.0735T − 0.00469T² ＋ (0.802 − 0.002T)(S − 35)。
 * 水塊：表層の暖かい水（25℃、35‰）、北大西洋深層水（2.5℃、34.9‰）、南極底層水（−0.5℃、34.7‰）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const rho = (T, S) => 1028.1 - 0.0735 * T - 0.00469 * T * T + (0.802 - 0.002 * T) * (S - 35);
const WM = [['表層の暖かい水', 25, 35], ['北大西洋深層水', 2.5, 34.9], ['南極底層水', -0.5, 34.7]];
const state = { T: 15, S: 35, wind: true };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 32, xmax: 37, ymin: -2, ymax: 30, pad: { l: 34, r: 10, t: 10, b: 24 } });
const sc = $('scene'), sctx = sc.getContext('2d');
let anim = 0;
const CUR = [
  ['黒潮', [[0.14, 0.72], [0.16, 0.5], [0.24, 0.36]], '#d0402b'], ['北太平洋海流', [[0.26, 0.34], [0.55, 0.3], [0.84, 0.34]], '#e2703a'],
  ['カリフォルニア海流', [[0.86, 0.38], [0.88, 0.55], [0.84, 0.74]], '#1f7ad1'], ['北赤道海流', [[0.82, 0.78], [0.5, 0.8], [0.18, 0.76]], '#e2703a'], ['親潮', [[0.3, 0.12], [0.24, 0.24], [0.2, 0.32]], '#1f7ad1'],
];
function drawScene() {
  const hidden = lesson.answer !== 'show';
  const r = sc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; sc.width = Math.max(1, r.width * dpr); sc.height = Math.max(1, r.height * dpr); sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height; sctx.fillStyle = '#cfe6f7'; sctx.fillRect(0, 0, W, H);
  sctx.fillStyle = '#c9b48a'; sctx.beginPath(); sctx.moveTo(0, 0); sctx.lineTo(W * 0.12, 0); sctx.lineTo(W * 0.1, H * 0.4); sctx.lineTo(W * 0.06, H); sctx.lineTo(0, H); sctx.closePath(); sctx.fill();
  sctx.beginPath(); sctx.moveTo(W, 0); sctx.lineTo(W * 0.92, 0); sctx.lineTo(W * 0.94, H * 0.5); sctx.lineTo(W * 0.9, H); sctx.lineTo(W, H); sctx.closePath(); sctx.fill();
  sctx.fillStyle = '#1f2933'; sctx.font = `11px ${Plot.FONT}`; sctx.textAlign = 'left'; sctx.fillText('アジア', 4, 14); sctx.textAlign = 'right'; sctx.fillText('北アメリカ', W - 4, 14);
  if (state.wind) { sctx.strokeStyle = 'rgba(90,110,130,0.6)'; sctx.lineWidth = 2; [[0.3, '偏西風（西→東）', 1], [0.8, '貿易風（東→西）', -1]].forEach(([y, n, d]) => { for (let k = 0; k < 4; k++) { const x = W * (0.25 + k * 0.17), L = 30; sctx.beginPath(); sctx.moveTo(x - (d * L) / 2, H * (y - 0.08)); sctx.lineTo(x + (d * L) / 2, H * (y - 0.08)); sctx.lineTo(x + (d * L) / 2 - d * 6, H * (y - 0.08) - 4); sctx.stroke(); } sctx.fillStyle = '#5b6672'; sctx.textAlign = 'center'; sctx.fillText(n, W / 2, H * (y - 0.13)); }); }
  CUR.forEach(([n, pts, col]) => { sctx.strokeStyle = col; sctx.lineWidth = n === '黒潮' ? 6 : 4; sctx.beginPath(); sctx.moveTo(pts[0][0] * W, pts[0][1] * H); sctx.quadraticCurveTo(pts[1][0] * W, pts[1][1] * H, pts[2][0] * W, pts[2][1] * H); sctx.stroke(); const [x1, y1] = [pts[1][0] * W, pts[1][1] * H], [x2, y2] = [pts[2][0] * W, pts[2][1] * H], a = Math.atan2(y2 - y1, x2 - x1); sctx.fillStyle = col; sctx.beginPath(); sctx.moveTo(x2, y2); sctx.lineTo(x2 - 11 * Math.cos(a - 0.5), y2 - 11 * Math.sin(a - 0.5)); sctx.lineTo(x2 - 11 * Math.cos(a + 0.5), y2 - 11 * Math.sin(a + 0.5)); sctx.closePath(); sctx.fill();
    const t = (anim * 0.25 + n.length * 0.1) % 1, px = (1 - t) ** 2 * pts[0][0] + 2 * (1 - t) * t * pts[1][0] + t * t * pts[2][0], py = (1 - t) ** 2 * pts[0][1] + 2 * (1 - t) * t * pts[1][1] + t * t * pts[2][1]; sctx.fillStyle = '#fff'; sctx.beginPath(); sctx.arc(px * W, py * H, 3, 0, 7); sctx.fill();
    if (!hidden) { sctx.fillStyle = '#1f2933'; sctx.font = `700 11px ${Plot.FONT}`; sctx.textAlign = 'center'; sctx.fillText(n, pts[1][0] * W, pts[1][1] * H + (n === '北太平洋海流' ? -10 : n === '北赤道海流' ? 18 : 0) + (n === '黒潮' || n === '親潮' ? 0 : 0)); } });
  sctx.fillStyle = '#5b6672'; sctx.font = `11px ${Plot.FONT}`; sctx.textAlign = 'center'; sctx.fillText(hidden ? '流れる向きは時計回り？　反時計回り？' : '時計回りの環流（亜熱帯環流）', W / 2, H * 0.56);
}
function draw() {
  const hidden = lesson.answer !== 'show';
  drawScene();
  plane.begin(); plane.grid(); plane.axes({ ox: 32, oy: -2, xFormat: (v) => `${v}‰`, yFormat: (v) => `${v}℃` });
  plane.contour((S, T) => rho(T, S), [1020, 1022, 1024, 1026, 1027, 1028], { color: 'rgba(31,122,209,0.5)', labels: (l) => fmt(l, 0), nx: 50, ny: 50 });
  if (!hidden) WM.forEach(([n, T, S]) => plane.point(S, T, { r: 5, color: '#1f2933', label: n }));
  plane.point(state.S, state.T, { r: 7, color: COLORS.red });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', d = rho(state.T, state.S), deep = rho(2.5, 34.9);
  $('tR').value = state.T; $('tV').textContent = `${fmt(state.T, 1)}℃`; $('sR').value = state.S; $('sV').textContent = `${fmt(state.S, 2)}‰`; $('windChk').checked = state.wind;
  $('calc').innerHTML = `密度：<b></b><br>深層の水（北大西洋深層水 ${fmt(deep, 2)}）とくらべると：<span></span>`;
  hideable($('calc').querySelector('b'), `${fmt(d, 2)} kg/m³`, hidden);
  hideable($('calc').querySelector('span'), d > deep ? '重い → 沈みこむ' : '軽い → 表層にとどまる', hidden);
  redraw();
}
let last = 0;
function loop(now) { anim += Math.min(0.05, (now - last) / 1000); last = now; drawScene(); requestAnimationFrame(loop); }
for (const [id, k] of [['tR', 'T'], ['sR', 'S']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('windChk').addEventListener('change', (e) => { state.wind = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('ocean-circulation', (v, { entered }) => {
  if (entered) { for (const [k, key] of [['T', 'T'], ['S', 'S']]) { const x = Number(v[key]); if (v[key] !== null && v[key] !== '' && v[key] !== undefined && Number.isFinite(x)) state[k] = x; } }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
