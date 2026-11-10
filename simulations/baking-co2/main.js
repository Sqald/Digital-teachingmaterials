'use strict';

/*
 * ホットケーキがふくらむわけ（炭酸水素ナトリウムの分解）。
 *   熱分解 2NaHCO₃ → Na₂CO₃ ＋ H₂O ＋ CO₂（NaHCO₃ 84 g/mol、Na₂CO₃ 106、CO₂ 44、H₂O 18）
 *   酸との反応 NaHCO₃ ＋ H⁺ → Na⁺ ＋ H₂O ＋ CO₂（ベーキングパウダーの重曹は 25% とした）
 *   気体の体積 V ＝ nRT/P（P ＝ 1 気圧）
 * ホットケーキ：生地 150 mL（厚さ 1 cm）。生地の温度は T ＝ 鍋 − (鍋 − 20)·e^(−t/1.5 分)。
 *   熱分解の速さ k ＝ 0.5·exp(Ea/R·(1/373 − 1/T)) /分（Ea ＝ 90 kJ/mol、60℃ 以下ではほとんど進まない）
 *   ベーキングパウダーは、まぜた時点で 30% が反応（すぐ半分は抜ける）、残りは酸の反応で k は熱分解の 4 倍。
 *   生地にのこる気体は 5 割とし、生地は 95℃ をこえると固まって、それ以後の泡は外に出る。高さ ＝ 1 cm × (生地 ＋ 気体) ÷ 生地。
 * 試験管：k ＝ 1/分（1 分で 63%、5 分でほぼ全部）。気体は部屋の温度で水上置換で集める（水蒸気は考えない）。
 */
const { $, canvas, seg, loop, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const RG = 0.082057, VB = 150;
const state = { mode: 'cake', kind: 'bp', g: 4, pan: 160, m: 2, rt: 20, t: 6 };
const lesson = { answer: 'show' };
const cv = $('cv');
const kTherm = (T) => 0.5 * Math.exp((90000 / 8.314) * (1 / 373 - 1 / (T + 273.15)));
const batterT = (t) => state.pan - (state.pan - 20) * Math.exp(-t / 1.5);
function cake(tEnd = state.t) {
  const soda = state.kind === 'bp' ? state.g * 0.25 : state.kind === 'soda' ? state.g : 0, n0 = soda / 84; // NaHCO₃ mol
  let left = n0, kept = 0, made = 0, set = false; const rows = [];
  if (state.kind === 'bp') { const r = n0 * 0.3; left -= r; made += r; kept += r * 0.5; }
  const dt = 0.01;
  for (let t = 0; t <= tEnd + 1e-9; t += dt) {
    const T = batterT(t); if (T >= 95) set = true;
    const k = kTherm(T) * (state.kind === 'bp' ? 4 : 1), d = left * (1 - Math.exp(-k * dt)); left -= d;
    const co2 = state.kind === 'bp' ? d : d / 2; made += co2; if (!set) kept += co2 * 0.5;
    const gasV = kept * RG * (T + 273.15) * 1000; // mL
    if (Math.round(t / dt) % 5 === 0) rows.push([t, 1 + gasV / VB, T]);
  }
  const T = batterT(tEnd), gasV = kept * RG * (T + 273.15) * 1000, decomposed = n0 - left;
  return { rows, h: 1 + gasV / VB, gasV, made, n0, left, na2co3: state.kind === 'soda' ? (decomposed / 2) * 106 : 0, T };
}
function tube(t = state.t) {
  const n0 = state.m / 84, x = 1 - Math.exp(-t), d = n0 * x, co2 = d / 2;
  return { x, co2, vol: co2 * RG * (state.rt + 273.15) * 1000, rest: state.m - d * 84 + (d / 2) * 106, water: (d / 2) * 18, n0 };
}

function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', wide = W > 520, pw = wide ? W * 0.45 : W, ph = wide ? H : H * 0.5;
  if (state.mode === 'cake') {
    const C = cake(), cx = pw / 2, base = ph * 0.72, wd = pw * 0.75, hpx = Math.min(ph * 0.5, (C.h / 4) * ph * 0.5);
    ctx.fillStyle = '#3a3f45'; ctx.fillRect(cx - wd / 2 - 10, base, wd + 20, 10); ctx.fillRect(cx + wd / 2 + 10, base + 2, pw * 0.1, 5);
    ctx.fillStyle = `hsl(${40 - Math.min(1, state.t / 5) * 12}, ${70}%, ${78 - Math.min(1, state.t / 5) * 18}%)`;
    ctx.beginPath(); ctx.moveTo(cx - wd / 2, base); ctx.quadraticCurveTo(cx - wd / 2, base - hpx, cx - wd / 2 + 20, base - hpx); ctx.lineTo(cx + wd / 2 - 20, base - hpx); ctx.quadraticCurveTo(cx + wd / 2, base - hpx, cx + wd / 2, base); ctx.fill();
    if (C.na2co3 > 0.3) { ctx.fillStyle = 'rgba(214,180,40,0.35)'; ctx.fill(); }
    let s = 3; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, nb = Math.min(140, Math.round((C.h - 1) * 50));
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < nb; i++) { ctx.beginPath(); ctx.arc(cx - wd / 2 + 12 + rnd() * (wd - 24), base - 3 - rnd() * (hpx - 6), 1.5 + rnd() * 2.5, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#1f2933'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(hide ? '厚さ ？' : `厚さ ${C.h.toFixed(2)} cm（生地の中 ${C.T.toFixed(0)}℃）`, cx, base + 28);
    const gx = wide ? pw : 0, gy = wide ? 0 : ph;
    const ch = window.Kit.chart(ctx, { x: gx, y: gy, w: W - gx, h: H - gy }, { x: [0, 6], y: [0, Math.max(3, ...C.rows.map((r) => r[1])) * 1.1], xLabel: '分', yLabel: '厚さ（cm）', padL: 40, series: hide ? [] : [{ data: cake(6).rows.map((r) => [r[0], r[1]]), color: COLORS.warm, width: 2.4 }] });
    nowLine(ctx, ch);
  } else {
    const T = tube(), cx = pw * 0.35, y0 = ph * 0.25;
    ctx.save(); ctx.translate(cx, y0); ctx.rotate(-0.25);
    ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 2; ctx.strokeRect(-pw * 0.25, -12, pw * 0.42, 24); ctx.lineWidth = 1;
    ctx.fillStyle = '#f2f2f2'; ctx.fillRect(-pw * 0.25 + 2, -10, pw * 0.12, 20);
    ctx.fillStyle = `rgba(200,200,200,${T.x})`; ctx.fillRect(-pw * 0.25 + 2, -10, pw * 0.12 * T.x, 20);
    ctx.fillStyle = 'rgba(80,140,220,0.8)'; for (let i = 0; i < Math.round(T.x * 8); i++) { ctx.beginPath(); ctx.arc(pw * 0.1 + (i % 4) * 6, -6 + Math.floor(i / 4) * 9, 2, 0, 7); ctx.fill(); }
    ctx.restore();
    if (state.t > 0) { ctx.fillStyle = 'rgba(80,140,255,0.6)'; ctx.beginPath(); ctx.moveTo(cx - pw * 0.2, y0 + 40); ctx.lineTo(cx - pw * 0.24, y0 + 70); ctx.lineTo(cx - pw * 0.16, y0 + 70); ctx.fill(); ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ガスバーナー', cx - pw * 0.2, y0 + 84); }
    // メスシリンダー（水上置換）
    const mx = pw * 0.78, mt = ph * 0.12, mb = ph * 0.9, mw = 26, cap = Math.max(100, Math.ceil(tube(6).vol / 100) * 100 + 100), gy = mt + (mb - mt) * Math.min(1, T.vol / cap);
    ctx.fillStyle = '#cfe6fb'; ctx.fillRect(mx - mw / 2, mt, mw, mb - mt); ctx.fillStyle = '#fff'; ctx.fillRect(mx - mw / 2, mt, mw, gy - mt); ctx.strokeStyle = '#5b6672'; ctx.strokeRect(mx - mw / 2, mt, mw, mb - mt);
    ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; for (let v = 0; v <= cap; v += cap / 5) ctx.fillText(`${v}`, mx - mw / 2 - 3, mt + (mb - mt) * (v / cap) + 3);
    ctx.textAlign = 'center'; ctx.fillStyle = '#1f2933'; ctx.fillText(hide ? '？ mL' : `${T.vol.toFixed(0)} mL`, mx, mb + 14);
    ctx.strokeStyle = '#9aa5b1'; ctx.beginPath(); ctx.moveTo(cx + pw * 0.12, y0 - 30); ctx.lineTo(mx, y0 - 30); ctx.lineTo(mx, mb - 4); ctx.stroke();
    const gx = wide ? pw : 0, gyy = wide ? 0 : ph;
    const ch = window.Kit.chart(ctx, { x: gx, y: gyy, w: W - gx, h: H - gyy }, { x: [0, 6], y: [0, cap], xLabel: '分', yLabel: '集めた気体（mL）', padL: 44, series: hide ? [] : [{ data: Array.from({ length: 61 }, (_, i) => [i / 10, tube(i / 10).vol]), color: COLORS.main, width: 2.4 }] });
    nowLine(ctx, ch);
  }
}
function nowLine(ctx, ch) { ctx.strokeStyle = '#1f2933'; ctx.beginPath(); ctx.moveTo(ch.X(state.t), ch.y1); ctx.lineTo(ch.X(state.t), ch.y0); ctx.stroke(); }
const redraw = redrawer(draw);

function render() {
  document.body.dataset.mode = state.mode;
  const hide = lesson.answer !== 'show', q = (s) => (hide ? '？' : s);
  [['tR', 'tV', state.t, `${state.t.toFixed(2)} 分`], ['gR', 'gV', state.g, `${state.g} g`], ['panR', 'panV', state.pan, `${state.pan}℃`], ['mR', 'mV', state.m, `${state.m.toFixed(2)} g`], ['rtR', 'rtV', state.rt, `${state.rt}℃`]].forEach(([a, b, x, s]) => { $(a).value = x; $(b).textContent = s; });
  let st, calc;
  if (state.mode === 'cake') {
    const C = cake(), full = state.kind === 'bp' ? C.n0 : C.n0 / 2;
    st = [['厚さ', q(`${C.h.toFixed(2)} cm`)], ['できた CO₂', q(`${(C.made * 44).toFixed(2)} g`)], ['生地の泡', q(`${C.gasV.toFixed(0)} mL`)], ['のこった炭酸ナトリウム', q(state.kind === 'soda' ? `${C.na2co3.toFixed(2)} g（苦い）` : 'なし')]];
    calc = hide ? 'どれくらいふくらむと思う？ 予想してから開こう。' : state.kind === 'none' ? '気体ができないので、ふくらまない（卵の泡などでは少しふくらむ）。' : `${state.kind === 'bp' ? `ベーキングパウダー ${state.g} g の中の重曹 ＝ ${state.g} × 0.25 ＝ ${(state.g * 0.25).toFixed(2)} g` : `重曹 ${state.g} g`} ＝ ${C.n0.toFixed(4)} mol<br>全部反応すると CO₂ ${full.toFixed(4)} mol（${state.kind === 'bp' ? '酸と反応して重曹と同じ mol' : '熱分解で重曹の半分の mol'}）＝ ${(full * 44).toFixed(2)} g<br>100℃ の体積 ＝ ${full.toFixed(4)} × 0.0821 × 373 ＝ ${(full * RG * 373 * 1000).toFixed(0)} mL（20℃ なら ${(full * RG * 293 * 1000).toFixed(0)} mL）<br>生地の中に残った泡 ${C.gasV.toFixed(0)} mL → 厚さ 1 cm × (150 ＋ ${C.gasV.toFixed(0)}) ÷ 150 ＝ ${C.h.toFixed(2)} cm`;
  } else {
    const T = tube();
    st = [['分解した割合', q(`${(T.x * 100).toFixed(0)}%`)], ['出た CO₂', q(`${T.vol.toFixed(0)} mL`)], ['のこった固体', q(`${T.rest.toFixed(2)} g`)], ['できた水', q(`${T.water.toFixed(2)} g`)]];
    calc = hide ? '何 mL の気体が集まる？ 加熱後の重さは何 g？' : `重曹 ${state.m} g ＝ ${state.m} ÷ 84 ＝ ${T.n0.toFixed(4)} mol<br>全部分解すると：CO₂ ${(T.n0 / 2).toFixed(4)} mol ＝ ${((T.n0 / 2) * 44).toFixed(3)} g ＝ ${((T.n0 / 2) * RG * (state.rt + 273.15) * 1000).toFixed(0)} mL（${state.rt}℃）、炭酸ナトリウム ${state.m} × 106 ÷ 168 ＝ ${((state.m * 106) / 168).toFixed(3)} g、水 ${((T.n0 / 2) * 18).toFixed(3)} g<br>重さは ${state.m} → ${((state.m * 106) / 168).toFixed(3)} g（${(100 * 106 / 168).toFixed(1)}% になる）。石灰水に通すと白くにごる。`;
    const pm = Number($('myMass').value), pg = Number($('myGas').value), out = [];
    if ($('myMass').value && Number.isFinite(pm)) { const x = (state.m - pm) / (state.m * (1 - 106 / 168)); out.push(`重さから：分解した割合 ＝ (${state.m} − ${pm}) ÷ (${state.m} × 0.369) ＝ ${(x * 100).toFixed(0)}%`); }
    if ($('myGas').value && Number.isFinite(pg)) out.push(`気体から：計算 ${((T.n0 / 2) * RG * (state.rt + 273.15) * 1000).toFixed(0)} mL の ${((pg / ((T.n0 / 2) * RG * (state.rt + 273.15) * 1000)) * 100).toFixed(0)}%（はじめは試験管の空気も出てくる、水にとける分がある などでずれる）`);
    $('myOut').innerHTML = out.join('<br>');
  }
  $('stats').innerHTML = st.map(([k, v]) => `<div class="stat"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
  $('calc').innerHTML = calc;
  redraw();
}
const anim = loop((dt) => { state.t = Math.min(6, state.t + dt / 1500); render(); if (state.t >= 6) return false; });
$('playBtn').addEventListener('click', () => { if (anim.running) { anim.stop(); return; } if (state.t >= 6) state.t = 0; anim.start(); });
const setMode = seg('modeSeg', (v) => { state.mode = v; render(); });
const setKind = seg('kindSeg', (v) => { state.kind = v; render(); });
[['t', 'tR'], ['g', 'gR'], ['pan', 'panR'], ['m', 'mR'], ['rt', 'rtR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { if (k === 't') anim.stop(); state[k] = Number(e.target.value); render(); }));
['myMass', 'myGas'].forEach((id) => $(id).addEventListener('input', render));
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('baking-co2', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    anim.stop();
    if (v.mode === 'cake' || v.mode === 'tube') { state.mode = v.mode; setMode(v.mode); }
    if (['bp', 'soda', 'none'].includes(v.kind)) { state.kind = v.kind; setKind(v.kind); }
    ['g', 'pan', 'm', 'rt', 't'].forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); });
  }
  render();
});
