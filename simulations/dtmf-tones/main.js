'use strict';

/*
 * 電話のピポパ（DTMF）。8000 Hz でサンプリングした 2 つの正弦波（＋雑音）を、Goertzel 法で 8 つの周波数の強さに本当に分けてボタンを判定する。マイクの音も同じ方法で調べる。
 */
const { $, canvas, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const ROWS = [697, 770, 852, 941], COLS = [1209, 1336, 1477, 1633];
const KEYS = [['1', '2', '3', 'A'], ['4', '5', '6', 'B'], ['7', '8', '9', 'C'], ['*', '0', '#', 'D']];
const FS = 8000;
const state = { key: '5', noise: 0, len: 205, sound: true, presses: 0, sig: null, res: null, dial: '' };
const lesson = { answer: 'show' };
const cv = $('cv');
const where = (k) => { for (let r = 0; r < 4; r++) { const c = KEYS[r].indexOf(k); if (c >= 0) return [r, c]; } return null; };
function makeSig(k, n, noise, seed) {
  const [r, c] = where(k), R = rng(seed), x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = 0.5 * Math.sin(2 * Math.PI * ROWS[r] * i / FS) + 0.5 * Math.sin(2 * Math.PI * COLS[c] * i / FS) + noise * 0.5 * R.normal();
  return x;
}
// Goertzel 法：1 つの周波数の強さ（振幅にそろえる）
function goertzel(x, f, fs) {
  const w = 2 * Math.cos(2 * Math.PI * f / fs); let s1 = 0, s2 = 0;
  for (let i = 0; i < x.length; i++) { const s = x[i] + w * s1 - s2; s2 = s1; s1 = s; }
  return Math.sqrt(Math.max(0, s1 * s1 + s2 * s2 - w * s1 * s2)) / (x.length / 2);
}
function detect(x, fs) {
  const rm = ROWS.map((f) => goertzel(x, f, fs)), cm = COLS.map((f) => goertzel(x, f, fs));
  const pick = (m) => { const o = m.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]); return { i: o[0][1], v: o[0][0], ratio: o[0][0] / Math.max(1e-9, o[1][0]) }; };
  const r = pick(rm), c = pick(cm), sure = r.v > 0.2 && c.v > 0.2 && r.ratio >= 1.4 && c.ratio >= 1.4;
  return { rm, cm, r, c, key: KEYS[r.i][c.i], sure };
}
let AC = null;
function ac() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume?.(); return AC; } catch { return null; } }
function beep(k, at, dur) {
  if (!state.sound) return; const a = ac(); if (!a) return; const [r, c] = where(k), t = a.currentTime + 0.03 + at;
  [ROWS[r], COLS[c]].forEach((f) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12, t + 0.005); g.gain.setValueAtTime(0.12, t + dur - 0.01); g.gain.linearRampToValueAtTime(0, t + dur); o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02); });
}
function press(k, play) {
  state.key = k; state.presses++;
  state.sig = makeSig(k, state.len, state.noise, 1000 + state.presses);
  state.res = detect(state.sig, FS);
  if (play) beep(k, 0, 0.18);
  document.querySelectorAll('#pad button').forEach((b) => b.classList.toggle('on', b.dataset.k === k));
  render();
}
function draw() {
  const { ctx, W, H } = canvas(cv), x = state.sig; if (!x) return;
  const h1 = H * 0.42;
  ctx.fillStyle = COLORS.ink; ctx.font = '12px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.fillText(`音の波（${x.length} サンプル ＝ ${(x.length / FS * 1000).toFixed(1)} ミリ秒）`, 6, 2);
  const mid = h1 / 2 + 10, A = h1 / 2 - 12; let mx = 1; for (const v of x) mx = Math.max(mx, Math.abs(v));
  ctx.strokeStyle = '#e6e9ed'; ctx.beginPath(); ctx.moveTo(6, mid); ctx.lineTo(W - 6, mid); ctx.stroke();
  ctx.strokeStyle = COLORS.main; ctx.lineWidth = 1.2; ctx.beginPath();
  x.forEach((v, i) => { const px = 6 + (i / (x.length - 1)) * (W - 12), py = mid - (v / mx) * A; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }); ctx.stroke(); ctx.lineWidth = 1;
  const R = state.res, all = [...ROWS.map((f, i) => [f, R.rm[i], R.r.i === i]), ...COLS.map((f, i) => [f, R.cm[i], R.c.i === i])];
  const top = h1 + 26, bot = H - 22, bw = (W - 20) / 8, ymax = Math.max(0.6, ...all.map((a) => a[1]));
  ctx.fillText('8 つの高さの強さ（左 4 つ＝行、右 4 つ＝列）', 6, h1 + 6);
  all.forEach(([f, v, best], i) => { const bh = (v / ymax) * (bot - top), px = 10 + i * bw; ctx.fillStyle = best ? (i < 4 ? COLORS.main : COLORS.warm) : '#c4ccd4'; ctx.fillRect(px + 6, bot - bh, bw - 12, bh); ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(`${f}`, px + bw / 2, bot + 3); });
  ctx.strokeStyle = '#b4471a'; ctx.setLineDash([4, 3]); const ty = bot - (0.2 / ymax) * (bot - top); ctx.beginPath(); ctx.moveTo(10, ty); ctx.lineTo(W - 10, ty); ctx.stroke(); ctx.setLineDash([]);
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', R = state.res, [r, c] = where(state.key);
  $('nR').value = state.noise; $('nV').textContent = state.noise.toFixed(1); $('lenR').value = state.len; $('lenV').textContent = `${state.len}`;
  $('lenNote').textContent = `${state.len} サンプル ＝ ${(state.len / FS * 1000).toFixed(1)} ミリ秒。見分けられる高さの差はおよそ 8000 ÷ ${state.len} ≒ ${Math.round(FS / state.len)} Hz（行どうしの差は 73〜89 Hz）`;
  $('soundC').checked = state.sound;
  $('sKey').textContent = state.key;
  $('sDec').textContent = hide ? '？' : R.sure ? R.key : `？（${R.key} かも）`;
  $('sDec').className = `v ${hide ? '' : R.sure && R.key === state.key ? 'good' : 'bad'}`;
  $('calc').innerHTML = `「${state.key}」＝ 行の音 ${ROWS[r]} Hz ＋ 列の音 ${COLS[c]} Hz<br>${hide ? '聞き取った強さは、予想してから開こう。' : `一番強い行 ${ROWS[R.r.i]} Hz（強さ ${R.r.v.toFixed(2)}、2 番目の ${R.r.ratio.toFixed(1)} 倍）<br>一番強い列 ${COLS[R.c.i]} Hz（強さ ${R.c.v.toFixed(2)}、2 番目の ${R.c.ratio.toFixed(1)} 倍）<br>${R.sure ? `→ <b>${R.key}</b>` : '→ 差が小さいので自信がない（強さ 0.2 以上・2 番目の 1.4 倍以上で決める）'}`}`;
  redraw();
}
// ダイヤル：番号を順に鳴らして、1 つずつ聞き取る
function dial() {
  const digits = [...state.dial].filter((k) => where(k)); if (!digits.length) { $('dialOut').textContent = '0〜9 と * # A〜D でダイヤルできる。'; return; }
  let got = '', okN = 0;
  digits.forEach((k, i) => { state.presses++; const d = detect(makeSig(k, state.len, state.noise, 5000 + state.presses), FS); const g = d.sure ? d.key : '？'; got += g; if (g === k) okN++; beep(k, i * 0.16, 0.1); });
  const hide = lesson.answer !== 'show';
  $('dialOut').innerHTML = `ダイヤル：<span class="dial">${digits.join('')}</span><br>聞き取り：<span class="dial">${hide ? '？' : got}</span>${hide ? '' : `　${okN} ／ ${digits.length} 個正しい`}`;
}
// マイク
let mic = null, micLoop = 0, micLast = '', micText = '';
async function micStart() {
  const a = ac(); if (!a || !navigator.mediaDevices?.getUserMedia) { $('micOut').textContent = 'この端末ではマイクが使えない。'; return; }
  try {
    const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } });
    const src = a.createMediaStreamSource(st), an = a.createAnalyser(); an.fftSize = 2048; src.connect(an);
    mic = { st, an, buf: new Float32Array(an.fftSize) }; micText = ''; micLast = ''; $('micOut').textContent = '聞いています…';
    const tick = () => { if (!mic) return; mic.an.getFloatTimeDomainData(mic.buf); let e = 0; for (const v of mic.buf) e += v * v; const rms = Math.sqrt(e / mic.buf.length); const d = detect(mic.buf, a.sampleRate); const k = rms > 0.01 && d.r.v > rms * 0.5 && d.c.v > rms * 0.5 && d.r.ratio > 2 && d.c.ratio > 2 ? d.key : ''; if (k && k !== micLast) { micText += k; $('micOut').textContent = micText; } micLast = k; micLoop = requestAnimationFrame(tick); };
    tick();
  } catch { $('micOut').textContent = 'マイクを使えなかった（許可されていないか、マイクがない）。'; }
}
function micStop() { if (mic) { mic.st.getTracks().forEach((t) => t.stop()); mic = null; cancelAnimationFrame(micLoop); } }
$('pad').innerHTML = '<span></span>' + COLS.map((f) => `<span class="f">${f} Hz</span>`).join('') + KEYS.map((row, r) => `<span class="f">${ROWS[r]} Hz</span>` + row.map((k) => `<button data-k="${k}" class="${/[A-D]/.test(k) ? 'ext' : ''}" aria-label="${k} のボタン">${k}</button>`).join('')).join('');
$('pad').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) press(b.dataset.k, true); });
$('nR').addEventListener('input', (e) => { state.noise = Number(e.target.value); press(state.key, false); });
$('lenR').addEventListener('input', (e) => { state.len = Math.round(Number(e.target.value)); press(state.key, false); });
$('soundC').addEventListener('change', (e) => { state.sound = e.target.checked; });
$('dialIn').addEventListener('input', (e) => { state.dial = e.target.value.toUpperCase(); });
$('dialBtn').addEventListener('click', dial);
$('micBtn').addEventListener('click', micStart);
$('micStop').addEventListener('click', micStop);
new ResizeObserver(redraw).observe(cv);
state.dial = '0312345678'; $('dialIn').value = state.dial;
press('5', false);
window.Steps.init('dtmf-tones', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (num(v.noise) !== null) state.noise = num(v.noise);
    if (num(v.len)) state.len = Math.max(40, Math.min(800, Math.round(num(v.len))));
    if (v.dial) { state.dial = v.dial.toUpperCase(); $('dialIn').value = v.dial; }
    $('dialOut').textContent = '';
    press(v.key || state.key, false);
  }
  render();
});
