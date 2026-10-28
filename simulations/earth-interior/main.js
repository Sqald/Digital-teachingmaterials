'use strict';

/*
 * 地球の内部構造と地震波（地学基礎 (1) 地球の内部）
 * めやすのモデル：各層の中では直線で進み、核との境界ではスネルの法則で屈折する（マントル底 13.7 km/s → 外核 8.0 km/s、比 0.584）。
 * 本当はマントルの中で速さが深さとともに大きくなるので道すじは曲がり、かげは約 103°〜143° になる。このモデルでは約 114°〜138°。
 * 半径：地球 6371 km、核 3480 km、内核 1220 km。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const RE = 6371, RC = 3480, RI = 1220, RATIO = 8.0 / 13.7;
const state = { w: 'P', core: true, r: 0.5 };
const lesson = { answer: 'show', lock: false };
const at = (r, phi) => [r * Math.sin(phi), r * Math.cos(phi)];
// theta：震源での鉛直下向きからの角度
function trace(theta) {
  const b = RE * Math.sin(theta), aS = Math.acos(b / RE);
  if (!state.core || b >= RC) { const D = 2 * aS; return { pts: [at(RE, 0), at(RE, D)], dist: (D * 180) / Math.PI, stopped: false, inCore: false }; }
  const aE = Math.acos(b / RC), phiE = aS - aE;
  if (state.w === 'S') return { pts: [at(RE, 0), at(RC, phiE)], dist: null, stopped: true, inCore: false };
  const b2 = RC * (b / RC) * RATIO, phiX = phiE + 2 * Math.acos(b2 / RC), D = phiX + phiE;
  let deg = (D * 180) / Math.PI; if (deg > 180) deg = 360 - deg;
  return { pts: [at(RE, 0), at(RC, phiE), at(RC, phiX), at(RE, D)], dist: deg, stopped: false, inCore: true };
}
const TC = Math.asin(RC / RE); // 核をかすめる角度
const rays = () => [...Array.from({ length: 46 }, (_, i) => trace((Math.PI / 2) * (0.01 + (0.97 * i) / 45))), ...[0.0005, 0.003, 0.01, 0.025].map((d) => trace(TC - d))];
// かげの境目（このモデルでの値）：直接とどく最大 ＝ 2·acos(RC/RE)、核を通る最小 ＝ 2·acos(RC/RE) ＋ 2·acos(比) を 180° でおり返した値
const SHADOW = (() => { const a = (2 * Math.acos(RC / RE) * 180) / Math.PI, c = a + (2 * Math.acos(RATIO) * 180) / Math.PI; return [a, c > 180 ? 360 - c : c]; })();
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, s = (Math.min(W, H) * 0.45) / RE, cx = W / 2, cy = H / 2, P = ([x, y]) => [cx + x * s, cy - y * s]; ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#f2e0c8'; ctx.beginPath(); ctx.arc(cx, cy, RE * s, 0, 7); ctx.fill(); ctx.strokeStyle = '#8a6b4a'; ctx.stroke();
  if (state.core) { ctx.fillStyle = '#f0b070'; ctx.beginPath(); ctx.arc(cx, cy, RC * s, 0, 7); ctx.fill(); ctx.fillStyle = '#e07040'; ctx.beginPath(); ctx.arc(cx, cy, RI * s, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#5b6672'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('マントル', cx, cy - (RE + RC) / 2 * s); if (state.core) { ctx.fillText('外核（液体）', cx, cy - (RC + RI) / 2 * s); ctx.fillText('内核', cx, cy); }
  const R = rays(), focus = Math.round(state.r * 45);
  R.forEach((ray, i) => { ctx.strokeStyle = i === focus ? COLORS.red : state.w === 'P' ? 'rgba(31,122,209,0.45)' : 'rgba(47,154,74,0.5)'; ctx.lineWidth = i === focus ? 2.5 : 1; ctx.beginPath(); ray.pts.forEach((p, k) => { const [X, Y] = P(p); k ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.stroke(); });
  // 反対側も対称にかく
  R.forEach((ray) => { ctx.strokeStyle = state.w === 'P' ? 'rgba(31,122,209,0.45)' : 'rgba(47,154,74,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); ray.pts.forEach((p, k) => { const [X, Y] = P([-p[0], p[1]]); k ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.stroke(); });
  // かげの部分
  if (!hidden && state.core) { const arc = (a1, a2, col) => { for (const sg of [1, -1]) { ctx.strokeStyle = col; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(cx, cy, RE * s + 6, -Math.PI / 2 + sg * (a1 * Math.PI) / 180, -Math.PI / 2 + sg * (a2 * Math.PI) / 180, sg < 0); ctx.stroke(); } }; const ds = R.filter((x) => x.dist !== null).map((x) => x.dist); if (state.w === 'P') { arc(SHADOW[0], SHADOW[1], 'rgba(208,64,43,0.6)'); } else arc(SHADOW[0], 180, 'rgba(208,64,43,0.6)'); void ds; }
  ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.arc(cx, cy - RE * s, 6, 0, 7); ctx.fill(); ctx.fillStyle = '#1f2933'; ctx.font = `700 12px ${Plot.FONT}`; ctx.fillText('震源', cx, cy - RE * s - 10);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', R = rays(), f = R[Math.round(state.r * 45)];
  document.querySelectorAll('#waveSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.w === state.w); b.disabled = lesson.lock && b.dataset.w !== state.w; });
  $('coreChk').checked = state.core; $('rR').value = state.r; $('rV').textContent = `${Math.round(state.r * 100)}%`;
  $('calc').innerHTML = `赤い道すじ：<b></b><br>かげになる範囲（震央からの角度）：<span></span>`;
  hideable($('calc').querySelector('b'), f.stopped ? '外核に入れず、そこで止まる（S 波は液体を伝わらない）' : `震央から ${fmt(f.dist, 0)}° の地点にとどく${f.inCore ? '（核を通った）' : ''}`, hidden);
  hideable($('calc').querySelector('span'), !state.core ? 'なし（核がなければかげはできない）' : state.w === 'P' ? `約 ${fmt(SHADOW[0], 0)}°〜${fmt(SHADOW[1], 0)}°（本当は約 103°〜143°）` : `約 ${fmt(SHADOW[0], 0)}° より先（本当は約 103° より先）`, hidden);
  redraw();
}
document.querySelectorAll('#waveSeg button').forEach((b) => b.addEventListener('click', () => { state.w = b.dataset.w; update(); }));
$('coreChk').addEventListener('change', (e) => { state.core = e.target.checked; update(); });
$('rR').addEventListener('input', (e) => { state.r = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('earth-interior', (v, { entered }) => {
  if (entered) { if (v.wave === 'P' || v.wave === 'S') state.w = v.wave; if (v.core !== undefined) state.core = !!v.core; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
