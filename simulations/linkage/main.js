'use strict';

/*
 * 連鎖と組換え（生物 (2) 遺伝子と染色体）
 * 配偶子の割合：組換えなし（親と同じ組み合わせ）各 (100 − r)/2 ％、組換え 各 r/2 ％。検定交雑の子の表現型の割合は配偶子の割合と同じ。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { ph: 'cis', r: 20, obs: null };
const lesson = { answer: 'show', lock: false };
const KEYS = ['AB', 'Ab', 'aB', 'ab'];
function ratios() { const p = (100 - state.r) / 200, q = state.r / 200; return state.ph === 'cis' ? { AB: p, Ab: q, aB: q, ab: p } : { AB: q, Ab: p, aB: p, ab: q }; }
const cc = $('chrom'), cctx = cc.getContext('2d'), bc = $('bars'), bctx = bc.getContext('2d');
const fit = (c, x) => { const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; c.width = Math.max(1, r.width * dpr); c.height = Math.max(1, r.height * dpr); x.setTransform(dpr, 0, 0, dpr, 0, 0); return [r.width, r.height]; };
function chrom(x, top, len, col, genes, w = 14) { cctx.fillStyle = col; cctx.beginPath(); cctx.roundRect(x - w / 2, top, w, len, 7); cctx.fill(); genes.forEach(([g, y]) => { cctx.fillStyle = '#fff'; cctx.fillRect(x - w / 2, top + y - 2, w, 4); cctx.fillStyle = '#1f2933'; cctx.font = `700 13px ${Plot.FONT}`; cctx.textAlign = 'left'; cctx.fillText(g, x + w / 2 + 4, top + y + 5); }); }
function draw() {
  const hidden = lesson.answer !== 'show';
  let [W, H] = fit(cc, cctx); cctx.clearRect(0, 0, W, H);
  const top = 20, len = H * 0.36, dist = 10 + (len - 30) * Math.min(1, state.r / 50), yA = 15, yB = yA + dist, cis = state.ph === 'cis';
  chrom(W * 0.3, top, len, '#1f7ad1', [['A', yA], [cis ? 'B' : 'b', yB]]); chrom(W * 0.45, top, len, '#d0402b', [['a', yA], [cis ? 'b' : 'B', yB]]);
  cctx.fillStyle = '#5b6672'; cctx.font = `11px ${Plot.FONT}`; cctx.textAlign = 'center'; cctx.fillText('F₁ の相同染色体', W * 0.37, top + len + 16); cctx.fillText(`遺伝子の間のきょり（組換え価 ${fmt(state.r, 1)}%）`, W * 0.37, top + len + 30);
  // 4 つの配偶子
  const R = ratios(), gy = H * 0.62;
  KEYS.forEach((k, i) => { const x = W * (0.14 + i * 0.24), A = k[0], B = k[1], rec = (cis && (k === 'Ab' || k === 'aB')) || (!cis && (k === 'AB' || k === 'ab')); cctx.fillStyle = '#1f7ad1'; cctx.beginPath(); cctx.roundRect(x - 7, gy, 14, (yB - yA) * 0.5 + 12, 7); cctx.fill(); cctx.fillStyle = A === 'A' ? '#1f7ad1' : '#d0402b'; cctx.fillRect(x - 7, gy, 14, 10); cctx.fillStyle = (B === 'B') === cis ? '#1f7ad1' : '#d0402b'; cctx.fillRect(x - 7, gy + (yB - yA) * 0.5 + 2, 14, 10); cctx.fillStyle = '#1f2933'; cctx.font = `700 12px ${Plot.FONT}`; cctx.textAlign = 'center'; cctx.fillText(k, x, gy + (yB - yA) * 0.5 + 34); cctx.font = `11px ${Plot.FONT}`; cctx.fillStyle = rec ? COLORS.red : '#5b6672'; cctx.fillText(rec ? '組換え' : '親と同じ', x, gy + (yB - yA) * 0.5 + 48); if (!hidden) cctx.fillText(`${fmt(R[k] * 100, 1)}%`, x, gy + (yB - yA) * 0.5 + 62); });
  [W, H] = fit(bc, bctx); bctx.clearRect(0, 0, W, H);
  const base = H - 30, topY = 20, mx = 0.55, bw = W / 4 * 0.5;
  bctx.strokeStyle = '#e1e5ea'; bctx.fillStyle = '#5b6672'; bctx.font = `10px ${Plot.FONT}`; bctx.textAlign = 'right'; for (let p = 0; p <= 0.5; p += 0.1) { const y = base - ((base - topY) * p) / mx; bctx.beginPath(); bctx.moveTo(30, y); bctx.lineTo(W, y); bctx.stroke(); bctx.fillText(`${Math.round(p * 100)}%`, 28, y + 3); }
  KEYS.forEach((k, i) => { const x = 30 + ((W - 30) / 4) * (i + 0.5); if (!hidden) { bctx.fillStyle = '#7aa8d8'; bctx.fillRect(x - bw / 2, base - ((base - topY) * R[k]) / mx, bw, ((base - topY) * R[k]) / mx); } if (state.obs) { bctx.fillStyle = '#1f2933'; bctx.beginPath(); bctx.arc(x, base - ((base - topY) * state.obs[i]) / 1000 / mx, 5, 0, 7); bctx.fill(); } bctx.fillStyle = '#1f2933'; bctx.font = `700 12px ${Plot.FONT}`; bctx.textAlign = 'center'; bctx.fillText(`[${k}]`, x, base + 18); });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', R = ratios();
  document.querySelectorAll('#phSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.p === state.ph); b.disabled = lesson.lock && b.dataset.p !== state.ph; });
  $('rR').value = state.r; $('rV').textContent = `${fmt(state.r, 1)}%`; $('rR').disabled = lesson.lock;
  const ratio = KEYS.map((k) => R[k]), mn = Math.min(...ratio.filter((v) => v > 0));
  $('calc').innerHTML = `検定交雑の子の表現型の比 [AB] : [Ab] : [aB] : [ab]<br>＝ <b></b>`;
  hideable($('calc').querySelector('b'), ratio.map((v) => fmt(v / mn, 2)).join(' : '), hidden);
  const c = [0, 1, 2, 3].map((i) => Math.max(0, Number($(`c${i}`).value) || 0)), tot = c.reduce((a, b) => a + b, 0), recN = Math.min(c[0] + c[3], c[1] + c[2]);
  $('calc2').innerHTML = tot ? `少ない方の 2 つ（組換え）${recN} ÷ 全体 ${tot} × 100<br>＝ 組換え価 <b></b>` : '数を入れてください';
  if (tot) hideable($('calc2').querySelector('b'), `${fmt((100 * recN) / tot, 1)}%`, hidden);
  redraw();
}
document.querySelectorAll('#phSeg button').forEach((b) => b.addEventListener('click', () => { state.ph = b.dataset.p; state.obs = null; update(); }));
$('rR').addEventListener('input', (e) => { state.r = Number(e.target.value); state.obs = null; update(); });
$('crossBtn').addEventListener('click', () => { const R = ratios(), o = [0, 0, 0, 0]; for (let i = 0; i < 1000; i++) { let u = Math.random(), k = 0; while (k < 3 && u > R[KEYS[k]]) { u -= R[KEYS[k]]; k++; } o[k]++; } state.obs = o; o.forEach((v, i) => { $(`c${i}`).value = v; }); update(); });
for (let i = 0; i < 4; i++) $(`c${i}`).addEventListener('input', update);
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('linkage', (v, { entered }) => {
  if (entered) { if (v.phase === 'cis' || v.phase === 'trans') state.ph = v.phase; const x = Number(v.r); if (v.r !== null && v.r !== '' && v.r !== undefined && Number.isFinite(x)) state.r = x; state.obs = null; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
