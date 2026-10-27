'use strict';

/*
 * 溶液の濃度（化学基礎 (3) 物質量）
 * 溶液の密度は、質量パーセント濃度 w（0〜1）から ρ ≒ 1 ＋ k·w のめやすで求める（20℃ 付近の値に近い）。
 * 質量パーセント：溶質 ＋ 水の質量から。モル濃度：溶質 ＋ メスフラスコの体積から。もう一方の濃度は密度で換算する。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const SOL = {
  nacl: { n: '塩化ナトリウム NaCl', M: 58.5, k: 0.72, c: '#7a8a9a' },
  naoh: { n: '水酸化ナトリウム NaOH', M: 40, k: 1.1, c: '#9a7aa8' },
  glc: { n: 'グルコース C₆H₁₂O₆', M: 180, k: 0.38, c: '#c8a640' },
  suc: { n: 'スクロース C₁₂H₂₂O₁₁', M: 342, k: 0.39, c: '#d98b4a' },
};
const PROC = ['溶質を電子てんびんではかりとる', 'ビーカーで少量の水にとかす', 'メスフラスコに移し、ビーカーを水ですすいだ液も入れる', '標線まで水を加え、栓をしてよくふりまぜる'];
const state = { mode: 'pct', sol: 'nacl', s: 10, w: 90, V: 500, step: 3 };
const lesson = { answer: 'show', lock: false };
$('solSel').innerHTML = Object.entries(SOL).map(([k, v]) => `<option value="${k}">${v.n}</option>`).join('');
const rho = (w) => 1 + SOL[state.sol].k * w;
function calc() {
  const S = SOL[state.sol], n = state.s / S.M;
  if (state.mode === 'pct') { const m = state.s + state.w, w = m > 0 ? state.s / m : 0, d = rho(w), V = m / d; return { n, w, d, m, V, C: n / (V / 1000) }; }
  // モル濃度：溶液の体積 V と溶質から、密度を通して質量・質量パーセントを求める（w を反復で解く）
  let w = 0; for (let k = 0; k < 30; k++) { const m = state.V * rho(w); w = m > 0 ? Math.min(0.6, state.s / m) : 0; }
  const d = rho(w), m = state.V * d; return { n, w, d, m, V: state.V, C: n / (state.V / 1000), water: m - state.s };
}
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, S = SOL[state.sol], c = calc(); ctx.clearRect(0, 0, W, H);
  const dots = (x0, y0, w, h, n) => { ctx.fillStyle = S.c; for (let k = 0; k < n; k++) { const a = Math.abs(Math.sin(k * 12.9898) * 43758.5453) % 1, b = Math.abs(Math.sin(k * 78.233) * 12345.6789) % 1; ctx.beginPath(); ctx.arc(x0 + 6 + a * (w - 12), y0 + 6 + b * (h - 12), 3, 0, 7); ctx.fill(); } };
  const nDots = Math.round(Math.min(160, c.w * 500));
  ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'center';
  if (state.mode === 'pct') {
    const bx = W * 0.3, bw = W * 0.4, bt = H * 0.15, bb = H * 0.88, lvl = bb - (bb - bt) * Math.min(1, 0.12 + c.V / 450);
    ctx.fillStyle = 'rgba(80,160,230,0.22)'; ctx.fillRect(bx, lvl, bw, bb - lvl); dots(bx, lvl, bw, bb - lvl, nDots);
    ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx, bt); ctx.lineTo(bx, bb); ctx.lineTo(bx + bw, bb); ctx.lineTo(bx + bw, bt); ctx.stroke();
    ctx.fillStyle = '#1f2933'; ctx.fillText(`溶質 ${fmt(state.s, 1)} g ＋ 水 ${fmt(state.w, 0)} g ＝ 溶液 ${fmt(c.m, 1)} g`, W / 2, H * 0.08);
  } else {
    const cx = W * 0.5, neckTop = H * 0.06, neckBot = H * 0.42, nw = W * 0.045, bulbR = Math.min(W * 0.18, H * 0.25), by = H * 0.68, mark = H * 0.2, st = state.step;
    const fill = st < 2 ? 0 : st === 2 ? 0.6 : 1;
    if (st >= 2) { ctx.save(); ctx.beginPath(); ctx.arc(cx, by, bulbR, 0, 7); ctx.rect(cx - nw / 2, neckTop, nw, neckBot - neckTop + 20); ctx.clip(); const top = fill >= 1 ? mark : by - bulbR * 0.2; ctx.fillStyle = 'rgba(80,160,230,0.25)'; ctx.fillRect(cx - bulbR, top, bulbR * 2, by + bulbR - top); dots(cx - bulbR * 0.7, by - bulbR * 0.6, bulbR * 1.4, bulbR * 1.4, nDots); ctx.restore(); }
    ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - nw / 2, neckTop); ctx.lineTo(cx - nw / 2, by - bulbR * 0.97); ctx.arc(cx, by, bulbR, -Math.PI / 2 - 0.13, -Math.PI / 2 + 0.13 - 2 * Math.PI, true); ctx.lineTo(cx + nw / 2, neckTop); ctx.stroke();
    ctx.strokeStyle = COLORS.red; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - nw, mark); ctx.lineTo(cx + nw, mark); ctx.stroke();
    ctx.fillStyle = '#1f2933'; ctx.textAlign = 'left'; ctx.fillText(`標線 ${state.V} mL`, cx + nw + 6, mark + 4);
    if (st <= 1) { const bx = W * 0.08, bw = W * 0.2, bt = H * 0.55, bb = H * 0.88; if (st === 1) { ctx.fillStyle = 'rgba(80,160,230,0.22)'; ctx.fillRect(bx, bt + 30, bw, bb - bt - 30); dots(bx, bt + 30, bw, bb - bt - 30, nDots); } else { ctx.fillStyle = S.c; ctx.beginPath(); ctx.ellipse(bx + bw / 2, bb - 6, bw * 0.3, 6, 0, 0, 7); ctx.fill(); } ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(bx, bt); ctx.lineTo(bx, bb); ctx.lineTo(bx + bw, bb); ctx.lineTo(bx + bw, bt); ctx.stroke(); ctx.fillStyle = '#1f2933'; ctx.textAlign = 'center'; ctx.fillText(`${fmt(state.s, 2)} g`, bx + bw / 2, bt - 8); }
  }
  ctx.textAlign = 'left'; ctx.fillStyle = COLORS.red; ctx.font = `700 14px ${Plot.FONT}`;
  ctx.fillText(state.mode === 'pct' ? `質量パーセント濃度 ${hidden ? '？' : `${fmt(c.w * 100, 2)} %`}` : `モル濃度 ${hidden ? '？' : `${fmt(c.C, 3)} mol/L`}`, 10, H - 10);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', S = SOL[state.sol], c = calc();
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('solSel').value = state.sol; $('solSel').disabled = lesson.lock;
  $('sR').value = state.s; $('sV').textContent = `${fmt(state.s, 1)} g`; $('wR').value = state.w; $('wV').textContent = `${state.w} g`; $('vR').value = state.V; $('vV').textContent = `${state.V} mL`;
  $('wRow').hidden = state.mode !== 'pct'; $('vRow').hidden = state.mode !== 'mol'; $('procBox').hidden = state.mode !== 'mol';
  $('proc').innerHTML = PROC.map((t, i) => `<li class="${i === state.step ? 'on' : ''}">${t}</li>`).join('');
  $('prevBtn').disabled = state.step <= 0; $('nextBtn').disabled = state.step >= 3;
  const nTxt = `物質量 n ＝ ${fmt(state.s, 2)} ÷ ${S.M} ＝ ${fmt(c.n, 4)} mol`;
  if (state.mode === 'pct') {
    $('calc').innerHTML = `質量パーセント濃度：<b></b><br>${nTxt}<br>溶液の密度（めやす）${fmt(c.d, 3)} g/cm³ → 体積 ${fmt(c.V, 1)} mL<br>モル濃度に換算：<span></span>`;
    hideable($('calc').querySelector('b'), `${fmt(state.s, 1)} ÷ ${fmt(c.m, 1)} × 100 ＝ ${fmt(c.w * 100, 2)} %`, hidden);
    hideable($('calc').querySelector('span'), `${fmt(c.n, 4)} ÷ ${fmt(c.V / 1000, 4)} ＝ ${fmt(c.C, 3)} mol/L`, hidden);
  } else {
    $('calc').innerHTML = `${nTxt}<br>モル濃度：<b></b><br>溶液の密度（めやす）${fmt(c.d, 3)} g/cm³ → 溶液 ${fmt(c.m, 1)} g（水 ${fmt(c.water, 1)} g）<br>質量パーセントに換算：<span></span>`;
    hideable($('calc').querySelector('b'), `${fmt(c.n, 4)} ÷ ${fmt(state.V / 1000, 3)} ＝ ${fmt(c.C, 3)} mol/L`, hidden);
    hideable($('calc').querySelector('span'), `${fmt(state.s, 2)} ÷ ${fmt(c.m, 1)} × 100 ＝ ${fmt(c.w * 100, 2)} %`, hidden);
  }
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
$('solSel').addEventListener('change', (e) => { state.sol = e.target.value; update(); });
for (const [id, k] of [['sR', 's'], ['wR', 'w'], ['vR', 'V']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('prevBtn').addEventListener('click', () => { state.step = Math.max(0, state.step - 1); update(); });
$('nextBtn').addEventListener('click', () => { state.step = Math.min(3, state.step + 1); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('concentration', (v, { entered }) => {
  if (entered) {
    if (v.mode === 'pct' || v.mode === 'mol') state.mode = v.mode; if (SOL[v.solute]) state.sol = v.solute;
    for (const k of ['s', 'w', 'V']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; }
    if (v.procedure) state.step = 0; else state.step = 3;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
