'use strict';

/*
 * 通信の速さの限界（シャノン・ハートレーの定理）。C＝B log2(1＋S/N) を本当に計算する。帯域幅を広げると雑音も比例して増える場合（信号電力一定）も選べる。MIMO は流れの数だけ単純にかける近似。
 */
const { $, canvas, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const PRE = [['電話回線（モデム）', 0.003, 35, 1], ['Bluetooth', 1, 15, 1], ['4G（LTE）', 20, 20, 2], ['Wi-Fi 6', 160, 25, 2], ['5G', 100, 20, 4]];
const state = { lb: Math.log10(20), snr: 20, m: 1, fix: false, ref: null };
const lesson = { answer: 'show' };
const cv = $('cv');
const B = () => 10 ** state.lb; // MHz
const cap = (bMHz, snrDb, m) => m * bMHz * 1e6 * Math.log2(1 + 10 ** (snrDb / 10));
const fmt = (bps) => (bps >= 1e9 ? `${(bps / 1e9).toFixed(2)} Gbps` : bps >= 1e6 ? `${(bps / 1e6).toFixed(1)} Mbps` : bps >= 1e3 ? `${(bps / 1e3).toFixed(1)} kbps` : `${bps.toFixed(0)} bps`);
const fmtB = (b) => (b >= 1 ? `${Number(b.toPrecision(3))} MHz` : `${Number((b * 1000).toPrecision(3))} kHz`);
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', w2 = W / 2 - 10;
  const panel = (x0, xs, f, xl, cur, xfmt, logY) => {
    const vals = xs.map(f), ymax = Math.max(1, ...vals) * 1.05, ymin = logY ? Math.max(1, Math.min(...vals)) : 0;
    const L = x0 + 66, R = x0 + w2 - 6, T = 22, Bt = H - 34, X = (i) => L + (i / (xs.length - 1)) * (R - L), Y = (v) => (logY ? Bt - (Math.log10(Math.max(ymin, v) / ymin) / Math.log10(ymax / ymin)) * (Bt - T) : Bt - (v / ymax) * (Bt - T));
    ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, Bt); ctx.lineTo(R, Bt); ctx.stroke();
    ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; (logY ? [ymin, Math.sqrt(ymin * ymax), ymax] : [0, ymax / 2, ymax]).forEach((v) => ctx.fillText(fmt(v), L - 3, Y(v)));
    ctx.textAlign = 'center'; ctx.textBaseline = 'top'; [0, Math.floor(xs.length / 2), xs.length - 1].forEach((i) => ctx.fillText(xfmt(xs[i]), X(i), Bt + 3)); ctx.fillText(xl, (L + R) / 2, Bt + 16);
    if (hide) return;
    ctx.strokeStyle = COLORS.main; ctx.lineWidth = 2; ctx.beginPath(); xs.forEach((x, i) => { const y = Y(vals[i]); if (i) ctx.lineTo(X(i), y); else ctx.moveTo(X(i), y); }); ctx.stroke(); ctx.lineWidth = 1;
    const ci = xs.reduce((bi, x, i) => (Math.abs(x - cur) < Math.abs(xs[bi] - cur) ? i : bi), 0); ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(X(ci), Y(vals[ci]), 5, 0, 7); ctx.fill();
  };
  const snrs = Array.from({ length: 101 }, (_, i) => -10 + i * 0.5); panel(0, snrs, (s) => cap(B(), s, state.m), 'SN 比（dB）', state.snr, (s) => `${s}`);
  const lbs = Array.from({ length: 113 }, (_, i) => -3 + i * 0.05), snrAt = (lb) => (state.fix ? state.snr - 10 * (lb - state.lb) : state.snr);
  panel(W / 2, lbs, (lb) => cap(10 ** lb, snrAt(lb), state.m), state.fix ? '帯域幅（雑音もふえる）' : '帯域幅', state.lb, (lb) => fmtB(10 ** lb), true);
  ctx.fillStyle = COLORS.ink; ctx.font = '11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText('SN 比を変えると', 66, 4); ctx.fillText('帯域幅を変えると（たても横も目もりは 10 倍ずつ）', W / 2 + 66, 4);
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', b = B(), sn = 10 ** (state.snr / 10), C = cap(b, state.snr, state.m);
  $('bR').value = state.lb; $('bV').textContent = fmtB(b); $('sR').value = state.snr; $('sV').textContent = `${state.snr} dB`; $('mR').value = state.m; $('mV').textContent = `${state.m}`; $('fixC').checked = state.fix;
  $('sC').textContent = hide ? '？' : fmt(C);
  $('calc').innerHTML = hide ? '予想してから開こう。' : `S/N ＝ 10<sup>${state.snr} ÷ 10</sup> ＝ ${Number(sn.toPrecision(4)).toLocaleString()}<br>C ＝ ${state.m > 1 ? `${state.m} × ` : ''}${(b * 1e6).toLocaleString()} Hz × log₂(1 ＋ ${Number(sn.toPrecision(4)).toLocaleString()})<br>　＝ ${state.m > 1 ? `${state.m} × ` : ''}${(b * 1e6).toLocaleString()} × ${Math.log2(1 + sn).toFixed(2)} ＝ <b>${fmt(C)}</b><br><span class="note">1 Hz あたり ${(Math.log2(1 + sn) * state.m).toFixed(2)} ビット／秒。実際の速さは、この限界より小さい。</span>`;
  redraw();
}
$('pre').innerHTML = PRE.map(([n], i) => `<button class="btn" data-p="${i}">${n}</button>`).join('');
$('pre').addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (!b) return; const p = PRE[Number(b.dataset.p)]; state.lb = Math.log10(p[1]); state.snr = p[2]; state.m = p[3]; render(); });
$('bR').addEventListener('input', (e) => { state.lb = Number(e.target.value); render(); });
$('sR').addEventListener('input', (e) => { state.snr = Number(e.target.value); render(); });
$('mR').addEventListener('input', (e) => { state.m = Math.round(Number(e.target.value)); render(); });
$('fixC').addEventListener('change', (e) => { state.fix = e.target.checked; render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('shannon-capacity', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (num(v.B)) state.lb = Math.log10(num(v.B)); if (num(v.snr) !== null) state.snr = num(v.snr); if (num(v.m)) state.m = num(v.m); if (v.fix) state.fix = v.fix === 'on'; }
  render();
});
