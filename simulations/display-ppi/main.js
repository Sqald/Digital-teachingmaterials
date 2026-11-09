'use strict';

/*
 * 画面の細かさ（ppi）と見る距離。ppi＝√(横²＋たて²)÷インチ、画素の大きさ＝25.4÷ppi（mm）、見える角度＝atan(大きさ÷距離)、粒が見えなくなる距離＝大きさ÷tan(1 分÷視力) を本当に計算する。機種の値は目安。
 */
const { $, canvas, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const PRE = [['スマホ', 6.1, 2532, 1170, 30], ['タブレット', 11, 2388, 1668, 40], ['パソコン（フル HD）', 24, 1920, 1080, 60], ['パソコン（4K）', 27, 3840, 2160, 60], ['テレビ（4K）', 55, 3840, 2160, 200], ['テレビ（フル HD）', 55, 1920, 1080, 200], ['昔のゲーム機の画面', 3, 256, 192, 30]];
const state = { s: 6.1, w: 2532, h: 1170, d: 30, a: 1 };
const lesson = { answer: 'show' };
const cv = $('cv');
function calc() { const ppi = Math.hypot(state.w, state.h) / state.s, pitch = 25.4 / ppi, arcmin = (Math.atan(pitch / (state.d * 10)) * 180 * 60) / Math.PI, lim = 1 / state.a, far = pitch / Math.tan((lim / 60) * (Math.PI / 180)) / 10; return { ppi, pitch, arcmin, lim, far }; }
function draw() {
  const { ctx, W, H } = canvas(cv), K = calc(), hide = lesson.answer !== 'show', w1 = W * 0.42;
  // 左：画素 1 つが見える大きさを、目の細かさ（1 マス）とくらべる
  const unit = Math.min(w1, H) / 8, cx = w1 / 2, cy = H / 2, px = (K.arcmin / K.lim) * unit;
  ctx.strokeStyle = '#c4ccd4'; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(cx + i * unit, cy - 3 * unit); ctx.lineTo(cx + i * unit, cy + 3 * unit); ctx.moveTo(cx - 3 * unit, cy + i * unit); ctx.lineTo(cx + 3 * unit, cy + i * unit); ctx.stroke(); }
  if (!hide) { ctx.fillStyle = 'rgba(226,112,58,0.85)'; for (let i = -6; i < 6; i++) for (let j = -6; j < 6; j++) if ((i + j) % 2 === 0 && Math.abs(i * px) < 3 * unit && Math.abs(j * px) < 3 * unit) ctx.fillRect(cx + i * px, cy + j * px, px, px); }
  ctx.fillStyle = COLORS.ink; ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('灰色の 1 マス＝目が見分けられる大きさ', cx, cy + 3 * unit + 16); ctx.fillText('オレンジ＝画素（市松もよう）', cx, cy - 3 * unit - 8);
  // 右：距離と見える角度
  const L = w1 + 50, R = W - 10, T = 14, B = H - 30, X = (d) => L + (d / 400) * (R - L), Y = (a) => B - (Math.min(4, a) / 4) * (B - T);
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, B); ctx.lineTo(R, B); ctx.stroke();
  ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; [0, 100, 200, 300, 400].forEach((d) => ctx.fillText(`${d} cm`, X(d), B + 12)); ctx.textAlign = 'right'; [0, 1, 2, 3, 4].forEach((a) => ctx.fillText(`${a}′`, L - 4, Y(a) + 3));
  ctx.strokeStyle = '#c0392b'; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(L, Y(K.lim)); ctx.lineTo(R, Y(K.lim)); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#c0392b'; ctx.textAlign = 'left'; ctx.fillText('これより上だと粒が見える', L + 4, Y(K.lim) - 4);
  if (!hide) { ctx.strokeStyle = COLORS.main; ctx.lineWidth = 2; ctx.beginPath(); for (let d = 5; d <= 400; d += 2) { const a = (Math.atan(K.pitch / (d * 10)) * 180 * 60) / Math.PI; if (d === 5) ctx.moveTo(X(d), Y(a)); else ctx.lineTo(X(d), Y(a)); } ctx.stroke(); ctx.lineWidth = 1; }
  ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(X(state.d), Y(K.arcmin), 5, 0, 7); ctx.fill();
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', K = calc();
  $('sR').value = state.s; $('sV').textContent = `${state.s} インチ`; $('dR').value = state.d; $('dV').textContent = `${state.d} cm`; $('aR').value = state.a; $('aV').textContent = state.a.toFixed(1);
  if (document.activeElement !== $('wIn')) $('wIn').value = state.w; if (document.activeElement !== $('hIn')) $('hIn').value = state.h;
  $('sP').textContent = hide ? '？' : `${K.ppi.toFixed(1)}`; $('sD').textContent = hide ? '？' : `${K.far.toFixed(1)} cm`; $('sNow').textContent = hide ? '？' : K.arcmin > K.lim ? '粒が見える' : '見えない';
  $('sNow').className = `v ${hide ? '' : K.arcmin > K.lim ? 'bad' : 'good'}`;
  $('calc').innerHTML = hide ? '予想してから開こう。' : `ppi ＝ √(${state.w}² ＋ ${state.h}²) ÷ ${state.s} ＝ ${Math.hypot(state.w, state.h).toFixed(1)} ÷ ${state.s} ＝ <b>${K.ppi.toFixed(1)}</b><br>画素 1 つの大きさ ＝ 25.4 ÷ ${K.ppi.toFixed(1)} ＝ ${K.pitch.toFixed(3)} mm<br>${state.d} cm から見た角度 ＝ ${K.arcmin.toFixed(2)} 分（視力 ${state.a.toFixed(1)} で見分けられるのは ${K.lim.toFixed(2)} 分まで）<br>見えなくなる距離 ＝ ${K.pitch.toFixed(3)} ÷ tan(${K.lim.toFixed(2)} 分) ＝ <b>${K.far.toFixed(1)} cm</b>`;
  redraw();
}
$('pre').innerHTML = PRE.map(([n], i) => `<button class="btn" data-p="${i}">${n}</button>`).join('');
$('pre').addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (!b) return; const p = PRE[Number(b.dataset.p)]; [, state.s, state.w, state.h, state.d] = p; render(); });
[['s', 'sR'], ['d', 'dR'], ['a', 'aR']].forEach(([k, r]) => $(r).addEventListener('input', (e) => { state[k] = Number(e.target.value); render(); }));
['wIn', 'hIn'].forEach((id, i) => $(id).addEventListener('change', (e) => { const v = Math.round(Number(e.target.value)); if (v > 0 && v < 20000) { if (i) state.h = v; else state.w = v; } render(); }));
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('display-ppi', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (num(v.pre) !== null) { const p = PRE[Math.max(0, Math.min(PRE.length - 1, Math.round(num(v.pre)) - 1))]; [, state.s, state.w, state.h, state.d] = p; } if (num(v.d)) state.d = num(v.d); if (num(v.a)) state.a = num(v.a); }
  render();
});
