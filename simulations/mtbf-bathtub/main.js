'use strict';

/*
 * 故障の起こり方。故障率 h(t) ＝ 初期故障（時間とともにへる）＋ 偶発故障（一定）＋ 摩耗故障（寿命をこえると急にふえる）のモデルで、1,000 台を 0.1 年ずつ本当にシミュレーションして、年ごとの故障率を数える。1 台を 20 年動かし（こわれたら修理して、その部品は新品にもどる）、動いた時間と修理の時間の記録から MTBF・MTTR・稼働率を計算する。
 */
const { $, canvas, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const DT = 0.1, Y = 20, HPY = 8760;
const state = { e: 0.3, life: 8, rep: 24, pm: false, pmY: 6, fleet: null, one: null, seed: 1 };
const lesson = { answer: 'show' };
const cv = $('cv');
const hz = (t) => state.e * 1.6 * Math.exp(-t * 2.5) + 0.06 + (t > state.life ? 0.25 * (t - state.life) ** 1.5 : 0);
function fleet() { const R = rng(state.seed * 7 + 1), N = 1000, bins = Array.from({ length: Y }, () => ({ alive: 0, fail: 0 })); for (let k = 0; k < N; k++) { let age = 0; for (let t = 0; t < Y; t += DT) { const y = Math.floor(t + 1e-9); bins[y].alive += DT; if (state.pm && age >= state.pmY) age = 0; if (R() < hz(age) * DT) { bins[y].fail++; age = 0; } else age += DT; } } return bins.map((b) => (b.alive ? b.fail / b.alive : 0)); }
function one() { const R = rng(state.seed * 13 + 5), log = []; let t = 0, age = 0, up = 0, down = 0, nf = 0, start = 0; while (t < Y) { if (state.pm && age >= state.pmY) age = 0; if (R() < hz(age) * DT) { const run = t - start; up += run; nf++; const rep = (-Math.log(1 - R()) * state.rep) / HPY; log.push([start, t, t + rep]); down += rep; t += rep; start = t; age = 0; } else { t += DT; age += DT; } } up += Math.max(0, Y - start); log.push([start, Y, Y]); return { log, up, down, nf }; }
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', L = 44, R = W - 10, T = 12, B = H * 0.62, X = (y) => L + (y / Y) * (R - L), mx = Math.max(1.2, ...state.fleet), Yv = (v) => B - (Math.min(v, mx) / mx) * (B - T);
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, B); ctx.lineTo(R, B); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.fillText(`${mx.toFixed(1)}`, L - 3, T + 6); ctx.fillText('0', L - 3, B); ctx.save(); ctx.translate(12, (T + B) / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillText('1 年あたりの故障率', 0, 0); ctx.restore(); ctx.textAlign = 'center'; [0, 5, 10, 15, 20].forEach((y) => ctx.fillText(`${y} 年`, X(y), B + 12));
  if (!hide) state.fleet.forEach((v, i) => { ctx.fillStyle = 'rgba(31,122,209,0.45)'; ctx.fillRect(X(i) + 1, Yv(v), X(1) - X(0) - 2, B - Yv(v)); });
  ctx.strokeStyle = COLORS.warm; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i <= 200; i++) { const t = (i / 200) * Y; if (i) ctx.lineTo(X(t), Yv(hz(t))); else ctx.moveTo(X(t), Yv(hz(t))); } ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = COLORS.warm; ctx.textAlign = 'left'; ctx.fillText('モデルの故障率（新品から使いつづけた場合）', L + 6, T + 10);
  const y0 = H * 0.78, hh = 18; ctx.fillStyle = '#1f2933'; ctx.textAlign = 'left'; ctx.fillText('1 台の記録', L, y0 - 6);
  state.one.log.forEach(([s, f, e]) => { ctx.fillStyle = '#23885b'; ctx.fillRect(X(s), y0, Math.max(1, X(f) - X(s)), hh); ctx.fillStyle = '#c0392b'; ctx.fillRect(X(f), y0, Math.max(2, X(e) - X(f)), hh); });
  if (state.pm) for (let y = state.pmY; y < Y; y += state.pmY) { ctx.strokeStyle = '#5b6672'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(X(y), T); ctx.lineTo(X(y), B); ctx.stroke(); ctx.setLineDash([]); }
}
const redraw = redrawer(draw);
function render() {
  state.fleet = fleet(); state.one = one(); const hide = lesson.answer !== 'show', O = state.one, mtbf = O.nf ? (O.up * HPY) / O.nf : O.up * HPY, mttr = O.nf ? (O.down * HPY) / O.nf : 0, av = mtbf / (mtbf + mttr);
  $('eR').value = state.e; $('eV').textContent = state.e.toFixed(2); $('lR').value = state.life; $('lV').textContent = `${state.life} 年`; $('rR').value = state.rep; $('rV').textContent = `${state.rep} 時間`; $('pmR').value = state.pmY; $('pmV').textContent = `${state.pmY} 年`; $('pmC').checked = state.pm;
  $('sB').textContent = hide ? '？' : `${Math.round(mtbf).toLocaleString()} 時間`; $('sR').textContent = hide ? '？' : `${mttr.toFixed(1)} 時間`; $('sA').textContent = hide ? '？' : `${(av * 100).toFixed(3)}%`;
  $('calc').innerHTML = hide ? '予想してから開こう。' : `故障 ${O.nf} 回、動いた時間 ${Math.round(O.up * HPY).toLocaleString()} 時間、修理 ${Math.round(O.down * HPY).toLocaleString()} 時間<br>MTBF ＝ ${Math.round(O.up * HPY).toLocaleString()} ÷ ${O.nf} ＝ ${Math.round(mtbf).toLocaleString()}、MTTR ＝ ${Math.round(O.down * HPY)} ÷ ${O.nf} ＝ ${mttr.toFixed(1)}<br>稼働率 ＝ ${Math.round(mtbf)} ÷ (${Math.round(mtbf)} ＋ ${mttr.toFixed(1)}) ＝ ${av.toFixed(5)}<br>1,000 台の故障率：最初の 1 年 ${state.fleet[0].toFixed(2)}、5 年目 ${state.fleet[4].toFixed(2)}、${Math.min(19, Math.ceil(state.life) + 3)} 年目 ${state.fleet[Math.min(19, Math.ceil(state.life) + 2)].toFixed(2)}`;
  redraw();
}
$('runBtn').addEventListener('click', () => { state.seed++; render(); });
$('pmC').addEventListener('change', (e) => { state.pm = e.target.checked; render(); });
[['e', 'eR'], ['life', 'lR'], ['rep', 'rR'], ['pmY', 'pmR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); render(); }));
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('mtbf-bathtub', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (num(v.e) !== null) state.e = num(v.e); if (num(v.life)) state.life = num(v.life); if (num(v.rep)) state.rep = num(v.rep); if (v.pm) state.pm = v.pm === 'on'; if (num(v.pmY)) state.pmY = num(v.pmY); }
  render();
});
