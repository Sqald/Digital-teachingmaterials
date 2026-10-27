'use strict';

/*
 * pH と水素イオン濃度（化学基礎 (3) 酸と塩基）
 * scale：[H⁺] ＝ 10^e。dilute：強酸（強塩基）c ＝ 10^c0 を 10^k 倍にうすめる。水の電離を入れて [H⁺] ＝ c/2 ＋ √(c²/4 ＋ Kw)。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const KW = 1e-14;
const state = { mode: 'scale', e: -3, sol: 'acid', c0: -1, k: 0 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 8, ymin: 0, ymax: 14, pad: { l: 40, r: 12, t: 10, b: 26 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const hOf = (c, sol) => { const x = c / 2 + Math.sqrt((c * c) / 4 + KW); return sol === 'acid' ? x : KW / x; };
const phDil = (k) => -Math.log10(hOf(10 ** (state.c0 - k), state.sol));
const sup = (n) => String(n).replace(/-/g, '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
const sci = (v) => { const e = Math.floor(Math.log10(v) + 1e-9), m = v / 10 ** e; return `${fmt(m, 2)} × 10${sup(e)}`; };
const color = (ph) => { const t = ph / 14; const stops = [[0, [208, 40, 40]], [0.25, [235, 140, 40]], [0.45, [230, 210, 60]], [0.5, [90, 180, 80]], [0.65, [40, 150, 170]], [0.85, [40, 80, 190]], [1, [110, 40, 150]]]; for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) { const [a, ca] = stops[i - 1], [b, cb] = stops[i], u = (t - a) / (b - a); return `rgb(${ca.map((x, j) => Math.round(x + (cb[j] - x) * u)).join(',')})`; } return 'rgb(110,40,150)'; };
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show';
  if (state.mode === 'scale') {
    const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = r.width, H = r.height, x0 = 30, x1 = W - 30, X = (ph) => x0 + (ph / 14) * (x1 - x0), ph = -state.e;
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < 140; i++) { ctx.fillStyle = color(i / 10); ctx.fillRect(X(i / 10), H * 0.4, (x1 - x0) / 140 + 1, 30); }
    ctx.fillStyle = '#1f2933'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'center';
    for (let p = 0; p <= 14; p++) { ctx.fillText(hidden ? '' : p, X(p), H * 0.4 + 46); ctx.fillText(`10${sup(-p)}`, X(p), H * 0.4 - 8); }
    ctx.fillText('[H⁺]〔mol/L〕', W / 2, H * 0.4 - 26); if (!hidden) ctx.fillText('pH', x0 - 14, H * 0.4 + 46);
    ctx.font = `700 13px ${Plot.FONT}`; ctx.fillStyle = '#d0402b'; ctx.fillText('← 酸性', X(3), H * 0.82); ctx.fillStyle = '#2f9a4a'; ctx.fillText('中性', X(7), H * 0.82); ctx.fillStyle = '#2050b0'; ctx.fillText('塩基性 →', X(11), H * 0.82);
    const px = X(ph); ctx.fillStyle = '#1f2933'; ctx.beginPath(); ctx.moveTo(px, H * 0.4 + 34); ctx.lineTo(px - 9, H * 0.4 + 56 + 4); ctx.lineTo(px + 9, H * 0.4 + 60); ctx.closePath(); ctx.fill();
    ctx.font = `700 15px ${Plot.FONT}`; ctx.fillText(hidden ? 'pH ？' : `pH ${fmt(ph, 2)}`, px, H * 0.4 + 80);
    // 粒の比
    const nH = Math.max(0, Math.min(12, Math.round(14 - ph))), nO = Math.max(0, Math.min(12, Math.round(ph))); ctx.font = `11px ${Plot.FONT}`;
    for (let i = 0; i < nH; i++) { ctx.fillStyle = '#d0402b'; ctx.beginPath(); ctx.arc(40 + i * 16, H * 0.16, 5, 0, 7); ctx.fill(); }
    for (let i = 0; i < nO; i++) { ctx.fillStyle = '#2050b0'; ctx.beginPath(); ctx.arc(W - 40 - i * 16, H * 0.16, 5, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#5b6672'; ctx.textAlign = 'left'; ctx.fillText('H⁺ の多さ（対数のめやす）', 30, H * 0.07); ctx.textAlign = 'right'; ctx.fillText('OH⁻ の多さ（対数のめやす）', W - 30, H * 0.07);
    return;
  }
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => `10${sup(v)}倍`, yFormat: (v) => `${v}` });
  plane.text('pH', 0.1, 13.5, { size: 12, bold: true });
  plane.segment(0, 7, 8, 7, { color: 'rgba(47,154,74,0.6)', width: 1.5, dash: [6, 4] });
  sketch.draw();
  if (!hidden) plane.func(phDil, { color: state.sol === 'acid' ? COLORS.red : COLORS.main, width: 2.5, from: 0, to: 8 });
  plane.point(state.k, hidden ? 0.3 : phDil(state.k), { r: hidden ? 4 : 6, color: COLORS.warm });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show';
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  document.querySelectorAll('#solSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.s === state.sol); b.disabled = lesson.lock && b.dataset.s !== state.sol; });
  $('scaleBox').hidden = state.mode !== 'scale'; $('diluteBox').hidden = state.mode !== 'dilute'; $('predictRow').hidden = state.mode !== 'dilute';
  $('eR').value = state.e; $('eV').textContent = `10${sup(fmt(state.e, 2))}`; $('cR').value = state.c0; $('cV').textContent = `${sci(10 ** state.c0)}`; $('kR').value = state.k; $('kV').textContent = `10${sup(fmt(state.k, 2))} 倍`;
  if (state.mode === 'scale') {
    const h = 10 ** state.e, oh = KW / h;
    $('calc').innerHTML = `[H⁺] ＝ ${sci(h)} mol/L<br>[OH⁻] ＝ Kw ÷ [H⁺] ＝ ${sci(oh)} mol/L<br>pH：<b></b><br>性質：<span></span>`;
    hideable($('calc').querySelector('b'), `−log₁₀(${sci(h)}) ＝ ${fmt(-state.e, 2)}`, hidden);
    hideable($('calc').querySelector('span'), -state.e < 6.95 ? '酸性' : -state.e > 7.05 ? '塩基性' : '中性', hidden);
  } else {
    const c = 10 ** (state.c0 - state.k), h = hOf(c, state.sol), ph = -Math.log10(h);
    $('calc').innerHTML = `うすめた ${state.sol === 'acid' ? 'HCl' : 'NaOH'} の濃度 ${sci(c)} mol/L<br>水の電離を入れない計算：pH ${fmt(state.sol === 'acid' ? -Math.log10(c) : 14 + Math.log10(c), 2)}<br>本当の pH：<b></b>`;
    hideable($('calc').querySelector('b'), `${fmt(ph, 2)}（[H⁺] ＝ ${sci(h)}。7 をこえない）`.replace('7 をこえない', state.sol === 'acid' ? '7 をこえない' : '7 を下回らない'), hidden);
  }
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
document.querySelectorAll('#solSeg button').forEach((b) => b.addEventListener('click', () => { state.sol = b.dataset.s; sketch.clear(); update(); }));
for (const [id, k] of [['eR', 'e'], ['cR', 'c0'], ['kR', 'k']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('ph-scale', (v, { entered }) => {
  if (entered) { if (v.mode === 'scale' || v.mode === 'dilute') state.mode = v.mode; if (v.solution === 'acid' || v.solution === 'base') state.sol = v.solution; const x = Number(v.pH); if (v.pH !== null && v.pH !== '' && v.pH !== undefined && Number.isFinite(x)) state.e = -x; state.k = 0; if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
