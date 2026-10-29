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
 * 小数の 2 進数と誤差（情報Ⅰ (3)）
 * conv：x を「2 倍して 1 の位を取り出す」で 2 進数にする表と、b ビットで丸めた値・誤差。
 * sum：0.1 と 0.2 を b ビットに丸めてたした値と、0.3 を丸めた値をくらべる。loop：0.1（丸め）を n 回たす。
 * 丸めは「いちばん近い値」（x·2ᵇ を四捨五入）。表示の数直線は、ちょうどの値と記録された値の位置。
 */

const state = { mode: 'conv', x: 0.1, b: 10, n: 10 };
const lesson = { answer: 'show', lock: false };
const rnd = (v, b) => Math.round(v * 2 ** b) / 2 ** b;
const bin = (v, b) => { const k = Math.round(v * 2 ** b), ip = Math.floor(k / 2 ** b), fp = k % 2 ** b; return `${ip}.${fp.toString(2).padStart(b, '0')}`; };
const f = (v, d = 10) => String(Number(v.toFixed(d)));
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), { b } = state;
  if (state.mode === 'conv') {
    let v = state.x; const rows = []; for (let i = 0; i < Math.min(b, 14); i++) { const d = v * 2, bit = d >= 1 ? 1 : 0; rows.push([v, d, bit]); v = d - bit; if (Math.abs(v) < 1e-12) break; }
    const rh = Math.min(24, (H - 70) / 15); ctx.font = `700 ${Math.min(14, rh * 0.6)}px ui-monospace, monospace`; ctx.textAlign = 'left';
    rows.forEach(([a, d, bit], i) => { const y = 30 + i * rh; ctx.fillStyle = '#1f2933'; ctx.fillText(`${f(a, 8)} × 2 ＝ ${f(d, 8)}`, 20, y); ctx.fillStyle = COLORS.red; ctx.fillText(hidden ? '→ ?' : `→ ${bit}`, 260, y); });
    if (rows.length >= Math.min(b, 14) && Math.abs(v) > 1e-12) { ctx.fillStyle = '#5b6672'; ctx.fillText('…（まだ続く）', 20, 30 + rows.length * rh); }
    ctx.fillStyle = '#1f2933'; ctx.font = `700 15px ${FONT}`; ctx.fillText('上から順にならべると小数部分のビット', 330, 40); ctx.font = `700 18px ui-monospace, monospace`; ctx.fillStyle = COLORS.red; ctx.fillText(hidden ? '0.????' : `0.${rows.map((r) => r[2]).join('')}${Math.abs(v) > 1e-12 ? '…' : ''}`, 330, 70);
  }
  // 数直線（ちょうどの値と記録された値）
  const exact = state.mode === 'conv' ? state.x : state.mode === 'sum' ? 0.3 : state.n / 10, got = state.mode === 'conv' ? rnd(state.x, b) : state.mode === 'sum' ? rnd(0.1, b) + rnd(0.2, b) : rnd(0.1, b) * state.n, step = 2 ** -b, lo = exact - 3 * Math.max(step, Math.abs(got - exact)), hi = exact + 3 * Math.max(step, Math.abs(got - exact)), X = (v) => 30 + ((v - lo) / (hi - lo)) * (W - 60), y = state.mode === 'conv' ? H - 70 : H * 0.5;
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(20, y); ctx.lineTo(W - 20, y); ctx.stroke();
  const k0 = Math.ceil(lo / step), k1 = Math.floor(hi / step); if (k1 - k0 < 60) for (let k = k0; k <= k1; k++) { ctx.strokeStyle = '#9aa5b1'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(k * step), y - 6); ctx.lineTo(X(k * step), y + 6); ctx.stroke(); }
  ctx.fillStyle = '#2e9e5b'; ctx.beginPath(); ctx.moveTo(X(exact), y - 4); ctx.lineTo(X(exact) - 7, y - 20); ctx.lineTo(X(exact) + 7, y - 20); ctx.fill(); ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(`ちょうど ${f(exact)}`, X(exact), y - 26);
  if (!hidden) { ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.moveTo(X(got), y + 4); ctx.lineTo(X(got) - 7, y + 20); ctx.lineTo(X(got) + 7, y + 20); ctx.fill(); ctx.fillText(`記録された値 ${f(got, 12)}`, X(got), y + 36); }
  ctx.fillStyle = '#5b6672'; ctx.font = `12px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(`目もり：記録できる値（2⁻${b} ＝ ${f(step, 10)} ごと）`, 20, y + 58);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { b, mode } = state;
  $('modeSel').value = mode; $('xRow').hidden = mode !== 'conv'; $('nRow').hidden = mode !== 'loop'; $('xR').value = state.x; $('xV').textContent = state.x; $('bR').value = b; $('bV').textContent = b; $('nR').value = state.n; $('nV').textContent = state.n; $('bR').disabled = $('modeSel').disabled = lesson.lock;
  if (mode === 'conv') { const g = rnd(state.x, b); $('calc').innerHTML = `${state.x} を小数部 ${b} ビットで記録<br>2 進数：<b></b><br>誤差：<span></span>`; hideable($('calc').querySelector('b'), `${bin(state.x, b)} ＝ ${f(g, 12)}`, hidden); hideable($('calc').querySelector('span'), g === state.x ? '0（ちょうど表せる）' : `${f(Math.abs(g - state.x), 12)}`, hidden); }
  else if (mode === 'sum') { const s = rnd(0.1, b) + rnd(0.2, b), t = rnd(0.3, b), eq = Math.abs(s - t) < 1e-15; $('calc').innerHTML = `0.1 → ${f(rnd(0.1, b), 12)}<br>0.2 → ${f(rnd(0.2, b), 12)}<br>たすと：<b></b><br>0.3 を記録すると：${f(t, 12)}<br>同じ？：<span></span>`; hideable($('calc').querySelector('b'), f(s, 12), hidden); hideable($('calc').querySelector('span'), eq ? '同じ（このビット数ではたまたま一致）' : 'ちがう！（0.1 ＋ 0.2 == 0.3 は「いいえ」になる）', hidden); }
  else { const s = rnd(0.1, b) * state.n; $('calc').innerHTML = `0.1（記録 ${f(rnd(0.1, b), 12)}）を ${state.n} 回たす<br>結果：<b></b><br>ずれ：<span></span>`; hideable($('calc').querySelector('b'), f(s, 12), hidden); hideable($('calc').querySelector('span'), `${f(s - state.n / 10, 12)}（回数が多いほどずれがたまる）`, hidden); }
  redraw();
}
slider('xR', 'x', state, update, (v) => Math.round(v * 1000) / 1000); slider('bR', 'b', state, update, Math.round); slider('nR', 'n', state, update, Math.round);
$('modeSel').addEventListener('change', (e) => { state.mode = e.target.value; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('float-error', (v, { entered }) => {
  if (entered) { if (['conv', 'sum', 'loop'].includes(v.mode)) state.mode = v.mode; if (num(v.x) !== null) state.x = num(v.x); if (num(v.bits) !== null) state.b = Math.max(2, Math.min(24, Math.round(num(v.bits)))); if (num(v.n) !== null) state.n = Math.round(num(v.n)); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
