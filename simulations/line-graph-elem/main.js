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
 * 折れ線グラフ（算数 小4）
 * データ（よこ：時こく・月など、たて：量）を折れ線にする。0 から目もりをとるか、波線で省くか。1 目もりの大きさを変えられる。
 * 答えを隠すと、点と線を隠す（表からグラフを予想させる）。
 */

const SETS = {
  day: { x: ['6', '8', '10', '12', '14', '16', '18'], y: [14, 16, 19, 22, 24, 21, 18], xl: '時', yl: '気温（℃）' },
  year: { x: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'], y: [5.4, 6.1, 9.4, 14.3, 18.8, 21.9, 25.7, 26.9, 23.3, 18.0, 12.5, 7.7], xl: '月', yl: '気温（℃）' },
  plant: { x: ['6/1', '6/15', '7/1', '7/15', '8/1', '8/15', '9/1'], y: [10, 22, 60, 140, 260, 330, 350], xl: '日', yl: '長さ（cm）' },
  body: { x: ['6', '9', '12', '15', '18', '21'], y: [36.2, 36.5, 36.7, 36.9, 36.8, 36.5], xl: '時', yl: '体温（℃）' },
};
const UNITS = [0.1, 0.5, 1, 2, 5];
const state = { set: 'day', zero: true, u: 2, bar: false };
const lesson = { answer: 'show', lock: false };
const f1 = (v) => String(Math.round(v * 100) / 100);
function scale() {
  const D = SETS[state.set], u = UNITS[state.u], mx = Math.max(...D.y), mn = Math.min(...D.y), lo = state.zero ? 0 : Math.floor(mn / u) * u - u, hi = Math.ceil(mx / u) * u + u, n = Math.round((hi - lo) / u);
  return { D, u, lo, hi, n };
}
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), { D, u, lo, hi, n } = scale(), x0 = 64, x1 = W - 20, y0 = H - 46, y1 = 34, X = (i) => x0 + ((i + 0.5) / D.x.length) * (x1 - x0), Y = (v) => y0 - ((v - lo) / (hi - lo)) * (y0 - y1);
  const many = n > 60, lab = Math.max(1, Math.ceil(n / 10));
  ctx.strokeStyle = '#eef1f4'; ctx.lineWidth = 1; if (!many) for (let k = 0; k <= n; k++) { ctx.strokeStyle = k % lab ? '#f1f3f5' : '#d9dee3'; ctx.beginPath(); ctx.moveTo(x0, Y(lo + k * u)); ctx.lineTo(x1, Y(lo + k * u)); ctx.stroke(); }
  ctx.fillStyle = '#1f2933'; ctx.font = `12px ${FONT}`; ctx.textAlign = 'right'; for (let k = 0; k <= n; k += lab) ctx.fillText(f1(lo + k * u), x0 - 8, Y(lo + k * u) + 4);
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0, y1 - 10); ctx.lineTo(x0, y0); ctx.lineTo(x1, y0); ctx.stroke();
  if (!state.zero && lo > 0) { ctx.fillStyle = '#fff'; ctx.fillRect(x0 - 8, y0 - 18, 16, 10); ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1.5; for (const dy of [-16, -10]) { ctx.beginPath(); ctx.moveTo(x0 - 8, y0 + dy + 2); ctx.quadraticCurveTo(x0 - 4, y0 + dy - 3, x0, y0 + dy + 2); ctx.quadraticCurveTo(x0 + 4, y0 + dy + 7, x0 + 8, y0 + dy + 2); ctx.stroke(); } ctx.fillStyle = '#1f2933'; ctx.textAlign = 'right'; ctx.fillText('0', x0 - 8, y0 + 4); }
  ctx.textAlign = 'center'; D.x.forEach((s, i) => ctx.fillText(s, X(i), y0 + 16)); ctx.fillText(`（${D.xl}）`, (x0 + x1) / 2, y0 + 34); ctx.textAlign = 'left'; ctx.fillText(D.yl, 6, 18);
  if (state.bar) D.y.forEach((v, i) => { ctx.fillStyle = 'rgba(31,122,209,0.25)'; const w = ((x1 - x0) / D.x.length) * 0.5; ctx.fillRect(X(i) - w / 2, Y(v), w, y0 - Y(v)); });
  if (hidden) return;
  ctx.strokeStyle = COLORS.red; ctx.lineWidth = 2.5; ctx.beginPath(); D.y.forEach((v, i) => (i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v)))); ctx.stroke(); D.y.forEach((v, i) => { ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.arc(X(i), Y(v), 4.5, 0, 7); ctx.fill(); });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { D, u } = scale(); let best = 0, bi = 0, worst = 0, wi = 0; for (let i = 1; i < D.y.length; i++) { const d = D.y[i] - D.y[i - 1]; if (d > best) { best = d; bi = i; } if (d < worst) { worst = d; wi = i; } }
  $('setSel').value = state.set; $('setSel').disabled = lesson.lock; $('zeroChk').checked = state.zero; $('barChk').checked = state.bar; $('uR').value = state.u; $('uV').textContent = f1(u);
  $('tbl').innerHTML = `<tr><th>${D.xl}</th>${D.x.map((s) => `<td>${s}</td>`).join('')}</tr><tr><th>${D.yl.replace(/（.*）/, '')}</th>${D.y.map((v) => `<td>${v}</td>`).join('')}</tr>`;
  $('calc').innerHTML = `いちばん増えたのは：<b></b>${worst < 0 ? '<br>いちばんへったのは：<span></span>' : ''}`;
  hideable($('calc').querySelector('b'), best > 0 ? `${D.x[bi - 1]}〜${D.x[bi]} ${D.xl}（${f1(best)} 増えた。線がいちばん急な右上がり）` : 'なし', hidden);
  if (worst < 0) hideable($('calc').querySelector('span'), `${D.x[wi - 1]}〜${D.x[wi]} ${D.xl}（${f1(-worst)} へった）`, hidden);
  redraw();
}
$('setSel').addEventListener('change', (e) => { state.set = e.target.value; state.u = state.set === 'body' ? 0 : state.set === 'plant' ? 4 : 2; state.zero = state.set !== 'body'; update(); });
$('zeroChk').addEventListener('change', (e) => { state.zero = e.target.checked; update(); });
$('barChk').addEventListener('change', (e) => { state.bar = e.target.checked; update(); });
$('uR').addEventListener('input', (e) => { state.u = Math.round(Number(e.target.value)); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('line-graph-elem', (v, { entered }) => {
  if (entered) { if (SETS[v.set]) { state.set = v.set; state.u = v.set === 'body' ? 0 : v.set === 'plant' ? 4 : 2; state.zero = v.set !== 'body'; } if (v.zero !== undefined && v.zero !== null) state.zero = !!v.zero; if (num(v.unit) !== null) { const k = UNITS.indexOf(num(v.unit)); if (k >= 0) state.u = k; } }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
