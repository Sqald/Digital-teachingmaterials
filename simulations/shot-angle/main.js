'use strict';

/*
 * バスケのシュートの角度。空気の抵抗・回転は考えない。ボールの中心の道すじ y ＝ h₀ ＋ x·tanθ − g·x² ÷ (2v²cos²θ)。
 *   リング（高さ 3.05 m）の中心を通る速さ v² ＝ g·d² ÷ (2cos²θ·(h₀ ＋ d·tanθ − 3.05))
 *   リングの高さで落ちてくる角度 β。ボールの中心がリングの高さを通る位置が、中心から ±(R − r ÷ sin β) の中なら入る（R ＝ 0.2286 m、r ＝ 0.12 m）。
 *   入る確率：その角度で入る速さをねらい、速さ（％）と角度（°）に正規分布のぶれがあるとして、31×31 の格子で数値積分する。
 * 100 本うつ：同じぶれを乱数で乗せて、入った本数を数える（種を決めた乱数）。リングやボードに当たって入る場合は考えない。
 */
const { $, canvas, loop, num, rng } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const G = 9.8, HOOP = 3.05, RR = 0.2286, RB = 0.12;
const state = { th: 55, v: 7.2, h0: 2.1, d: 4.2, sv: 1, sa: 1, anim: null, mc: null };
const lesson = { answer: 'show' };
const cv = $('cv');
const rad = (a) => (a * Math.PI) / 180;
function needV(th = state.th) { const c = Math.cos(rad(th)), den = 2 * c * c * (state.h0 + state.d * Math.tan(rad(th)) - HOOP); return den > 0 ? Math.sqrt((G * state.d * state.d) / den) : NaN; }
function landX(v, th = state.th) { const t = Math.tan(rad(th)), c = Math.cos(rad(th)), a = G / (2 * v * v * c * c), cc = state.h0 - HOOP, disc = t * t + 4 * a * cc; return disc < 0 ? NaN : (t + Math.sqrt(disc)) / (2 * a); }
function entry(v, th = state.th) { const x = landX(v, th), c = Math.cos(rad(th)), s = Math.tan(rad(th)) - (G * x) / (v * v * c * c); return (Math.atan(-s) * 180) / Math.PI; }
function windowOf(v, th) { const b = entry(v, th); return b > 0 ? RR - RB / Math.sin(rad(b)) : -1; }
const inHoop = (v, th = state.th) => { const x = landX(v, th), w = windowOf(v, th); return Number.isFinite(x) && w > 0 && Math.abs(x - state.d) <= w; };
function prob(th) { const v0 = needV(th); if (!Number.isFinite(v0)) return 0; let p = 0, ws = 0; const n = 15; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const zi = (i / n) * 3, zj = (j / n) * 3, w = Math.exp(-(zi * zi + zj * zj) / 2); ws += w; if (inHoop(v0 * (1 + (zi * state.sv) / 100), th + zj * state.sa)) p += w; } return p / ws; }
let curve = null, curveKey = '';
function probCurve() { const k = [state.h0, state.d, state.sv, state.sa].join(); if (k !== curveKey) { curveKey = k; curve = []; for (let th = 30; th <= 80; th += 1) curve.push([th, prob(th)]); } return curve; }
function draw() {
  const { ctx, W, H } = canvas(cv); if (W < 60 || H < 60) return;
  const hide = lesson.answer !== 'show', top = H * 0.56, span = state.d + 1.2, sc = Math.min((W - 30) / span, (top - 20) / 4.2), X = (x) => 16 + x * sc, Y = (y) => top - 6 - y * sc;
  ctx.fillStyle = '#f7efe2'; ctx.fillRect(0, 0, W, top); ctx.fillStyle = '#c99a66'; ctx.fillRect(0, Y(0), W, top - Y(0));
  ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X(-0.05), Y(0)); ctx.lineTo(X(-0.05), Y(state.h0 - 0.3)); ctx.stroke(); ctx.beginPath(); ctx.arc(X(-0.05), Y(state.h0 - 0.45), Math.max(2, 0.12 * sc), 0, 7); ctx.stroke(); ctx.lineWidth = 1;
  ctx.fillStyle = '#5b6672'; ctx.fillRect(X(state.d + RR + 0.15), Y(HOOP + 1.05), 4, 1.35 * sc); ctx.fillRect(X(state.d + RR + 0.15) + 2, Y(HOOP), 4, Y(0) - Y(HOOP));
  ctx.strokeStyle = '#e2703a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(X(state.d - RR), Y(HOOP)); ctx.lineTo(X(state.d + RR), Y(HOOP)); ctx.stroke(); ctx.lineWidth = 1;
  const c = Math.cos(rad(state.th)), t = Math.tan(rad(state.th)), yAt = (x) => state.h0 + x * t - (G * x * x) / (2 * state.v * state.v * c * c), ok = inHoop(state.v), xl = landX(state.v);
  ctx.strokeStyle = hide ? '#9aa5b1' : ok ? COLORS.second : COLORS.red; ctx.setLineDash(hide ? [4, 4] : []); ctx.lineWidth = 2; ctx.beginPath();
  for (let i = 0; i <= 200; i++) { const x = ((Number.isFinite(xl) ? xl : span) * i) / 200, y = yAt(x); if (y < -0.1) break; if (i) ctx.lineTo(X(x), Y(y)); else ctx.moveTo(X(x), Y(y)); }
  ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1;
  const A = state.anim; if (A) { ctx.fillStyle = '#e2703a'; ctx.beginPath(); ctx.arc(X(A.x), Y(yAt(A.x)), Math.max(2, RB * sc), 0, 7); ctx.fill(); }
  if (state.mc) state.mc.forEach((p) => { if (!Number.isFinite(p.x)) return; ctx.fillStyle = p.ok ? 'rgba(35,136,91,0.7)' : 'rgba(208,64,43,0.55)'; ctx.fillRect(X(p.x) - 1, Y(HOOP) - 10 - (p.i % 10) * 2.5, 2.5, 2.5); });
  // グラフ：必要な速さと入る確率
  const rows = []; for (let th = 30; th <= 80; th += 0.5) rows.push([th, needV(th)]);
  const P = probCurve(), vmax = Math.max(...rows.map((r) => r[1]).filter(Number.isFinite));
  const ch = window.Kit.chart(ctx, { x: 0, y: top, w: W, h: H - top }, { x: [30, 80], y: [0, Math.min(14, vmax * 1.05)], xLabel: '角度（°）', yLabel: '必要な速さ（m/秒）', xTicks: 5, padL: 40, series: hide ? [] : [{ data: rows.filter((r) => Number.isFinite(r[1])).map((r) => [r[0], r[1]]), color: COLORS.main, width: 2 }] });
  if (!hide) { const pm = Math.max(0.01, ...P.map((p) => p[1])); ctx.strokeStyle = COLORS.warm; ctx.lineWidth = 2; ctx.beginPath(); P.forEach(([th, p], i) => { const y = ch.y0 - (p / pm) * (ch.y0 - ch.y1) * 0.9; if (i) ctx.lineTo(ch.X(th), y); else ctx.moveTo(ch.X(th), y); }); ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = COLORS.warm; ctx.font = '11px sans-serif'; ctx.textAlign = 'right'; ctx.fillText(`入る確率（いちばん高い所 ${Math.round(pm * 100)}%）`, ch.x1 - 4, ch.y1 + 10); }
  ctx.strokeStyle = '#1f2933'; ctx.beginPath(); ctx.moveTo(ch.X(state.th), ch.y1); ctx.lineTo(ch.X(state.th), ch.y0); ctx.stroke();
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', v0 = needV(), ok = inHoop(state.v), xl = landX(state.v), be = entry(state.v), P = probCurve(), best = P.reduce((a, b) => (b[1] > a[1] ? b : a)), pNow = prob(state.th);
  let vMin = [0, Infinity]; for (let th = 30; th <= 80; th += 0.1) { const v = needV(th); if (v < vMin[1]) vMin = [th, v]; }
  [['thR', 'thV', state.th, `${state.th.toFixed(1)}°`], ['vR', 'vV', state.v, `${state.v.toFixed(2)} m/秒`], ['h0R', 'h0V', state.h0, `${state.h0.toFixed(2)} m`], ['dR', 'dV', state.d, `${state.d.toFixed(2)} m`], ['svR', 'svV', state.sv, `${state.sv.toFixed(1)}%`], ['saR', 'saV', state.sa, `${state.sa.toFixed(1)}°`]].forEach(([a, b, x, s]) => { $(a).value = x; $(b).textContent = s; });
  const mcRate = state.mc ? state.mc.filter((p) => p.ok).length : null;
  $('stats').innerHTML = [['このシュート', hide ? '？' : ok ? '入る' : Number.isFinite(xl) ? (xl < state.d ? '手前ではずれ' : '奥ではずれ') : 'とどかない'], ['入る速さ', hide ? '？' : Number.isFinite(v0) ? `${v0.toFixed(2)} m/秒` : '入らない角度'], ['この角度で入る確率', hide ? '？' : `${(pNow * 100).toFixed(0)}%`], ['100 本うって', mcRate === null ? '—' : `${mcRate} 本`]].map(([k, v], i) => `<div class="stat"><span class="k">${k}</span><span class="v ${i === 0 && !hide ? (ok ? 'good' : 'bad') : ''}">${v}</span></div>`).join('');
  $('calc').innerHTML = hide ? '何度でうつと入りやすいと思う？ 予想してから開こう。' : `入る速さ v ＝ √(9.8 × ${state.d.toFixed(2)}² ÷ (2 × cos²${state.th.toFixed(1)}° × (${state.h0.toFixed(2)} ＋ ${state.d.toFixed(2)} × tan${state.th.toFixed(1)}° − 3.05))) ＝ ${Number.isFinite(v0) ? v0.toFixed(2) : '—'} m/秒<br>今の速さでは、リングの高さを中心から ${Number.isFinite(xl) ? `${((xl - state.d) * 100).toFixed(1)} cm` : '—'} の所を ${Number.isFinite(be) ? be.toFixed(1) : '—'}° で落ちてくる。入れる窓は ±${Math.max(0, windowOf(state.v, state.th) * 100).toFixed(1)} cm（${Number.isFinite(be) && be < 31.7 ? '角度が浅すぎて、ふちに当たる' : 'ボールの半径 ÷ sin(落ちる角度) の分せまくなる'}）<br>いちばん小さい速さですむのは ${vMin[0].toFixed(1)}°、ぶれがあるとき入る確率がいちばん高いのは ${best[0]}°（${(best[1] * 100).toFixed(0)}%）`;
  redraw();
}
const anim = loop((dt) => { const A = state.anim; if (!A) return false; A.x += state.v * Math.cos(rad(state.th)) * (dt / 1000) * 0.8; const xl = landX(state.v); if (A.x >= (Number.isFinite(xl) ? xl + 0.3 : state.d + 1)) { state.anim = null; render(); return false; } redraw(); });
$('shootBtn').addEventListener('click', () => { state.anim = { x: 0 }; state.mc = null; anim.start(); render(); });
$('fitBtn').addEventListener('click', () => { const v = needV(); if (Number.isFinite(v)) state.v = Math.round(v * 100) / 100; render(); });
$('mcBtn').addEventListener('click', () => { const R = rng(42); state.mc = Array.from({ length: 100 }, (_, i) => { const v = state.v * (1 + (R.normal() * state.sv) / 100), th = state.th + R.normal() * state.sa; return { i, x: landX(v, th), ok: inHoop(v, th) }; }); render(); });
[['th', 'thR'], ['v', 'vR'], ['h0', 'h0R'], ['d', 'dR'], ['sv', 'svR'], ['sa', 'saR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.mc = null; render(); }));
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('shot-angle', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    anim.stop(); state.anim = null; state.mc = null;
    ['th', 'v', 'h0', 'd', 'sv', 'sa'].forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); });
    if (v.fit) { const nv = needV(); if (Number.isFinite(nv)) state.v = Math.round(nv * 100) / 100; }
  }
  render();
});
