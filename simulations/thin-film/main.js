'use strict';

/*
 * 薄膜の干渉（物理 (2) 光の干渉）
 * 真上から見る。反射率の小さい 2 つの反射光の重ね合わせ（くり返しの反射は考えない）：
 *   シャボン膜（空気 / 膜 / 空気）：表で位相が π ずれ、裏ではずれない → I ∝ sin²(2πnd/λ)、強め合い 2nd ＝ (m ＋ ½)λ
 *   水の上の油膜（空気 / 油 n / 水 1.33）：油の n ＞ 1.33 なら両方でずれる → I ∝ cos²(2πnd/λ)、強め合い 2nd ＝ mλ
 * 色は反射光のスペクトルから Color.spectrum で求める（強さは見やすいように 2 倍）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 'soap', d: 300, n: 1.33 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 380, xmax: 720, ymin: 0, ymax: 1.1, pad: { l: 30, r: 10, t: 6, b: 22 } });
const flip = () => state.mode === 'soap' || state.n < 1.33; // 片方だけずれる
const R = (lam, d) => { const p = (2 * Math.PI * state.n * d) / lam; return flip() ? Math.sin(p) ** 2 : Math.cos(p) ** 2; };
const colorAt = (d) => Color.spectrum((l) => Math.min(1, 1.0 * R(l, d)), { normalize: false }).rgb;
function strong() { const out = []; for (let m = 0; m < 10; m++) { const lam = flip() ? (2 * state.n * state.d) / (m + 0.5) : m ? (2 * state.n * state.d) / m : Infinity; if (lam >= 380 && lam <= 720) out.push(lam); } return out; }
const fc = $('film'), fctx = fc.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = fc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; fc.width = Math.max(1, r.width * dpr); fc.height = Math.max(1, r.height * dpr); fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, dmax = 1200;
  for (let y = 0; y < H; y += 2) { const d = (y / H) * dmax; const [a, b, c] = hidden ? [200, 205, 210] : colorAt(d); fctx.fillStyle = `rgb(${a},${b},${c})`; fctx.fillRect(0, y, W, 2.5); }
  const yd = (state.d / dmax) * H; fctx.strokeStyle = '#e2703a'; fctx.lineWidth = 3; fctx.beginPath(); fctx.moveTo(0, yd); fctx.lineTo(W, yd); fctx.stroke();
  fctx.fillStyle = 'rgba(0,0,0,0.55)'; fctx.font = `11px ${Plot.FONT}`; fctx.textAlign = 'left';
  for (let d = 0; d <= dmax; d += 200) fctx.fillText(`${d} nm`, 4, (d / dmax) * H + 12);
  plane.begin(); plane.grid(); plane.axes({ ox: 380, oy: 0, xFormat: (v) => `${v}`, yFormat: (v) => fmt(v) });
  // 波長の色の帯
  for (let l = 380; l < 720; l += 4) plane.rect(l, 0, l + 4, 0.04, { fill: Color.css(l) });
  if (!hidden) { const pts = []; for (let l = 380; l <= 720; l += 2) pts.push([l, R(l, state.d)]); plane.poly(pts, { color: COLORS.ink, width: 2.5 }); strong().forEach((l) => plane.point(l, 1, { r: 5, color: Color.css(l), label: `${fmt(l, 0)} nm` })); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', [a, b, c] = colorAt(state.d), S = strong();
  document.querySelectorAll('#modeSeg button').forEach((bt) => { bt.classList.toggle('active', bt.dataset.m === state.mode); bt.disabled = lesson.lock && bt.dataset.m !== state.mode; });
  $('dR').value = state.d; $('dV').textContent = `${state.d} nm`; $('nR').value = state.n; $('nV').textContent = fmt(state.n, 2); $('nR').disabled = lesson.lock;
  $('calc').innerHTML = `道のりの差 2nd ＝ 2 × ${fmt(state.n, 2)} × ${state.d} ＝ ${fmt(2 * state.n * state.d, 0)} nm<br>位相のずれ：${flip() ? '片方の反射だけ半波長ずれる → 2nd ＝ (m ＋ ½)λ で強め合う' : '両方の反射でずれる → 2nd ＝ mλ で強め合う'}<br>強め合う可視光：<b></b><br>見える色：<span></span>`;
  hideable($('calc').querySelector('b'), S.length ? S.map((l) => `${fmt(l, 0)} nm`).join('、') : 'なし', hidden);
  hideable($('calc').querySelector('span'), `<i class="swatch" style="background: rgb(${a},${b},${c})"></i>`, hidden);
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((bt) => bt.addEventListener('click', () => { state.mode = bt.dataset.m; state.n = state.mode === 'soap' ? 1.33 : 1.45; update(); }));
$('dR').addEventListener('input', (e) => { state.d = Number(e.target.value); update(); });
$('nR').addEventListener('input', (e) => { state.n = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('thin-film', (v, { entered }) => {
  if (entered) { if (v.mode === 'soap' || v.mode === 'oil') { state.mode = v.mode; state.n = v.mode === 'soap' ? 1.33 : 1.45; } const d = Number(v.d); if (v.d !== null && v.d !== '' && v.d !== undefined && Number.isFinite(d)) state.d = d; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
