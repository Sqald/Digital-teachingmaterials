'use strict';

/*
 * 電子の比電荷と電気素量（物理 (4) 電子と光）
 * トムソン：極板の長さ L ＝ 5 cm、間かく 4 cm、スクリーンまで D ＝ 15 cm。加速 v ＝ √(2eVa/m)。極板の中の加速度 a ＝ (e/m)(E − vB)（上向き）。
 *   スクリーンでのずれ Y ＝ (a L²/2v²) ＋ (aL/v)(D/v) ＝ a L (L/2 ＋ D)/v²。
 * ミリカン：極板の間かく d ＝ 5 mm。油滴（密度 900 kg/m³）の半径と電荷 n e（n ＝ 1〜6）を乱数で決める。
 *   油滴の速さは (qV/d − mg) に比例する（空気の抵抗で終端速度になるとした見せ方）。q ＝ mgd/V を記録する。測った電圧は 1 V 単位なので少しずれる。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const E = 1.602e-19, ME = 9.109e-31, G = 9.8;
const L = 0.05, D = 0.15, DM = 0.005, RHO = 900;
const state = { mode: 'thomson', Va: 500, Ef: 10000, B: 0, mv: 1000, drop: null, y: 0.5, recs: [] };
const lesson = { answer: 'show', lock: false };
const hp = new Plane($('hist'), { equal: false, xmin: 0, xmax: 11, ymin: 0, ymax: 1, pad: { l: 20, r: 10, t: 8, b: 22 } }); // 横の単位は 10⁻¹⁹ C
function newDrop() { const r = (0.8 + Math.random() * 0.8) * 1e-6, m = (4 / 3) * Math.PI * r ** 3 * RHO, n = 1 + Math.floor(Math.random() * 6); state.drop = { r, m, q: n * E, n }; state.y = 0.5; }
newDrop();
const vel = () => Math.sqrt((2 * E * state.Va) / ME);
function thomsonY() { const v = vel(), a = (E / ME) * (state.Ef - v * state.B * 1e-3); return (a * L * (L / 2 + D)) / (v * v); }
const cv = $('scene'), ctx = cv.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height; ctx.clearRect(0, 0, W, H);
  if (state.mode === 'thomson') {
    const x0 = W * 0.12, xp0 = W * 0.25, sc = (W * 0.7) / (L + D), cy = H / 2, xp1 = xp0 + L * sc, xs = xp0 + (L + D) * sc, ysc = (H * 0.42) / 0.1;
    ctx.fillStyle = "#d0402b"; ctx.fillRect(xp0, cy - 0.02 * ysc - 6, L * sc, 6); ctx.fillStyle = "#1f7ad1"; ctx.fillRect(xp0, cy + 0.02 * ysc, L * sc, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('＋', xp0 + L * sc / 2, cy - 0.02 * ysc - 10); ctx.fillText('−', xp0 + L * sc / 2, cy + 0.02 * ysc + 18);
    if (state.B > 0) { ctx.strokeStyle = 'rgba(120,180,255,0.5)'; for (let x = xp0 + 8; x < xp1; x += 16) for (let y = cy - 0.018 * ysc; y < cy + 0.018 * ysc; y += 16) { ctx.beginPath(); ctx.moveTo(x - 3, y - 3); ctx.lineTo(x + 3, y + 3); ctx.moveTo(x - 3, y + 3); ctx.lineTo(x + 3, y - 3); ctx.stroke(); } }
    ctx.fillStyle = '#5b6672'; ctx.fillRect(x0 - 20, cy - 12, 24, 24); ctx.fillStyle = '#c3cad2'; ctx.fillText('電子銃', x0 - 8, cy + 28);
    ctx.fillStyle = 'rgba(80,230,140,0.9)'; ctx.fillRect(xs, 10, 6, H - 20); ctx.fillStyle = '#c3cad2'; ctx.fillText('スクリーン', xs, H - 2);
    const v = vel(), a = (E / ME) * (state.Ef - v * state.B * 1e-3);
    ctx.strokeStyle = 'rgba(120,255,170,0.95)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x0, cy); ctx.lineTo(xp0, cy);
    for (let k = 0; k <= 30; k++) { const xx = (L * k) / 30, t = xx / v, y = 0.5 * a * t * t; ctx.lineTo(xp0 + xx * sc, cy - Math.max(-0.1, Math.min(0.1, y)) * ysc); }
    const y1 = 0.5 * a * (L / v) ** 2, Y = thomsonY(); ctx.lineTo(xs, cy - Math.max(-0.1, Math.min(0.1, Y)) * ysc); ctx.stroke();
    if (Math.abs(y1) > 0.02) { ctx.fillStyle = '#ffb38a'; ctx.textAlign = 'center'; ctx.fillText('極板に当たってしまう', W / 2, 16); }
    ctx.fillStyle = '#fff'; ctx.textAlign = 'right'; ctx.fillText(`ずれ ${fmt(Y * 100, 2)} cm`, xs - 8, cy - Y * ysc - 6);
  } else {
    const d = state.drop, cx = W * 0.5, top = H * 0.15, bot = H * 0.85, y = top + (bot - top) * state.y;
    ctx.fillStyle = '#d0402b'; ctx.fillRect(W * 0.2, top - 8, W * 0.6, 8); ctx.fillStyle = '#1f7ad1'; ctx.fillRect(W * 0.2, bot, W * 0.6, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText(`＋（${fmt(state.mv, 0)} V）`, W * 0.81, top); ctx.fillText('−（0 V）', W * 0.81, bot + 8);
    ctx.strokeStyle = 'rgba(255,255,255,0.15)'; for (let k = 1; k < 10; k++) { const yy = top + ((bot - top) * k) / 10; ctx.beginPath(); ctx.moveTo(W * 0.42, yy); ctx.lineTo(W * 0.58, yy); ctx.stroke(); }
    ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.arc(cx, y, 4 + d.r * 3e6, 0, 7); ctx.fill();
    ctx.fillStyle = '#c3cad2'; ctx.textAlign = 'left'; ctx.fillText('顕微鏡で見た油滴', 12, 18);
    // 記録のグラフ
    const qs = state.recs, k19 = 1e19;
    hp.begin(); hp.grid();
    const c2 = hp.ctx; c2.save(); c2.font = `10px ${Plot.FONT}`; c2.fillStyle = '#5b6672'; c2.textAlign = 'center'; for (let k = 0; k <= 10; k += 2) c2.fillText(`${k}×10⁻¹⁹ C`, hp.X(k), hp.h - 6); c2.restore();
    if (!hidden) for (let n = 1; n <= 6; n++) { hp.segment(n * E * k19, 0, n * E * k19, 1, { color: 'rgba(208,64,43,0.35)', width: 1.5, dash: [4, 4] }); hp.text(`${n}e`, n * E * k19, 0.95, { align: 'center', size: 10, color: COLORS.red, bg: false }); }
    qs.forEach((q, i) => hp.point(q * k19, 0.15 + 0.1 * (i % 7), { r: 5, color: COLORS.main }));
  }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show';
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('thCtl').hidden = $('noteTh').hidden = state.mode !== 'thomson'; $('miCtl').hidden = $('millBox').hidden = $('noteMi').hidden = state.mode !== 'millikan';
  for (const [id, k, f] of [['vaR', 'Va', (x) => `${x} V`], ['eR', 'Ef', (x) => `${fmt(x, 0)} V/m`], ['bR', 'B', (x) => `${fmt(x, 3)} mT`], ['mvR', 'mv', (x) => `${x} V`]]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = f(state[k]); }
  if (state.mode === 'thomson') {
    const v = vel(), Bbal = (state.Ef / v) * 1e3; $('bR').dataset.snap = `0,${fmt(Bbal, 3)}`;
    const Y = thomsonY(), straight = Math.abs(Y) < 2e-4;
    $('calc').innerHTML = `${straight && state.B > 0 ? `まっすぐ進んだ → v ＝ E/B ＝ ${fmt(state.Ef, 0)} ÷ ${fmt(state.B * 1e-3, 6)} ＝ ${fmt(state.Ef / (state.B * 1e-3) / 1e6, 2)} × 10⁶ m/s<br>` : ''}${state.B === 0 && state.Ef > 0 ? `磁場なし：ずれ Y ＝ ${fmt(Y * 100, 2)} cm<br>e/m ＝ Y v² ÷ {E L (L/2 ＋ D)}（v はつりあいで求めた値を使おう）<br>` : ''}e/m（本当の値）：<b></b><br>電子の速さ（加速電圧から）：<span></span>`;
    hideable($('calc').querySelector('b'), `${(E / ME).toExponential(3)} C/kg`, hidden);
    hideable($('calc').querySelector('span'), `${fmt(v / 1e6, 3)} × 10⁶ m/s`, hidden);
  } else {
    const d = state.drop, mgd = d.m * G * DM;
    $('calc').innerHTML = `この油滴：半径 ${fmt(d.r * 1e6, 3)} μm → 質量 m ＝ ${d.m.toExponential(3)} kg<br>止まる電圧のとき q ＝ mgd/V ＝ ${(mgd).toExponential(3)} ÷ ${state.mv} ＝ ${state.mv > 0 ? (mgd / state.mv).toExponential(3) : '－'} C<br>記録 ${state.recs.length} 個：${state.recs.map((q) => q.toExponential(2)).join('、') || 'なし'}<br>電気素量 e：<b></b>`;
    hideable($('calc').querySelector('b'), `${E.toExponential(3)} C（この油滴の電荷は ${d.n}e）`, hidden);
  }
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.mode === 'millikan') { const d = state.drop, F = (d.q * state.mv) / DM - d.m * G; state.y = Math.max(0, Math.min(1, state.y - (F / (d.m * G)) * dt * 0.25)); draw(); } requestAnimationFrame(loop); }
$('recBtn').addEventListener('click', () => { const d = state.drop; if (state.mv > 0) state.recs.push((d.m * G * DM) / state.mv); update(); });
$('newBtn').addEventListener('click', () => { newDrop(); update(); });
$('clearBtn').addEventListener('click', () => { state.recs = []; update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
for (const [id, k] of [['vaR', 'Va'], ['eR', 'Ef'], ['bR', 'B'], ['mvR', 'mv']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('thomson-millikan', (v, { entered }) => {
  if (entered) { if (v.mode === 'thomson' || v.mode === 'millikan') state.mode = v.mode; if (v.reset) { state.recs = []; newDrop(); } }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
