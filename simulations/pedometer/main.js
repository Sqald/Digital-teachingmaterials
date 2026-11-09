'use strict';

/*
 * 歩数計のしくみ。加速度の大きさの波（立ち止まる・歩く・走る・手でふる・電車のゆれ）を作り、移動平均→しきい値をこえて下がる所（山）→最短の間かく、の順で本当に数える。使える端末では DeviceMotion で 10 秒測れる。
 */
const { $, canvas, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const FS = 50;
const SRC = { walk: ['歩く（20 秒）'], mix: ['止まる → 歩く → 走る'], shake: ['歩く → スマホを手でふる'], train: ['電車に乗っている'] };
const state = { src: 'mix', th: 1.15, sm: 5, gap: 0.3, data: null, truth: 0 };
const lesson = { answer: 'show' };
const cv = $('cv');
function make(k) {
  const R = rng(7), d = [], segs = k === 'walk' ? [['walk', 20]] : k === 'mix' ? [['stand', 4], ['walk', 10], ['run', 6]] : k === 'shake' ? [['walk', 8], ['shake', 6], ['stand', 3]] : [['train', 15]];
  let truth = 0, ph = 0;
  segs.forEach(([m, sec]) => { const f = m === 'walk' ? 1.9 : m === 'run' ? 2.9 : m === 'shake' ? 4.2 : m === 'train' ? 1.3 : 0, a = m === 'walk' ? 0.32 : m === 'run' ? 0.7 : m === 'shake' ? 0.45 : m === 'train' ? 0.08 : 0; for (let i = 0; i < sec * FS; i++) { const old = ph; ph += f / FS; if ((m === 'walk' || m === 'run') && Math.floor(ph) > Math.floor(old)) truth++; let v = 1 + a * Math.max(-0.6, Math.sin(2 * Math.PI * ph)) + 0.05 * R.normal(); if (m === 'train') v += 0.05 * Math.sin(2 * Math.PI * 0.4 * (d.length / FS)); d.push(v); } });
  return { d, truth };
}
function count(d) {
  const w = state.sm, s = d.map((_, i) => { let a = 0, n = 0; for (let k = Math.max(0, i - w + 1); k <= i; k++) { a += d[k]; n++; } return a / n; });
  const steps = []; let up = false, peakI = -1, peakV = 0, last = -1e9;
  s.forEach((v, i) => { if (v > state.th) { if (!up || v > peakV) { peakV = v; peakI = i; } up = true; } else if (up) { up = false; if ((peakI - last) / FS >= state.gap) { steps.push(peakI); last = peakI; } } });
  return { s, steps };
}
function draw() {
  const { ctx, W, H } = canvas(cv), d = state.data.d, C = count(d), hide = lesson.answer !== 'show', L = 36, X = (i) => L + (i / d.length) * (W - L - 8), lo = 0.4, hi = 2, Y = (v) => H - 18 - ((v - lo) / (hi - lo)) * (H - 28);
  ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; [0.5, 1, 1.5, 2].forEach((v) => { ctx.strokeStyle = '#eef0f2'; ctx.beginPath(); ctx.moveTo(L, Y(v)); ctx.lineTo(W - 8, Y(v)); ctx.stroke(); ctx.fillText(`${v} g`, L - 3, Y(v)); });
  ctx.strokeStyle = '#c4ccd4'; ctx.beginPath(); d.forEach((v, i) => (i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v)))); ctx.stroke();
  ctx.strokeStyle = COLORS.main; ctx.lineWidth = 2; ctx.beginPath(); C.s.forEach((v, i) => (i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v)))); ctx.stroke(); ctx.lineWidth = 1;
  ctx.strokeStyle = COLORS.warm; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(L, Y(state.th)); ctx.lineTo(W - 8, Y(state.th)); ctx.stroke(); ctx.setLineDash([]);
  if (!hide) { ctx.fillStyle = COLORS.warm; C.steps.forEach((i) => { ctx.beginPath(); ctx.arc(X(i), Y(C.s[i]), 4, 0, 7); ctx.fill(); }); }
  ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; for (let t = 0; t <= d.length / FS; t += 5) ctx.fillText(`${t} 秒`, X(t * FS), H - 14);
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', C = count(state.data.d);
  $('tR').value = state.th; $('tV').textContent = `${state.th.toFixed(2)} g`; $('sR').value = state.sm; $('sV').textContent = `${state.sm} 点`; $('gR').value = state.gap; $('gV').textContent = `${state.gap.toFixed(2)} 秒`;
  $('sCount').textContent = hide ? '？' : `${C.steps.length} 歩`; $('sTrue').textContent = state.data.truth === null ? '—' : `${state.data.truth} 歩`;
  const err = state.data.truth === null ? null : C.steps.length - state.data.truth;
  $('sCount').className = `v ${hide || err === null ? '' : Math.abs(err) <= 2 ? 'good' : 'bad'}`;
  $('calc').innerHTML = hide ? '予想してから開こう。' : `1 秒に ${FS} 回測った ${state.data.d.length.toLocaleString()} 個の値<br>なめらかに：前の ${state.sm} 点の平均<br>山：${state.th.toFixed(2)} g をこえてから下がるまでの一番高い所。前の山から ${state.gap.toFixed(2)} 秒以上たっていれば 1 歩${err === null ? '' : `<br>ずれ：${err > 0 ? '+' : ''}${err} 歩`}`;
  redraw();
}
$('srcSel').innerHTML = Object.entries(SRC).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('srcSel').addEventListener('change', (e) => { state.src = e.target.value; state.data = make(state.src); render(); });
[['th', 'tR'], ['sm', 'sR'], ['gap', 'gR']].forEach(([k, r]) => $(r).addEventListener('input', (e) => { state[k] = Number(e.target.value); render(); }));
$('micBtn').addEventListener('click', async () => {
  if (typeof DeviceMotionEvent === 'undefined') { $('msg').textContent = 'この端末では加速度センサーが使えない。'; return; }
  try { if (DeviceMotionEvent.requestPermission) { const p = await DeviceMotionEvent.requestPermission(); if (p !== 'granted') { $('msg').textContent = '使う許可がなかった。'; return; } } } catch { /* 許可がいらない端末 */ }
  const d = [], t0 = performance.now(); let lastT = 0; $('msg').textContent = 'スマホを持って歩こう… 10 秒測る。';
  const h = (e) => { const a = e.accelerationIncludingGravity; if (!a || a.x === null) return; const t = performance.now(); if (t - lastT < 1000 / FS - 2) return; lastT = t; d.push(Math.hypot(a.x, a.y, a.z) / 9.81); };
  window.addEventListener('devicemotion', h);
  setTimeout(() => { window.removeEventListener('devicemotion', h); if (d.length < FS) { $('msg').textContent = 'センサーの値が来なかった（パソコンなど）。'; return; } state.data = { d, truth: null }; $('msg').textContent = `${(d.length / FS).toFixed(1)} 秒分を測った。何歩だったか自分で数えていたかな？`; render(); }, 10000);
});
new ResizeObserver(redraw).observe(cv);
state.data = make(state.src); $('srcSel').value = state.src; render();
window.Steps.init('pedometer', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.src) { state.src = v.src; $('srcSel').value = v.src; state.data = make(v.src); } ['th', 'sm', 'gap'].forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); }); }
  render();
});
