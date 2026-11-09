'use strict';

/*
 * 声の「あいうえお」をつくる（フォルマント合成）。のこぎり波（声帯の音）を、F1・F2・F3 のバンドパスフィルタに並列に通して Web Audio で本当に鳴らす。母音の位置は日本語の成人の目安（男性の値を基準に、声の高さに応じて少し上げる）。
 */
const { $, canvas, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const V = [['あ', 750, 1200], ['い', 300, 2300], ['う', 350, 1350], ['え', 500, 1900], ['お', 500, 850]];
const state = { f0: 130, f1: 750, f2: 1200, quiz: null };
const lesson = { answer: 'show' };
const cv = $('cv'), cv2 = $('cv2');
const scale = () => 1 + Math.max(0, state.f0 - 130) / 600;
const nearest = (f1, f2) => V.map(([n, a, b]) => [n, Math.hypot(Math.log(f1 / (a * scale())), Math.log(f2 / (b * scale())))]).sort((x, y) => x[1] - y[1]);
const bp = (f, fc, bw) => 1 / Math.sqrt(1 + ((f * f - fc * fc) / (f * bw)) ** 2);
const env = (f) => 0.9 * bp(f, state.f1, 90) + 0.7 * bp(f, state.f2, 120) + 0.3 * bp(f, 2800 * scale(), 180);
let AC = null, nodes = [];
function play(f0, f1, f2) {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume?.(); nodes.forEach((n) => { try { n.stop(); } catch { /* 止まっている */ } }); nodes = [];
    const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime; o.type = 'sawtooth'; o.frequency.value = f0; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * 0.94, t + 0.8);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.05); g.gain.setValueAtTime(0.5, t + 0.7); g.gain.linearRampToValueAtTime(0, t + 0.9); g.connect(AC.destination);
    [[f1, 90, 1], [f2, 120, 0.6], [2800 * scale(), 180, 0.25]].forEach(([fc, bw, a]) => { const b = AC.createBiquadFilter(), gg = AC.createGain(); b.type = 'bandpass'; b.frequency.value = fc; b.Q.value = fc / bw; gg.gain.value = a; o.connect(b).connect(gg).connect(g); });
    o.start(t); o.stop(t + 0.95); nodes.push(o);
  } catch { /* 音が出せない */ }
}
let view = null, drag = false;
function draw() {
  const { ctx, W, H } = canvas(cv), L = 40, R = W - 10, T = 10, B = H - 30, X = (f2) => R - ((Math.log(f2) - Math.log(600)) / (Math.log(2800) - Math.log(600))) * (R - L), Y = (f1) => T + ((Math.log(f1) - Math.log(200)) / (Math.log(1000) - Math.log(200))) * (B - T); view = { X, Y, L, R, T, B };
  ctx.strokeStyle = '#5b6672'; ctx.strokeRect(L, T, R - L, B - T);
  ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; [800, 1200, 1800, 2500].forEach((f) => ctx.fillText(f, X(f), B + 3)); ctx.fillText('← F2（舌が前）　Hz', (L + R) / 2, B + 15); ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; [300, 500, 700, 900].forEach((f) => ctx.fillText(f, L - 3, Y(f)));
  ctx.save(); ctx.translate(10, (T + B) / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillText('F1（口を開く）↓', 0, 0); ctx.restore();
  if (lesson.answer === 'show') V.forEach(([n, a, b]) => { ctx.fillStyle = 'rgba(31,122,209,0.12)'; ctx.beginPath(); ctx.arc(X(b * scale()), Y(a * scale()), 26, 0, 7); ctx.fill(); ctx.fillStyle = COLORS.main; ctx.font = '700 20px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(n, X(b * scale()), Y(a * scale())); });
  ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(X(state.f2), Y(state.f1), 8, 0, 7); ctx.fill();
  // スペクトル
  const g = canvas(cv2), c = g.ctx, W2 = g.W, H2 = g.H, XX = (f) => 10 + (f / 4000) * (W2 - 20), YY = (v) => H2 - 16 - v * (H2 - 26);
  c.strokeStyle = '#e2703a'; c.lineWidth = 2; c.beginPath(); for (let f = 0; f <= 4000; f += 10) { const y = YY(env(f)); if (f) c.lineTo(XX(f), y); else c.moveTo(XX(f), y); } c.stroke(); c.lineWidth = 1;
  c.strokeStyle = COLORS.main; for (let k = 1; k * state.f0 <= 4000; k++) { const f = k * state.f0, a = env(f) / Math.sqrt(k); c.beginPath(); c.moveTo(XX(f), YY(0)); c.lineTo(XX(f), YY(a)); c.stroke(); }
  c.fillStyle = '#5b6672'; c.font = '10px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'top'; [0, 1000, 2000, 3000, 4000].forEach((f) => c.fillText(`${f} Hz`, XX(f), H2 - 13)); c.textAlign = 'left'; c.fillText('青＝声の倍音、オレンジ＝口のひびき方', 12, 2);
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', N = nearest(state.f1, state.f2);
  $('f0R').value = state.f0; $('f0V').textContent = `${state.f0} Hz`; $('f1R').value = state.f1; $('f1V').textContent = `${state.f1} Hz`; $('f2R').value = state.f2; $('f2V').textContent = `${state.f2} Hz`;
  $('near').innerHTML = hide ? '？' : `いちばん近いのは <b style="font-size:1.6em">${N[0][0]}</b>（2 番目は ${N[1][0]}）`;
  $('calc').innerHTML = `声の高さ ${state.f0} Hz の倍音：${[1, 2, 3, 4, 5].map((k) => `${k * state.f0}`).join('・')} … Hz<br>F1 ＝ ${state.f1} Hz の近くの倍音は ${Math.round(state.f1 / state.f0)} 倍音（${Math.round(state.f1 / state.f0) * state.f0} Hz）が強くなる<br>F2 ＝ ${state.f2} Hz の近くは ${Math.round(state.f2 / state.f0)} 倍音`;
  $('vbtn').innerHTML = V.map(([n]) => `<button class="btn" data-v="${n}" style="font-size:1.2rem">${n}</button>`).join('') + '<button class="btn" data-g="m">男性の声</button><button class="btn" data-g="f">女性の声</button>';
  redraw();
}
$('vbtn').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) { const v = V.find((x) => x[0] === b.dataset.v); state.f1 = Math.round(v[1] * scale()); state.f2 = Math.round(v[2] * scale()); render(); play(state.f0, state.f1, state.f2); return; } const g = e.target.closest('[data-g]'); if (g) { state.f0 = g.dataset.g === 'm' ? 120 : 230; render(); } });
$('playBtn').addEventListener('click', () => play(state.f0, state.f1, state.f2));
let R = rng(Date.now() % 9999);
$('quizBtn').addEventListener('click', () => { const v = R.pick(V); state.quiz = v[0]; $('quizOut').innerHTML = `聞こえた母音のボタンを押そう… ${V.map(([n]) => `<button class="btn" data-ans="${n}">${n}</button>`).join('')}`; play(state.f0, Math.round(v[1] * scale()), Math.round(v[2] * scale())); });
$('quizOut').addEventListener('click', (e) => { const b = e.target.closest('[data-ans]'); if (!b || !state.quiz) return; $('quizOut').innerHTML = b.dataset.ans === state.quiz ? `<span class="pill ok">正解！</span> 「${state.quiz}」` : `<span class="pill warn">ちがう</span> 正解は「${state.quiz}」`; state.quiz = null; });
['f0', 'f1', 'f2'].forEach((k) => $(`${k}R`).addEventListener('input', (e) => { state[k] = Math.round(Number(e.target.value)); render(); }));
const setFrom = (e) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, { L, R: Rr, T, B } = view; state.f2 = Math.round(Math.exp(Math.log(600) + ((Rr - x) / (Rr - L)) * (Math.log(2800) - Math.log(600)))); state.f1 = Math.round(Math.exp(Math.log(200) + ((y - T) / (B - T)) * (Math.log(1000) - Math.log(200)))); state.f2 = Math.max(600, Math.min(2800, state.f2)); state.f1 = Math.max(200, Math.min(1000, state.f1)); render(); };
cv.addEventListener('pointerdown', (e) => { if (!view) return; drag = true; cv.setPointerCapture?.(e.pointerId); setFrom(e); });
cv.addEventListener('pointermove', (e) => { if (drag) setFrom(e); });
['pointerup', 'pointercancel'].forEach((t) => cv.addEventListener(t, () => { if (drag) play(state.f0, state.f1, state.f2); drag = false; }));
cv.style.touchAction = 'none';
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('vowel-formant', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (num(v.f0)) state.f0 = num(v.f0); if (v.vowel) { const x = V.find((q) => q[0] === v.vowel); if (x) { state.f1 = Math.round(x[1] * scale()); state.f2 = Math.round(x[2] * scale()); } } }
  render();
});
