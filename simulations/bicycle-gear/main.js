'use strict';

/*
 * 自転車のギア。ギア比 r ＝ 前の歯 ÷ 後ろの歯。
 *   1 回こいで進む距離 ＝ 外周 × r、速さ ＝ 距離 × 1 分にこぐ回数 ÷ 60
 *   地面をおす力（クランクが水平でペダルを真下にふんだとき）F ＝ ペダルの力 × クランク ÷ 車輪の半径 ÷ r
 *   のぼるのに必要な力 ＝ m·g·(sin θ ＋ 0.006·cos θ) ＋ ½·1.2·0.5·v²（転がりの抵抗 0.006、空気 CdA ＝ 0.5 m²）
 *   1 回転の平均の力は、ペダルの力 × 2/π（ふむ力が回転にきくのは、クランクの向きで変わる）とした目安も出す。
 * 下のグラフは、後ろのギアを 11〜34 にしたときの速さと、地面をおす力。
 */
const { $, canvas, loop, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const G = 9.8;
const state = { nf: 34, nr: 16, c: 2096, kr: 170, rpm: 60, fp: 300, sl: 0, m: 65, ang: 0 };
const lesson = { answer: 'show' };
const cv = $('cv');
function calc(nr = state.nr) {
  const r = state.nf / nr, dev = (state.c / 1000) * r, v = (dev * state.rpm) / 60, R = state.c / 1000 / (2 * Math.PI), F = (state.fp * (state.kr / 1000)) / R / r, th = Math.atan(state.sl / 100);
  const need = state.m * G * (Math.sin(th) + 0.006 * Math.cos(th)) + 0.5 * 1.2 * 0.5 * v * v;
  return { r, dev, v, F, Favg: (F * 2) / Math.PI, need, P: need * v, th };
}
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', C = calc(), top = H * 0.5;
  // 自転車（横から）
  const th = C.th, gy = top - 14, ox = W * 0.12;
  ctx.save(); ctx.translate(ox, gy); ctx.rotate(-th);
  ctx.strokeStyle = '#9aa5b1'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-ox, 0); ctx.lineTo(W * 1.2, 0); ctx.stroke(); ctx.lineWidth = 1;
  const Rw = Math.min(top * 0.32, W * 0.085), wx = Rw + 10, wy = -Rw, cx2 = wx + Rw * 2.1, rf = Math.max(8, state.nf * 0.75), rr = Math.max(4, state.nr * 0.75);
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(wx, wy, Rw, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(cx2 + Rw * 1.2, wy, Rw, 0, 7); ctx.stroke(); ctx.lineWidth = 1;
  // スポークの回転
  const wa = state.ang * (C.r); for (let k = 0; k < 6; k++) { const a = wa + (k * Math.PI) / 3; ctx.strokeStyle = '#9aa5b1'; ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + Math.cos(a) * Rw, wy + Math.sin(a) * Rw); ctx.stroke(); }
  // チェーン
  ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(wx, wy - rr); ctx.lineTo(cx2, wy + Rw * 0.1 - rf); ctx.moveTo(wx, wy + rr); ctx.lineTo(cx2, wy + Rw * 0.1 + rf); ctx.stroke(); ctx.lineWidth = 1;
  ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(wx, wy, rr, 0, 7); ctx.fill();
  ctx.fillStyle = COLORS.main; ctx.beginPath(); ctx.arc(cx2, wy + Rw * 0.1, rf, 0, 7); ctx.fill();
  const ca = state.ang, kl = Rw * 0.55; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx2 - Math.cos(ca) * kl, wy + Rw * 0.1 - Math.sin(ca) * kl); ctx.lineTo(cx2 + Math.cos(ca) * kl, wy + Rw * 0.1 + Math.sin(ca) * kl); ctx.stroke(); ctx.lineWidth = 1;
  ctx.fillStyle = '#fff'; ctx.font = '700 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(state.nf, cx2, wy + Rw * 0.1); if (rr > 9) ctx.fillText(state.nr, wx, wy);
  ctx.restore();
  ctx.fillStyle = '#1f2933'; ctx.font = '12px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  const tx = W > 520 ? W * 0.56 : 8;
  ctx.fillText(`ギア比 ${C.r.toFixed(2)}　1 回こぐと ${C.dev.toFixed(2)} m`, tx, 10); ctx.fillText(hide ? '速さ ？' : `速さ ${(C.v * 3.6).toFixed(1)} km/h`, tx, 28); if (state.sl) ctx.fillText(`坂 ${state.sl}%（${(C.th / (Math.PI / 180)).toFixed(1)}°）`, tx, 46);
  // グラフ：後ろのギアごと
  const rows = []; for (let n = 11; n <= 34; n++) rows.push([n, calc(n)]);
  const ymax = Math.max(...rows.map(([, c]) => c.F), C.need) * 1.1;
  const ch = window.Kit.chart(ctx, { x: 0, y: top, w: W, h: H - top }, { x: [10.5, 34.5], y: [0, ymax], xLabel: '後ろのギアの歯の数', yLabel: '地面をおす力（N）', xTicks: 1, xFmt: (v) => (v % 2 ? '' : `${v}`), padL: 48 });
  rows.forEach(([n, c]) => { const ok = c.F >= c.need, bw = ((ch.x1 - ch.x0) / 24) * 0.7; ctx.fillStyle = n === state.nr ? (ok ? '#23885b' : '#d0402b') : ok ? 'rgba(35,136,91,0.45)' : 'rgba(208,64,43,0.35)'; if (!hide || n === state.nr) ctx.fillRect(ch.X(n) - bw / 2, ch.Y(c.F), bw, ch.y0 - ch.Y(c.F)); });
  if (!hide) { ctx.strokeStyle = '#1f2933'; ctx.setLineDash([5, 4]); ctx.beginPath(); rows.forEach(([n, c], i) => { if (i) ctx.lineTo(ch.X(n), ch.Y(c.need)); else ctx.moveTo(ch.X(n), ch.Y(c.need)); }); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#1f2933'; ctx.font = '11px sans-serif'; ctx.textAlign = 'right'; ctx.fillText('この速さで進むのに必要な力', ch.x1 - 4, ch.Y(rows[rows.length - 1][1].need) - 10); }
}
const redraw = redrawer(draw);

function render() {
  const hide = lesson.answer !== 'show', C = calc(), q = (s) => (hide ? '？' : s), ok = C.F >= C.need;
  [['nfR', 'nfV', state.nf, `${state.nf} 枚`], ['nrR', 'nrV', state.nr, `${state.nr} 枚`], ['cR', 'cV', state.c, `${state.c} mm`], ['krR', 'krV', state.kr, `${state.kr} mm`], ['rpmR', 'rpmV', state.rpm, `${state.rpm} 回`], ['fpR', 'fpV', state.fp, `${state.fp} N`], ['slR', 'slV', state.sl, `${state.sl}%`], ['mR', 'mV', state.m, `${state.m} kg`]].forEach(([a, b, x, s]) => { $(a).value = x; $(b).textContent = s; });
  $('stats').innerHTML = [['速さ', q(`${(C.v * 3.6).toFixed(1)} km/h`)], ['地面をおす力', q(`${C.F.toFixed(0)} N`)], ['必要な力', q(`${C.need.toFixed(0)} N`)], ['力は足りる？', q(ok ? (state.sl ? '足りる（のぼれる）' : '足りる') : (state.sl ? '足りない（のぼれない）' : '足りない'))]].map(([k, v], i) => `<div class="stat"><span class="k">${k}</span><span class="v ${i === 3 && !hide ? (ok ? 'good' : 'bad') : ''}">${v}</span></div>`).join('');
  const Rw = state.c / 1000 / (2 * Math.PI);
  $('calc').innerHTML = hide ? '軽いギア・重いギア、どちらが坂をのぼりやすい？ 速さは？' : `ギア比 ＝ ${state.nf} ÷ ${state.nr} ＝ ${C.r.toFixed(3)}、1 回こぐと ${(state.c / 1000).toFixed(3)} × ${C.r.toFixed(3)} ＝ ${C.dev.toFixed(2)} m<br>速さ ＝ ${C.dev.toFixed(2)} × ${state.rpm} ÷ 60 ＝ ${C.v.toFixed(2)} m/秒 ＝ ${(C.v * 3.6).toFixed(1)} km/h<br>地面をおす力 ＝ ${state.fp} × ${(state.kr / 1000).toFixed(3)} ÷ ${Rw.toFixed(3)} ÷ ${C.r.toFixed(3)} ＝ ${C.F.toFixed(0)} N（1 回転の平均なら約 ${C.Favg.toFixed(0)} N）<br>必要な力 ＝ ${state.m} × 9.8 × (sin ${(C.th * 180 / Math.PI).toFixed(1)}° ＋ 0.006) ＋ 空気の抵抗 ＝ ${C.need.toFixed(0)} N、そのとき出す仕事率 ${C.P.toFixed(0)} W`;
  redraw();
}
const anim = loop((dt) => { state.ang += (dt / 1000) * (state.rpm / 60) * 2 * Math.PI * 0.5; redraw(); });
$('playBtn').addEventListener('click', () => { if (anim.running) { anim.stop(); $('playBtn').textContent = '▶ こぐ'; } else { anim.start(); $('playBtn').textContent = '■ 止める'; } });
[['nf', 'nfR'], ['nr', 'nrR'], ['c', 'cR'], ['kr', 'krR'], ['rpm', 'rpmR'], ['fp', 'fpR'], ['sl', 'slR'], ['m', 'mR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); render(); }));
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('bicycle-gear', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) ['nf', 'nr', 'c', 'kr', 'rpm', 'fp', 'sl', 'm'].forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); });
  render();
});
