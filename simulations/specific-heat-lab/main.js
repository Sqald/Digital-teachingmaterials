'use strict';

/*
 * 比熱の測定（物理基礎 (2) 熱）
 * 最後の温度 T ＝ (M c T₁ ＋ (4.2m ＋ C)T₀) ÷ (M c ＋ 4.2m ＋ C)。温度は T に指数的に近づく（時定数 8 秒としたえがき方。熱はにげない）。
 * 温度計の目もりは 0.1℃ まで読む（測定値として、小数第 1 位で丸めて計算する）。なぞの金属は銀（0.24）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const MET = { al: { n: 'アルミニウム', c: 0.90, col: '#c9d1da' }, fe: { n: '鉄', c: 0.45, col: '#8a8f96' }, cu: { n: '銅', c: 0.39, col: '#c87a4a' }, pb: { n: '鉛', c: 0.13, col: '#6b7380' }, x: { n: 'なぞの金属', c: 0.24, col: '#d8dce2' } };
const state = { k: 'al', M: 100, T1: 100, mw: 200, T0: 20, C: 0, t: -1, playing: false };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 40, ymin: 0, ymax: 105, pad: { l: 40, r: 10, t: 8, b: 22 } });
const Tf = () => { const { M, T1, mw, T0, C } = state, c = MET[state.k].c; return (M * c * T1 + (4.2 * mw + C) * T0) / (M * c + 4.2 * mw + C); };
const Tm = (t) => (t < 0 ? state.T1 : Tf() + (state.T1 - Tf()) * Math.exp(-t / 2));
const Tw = (t) => (t < 0 ? state.T0 : Tf() + (state.T0 - Tf()) * Math.exp(-t / 8));
const cv = $('scene'), ctx = cv.getContext('2d');
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, M = MET[state.k], t = state.t;
  ctx.clearRect(0, 0, W, H);
  // 熱量計
  ctx.fillStyle = '#e6e9ed'; ctx.fillRect(W * 0.15, H * 0.35, W * 0.6, H * 0.55); ctx.fillStyle = '#fff'; ctx.fillRect(W * 0.2, H * 0.38, W * 0.5, H * 0.48);
  const wl = H * 0.86 - Math.min(H * 0.4, state.mw * 0.0011 * H); ctx.fillStyle = 'rgba(80,160,230,0.4)'; ctx.fillRect(W * 0.2, wl, W * 0.5, H * 0.86 - wl);
  // 温度計
  const tx = W * 0.62; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 1.5; ctx.fillRect(tx - 4, H * 0.08, 8, H * 0.72); ctx.strokeRect(tx - 4, H * 0.08, 8, H * 0.72);
  const tw = Tw(t), ty = H * 0.8 - (tw / 100) * H * 0.68; ctx.fillStyle = COLORS.red; ctx.fillRect(tx - 2, ty, 4, H * 0.8 - ty); ctx.beginPath(); ctx.arc(tx, H * 0.82, 7, 0, 7); ctx.fill();
  ctx.fillStyle = '#1f2933'; ctx.font = `700 13px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText(`${(Math.round(tw * 10) / 10).toFixed(1)}℃`, tx + 10, ty + 4);
  // 金属球
  const br = 8 + Math.cbrt(state.M) * 2.2, by = t < 0 ? H * 0.14 : Math.min(H * 0.86 - br, H * 0.14 + t * H * 2), bx = W * 0.4;
  ctx.fillStyle = M.col; ctx.beginPath(); ctx.arc(bx, by, br, 0, 7); ctx.fill(); ctx.strokeStyle = '#5b6672'; ctx.stroke();
  if (t < 0) { ctx.strokeStyle = '#1f2933'; ctx.beginPath(); ctx.moveTo(bx, 0); ctx.lineTo(bx, by - br); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(`${fmt(state.T1, 1)}℃`, bx, by + br + 14); }
  ctx.fillStyle = '#5b6672'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('熱量計', W * 0.45, H * 0.97);
  // グラフ
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => `${v} s`, yFormat: (v) => `${v}℃` });
  if (t >= 0) { const up = Math.min(t, 40); plane.func(Tm, { color: COLORS.red, width: 2.5, from: 0, to: up }); plane.func(Tw, { color: COLORS.main, width: 3, from: 0, to: up }); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', M = MET[state.k], T = Math.round(Tw(state.t) * 10) / 10, done = state.t > 30;
  document.querySelectorAll('#metSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.k === state.k); b.disabled = lesson.lock && b.dataset.k !== state.k; });
  for (const [id, key, u, d] of [['mmR', 'M', ' g', 0], ['t1R', 'T1', '℃', 1], ['mwR', 'mw', ' g', 0], ['t0R', 'T0', '℃', 1], ['cR', 'C', ' J/K', 0]]) { $(id).value = state[key]; $(id.replace('R', 'V')).textContent = fmt(state[key], d) + u; $(id).disabled = state.t >= 0 || lesson.lock; }
  const { M: Mm, T1, mw, T0, C } = state, gain = (4.2 * mw + C) * (T - T0), cm = gain / (Mm * (T1 - T));
  $('calc').innerHTML = `${M.n}：${fmt(Mm, 0)} g、${fmt(T1, 1)}℃ → 水 ${fmt(mw, 0)} g、${fmt(T0, 1)}℃<br>${done ? `温度が ${T.toFixed(1)}℃ で一定になった` : state.t >= 0 ? '温度の変化を待っています…' : '金属を水に入れよう'}${done ? `<br>水と容器が得た熱 ＝ (${fmt(mw, 0)} × 4.2 ＋ ${fmt(C, 0)}) × (${T.toFixed(1)} − ${fmt(T0, 1)}) ＝ ${fmt(gain, 1)} J<br>金属の比熱 c ＝ ${fmt(gain, 1)} ÷ (${fmt(Mm, 0)} × (${fmt(T1, 1)} − ${T.toFixed(1)})) ＝ <b></b>` : ''}<br>${M.n}の比熱（本当の値）：<span></span>`;
  if (done) hideable($('calc').querySelector('b'), `${fmt(cm, 3)} J/(g·K)`, hidden);
  hideable($('calc').querySelector('span'), `${M.c} J/(g·K)${state.k === 'x' ? '（銀）' : ''}`, hidden || state.k === 'x' && !done);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.t += dt * 4; if (state.t >= 40) { state.t = 40; state.playing = false; } update(); } requestAnimationFrame(loop); }
$('goBtn').addEventListener('click', () => { if (state.t < 0) { state.t = 0; state.playing = true; } else state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { state.playing = false; state.t = -1; update(); });
document.querySelectorAll('#metSeg button').forEach((b) => b.addEventListener('click', () => { state.k = b.dataset.k; state.t = -1; state.playing = false; update(); }));
for (const [id, key] of [['mmR', 'M'], ['t1R', 'T1'], ['mwR', 'mw'], ['t0R', 'T0'], ['cR', 'C']]) $(id).addEventListener('input', (e) => { state[key] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('specific-heat-lab', (v, { entered }) => {
  if (entered) { if (MET[v.metal]) state.k = v.metal; state.t = -1; state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
