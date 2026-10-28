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
 * 小数のかけ算・わり算（数直線図）（算数 小5）
 * 上の数直線：代金（円）、下の数直線：長さ（m）。0・1・x の 3 か所をそろえてかく。
 * かけ算：1 m p 円 → x m の代金 p×x。わり算：x m で t 円 → 1 m は t÷x。t は p×x として x を動かしても 1 m のねだんを答えにする。
 */

const state = { p: 80, x: 2.3, op: 'mul', t: 184 };
const lesson = { answer: 'show', lock: false };
const f2 = (v) => String(Math.round(v * 100) / 100);
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), { p, x, op } = state, t = op === 'mul' ? p * x : state.t, per = op === 'mul' ? p : t / x, xmax = Math.max(1, x) * 1.15, X = (v) => 40 + (v / xmax) * (W - 80), yT = H * 0.35, yB = H * 0.65;
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; for (const y of [yT, yB]) { ctx.beginPath(); ctx.moveTo(30, y); ctx.lineTo(W - 20, y); ctx.stroke(); }
  ctx.fillStyle = '#1f2933'; ctx.font = `13px ${FONT}`; ctx.textAlign = 'right'; ctx.fillText('代金', 26, yT + 4); ctx.fillText('長さ', 26, yB + 4);
  for (let k = 0; k <= Math.floor(xmax * 10); k++) { const v = k / 10, big = k % 10 === 0; ctx.lineWidth = big ? 1.8 : 0.8; ctx.beginPath(); ctx.moveTo(X(v), yB - (big ? 8 : 4)); ctx.lineTo(X(v), yB + (big ? 8 : 4)); ctx.stroke(); }
  const mark = (v, top, bot, col, hideTop, hideBot) => { ctx.strokeStyle = col; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(X(v), yT - 10); ctx.lineTo(X(v), yB + 10); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = col; ctx.font = `700 15px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(hideTop ? '□ 円' : top, X(v), yT - 16); ctx.fillText(hideBot ? '□ m' : bot, X(v), yB + 28); };
  mark(0, '0', '0', '#1f2933'); mark(1, `${f2(per)} 円`, '1 m', op === 'div' ? COLORS.red : '#1f2933', op === 'div' && hidden); mark(x, `${f2(t)} 円`, `${f2(x)} m`, op === 'mul' ? COLORS.red : '#1f2933', op === 'mul' && hidden);
  // ×x の矢印
  const arc = (y, up, lab) => { ctx.strokeStyle = COLORS.main; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(1), y); ctx.quadraticCurveTo((X(1) + X(x)) / 2, y + (up ? -40 : 40), X(x), y); ctx.stroke(); ctx.fillStyle = COLORS.main; ctx.font = `700 14px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(lab, (X(1) + X(x)) / 2, y + (up ? -26 : 38)); };
  if (Math.abs(x - 1) > 0.02) { arc(yT - 28, true, `× ${f2(x)}`); arc(yB + 34, false, `× ${f2(x)}`); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { p, x, op } = state;
  $('opSel').value = op; $('xR').value = x; $('xV').textContent = f2(x); $('xR').disabled = lesson.lock;
  if (op === 'mul') { $('pName').textContent = '1 m のねだん'; $('pR').min = 10; $('pR').max = 500; $('pR').value = p; $('pV').textContent = `${p} 円`; }
  else { $('pName').textContent = '代金'; $('pR').min = 10; $('pR').max = 1000; $('pR').value = state.t; $('pV').textContent = `${state.t} 円`; }
  if (op === 'mul') {
    const t = p * x, cmp = x < 1 ? `かける数 ${f2(x)} は 1 より小さいので、代金は ${p} 円より安い` : x > 1 ? `かける数が 1 より大きいので、代金は ${p} 円より高い` : '1 m なので同じ';
    $('calc').innerHTML = `しき：${p} × ${f2(x)}<br>答え：<b></b><br><span></span>`;
    hideable($('calc').querySelector('b'), `${f2(t)} 円<br>（0.1 m は ${p} ÷ 10 ＝ ${f2(p / 10)} 円、その ${Math.round(x * 10)} こ分${Math.abs(x * 10 - Math.round(x * 10)) > 1e-6 ? '（目安）' : ''}）`, hidden); hideable($('calc').querySelector('span'), cmp, hidden);
  } else {
    const t = state.t, per = t / x, cmp = x < 1 ? `わる数 ${f2(x)} は 1 より小さいので、1 m のねだんは ${t} 円より高い` : x > 1 ? `わる数が 1 より大きいので、1 m のねだんは ${t} 円より安い` : '1 m なので同じ';
    $('calc').innerHTML = `${f2(x)} m で ${t} 円<br>しき：${t} ÷ ${f2(x)}<br>1 m のねだん：<b></b><br><span></span>`;
    hideable($('calc').querySelector('b'), `${f2(per)} 円${Math.abs(per * 100 - Math.round(per * 100)) > 1e-6 ? '（小数第 2 位までのがい数）' : ''}`, hidden); hideable($('calc').querySelector('span'), cmp, hidden);
  }
  redraw();
}
$('pR').addEventListener('input', (e) => { if (state.op === 'mul') state.p = Math.round(Number(e.target.value)); else state.t = Math.round(Number(e.target.value)); update(); });
slider('xR', 'x', state, update, (v) => Math.round(v * 100) / 100);
$('opSel').addEventListener('change', (e) => { state.op = e.target.value; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('decimal-multiply', (v, { entered }) => {
  if (entered) { if (v.op === 'mul' || v.op === 'div') state.op = v.op; if (num(v.price) !== null) state.p = Math.round(num(v.price)); if (num(v.total) !== null) state.t = Math.round(num(v.total)); if (num(v.x) !== null) state.x = Math.max(0.1, Math.min(4, num(v.x))); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
