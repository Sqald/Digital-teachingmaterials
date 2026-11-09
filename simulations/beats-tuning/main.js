'use strict';

/*
 * うなりで音をそろえる。2 つの正弦波 sin(2πf₁t) ＋ sin(2πf₂t) ＝ 2cos(π(f₁−f₂)t)·sin(π(f₁+f₂)t) を描き、うなりの周波数 |f₁ − f₂| と周期を計算する。Web Audio のオシレーターで 2 つの音を本当に鳴らす（音量は小さめに制限）。練習では合わせる音をランダムにずらす。
 */
const { $, canvas, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const state = { f1: 440, f2: 443, g: 0.08, R: rng(5), practice: false };
const lesson = { answer: 'show' };
const cv = $('cv');
let actx = null, o1 = null, o2 = null, gain = null;
function play() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume?.(); stop(); gain = actx.createGain(); gain.gain.value = state.g; o1 = actx.createOscillator(); o2 = actx.createOscillator(); o1.frequency.value = state.f1; o2.frequency.value = state.f2; o1.connect(gain); o2.connect(gain); gain.connect(actx.destination); o1.start(); o2.start(); $('playBtn').textContent = '鳴っている'; } catch (e) { $('note').textContent = 'この端末では音を鳴らせませんでした。'; } }
function stop() { [o1, o2].forEach((o) => { try { o && o.stop(); } catch (e) { /* もう止まっている */ } }); o1 = o2 = null; $('playBtn').textContent = '2 つの音を鳴らす'; }
function update() { if (o1) { o1.frequency.setValueAtTime(state.f1, actx.currentTime); o2.frequency.setValueAtTime(state.f2, actx.currentTime); gain.gain.setValueAtTime(state.g, actx.currentTime); } }
function draw() {
  const { ctx, W, H } = canvas(cv), beat = Math.abs(state.f1 - state.f2), hide = lesson.answer !== 'show' || (state.practice && beat >= 0.3), L = 10, R = W - 10, span = beat > 0.3 ? Math.min(2, 2 / beat) : 2, top = H * 0.3, mid1 = top / 2 + 4, mid2 = H * 0.66, amp1 = top / 2 - 8, amp2 = H * 0.28, X = (t) => L + (t / span) * (R - L);
  // 上：最初の 0.01 秒の 2 つの波
  const s1 = 0.01; ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('はじめの 0.01 秒の 2 つの波', L, 10);
  [[state.f1, COLORS.main], [state.f2, '#23885b']].forEach(([f, col]) => { ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.beginPath(); for (let i = 0; i <= 400; i++) { const t = (i / 400) * s1, x = L + (i / 400) * (R - L), y = mid1 - Math.sin(2 * Math.PI * f * t) * amp1; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke(); ctx.lineWidth = 1; });
  // 下：足した波（長い時間）
  ctx.fillStyle = '#5b6672'; ctx.fillText(`2 つを足した波（${span.toFixed(2)} 秒ぶん）`, L, top + 18);
  ctx.strokeStyle = 'rgba(31,122,209,0.55)'; ctx.beginPath(); const N = 4000; for (let i = 0; i <= N; i++) { const t = (i / N) * span, y = mid2 - ((Math.sin(2 * Math.PI * state.f1 * t) + Math.sin(2 * Math.PI * state.f2 * t)) / 2) * amp2; if (i) ctx.lineTo(X(t), y); else ctx.moveTo(X(t), y); } ctx.stroke();
  if (!hide) [1, -1].forEach((sg) => { ctx.strokeStyle = COLORS.warm; ctx.lineWidth = 2.5; ctx.beginPath(); for (let i = 0; i <= 400; i++) { const t = (i / 400) * span, y = mid2 - sg * Math.abs(Math.cos(Math.PI * (state.f1 - state.f2) * t)) * amp2; if (i) ctx.lineTo(X(t), y); else ctx.moveTo(X(t), y); } ctx.stroke(); ctx.lineWidth = 1; });
  ctx.fillStyle = '#5b6672'; for (let k = 0; k <= 4; k++) { ctx.textAlign = k === 0 ? 'left' : k === 4 ? 'right' : 'center'; ctx.fillText(`${((span * k) / 4).toFixed(2)} 秒`, X((span * k) / 4), H - 4); }
}
const redraw = redrawer(draw);
function render() {
  const beat = Math.abs(state.f1 - state.f2), hide = lesson.answer !== 'show' || (state.practice && beat >= 0.3);
  $('f1R').value = state.f1; $('f1V').textContent = `${state.f1.toFixed(1)} Hz`; $('f2R').value = state.f2; $('f2V').textContent = hide ? '？ Hz' : `${state.f2.toFixed(1)} Hz`; $('gR').value = state.g; $('gV').textContent = `${Math.round(state.g * 100)}`;
  $('sB').textContent = hide ? '？' : `${beat.toFixed(1)} 回`; $('sT').textContent = hide ? '？' : beat < 0.05 ? 'うなりなし' : `${(1 / beat).toFixed(2)} 秒`; $('sJ').textContent = beat < 0.3 ? 'そろった！' : beat < 2 ? 'もう少し' : 'ずれている'; $('sJ').className = `v ${beat < 0.3 ? 'good' : beat < 2 ? '' : 'bad'}`;
  $('calc').innerHTML = hide ? '耳でうなりを聞いて、f₂ をうごかしてそろえよう。' : `うなりの数 ＝ |${state.f1.toFixed(1)} − ${state.f2.toFixed(1)}| ＝ ${beat.toFixed(1)} 回／秒${beat >= 0.05 ? `、1 回の時間 ＝ 1 ÷ ${beat.toFixed(1)} ＝ ${(1 / beat).toFixed(2)} 秒` : ''}<br>足した波 ＝ 2cos(π × ${beat.toFixed(1)} × t) × sin(π × ${(state.f1 + state.f2).toFixed(1)} × t)：まん中の高さ ${((state.f1 + state.f2) / 2).toFixed(1)} Hz の音の大きさが、ゆっくり変わる`;
  update(); redraw();
}
$('playBtn').addEventListener('click', play);
$('stopBtn').addEventListener('click', stop);
$('newBtn').addEventListener('click', () => { state.f1 = 440; state.f2 = +(440 + (state.R() < 0.5 ? -1 : 1) * (2 + state.R() * 8)).toFixed(1); state.practice = true; render(); });
[['f1', 'f1R'], ['f2', 'f2R'], ['g', 'gR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Math.min(k === 'g' ? 0.3 : 1000, Number(e.target.value)); render(); }));
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('beats-tuning', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { state.practice = false; if (num(v.f1)) state.f1 = num(v.f1); if (num(v.f2)) state.f2 = num(v.f2); }
  render();
});
