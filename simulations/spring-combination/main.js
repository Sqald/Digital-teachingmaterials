'use strict';

/*
 * ばねの直列・並列（物理基礎 (1) 力）
 * 直列 1/K ＝ 1/k₁ ＋ 1/k₂、並列 K ＝ k₁ ＋ k₂。自然長 0.20 m。図の縮尺は、全体の長さが画面に入るように変える。
 * 並列は 2 本の自然長が同じで、おもりは棒で水平につるす（2 本ののびは同じ）。
 * 答えを隠すと、おもりは手で支えてばねは自然長のまま（のびを予想）。「おもりをつるす」を押すとのびる。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 'series', k1: 20, k2: 20, W: 2, hung: true };
const lesson = { answer: 'show', lock: false };
const cv = $('plane'), ctx = cv.getContext('2d');
const L0 = 0.2;
function Kof() { const { k1, k2 } = state; return state.mode === 'one' ? k1 : state.mode === 'series' ? (k1 * k2) / (k1 + k2) : k1 + k2; }
function spring(x, y0, y1, coils, col, label) {
  ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y0 + 8);
  const body = y1 - y0 - 16;
  for (let i = 1; i < coils; i++) ctx.lineTo(x + (i % 2 ? 12 : -12), y0 + 8 + (body * i) / coils);
  ctx.lineTo(x, y1 - 8); ctx.lineTo(x, y1); ctx.stroke();
  ctx.fillStyle = col; ctx.font = `700 13px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText(label, x + 18, (y0 + y1) / 2);
}
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, top = 30;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#9aa5b1'; ctx.fillRect(W * 0.15, top - 10, W * 0.7, 10);
  const show = state.hung && lesson.answer === 'show' || state.hung && lesson.revealHang;
  const { k1, k2, Wt } = { ...state, Wt: state.W };
  const x1 = show ? Wt / k1 : 0, x2 = show ? Wt / k2 : 0, K = Kof(), xp = show ? Wt / K : 0;
  const cx = W * 0.45, total = state.mode === 'series' ? 2 * L0 + x1 + x2 : L0 + (state.mode === 'one' ? x1 : xp), s = (H - top - 40 - (30 + state.W * 8) * 0.8) / Math.max(0.6, total); // 1 m のピクセル（長くなると縮める）
  // 自然長の目安
  ctx.setLineDash([5, 5]); ctx.strokeStyle = '#c3cad2'; ctx.lineWidth = 1;
  const natEnd = top + (state.mode === 'series' ? 2 * L0 : L0) * s;
  ctx.beginPath(); ctx.moveTo(W * 0.12, natEnd); ctx.lineTo(W * 0.88, natEnd); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#9aa5b1'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText('自然長', W * 0.12, natEnd - 4);
  let bottom;
  if (state.mode === 'one') { bottom = top + (L0 + x1) * s; spring(cx, top, bottom, 14, COLORS.main, `k₁ ＝ ${k1}`); }
  else if (state.mode === 'series') { const mid = top + (L0 + x1) * s; bottom = mid + (L0 + x2) * s; spring(cx, top, mid, 12, COLORS.main, `k₁ ＝ ${k1}`); ctx.fillStyle = '#5b6672'; ctx.beginPath(); ctx.arc(cx, mid, 4, 0, 7); ctx.fill(); spring(cx, mid, bottom, 12, COLORS.second, `k₂ ＝ ${k2}`); }
  else { bottom = top + (L0 + xp) * s; spring(cx - 45, top, bottom, 14, COLORS.main, ''); spring(cx + 45, top, bottom, 14, COLORS.second, ''); ctx.fillStyle = COLORS.main; ctx.font = `700 13px ${Plot.FONT}`; ctx.textAlign = 'right'; ctx.fillText(`k₁ ＝ ${k1}`, cx - 62, (top + bottom) / 2); ctx.fillStyle = COLORS.second; ctx.textAlign = 'left'; ctx.fillText(`k₂ ＝ ${k2}`, cx + 62, (top + bottom) / 2); ctx.fillStyle = '#5b6672'; ctx.fillRect(cx - 55, bottom - 3, 110, 6); }
  // おもり
  if (state.W > 0) {
    const bw = 30 + state.W * 8;
    ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, bottom); ctx.lineTo(cx, bottom + 10); ctx.stroke();
    ctx.fillStyle = '#6b7684'; ctx.fillRect(cx - bw / 2, bottom + 10, bw, bw * 0.8);
    ctx.fillStyle = '#fff'; ctx.font = `700 13px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(`${fmt(state.W, 1)} N`, cx, bottom + 10 + bw * 0.45);
    if (!show) { ctx.fillStyle = '#e8b48a'; ctx.beginPath(); ctx.ellipse(cx + bw / 2 + 14, bottom + 10 + bw * 0.6, 18, 12, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#5b6672'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText('手で支えている', cx + bw / 2 + 36, bottom + 10 + bw * 0.6); }
  }
  // のびの矢印
  if (show && state.W > 0) {
    const ax = W * 0.8; ctx.strokeStyle = COLORS.red; ctx.fillStyle = COLORS.red; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(ax, natEnd); ctx.lineTo(ax, bottom); ctx.stroke();
    ctx.font = `700 13px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText(`のび ${fmt((state.W / K) * 100, 1)} cm`, ax + 6, (natEnd + bottom) / 2);
  }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { k1, k2, W } = state, K = Kof();
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  for (const [id, k, u] of [['k1R', 'k1', ' N/m'], ['k2R', 'k2', ' N/m'], ['wR', 'W', ' N']]) { $(id).value = state[k]; $(id.replace('R', 'V')).textContent = fmt(state[k], 1) + u; $(id).disabled = lesson.lock && id !== 'wR'; }
  $('hangBtn').hidden = !hidden;
  const form = state.mode === 'one' ? `K ＝ k₁ ＝ ${k1}` : state.mode === 'series' ? `1/K ＝ 1/${k1} ＋ 1/${k2} → K ＝ ${fmt(K, 3)}` : `K ＝ ${k1} ＋ ${k2} ＝ ${K}`;
  $('calc').innerHTML = `合成ばね定数：<b></b> N/m<br>全体ののび x ＝ W ÷ K ＝ <span></span>${state.mode === 'series' ? `<br>ばね 1 ののび ${hidden ? '？' : `${fmt((W / k1) * 100, 2)} cm`}、ばね 2 ののび ${hidden ? '？' : `${fmt((W / k2) * 100, 2)} cm`}` : state.mode === 'parallel' ? `<br>ばね 1 の力 ${hidden ? '？' : `${fmt((k1 / K) * W, 2)} N`}、ばね 2 の力 ${hidden ? '？' : `${fmt((k2 / K) * W, 2)} N`}` : ''}`;
  hideable($('calc').querySelector('b'), form, hidden);
  hideable($('calc').querySelector('span'), `${fmt(W, 2)} ÷ ${fmt(K, 3)} ＝ ${fmt(W / K, 4)} m（${fmt((W / K) * 100, 2)} cm）`, hidden);
  redraw();
}
lesson.revealHang = false;
$('hangBtn').addEventListener('click', () => { lesson.revealHang = true; update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; lesson.revealHang = false; update(); }));
for (const [id, k] of [['k1R', 'k1'], ['k2R', 'k2'], ['wR', 'W']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('spring-combination', (v, { entered }) => {
  if (entered) { if (['one', 'series', 'parallel'].includes(v.mode)) state.mode = v.mode; for (const k of ['k1', 'k2', 'W']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } lesson.revealHang = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
