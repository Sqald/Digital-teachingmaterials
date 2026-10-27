'use strict';

/*
 * 溶液のうすめ方（化学基礎 (3) 物質量）
 * C₁V₁ ＝ C₂V₂。c2 モード：V₁ を決めて C₂ を求める。v1 モード：ほしい C₂ から V₁ を求める（ピペットの体積を自動で決める）。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 'c2', C1: 1, V1: 10, C2: 0.05, V2: 100 };
const lesson = { answer: 'show', lock: false };
const vals = () => { if (state.mode === 'c2') return { V1: state.V1, C2: (state.C1 * state.V1) / state.V2 }; return { V1: (state.C2 * state.V2) / state.C1, C2: state.C2 }; };
const cv = $('plane'), ctx = cv.getContext('2d');
const rnd = (k, s) => Math.abs(Math.sin(k * s) * 43758.5453) % 1;
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, v = vals(), nmol = (state.C1 * v.V1) / 1000, dots = Math.max(1, Math.min(120, Math.round(nmol * 4000)));
  ctx.clearRect(0, 0, W, H); ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'center';
  // もとの溶液（ビーカー）
  const bx = W * 0.05, bw = W * 0.18, bt = H * 0.45, bb = H * 0.9, dens = Math.min(1, state.C1 / 2);
  ctx.fillStyle = `rgba(208,64,43,${0.12 + 0.5 * dens})`; ctx.fillRect(bx, bt + 20, bw, bb - bt - 20);
  ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(bx, bt); ctx.lineTo(bx, bb); ctx.lineTo(bx + bw, bb); ctx.lineTo(bx + bw, bt); ctx.stroke();
  ctx.fillStyle = '#1f2933'; ctx.fillText(`もとの溶液 ${fmt(state.C1, 2)} mol/L`, bx + bw / 2, bb + 16);
  // ホールピペット
  const px = W * 0.36, pt = H * 0.08, pb = H * 0.85, bulbY = H * 0.5;
  ctx.fillStyle = `rgba(208,64,43,${0.12 + 0.5 * dens})`; ctx.beginPath(); ctx.ellipse(px, bulbY, 12, 34, 0, 0, 7); ctx.fill(); ctx.fillRect(px - 2, bulbY, 4, pb - bulbY); ctx.fillRect(px - 2, H * 0.22, 4, bulbY - H * 0.22);
  ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(px, bulbY, 12, 34, 0, 0, 7); ctx.stroke(); ctx.strokeRect(px - 3, pt, 6, bulbY - 34 - pt); ctx.strokeRect(px - 3, bulbY + 34, 6, pb - bulbY - 34);
  ctx.strokeStyle = COLORS.red; ctx.beginPath(); ctx.moveTo(px - 8, H * 0.22); ctx.lineTo(px + 8, H * 0.22); ctx.stroke();
  ctx.fillStyle = '#1f2933'; ctx.fillText('ホールピペット', px, pb + 16); ctx.font = `700 13px ${Plot.FONT}`; ctx.fillText(state.mode === 'v1' && hidden ? '？ mL' : `${fmt(v.V1, 2)} mL`, px, pt - 2 + 0);
  // 矢印
  ctx.strokeStyle = '#9aa5b1'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px + 22, H * 0.6); ctx.lineTo(W * 0.5, H * 0.6); ctx.stroke(); ctx.beginPath(); ctx.moveTo(W * 0.5, H * 0.6); ctx.lineTo(W * 0.5 - 8, H * 0.6 - 5); ctx.lineTo(W * 0.5 - 8, H * 0.6 + 5); ctx.closePath(); ctx.fillStyle = '#9aa5b1'; ctx.fill();
  // メスフラスコ
  const cx = W * 0.72, nw = W * 0.04, R = Math.min(W * 0.14, H * 0.26), by = H * 0.66, mark = H * 0.16, d2 = Math.min(1, v.C2 / 2);
  ctx.save(); ctx.beginPath(); ctx.arc(cx, by, R, 0, 7); ctx.rect(cx - nw / 2, mark, nw, by - mark); ctx.clip(); ctx.fillStyle = `rgba(208,64,43,${0.06 + 0.5 * d2})`; ctx.fillRect(cx - R, mark, 2 * R, by + R - mark);
  ctx.fillStyle = '#d0402b'; for (let k = 0; k < dots; k++) { ctx.beginPath(); ctx.arc(cx - R * 0.75 + rnd(k + 1, 12.9898) * R * 1.5, by - R * 0.75 + rnd(k + 1, 78.233) * R * 1.5, 2.2, 0, 7); ctx.fill(); } ctx.restore();
  ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(cx - nw / 2, H * 0.04); ctx.lineTo(cx - nw / 2, by - R * 0.97); ctx.arc(cx, by, R, -Math.PI / 2 - 0.14, -Math.PI / 2 + 0.14 - 2 * Math.PI, true); ctx.lineTo(cx + nw / 2, H * 0.04); ctx.stroke();
  ctx.strokeStyle = COLORS.red; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - nw, mark); ctx.lineTo(cx + nw, mark); ctx.stroke();
  ctx.fillStyle = '#1f2933'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText(`標線 ${state.V2} mL`, cx + nw + 6, mark + 4);
  ctx.textAlign = 'center'; ctx.font = `700 13px ${Plot.FONT}`; ctx.fillText(state.mode === 'c2' && hidden ? 'うすめた濃度 ？' : `うすめた濃度 ${fmt(v.C2, 4)} mol/L`, cx, by + R + 22);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', v = vals(), n = (state.C1 * v.V1) / 1000;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('v1Row').hidden = state.mode !== 'c2'; $('c2Row').hidden = state.mode !== 'v1';
  for (const [id, k, u, d] of [['c1R', 'C1', 'mol/L', 2], ['v1R', 'V1', 'mL', 1], ['c2R', 'C2', 'mol/L', 3], ['v2R', 'V2', 'mL', 0]]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = `${fmt(state[k], d)} ${u}`; }
  $('calc').innerHTML = state.mode === 'c2'
    ? `溶質 ${fmt(state.C1, 2)} × ${fmt(state.V1, 1)}/1000 ＝ ${fmt(n, 5)} mol（うすめても同じ）<br>うすめた濃度 C₂：<b></b><br>何倍にうすめた？：<span></span>`
    : `C₁V₁ ＝ C₂V₂ より V₁ ＝ C₂V₂ ÷ C₁<br>はかりとる体積 V₁：<b></b><br>何倍にうすめる？：<span></span>`;
  hideable($('calc').querySelector('b'), state.mode === 'c2' ? `${fmt(n, 5)} ÷ ${fmt(state.V2 / 1000, 3)} ＝ ${fmt(v.C2, 4)} mol/L` : `${fmt(state.C2, 3)} × ${state.V2} ÷ ${fmt(state.C1, 2)} ＝ ${fmt(v.V1, 2)} mL`, hidden);
  hideable($('calc').querySelector('span'), `${fmt(state.V2 / v.V1, 2)} 倍`, hidden);
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
for (const [id, k] of [['c1R', 'C1'], ['v1R', 'V1'], ['c2R', 'C2'], ['v2R', 'V2']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('dilution', (v, { entered }) => {
  if (entered) { if (v.mode === 'c2' || v.mode === 'v1') state.mode = v.mode; for (const k of ['C1', 'V1', 'C2', 'V2']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
