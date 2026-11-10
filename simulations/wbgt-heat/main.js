'use strict';

/*
 * 暑さ指数（WBGT）の推定。小野ら（2014）の式（環境省の暑さ指数の予測にも使われる）：
 *   WBGT ＝ 0.735·Ta ＋ 0.0374·RH ＋ 0.00292·Ta·RH ＋ 7.619·SR − 4.557·SR² − 0.0572·WS − 4.064
 *   （Ta 気温℃、RH 相対湿度 %、SR 日射量 kW/m²、WS 風速 m/秒）。室内・日かげは SR ＝ 0 とした。
 * 区分（日本生気象学会の指針・日本スポーツ協会の運動指針）：31 以上 危険／28〜31 厳重警戒／25〜28 警戒／21〜25 注意／21 未満 ほぼ安全。
 * 参考に、湿球温度はスタルの近似式、露点はマグヌスの式で計算する。
 */
const { $, canvas, seg, num } = window.Kit;
const { redrawer } = window.Plot;
const LV = [[31, '危険', '#a50f15', '運動は原則中止。外出はなるべくさけ、すずしい室内に。'], [28, '厳重警戒', '#e2402b', '激しい運動は中止。外での運動は 10〜20 分ごとに休む。'], [25, '警戒', '#f08c2e', '積極的に休けい。激しい運動では 30 分おきくらいに休む。'], [21, '注意', '#e8c33a', '積極的に水分をとる。運動の合間に水分・塩分を。'], [-99, 'ほぼ安全', '#4a9fd8', 'ふつうは安全。でも、こまめな水分補給を。']];
const state = { place: 'out', ta: 30, rh: 60, sr: 0.6, ws: 1 };
const lesson = { answer: 'show' };
const cv = $('cv');
const wbgt = (ta = state.ta, rh = state.rh, sr = state.place === 'out' ? state.sr : 0, ws = state.ws) => 0.735 * ta + 0.0374 * rh + 0.00292 * ta * rh + 7.619 * sr - 4.557 * sr * sr - 0.0572 * ws - 4.064;
const level = (w) => LV.find(([t]) => w >= t);
const wetBulb = (T, RH) => T * Math.atan(0.151977 * Math.sqrt(RH + 8.313659)) + Math.atan(T + RH) - Math.atan(RH - 1.676331) + 0.00391838 * Math.pow(RH, 1.5) * Math.atan(0.023101 * RH) - 4.686035;
const dew = (T, RH) => { const g = Math.log(RH / 100) + (17.62 * T) / (243.12 + T); return (243.12 * g) / (17.62 - g); };

function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', L = 46, R = W - 12, T = 14, B = H - 30, X = (t) => L + ((t - 15) / 27) * (R - L), Y = (h) => B - ((h - 10) / 90) * (B - T);
  const nx = 108, ny = 72, cw = (R - L) / nx, chh = (B - T) / ny;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const t = 15 + ((i + 0.5) / nx) * 27, h = 10 + ((j + 0.5) / ny) * 90; ctx.fillStyle = hide ? '#eef0f3' : level(wbgt(t, h))[2]; ctx.globalAlpha = hide ? 1 : 0.8; ctx.fillRect(L + i * cw, B - (j + 1) * chh, cw + 0.5, chh + 0.5); }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; for (let t = 15; t <= 42; t += 5) ctx.fillText(`${t}℃`, X(t), B + 4);
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; for (let h = 20; h <= 100; h += 20) ctx.fillText(`${h}%`, L - 4, Y(h));
  ctx.fillStyle = '#1f2933'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText('湿度', 4, 2); ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillText('気温', R, H - 2);
  ctx.strokeStyle = '#5b6672'; ctx.strokeRect(L, T, R - L, B - T);
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(X(state.ta), Y(state.rh), 7, 0, 7); ctx.fill(); ctx.stroke(); ctx.lineWidth = 1;
  if (!hide) { // 区分の境目の数値を、湿度 18% の所に書く
    const sr = state.place === 'out' ? state.sr : 0, h = 18;
    ctx.font = '700 11px sans-serif'; ctx.fillStyle = '#1f2933'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    LV.slice(0, 4).forEach(([t]) => { const ta = (t + 4.064 - 0.0374 * h - 7.619 * sr + 4.557 * sr * sr + 0.0572 * state.ws) / (0.735 + 0.00292 * h); if (ta > 15.5 && ta < 41.5) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(X(ta) - 11, Y(h) - 8, 22, 16); ctx.fillStyle = '#1f2933'; ctx.fillText(String(t), X(ta), Y(h)); } });
  }
}
const redraw = redrawer(draw);

function render() {
  const hide = lesson.answer !== 'show', w = wbgt(), lv = level(w), sr = state.place === 'out' ? state.sr : 0, tw = wetBulb(state.ta, state.rh), td = dew(state.ta, state.rh);
  [['taR', 'taV', state.ta, `${state.ta.toFixed(1)}℃`], ['rhR', 'rhV', state.rh, `${state.rh}%`], ['srR', 'srV', state.sr, `${state.sr.toFixed(2)} kW/m²`], ['wsR', 'wsV', state.ws, `${state.ws.toFixed(1)} m/秒`]].forEach(([a, b, x, s]) => { $(a).value = x; $(b).textContent = s; });
  $('level').style.background = hide ? '#7b8794' : lv[2]; $('level').textContent = hide ? '暑さ指数 ？' : `暑さ指数 ${w.toFixed(1)}：${lv[1]}　${lv[3]}`;
  $('stats').innerHTML = [['暑さ指数（WBGT）', hide ? '？' : `${w.toFixed(1)}`], ['区分', hide ? '？' : lv[1]], ['湿球温度', `${tw.toFixed(1)}℃`], ['露点', `${td.toFixed(1)}℃`]].map(([k, v]) => `<div class="stat"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
  const sameT = [40, 60, 80].map((h) => `${h}% → ${wbgt(state.ta, h).toFixed(1)}`).join('、');
  $('calc').innerHTML = hide ? '気温と湿度から、暑さ指数はいくつになると思う？ 予想してから開こう。' : `WBGT ＝ 0.735 × ${state.ta} ＋ 0.0374 × ${state.rh} ＋ 0.00292 × ${state.ta} × ${state.rh} ＋ 7.619 × ${sr.toFixed(2)} − 4.557 × ${sr.toFixed(2)}² − 0.0572 × ${state.ws} − 4.064 ＝ ${w.toFixed(1)}<br>同じ ${state.ta}℃ でも湿度が ${sameT}<br>${state.place === 'out' ? `日かげに入ると ${wbgt(state.ta, state.rh, 0).toFixed(1)}（${(w - wbgt(state.ta, state.rh, 0)).toFixed(1)} 下がる）` : `外の日なた（日ざし 0.8）なら ${wbgt(state.ta, state.rh, 0.8).toFixed(1)}`}`;
  redraw();
}
const setPlace = seg('placeSeg', (v) => { state.place = v; render(); });
[['ta', 'taR'], ['rh', 'rhR'], ['sr', 'srR'], ['ws', 'wsR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); render(); }));
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('wbgt-heat', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (v.place === 'out' || v.place === 'in') { state.place = v.place; setPlace(v.place); }
    ['ta', 'rh', 'sr', 'ws'].forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); });
  }
  render();
});
