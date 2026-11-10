'use strict';

/*
 * 系外惑星を見つける（トランジット法）。恒星の半径を 1 として、惑星（半径 k ＝ 惑星の半径 ÷ 恒星の半径）が
 *   x ＝ (a ÷ 恒星の半径)·sin(2π(t − t0) ÷ P)、y ＝ b
 * を通る（円軌道、手前にあるときだけさえぎる）。明るさ ＝ 1 − (2 つの円の重なりの面積 ÷ π)（周辺減光は考えない）。
 * 軌道半径 a はケプラーの第 3 法則 a[AU] ＝ (P[年])^(2/3)·M^(1/3)、恒星の質量 M は半径と同じ（太陽 ＝ 1）とした近似。1 AU ＝ 215 太陽半径、太陽半径 ＝ 109.2 地球半径。
 * 観測の点は 0.02 日ごとで、正規分布の雑音を乗せる（種を決めた乱数）。なぞの星 A・B・C は架空の例。
 */
const { $, canvas, seg, loop, num, rng } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const SPAN = 20, DT = 0.02;
const STARS = { A: { rs: 1.0, rp: 11.2, p: 3.52, b: 0.3, nz: 0.1, t0: 1.21 }, B: { rs: 0.4, rp: 3.9, p: 6.1, b: 0.5, nz: 0.12, t0: 2.83 }, C: { rs: 0.12, rp: 1.0, p: 1.51, b: 0.2, nz: 0.1, t0: 0.64 } };
const state = { mode: 'make', star: 'A', rs: 1, rp: 11.2, p: 5, b: 0.2, nz: 0.1, t: SPAN, t1: 3, t2: 8, dp: 1, check: false };
const lesson = { answer: 'show' };
const cv = $('cv');
const P = () => (state.mode === 'find' ? { ...STARS[state.star] } : { rs: state.rs, rp: state.rp, p: state.p, b: state.b, nz: state.nz, t0: 0.4 * state.p });
const aOverRs = (q) => (215 * Math.pow(q.p / 365.25, 2 / 3) * Math.pow(q.rs, 1 / 3)) / q.rs;
function overlap(d, k) {
  if (d >= 1 + k) return 0;
  if (d <= 1 - k) return Math.PI * k * k;
  if (d <= k - 1) return Math.PI;
  const a = k * k * Math.acos((d * d + k * k - 1) / (2 * d * k)), b = Math.acos((d * d + 1 - k * k) / (2 * d)), c = 0.5 * Math.sqrt(Math.max(0, (-d + k + 1) * (d + k - 1) * (d - k + 1) * (d + k + 1)));
  return a + b - c;
}
function pos(q, t) { const ph = (2 * Math.PI * (t - q.t0)) / q.p, A = aOverRs(q); return { x: A * Math.sin(ph), y: q.b, front: Math.cos(ph) > 0 }; }
function flux(q, t) { const k = q.rp / (q.rs * 109.2), s = pos(q, t); return s.front ? 1 - overlap(Math.hypot(s.x, s.y), k) / Math.PI : 1; }
let data = [], key = '';
function observe() {
  const q = P(), kk = JSON.stringify(q);
  if (kk === key) return data;
  key = kk; const R = rng(state.mode === 'find' ? state.star.charCodeAt(0) : 11); data = [];
  for (let t = 0; t <= SPAN + 1e-9; t += DT) data.push([t, flux(q, t) + (R.normal() * q.nz) / 100]);
  return data;
}
function duration(q) { const k = q.rp / (q.rs * 109.2), A = aOverRs(q), s = Math.sqrt(Math.max(0, (1 + k) ** 2 - q.b ** 2)) / A; return s >= 1 || q.b >= 1 + k ? 0 : (q.p / Math.PI) * Math.asin(s); }

function draw() {
  const { ctx, W, H } = canvas(cv), q = P(), hide = lesson.answer !== 'show', D = observe(), k = q.rp / (q.rs * 109.2);
  const h1 = H * 0.42, R = Math.min(h1 * 0.4, W * 0.16), cx = W / 2, cy = h1 / 2 + 4;
  ctx.fillStyle = '#0b1026'; ctx.fillRect(0, 0, W, h1);
  const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, R); gr.addColorStop(0, '#fff6d8'); gr.addColorStop(0.75, '#ffd27a'); gr.addColorStop(1, '#e8892e');
  ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
  const s = pos(q, state.t);
  ctx.fillStyle = s.front ? '#05070f' : 'rgba(120,130,160,0.5)';
  if (s.front || Math.abs(s.x) > 1 + k) { ctx.beginPath(); ctx.arc(cx + s.x * R, cy + s.y * R, Math.max(1.5, k * R), 0, 7); ctx.fill(); }
  ctx.fillStyle = '#c9d2e3'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.fillText(`${state.mode === 'find' ? `なぞの星 ${state.star}` : '恒星'}（半径は太陽の ${q.rs} 倍）`, 8, 6); ctx.fillText(`${state.t.toFixed(2)} 日目`, 8, 22);
  if (k * R < 3) { ctx.textAlign = 'right'; ctx.fillText('惑星は小さすぎて点で表示', W - 8, 6); }
  // 光度曲線
  const lo = Math.min(0.97, ...D.map((d) => d[1])) - 0.002, top = 1 + Math.max(0.004, (q.nz / 100) * 4);
  const ch = window.Kit.chart(ctx, { x: 0, y: h1 + 4, w: W, h: H - h1 - 4 }, { x: [0, SPAN], y: [lo, top], xLabel: '日', yLabel: '明るさ（はじめ ＝ 100%）', padL: 54, yFmt: (v) => `${(v * 100).toFixed(1)}%`, xTicks: 2, series: [{ data: D.filter((d) => d[0] <= state.t), color: '#7b8794', noLine: true, dots: 1.3 }, ...(state.mode === 'make' && !hide ? [{ data: D.filter((d) => d[0] <= state.t).map(([t]) => [t, flux(q, t)]), color: COLORS.red, width: 1.6 }] : [])] });
  ctx.strokeStyle = '#1f2933'; ctx.beginPath(); ctx.moveTo(ch.X(state.t), ch.y1); ctx.lineTo(ch.X(state.t), ch.y0); ctx.stroke();
  if (state.mode === 'find') {
    ctx.strokeStyle = COLORS.main; ctx.setLineDash([5, 3]); ctx.lineWidth = 1.5;
    [state.t1, state.t2].forEach((t) => { ctx.beginPath(); ctx.moveTo(ch.X(t), ch.y1); ctx.lineTo(ch.X(t), ch.y0); ctx.stroke(); });
    ctx.strokeStyle = COLORS.warm; ctx.beginPath(); ctx.moveTo(ch.x0, ch.Y(1 - state.dp / 100)); ctx.lineTo(ch.x1, ch.Y(1 - state.dp / 100)); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1;
    ctx.fillStyle = COLORS.main; ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText('1', ch.X(state.t1), ch.y1 + 12); ctx.fillText('2', ch.X(state.t2), ch.y1 + 12);
  }
}
const redraw = redrawer(draw);

function render() {
  document.body.dataset.mode = state.mode;
  const q = P(), hide = lesson.answer !== 'show', k = q.rp / (q.rs * 109.2), A = aOverRs(q), T = duration(q), depth = k * k * 100;
  [['rsR', 'rsV', state.rs, `${state.rs.toFixed(2)} 倍`], ['rpR', 'rpV', state.rp, `地球の ${state.rp.toFixed(2)} 倍`], ['pR', 'pV', state.p, `${state.p.toFixed(2)} 日`], ['bR', 'bV', state.b, state.b.toFixed(2)], ['nzR', 'nzV', state.nz, `${state.nz.toFixed(2)}%`], ['tR', 'tV', state.t, `${state.t.toFixed(2)} 日`], ['t1R', 't1V', state.t1, `${state.t1.toFixed(2)} 日`], ['t2R', 't2V', state.t2, `${state.t2.toFixed(2)} 日`], ['dpR', 'dpV', state.dp, `${state.dp.toFixed(2)}%`]].forEach(([r, v, x, s]) => { $(r).value = x; $(v).textContent = s; });
  let st, calc;
  if (state.mode === 'make') {
    const q2 = (s) => (hide ? '？' : s);
    st = [['暗くなる割合', q2(T > 0 ? `${depth.toPrecision(3)}%` : '通らない')], ['暗い時間', q2(T > 0 ? `${(T * 24).toFixed(1)} 時間` : '—')], ['恒星からの距離', `${(A * q.rs / 215).toFixed(3)} AU`], ['半径の比', `${k.toFixed(4)}`]];
    calc = hide ? 'どれくらい暗くなると思う？ 予想してから開こう。' : `半径の比 ＝ ${q.rp} ÷ (${q.rs} × 109.2) ＝ ${k.toFixed(4)}<br>暗くなる割合 ＝ ${k.toFixed(4)}² ＝ ${(k * k).toExponential(2)} ＝ ${depth.toPrecision(3)}%<br>距離 a ＝ (${q.p} ÷ 365.25)^(2/3) × ${q.rs}^(1/3) ＝ ${((A * q.rs) / 215).toFixed(4)} AU（恒星の半径の ${A.toFixed(1)} 倍）${state.b > 1 + k ? '<br>通る位置が恒星からはずれているので、暗くならない（地球から見て軌道がかたむいている）' : ''}`;
  } else {
    const per = Math.abs(state.t2 - state.t1), rp = q.rs * 109.2 * Math.sqrt(Math.max(0, state.dp / 100)), show = state.check;
    st = [['読みとった周期', `${per.toFixed(2)} 日`], ['惑星の半径', `地球の ${rp.toFixed(2)} 倍`], ['本当の周期', show ? `${q.p} 日` : '？'], ['本当の半径', show ? `地球の ${q.rp} 倍` : '？']];
    calc = `周期 ＝ ${state.t2.toFixed(2)} − ${state.t1.toFixed(2)} ＝ ${per.toFixed(2)} 日（となりあう 2 回の間）<br>惑星の半径 ＝ 恒星の半径 × √(暗くなった割合) ＝ ${q.rs} × 109.2 × √${(state.dp / 100).toFixed(4)} ＝ 地球の ${rp.toFixed(2)} 倍<br>${show ? `答え：周期のずれ ${(((per - q.p) / q.p) * 100).toFixed(1)}%、半径のずれ ${(((rp - q.rp) / q.rp) * 100).toFixed(1)}%。${q.rp < 2 ? '地球くらいの大きさ！' : q.rp < 6 ? '海王星くらいの大きさ' : '木星くらいの大きさ'}` : '<button class="btn" id="chkBtn">答え合わせ</button>'}`;
  }
  $('stats').innerHTML = st.map(([a, b]) => `<div class="stat"><span class="k">${a}</span><span class="v">${b}</span></div>`).join('');
  $('calc').innerHTML = calc;
  const cb = document.getElementById('chkBtn'); if (cb) cb.addEventListener('click', () => { state.check = true; render(); });
  redraw();
}
const anim = loop((dt) => { state.t = Math.min(SPAN, state.t + dt / 400); render(); if (state.t >= SPAN) return false; });
$('playBtn').addEventListener('click', () => { if (anim.running) { anim.stop(); return; } if (state.t >= SPAN) state.t = 0; anim.start(); });
const setMode = seg('modeSeg', (v) => { state.mode = v; state.check = false; render(); });
const setStar = seg('starSeg', (v) => { state.star = v; state.check = false; render(); });
[['rs', 'rsR'], ['rp', 'rpR'], ['p', 'pR'], ['b', 'bR'], ['nz', 'nzR'], ['t1', 't1R'], ['t2', 't2R'], ['dp', 'dpR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); render(); }));
$('tR').addEventListener('input', (e) => { anim.stop(); state.t = Number(e.target.value); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('exoplanet-transit', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    anim.stop();
    if (v.mode === 'make' || v.mode === 'find') { state.mode = v.mode; setMode(v.mode); state.check = false; }
    if (STARS[v.star]) { state.star = v.star; setStar(v.star); state.check = false; }
    ['rs', 'rp', 'p', 'b', 'nz', 't'].forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); });
    if (v.check) state.check = true;
  }
  render();
});
