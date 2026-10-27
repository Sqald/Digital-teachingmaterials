'use strict';

/*
 * 変圧器と送電（物理 (3) 交流）
 * 変圧器（理想）：V₂ ＝ V₁N₂/N₁、I₂ ＝ V₂/R、I₁ ＝ I₂N₂/N₁（電力が同じ）。電圧はすべて実効値。
 * 送電：I ＝ P/V、損失 RI²、届く電力 P − RI²（損失が送る電力をこえる設定は「送れない」と表示）。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 'tr', V1: 100, N1: 500, N2: 100, RL: 10, P: 100, lv: 3, LR: 5 };
const lesson = { answer: 'show', lock: false };
const cv = $('plane'), ctx = cv.getContext('2d');
function coil(x, y0, y1, n, col) { ctx.strokeStyle = col; ctx.lineWidth = 2; const turns = Math.max(3, Math.min(30, Math.round(n / 30))); for (let i = 0; i < turns; i++) { const y = y0 + ((y1 - y0) * (i + 0.5)) / turns; ctx.beginPath(); ctx.ellipse(x, y, 18, 4, 0, 0, Math.PI * 2); ctx.stroke(); } }
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, hidden = lesson.answer !== 'show';
  ctx.clearRect(0, 0, W, H); ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'center';
  if (state.mode === 'tr') {
    const cx = W / 2, cy = H / 2, cw = W * 0.24, ch = H * 0.6;
    ctx.strokeStyle = '#8a97a8'; ctx.lineWidth = 16; ctx.strokeRect(cx - cw / 2, cy - ch / 2, cw, ch);
    coil(cx - cw / 2, cy - ch * 0.32, cy + ch * 0.32, state.N1, '#1f7ad1'); coil(cx + cw / 2, cy - ch * 0.32, cy + ch * 0.32, state.N2, '#d0402b');
    ctx.fillStyle = '#1f2933'; ctx.fillText(`1 次 ${state.N1} 回`, cx - cw / 2, cy + ch / 2 + 22); ctx.fillText(`2 次 ${state.N2} 回`, cx + cw / 2, cy + ch / 2 + 22); ctx.fillText('鉄心', cx, cy - ch / 2 - 14);
    const V2 = (state.V1 * state.N2) / state.N1;
    ctx.fillStyle = '#1f7ad1'; ctx.font = `700 14px ${Plot.FONT}`; ctx.fillText(`${state.V1} V`, W * 0.12, cy); ctx.fillStyle = '#d0402b'; ctx.fillText(hidden ? '？ V' : `${fmt(V2, 1)} V`, W * 0.88, cy);
    ctx.fillStyle = '#5b6672'; ctx.font = `11px ${Plot.FONT}`; ctx.fillText('交流電源', W * 0.12, cy + 20); ctx.fillText(`抵抗 ${state.RL} Ω`, W * 0.88, cy + 20);
  } else {
    const V = 10 ** state.lv, I = (state.P * 1e3) / V, loss = state.LR * I * I, frac = Math.min(1, loss / (state.P * 1e3));
    ctx.fillStyle = '#5b6672'; ctx.fillRect(W * 0.06, H * 0.3, W * 0.12, H * 0.35); ctx.fillStyle = '#fff'; ctx.fillText('発電所', W * 0.12, H * 0.48);
    ctx.fillStyle = '#5b6672'; ctx.fillRect(W * 0.82, H * 0.38, W * 0.12, H * 0.27); ctx.fillStyle = '#fff'; ctx.fillText('町', W * 0.88, H * 0.53);
    const glow = hidden ? 0.15 : Math.min(1, frac * 3);
    ctx.strokeStyle = `rgba(${Math.round(120 + 135 * glow)},${Math.round(120 - 60 * glow)},${Math.round(120 - 100 * glow)},1)`; ctx.lineWidth = 4 + 8 * glow * 0.6;
    for (const dy of [0.36, 0.42]) { ctx.beginPath(); ctx.moveTo(W * 0.18, H * dy); for (let k = 0; k <= 20; k++) { const x = W * 0.18 + (W * 0.64 * k) / 20; ctx.lineTo(x, H * dy + Math.sin((Math.PI * k) / 10) * 6); } ctx.stroke(); }
    ctx.fillStyle = '#1f2933'; ctx.font = `700 13px ${Plot.FONT}`; ctx.fillText(`${V >= 1000 ? `${fmt(V / 1000, 1)} kV` : `${fmt(V, 0)} V`} で ${state.P} kW を送る`, W / 2, H * 0.24);
    // 帯グラフ
    const bx = W * 0.15, bw = W * 0.7, by = H * 0.78; ctx.fillStyle = '#e6e9ed'; ctx.fillRect(bx, by, bw, 18);
    if (!hidden) { ctx.fillStyle = COLORS.second; ctx.fillRect(bx, by, bw * (1 - frac), 18); ctx.fillStyle = COLORS.red; ctx.fillRect(bx + bw * (1 - frac), by, bw * frac, 18); }
    ctx.fillStyle = '#1f2933'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText(hidden ? '届く電力と損失：？' : `届く ${fmt((1 - frac) * 100, 1)}％　送電線で熱に ${fmt(frac * 100, 1)}％`, bx, by + 36);
  }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show';
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('trCtl').hidden = state.mode !== 'tr'; $('lineCtl').hidden = state.mode !== 'line';
  for (const [id, k, f] of [['v1R', 'V1', (x) => `${x} V`], ['n1R', 'N1', (x) => `${x} 回`], ['n2R', 'N2', (x) => `${x} 回`], ['rlR', 'RL', (x) => `${x} Ω`], ['pR', 'P', (x) => `${x} kW`], ['lvR', 'lv', (x) => { const V = 10 ** x; return V >= 1000 ? `${fmt(V / 1000, 1)} kV` : `${fmt(V, 0)} V`; }], ['lrR', 'LR', (x) => `${fmt(x, 1)} Ω`]]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = f(state[k]); $(id).disabled = lesson.lock && !['n2R', 'lvR'].includes(id); }
  if (state.mode === 'tr') {
    const V2 = (state.V1 * state.N2) / state.N1, I2 = V2 / state.RL, I1 = (I2 * state.N2) / state.N1;
    $('calc').innerHTML = `V₂ ＝ V₁ × N₂/N₁ ＝ ${state.V1} × ${state.N2}/${state.N1} ＝ <b></b><br>2 次の電流 I₂ ＝ V₂/R ＝ <span></span><br>1 次の電流 I₁ ＝ I₂ × N₂/N₁ ＝ <i></i><br>電力：1 次 ${hidden ? '？' : fmt(state.V1 * I1, 2)} W ＝ 2 次 ${hidden ? '？' : fmt(V2 * I2, 2)} W`;
    hideable($('calc').querySelector('b'), `${fmt(V2, 2)} V`, hidden);
    hideable($('calc').querySelector('span'), `${fmt(I2, 3)} A`, hidden);
    hideable($('calc').querySelector('i'), `${fmt(I1, 3)} A`, hidden);
  } else {
    const V = 10 ** state.lv, I = (state.P * 1e3) / V, loss = state.LR * I * I;
    $('calc').innerHTML = `電流 I ＝ P/V ＝ ${fmt(state.P * 1e3, 0)} ÷ ${fmt(V, 0)} ＝ <b></b><br>送電線の損失 RI² ＝ <span></span><br>電圧を 10 倍にすると、損失は：<i></i>`;
    hideable($('calc').querySelector('b'), `${fmt(I, 2)} A`, hidden);
    hideable($('calc').querySelector('span'), loss >= state.P * 1e3 ? `${fmt(loss / 1e3, 1)} kW（送る電力より大きい → この電圧では送れない）` : `${fmt(loss / 1e3, 3)} kW（${fmt((loss / (state.P * 1e3)) * 100, 2)}％）`, hidden);
    hideable($('calc').querySelector('i'), `1/100（${fmt(loss / 100 / 1e3, 4)} kW）`, hidden);
  }
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
for (const [id, k] of [['v1R', 'V1'], ['n1R', 'N1'], ['n2R', 'N2'], ['rlR', 'RL'], ['pR', 'P'], ['lvR', 'lv'], ['lrR', 'LR']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('transformer', (v, { entered }) => {
  if (entered) { if (v.mode === 'tr' || v.mode === 'line') state.mode = v.mode; for (const k of ['V1', 'N1', 'N2', 'P', 'LR']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
