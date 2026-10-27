'use strict';

/*
 * DNA の構造と複製（生物基礎 (1) 遺伝子とそのはたらき）
 * 2ⁿ 本の DNA の、¹⁵N の割合ごとの数。半保存的：中間 2 本・軽い 2ⁿ − 2 本（n ≥ 1）。保存的：重い 1・軽い 2ⁿ − 1。分散的：すべて ¹⁵N の割合 1/2ⁿ。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { h: 'semi', g: 0 };
const lesson = { answer: 'show', lock: false };
function mols(h, g) {
  // 1 本の DNA を [鎖1 の重さ割合, 鎖2 の重さ割合] で表す
  let list = [[1, 1]];
  for (let i = 0; i < g; i++) { const next = []; for (const [a, b] of list) { if (h === 'semi') { next.push([a, 0], [b, 0]); } else if (h === 'cons') { next.push([a, b], [0, 0]); } else { const m = (a + b) / 4; next.push([m, m], [m, m]); } } list = next; }
  return list;
}
function bands(h, g) { const L = mols(h, g), b = {}; L.forEach(([a, c]) => { const k = ((a + c) / 2).toFixed(3); b[k] = (b[k] || 0) + 1; }); return Object.entries(b).map(([k, n]) => [Number(k), n / L.length]); }
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height; ctx.clearRect(0, 0, W, H);
  // DNA の鎖（最大 8 本までかく）
  const L = mols(state.h, state.g), show = L.slice(0, 8), aw = W * 0.6, sw = aw / Math.max(4, show.length), col = (w) => `rgb(${Math.round(31 + (208 - 31) * w)},${Math.round(122 - 58 * w)},${Math.round(209 - 166 * w)})`;
  show.forEach(([a, b], i) => { const x = 20 + i * sw + sw / 2; for (const [dx, w] of [[-7, a], [7, b]]) { ctx.strokeStyle = hidden && state.g > 0 ? '#9aa5b1' : col(w); ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x + dx, H * 0.12); ctx.lineTo(x + dx, H * 0.62); ctx.stroke(); } ctx.strokeStyle = '#c3cad2'; ctx.lineWidth = 1.5; for (let y = H * 0.15; y < H * 0.6; y += 10) { ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x + 4, y); ctx.stroke(); } });
  ctx.fillStyle = '#1f2933'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText(`DNA ${L.length} 本${L.length > 8 ? '（はじめの 8 本をかいた）' : ''}　赤：¹⁵N の鎖　青：¹⁴N の鎖`, 20, H * 0.07);
  // 遠心管
  const tx = W * 0.78, tw = W * 0.12, tt = H * 0.08, tb = H * 0.88, Y = (w) => tt + 30 + (tb - tt - 60) * w; // 重いほど下
  ctx.fillStyle = 'rgba(200,215,230,0.4)'; ctx.fillRect(tx, tt, tw, tb - tt); ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 2; ctx.strokeRect(tx, tt, tw, tb - tt);
  ctx.fillStyle = '#5b6672'; ctx.font = `10px ${Plot.FONT}`; ctx.textAlign = 'right'; [['軽い ¹⁴N¹⁴N', 0], ['中間', 0.5], ['重い ¹⁵N¹⁵N', 1]].forEach(([n, w]) => { ctx.fillText(n, tx - 4, Y(w) + 3); });
  if (!hidden || state.g === 0) bands(state.h, state.g).forEach(([w, f]) => { ctx.fillStyle = `rgba(60,40,120,${0.25 + 0.75 * f})`; ctx.fillRect(tx + 4, Y(w) - 3 - 3 * f, tw - 8, 6 + 6 * f); ctx.fillStyle = '#1f2933'; ctx.textAlign = 'left'; ctx.fillText(`${fmt(f * 100, 1)}%`, tx + tw + 4, Y(w) + 3); });
  else { ctx.fillStyle = COLORS.red; ctx.font = `700 13px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('帯はどこに？', tx + tw / 2, (tt + tb) / 2); }
}
const redraw = redrawer(draw);
const COMP = { A: 'T', T: 'A', G: 'C', C: 'G' };
function update() {
  const hidden = lesson.answer !== 'show';
  document.querySelectorAll('#hypSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.h === state.h); b.disabled = lesson.lock && b.dataset.h !== state.h; });
  $('gR').value = state.g; $('gV').textContent = `${state.g} 回`;
  const B = bands(state.h, state.g).sort((a, b) => b[0] - a[0]).map(([w, f]) => `${w === 1 ? '重い' : w === 0 ? '軽い' : w === 0.5 ? '中間' : `¹⁵N ${fmt(w * 100, 1)}%`} ${fmt(f * 100, 1)}%`).join('、');
  $('calc').innerHTML = `${state.g} 回分裂したあとの DNA：<b></b><br>実際の実験の結果は：半保存的複製と同じ`;
  hideable($('calc').querySelector('b'), B, hidden && state.g > 0);
  const s = ($('seqIn').value || '').toUpperCase().replace(/[^ATGC]/g, ''), c = s.split('').map((x) => COMP[x]).join(''), cnt = (ch) => s.split('').filter((x) => x === ch).length;
  $('comp').innerHTML = s ? `5′-${s}-3′<br>3′-<span></span>-5′<br><small>A ${cnt('A')}・T ${cnt('T')}・G ${cnt('G')}・C ${cnt('C')}（二本鎖では A＝T、G＝C の数）</small>` : 'A・T・G・C で入力';
  if (s) hideable($('comp').querySelector('span'), c, hidden);
  redraw();
}
document.querySelectorAll('#hypSeg button').forEach((b) => b.addEventListener('click', () => { state.h = b.dataset.h; update(); }));
$('gR').addEventListener('input', (e) => { state.g = Number(e.target.value); update(); });
$('seqIn').addEventListener('input', update);
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('dna-replication', (v, { entered }) => {
  if (entered) { if (['semi', 'cons', 'disp'].includes(v.hypothesis)) state.h = v.hypothesis; const g = Number(v.g); if (v.g !== null && v.g !== '' && v.g !== undefined && Number.isFinite(g)) state.g = Math.max(0, Math.min(4, Math.round(g))); if (v.sequence) $('seqIn').value = v.sequence; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
