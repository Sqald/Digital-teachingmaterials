'use strict';

/*
 * 同時に話しても聞き分けられる（CDMA）。8 チップのウォルシュ符号（アダマール行列の行）か乱数の ±1 符号で、各人のビットを拡散して足し合わせ、受信側で相関（内積÷8）をとって本当に取り出す。
 */
const { $, canvas, seg, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const N = 8, NB = 4, NAMES = ['A さん', 'B さん', 'C さん', 'D さん'], COL = ['#1f7ad1', '#e2703a', '#23885b', '#8e44ad'];
const H8 = (() => { let H = [[1]]; while (H.length < N) H = [...H.map((r) => [...r, ...r]), ...H.map((r) => [...r, ...r.map((x) => -x)])]; return H; })();
const RAND = (() => { const R = rng(31); return [0, 1, 2, 3].map(() => Array.from({ length: N }, () => (R() < 0.5 ? -1 : 1))); })();
const state = { bits: [[1, 0, 1, 1], [0, 1, 1, 0], [1, 1, 0, 0], [0, 0, 1, 1]], users: 3, code: 'walsh', rx: 0, noise: 0, seed: 1 };
const lesson = { answer: 'show' };
const cv = $('cv');
const codeOf = (u) => (state.code === 'walsh' ? H8[u + 1] : RAND[u]);
function channel() {
  const R = rng(500 + state.seed), out = [];
  for (let b = 0; b < NB; b++) for (let c = 0; c < N; c++) { let s = 0; for (let u = 0; u < state.users; u++) s += (state.bits[u][b] ? 1 : -1) * codeOf(u)[c]; out.push(s + state.noise * R.normal()); }
  return out;
}
function despread(ch, u) { const code = codeOf(u); return Array.from({ length: NB }, (_, b) => { let s = 0; for (let c = 0; c < N; c++) s += ch[b * N + c] * code[c]; return s / N; }); }
function draw() {
  const { ctx, W, H } = canvas(cv), ch = channel(), hide = lesson.answer !== 'show', L = Math.min(96, W * 0.2), Rr = W - 8, X = (i) => L + (i / (NB * N)) * (Rr - L);
  const rows = state.users + 2, rh = (H - 10) / rows;
  const wave = (y0, h, data, color, amp, label) => {
    ctx.fillStyle = COLORS.ink; ctx.font = '11px sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(label, L - 6, y0 + h / 2);
    ctx.strokeStyle = '#eef0f2'; ctx.beginPath(); ctx.moveTo(L, y0 + h / 2); ctx.lineTo(Rr, y0 + h / 2); ctx.stroke();
    for (let b = 1; b < NB; b++) { ctx.strokeStyle = '#c4ccd4'; ctx.beginPath(); ctx.moveTo(X(b * N), y0); ctx.lineTo(X(b * N), y0 + h); ctx.stroke(); }
    ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath(); data.forEach((v, i) => { const y = y0 + h / 2 - (v / amp) * (h / 2 - 4); if (i) ctx.lineTo(X(i), y); else ctx.moveTo(X(i), y); ctx.lineTo(X(i + 1), y); }); ctx.stroke(); ctx.lineWidth = 1;
  };
  for (let u = 0; u < state.users; u++) { const d = []; for (let b = 0; b < NB; b++) for (let c = 0; c < N; c++) d.push((state.bits[u][b] ? 1 : -1) * codeOf(u)[c]); wave(4 + u * rh, rh - 6, d, COL[u], 1.2, NAMES[u]); ctx.fillStyle = COL[u]; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; for (let b = 0; b < NB; b++) ctx.fillText(state.bits[u][b], X(b * N + N / 2), 4 + u * rh - 2); }
  const amp = Math.max(4, ...ch.map(Math.abs)); wave(4 + state.users * rh, rh - 6, ch, '#1f2933', amp, 'まざった電波');
  if (!hide) { const d = despread(ch, state.rx), y0 = 4 + (state.users + 1) * rh, h = rh - 6; ctx.fillStyle = COLORS.ink; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(`${NAMES[state.rx]}の符号で`, L - 6, y0 + h / 2); ctx.strokeStyle = '#eef0f2'; ctx.beginPath(); ctx.moveTo(L, y0 + h / 2); ctx.lineTo(Rr, y0 + h / 2); ctx.stroke(); d.forEach((v, b) => { const x0 = X(b * N) + 6, x1 = X(b * N + N) - 6, y = y0 + h / 2 - (Math.max(-1.6, Math.min(1.6, v)) / 1.6) * (h / 2 - 4); ctx.fillStyle = v > 0 ? 'rgba(35,136,91,0.7)' : 'rgba(192,57,43,0.7)'; ctx.fillRect(x0, Math.min(y, y0 + h / 2), x1 - x0, Math.abs(y - (y0 + h / 2))); ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center'; ctx.fillText(`${v.toFixed(2)} → ${v > 0 ? 1 : 0}`, (x0 + x1) / 2, y0 + h / 2 + (v > 0 ? 10 : -10)); }); }
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', ch = channel(), u = state.rx, d = despread(ch, u), code = codeOf(u);
  $('users').innerHTML = NAMES.slice(0, state.users).map((n, k) => `<div class="urow"><span class="nm" style="color:${COL[k]}">${n}</span><span class="bits">${state.bits[k].map((b, j) => `<button class="btn" data-u="${k}" data-b="${j}" aria-label="${n}の ${j + 1} ビット目">${b}</button>`).join('')}</span><span class="cd">符号 ${codeOf(k).map((x) => (x > 0 ? '+' : '−')).join('')}</span></div>`).join('');
  $('rxSeg').innerHTML = NAMES.map((n, k) => `<button data-v="${k}" class="${k === state.rx ? 'active' : ''}">${n}を聞く</button>`).join('');
  $('nR').value = state.noise; $('nV').textContent = state.noise.toFixed(2); $('uR').value = state.users; $('uV').textContent = `${state.users} 人`;
  $('sTx').textContent = u < state.users ? state.bits[u].join('') : '（送っていない）';
  $('sRx').textContent = hide ? '？' : d.map((v) => (Math.abs(v) < 0.3 ? '?' : v > 0 ? 1 : 0)).join('');
  const ok = u < state.users && d.every((v, b) => (v > 0 ? 1 : 0) === state.bits[u][b] && Math.abs(v) >= 0.3);
  $('sRx').className = `v mono ${hide ? '' : ok ? 'good' : 'bad'}`;
  $('calc').innerHTML = hide ? '予想してから開こう。' : `1 ビット目：まざった電波 [${ch.slice(0, N).map((x) => (Number.isInteger(x) ? x : x.toFixed(1))).join(', ')}]<br>× ${NAMES[u]}の符号 [${code.join(', ')}]<br>＝ ${ch.slice(0, N).map((x, c) => (x * code[c]).toFixed(Number.isInteger(x) ? 0 : 1)).join(' ＋ ')}<br>＝ ${(d[0] * N).toFixed(2)} → ÷ 8 ＝ <b>${d[0].toFixed(2)}</b>（＋ なら 1、− なら 0）${u >= state.users ? '<br>この人は送っていないので、ほぼ 0 になる。' : ''}`;
  const C = [0, 1, 2, 3].map(codeOf);
  $('orth').innerHTML = `<tr><th></th>${NAMES.map((n) => `<th>${n.slice(0, 1)}</th>`).join('')}</tr>${C.map((a, i) => `<tr><th>${NAMES[i].slice(0, 1)}</th>${C.map((b) => { const v = a.reduce((s, x, k) => s + x * b[k], 0) / N; return `<td class="num ${v === 0 ? 'good' : ''}">${Number.isInteger(v) ? v : v.toFixed(2)}</td>`; }).join('')}</tr>`).join('')}`;
  redraw();
}
$('users').addEventListener('click', (e) => { const b = e.target.closest('[data-u]'); if (!b) return; const u = Number(b.dataset.u), j = Number(b.dataset.b); state.bits[u][j] ^= 1; render(); });
$('rxSeg').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b) return; state.rx = Number(b.dataset.v); render(); });
const setCode = seg('codeSeg', (v) => { state.code = v; render(); });
$('nR').addEventListener('input', (e) => { state.noise = Number(e.target.value); render(); });
$('uR').addEventListener('input', (e) => { state.users = Math.round(Number(e.target.value)); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('cdma-codes', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.code) { state.code = v.code; setCode(v.code); } if (num(v.noise) !== null) state.noise = num(v.noise); if (num(v.users)) state.users = Math.max(1, Math.min(4, Math.round(num(v.users)))); if (num(v.rx)) state.rx = Math.max(0, Math.min(3, Math.round(num(v.rx)) - 1)); }
  render();
});
