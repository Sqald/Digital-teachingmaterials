'use strict';

/*
 * クレーターの大きさ。
 * 天体の衝突（Collins, Melosh & Marcus 2005 の式、重力が支配する場合）：
 *   一時的なクレーター D_tc ＝ 1.161 × (ρ_i/ρ_t)^(1/3) × L^0.78 × v^0.44 × g^(−0.22) × sin^(1/3)θ（m、地面の密度 ρ_t ＝ 2500 kg/m³）
 *   単純クレーター：直径 ＝ 1.25 D_tc、深さ ≒ 直径 ÷ 5。複雑クレーター（1.25 D_tc が境目 D_c をこえる）：直径 ＝ 1.17 D_tc^1.13 ÷ D_c^0.13（km）、深さ ＝ 0.294 D^0.301 km（地球）
 *   境目 D_c は地球 3.2 km、月 18 km、火星 7 km（重力に反比例する目安）。エネルギー ½mv²、TNT 1 t ＝ 4.184×10⁹ J。
 * 実験（Uehara ら 2003、砂に玉を落とす）：D ＝ 0.90 × (ρ_b/(μ²ρ_g))^(1/4) × d^(3/4) × H^(1/4)（μ ＝ 0.6、砂のかさ密度 1.5 g/cm³）
 *   生徒のデータは log(直径) と log(エネルギー mgH) に直線を当てはめ、傾き（何乗に比例するか）を求める。
 */
const { $, canvas, seg, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const BODY = { earth: ['地球', 9.81, 3200], moon: ['月', 1.62, 18000], mars: ['火星', 3.71, 7000] };
const PRE = { barringer: { lL: Math.log10(50), v: 12.8, th: 45, rho: 7800, body: 'earth', real: 'バリンジャー・クレーター（アメリカ）直径 1.2 km' }, chicxulub: { lL: 4, v: 20, th: 60, rho: 3000, body: 'earth', real: 'チクシュルーブ・クレーター（メキシコ、恐竜の絶滅）直径 約 180 km' }, tycho: { lL: Math.log10(6000), v: 17, th: 45, rho: 3000, body: 'moon', real: '月のティコ・クレーター 直径 約 85 km' } };
const state = { mode: 'space', lL: Math.log10(50), v: 12.8, th: 45, rho: 7800, body: 'earth', db: 1.6, rb: 2.5, h: 50, pre: 'barringer' };
const lesson = { answer: 'show' };
const cv = $('cv');
function crater() {
  const L = 10 ** state.lL, v = state.v * 1000, [, g, Dc] = BODY[state.body], m = state.rho * (Math.PI / 6) * L ** 3, E = 0.5 * m * v * v;
  const Dtc = 1.161 * Math.cbrt(state.rho / 2500) * L ** 0.78 * v ** 0.44 * g ** -0.22 * Math.cbrt(Math.sin((state.th * Math.PI) / 180));
  let D, d, complex = false;
  if (1.25 * Dtc <= Dc) { D = 1.25 * Dtc; d = D / 5; } else { complex = true; D = 1000 * (1.17 * (Dtc / 1000) ** 1.13) / (Dc / 1000) ** 0.13; d = 1000 * 0.294 * (D / 1000) ** 0.301 * (9.81 / g) ** 0.3; }
  return { L, m, E, Dtc, D, d, complex, mt: E / 4.184e15 };
}
const lab = (H) => 0.9 * Math.pow((state.rb * 1000) / (0.36 * 1500), 0.25) * Math.pow(state.db / 100, 0.75) * Math.pow(H / 100, 0.25) * 100; // cm
const parse = () => $('dIn').value.split('\n').map((l) => l.trim().split(/[\s,、]+/).map(Number)).filter((p) => p.length >= 2 && p.every((x) => Number.isFinite(x) && x > 0));
function fit(D) { const ballM = state.rb * (Math.PI / 6) * state.db ** 3 / 1000, P = D.map(([h, d]) => [Math.log10(ballM * 9.8 * h / 100), Math.log10(d)]); if (P.length < 2) return null; const n = P.length, mx = P.reduce((a, p) => a + p[0], 0) / n, my = P.reduce((a, p) => a + p[1], 0) / n, sxx = P.reduce((a, p) => a + (p[0] - mx) ** 2, 0); if (!sxx) return null; const k = P.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / sxx; return { k, b: my - k * mx, ballM }; }
const fmtLen = (m) => (m >= 1000 ? `${(m / 1000).toPrecision(3)} km` : `${m.toPrecision(3)} m`);

function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show';
  if (state.mode === 'space') {
    const C = crater(), span = C.D * 1.6, sc = (W - 40) / span, gy = H * 0.42, cx = W / 2, depthPx = Math.min(H * 0.5, C.d * sc * 3), vex = depthPx / (C.d * sc || 1);
    ctx.fillStyle = '#0b1026'; ctx.fillRect(0, 0, W, gy); ctx.fillStyle = '#a58a64'; ctx.fillRect(0, gy, W, H - gy);
    if (!hide) {
      const R = (C.D / 2) * sc; ctx.fillStyle = '#0b1026'; ctx.beginPath(); ctx.moveTo(cx - R * 1.15, gy);
      for (let i = 0; i <= 60; i++) { const u = -1 + (2 * i) / 60, rim = (1 - u * u); let y = gy - (Math.abs(u) > 0.85 ? 0 : 0) + depthPx * (C.complex ? Math.min(1, (1 - u * u) * 1.6) - (Math.abs(u) < 0.15 ? 0.35 * (1 - Math.abs(u) / 0.15) : 0) : rim); ctx.lineTo(cx + u * R, y); }
      ctx.lineTo(cx + R * 1.15, gy); ctx.fill();
      ctx.fillStyle = '#8b7354'; [[-1, 1], [1, 1]].forEach(([s]) => { ctx.beginPath(); ctx.moveTo(cx + s * R * 0.95, gy); ctx.lineTo(cx + s * R * 1.0, gy - depthPx * 0.12); ctx.lineTo(cx + s * R * 1.25, gy); ctx.fill(); });
      ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.moveTo(cx - R, gy - depthPx * 0.2); ctx.lineTo(cx + R, gy - depthPx * 0.2); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(`直径 ${fmtLen(C.D)}`, cx, gy - depthPx * 0.2 - 6);
    }
    const lp = Math.max(2, (C.L / 2) * sc); ctx.fillStyle = '#c9b18a'; ctx.beginPath(); ctx.arc(cx - W * 0.3, gy * 0.45, lp, 0, 7); ctx.fill(); ctx.fillStyle = '#e6ecf5'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(`ぶつかる天体 ${fmtLen(C.L)}（同じ縮尺）`, cx - W * 0.3, gy * 0.45 + lp + 14);
    // ものさし
    const nice = [1, 2, 5]; let unit = 1; for (let e = -1; e < 8; e++) for (const k of nice) { const u = k * 10 ** e; if (u * sc < W * 0.3) unit = u; }
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(20, H - 18); ctx.lineTo(20 + unit * sc, H - 18); ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = '#1f2933'; ctx.textAlign = 'left'; ctx.fillText(fmtLen(unit), 22, H - 22);
    ctx.fillStyle = '#e6ecf5'; ctx.textAlign = 'right'; ctx.fillText(`深さは ${vex.toFixed(1)} 倍に強調`, W - 8, 14);
  } else {
    const D = parse(), F = fit(D), ballM = state.rb * (Math.PI / 6) * state.db ** 3 / 1000, Es = D.map(([h]) => ballM * 9.8 * h / 100), sim = [10, 20, 50, 100, 200].map((h) => [ballM * 9.8 * h / 100, lab(h)]);
    const xs = [...Es, ...sim.map((s) => s[0])], ys = [...D.map((d) => d[1]), ...sim.map((s) => s[1])];
    const ch = window.Kit.chart(ctx, { x: 0, y: 0, w: W, h: H }, { x: [Math.log10(Math.min(...xs)) - 0.2, Math.log10(Math.max(...xs)) + 0.2], y: [Math.log10(Math.min(...ys)) - 0.15, Math.log10(Math.max(...ys)) + 0.15], xLabel: 'エネルギー mgH（J）', yLabel: 'クレーターの直径（cm）', padL: 46, xFmt: (v) => Number((10 ** v).toPrecision(2)).toString(), yFmt: (v) => Number((10 ** v).toPrecision(2)).toString(), series: [...(hide ? [] : [{ data: sim.map(([e, d]) => [Math.log10(e), Math.log10(d)]), color: '#9aa5b1', width: 1.5, dash: [5, 4] }]), ...(F && !hide ? [{ data: [Math.min(...Es), Math.max(...Es)].map((e) => [Math.log10(e), F.b + F.k * Math.log10(e)]), color: COLORS.red, width: 2 }] : []), { data: D.map(([, d], i) => [Math.log10(Es[i]), Math.log10(d)]), color: '#1f2933', noLine: true, dots: 4 }] });
    ctx.fillStyle = COLORS.main; ctx.beginPath(); ctx.arc(ch.X(Math.log10(ballM * 9.8 * state.h / 100)), ch.Y(Math.log10(lab(state.h))), 6, 0, 7); ctx.fill();
  }
}
const redraw = redrawer(draw);

function render() {
  document.body.dataset.mode = state.mode;
  const hide = lesson.answer !== 'show', q = (s) => (hide ? '？' : s);
  [['lR', 'lV', state.lL, fmtLen(10 ** state.lL)], ['vR', 'vV', state.v, `${state.v} km/秒`], ['thR', 'thV', state.th, `${state.th}°`], ['dbR', 'dbV', state.db, `${state.db} cm`], ['rbR', 'rbV', state.rb, `${state.rb} g/cm³`], ['hR', 'hV', state.h, `${state.h} cm`]].forEach(([a, b, x, s]) => { $(a).value = x; $(b).textContent = s; });
  let st, calc;
  if (state.mode === 'space') {
    const C = crater(), [bn, g] = BODY[state.body], hiro = C.E / (15e3 * 4.184e9);
    st = [['クレーターの直径', q(fmtLen(C.D))], ['深さ', q(fmtLen(C.d))], ['エネルギー', `${C.mt >= 1 ? `${Number(C.mt.toPrecision(3)).toLocaleString('ja-JP')} メガトン` : `${Number((C.mt * 1000).toPrecision(3))} キロトン`}（TNT）`], ['天体の何倍', q(`${(C.D / C.L).toFixed(1)} 倍`)]];
    calc = hide ? 'どれくらいの大きさのクレーターができると思う？' : `重さ ＝ ${state.rho} × π/6 × ${C.L.toPrecision(3)}³ ＝ ${C.m.toPrecision(3)} kg、エネルギー ＝ ½ × ${C.m.toPrecision(3)} × ${(state.v * 1000).toFixed(0)}² ＝ ${C.E.toPrecision(3)} J（広島の原爆の約 ${Number(hiro.toPrecision(3)).toLocaleString('ja-JP')} 倍）<br>一時的なクレーター ＝ 1.161 × (${state.rho}/2500)^(1/3) × ${C.L.toPrecision(3)}^0.78 × ${(state.v * 1000).toFixed(0)}^0.44 × ${g}^(−0.22) × sin${state.th}°^(1/3) ＝ ${fmtLen(C.Dtc)}<br>${C.complex ? `大きいので複雑クレーター（中央丘）：直径 ${fmtLen(C.D)}` : `単純クレーター：直径 ＝ 1.25 × ${fmtLen(C.Dtc)} ＝ ${fmtLen(C.D)}`}（${bn}）${PRE[state.pre] ? `<br>本物：${PRE[state.pre].real}` : ''}`;
  } else {
    const D = parse(), F = fit(D), ballM = state.rb * (Math.PI / 6) * state.db ** 3 / 1000, E = ballM * 9.8 * state.h / 100;
    st = [['玉の重さ', `${(ballM * 1000).toFixed(1)} g`], ['エネルギー', `${E.toPrecision(3)} J`], ['計算の直径', q(`${lab(state.h).toFixed(1)} cm`)], ['データの傾き', F ? q(F.k.toFixed(2)) : '—']];
    calc = `エネルギー ＝ mgH ＝ ${ballM.toFixed(4)} × 9.8 × ${(state.h / 100).toFixed(2)} ＝ ${E.toPrecision(3)} J${hide ? '<br>高さを 16 倍にすると、直径は何倍になる？' : `<br>計算（Uehara らの式）：直径 ≒ ${lab(state.h).toFixed(1)} cm。高さを 16 倍にすると直径は 16^(1/4) ＝ 2 倍<br>${F ? `自分のデータ：直径 ∝ エネルギー^${F.k.toFixed(2)}（1/4 ＝ 0.25 に近い？）` : '2 つ以上の高さで落として、データを入れよう。'}`}`;
  }
  $('stats').innerHTML = st.map(([k, v]) => `<div class="stat"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
  $('calc').innerHTML = calc;
  redraw();
}
const setMode = seg('modeSeg', (v) => { state.mode = v; render(); });
const setRho = seg('rhoSeg', (v) => { state.rho = Number(v); state.pre = ''; setPre(''); render(); });
const setBody = seg('bodySeg', (v) => { state.body = v; state.pre = ''; setPre(''); render(); });
function applyPre(k) { const p = PRE[k]; if (!p) return; Object.assign(state, { lL: p.lL, v: p.v, th: p.th, rho: p.rho, body: p.body, pre: k }); setRho(String(p.rho)); setBody(p.body); setPre(k); }
const setPre = seg('preSeg', (v) => { applyPre(v); render(); });
[['lL', 'lR'], ['v', 'vR'], ['th', 'thR'], ['db', 'dbR'], ['rb', 'rbR'], ['h', 'hR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); if (['lL', 'v', 'th'].includes(k)) { state.pre = ''; setPre(''); } render(); }));
$('dIn').addEventListener('input', render);
$('dIn').value = '10 3.0\n25 3.7\n50 4.5\n100 5.2\n150 5.9';
applyPre('barringer');
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('crater-impact', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (v.mode === 'space' || v.mode === 'lab') { state.mode = v.mode; setMode(v.mode); }
    if (PRE[v.pre]) applyPre(v.pre);
    if (BODY[v.body]) { state.body = v.body; setBody(v.body); }
    if (num(v.L) !== null) state.lL = Math.log10(Math.max(1, num(v.L)));
    if (num(v.v) !== null) state.v = num(v.v);
    if (num(v.h) !== null) state.h = num(v.h);
  }
  render();
});
