'use strict';

/*
 * 音ゲーの判定とタイミング。拍の時刻と押した時刻の差を performance.now() で本当に測り、調整量を引いて PERFECT・GREAT・GOOD・MISS を判定する。平均とばらつき（標準偏差）を出す。「コンピュータに打たせる」は、遅れ 45 ms・ばらつき 25 ms の人をまねした乱数で打つ。
 */
const { $, canvas, rng, loop, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const NB = 16;
const state = { bpm: 120, off: 0, perf: 30, t0: null, beats: [], hits: [], running: false };
const lesson = { answer: 'show' };
const cv = $('cv'), cv2 = $('cv2');
const judge = (e) => { const a = Math.abs(e); return a <= state.perf ? 'PERFECT' : a <= state.perf * 2 ? 'GREAT' : a <= state.perf * 3.5 ? 'GOOD' : 'MISS'; };
const errs = () => state.hits.map((h) => h.raw - state.off);
let AC = null;
function click(t) { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const o = AC.createOscillator(), g = AC.createGain(), at = AC.currentTime + Math.max(0, (t - performance.now()) / 1000); o.frequency.value = 1000; g.gain.setValueAtTime(0.2, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.06); o.connect(g).connect(AC.destination); o.start(at); o.stop(at + 0.07); } catch { /* 音が出せない */ } }
function start() { const iv = 60000 / state.bpm; state.t0 = performance.now() + 1200; state.beats = Array.from({ length: NB }, (_, i) => state.t0 + i * iv); state.hits = []; state.running = true; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume?.(); } catch { /* なし */ } state.beats.forEach(click); anim.start(); render(); }
function hit(t) { if (!state.running && !state.beats.length) return; const iv = 60000 / state.bpm; let bi = -1, bd = Infinity; state.beats.forEach((b, i) => { const d = Math.abs(t - b); if (d < bd) { bd = d; bi = i; } }); if (bd > iv / 2 || state.hits.some((h) => h.i === bi)) return; state.hits.push({ i: bi, raw: t - state.beats[bi] }); const j = judge(t - state.beats[bi] - state.off); $('judge').innerHTML = `<span style="color:${j === 'PERFECT' ? '#e2a400' : j === 'MISS' ? '#c0392b' : '#1f7ad1'}">${j}</span> ${Math.round(t - state.beats[bi] - state.off)} ms`; render(); }
const anim = loop(() => { redraw(); if (state.beats.length && performance.now() > state.beats[NB - 1] + 600) { state.running = false; render(); return false; } });
function draw() {
  const { ctx, W, H } = canvas(cv), lineY = H * 0.8, now = performance.now(), speed = H / 1500, lx = W / 2;
  ctx.fillStyle = '#1f2933'; ctx.fillRect(lx - 60, 0, 120, H);
  ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(lx - 60, lineY); ctx.lineTo(lx + 60, lineY); ctx.stroke(); ctx.lineWidth = 1;
  state.beats.forEach((b, i) => { const y = lineY - (b + state.off - now) * speed; if (y < -20 || y > H + 20) return; const done = state.hits.some((h) => h.i === i); ctx.fillStyle = done ? 'rgba(226,112,58,0.3)' : COLORS.warm; ctx.fillRect(lx - 50, y - 8, 100, 16); });
  ctx.fillStyle = '#fff'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; if (!state.running && !state.hits.length) ctx.fillText('「スタート」を押そう', lx, H * 0.4);
}
function drawHist() {
  const { ctx, W, H } = canvas(cv2), E = errs(), L = 20, R = W - 10, X = (e) => L + ((e + 200) / 400) * (R - L), hide = lesson.answer !== 'show';
  [[3.5, '#f7e29c'], [2, '#cde8b5'], [1, '#fff4b8']].forEach(([k, c]) => { ctx.fillStyle = c; ctx.fillRect(X(-state.perf * k), 4, X(state.perf * k) - X(-state.perf * k), H - 20); });
  ctx.strokeStyle = '#1f2933'; ctx.beginPath(); ctx.moveTo(X(0), 4); ctx.lineTo(X(0), H - 16); ctx.stroke();
  const bins = Array(40).fill(0); E.forEach((e) => { const k = Math.floor((e + 200) / 10); if (k >= 0 && k < 40) bins[k]++; }); const mx = Math.max(1, ...bins);
  if (!hide) bins.forEach((n, k) => { if (!n) return; const h = (n / mx) * (H - 26); ctx.fillStyle = COLORS.main; ctx.fillRect(X(-200 + k * 10) + 1, H - 16 - h, X(10) - X(0) - 2, h); });
  ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; [-200, -100, 0, 100, 200].forEach((e) => ctx.fillText(`${e}`, X(e), H - 4)); ctx.textAlign = 'left'; ctx.fillText('はやい ←　ずれ（ms）　→ おそい', L, 12);
}
const redraw = redrawer(() => { draw(); drawHist(); });
function render() {
  const hide = lesson.answer !== 'show', E = errs(), n = E.length, m = n ? E.reduce((a, b) => a + b, 0) / n : 0, sd = n > 1 ? Math.sqrt(E.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)) : 0, P = E.filter((e) => judge(e) === 'PERFECT').length;
  $('bR').value = state.bpm; $('bV').textContent = state.bpm; $('oR').value = state.off; $('oV').textContent = `${state.off} ms`; $('pR').value = state.perf; $('pV').textContent = `±${state.perf} ms`;
  $('sP').textContent = hide ? '？' : `${P} ／ ${n}`; $('sM').textContent = hide || !n ? '—' : `${m >= 0 ? '+' : ''}${m.toFixed(0)} ms`; $('sS').textContent = hide || n < 2 ? '—' : `${sd.toFixed(0)} ms`;
  const rawM = n ? state.hits.reduce((a, h) => a + h.raw, 0) / n : 0;
  $('calc').innerHTML = hide ? '予想してから開こう。' : n ? `押したずれ（調整前）の平均 ＝ ${rawM.toFixed(1)} ms<br>今の調整 ${state.off} ms を引いた平均 ＝ ${m.toFixed(1)} ms、標準偏差 ${sd.toFixed(1)} ms<br>おすすめの調整 ≒ <b>${Math.round(rawM)} ms</b>（平均のずれをなくす）<br><span class="note">PERFECT ±${state.perf}、GREAT ±${state.perf * 2}、GOOD ±${Math.round(state.perf * 3.5)} ms</span>` : 'たたくと、ずれを記録する。';
  redraw();
}
$('startBtn').addEventListener('click', start);
$('autoBtn').addEventListener('click', () => { const R = rng(Date.now() % 9999), iv = 60000 / state.bpm; state.beats = Array.from({ length: NB }, (_, i) => 1000 + i * iv); state.hits = state.beats.map((b, i) => ({ i, raw: 45 + 25 * R.normal() })); state.running = false; $('judge').textContent = 'コンピュータが 16 回たたいた'; render(); });
const tap = $('tap');
tap.addEventListener('pointerdown', (e) => { e.preventDefault(); tap.classList.add('on'); hit(performance.now()); });
['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => tap.addEventListener(t, () => tap.classList.remove('on')));
document.addEventListener('keydown', (e) => { if (e.code !== 'Space' || e.repeat || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) return; e.preventDefault(); hit(performance.now()); });
$('bR').addEventListener('input', (e) => { state.bpm = Math.round(Number(e.target.value)); render(); });
$('oR').addEventListener('input', (e) => { state.off = Math.round(Number(e.target.value)); render(); });
$('pR').addEventListener('input', (e) => { state.perf = Math.round(Number(e.target.value)); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('rhythm-timing', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (num(v.bpm)) state.bpm = num(v.bpm); if (num(v.off) !== null) state.off = num(v.off); if (num(v.perf)) state.perf = num(v.perf); }
  render();
});
