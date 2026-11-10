'use strict';

/*
 * 抗生物質と耐性菌。3 種類の菌（よく効く・少し強い・耐性）の数を微分方程式で計算する（0.02 時間きざみ）。
 *   ふえる：g·N·(1 − 全体 ÷ K)（g ＝ 0.4/時、K ＝ 10¹⁰）
 *   薬でへる：kmax·N·x² ÷ (1 + x²)、x ＝ 薬の濃さ ÷ その菌の「ふえなくなる濃さ（MIC）」。MIC は 1・4・32
 *   免疫でへる：0.5·免疫の強さ·N ÷ (1 + 全体 ÷ 10⁴)（菌が少ないときだけよく効く）
 *   変異：ふえた分の μ がひとつ強い菌になる
 * 薬は 1 日 2 回（12 時間ごと）、半減期 4 時間。全体が 10⁷ をこえると症状が出て、薬を飲み始める。1 個より少なくなった種類は 0 にする。
 * 係数は教材用に決めた例で、実際の菌や薬の値ではない。
 */
const { $, canvas, loop, num, big, rng } = window.Kit;
const { redrawer } = window.Plot;
const COL = ['#1f7ad1', '#e2703a', '#c0392b'], NAME = ['よく効く菌', '少し強い菌', '耐性菌'], MIC = [1, 4, 32];
const SYMP = 1e7, HORIZON = 28;
const state = { days: 7, dose: 8, stop: false, re: false, imm: 1, mu: 6, day: 28 };
const lesson = { answer: 'show' };
const cv = $('cv');
let res = null;

function simulate() {
  const g = 0.4, K = 1e10, kmax = 1.0, a = 0.5 * state.imm, Ks = 1e4, ke = Math.LN2 / 4, dt = 0.02, mu = state.mu > 0 ? 10 ** (state.mu - 12) : 0;
  let N = [1e6, 1e3, 0], C = 0, start = null, stop = null, nextDose = 0, stopBetter = state.stop, courses = [];
  const rec = [];
  for (let step = 0; step <= (HORIZON * 24) / dt; step++) {
    const t = step * dt, day = t / 24, tot = N[0] + N[1] + N[2];
    if (start === null && tot > SYMP && day >= 1) { start = day; nextDose = t; }
    else if (state.re && start !== null && stop !== null && courses.length === 1 && tot > SYMP && day > stop + 1) { start = day; stop = null; nextDose = t; stopBetter = false; }
    const on = start !== null && stop === null;
    if (on && t >= nextDose - 1e-9) { C += state.dose; nextDose += 12; }
    if (on && (day - start >= state.days - 1e-9 || (stopBetter && day - start > 1 && tot < SYMP))) { stop = day; courses.push([start, stop]); }
    if (step % 60 === 0) rec.push({ day, N: N.slice(), C, on });
    C *= Math.exp(-ke * dt);
    const grow = g * (1 - tot / K);
    const d = N.map((n, i) => { const x = (C / MIC[i]) ** 2; return n * grow - n * kmax * (x / (1 + x)) - (a * n) / (1 + tot / Ks); });
    const m0 = mu * Math.max(0, N[0] * grow), m1 = mu * Math.max(0, N[1] * grow);
    d[0] -= m0; d[1] += m0 - m1; d[2] += m1;
    N = N.map((n, i) => { const v = n + d[i] * dt; return v < 0.5 ? 0 : v; });
  }
  if (start !== null && stop === null) courses.push([start, HORIZON]);
  return { rec, courses };
}
const at = (day) => res.rec[Math.max(0, Math.min(res.rec.length - 1, Math.round((day / HORIZON) * (res.rec.length - 1))))];
const firstStop = () => (res.courses[0] ? res.courses[0][1] : HORIZON);

function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', wide = W > 520, gw = wide ? W * 0.66 : W, gh = wide ? H : H * 0.62;
  const L = 50, R = gw - 10, T = 18, B = gh - 46, X = (d) => L + (d / HORIZON) * (R - L), Y = (n) => B - (Math.log10(Math.max(n, 1)) / 10.5) * (B - T);
  const lim = hide ? firstStop() : HORIZON;
  ctx.font = '11px sans-serif'; ctx.fillStyle = '#5b6672'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  for (let e = 0; e <= 10; e += 2) { ctx.strokeStyle = '#e6e9ed'; ctx.beginPath(); ctx.moveTo(L, Y(10 ** e)); ctx.lineTo(R, Y(10 ** e)); ctx.stroke(); ctx.fillText(e === 0 ? '1' : `10^${e}`, L - 4, Y(10 ** e)); }
  ctx.textAlign = 'center'; ctx.textBaseline = 'top'; for (let d = 0; d <= HORIZON; d += 7) ctx.fillText(`${d} 日`, X(d), B + 26);
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, B); ctx.lineTo(R, B); ctx.stroke();
  ctx.strokeStyle = '#8e44ad'; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(L, Y(SYMP)); ctx.lineTo(R, Y(SYMP)); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#8e44ad'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillText('これより多いと症状が出る', L + 4, Y(SYMP) - 2);
  // 薬の帯
  const cm = Math.max(...res.rec.map((r) => r.C), 1);
  res.rec.forEach((r, i) => { if (r.C < cm * 0.03 || r.day > lim) return; ctx.fillStyle = `rgba(35,136,91,${Math.min(1, 0.15 + (r.C / cm) * 0.85)})`; ctx.fillRect(X(r.day), B + 6, Math.max(1, X(res.rec[1].day) - X(0)) + 0.5, 12); });
  ctx.fillStyle = '#23885b'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText('薬', L - 4, B + 12);
  ctx.save(); ctx.beginPath(); ctx.rect(L, T - 4, X(lim) - L, B - T + 8); ctx.clip();
  [0, 1, 2].forEach((k) => { ctx.strokeStyle = COL[k]; ctx.lineWidth = 2.2; ctx.beginPath(); let pen = false; res.rec.forEach((r) => { if (r.N[k] < 1) { pen = false; return; } if (pen) ctx.lineTo(X(r.day), Y(r.N[k])); else ctx.moveTo(X(r.day), Y(r.N[k])); pen = true; }); ctx.stroke(); });
  ctx.restore(); ctx.lineWidth = 1;
  if (hide && lim < HORIZON) { ctx.fillStyle = 'rgba(240,242,245,0.9)'; ctx.fillRect(X(lim) + 1, T - 4, R - X(lim), B - T + 24); ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '700 13px sans-serif'; ctx.fillText('薬をやめたあとは？', (X(lim) + R) / 2, (T + B) / 2); }
  ctx.strokeStyle = '#1f2933'; ctx.beginPath(); ctx.moveTo(X(state.day), T - 4); ctx.lineTo(X(state.day), B); ctx.stroke();
  // 体の中のようす
  const r = at(state.day), tot = r.N[0] + r.N[1] + r.N[2], cx = wide ? gw + (W - gw) / 2 : W / 2, cy = wide ? H / 2 : gh + (H - gh) / 2, rad = Math.max(10, Math.min(wide ? (W - gw) / 2 - 10 : W / 2 - 10, wide ? H / 2 - 30 : (H - gh) / 2 - 14));
  ctx.fillStyle = '#fdf1ec'; ctx.strokeStyle = '#e7b9a6'; ctx.beginPath(); ctx.arc(cx, cy, rad, 0, 7); ctx.fill(); ctx.stroke();
  const showDish = !(hide && state.day > lim);
  if (showDish) {
    const n = tot < 1 ? 0 : Math.min(260, Math.round(24 * Math.log10(tot + 1))), R0 = rng(7), cut = [r.N[0] / tot, (r.N[0] + r.N[1]) / tot];
    for (let i = 0; i < n; i++) { const ang = R0() * 6.283, rr = Math.sqrt(R0()) * (rad - 6), u = (i + 0.5) / n; ctx.fillStyle = COL[u < cut[0] ? 0 : u < cut[1] ? 1 : 2]; ctx.beginPath(); ctx.ellipse(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr, 4, 2.4, ang, 0, 7); ctx.fill(); }
  }
  ctx.fillStyle = '#1f2933'; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(`${state.day.toFixed(1)} 日目の体の中（イメージ）`, cx, Math.max(2, cy - rad - 16));
  if (showDish && tot < 1) { ctx.textBaseline = 'middle'; ctx.fillText('菌はいない', cx, cy); }
  if (!showDish) { ctx.textBaseline = 'middle'; ctx.fillText('？', cx, cy); }
}
const redraw = redrawer(draw);

function outcome() {
  const last = res.rec[res.rec.length - 1].N, tot = last[0] + last[1] + last[2];
  if (!res.courses.length) return ['症状が出なかった', ''];
  if (tot < 1) return ['治った', 'good'];
  const k = last.indexOf(Math.max(...last));
  return [tot > SYMP ? `ぶり返した（${NAME[k]}が多い）` : `まだ残っている（${NAME[k]}）`, 'bad'];
}
const pc = (v) => (v >= 10 ? v.toFixed(0) : v >= 1 ? v.toFixed(1) : v.toPrecision(2));
function render() {
  const hide = lesson.answer !== 'show', mu = state.mu > 0 ? 10 ** (state.mu - 12) : 0;
  [['daysR', 'daysV', state.days, `${state.days} 日`], ['doseR', 'doseV', state.dose, `${state.dose} 倍`], ['immR', 'immV', state.imm, state.imm === 0 ? 'なし' : `${state.imm.toFixed(2)}`], ['muR', 'muV', state.mu, mu ? `${big(1 / mu)} 回に 1 回` : 'なし'], ['dayR', 'dayV', state.day, `${state.day.toFixed(1)} 日目`]].forEach(([r, v, x, s]) => { $(r).value = x; $(v).textContent = s; });
  $('stopBtn').setAttribute('aria-pressed', String(state.stop)); $('reBtn').setAttribute('aria-pressed', String(state.re));
  const r = at(state.day), tot = r.N.reduce((a, b) => a + b, 0), [oc, cls] = outcome(), hid = hide && state.day > firstStop();
  const cs = res.courses.map(([s, e], i) => `${i + 1} 回目：${s.toFixed(1)} 日目から ${e.toFixed(1)} 日目まで（${(e - s).toFixed(1)} 日）`).join('<br>');
  $('stats').innerHTML = [['28 日目', hide ? '？' : oc, hide ? '' : cls], ['見ている日の菌の数', hid ? '？' : tot < 1 ? '0' : big(tot)], ['耐性菌のわりあい', hid ? '？' : tot < 1 ? '—' : `${pc((r.N[2] / tot) * 100)}%`], ['少し強い菌のわりあい', hid ? '？' : tot < 1 ? '—' : `${pc((r.N[1] / tot) * 100)}%`]].map(([k, v, c]) => `<div class="stat"><span class="k">${k}</span><span class="v ${c || ''}">${v}</span></div>`).join('');
  const x = (i) => { const q = (state.dose / MIC[i]) ** 2; return (q / (1 + q)).toFixed(2); };
  $('calc').innerHTML = `${cs || 'まだ薬を飲んでいない'}<br>飲んだ直後の、薬でへる速さ（最大を 1 として）：よく効く菌 ${x(0)}・少し強い菌 ${x(1)}・耐性菌 ${x(2)}<br>菌がふえる速さは 0.4（1 時間に約 1.5 倍）、薬でへる速さは最大 1.0。へる速さ × 1.0 が 0.4 より小さい菌は、薬を飲んでもふえる。${hide ? '<br>薬をやめたあと、菌はどうなると思う？' : ''}`;
  redraw();
}
function rerun() { res = simulate(); render(); }
const anim = loop((dt) => { state.day = Math.min(HORIZON, state.day + dt / 400); render(); if (state.day >= HORIZON) return false; });
$('playBtn').addEventListener('click', () => { if (anim.running) { anim.stop(); return; } if (state.day >= HORIZON) state.day = 0; anim.start(); });
$('dayR').addEventListener('input', (e) => { anim.stop(); state.day = Number(e.target.value); render(); });
[['days', 'daysR'], ['dose', 'doseR'], ['imm', 'immR'], ['mu', 'muR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); rerun(); }));
$('stopBtn').addEventListener('click', () => { state.stop = !state.stop; rerun(); });
$('reBtn').addEventListener('click', () => { state.re = !state.re; rerun(); });
new ResizeObserver(redraw).observe(cv);
rerun();
window.Steps.init('antibiotic-resistance', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    anim.stop();
    ['days', 'dose', 'imm', 'mu', 'day'].forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); });
    if (v.stop === 'on' || v.stop === 'off') state.stop = v.stop === 'on';
    if (v.re === 'on' || v.re === 'off') state.re = v.re === 'on';
    res = simulate();
  }
  render();
});
