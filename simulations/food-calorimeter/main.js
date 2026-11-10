'use strict';

/*
 * 食べ物のカロリーをはかる。燃えた食べ物のエネルギー（食品成分表の値 kcal/g の目安）のうち、「水に伝わる割合」だけが缶の水に入るとする。
 *   水が受け取った熱 Q ＝ 4.18 × 水の重さ × 上がった温度（J）、1 kcal ＝ 4.184 kJ
 *   燃える速さは、はじめの 60 秒ほどで燃えきるように（ピーナッツはゆっくり）決めた。燃えきらずに残る割合も食べ物ごとの目安。
 * 生徒の結果：(4.18 × 水 × 温度差) ÷ 燃えた重さ で kcal/g を出し、表示の値との比（水に伝わった割合）を求める。
 */
const { $, canvas, seg, loop, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const FOOD = { peanut: ['ピーナッツ', 5.9, 90, 0.08, '#c8915a'], chip: ['ポテトチップス', 5.4, 40, 0.1, '#e8c25a'], marsh: ['マシュマロ', 3.2, 50, 0.25, '#f4efe8'], crouton: ['クルトン', 4.5, 60, 0.12, '#d9a45a'] };
const state = { food: 'peanut', m: 0.8, w: 100, eff: 0.25, t: 0, run: false, T0: 20 };
const lesson = { answer: 'show' };
const cv = $('cv');
function burnt(t) { const [, , dur, rest] = FOOD[state.food], f = Math.min(1, t / dur); return state.m * (1 - rest) * (1 - (1 - f) ** 2); } // 燃えた重さ
function temp(t) { const kcal = FOOD[state.food][1], q = burnt(t) * kcal * 4184 * state.eff; return state.T0 + q / (4.18 * state.w); }
function draw() {
  const { ctx, W, H } = canvas(cv); if (W < 60) return;
  const hide = lesson.answer !== 'show', wide = W > 520, pw = wide ? W * 0.42 : W, ph = wide ? H : H * 0.5, cx = pw / 2, [, , dur, rest, col] = FOOD[state.food];
  // スタンドと缶
  const canW = Math.min(90, pw * 0.4), canH = Math.min(ph * 0.36, 110), canY = ph * 0.12, waterH = canH * Math.min(1, state.w / 200) * 0.9;
  ctx.fillStyle = '#d5dae1'; ctx.fillRect(cx - canW / 2, canY, canW, canH); ctx.fillStyle = '#6fb0e6'; ctx.fillRect(cx - canW / 2 + 3, canY + canH - waterH, canW - 6, waterH - 3);
  ctx.strokeStyle = '#5b6672'; ctx.strokeRect(cx - canW / 2, canY, canW, canH);
  ctx.fillStyle = '#d0402b'; const T = temp(state.t), th = Math.min(1, (T - 0) / 100); ctx.fillRect(cx + canW / 4, canY - 20, 4, canH * 0.9); ctx.fillStyle = '#fff'; ctx.fillRect(cx + canW / 4, canY - 20, 4, canH * 0.9 * (1 - th));
  ctx.fillStyle = '#1f2933'; ctx.font = '12px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(hide ? '？℃' : `${T.toFixed(1)}℃`, cx + canW / 4 + 8, canY - 6);
  // 食べ物と炎
  const fy = canY + canH + ph * 0.28, left = state.m - burnt(state.t), sz = 6 + 10 * Math.sqrt(left / 3);
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(cx, fy + 4); ctx.lineTo(cx, ph - 6); ctx.stroke();
  ctx.fillStyle = state.t > 0 && burnt(state.t) > burnt(state.t - 1) ? '#3a2a1a' : col; ctx.beginPath(); ctx.ellipse(cx, fy, sz, sz * 0.7, 0, 0, 7); ctx.fill();
  if (state.run && state.t < dur) { const fl = 18 + 14 * Math.sin(state.t * 3); ctx.fillStyle = 'rgba(244,140,30,0.85)'; ctx.beginPath(); ctx.moveTo(cx - sz, fy - 4); ctx.quadraticCurveTo(cx, fy - fl * 2.2, cx + sz, fy - 4); ctx.fill(); ctx.fillStyle = 'rgba(255,220,80,0.9)'; ctx.beginPath(); ctx.moveTo(cx - sz / 2, fy - 4); ctx.quadraticCurveTo(cx, fy - fl * 1.3, cx + sz / 2, fy - 4); ctx.fill(); }
  ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(`${FOOD[state.food][0]} ${left.toFixed(2)} g`, cx, fy + sz + 14);
  // グラフ
  const gx = wide ? pw : 0, gy = wide ? 0 : ph, tmax = Math.max(120, dur * 1.5), pts = Array.from({ length: 121 }, (_, i) => [(tmax * i) / 120, temp((tmax * i) / 120)]);
  const ch = window.Kit.chart(ctx, { x: gx, y: gy, w: W - gx, h: H - gy }, { x: [0, tmax], y: [Math.floor(state.T0 / 10) * 10, Math.max(state.T0 + 10, temp(tmax) + 5)], xLabel: '秒', yLabel: '水の温度（℃）', padL: 40, series: hide ? [] : [{ data: pts.filter((p) => p[0] <= state.t), color: COLORS.red, width: 2.4 }] });
  ctx.strokeStyle = '#1f2933'; ctx.beginPath(); ctx.moveTo(ch.X(Math.min(tmax, state.t)), ch.y1); ctx.lineTo(ch.X(Math.min(tmax, state.t)), ch.y0); ctx.stroke();
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', [name, kcal, , rest] = FOOD[state.food], q = (s) => (hide ? '？' : s), b = burnt(state.t), T = temp(state.t), Qw = 4.18 * state.w * (T - state.T0), meas = b > 0 ? Qw / 4184 / b : 0;
  [['mR', 'mV', state.m, `${state.m} g`], ['wR', 'wV', state.w, `${state.w} g`], ['effR', 'effV', state.eff, `${Math.round(state.eff * 100)}%`]].forEach(([a, bb, x, s]) => { $(a).value = x; $(bb).textContent = s; });
  $('burnBtn').textContent = anim.running ? '燃えている…' : '▶ 火をつける';
  $('stats').innerHTML = [['上がった温度', q(`${(T - state.T0).toFixed(1)}℃`)], ['水が受け取った熱', q(`${(Qw / 1000).toFixed(2)} kJ`)], ['燃えた重さ', `${b.toFixed(2)} g`], ['はかった値', q(b > 0 ? `${meas.toFixed(2)} kcal/g` : '—')]].map(([k, v]) => `<div class="stat"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
  $('calc').innerHTML = hide ? '水の温度は何℃上がると思う？' : `水が受け取った熱 ＝ 4.18 × ${state.w} × ${(T - state.T0).toFixed(1)} ＝ ${Qw.toFixed(0)} J ＝ ${(Qw / 4184).toFixed(2)} kcal<br>1 g あたり ＝ ${(Qw / 4184).toFixed(2)} ÷ ${b.toFixed(2)} ＝ ${meas.toFixed(2)} kcal/g（${name}の表示の目安は ${kcal} kcal/g）<br>燃えきらずに残る分は約 ${Math.round(rest * 100)}%。にげた熱を入れると、本当は ${(b * kcal).toFixed(2)} kcal 出ている`;
  const v = (id) => Number($(id).value), w = v('myW'), t0 = v('myT0'), t1 = v('myT1'), m0 = v('myM0'), m1 = v('myM1');
  if (w > 0 && Number.isFinite(t0) && Number.isFinite(t1) && $('myT1').value && m0 > m1) { const qq = 4.18 * w * (t1 - t0), kk = qq / 4184 / (m0 - m1); $('myOut').innerHTML = `水が受け取った熱 ＝ 4.18 × ${w} × ${(t1 - t0).toFixed(1)} ＝ ${qq.toFixed(0)} J<br>1 g あたり ＝ ${(qq / 4184).toFixed(2)} kcal ÷ ${(m0 - m1).toFixed(2)} g ＝ <b>${kk.toFixed(2)} kcal/g</b><br>${name}の表示 ${kcal} kcal/g とくらべると ${((kk / kcal) * 100).toFixed(0)}%（水に伝わった割合）`; } else $('myOut').textContent = '5 つの値を入れると、1 g あたりのエネルギーを計算する。';
  redraw();
}
const anim = loop((dt) => { state.t += (dt / 1000) * 8; const done = state.t >= FOOD[state.food][2] * 1.5; if (done) { state.t = FOOD[state.food][2] * 1.5; state.run = false; } render(); if (done) return false; });
$('burnBtn').addEventListener('click', () => { if (anim.running) return; state.t = 0; state.run = true; anim.start(); render(); });
$('resetBtn').addEventListener('click', () => { anim.stop(); state.t = 0; state.run = false; render(); });
const setFood = seg('foodSeg', (v) => { state.food = v; anim.stop(); state.t = 0; state.run = false; render(); });
[['m', 'mR'], ['w', 'wR'], ['eff', 'effR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); render(); }));
['myW', 'myT0', 'myT1', 'myM0', 'myM1'].forEach((id) => $(id).addEventListener('input', render));
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('food-calorimeter', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    anim.stop(); state.run = false;
    if (FOOD[v.food]) { state.food = v.food; setFood(v.food); }
    ['m', 'w', 'eff'].forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); });
    state.t = v.done ? FOOD[state.food][2] * 1.5 : 0;
  }
  render();
});
