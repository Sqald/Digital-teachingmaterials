'use strict';

/*
 * ヴィジュネル暗号を解読する。暗号文を鍵の長さ L ごとの列に分けて一致指数（IC）を本当に計算し、各列はカイ二乗で英語の文字の割合に一番近いずらし量を選ぶ。英文は教材用に書いたもの。
 */
const { $, canvas, num, esc } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const EN = [8.2, 1.5, 2.8, 4.3, 12.7, 2.2, 2.0, 6.1, 7.0, 0.15, 0.77, 4.0, 2.4, 6.7, 7.5, 1.9, 0.095, 6.0, 6.3, 9.1, 2.8, 0.98, 2.4, 0.15, 2.0, 0.074];
const TX = { school: ['学校の話', 'Every morning the students walk to school along the river. They talk about music, games and the homework that they did not finish. In the classroom the teacher writes a secret message on the board and asks them to find the hidden key. Some students count the letters, others look for words that repeat. After a long time one student shouts that the key has five letters, and the whole class begins to read the message together. It says that tomorrow there will be no test, and everyone cheers. The teacher smiles because the real lesson was about how even a clever code can be broken when people work together and think carefully about patterns.'], space: ['宇宙の話', 'The night sky has always made people curious. Long ago sailors used the stars to find their way across the ocean, and farmers watched the moon to decide when to plant their seeds. Today we send small robots to other planets and they send pictures back to the earth. The signals travel for many minutes and must be protected from noise. Engineers add extra bits so that mistakes can be found and corrected. Perhaps one day students like you will design the systems that let people talk with friends on the moon, and they will need to understand both how to hide a message and how to make sure it arrives safely.'] };
const state = { key: 'LEMON', tx: 'school', L: 5, guess: [], col: 0 };
const lesson = { answer: 'show' };
const cv = $('cv'), cv2 = $('cv2');
const letters = (s) => s.toUpperCase().replace(/[^A-Z]/g, '');
function enc(p, k) { const K = letters(k) || 'A'; let j = 0; return [...p].map((ch) => { const u = ch.toUpperCase(), c = u.charCodeAt(0) - 65; if (c < 0 || c > 25) return ch; const r = String.fromCharCode(65 + ((c + K.charCodeAt(j % K.length) - 65) % 26)); j++; return r; }).join(''); }
function dec(cTxt, K) { let j = 0; return [...cTxt].map((ch) => { const c = ch.charCodeAt(0) - 65; if (c < 0 || c > 25) return ch; const r = String.fromCharCode(97 + ((c - K[j % K.length] + 26) % 26)); j++; return r; }).join(''); }
const CT = () => enc(TX[state.tx][1], state.key);
function ic(s) { const n = s.length, f = Array(26).fill(0); [...s].forEach((c) => f[c.charCodeAt(0) - 65]++); return n > 1 ? f.reduce((a, x) => a + x * (x - 1), 0) / (n * (n - 1)) : 0; }
const cols = (s, L) => Array.from({ length: L }, (_, k) => [...s].filter((_, i) => i % L === k).join(''));
const avgIc = (s, L) => cols(s, L).reduce((a, c) => a + ic(c), 0) / L;
function chi(col, sh) { const f = Array(26).fill(0); [...col].forEach((c) => f[(c.charCodeAt(0) - 65 - sh + 26) % 26]++); return f.reduce((a, x, i) => { const e = (EN[i] / 100) * col.length; return a + (x - e) ** 2 / e; }, 0); }
const bestShift = (col) => { let b = 0; for (let s = 1; s < 26; s++) if (chi(col, s) < chi(col, b)) b = s; return b; };
function draw() {
  const { ctx, W, H } = canvas(cv), s = letters(CT()), hide = lesson.answer !== 'show', bw = (W - 40) / 12, Y = (v) => H - 16 - (v / 0.08) * (H - 26);
  ctx.strokeStyle = '#23885b'; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(30, Y(0.066)); ctx.lineTo(W - 4, Y(0.066)); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText('0.066', 28, Y(0.066)); ctx.fillText('0.038', 28, Y(0.038));
  for (let L = 1; L <= 12; L++) { const v = avgIc(s, L), x = 34 + (L - 1) * bw; ctx.fillStyle = L === state.L ? COLORS.warm : '#9aa5b1'; if (!hide || L === state.L) ctx.fillRect(x + 3, Y(v), bw - 6, H - 16 - Y(v)); ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(L, x + bw / 2, H - 13); }
  const g = canvas(cv2), c = g.ctx, W2 = g.W, H2 = g.H, col = cols(s, state.L)[state.col] || '', f = Array(26).fill(0), sh = state.guess[state.col] || 0; [...col].forEach((ch) => f[(ch.charCodeAt(0) - 65 - sh + 26) % 26]++);
  const b2 = (W2 - 10) / 26, mx = Math.max(1, ...f.map((x) => x / Math.max(1, col.length) * 100), ...EN);
  f.forEach((x, i) => { const p = (x / Math.max(1, col.length)) * 100, h = (p / mx) * (H2 - 24); c.fillStyle = COLORS.main; c.fillRect(5 + i * b2 + 1, H2 - 14 - h, b2 / 2, h); const e = (EN[i] / mx) * (H2 - 24); c.fillStyle = '#c4ccd4'; c.fillRect(5 + i * b2 + b2 / 2, H2 - 14 - e, b2 / 2 - 1, e); c.fillStyle = '#5b6672'; c.font = '9px ui-monospace, monospace'; c.textAlign = 'center'; c.fillText(String.fromCharCode(97 + i), 5 + (i + 0.5) * b2, H2 - 3); });
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', ct = CT(), s = letters(ct);
  while (state.guess.length < state.L) state.guess.push(0); state.guess.length = state.L; if (state.col >= state.L) state.col = 0;
  $('ct').textContent = ct; $('lR').value = state.L; $('lV').textContent = `${state.L} 文字`;
  $('keyrow').innerHTML = state.guess.map((g, k) => `<div class="kc"><button class="btn" data-up="${k}" aria-label="${k + 1} 文字目を次へ">▲</button><b style="${k === state.col ? 'color:#e2703a' : ''}" data-col="${k}">${String.fromCharCode(65 + g)}</b><button class="btn" data-dn="${k}" aria-label="${k + 1} 文字目を前へ">▼</button></div>`).join('');
  $('pt').textContent = dec(ct, state.guess);
  $('calc').innerHTML = hide ? '一番高いのはどの長さ？ 予想してから開こう。' : `長さ ${state.L}：${state.L} 個の列に分けて、それぞれの IC の平均 ＝ <b>${avgIc(s, state.L).toFixed(4)}</b><br>IC ＝ Σ n(n−1) ÷ (N(N−1))（同じ文字を 2 つ選ぶ確率）<br>でたらめな文字なら 1/26 ≒ 0.038、英語なら約 0.066`;
  $('colNote').textContent = `${state.col + 1} 文字目の列（${cols(s, state.L)[state.col].length} 文字）を ${String.fromCharCode(65 + state.guess[state.col])} でもどした文字の割合（青）と、英語の割合（灰）`;
  redraw();
}
$('keyrow').addEventListener('click', (e) => { const u = e.target.closest('[data-up]'), d = e.target.closest('[data-dn]'), c = e.target.closest('[data-col]'); if (u) { const k = Number(u.dataset.up); state.guess[k] = (state.guess[k] + 1) % 26; state.col = k; } if (d) { const k = Number(d.dataset.dn); state.guess[k] = (state.guess[k] + 25) % 26; state.col = k; } if (c) state.col = Number(c.dataset.col); render(); });
$('autoBtn').addEventListener('click', () => { const s = letters(CT()); state.guess = cols(s, state.L).map(bestShift); render(); });
$('keyIn').addEventListener('input', (e) => { const k = letters(e.target.value).slice(0, 12); if (k) { state.key = k; render(); } });
$('txSel').innerHTML = Object.entries(TX).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('txSel').addEventListener('change', (e) => { state.tx = e.target.value; render(); });
$('lR').addEventListener('input', (e) => { state.L = Math.round(Number(e.target.value)); render(); });
new ResizeObserver(redraw).observe(cv);
$('keyIn').value = state.key; render();
window.Steps.init('vigenere-break', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.key) { state.key = letters(v.key) || state.key; $('keyIn').value = state.key; } if (num(v.L)) state.L = num(v.L); if (v.reset) state.guess = []; if (v.auto) { const s = letters(CT()); state.guess = cols(s, state.L).map(bestShift); } }
  render();
});
