'use strict';

const { hideable, COLORS, FONT, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const cv = $('plane'), ctx = cv.getContext('2d');
const setup = () => { const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, r.width, r.height); return [r.width, r.height]; };
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const slider = (id, key, state, upd, f = Number) => $(id).addEventListener('input', (e) => { state[key] = f(Number(e.target.value)); upd(); });
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const lcm = (a, b) => (a / gcd(a, b)) * b;
const fr = (n, d) => { if (d < 0) { n = -n; d = -d; } return d === 1 ? String(n) : `${n}/${d}`; };
const red = (n, d) => { const g = gcd(n, d); return [n / g, d / g]; };

/*
 * 探索のアルゴリズム（線形・二分）（情報Ⅰ (3)）
 * データは小さい順の n この数（1〜3 ずつふえる）。linear：左から順に開ける。binary：候補の範囲 [lo, hi] のまん中を開ける。
 * game：1〜100 の数をコンピュータがかくし、生徒が予想を入れると「もっと大きい／小さい」が返る。
 */

const state = { mode: 'binary', n: 16, data: [], target: 0, opened: [], lo: 0, hi: 15, found: false, secret: 37, guesses: [] };
const lesson = { answer: 'show', lock: false };
function newProblem() { const d = []; let v = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < state.n; i++) { d.push(v); v += 1 + Math.floor(Math.random() * 3); } state.data = d; state.target = d[Math.floor(Math.random() * state.n)]; state.opened = []; state.lo = 0; state.hi = state.n - 1; state.found = false; state.secret = 1 + Math.floor(Math.random() * 100); state.guesses = []; }
function step() { if (state.found) return; if (state.mode === 'linear') { const i = state.opened.length; if (i >= state.n) return; state.opened.push(i); if (state.data[i] === state.target) state.found = true; } else if (state.mode === 'binary') { if (state.lo > state.hi) return; const m = Math.floor((state.lo + state.hi) / 2); state.opened.push(m); if (state.data[m] === state.target) state.found = true; else if (state.data[m] < state.target) state.lo = m + 1; else state.hi = m - 1; } }
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup();
  if (state.mode === 'game') { const X = (v) => 30 + ((v - 1) / 99) * (W - 60), y = H * 0.55; let lo = 1, hi = 100; state.guesses.forEach((g) => { if (g < state.secret) lo = Math.max(lo, g + 1); else if (g > state.secret) hi = Math.min(hi, g - 1); }); ctx.fillStyle = 'rgba(46,158,91,0.2)'; ctx.fillRect(X(lo) - 3, y - 26, X(hi) - X(lo) + 6, 52); ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(20, y); ctx.lineTo(W - 20, y); ctx.stroke(); ctx.fillStyle = '#1f2933'; ctx.font = `12px ${FONT}`; ctx.textAlign = 'center'; for (let v = 1; v <= 100; v += v === 1 ? 9 : 10) { ctx.beginPath(); ctx.moveTo(X(v), y - 5); ctx.lineTo(X(v), y + 5); ctx.stroke(); ctx.fillText(String(v), X(v), y + 20); }
    state.guesses.forEach((g, i) => { ctx.fillStyle = g === state.secret ? '#2e9e5b' : COLORS.red; ctx.beginPath(); ctx.arc(X(g), y, 7, 0, 7); ctx.fill(); ctx.font = `700 12px ${FONT}`; ctx.fillText(`${i + 1}回目:${g}`, X(g), y - 14 - (i % 3) * 14); });
    ctx.fillStyle = '#1f2933'; ctx.font = `700 14px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(`候補：${lo}〜${hi}（${Math.max(0, hi - lo + 1)} こ）`, 12, 22); return; }
  const n = state.n, cw = (W - 20) / n, ch = Math.min(64, cw * 1.4), y = H / 2 - ch / 2;
  state.data.forEach((v, i) => { const x = 10 + i * cw, op = state.opened.includes(i), out = state.mode === 'binary' && (i < state.lo || i > state.hi) && !(state.found && state.opened.at(-1) === i); ctx.fillStyle = op ? (v === state.target ? 'rgba(46,158,91,0.6)' : '#fff') : out ? '#d9dee3' : '#3b4a5a'; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1.2; ctx.fillRect(x + 1, y, cw - 2, ch); ctx.strokeRect(x + 1, y, cw - 2, ch);
    if (op || (!hidden && out)) { ctx.fillStyle = '#1f2933'; ctx.font = `700 ${Math.min(14, cw * 0.45)}px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(String(v), x + cw / 2, y + ch / 2 + 5); } if (state.opened.at(-1) === i) { ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.moveTo(x + cw / 2, y - 4); ctx.lineTo(x + cw / 2 - 7, y - 16); ctx.lineTo(x + cw / 2 + 7, y - 16); ctx.fill(); } });
  ctx.fillStyle = '#1f2933'; ctx.font = `700 15px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(`さがす数：${state.target}`, 12, 24);
  const last = state.opened.at(-1); if (last !== undefined) { const v = state.data[last]; ctx.font = `13px ${FONT}`; ctx.fillText(state.found ? `${state.opened.length} 回目でみつかった！` : state.mode === 'binary' ? `${v} は ${state.target} より${v < state.target ? '小さい → 右半分をさがす' : '大きい → 左半分をさがす'}` : `${v} ではない`, 12, H - 16); }
}
const redraw = redrawer(draw);
const SIZES = [8, 16, 64, 100, 1000, 1000000];
function update() {
  const hidden = lesson.answer !== 'show', game = state.mode === 'game', n = state.n, worstB = Math.floor(Math.log2(n)) + 1, g = state.guesses.at(-1), won = g === state.secret;
  $('modeSel').value = state.mode; $('modeSel').disabled = lesson.lock; $('gameRow').hidden = !game; $('stepBtn').hidden = game; $('nRow').hidden = game; $('nR').value = n; $('nV').textContent = n; $('stepBtn').disabled = state.found;
  $('tbl').innerHTML = `<tr><th>データの数</th><th>線形（多いとき）</th><th>二分（多いとき）</th></tr>${SIZES.map((m) => `<tr${m === (game ? 100 : n) ? ' style="background:#fff3c4"' : ''}><td>${m.toLocaleString()}</td><td>${m.toLocaleString()} 回</td><td data-w="${m}"></td></tr>`).join('')}`;
  for (const m of SIZES) hideable($('tbl').querySelector(`[data-w="${m}"]`), `${Math.floor(Math.log2(m)) + 1} 回`, hidden);
  if (game) { $('calc').innerHTML = `${state.guesses.length} 回予想した<br>${g === undefined ? 'まん中の数から予想してみよう' : won ? `<span style="color:#2e9e5b;font-weight:700">あたり！ ${state.secret}</span>` : `${g} より${g < state.secret ? '大きい' : '小さい'}`}<br>1〜100 なら、二分探索で多くても：<b></b>`; hideable($('calc').querySelector('b'), '7 回', hidden && !won); }
  else { $('calc').innerHTML = `しらべた回数：${state.opened.length} 回${state.found ? '（みつかった）' : ''}<br>${n} こなら多くても：<b></b>`; hideable($('calc').querySelector('b'), state.mode === 'binary' ? `${worstB} 回（${n} を半分にしていって 1 になるまで）` : `${n} 回`, hidden); }
  redraw();
}
$('modeSel').addEventListener('change', (e) => { state.mode = e.target.value; newProblem(); update(); });
$('newBtn').addEventListener('click', () => { newProblem(); update(); });
$('stepBtn').addEventListener('click', () => { step(); update(); });
const guess = () => { const v = Math.round(Number($('guessIn').value)); if (!(v >= 1 && v <= 100) || state.guesses.at(-1) === state.secret) return; state.guesses.push(v); $('guessIn').value = ''; update(); };
$('guessBtn').addEventListener('click', guess); $('guessIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') guess(); });
slider('nR', 'n', state, () => { newProblem(); update(); }, Math.round);
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
newProblem(); update();

window.Steps.init('searching', (v, { entered }) => {
  if (entered) { if (['game', 'linear', 'binary'].includes(v.mode)) state.mode = v.mode; if (num(v.n) !== null) state.n = Math.max(4, Math.min(64, Math.round(num(v.n)))); newProblem(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
