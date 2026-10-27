'use strict';

/*
 * 同位体と原子量（化学基礎 (2) 物質の構成粒子）
 * 2 つの同位体の相対質量と天然の存在比（％）。原子量 ＝ m₁p ＋ m₂(1 − p)。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const EL = {
  cl: { n: '塩素', sym: 'Cl', Z: 17, iso: [[35, 34.969], [37, 36.966]], p: 75.8 },
  cu: { n: '銅', sym: 'Cu', Z: 29, iso: [[63, 62.930], [65, 64.928]], p: 69.2 },
  b: { n: 'ホウ素', sym: 'B', Z: 5, iso: [[10, 10.013], [11, 11.009]], p: 19.9 },
  br: { n: '臭素', sym: 'Br', Z: 35, iso: [[79, 78.918], [81, 80.916]], p: 50.7 },
  h: { n: '水素', sym: 'H', Z: 1, iso: [[1, 1.0078], [2, 2.0141]], p: 99.985 },
};
const state = { el: 'cl', p: 75.8 };
const lesson = { answer: 'show', lock: false };
$('elSeg').innerHTML = Object.entries(EL).map(([k, v]) => `<button type="button" data-e="${k}">${v.n}</button>`).join('');
const avg = () => { const E = EL[state.el], p = state.p / 100; return E.iso[0][1] * p + E.iso[1][1] * (1 - p); };
const cv = $('plane'), ctx = cv.getContext('2d');
const C1 = '#1f7ad1', C2 = '#e2703a';
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, E = EL[state.el], n1 = Math.round(state.p);
  ctx.clearRect(0, 0, W, H);
  // 原子 100 個
  const gs = Math.min(W * 0.42, H * 0.8) / 10, gx = 14, gy = (H - gs * 10) / 2;
  for (let i = 0; i < 100; i++) { ctx.fillStyle = i < n1 ? C1 : C2; ctx.beginPath(); ctx.arc(gx + (i % 10 + 0.5) * gs, gy + (Math.floor(i / 10) + 0.5) * gs, gs * 0.38, 0, 7); ctx.fill(); }
  // てんびん
  const bx0 = W * 0.52, bx1 = W * 0.96, by = H * 0.55, m1 = E.iso[0][0], m2 = E.iso[1][0], lo = m1 - 0.5, hi = m2 + 0.5, X = (m) => bx0 + ((m - lo) / (hi - lo)) * (bx1 - bx0), A = avg();
  ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(bx0, by); ctx.lineTo(bx1, by); ctx.stroke();
  ctx.fillStyle = '#5b6672'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'center';
  for (let m = Math.ceil(lo); m <= hi; m++) { ctx.fillRect(X(m) - 0.5, by, 1, 6); ctx.fillText(m, X(m), by + 18); }
  const w1 = state.p / 100, w2 = 1 - w1, sz = (w) => 8 + 40 * Math.sqrt(w);
  ctx.fillStyle = C1; ctx.fillRect(X(E.iso[0][1]) - sz(w1) / 2, by - 2 - sz(w1), sz(w1), sz(w1));
  ctx.fillStyle = C2; ctx.fillRect(X(E.iso[1][1]) - sz(w2) / 2, by - 2 - sz(w2), sz(w2), sz(w2));
  ctx.fillStyle = '#1f2933'; ctx.font = `700 12px ${Plot.FONT}`;
  ctx.fillText(`${m1}${E.sym} ${fmt(state.p, 1)}%`, X(E.iso[0][1]), by - sz(w1) - 10); ctx.fillText(`${m2}${E.sym} ${fmt(100 - state.p, 1)}%`, X(E.iso[1][1]), by - sz(w2) - 10);
  if (!hidden) { const ax = X(A); ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.moveTo(ax, by + 2); ctx.lineTo(ax - 12, by + 34); ctx.lineTo(ax + 12, by + 34); ctx.closePath(); ctx.fill(); ctx.fillText(`原子量 ${fmt(A, 2)}`, ax, by + 52); }
  else { ctx.fillStyle = COLORS.red; ctx.fillText('支点（原子量）はどこ？', (bx0 + bx1) / 2, by + 52); }
  // 原子核の図
  const nx = W * 0.74, ny = H * 0.16; ctx.font = `12px ${Plot.FONT}`; ctx.fillStyle = '#1f2933';
  ctx.fillText(`陽子 ${E.Z} 個は同じ。中性子 ${m1 - E.Z} 個 と ${m2 - E.Z} 個`, nx, ny);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', E = EL[state.el], p = state.p / 100;
  document.querySelectorAll('#elSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.e === state.el); b.disabled = lesson.lock && b.dataset.e !== state.el; });
  $('pName').textContent = `${E.iso[0][0]}${E.sym} の割合`; $('pR').value = state.p; $('pR').dataset.snap = String(E.p); $('pV').textContent = `${fmt(state.p, 1)}%`;
  $('calc').innerHTML = `${E.iso[0][0]}${E.sym}：相対質量 ${E.iso[0][1]}、陽子 ${E.Z}・中性子 ${E.iso[0][0] - E.Z}<br>${E.iso[1][0]}${E.sym}：相対質量 ${E.iso[1][1]}、陽子 ${E.Z}・中性子 ${E.iso[1][0] - E.Z}<br>原子量：<b></b>`;
  hideable($('calc').querySelector('b'), `${E.iso[0][1]} × ${fmt(p, 4)} ＋ ${E.iso[1][1]} × ${fmt(1 - p, 4)} ＝ ${fmt(avg(), 3)}`, hidden);
  redraw();
}
document.querySelectorAll('#elSeg button').forEach((b) => b.addEventListener('click', () => { state.el = b.dataset.e; state.p = EL[state.el].p; update(); }));
$('pR').addEventListener('input', (e) => { state.p = Number(e.target.value); update(); });
$('natBtn').addEventListener('click', () => { state.p = EL[state.el].p; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('isotopes', (v, { entered }) => {
  if (entered) { if (EL[v.element]) { state.el = v.element; state.p = EL[state.el].p; } const x = Number(v.p); if (v.p !== null && v.p !== '' && v.p !== undefined && Number.isFinite(x)) state.p = x; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
