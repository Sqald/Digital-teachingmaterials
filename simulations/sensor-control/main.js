'use strict';

/*
 * センサと制御（情報Ⅰ (3)）
 * 室温のモデル：dT/dt ＝ k（外気 − T）＋ 出力 × h。1 秒の 1 目もりを 1 分（ゲーム内時間）にあてる。
 * センサの値は、指定した分だけ前の室温に誤差を足したもの。
 */
const { $, canvas, chart, seg, range, loop, rng, num } = window.Kit;
const { hideable, redrawer, COLORS } = window.Plot;
const state = { mode: 'hand', goal: 25, gap: 1, delay: 5, noise: 0.3, out: 10, power: 0, t: 0, T: 15, hist: [], past: [], sw: 0, err: 0, energy: 0, sens: 15 };
const lesson = { graph: 'show' };
let R = rng(3), lastOn = false;
const cv = $('cv');
const K = 0.02, H = 1.2, DT = 0.25;
function stepSim() {
  state.past.push(state.T); const dl = Math.round(state.delay / DT); const old = state.past.length > dl ? state.past[state.past.length - 1 - dl] : state.past[0];
  if (state.past.length > 400) state.past.shift();
  state.sens = old + R.normal() * state.noise;
  if (state.mode === 'onoff') { if (state.sens < state.goal - state.gap) state.power = 1; else if (state.sens > state.goal + state.gap) state.power = 0; }
  if (state.mode === 'prop') state.power = Math.max(0, Math.min(1, (state.goal - state.sens) * 0.35 + (K * (state.goal - state.out)) / H));
  const on = state.power > 0.5; if (on !== lastOn) { state.sw++; lastOn = on; }
  state.T += (K * (state.out - state.T) + state.power * H * 0.5) * DT;
  state.t += DT;
  if (state.t > 8) { state.err += Math.abs(state.T - state.goal) * DT; }
  state.energy += state.power * DT;
  state.hist.push([state.t, state.T, state.sens, state.power]);
  if (state.hist.length > 900) state.hist.shift();
}
function draw() {
  const { ctx, W, H: h } = canvas(cv), hs = state.hist, t1 = Math.max(120, state.t), t0 = Math.max(0, t1 - 120);
  const c = chart(ctx, { x: 0, y: 0, w: W, h: h * 0.84 }, { x: [t0, t1], y: [0, 40], xLabel: '時間（分）', yLabel: '温度（℃）', padL: 40, series: [
    { data: hs.map((p) => [p[0], p[2]]), color: '#bcd6ef', width: 1.2 },
    { data: hs.map((p) => [p[0], p[1]]), color: COLORS.red },
    { data: [[t0, state.goal], [t1, state.goal]], color: COLORS.second, dash: [5, 4], width: 1.5 },
    ...(state.mode === 'onoff' && state.gap > 0 ? [{ data: [[t0, state.goal + state.gap], [t1, state.goal + state.gap]], color: '#9acdb1', dash: [2, 3], width: 1 }, { data: [[t0, state.goal - state.gap], [t1, state.goal - state.gap]], color: '#9acdb1', dash: [2, 3], width: 1 }] : []),
  ] });
  // ヒーターの帯
  const y = h * 0.88, bh = h * 0.08; ctx.fillStyle = '#eef1f4'; ctx.fillRect(c.x0, y, c.x1 - c.x0, bh);
  hs.forEach((p, i) => { if (p[0] < t0 || !p[3]) return; const nx = hs[i + 1] ? hs[i + 1][0] : p[0] + 0.25; ctx.fillStyle = `rgba(226,112,58,${0.25 + 0.75 * p[3]})`; ctx.fillRect(c.X(p[0]), y, Math.max(1, c.X(nx) - c.X(p[0])), bh); });
  ctx.fillStyle = COLORS.ink; ctx.font = `11px ${window.Kit.FONT}`; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText('ヒーター', c.x0 - 3, y + bh / 2);
}
const redraw = redrawer(draw);
const CODE = {
  hand: ['# 人間が判断している', 'くり返す:', '  温度計を見る', '  寒いと思ったら → ON', '  暑いと思ったら → OFF'],
  onoff: () => ['くり返す:', '  t = センサの値()', `  もし t < ${state.goal - state.gap} ならば:`, '    ヒーター = ON', `  そうでなくもし t > ${state.goal + state.gap} ならば:`, '    ヒーター = OFF'],
  prop: () => ['くり返す:', '  t = センサの値()', `  ずれ = ${state.goal} - t`, '  出力 = ずれ × 0.35 ＋ おぎなう分', '  ヒーター = 出力（0〜100%）'],
};
function update() {
  for (const [k, r, v, f] of [['goal', 'goalR', 'goalV', (x) => `${x}℃`], ['gap', 'gapR', 'gapV', (x) => `${x}℃`], ['delay', 'delayR', 'delayV', (x) => `${x} 分`], ['noise', 'noiseR', 'noiseV', (x) => `${x}℃`], ['out', 'outR', 'outV', (x) => `${x}℃`]]) { $(r).value = state[k]; $(v).textContent = f(state[k]); }
  $('temp').textContent = `${state.T.toFixed(1)}℃`;
  const t = Math.max(0.01, state.t - 8);
  $('err').textContent = state.t > 8 ? `±${(state.err / t).toFixed(2)}℃` : '—';
  $('sw').textContent = `${state.sw} 回`; $('energy').textContent = `${state.energy.toFixed(0)} 分相当`;
  const on = state.power > 0.5;
  $('heatBtn').textContent = state.mode === 'hand' ? (on ? 'ヒーター ON' : 'ヒーター OFF') : `出力 ${Math.round(state.power * 100)}%`;
  $('heatBtn').disabled = state.mode !== 'hand'; $('heatBtn').setAttribute('aria-pressed', String(on));
  const c = CODE[state.mode], code = typeof c === 'function' ? c() : c;
  $('prog').innerHTML = code.map((l) => `<span class="ln">${l.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</span>`).join('');
  redraw();
}
const looper = loop((() => { let acc = 0; return (dt) => { acc += dt; if (acc > 50) { acc = 0; stepSim(); update(); } return true; }; })());
const playLabel = () => { $('playBtn').textContent = looper.running ? '⏸ 止める' : '▶ スタート'; };
function reset() { Object.assign(state, { t: 0, T: 15, hist: [], past: [], sw: 0, err: 0, energy: 0, power: 0, sens: 15 }); lastOn = false; R = rng(3); update(); }
$('playBtn').addEventListener('click', () => { if (looper.running) looper.stop(); else looper.start(); playLabel(); });
$('resetBtn').addEventListener('click', reset);
$('heatBtn').addEventListener('click', () => { if (state.mode === 'hand') { state.power = state.power > 0.5 ? 0 : 1; update(); } });
const setMode = seg('modeSeg', (v) => { state.mode = v; if (v === 'hand') state.power = 0; reset(); });
for (const [k, r] of [['goal', 'goalR'], ['gap', 'gapR'], ['delay', 'delayR'], ['noise', 'noiseR'], ['out', 'outR']]) range(r, (v) => { state[k] = v; update(); });
new ResizeObserver(redraw).observe(cv);
update();
window.Steps.init('sensor-control', (v, { entered }) => {
  if (entered) {
    looper.stop(); playLabel();
    if (v.mode) { state.mode = v.mode; setMode(v.mode); }
    for (const k of ['goal', 'gap', 'delay', 'noise', 'out']) if (num(v[k]) !== null) state[k] = num(v[k]);
    reset();
  }
  update();
});
