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
 * モンテカルロ法で円周率（情報Ⅰ (3)）
 * 一様乱数で点 (x, y)（0〜1）を打ち、x² ＋ y² ≤ 1 なら円の中。見つもり 4·in/N の変化を右のグラフ（よこは点の数、対数目もり）にかく。
 */

const state = { pts: [], inside: 0, hist: [], running: false };
const lesson = { answer: 'show', lock: false };
const MAXP = 100000;
function add(k) { for (let i = 0; i < k && state.pts.length < MAXP; i++) { const x = Math.random(), y = Math.random(), inn = x * x + y * y <= 1; state.pts.push([x, y, inn]); if (inn) state.inside++; const n = state.pts.length; if (n < 50 || n % Math.ceil(n / 200) === 0) state.hist.push([n, (4 * state.inside) / n]); } }
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), S = Math.min(H - 40, W * 0.45), x0 = 20, y0 = (H - S) / 2;
  ctx.fillStyle = '#fff'; ctx.fillRect(x0, y0, S, S); ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.strokeRect(x0, y0, S, S); ctx.beginPath(); ctx.arc(x0, y0 + S, S, -Math.PI / 2, 0); ctx.stroke();
  const n = state.pts.length, r = n > 5000 ? 0.8 : n > 500 ? 1.5 : 3; for (const [x, y, inn] of state.pts.length > 20000 ? state.pts.slice(-20000) : state.pts) { ctx.fillStyle = inn ? 'rgba(208,64,43,0.7)' : 'rgba(31,122,209,0.7)'; ctx.fillRect(x0 + x * S - r / 2, y0 + S - y * S - r / 2, r, r); }
  // グラフ
  const gx0 = x0 + S + 50, gx1 = W - 20, gy0 = H - 30, gy1 = 20, lo = 2.6, hi = 3.7, X = (k) => gx0 + (Math.log10(k) / 5) * (gx1 - gx0), Y = (v) => gy0 - ((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * (gy0 - gy1);
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(gx0, gy1); ctx.lineTo(gx0, gy0); ctx.lineTo(gx1, gy0); ctx.stroke();
  ctx.fillStyle = '#1f2933'; ctx.font = `11px ${FONT}`; ctx.textAlign = 'center'; for (const k of [1, 10, 100, 1000, 10000, 100000]) ctx.fillText(k.toLocaleString(), X(k), gy0 + 14); ctx.textAlign = 'right'; for (const v of [2.8, 3.0, 3.2, 3.4, 3.6]) ctx.fillText(v.toFixed(1), gx0 - 4, Y(v) + 4); ctx.textAlign = 'left'; ctx.fillText('見つもった π（よこ：点の数）', gx0 + 4, gy1 - 6);
  if (!hidden) { ctx.strokeStyle = '#2e9e5b'; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(gx0, Y(Math.PI)); ctx.lineTo(gx1, Y(Math.PI)); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#2e9e5b'; ctx.fillText('π ＝ 3.14159…', gx1 - 90, Y(Math.PI) - 6); }
  ctx.strokeStyle = COLORS.red; ctx.lineWidth = 2; ctx.beginPath(); state.hist.forEach(([k, v], i) => (i ? ctx.lineTo(X(k), Y(v)) : ctx.moveTo(X(k), Y(v)))); ctx.stroke();
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', n = state.pts.length, est = n ? (4 * state.inside) / n : 0;
  $('runBtn').textContent = state.running ? '❚❚ とめる' : '▶ どんどん打つ'; for (const id of ['b1', 'b10', 'b100', 'runBtn']) $(id).disabled = n >= MAXP && id !== 'runBtn';
  $('cnt').innerHTML = `全部の点：${n.toLocaleString()} こ<br>円の中（赤）：${state.inside.toLocaleString()} こ`;
  $('calc').innerHTML = `見つもり：<b></b><br>本当の π とのずれ：<span></span>`;
  hideable($('calc').querySelector('b'), n ? `4 × ${state.inside} ÷ ${n} ＝ ${est.toFixed(4)}` : '（点を打とう）', false); hideable($('calc').querySelector('span'), n ? (est - Math.PI).toFixed(4) : '―', hidden);
  redraw();
}
let raf = 0; const loop = () => { if (!state.running) return; add(Math.max(5, Math.floor(state.pts.length / 30))); if (state.pts.length >= MAXP) state.running = false; update(); raf = requestAnimationFrame(loop); };
$('b1').addEventListener('click', () => { add(1); update(); }); $('b10').addEventListener('click', () => { add(10); update(); }); $('b100').addEventListener('click', () => { add(100); update(); });
$('runBtn').addEventListener('click', () => { state.running = !state.running; if (state.running) loop(); else cancelAnimationFrame(raf); update(); });
$('clrBtn').addEventListener('click', () => { state.running = false; state.pts = []; state.inside = 0; state.hist = []; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('monte-carlo', (v, { entered }) => {
  if (entered) { state.running = false; state.pts = []; state.inside = 0; state.hist = []; if (num(v.start) !== null) add(Math.min(MAXP, Math.round(num(v.start)))); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
