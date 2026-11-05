'use strict';

/*
 * 色覚の多様性とカラーユニバーサルデザイン（情報Ⅰ (2)）
 * Machado et al. (2009) の行列（強度 1.0）を直線 RGB にかけて見え方を近似する。
 * 見分けやすさは Lab 色空間でのきょり（CIE76）で、コントラスト比は WCAG の式で求める。
 */
const { $, canvas, seg, esc } = window.Kit;
const { hideable, redrawer, FONT, COLORS } = window.Plot;
const M = {
  p: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  d: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  t: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
const PAL = { bad: ['#d62728', '#2ca02c', '#e8710a', '#8c6d31'], good: ['#d55e00', '#0072b2', '#f0e442', '#009e73'] };
const NAMES = ['1 組', '2 組', '3 組', '4 組'], DATA = [34, 52, 41, 28];
const state = { type: 'p', pal: 'bad', own: ['#d62728', '#2ca02c', '#e8710a', '#8c6d31'], mark: false, img: null };
const lesson = { answer: 'show' };
const h2r = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const r2h = (a) => '#' + a.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
const toL = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const toS = (v) => { v = Math.min(1, Math.max(0, v)); return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055); };
const lum = (rgb) => { const [r, g, b] = rgb.map(toL); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
function sim(rgb, type) {
  if (type === 'g') { const y = toS(lum(rgb)); return [y, y, y]; }
  const l = rgb.map(toL), m = M[type];
  return m.map((row) => toS(row[0] * l[0] + row[1] * l[1] + row[2] * l[2]));
}
function lab(rgb) {
  const [r, g, b] = rgb.map(toL), f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const dE = (a, b) => { const A = lab(a), B = lab(b); return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]); };
const colors = () => (state.pal === 'own' ? state.own : PAL[state.pal]);
const cv = $('cv');
function panel(ctx, x, y, w, h, type, title) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = COLORS.ink; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText(title, 6, 16);
  const conv = (hx) => { const c = h2r(hx); return type ? r2h(sim(c, type)) : hx; };
  if (state.img) {
    const r = Math.min((w - 8) / state.img.width, (h - 30) / state.img.height), iw = state.img.width * r, ih = state.img.height * r, off = document.createElement('canvas');
    off.width = Math.max(1, Math.round(iw)); off.height = Math.max(1, Math.round(ih)); const oc = off.getContext('2d'); oc.drawImage(state.img, 0, 0, off.width, off.height);
    if (type) { const d = oc.getImageData(0, 0, off.width, off.height), a = d.data; for (let i = 0; i < a.length; i += 4) { const s = sim([a[i], a[i + 1], a[i + 2]], type); a[i] = s[0]; a[i + 1] = s[1]; a[i + 2] = s[2]; } oc.putImageData(d, 0, 0); }
    ctx.drawImage(off, 4, 26);
    ctx.restore(); return;
  }
  const cols = colors(), bw = (w - 20) / 4, base = h * 0.56, top = 26, mx = Math.max(...DATA);
  DATA.forEach((v, i) => {
    const bh = ((base - top) * v) / mx, bx = 12 + i * bw;
    ctx.fillStyle = conv(cols[i]); ctx.fillRect(bx, base - bh, bw - 8, bh);
    if (state.mark) { ctx.save(); ctx.beginPath(); ctx.rect(bx, base - bh, bw - 8, bh); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2; if (i === 1) for (let k = -bh; k < bw; k += 8) { ctx.beginPath(); ctx.moveTo(bx + k, base); ctx.lineTo(bx + k + bh, base - bh); ctx.stroke(); } if (i === 2) for (let k = 0; k < bh; k += 8) { ctx.beginPath(); ctx.moveTo(bx, base - k); ctx.lineTo(bx + bw, base - k); ctx.stroke(); } if (i === 3) for (let k = 4; k < bw; k += 9) for (let j = 4; j < bh; j += 9) { ctx.beginPath(); ctx.arc(bx + k, base - j, 1.6, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fill(); } ctx.restore(); ctx.fillStyle = COLORS.ink; ctx.font = `11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(NAMES[i], bx + (bw - 8) / 2, base + 13); }
  });
  ctx.strokeStyle = COLORS.soft; ctx.beginPath(); ctx.moveTo(8, base); ctx.lineTo(w - 6, base); ctx.stroke();
  // 路線図
  const y0 = base + 26, gap = (h - y0 - 8) / 4;
  cols.forEach((c, i) => {
    const yy = y0 + gap * (i + 0.5);
    ctx.strokeStyle = conv(c); ctx.lineWidth = 6; ctx.setLineDash(state.mark ? [[], [10, 5], [3, 4], [14, 3, 3, 3]][i] : []);
    ctx.beginPath(); ctx.moveTo(12, yy); ctx.lineTo(w * 0.7, yy + (i % 2 ? -6 : 6)); ctx.stroke(); ctx.setLineDash([]);
    if (state.mark) { ctx.fillStyle = COLORS.ink; ctx.font = `700 11px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(`${'ABCD'[i]} 線`, w * 0.72, yy + 4); }
  });
  ctx.restore();
}
function draw() {
  const { ctx, W, H } = canvas(cv);
  panel(ctx, 0, 0, W / 2 - 4, H, null, 'ふつうの見え方');
  ctx.strokeStyle = '#dfe3e8'; ctx.beginPath(); ctx.moveTo(W / 2, 4); ctx.lineTo(W / 2, H - 4); ctx.stroke();
  const name = { p: 'P 型の見え方の例', d: 'D 型の見え方の例', t: 'T 型の見え方の例', g: '明るさだけ（白黒印刷）' }[state.type];
  if (lesson.answer === 'show') panel(ctx, W / 2 + 4, 0, W / 2 - 4, H, state.type, name);
  else { ctx.fillStyle = COLORS.soft; ctx.font = `700 15px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('どう見えるか予想しよう', W * 0.75, H / 2); }
}
const redraw = redrawer(draw);
function minPair(cs, f) { let best = [1e9, 0, 1]; for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) { const d = dE(f(h2r(cs[i])), f(h2r(cs[j]))); if (d < best[0]) best = [d, i, j]; } return best; }
function update() {
  $('palSel').value = state.pal; $('markChk').checked = state.mark;
  const cs = colors(), box = $('swatches');
  // 色を選んでいる途中でカラーピッカーが閉じないように、選んでいる入力欄は作り直さない
  if (document.activeElement && document.activeElement.closest('#swatches')) { /* そのまま */ } else { box.innerHTML = ''; cs.forEach((c, i) => { const l = document.createElement('label'); l.className = 'check'; l.innerHTML = `${NAMES[i]} <input type="color" value="${c}" aria-label="${NAMES[i]}の色">`; l.querySelector('input').addEventListener('input', (e) => { if (state.pal !== 'own') { state.own = colors().slice(); state.pal = 'own'; } state.own[i] = e.target.value; update(); }); box.append(l); }); }
  const a = minPair(cs, (x) => x), b = minPair(cs, (x) => sim(x, state.type)), hidden = lesson.answer !== 'show';
  $('d0').textContent = a[0].toFixed(0);
  hideable($('d1'), b[0].toFixed(0), hidden);
  $('d1').className = `v ${b[0] < 20 ? 'bad' : 'good'}`;
  $('pairNote').innerHTML = hidden ? '差の数字が大きいほど見分けやすい。' : `いちばん近いのは <b>${NAMES[b[1]]}</b> と <b>${NAMES[b[2]]}</b>。差が 20 より小さいと見分けにくい（目安）。${b[0] < 20 ? '<br>明るさの差をつけるか、模様や文字を足してみよう。' : '<br>この配色なら、この見え方でも区別しやすい。'}`;
  const f = h2r($('fg').value), g = h2r($('bg').value), L1 = lum(f), L2 = lum(g), ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
  $('sample').style.color = $('fg').value; $('sample').style.background = $('bg').value;
  $('contrast').innerHTML = `(${Math.max(L1, L2).toFixed(3)} ＋ 0.05) ÷ (${Math.min(L1, L2).toFixed(3)} ＋ 0.05) ＝ <b>${ratio.toFixed(2)}</b> : 1<br><span class="pill ${ratio >= 4.5 ? 'ok' : 'warn'}">${ratio >= 7 ? 'とても読みやすい（7 以上）' : ratio >= 4.5 ? '読みやすい（4.5 以上）' : ratio >= 3 ? '大きな文字なら可（3 以上）' : '読みにくい（3 未満）'}</span>`;
  redraw();
}
const setType = seg('typeSeg', (v) => { state.type = v; update(); });
$('palSel').addEventListener('change', (e) => { if (e.target.value === 'own') state.own = colors().slice(); state.pal = e.target.value; state.img = null; update(); });
$('markChk').addEventListener('change', (e) => { state.mark = e.target.checked; update(); });
$('fg').addEventListener('input', update); $('bg').addEventListener('input', update);
$('fileIn').addEventListener('change', (e) => { const f = e.target.files[0]; if (!f) return; const img = new Image(); img.onload = () => { state.img = img; URL.revokeObjectURL(img.src); update(); }; img.src = URL.createObjectURL(f); });
new ResizeObserver(redraw).observe(cv);
update();
window.Steps.init('color-universal', (v, { entered }) => {
  if (entered) {
    if (v.type) { state.type = v.type; setType(v.type); }
    if (v.pal) { state.pal = v.pal; state.img = null; }
    state.mark = !!v.mark;
  }
  lesson.answer = v.answer;
  update();
});
