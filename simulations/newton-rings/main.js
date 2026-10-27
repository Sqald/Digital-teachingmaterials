'use strict';

/*
 * くさび形空気層・ニュートンリング（物理 (2) 光の干渉）
 * 空気層の厚さ d で反射光の強さ I ∝ sin²(2πd/λ)（下の面の反射で π ずれる）。
 * くさび：d ＝ D x / L（上から見たはば 1 cm 分をかく）。リング：d ＝ r² / 2R（中心から 3 mm まで）。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 'wedge', light: 'mono', lam: 589, D: 20, L: 5, R: 2 };
const lesson = { answer: 'show', lock: false };
const I = (d, lam) => Math.sin((2 * Math.PI * d) / lam) ** 2; // d・lam は nm
function rgbAt(d) { if (state.light === 'mono') { const v = I(d, state.lam), [r, g, b] = Color.wavelength(state.lam); return [r * v, g * v, b * v].map(Math.round); } return Color.spectrum((l) => Math.min(1, I(d, l)), { normalize: false }).rgb; }
function size(c) { const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; c.width = Math.max(1, Math.round(r.width * dpr)); c.height = Math.max(1, Math.round(r.height * dpr)); const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); return [x, r.width, r.height]; }
function draw() {
  const hidden = lesson.answer !== 'show';
  const [sc, W, H] = size($('side'));
  sc.clearRect(0, 0, W, H);
  if (state.mode === 'wedge') {
    const x0 = W * 0.08, x1 = W * 0.92, y0 = H * 0.62, gap = H * 0.18 * (state.D / 100);
    sc.fillStyle = 'rgba(80,160,230,0.25)'; sc.fillRect(x0, y0, x1 - x0, 30);
    sc.save(); sc.translate(x0, y0); sc.rotate(-Math.atan2(gap, x1 - x0)); sc.fillRect(0, -30, Math.hypot(x1 - x0, gap), 30); sc.restore();
    sc.fillStyle = '#5b6672'; sc.fillRect(x1 - 4, y0 - gap, 8, gap);
    sc.fillStyle = '#1f2933'; sc.font = `12px ${Plot.FONT}`; sc.textAlign = 'center'; sc.fillText(`D ＝ ${state.D} μm`, x1 - 20, y0 - gap - 40); sc.fillText(`L ＝ ${fmt(state.L, 1)} cm`, (x0 + x1) / 2, y0 + 50);
    for (let k = 1; k <= 3; k++) { const x = x0 + (x1 - x0) * k * 0.2, yy = y0 - gap * k * 0.2; sc.strokeStyle = Color.css(state.light === 'mono' ? state.lam : 550, 0.9); sc.lineWidth = 2; sc.beginPath(); sc.moveTo(x, 10); sc.lineTo(x, y0); sc.stroke(); sc.beginPath(); sc.moveTo(x + 3, yy); sc.lineTo(x + 3, 10); sc.stroke(); }
    sc.fillStyle = '#5b6672'; sc.fillText('光（真上から）', W / 2, 14);
  } else {
    const cx = W / 2, y0 = H * 0.7, Rpx = W * 0.25 * (10 / state.R) ** 0.5;
    sc.fillStyle = 'rgba(80,160,230,0.25)'; sc.fillRect(W * 0.05, y0, W * 0.9, 30);
    sc.beginPath(); const half = W * 0.4, sag = (half * half) / (2 * Rpx * 4); sc.moveTo(cx - half, y0 - sag); sc.quadraticCurveTo(cx, y0 + sag, cx + half, y0 - sag); sc.lineTo(cx + half, y0 - sag - 40); sc.quadraticCurveTo(cx, y0 - 70, cx - half, y0 - sag - 40); sc.closePath(); sc.fill();
    sc.fillStyle = '#1f2933'; sc.font = `12px ${Plot.FONT}`; sc.textAlign = 'center'; sc.fillText(`平凸レンズ（R ＝ ${fmt(state.R, 1)} m）`, cx, y0 - 90); sc.fillText('平面ガラス', cx, y0 + 50);
  }
  const [tc, W2, H2] = size($('top'));
  const img = tc.createImageData(Math.round(W2), Math.round(H2));
  // 画素ごとに色をぬる（厚さ d を計算）
  const cache = new Map();
  for (let py = 0; py < img.height; py++) for (let px = 0; px < img.width; px++) {
    let d;
    if (state.mode === 'wedge') d = ((px / img.width) * 1e7 * state.D) / (state.L * 1e4) * 1; // x：0〜1 cm、d ＝ D x / L（nm）
    else { const rx = ((px - img.width / 2) / (img.width / 2)) * 3e6, ry = ((py - img.height / 2) / (img.height / 2)) * 3e6; d = (rx * rx + ry * ry) / (2 * state.R * 1e9); }
    const key = Math.round(d * 2);
    let c = cache.get(key); if (!c) { c = hidden ? [200, 205, 210] : rgbAt(d); cache.set(key, c); }
    const i = (py * img.width + px) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
  }
  off.width = img.width; off.height = img.height; off.getContext('2d').putImageData(img, 0, 0);
  tc.imageSmoothingEnabled = true; tc.drawImage(off, 0, 0, W2, H2);
  tc.fillStyle = 'rgba(255,255,255,0.85)'; tc.fillRect(4, H2 - 22, 120, 18); tc.fillStyle = '#1f2933'; tc.font = `11px ${Plot.FONT}`; tc.textAlign = 'left';
  tc.fillText(state.mode === 'wedge' ? '横はば 1 cm（左が接している所）' : 'はば 6 mm', 8, H2 - 9);
  if (hidden) { tc.fillStyle = '#d0402b'; tc.font = `700 18px ${Plot.FONT}`; tc.textAlign = 'center'; tc.fillText('？', W2 / 2, H2 / 2); }
}
const off = document.createElement('canvas');
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', lam = state.light === 'mono' ? state.lam : 550;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  document.querySelectorAll('#lightSeg button').forEach((b) => b.classList.toggle('active', b.dataset.l === state.light));
  $('lamRow').hidden = state.light !== 'mono'; $('wedgeCtl').hidden = state.mode !== 'wedge'; $('ringCtl').hidden = state.mode !== 'rings';
  for (const [id, k, f] of [['lR', 'lam', (v) => `${v} nm`], ['DR', 'D', (v) => `${v} μm`], ['LR', 'L', (v) => `${fmt(v, 1)} cm`], ['RR', 'R', (v) => `${fmt(v, 1)} m`]]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = f(state[k]); $(id).disabled = lesson.lock && id !== 'lR'; }
  if (state.mode === 'wedge') {
    const dx = (lam * 1e-9 * state.L * 1e-2) / (2 * state.D * 1e-6);
    $('calc').innerHTML = `${state.light === 'white' ? '（数値は 550 nm）<br>' : ''}暗いしまの間かく Δx ＝ λL ÷ 2D ＝ <b></b><br>1 cm の中の暗いしまの数：<span></span>`;
    hideable($('calc').querySelector('b'), `${lam} × 10⁻⁹ × ${fmt(state.L, 1)} × 10⁻² ÷ (2 × ${state.D} × 10⁻⁶) ＝ ${fmt(dx * 1000, 3)} mm`, hidden);
    hideable($('calc').querySelector('span'), `約 ${fmt(0.01 / dx, 1)} 本`, hidden);
  } else {
    const r = (m) => Math.sqrt(m * lam * 1e-9 * state.R) * 1000;
    $('calc').innerHTML = `${state.light === 'white' ? '（数値は 550 nm）<br>' : ''}m 番目の暗い輪の半径 r ＝ √(mλR)<br>m ＝ 1, 2, 3：<b></b><br>中心は：<span></span>`;
    hideable($('calc').querySelector('b'), `${fmt(r(1), 3)} mm、${fmt(r(2), 3)} mm、${fmt(r(3), 3)} mm（外ほど間かくがせまい）`, hidden);
    hideable($('calc').querySelector('span'), '暗い（接していて d ＝ 0、反射で半波長ずれるだけ）', hidden);
  }
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
document.querySelectorAll('#lightSeg button').forEach((b) => b.addEventListener('click', () => { state.light = b.dataset.l; update(); }));
for (const [id, k] of [['lR', 'lam'], ['DR', 'D'], ['LR', 'L'], ['RR', 'R']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('newton-rings', (v, { entered }) => {
  if (entered) { if (v.mode === 'wedge' || v.mode === 'rings') state.mode = v.mode; if (v.light === 'mono' || v.light === 'white') state.light = v.light; for (const [k, key] of [['lam', 'lam'], ['D', 'D'], ['R', 'R']]) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[key] = x; } }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
