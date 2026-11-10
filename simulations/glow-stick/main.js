'use strict';

/*
 * ケミカルライトと温度。材料がへる速さを 1 次反応とし、速さの定数はアレニウスの式：
 *   k(T) ＝ k₂₅ × exp(Ea/R × (1/298.15 − 1/T))、k₂₅ ＝ ln(10) ÷ 240 分（25℃ で 4 時間に 1/10 になる）
 *   明るさ ∝ 反応の速さ ＝ k·A₀·e^(−kt)（25℃ のはじめを 100 とする）。光る時間 ＝ 明るさがそのはじめの 1/20 になるまで（＝ ln20 ÷ k）。
 * 生徒のデータ（温度・光っていた時間）からは、ln(1/時間) と 1/T に直線を当てはめ、傾き × (−R) で活性化エネルギーを出す。
 */
const { $, canvas, loop, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const R = 8.314, K25 = Math.LN10 / 240;
const state = { T: [0, 25, 55], ea: 50, t: 60 };
const lesson = { answer: 'show' };
const cv = $('cv');
const COL = ['#2a9df4', '#23885b', '#e2703a'];
const kOf = (T) => K25 * Math.exp(((state.ea * 1000) / R) * (1 / 298.15 - 1 / (T + 273.15)));
const bright = (T, t) => (100 * kOf(T) * Math.exp(-kOf(T) * t)) / K25;
const life = (T) => Math.log(20) / kOf(T); // はじめの明るさの 1/20 になるまで（1/k に比例）
const parse = () => $('dIn').value.split('\n').map((l) => l.trim().split(/[\s,、]+/).map(Number)).filter((p) => p.length >= 2 && p.every(Number.isFinite) && p[1] > 0);
function fitEa(D) { if (D.length < 2) return null; const P = D.map(([T, m]) => [1 / (T + 273.15), Math.log(1 / m)]), n = P.length, mx = P.reduce((a, p) => a + p[0], 0) / n, my = P.reduce((a, p) => a + p[1], 0) / n, sxx = P.reduce((a, p) => a + (p[0] - mx) ** 2, 0); if (!sxx) return null; return (-P.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / sxx) * R / 1000; }
function draw() {
  const { ctx, W, H } = canvas(cv); if (W < 60) return;
  const hide = lesson.answer !== 'show', wide = W > 520, pw = wide ? W * 0.36 : W, ph = wide ? H : H * 0.42;
  ctx.fillStyle = '#0e1220'; ctx.fillRect(0, 0, pw, ph);
  state.T.forEach((T, i) => {
    const x = (pw / 3) * (i + 0.5), b = Math.min(1, bright(T, state.t) / 160), g = ctx.createRadialGradient(x, ph * 0.45, 2, x, ph * 0.45, ph * 0.4);
    g.addColorStop(0, `rgba(120,255,120,${0.65 * b})`); g.addColorStop(1, 'rgba(120,255,120,0)'); ctx.fillStyle = g; ctx.fillRect(x - ph * 0.4, ph * 0.05, ph * 0.8, ph * 0.8);
    ctx.fillStyle = `rgba(${Math.round(60 + 140 * b)},${Math.round(80 + 175 * b)},${Math.round(60 + 60 * b)},1)`; ctx.fillRect(x - 6, ph * 0.18, 12, ph * 0.55);
    ctx.fillStyle = '#c9d2e3'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(`${T}℃`, x, ph * 0.84); ctx.fillText(hide ? '' : `${bright(T, state.t).toFixed(0)}`, x, ph * 0.93);
  });
  const gx = wide ? pw : 0, gy = wide ? 0 : ph, tmax = 720, ymax = Math.max(120, ...state.T.map((T) => bright(T, 0))) * 1.05;
  const ch = window.Kit.chart(ctx, { x: gx, y: gy, w: W - gx, h: H - gy }, { x: [0, tmax], y: [0, Math.min(ymax, 2000)], xLabel: '分', yLabel: '明るさ（25℃ のはじめ ＝ 100）', xTicks: 120, padL: 44, series: hide ? [] : state.T.map((T, i) => ({ data: Array.from({ length: 241 }, (_, j) => [(tmax * j) / 240, bright(T, (tmax * j) / 240)]), color: COL[i], width: 2.2 })) });
  ctx.strokeStyle = '#1f2933'; ctx.beginPath(); ctx.moveTo(ch.X(state.t), ch.y1); ctx.lineTo(ch.X(state.t), ch.y0); ctx.stroke();
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', q = (s) => (hide ? '？' : s), D = parse(), ea = fitEa(D);
  state.T.forEach((T, i) => { $(`t${i + 1}R`).value = T; $(`t${i + 1}V`).textContent = `${T}℃`; });
  $('eaR').value = state.ea; $('eaV').textContent = `${state.ea} kJ/mol`; $('tR').value = state.t; $('tV').textContent = `${state.t} 分`;
  const fm = (m) => (m >= 60 ? `${Math.floor(m / 60)} 時間 ${Math.round(m % 60)} 分` : `${Math.round(m)} 分`);
  $('stats').innerHTML = state.T.map((T) => [`${T}℃ で光る時間（1/20 まで）`, q(fm(life(T)))]).concat([['データの活性化エネルギー', ea === null ? '—' : q(`${ea.toFixed(0)} kJ/mol`)]]).map(([k, v]) => `<div class="stat"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
  const r10 = Math.exp(((state.ea * 1000) / R) * (1 / 298.15 - 1 / 308.15));
  $('calc').innerHTML = hide ? '氷水・部屋・お湯の中で、どれがいちばん明るい？ 長く光る？' : `速さの定数 k ＝ k₂₅ × e^(Ea/R × (1/298 − 1/T))：${state.T.map((T) => `${T}℃ で ${(kOf(T) / K25).toFixed(2)} 倍`).join('、')}<br>25℃ → 35℃ で ${r10.toFixed(2)} 倍速くなる（10℃ で約 2 倍）<br>光の合計（面積）はどれも同じ：はじめの明るさが高いほど、早く暗くなる${ea !== null ? `<br>自分のデータ：ln(1/時間) と 1/T の傾きから Ea ≒ ${ea.toFixed(0)} kJ/mol` : ''}`;
  redraw();
}
const anim = loop((dt) => { state.t = Math.min(720, state.t + dt / 50); render(); if (state.t >= 720) return false; });
$('playBtn').addEventListener('click', () => { if (anim.running) { anim.stop(); return; } if (state.t >= 720) state.t = 0; anim.start(); });
$('tR').addEventListener('input', (e) => { anim.stop(); state.t = Number(e.target.value); render(); });
[0, 1, 2].forEach((i) => $(`t${i + 1}R`).addEventListener('input', (e) => { state.T[i] = Number(e.target.value); render(); }));
$('eaR').addEventListener('input', (e) => { state.ea = Number(e.target.value); render(); });
$('dIn').addEventListener('input', render);
$('dIn').value = '5 1330\n25 310\n45 90'; // 例のデータ（架空）
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('glow-stick', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    anim.stop();
    ['t1', 't2', 't3'].forEach((k, i) => { if (num(v[k]) !== null) state.T[i] = num(v[k]); });
    if (num(v.ea) !== null) state.ea = num(v.ea);
    if (num(v.time) !== null) state.t = num(v.time);
    if (v.data) $('dIn').value = v.data.trim() === '-' ? '' : String(v.data).replace(/\s*\/\s*/g, '\n');
  }
  render();
});
