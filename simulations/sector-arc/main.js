'use strict';

/*
 * おうぎ形の弧の長さと面積（中1 B(2) おうぎ形）
 * 半径 r と中心角 a を無段階で変える（30° ごと・45° などでピタッと止まる）と、おうぎ形が円の a/360 であることから、
 * 弧の長さ 2πr × a/360、面積 πr² × a/360 を求める。π を使う表し方と、3.14 を使う計算（小学校）を切りかえられる。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };

const state = { r: 6, a: 60, pi: 'pi', circle: true, unroll: false, split: false };
const lesson = { answer: 'show', rLock: false, aLock: false };

// k × π の形（k は分数のことも）
function piForm(k) {
  for (let d = 1; d <= 360; d++) {
    const n = Math.round(k * d);
    if (Math.abs(k * d - n) < 1e-9) {
      const g = gcd(n, d), nn = n / g, dd = d / g;
      if (nn === 0) return '0';
      const top = `${nn === 1 ? '' : nn}π`;
      return dd === 1 ? top : `<span class="frac"><span>${nn}</span><span>${dd}</span></span>π`;
    }
  }
  return `${fmt(k, 4)}π`;
}
function ratio(a) {
  const n = Math.round(a * 10), d = 3600, g = gcd(n, d);
  return Math.abs(a * 10 - n) < 1e-9 ? `<span class="frac"><span>${n / g}</span><span>${d / g}</span></span>` : fmt(a / 360, 4);
}

const plane = new Plane($('plane'), { xmin: -14, xmax: 14, ymin: -14, ymax: 14 });
function draw() {
  const { r, a } = state;
  const m = r * 1.35 + (state.unroll ? 0 : 0);
  plane.setView({ xmin: -m, xmax: m + (state.unroll ? r * 0.2 : 0), ymin: -m, ymax: m });
  plane.begin();
  const { ctx } = plane;
  const cx = plane.X(0), cy = plane.Y(0), R = r * plane.sx;
  if (state.circle) plane.circle(0, 0, r, { color: '#c3cad1', width: 1.5, dash: [5, 4] });
  if (state.split && a > 0) {
    const n = 360 / a;
    if (Math.abs(n - Math.round(n)) < 1e-9 && n <= 36) for (let i = 1; i < Math.round(n); i++) { const t = (i * a * Math.PI) / 180; plane.segment(0, 0, r * Math.cos(t), r * Math.sin(t), { color: '#c3cad1', width: 1.2 }); }
  }
  const t = (a * Math.PI) / 180;
  ctx.save();
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, 0, -t, true); ctx.closePath();
  ctx.fillStyle = 'rgba(31,122,209,0.22)'; ctx.fill();
  ctx.strokeStyle = COLORS.main; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, -t, true); ctx.strokeStyle = COLORS.red; ctx.lineWidth = 5; ctx.stroke();
  // 中心角のしるし
  ctx.beginPath(); ctx.arc(cx, cy, Math.min(28, R * 0.3), 0, -t, true); ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
  plane.text(`${fmt(a, 1)}°`, Math.min(r * 0.3, 28 / plane.sx) * 1.6 * Math.cos(t / 2), Math.min(r * 0.3, 28 / plane.sx) * 1.6 * Math.sin(t / 2), { align: 'center', bold: true });
  plane.text(`r ＝ ${fmt(r, 2)}`, r / 2, 0, { dy: 14, align: 'center', bold: true });
  plane.point(0, 0, { r: 3, color: COLORS.ink });
  if (state.unroll) {
    const L = (2 * Math.PI * r * a) / 360;
    const y0 = -r * 1.2;
    plane.segment(-r, y0, -r + L, y0, { color: COLORS.red, width: 5 });
    plane.segment(-r, y0 + 0.5, -r + r, y0 + 0.5, { color: COLORS.main, width: 3 });
    plane.text('弧の長さ', -r + L, y0, { dx: 6, color: COLORS.red, bold: true, size: 12 });
    plane.text('半径', 0, y0 + 0.5, { dx: 6, color: COLORS.main, size: 12 });
  }
}
const redraw = redrawer(draw);

function update() {
  const { r, a } = state;
  const hidden = lesson.answer !== 'show';
  $('rR').value = r; $('rR').disabled = lesson.rLock; $('rV').textContent = fmt(r, 2);
  $('aR').value = a; $('aR').disabled = lesson.aLock; $('aV').textContent = `${fmt(a, 1)}°`;
  document.querySelectorAll('#piSeg button').forEach((b) => b.classList.toggle('active', b.dataset.pi === state.pi));
  $('circleChk').checked = state.circle; $('unrollChk').checked = state.unroll; $('splitChk').checked = state.split;
  const arcK = (2 * r * a) / 360, areaK = (r * r * a) / 360;
  const usePi = state.pi === 'pi';
  const P = usePi ? 'π' : '3.14';
  const arc = usePi ? piForm(arcK) : fmt(arcK * 3.14, 4);
  const area = usePi ? piForm(areaK) : fmt(areaK * 3.14, 4);
  $('calc').innerHTML = `<span class="k">円の何分のいくつ？</span>${fmt(a, 1)} ÷ 360 ＝ <b></b>`
    + `<span class="k">円周と円の面積</span>円周 ＝ 2 × ${P} × ${fmt(r, 2)} ＝ ${usePi ? piForm(2 * r) : fmt(2 * r * 3.14, 4)}、円の面積 ＝ ${P} × ${fmt(r, 2)}² ＝ ${usePi ? piForm(r * r) : fmt(r * r * 3.14, 4)}`
    + `<span class="k">弧の長さ</span>2${P}r × <span class="frac"><span>a</span><span>360</span></span> ＝ <b></b>`
    + `<span class="k">面積</span>${P}r² × <span class="frac"><span>a</span><span>360</span></span> ＝ <b></b>`
    + `<span class="k">面積 ＝ ½ × 弧の長さ × 半径 でも求められる</span>½ × <b></b> × ${fmt(r, 2)} ＝ <b></b>`;
  const bs = $('calc').querySelectorAll('b');
  hideable(bs[0], ratio(a), hidden);
  hideable(bs[1], `${arc}${usePi ? '' : ''}`, hidden);
  hideable(bs[2], area, hidden);
  hideable(bs[3], arc, hidden);
  hideable(bs[4], area, hidden);
  redraw();
}

$('rR').addEventListener('input', (e) => { state.r = Number(e.target.value); update(); });
$('aR').addEventListener('input', (e) => { state.a = Number(e.target.value); update(); });
document.querySelectorAll('#piSeg button').forEach((b) => b.addEventListener('click', () => { state.pi = b.dataset.pi; update(); }));
$('circleChk').addEventListener('change', (e) => { state.circle = e.target.checked; update(); });
$('unrollChk').addEventListener('change', (e) => { state.unroll = e.target.checked; update(); });
$('splitChk').addEventListener('change', (e) => { state.split = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('sector-arc', (v, { entered }) => {
  if (entered) {
    const r = Number(v.r), a = Number(v.a);
    if (v.r !== null && v.r !== '' && Number.isFinite(r) && r > 0) state.r = Math.min(12, r);
    if (v.a !== null && v.a !== '' && Number.isFinite(a)) state.a = Math.min(360, Math.max(0, a));
    if (v.pi) state.pi = v.pi;
  }
  lesson.rLock = !!v.rLock;
  lesson.aLock = !!v.aLock;
  lesson.answer = v.answer;
  update();
});
