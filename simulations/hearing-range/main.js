'use strict';

/*
 * 聞こえる音の高さの範囲。Web Audio の正弦波で、20 Hz〜約 21,000 Hz の音を出す（音量は 0.05 までに制限、出し始めと終わりはゆっくり）。
 * スライダーは log₁₀(振動数) で動かす。「8000 Hz から上げていく」は 1 秒に 1.06 倍ずつ上げ、「聞こえなくなった」でその高さを記録する。
 * 聞こえるかテスト：同じ高さで、半分の確率で音を出さない回をまぜ、答えが合った割合を数える（思いこみをさけるため）。
 * 動物の範囲はおよその目安（Heffner らの調べなどによる）。年れいと聞こえる上限の目安はおおまかな傾向。
 */
const { $, canvas, loop, num, esc } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const ANIMALS = [['ゾウ', 16, 12000, '#7b8794'], ['人', 20, 20000, '#1f7ad1'], ['イヌ', 67, 45000, '#c99a2e'], ['ネコ', 45, 64000, '#e2703a'], ['コウモリ', 2000, 110000, '#8a4fd1'], ['イルカ', 75, 150000, '#2a9d8f']];
const AGE = [[10, 20000], [20, 17000], [30, 15000], [40, 14000], [50, 12000], [60, 10000], [70, 8000]];
const state = { lf: Math.log10(1000), g: 0.01, lost: null, trials: [], cur: null };
const lesson = { answer: 'show' };
const cv = $('cv');
const fq = () => Math.round(10 ** state.lf);
let ac = null, osc = null, gain = null;
function audio() { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; }
function play(f = fq(), dur = null) {
  try {
    stop(); const a = audio(); osc = a.createOscillator(); gain = a.createGain(); osc.type = 'sine'; osc.frequency.value = f;
    gain.gain.setValueAtTime(0, a.currentTime); gain.gain.linearRampToValueAtTime(Math.min(0.05, state.g), a.currentTime + 0.08);
    osc.connect(gain).connect(a.destination); osc.start();
    if (dur) { gain.gain.setValueAtTime(Math.min(0.05, state.g), a.currentTime + dur - 0.08); gain.gain.linearRampToValueAtTime(0, a.currentTime + dur); osc.stop(a.currentTime + dur + 0.02); }
  } catch (e) { /* 音が出ない環境 */ }
}
function stop() { try { if (gain && ac) { gain.gain.cancelScheduledValues(ac.currentTime); gain.gain.setValueAtTime(gain.gain.value, ac.currentTime); gain.gain.linearRampToValueAtTime(0, ac.currentTime + 0.06); } if (osc) osc.stop((ac ? ac.currentTime : 0) + 0.08); } catch (e) { /* もう止まっている */ } osc = null; sweep.stop(); }
const parseCls = () => $('clsIn').value.split(/[\n,、\s]+/).map(Number).filter((v) => v > 20 && v < 30000);

function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', L = 70, R = W - 14, X = (f) => L + ((Math.log10(f) - 1) / (5.3 - 1)) * (R - L), rowH = Math.min(22, (H * 0.62) / ANIMALS.length);
  ctx.font = '10px sans-serif'; ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  [10, 100, 1000, 10000, 100000].forEach((f) => { ctx.strokeStyle = '#e6e9ed'; ctx.beginPath(); ctx.moveTo(X(f), 6); ctx.lineTo(X(f), H - 18); ctx.stroke(); ctx.fillText(f >= 1000 ? `${f / 1000}k Hz` : `${f} Hz`, X(f), H - 14); });
  ANIMALS.forEach(([n, a, b, c], i) => { const y = 10 + i * rowH; ctx.fillStyle = c; ctx.globalAlpha = 0.75; if (!hide || n === '人') ctx.fillRect(X(a), y, X(b) - X(a), rowH - 6); ctx.globalAlpha = 1; ctx.fillStyle = '#1f2933'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.font = '11px sans-serif'; ctx.fillText(n, L - 6, y + rowH / 2 - 3); });
  // ピアノの範囲
  const py = 10 + ANIMALS.length * rowH + 4; ctx.fillStyle = '#d8d8d8'; ctx.fillRect(X(27.5), py, X(4186) - X(27.5), 8); ctx.fillStyle = '#1f2933'; ctx.textAlign = 'right'; ctx.fillText('ピアノ', L - 6, py + 4);
  // クラスの結果
  const C = parseCls(), hy = H - 30;
  C.forEach((f, i) => { ctx.fillStyle = 'rgba(208,64,43,0.6)'; ctx.beginPath(); ctx.arc(X(f), hy - (i % 5) * 5, 3, 0, 7); ctx.fill(); });
  // 今の音・自分の結果
  ctx.strokeStyle = COLORS.red; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(fq()), 4); ctx.lineTo(X(fq()), H - 18); ctx.stroke(); ctx.lineWidth = 1;
  if (state.lost) { ctx.fillStyle = '#1f2933'; ctx.beginPath(); ctx.moveTo(X(state.lost), hy - 30); ctx.lineTo(X(state.lost) - 6, hy - 40); ctx.lineTo(X(state.lost) + 6, hy - 40); ctx.fill(); ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText('自分', X(state.lost), hy - 41); }
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', f = fq(), C = parseCls(), T = state.trials.filter((t) => t.f === f), right = T.filter((t) => t.ok).length;
  $('fR').value = state.lf; $('fV').textContent = `${f.toLocaleString('ja-JP')} Hz`; $('gR').value = state.g; $('gV').textContent = `${Math.round((state.g / 0.05) * 100)}%`;
  const ageGuess = state.lost ? (AGE.find(([, u]) => state.lost >= u) || [80])[0] : null;
  const mean = C.length ? C.reduce((a, b) => a + b, 0) / C.length : null;
  $('stats').innerHTML = [['今の音', `${f.toLocaleString('ja-JP')} Hz`], ['自分の限界', state.lost ? `${state.lost.toLocaleString('ja-JP')} Hz` : '—'], ['この高さのテスト', T.length ? `${right}/${T.length} 回 正解` : '—'], ['クラスの平均', hide ? '？' : mean ? `${Math.round(mean).toLocaleString('ja-JP')} Hz（${C.length} 人）` : '—']].map(([k, v]) => `<div class="stat"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
  $('calc').innerHTML = `${f.toLocaleString('ja-JP')} Hz の音は、1 秒に ${f.toLocaleString('ja-JP')} 回ふるえる。音の速さ 340 m/秒 なので、波長 ＝ 340 ÷ ${f} ＝ ${(340 / f * 100).toFixed(f > 3400 ? 2 : 1)} cm<br>${f >= 1000 ? `ラ（440 Hz）の ${(f / 440).toFixed(1)} 倍 ＝ ${(Math.log2(f / 440)).toFixed(1)} オクターブ上` : `ラ（440 Hz）の ${(f / 440).toFixed(2)} 倍`}${!hide && ageGuess !== null ? `<br>年れいの目安では、${ageGuess} 才くらいの人の上限と同じくらい（個人差が大きく、スピーカーの性能でも変わる）` : ''}`;
  redraw();
}
const sweep = loop((dt) => { state.lf = Math.min(4.32, state.lf + (dt / 1000) * Math.log10(1.06)); try { if (osc) osc.frequency.setValueAtTime(fq(), ac.currentTime); } catch (e) { /* なし */ } render(); if (state.lf >= 4.32) return false; });
$('fR').addEventListener('input', (e) => { state.lf = Number(e.target.value); try { if (osc) osc.frequency.setValueAtTime(fq(), ac.currentTime); } catch (er) { /* なし */ } render(); });
$('gR').addEventListener('input', (e) => { state.g = Math.min(0.05, Number(e.target.value)); try { if (gain) gain.gain.setValueAtTime(state.g, ac.currentTime); } catch (er) { /* なし */ } render(); });
$('playBtn').addEventListener('click', () => play());
$('stopBtn').addEventListener('click', () => { stop(); render(); });
$('sweepBtn').addEventListener('click', () => { state.lf = Math.log10(8000); play(); sweep.start(); render(); });
$('lostBtn').addEventListener('click', () => { state.lost = fq(); stop(); render(); });
$('trialBtn').addEventListener('click', () => { const on = Math.random() < 0.5; state.cur = { f: fq(), on }; if (on) play(fq(), 1.2); else stop(); $('trial').textContent = `${fq().toLocaleString('ja-JP')} Hz のテスト。聞こえた？`; });
const answer = (yes) => { if (!state.cur) return; const ok = yes === state.cur.on; state.trials.push({ ...state.cur, ok }); $('trial').textContent = `${ok ? '正解' : 'ざんねん'}：さっきは音が${state.cur.on ? '出ていた' : '出ていなかった'}。`; state.cur = null; render(); };
$('yesBtn').addEventListener('click', () => answer(true));
$('noBtn').addEventListener('click', () => answer(false));
$('clsIn').addEventListener('input', render);
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('hearing-range', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    stop();
    if (num(v.freq) !== null) state.lf = Math.log10(Math.max(20, Math.min(20900, num(v.freq))));
    if (v.cls) $('clsIn').value = v.cls.trim() === '-' ? '' : String(v.cls).replace(/\s*\/\s*/g, '\n');
  }
  render();
});
