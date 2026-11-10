'use strict';

/*
 * 炭酸が抜けるわけ。500 mL のペットボトル（すき間 30 mL）。
 *   ヘンリーの法則：つり合いでとける量 ＝ 44 × kH × P（g/L）、kH ＝ 0.034·exp(2400·(1/T − 1/298.15)) mol/(L·atm)
 *   とけている量 C の変化：dC/dt ＝ −kLa × (C − 44·kH·P)。出ていった分は上の気体へ（ふたを開けているときは空気中へ）。
 *   上の気体の圧力 P ＝ n·R·T ÷ すき間の体積。開けているときの P は空気中の二酸化炭素 0.0004 atm。
 *   kLa（1 分あたり）：しめたボトル 0.05、開けたボトル 0.004、コップ 0.03。ふってから 2 分の間は泡のたねが多く、開けていれば 0.3。温度が 1℃ 上がるごとに 2% 速くする。
 * はじめはしめたボトルでつり合っているとする。係数は、開けたボトルが数時間、コップが数十分で抜けるように決めた例。
 */
const { $, canvas, loop, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const R = 0.082057, VB = 530;
const state = { T: 5, c0: 7.5, speed: 10 };
const lesson = { answer: 'show' };
const cv = $('cv');
let S = null;
const kH = (T) => 0.034 * Math.exp(2400 * (1 / (T + 273.15) - 1 / 298.15));
function fresh() {
  // しめたボトルで、とけている量 c0 とつり合う上の気体
  const VL = 500, VG = VB - VL, P = state.c0 / (44 * kH(state.T)), nG = (P * (VG / 1000)) / (R * (state.T + 273.15));
  S = { t: 0, VL, nG, C: state.c0, open: false, cup: false, shakeUntil: -1, lost: 0, drunk: 0, start: state.c0 * (VL / 1000) + nG * 44, openedAt: null, hist: [], burst: '' };
  S.hist.push([0, S.C, 0]);
}
const VG = () => (S.cup ? 0 : (VB - S.VL) / 1000);
const pressure = () => (S.open || S.cup ? 0.0004 : (S.nG * R * (state.T + 273.15)) / VG());
function step(dtMin) {
  const T = state.T, K = kH(T), temp = 1 + 0.02 * (T - 20);
  let kLa = S.cup ? 0.03 : S.open ? 0.004 : 0.05; if (S.t < S.shakeUntil && (S.open || S.cup)) kLa = 0.3; // ふった直後は細かい泡（泡のたね）が多く、開けると一気に出る
  const n = Math.max(1, Math.ceil(dtMin / 0.05)), h = dtMin / n;
  for (let i = 0; i < n; i++) {
    const P = pressure(), flux = kLa * temp * (S.C - 44 * K * P) * h; // g/L
    const g = flux * (S.VL / 1000);
    S.C -= flux;
    if (S.open || S.cup) S.lost += g; else S.nG += g / 44;
    S.t += h;
  }
  if (!S.hist.length || S.t - S.hist[S.hist.length - 1][0] >= 0.5) S.hist.push([S.t, S.C, S.lost]);
}
function runTo(t) { while (S.t < t - 1e-9) step(Math.min(1, t - S.t)); }
function act(a) {
  if (a === 'open') { if (S.open || S.cup) return; const P = pressure(); S.lost += S.nG * 44; S.nG = 0; S.open = true; if (S.openedAt === null) S.openedAt = S.t; S.burst = S.t < S.shakeUntil ? 'プシュー！ ふき出した' : P > 1 ? 'プシュッ' : ''; }
  if (a === 'close') { if (!S.open || S.cup) return; S.open = false; S.nG = 0; S.burst = ''; }
  if (a === 'shake') { S.shakeUntil = S.t + 2; S.burst = ''; }
  if (a === 'drink') { const v = Math.min(100, S.VL - 50); if (v <= 0) return; S.drunk += S.C * (v / 1000); S.VL -= v; }
  if (a === 'cup') { if (!S.cup) { S.lost += S.nG * 44; S.nG = 0; S.cup = true; S.open = true; if (S.openedAt === null) S.openedAt = S.t; } }
  render();
}
const parse = () => $('dIn').value.split('\n').map((l) => l.trim().split(/[\s,、]+/).map(Number)).filter((p) => p.length >= 2 && p.every(Number.isFinite));

function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', wide = W > 520, bw = wide ? W * 0.3 : W, bh = wide ? H : H * 0.42;
  // ボトル
  const cx = bw / 2, top = 26, bot = bh - 18, bodyW = Math.min(bw * 0.42, 90), liq = S.VL / VB;
  ctx.fillStyle = '#5b6672'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
  if (S.cup) {
    const cw = bodyW * 1.3, ch2 = (bot - top) * 0.45, y0 = bot - ch2;
    ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - cw / 2, y0); ctx.lineTo(cx - cw / 2.6, bot); ctx.lineTo(cx + cw / 2.6, bot); ctx.lineTo(cx + cw / 2, y0); ctx.stroke(); ctx.lineWidth = 1;
    ctx.fillStyle = 'rgba(122,75,42,0.75)'; const ly = bot - ch2 * Math.min(1, S.VL / 500) * 0.9; ctx.beginPath(); ctx.moveTo(cx - cw / 2 + ((ly - y0) / ch2) * (cw / 2 - cw / 2.6), ly); ctx.lineTo(cx - cw / 2.6, bot); ctx.lineTo(cx + cw / 2.6, bot); ctx.lineTo(cx + cw / 2 - ((ly - y0) / ch2) * (cw / 2 - cw / 2.6), ly); ctx.fill();
    bubbles(ctx, cx - cw / 2.8, ly + 2, cw / 1.4, bot - ly - 4);
  } else {
    const neck = bodyW * 0.35, sh = top + 34, ly = bot - (bot - sh) * liq;
    ctx.fillStyle = S.open ? '#e8f1fa' : '#d0402b'; ctx.fillRect(cx - neck / 2 - 2, top - 10, neck + 4, 10);
    ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - neck / 2, top); ctx.lineTo(cx - neck / 2, top + 12); ctx.lineTo(cx - bodyW / 2, sh); ctx.lineTo(cx - bodyW / 2, bot); ctx.lineTo(cx + bodyW / 2, bot); ctx.lineTo(cx + bodyW / 2, sh); ctx.lineTo(cx + neck / 2, top + 12); ctx.lineTo(cx + neck / 2, top); ctx.stroke(); ctx.lineWidth = 1;
    ctx.fillStyle = 'rgba(122,75,42,0.75)'; ctx.fillRect(cx - bodyW / 2 + 1, ly, bodyW - 2, bot - ly - 1);
    bubbles(ctx, cx - bodyW / 2 + 3, ly + 2, bodyW - 6, bot - ly - 5);
    ctx.fillStyle = '#1f2933'; ctx.fillText(`中の気体 ${pressure().toFixed(2)} atm`, cx, top - 14);
  }
  if (S.burst) { ctx.fillStyle = COLORS.red; ctx.font = '700 13px sans-serif'; ctx.fillText(S.burst, cx, bh - 4); }
  // グラフ
  const gx = wide ? bw : 0, gy = wide ? 0 : bh, gw = wide ? W - bw : W, gh = wide ? H : H - bh, tmax = Math.max(60, Math.ceil(S.t / 60) * 60);
  window.Kit.chart(ctx, { x: gx, y: gy, w: gw, h: gh * 0.55 }, { x: [0, tmax], y: [0, Math.max(state.c0, 8) * 1.1], yLabel: 'とけている CO₂（g/L）', xLabel: '分', padL: 44, series: hide ? [] : [{ data: S.hist.map((r) => [r[0], r[1]]), color: COLORS.main, width: 2.4 }, { data: [[0, 2], [tmax, 2]], color: '#9aa5b1', width: 1, dash: [4, 3] }] });
  const D = parse(), off = S.openedAt || 0;
  window.Kit.chart(ctx, { x: gx, y: gy + gh * 0.55, w: gw, h: gh * 0.45 }, { x: [0, tmax], y: [0, Math.max(1, S.lost * 1.2, ...D.map((d) => d[1] * 1.2))], yLabel: '抜けた CO₂（g）', xLabel: '分', padL: 44, series: [...(hide ? [] : [{ data: S.hist.map((r) => [r[0], r[2]]), color: COLORS.warm, width: 2 }]), { data: D.map(([t, g]) => [t + off, g]), color: '#1f2933', noLine: true, dots: 3.5 }] });
}
function bubbles(ctx, x, y, w, h) {
  const sup = Math.max(0, S.C - 44 * kH(state.T) * 0.0004), n = Math.min(160, Math.round(sup * 14)), r0 = 0.37;
  let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < n; i++) { const yy = y + ((rnd() * h + (S.open || S.cup ? S.t * 40 * r0 : 0)) % h), xx = x + rnd() * w; ctx.beginPath(); ctx.arc(xx, y + h - (yy - y), 1.2 + rnd() * 1.8, 0, 7); ctx.fill(); }
}
const redraw = redrawer(draw);

function render() {
  const hide = lesson.answer !== 'show', K = kH(state.T), eqClosed = 44 * K * pressure();
  $('tR').value = state.T; $('tV').textContent = `${state.T}℃`; $('c0R').value = state.c0; $('c0V').textContent = `${state.c0} g/L`; $('spR').value = state.speed; $('spV').textContent = `1 秒で ${state.speed} 分`;
  $('capBtn').textContent = S.cup ? 'ふたはない' : S.open ? 'ふたをしめる' : 'ふたを開ける'; $('capBtn').disabled = S.cup; $('runBtn').textContent = anim.running ? '■ 止める' : '▶ 時間を進める';
  const total = S.C * (S.VL / 1000);
  $('stats').innerHTML = [['時間', `${Math.floor(S.t / 60)} 時間 ${Math.floor(S.t % 60)} 分`], ['とけている CO₂', hide ? '？' : `${S.C.toFixed(2)} g/L`], ['炭酸の強さ', hide ? '？' : S.C < 2 ? '気が抜けた' : S.C < 4 ? '弱い' : S.C < 6 ? 'ふつう' : '強い'], ['抜けた CO₂', hide ? '？' : `${S.lost.toFixed(2)} g`]].map(([k, v]) => `<div class="stat"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
  $('calc').innerHTML = `${state.T}℃ のヘンリー定数 kH ＝ 0.034 × e^(2400 × (1/${(state.T + 273.15).toFixed(2)} − 1/298.15)) ＝ ${K.toFixed(4)} mol/(L·atm)<br>今の上の圧力 ${pressure().toFixed(3)} atm でつり合う量 ＝ 44 × ${K.toFixed(4)} × ${pressure().toFixed(3)} ＝ ${eqClosed.toFixed(3)} g/L<br>${S.open || S.cup ? '開いているので、つり合う量はほぼ 0。とけている分はどんどん出ていく。' : 'しめているので、上の気体の圧力が上がると、それ以上抜けなくなる。'}<br>ボトルの中の CO₂：液 ${total.toFixed(2)} g（はじめは ${S.start.toFixed(2)} g）${S.drunk ? `、飲んだ分 ${S.drunk.toFixed(2)} g` : ''}`;
  redraw();
}
const anim = loop((dt) => { step((dt / 1000) * state.speed); render(); });
$('runBtn').addEventListener('click', () => { if (anim.running) anim.stop(); else anim.start(); render(); });
$('capBtn').addEventListener('click', () => act(S.open ? 'close' : 'open'));
$('shakeBtn').addEventListener('click', () => act('shake'));
$('drinkBtn').addEventListener('click', () => act('drink'));
$('cupBtn').addEventListener('click', () => act('cup'));
$('resetBtn').addEventListener('click', () => { anim.stop(); fresh(); render(); });
$('tR').addEventListener('input', (e) => { state.T = Number(e.target.value); render(); });
$('c0R').addEventListener('input', (e) => { state.c0 = Number(e.target.value); anim.stop(); fresh(); render(); });
$('spR').addEventListener('input', (e) => { state.speed = Number(e.target.value); render(); });
$('dIn').addEventListener('input', redraw);
new ResizeObserver(redraw).observe(cv);
fresh(); render();
const PLANS = {
  open: [[[0, 'open']], 180],
  reclose: [[[0, 'open'], [1, 'close'], [60, 'open'], [61, 'close'], [120, 'open'], [121, 'close']], 180],
  cup: [[[0, 'cup']], 180],
  shake: [[[0, 'shake'], [0.3, 'open']], 3],
  closed: [[], 180],
};
window.Steps.init('soda-fizz', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    anim.stop();
    if (num(v.temp) !== null) state.T = num(v.temp);
    if (num(v.c0) !== null) state.c0 = num(v.c0);
    if (PLANS[v.plan]) { fresh(); const [ev, until] = PLANS[v.plan]; for (const [t, a] of ev) { runTo(t); act(a); } runTo(until); }
    else if (v.plan === 'new') fresh();
  }
  render();
});
