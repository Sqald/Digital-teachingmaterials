'use strict';

/*
 * コンデンサーの電気容量と接続（物理 (3) コンデンサー）
 * 平行板：C ＝ εr ε₀ S / d。極板の図は、間かく・面積を見やすい大きさにかき、電荷の数を Q に比例させる（めやす）。
 * 直列：1/C ＝ 1/C₁ ＋ 1/C₂、Q 共通、V₁ ＝ Q/C₁。並列：C ＝ C₁ ＋ C₂、V 共通、Q₁ ＝ C₁V。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const C = window.Circuit;
const $ = (id) => document.getElementById(id);
const E0 = 8.85e-12;
const state = { mode: 'plate', S: 100, d: 1, er: 1, C1: 2, C2: 3, V: 12 };
const lesson = { answer: 'show', lock: false };
const Cplate = () => (state.er * E0 * state.S * 1e-4) / (state.d * 1e-3);
function draw() {
  const c = C.begin($('plane')), { ctx, W, H } = c, hidden = lesson.answer !== 'show';
  if (state.mode === 'plate') {
    const cx = W * 0.5, cy = H * 0.5, gap = 20 + state.d * 16, len = 60 + Math.sqrt(state.S) * 11;
    if (state.er > 1.01) { ctx.fillStyle = `rgba(226,180,90,${0.15 + 0.05 * state.er})`; ctx.fillRect(cx - gap / 2, cy - len / 2, gap, len); }
    ctx.fillStyle = '#d0402b'; ctx.fillRect(cx - gap / 2 - 8, cy - len / 2, 8, len); ctx.fillStyle = '#1f7ad1'; ctx.fillRect(cx + gap / 2, cy - len / 2, 8, len);
    const Q = Cplate() * state.V, n = Math.max(1, Math.min(24, Math.round(Q / 2e-10)));
    ctx.font = `700 12px ${Plot.FONT}`; ctx.textAlign = 'center';
    for (let i = 0; i < n; i++) { const y = cy - len / 2 + ((i + 0.5) * len) / n; ctx.fillStyle = '#d0402b'; ctx.fillText('＋', cx - gap / 2 - 18, y + 4); ctx.fillStyle = '#1f7ad1'; ctx.fillText('−', cx + gap / 2 + 18, y + 4); }
    ctx.strokeStyle = 'rgba(226,112,58,0.6)'; ctx.lineWidth = 1.2; for (let i = 0; i < 7; i++) { const y = cy - len / 2 + ((i + 0.5) * len) / 7; ctx.beginPath(); ctx.moveTo(cx - gap / 2 + 2, y); ctx.lineTo(cx + gap / 2 - 2, y); ctx.stroke(); }
    C.wire(c, [[cx - gap / 2 - 4, cy - len / 2], [cx - gap / 2 - 4, H * 0.06], [W * 0.15, H * 0.06], [W * 0.15, H * 0.42]]); C.battery(c, [W * 0.15, H * 0.42], [W * 0.15, H * 0.58], `${state.V} V`, { plus: 'a', side: -1, offset: 30 });
    C.wire(c, [[W * 0.15, H * 0.58], [W * 0.15, H * 0.94], [cx + gap / 2 + 4, H * 0.94], [cx + gap / 2 + 4, cy + len / 2]]);
    C.label(c, `d ＝ ${fmt(state.d, 1)} mm`, cx, cy + len / 2 + 18, { size: 12 }); C.label(c, `S ＝ ${state.S} cm²`, cx + gap / 2 + 60, cy, { size: 12, align: 'left' });
    if (state.er > 1.01) C.label(c, `誘電体 εr ＝ ${fmt(state.er, 1)}`, cx, cy - len / 2 - 12, { size: 12, color: '#8a6b2a' });
  } else {
    const ser = state.mode === 'series', y0 = H * 0.2, y1 = H * 0.8, xL = W * 0.15, xR = W * 0.8;
    C.battery(c, [xL, y1], [xL, y0], `${state.V} V`, { plus: 'b', side: -1, offset: 30 });
    if (ser) { C.wire(c, [[xL, y0], [W * 0.35, y0]]); C.capacitor(c, [W * 0.35, y0], [W * 0.55, y0], `C₁ ${fmt(state.C1, 1)} μF`, { side: -1 }); C.capacitor(c, [W * 0.55, y0], [xR, y0], `C₂ ${fmt(state.C2, 1)} μF`, { side: -1 }); C.wire(c, [[xR, y0], [xR, y1], [xL, y1]]); }
    else { C.wire(c, [[xL, y0], [xR, y0]]); C.wire(c, [[xL, y1], [xR, y1]]); C.capacitor(c, [W * 0.45, y0], [W * 0.45, y1], `C₁ ${fmt(state.C1, 1)} μF`, { side: 1, offset: 46 }); C.capacitor(c, [xR, y0], [xR, y1], `C₂ ${fmt(state.C2, 1)} μF`, { side: 1, offset: 46 }); }
  }
  void hidden;
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { C1, C2, V } = state;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('plateCtl').hidden = state.mode !== 'plate'; $('pairCtl').hidden = state.mode === 'plate';
  for (const [id, k, f] of [['sR', 'S', (v) => `${v} cm²`], ['dR', 'd', (v) => `${fmt(v, 1)} mm`], ['eR', 'er', (v) => fmt(v, 1)], ['c1R', 'C1', (v) => `${fmt(v, 1)} μF`], ['c2R', 'C2', (v) => `${fmt(v, 1)} μF`], ['vR', 'V', (v) => `${v} V`]]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = f(state[k]); $(id).disabled = lesson.lock && id !== 'vR'; }
  if (state.mode === 'plate') {
    const Cp = Cplate();
    $('calc').innerHTML = `C ＝ ${fmt(state.er, 1)} × 8.85 × 10⁻¹² × ${state.S} × 10⁻⁴ ÷ (${fmt(state.d, 1)} × 10⁻³)<br>＝ <b></b><br>電気量 Q ＝ CV ＝ <span></span><br>エネルギー U ＝ ½CV² ＝ <i></i>`;
    hideable($('calc').querySelector('b'), `${fmt(Cp * 1e12, 2)} pF`, hidden);
    hideable($('calc').querySelector('span'), `${fmt(Cp * V * 1e9, 3)} nC（10⁻⁹ C）`, hidden);
    hideable($('calc').querySelector('i'), `${fmt(0.5 * Cp * V * V * 1e9, 3)} nJ`, hidden);
  } else {
    const ser = state.mode === 'series', Ct = ser ? (C1 * C2) / (C1 + C2) : C1 + C2, Q = Ct * V;
    $('calc').innerHTML = `合成容量：<b></b><br>${ser ? `電気量はどちらも Q ＝ CV ＝ ${hidden ? '？' : `${fmt(Q, 2)} μC`}<br>電圧：<span></span>` : `電圧はどちらも ${V} V<br>電気量：<span></span>`}<br>全体のエネルギー ½CV² ＝ ${hidden ? '？' : `${fmt(0.5 * Ct * V * V, 2)} μJ`}`;
    hideable($('calc').querySelector('b'), ser ? `1/C ＝ 1/${fmt(C1, 1)} ＋ 1/${fmt(C2, 1)} → C ＝ ${fmt(Ct, 3)} μF` : `C ＝ ${fmt(C1, 1)} ＋ ${fmt(C2, 1)} ＝ ${fmt(Ct, 2)} μF`, hidden);
    hideable($('calc').querySelector('span'), ser ? `V₁ ＝ ${fmt(Q / C1, 2)} V、V₂ ＝ ${fmt(Q / C2, 2)} V（容量の小さい方に大きな電圧）` : `Q₁ ＝ ${fmt(C1 * V, 2)} μC、Q₂ ＝ ${fmt(C2 * V, 2)} μC`, hidden);
  }
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
for (const [id, k] of [['sR', 'S'], ['dR', 'd'], ['eR', 'er'], ['c1R', 'C1'], ['c2R', 'C2'], ['vR', 'V']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('capacitor-parallel', (v, { entered }) => {
  if (entered) { if (['plate', 'series', 'parallel'].includes(v.mode)) state.mode = v.mode; for (const k of ['S', 'd', 'er', 'C1', 'C2', 'V']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
