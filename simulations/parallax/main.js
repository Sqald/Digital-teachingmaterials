'use strict';

/*
 * 年周視差と恒星までの距離（地学 (4) 恒星までの距離）
 * 距離 d ＝ 1/p パーセク、1 pc ＝ 3.26 光年。星は黄道の北極の方向にあるとし、空では半径 p の円をえがく。
 * 図はおおげさにして、星までの距離を 1/p に比例しない長さでかく。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { lp: Math.log10(0.768), mon: 0, playing: false };
const lesson = { answer: 'show', lock: false };
const p = () => 10 ** state.lp;
const sc = $('scene'), sctx = sc.getContext('2d'), sk = $('sky'), kctx = sk.getContext('2d');
const fit = (c, x) => { const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; c.width = Math.max(1, r.width * dpr); c.height = Math.max(1, r.height * dpr); x.setTransform(dpr, 0, 0, dpr, 0, 0); return [r.width, r.height]; };
function draw() {
  const hidden = lesson.answer !== 'show';
  let [W, H] = fit(sc, sctx); sctx.clearRect(0, 0, W, H); sctx.fillStyle = '#0a1020'; sctx.fillRect(0, 0, W, H);
  const cx = W / 2, cy = H * 0.75, R = W * 0.22, ang = (state.mon / 12) * 2 * Math.PI, ex = cx + R * Math.cos(ang), ey = cy - R * 0.35 * Math.sin(ang), dist = H * (0.15 + 0.4 * Math.min(1, -state.lp / 2)), sx = cx, sy = cy - R * 0.35 - dist;
  sctx.strokeStyle = 'rgba(255,255,255,0.3)'; sctx.beginPath(); sctx.ellipse(cx, cy, R, R * 0.35, 0, 0, 7); sctx.stroke();
  sctx.fillStyle = '#ffd040'; sctx.beginPath(); sctx.arc(cx, cy, 10, 0, 7); sctx.fill(); sctx.fillStyle = '#4a8ad0'; sctx.beginPath(); sctx.arc(ex, ey, 6, 0, 7); sctx.fill();
  sctx.fillStyle = '#ffe8a0'; sctx.beginPath(); sctx.arc(sx, sy, 5, 0, 7); sctx.fill();
  sctx.strokeStyle = 'rgba(160,200,255,0.6)'; sctx.lineWidth = 1.5; sctx.beginPath(); sctx.moveTo(ex, ey); sctx.lineTo(sx + (sx - ex) * 0.6, sy + (sy - ey) * 0.6); sctx.stroke();
  sctx.strokeStyle = 'rgba(255,208,64,0.6)'; sctx.setLineDash([4, 4]); sctx.beginPath(); sctx.moveTo(cx, cy); sctx.lineTo(sx, sy); sctx.lineTo(cx + R, cy); sctx.stroke(); sctx.setLineDash([]);
  sctx.fillStyle = '#fff'; sctx.font = `11px ${Plot.FONT}`; sctx.textAlign = 'center'; sctx.fillText('太陽', cx, cy + 24); sctx.fillText('地球', ex, ey + 18); sctx.fillText('近くの星', sx, sy - 10); sctx.fillText('1 天文単位', cx + R / 2, cy + 14);
  if (!hidden) { sctx.strokeStyle = COLORS.red; sctx.lineWidth = 2; const a1 = Math.atan2(cy - sy, cx - sx), a2 = Math.atan2(cy - sy, cx + R - sx); sctx.beginPath(); sctx.arc(sx, sy, 26, Math.min(a1, a2), Math.max(a1, a2)); sctx.stroke(); sctx.fillStyle = COLORS.red; sctx.fillText('p', sx + 20, sy + 30); }
  for (let k = 0; k < 40; k++) { sctx.fillStyle = 'rgba(255,255,255,0.5)'; sctx.fillRect((k * 97) % W, (k * 37) % (H * 0.3), 1.5, 1.5); } sctx.fillStyle = '#aaa'; sctx.fillText('とても遠くの星', W / 2, 12);
  [W, H] = fit(sk, kctx); kctx.clearRect(0, 0, W, H); kctx.fillStyle = '#0a1020'; kctx.fillRect(0, 0, W, H);
  for (let k = 0; k < 30; k++) { kctx.fillStyle = 'rgba(255,255,255,0.7)'; kctx.beginPath(); kctx.arc((k * 97) % W, (k * 61) % H, 1.5, 0, 7); kctx.fill(); }
  const scale = (W * 0.38) / 1, rp = Math.max(1, p() * scale), qx = W / 2 - rp * Math.cos(ang), qy = H / 2 + rp * Math.sin(ang);
  kctx.strokeStyle = 'rgba(255,232,160,0.35)'; kctx.setLineDash([3, 3]); kctx.beginPath(); kctx.arc(W / 2, H / 2, rp, 0, 7); kctx.stroke(); kctx.setLineDash([]);
  kctx.fillStyle = '#ffe8a0'; kctx.beginPath(); kctx.arc(qx, qy, 5, 0, 7); kctx.fill();
  kctx.strokeStyle = 'rgba(255,255,255,0.5)'; kctx.beginPath(); kctx.moveTo(W * 0.1, H - 16); kctx.lineTo(W * 0.1 + scale, H - 16); kctx.stroke(); kctx.fillStyle = '#ccc'; kctx.font = `10px ${Plot.FONT}`; kctx.textAlign = 'left'; kctx.fillText('1 秒角（拡大）', W * 0.1, H - 22);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', d = 1 / p();
  $('pR').value = state.lp; $('pV').textContent = `${fmt(p(), p() < 0.1 ? 3 : 2)}″`; $('mR').value = state.mon; $('mV').textContent = `${Math.floor(state.mon) + 1} 月ごろ`; $('pR').disabled = lesson.lock;
  $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 1 年すすめる';
  $('calc').innerHTML = `年周視差 p ＝ ${fmt(p(), 3)} 秒角<br>距離：<b></b><br>光年では：<span></span>`;
  hideable($('calc').querySelector('b'), `1 ÷ ${fmt(p(), 3)} ＝ ${fmt(d, d < 10 ? 2 : 1)} パーセク`, hidden);
  hideable($('calc').querySelector('span'), `${fmt(d, 2)} × 3.26 ＝ ${fmt(d * 3.26, 1)} 光年${Math.abs(p() - 0.768) < 0.01 ? '（ケンタウルス座 α 星ぐらい）' : ''}`, hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.mon += dt * 2; if (state.mon >= 12) { state.mon = 0; state.playing = false; } update(); } requestAnimationFrame(loop); }
$('pR').addEventListener('input', (e) => { state.lp = Number(e.target.value); update(); });
$('mR').addEventListener('input', (e) => { state.mon = Number(e.target.value); update(); });
$('goBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('parallax', (v, { entered }) => {
  if (entered) { const x = Number(v.p); if (v.p !== null && v.p !== '' && v.p !== undefined && Number.isFinite(x) && x > 0) state.lp = Math.log10(x); state.mon = 0; state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
