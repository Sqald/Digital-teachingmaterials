'use strict';

/*
 * 回折格子とスペクトル（物理 (2) 光の干渉）
 * 明線：d sin θ ＝ mλ、スクリーン上の位置 x ＝ L tan θ。明るさ（N 本のスリット）I ＝ (sin(Nφ/2) / (N sin(φ/2)))²、φ ＝ 2π d sin θ / λ（1 本のスリットの幅による回折は考えない）。
 * 白色光は 400〜700 nm の光を重ねて色をつける。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { light: 'mono', d: 2, lam: 550, N: 10, L: 1 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: -1.2, xmax: 1.2, ymin: 0, ymax: 1.1, pad: { l: 30, r: 10, t: 6, b: 22 } });
const lams = () => (state.light === 'mono' ? [state.lam] : state.light === 'two' ? [450, 650] : Array.from({ length: 31 }, (_, i) => 400 + i * 10));
function I(lam, sinT) { const phi = (2 * Math.PI * state.d * 1000 * sinT) / lam, a = Math.sin(phi / 2); if (Math.abs(a) < 1e-9) return 1; return (Math.sin((state.N * phi) / 2) / (state.N * a)) ** 2; }
const xOf = (sinT) => state.L * Math.tan(Math.asin(sinT));
const cv = $('scene'), ctx = cv.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, gx = W * 0.12, sx = W * 0.9, cy = H / 2, xmax = 1.2, scY = (H * 0.45) / xmax;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(0, cy - 10, gx, 20);
  for (let k = -6; k <= 6; k++) { ctx.fillStyle = '#8a97a8'; ctx.fillRect(gx - 2, cy + k * 6 - 2, 4, 3); }
  ctx.fillStyle = '#c3cad2'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('回折格子', gx, H - 8);
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(sx, 6, 6, H - 12); ctx.fillStyle = '#c3cad2'; ctx.fillText('スクリーン', sx, H - 8);
  if (!hidden) for (const lam of lams()) for (let m = -4; m <= 4; m++) {
    const s = (m * lam) / (state.d * 1000); if (Math.abs(s) >= 1) continue; const x = xOf(s); if (Math.abs(x) > xmax) continue;
    const yy = cy - x * scY; ctx.strokeStyle = Color.css(lam, state.light === 'white' ? 0.25 : 0.6); ctx.lineWidth = state.light === 'white' ? 1 : 1.5; ctx.beginPath(); ctx.moveTo(gx, cy); ctx.lineTo(sx, yy); ctx.stroke();
    ctx.fillStyle = Color.css(lam, 1); ctx.fillRect(sx - 2, yy - 2, 10, 4);
    if (state.light !== 'white' && m >= 0) { ctx.fillStyle = '#fff'; ctx.textAlign = 'right'; ctx.fillText(`m＝${m}`, sx - 6, yy - 4); }
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(gx, cy); ctx.lineTo(sx, cy); ctx.stroke(); ctx.setLineDash([]);
  // グラフ
  plane.setView({ xmin: -xmax, xmax, ymin: 0, ymax: 1.1 }); plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => `${fmt(v, 1)} m`, yFormat: () => '' });
  if (!hidden) for (const lam of lams()) { const pts = []; for (let k = 0; k <= 1200; k++) { const x = -xmax + (2 * xmax * k) / 1200, s = x / Math.hypot(x, state.L); pts.push([x, I(lam, s) * (state.light === 'white' ? 0.9 : 1)]); } plane.poly(pts, { color: Color.css(lam, state.light === 'white' ? 0.5 : 1), width: state.light === 'white' ? 1 : 2.5 }); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', lam = state.light === 'mono' ? state.lam : 650;
  document.querySelectorAll('#lightSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.l === state.light); b.disabled = lesson.lock && b.dataset.l !== state.light; });
  $('lamRow').hidden = state.light !== 'mono';
  for (const [id, k, f] of [['dR', 'd', (v) => `${fmt(v, 2)} μm`], ['lR', 'lam', (v) => `${fmt(v, 0)} nm`], ['nR', 'N', (v) => `${v} 本`], ['LR', 'L', (v) => `${fmt(v, 2)} m`]]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = f(state[k]); $(id).disabled = lesson.lock && !['nR'].includes(id); }
  const lines = [1, 2].map((m) => { const s = (m * lam) / (state.d * 1000); return s < 1 ? `m ＝ ${m}：sin θ ＝ ${fmt(s, 4)}、θ ＝ ${fmt((Math.asin(s) * 180) / Math.PI, 2)}°、x ＝ ${fmt(xOf(s) * 100, 2)} cm` : `m ＝ ${m}：できない（sin θ ＞ 1）`; });
  const mmax = Math.floor((state.d * 1000) / lam);
  $('calc').innerHTML = `1 mm あたり ${fmt(1000 / state.d, 0)} 本の格子${state.light === 'mono' ? '' : '（数値は赤 650 nm）'}<br>明線の位置：<b></b><br>見える明線は m ＝ 0, ±1, …, ±<span></span>`;
  hideable($('calc').querySelector('b'), lines.join('<br>'), hidden);
  hideable($('calc').querySelector('span'), `${mmax}（d ÷ λ ＝ ${fmt((state.d * 1000) / lam, 2)}）`, hidden);
  redraw();
}
document.querySelectorAll('#lightSeg button').forEach((b) => b.addEventListener('click', () => { state.light = b.dataset.l; update(); }));
for (const [id, k] of [['dR', 'd'], ['lR', 'lam'], ['nR', 'N'], ['LR', 'L']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('grating', (v, { entered }) => {
  if (entered) { if (['mono', 'two', 'white'].includes(v.light)) state.light = v.light; for (const [k, key] of [['d', 'd'], ['lam', 'lam'], ['N', 'N']]) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[key] = x; } }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
