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
 * 2 進数と情報量（情報Ⅰ (2)）
 * n 枚の 2 進数カード（左が上の位）。表のカードのドットの数の合計が 10 進数の値。お題モードでは目標の数をつくる。
 */

const state = { n: 5, bits: [0, 1, 1, 0, 1], mode: 'free', goal: 19, solved: 0, tries: 0 };
const lesson = { answer: 'show', lock: false };
let geo = null;
const value = () => state.bits.reduce((s, b, i) => s + b * 2 ** (state.n - 1 - i), 0);
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), n = state.n, cw = Math.min(110, (W - 30) / n - 10), ch = cw * 1.35, x0 = (W - n * (cw + 10) + 10) / 2, y0 = 24;
  geo = { x0, cw, ch, y0 };
  for (let i = 0; i < n; i++) {
    const x = x0 + i * (cw + 10), w = 2 ** (n - 1 - i), on = state.bits[i];
    ctx.fillStyle = on ? '#fff' : '#3b4a5a'; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x, y0, cw, ch, 8); ctx.fill(); ctx.stroke();
    if (on) { const cols = Math.ceil(Math.sqrt(w)), rows = Math.ceil(w / cols), r = Math.min(cw / (cols * 2.6), (ch * 0.62) / (rows * 2.6), 10); for (let k = 0; k < w; k++) { const cx = x + cw / 2 + ((k % cols) - (cols - 1) / 2) * r * 2.5, cy = y0 + ch * 0.38 + (Math.floor(k / cols) - (rows - 1) / 2) * r * 2.5; ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); } }
    ctx.fillStyle = on ? '#1f2933' : '#c5ccd3'; ctx.font = `700 ${Math.min(16, cw * 0.2)}px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(on ? String(w) : '', x + cw / 2, y0 + ch - 10);
    ctx.fillStyle = on ? COLORS.red : '#1f2933'; ctx.font = `700 ${Math.min(30, cw * 0.4)}px ui-monospace, monospace`; ctx.fillText(String(on), x + cw / 2, y0 + ch + 34);
    ctx.fillStyle = '#5b6672'; ctx.font = `11px ${FONT}`; ctx.fillText(`2${'⁰¹²³⁴⁵⁶⁷'[n - 1 - i]}`, x + cw / 2, y0 + ch + 52);
  }
  ctx.fillStyle = '#1f2933'; ctx.font = `700 20px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(hidden ? '10 進数で：？' : `10 進数で：${value()}`, W / 2, H - 14);
}
const redraw = redrawer(draw);
function newGoal() { let g; do g = Math.floor(Math.random() * 2 ** state.n); while (g === value() && state.n > 1); state.goal = g; }
function update() {
  const hidden = lesson.answer !== 'show', n = state.n, v = value(), bin = state.bits.join(''), hex = v.toString(16).toUpperCase(), groups = bin.padStart(Math.ceil(n / 4) * 4, '0').match(/.{4}/g);
  $('nR').value = n; $('nV').textContent = n; $('nR').disabled = lesson.lock; $('modeSel').value = state.mode; $('newBtn').hidden = state.mode !== 'puzzle';
  $('goal').innerHTML = state.mode === 'puzzle' ? (v === state.goal ? `<b style="color:#2e9e5b">${state.goal} ができた！</b>（${state.solved} 問クリア）` : `お題：<b style="font-size:1.4em">${state.goal}</b> を 2 進数でつくろう`) : '';
  $('calc').innerHTML = `2 進数：${bin}<br>10 進数：<b></b><br>16 進数：<i></i><br>${n} ビットで表せる数：<span></span>`;
  hideable($('calc').querySelector('b'), state.bits.map((b, i) => (b ? String(2 ** (n - 1 - i)) : null)).filter(Boolean).join(' ＋ ') + ` ＝ ${v}` || '0', hidden);
  hideable($('calc').querySelector('i'), `${groups.join(' ')} → ${hex}`, hidden);
  hideable($('calc').querySelector('span'), `2${'⁰¹²³⁴⁵⁶⁷⁸'[n]} ＝ ${2 ** n} 通り（0〜${2 ** n - 1}）`, hidden);
  redraw();
}
cv.addEventListener('click', (e) => { if (!geo) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, i = Math.floor((x - geo.x0) / (geo.cw + 10)); if (i < 0 || i >= state.n || y < geo.y0 || y > geo.y0 + geo.ch + 40 || x - geo.x0 - i * (geo.cw + 10) > geo.cw) return; state.bits[i] ^= 1; if (state.mode === 'puzzle' && value() === state.goal) state.solved++; update(); });
$('nR').addEventListener('input', (e) => { const n = Math.round(Number(e.target.value)), v = value(); state.n = n; state.bits = Array.from({ length: n }, (_, i) => (v >> (n - 1 - i)) & 1); if (state.goal >= 2 ** n) newGoal(); update(); });
$('modeSel').addEventListener('change', (e) => { state.mode = e.target.value; if (state.mode === 'puzzle') newGoal(); update(); });
$('newBtn').addEventListener('click', () => { newGoal(); update(); });
$('clrBtn').addEventListener('click', () => { state.bits = state.bits.map(() => 0); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('binary', (v, { entered }) => {
  if (entered) { if (num(v.bits) !== null) { state.n = Math.max(1, Math.min(8, Math.round(num(v.bits)))); state.bits = Array(state.n).fill(0); } if (v.mode === 'free' || v.mode === 'puzzle') state.mode = v.mode; if (num(v.goal) !== null) state.goal = Math.max(0, Math.min(2 ** state.n - 1, Math.round(num(v.goal)))); else if (state.mode === 'puzzle') newGoal(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
