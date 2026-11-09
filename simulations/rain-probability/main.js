'use strict';

/*
 * 降水確率 30% の意味（確率予報の信頼度とブライアースコア）。1 年分の「本当の雨の起こりやすさ」を作り、それに近い予報（10% きざみ）と結果を乱数で作って、予報ごとの実際の割合とブライアースコアを本当に計算する。データは架空。
 */
const { $, canvas, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const FC = { good: 'よい予報（天気のようすを見て出す）', clim: 'いつも同じ（1 年の平均）', coin: 'でたらめ', sure: 'ふるか、ふらないかだけ（0% か 100%）' };
const state = { fc: 'good', k: 1 };
const lesson = { answer: 'show' };
const cv = $('cv');
const DATA = (() => { const R = rng(2026), out = []; let w = 0; for (let d = 0; d < 365; d++) { w = 0.8 * w + 0.6 * R.normal(); const season = 0.12 * Math.sin((2 * Math.PI * (d - 120)) / 365); const q = Math.min(0.98, Math.max(0.02, 1 / (1 + Math.exp(-(w * 1.6 - 0.6 + season * 4))))); out.push({ q, rain: R() < q ? 1 : 0, coin: R() }); } return out; })();
const clim = DATA.reduce((a, d) => a + d.rain, 0) / DATA.length;
const sharpen = (p) => { if (p <= 0 || p >= 1) return p; const l = Math.log(p / (1 - p)) * state.k; return 1 / (1 + Math.exp(-l)); };
function forecast(d) { let p; if (state.fc === 'good') p = d.q; else if (state.fc === 'clim') p = clim; else if (state.fc === 'coin') p = d.coin; else p = d.q >= 0.5 ? 0.999 : 0.001; p = sharpen(p); return Math.round(p * 10) / 10; }
function stats() {
  const bins = Array.from({ length: 11 }, () => [0, 0]); let br = 0;
  DATA.forEach((d) => { const p = forecast(d); bins[Math.round(p * 10)][0]++; bins[Math.round(p * 10)][1] += d.rain; br += (p - d.rain) ** 2; });
  return { bins, br: br / DATA.length, rain: DATA.reduce((a, d) => a + d.rain, 0) };
}
function draw() {
  const { ctx, W, H } = canvas(cv), S = stats(), hide = lesson.answer !== 'show', L = 44, B = H - 36, T = 12, R = W - 12, X = (p) => L + p * (R - L), Y = (p) => B - p * (B - T);
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, B); ctx.lineTo(R, B); ctx.stroke();
  ctx.strokeStyle = '#9aa5b1'; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(1), Y(1)); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; for (let p = 0; p <= 1.001; p += 0.2) ctx.fillText(`${Math.round(p * 100)}%`, X(p), B + 3); ctx.fillText('予報の降水確率', (L + R) / 2, B + 16);
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; for (let p = 0; p <= 1.001; p += 0.2) ctx.fillText(`${Math.round(p * 100)}%`, L - 4, Y(p));
  ctx.save(); ctx.translate(10, (T + B) / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillText('実際に雨がふった割合', 0, 0); ctx.restore();
  if (hide) return;
  S.bins.forEach(([n, r], i) => { if (!n) return; const p = i / 10, o = r / n; ctx.fillStyle = COLORS.main; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(X(p), Y(o), 3 + Math.sqrt(n) * 1.2, 0, 7); ctx.fill(); ctx.globalAlpha = 1; ctx.fillStyle = COLORS.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillText(`${n}日`, X(p) + 6, Y(o) - 4); });
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', S = stats(), b3 = S.bins[3];
  $('kR').value = state.k; $('kV').textContent = state.k.toFixed(2);
  $('sB').textContent = hide ? '？' : S.br.toFixed(3); $('sR').textContent = `${S.rain} 日 ／ 365 日`;
  $('days').innerHTML = b3[0] ? `${b3[0]} 日あって、雨がふったのは ${hide ? '？' : `${b3[1]} 日（${((b3[1] / b3[0]) * 100).toFixed(0)}%）`}<br>${DATA.map((d, i) => [d, i]).filter(([d]) => forecast(d) === 0.3).slice(0, 40).map(([d]) => (hide ? '□' : d.rain ? '☔' : '☀')).join('')}` : '30% の予報を出した日はない。';
  const ref = (() => { let br = 0; DATA.forEach((d) => { br += (Math.round(clim * 10) / 10 - d.rain) ** 2; }); return br / DATA.length; })();
  $('calc').innerHTML = hide ? '予想してから開こう。' : `ブライアースコア ＝ （予報 − 結果）² の 365 日の平均 ＝ <b>${S.br.toFixed(3)}</b><br>例：30% で雨なら (0.3 − 0)² ＝ 0.09、30% で雨なら (0.3 − 1)² ＝ 0.49<br>くらべる：いつも 1 年の平均（${Math.round(clim * 100)}%）を出すと ${ref.toFixed(3)}`;
  redraw();
}
$('fcSel').innerHTML = Object.entries(FC).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
$('fcSel').addEventListener('change', (e) => { state.fc = e.target.value; render(); });
$('kR').addEventListener('input', (e) => { state.k = Number(e.target.value); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('rain-probability', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.fc) { state.fc = v.fc; $('fcSel').value = v.fc; } if (num(v.k)) state.k = num(v.k); }
  render();
});
