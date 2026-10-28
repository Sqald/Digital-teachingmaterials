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
 * 分数のかけ算・わり算（面積図）（算数 小6）
 * かけ算：よこ a/b、たて c/d の長方形を 1 m² の正方形（b×d マス）の上にかく。
 * わり算：a/b ÷ c/d ＝ a/b × d/c。面積 a/b m²・たて c/d m の長方形のよこ（＝ a/b × d/c）として、たて c/d・よこ ad/bc をかく。
 */

const state = { a: 2, b: 3, c: 4, d: 5, op: 'mul' };
const lesson = { answer: 'show', lock: false };
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), { a, b, c, d, op } = state;
  // よこ w ＝ p/q、たて h ＝ c/d
  const [p, q] = op === 'mul' ? [a, b] : [a * d, b * c], wv = p / q, hv = c / d, nx = Math.max(1, Math.ceil(wv)), ny = Math.max(1, Math.ceil(hv)), U = Math.min((W - 90) / nx, (H - 70) / ny), x0 = 60, y0 = H - 40;
  // 1 m² の正方形（いくつか）
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = x0 + i * U, y = y0 - (j + 1) * U; ctx.fillStyle = '#fff'; ctx.fillRect(x, y, U, U); ctx.strokeStyle = "#c5ccd3"; ctx.lineWidth = 1; for (let k = 1; k < (q <= 40 ? q : 0); k++) { ctx.beginPath(); ctx.moveTo(x + (k * U) / q, y); ctx.lineTo(x + (k * U) / q, y + U); ctx.stroke(); } for (let k = 1; k < d; k++) { ctx.beginPath(); ctx.moveTo(x, y + (k * U) / d); ctx.lineTo(x + U, y + (k * U) / d); ctx.stroke(); } ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.strokeRect(x, y, U, U); }
  ctx.fillStyle = 'rgba(208,64,43,0.45)'; ctx.fillRect(x0, y0 - hv * U, wv * U, hv * U); ctx.strokeStyle = COLORS.red; ctx.lineWidth = 3; ctx.strokeRect(x0, y0 - hv * U, wv * U, hv * U);
  ctx.fillStyle = '#1f2933'; ctx.font = `700 15px ${FONT}`; ctx.textAlign = 'center';
  const wl = op === 'mul' ? `${fr(a, b)} m` : hidden ? '？ m' : `${fr(...red(p, q))} m`; ctx.fillText(`よこ ${wl}`, x0 + (wv * U) / 2, y0 + 24);
  ctx.save(); ctx.translate(x0 - 22, y0 - (hv * U) / 2); ctx.rotate(-Math.PI / 2); ctx.fillText(`たて ${fr(c, d)} m`, 0, 0); ctx.restore();
  ctx.font = `13px ${FONT}`; ctx.textAlign = 'left'; ctx.fillStyle = '#5b6672'; ctx.fillText(`1 m² を ${q} × ${d} ＝ ${q * d} マスに分けた`, x0, 20);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { a, b, c, d, op } = state, n = op === 'mul' ? a * c : a * d, m = op === 'mul' ? b * d : b * c, [rn, rd] = red(n, m);
  for (const k of ['a', 'b', 'c', 'd']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = state[k]; $(`${k}R`).disabled = lesson.lock; }
  document.querySelector('#cR').previousElementSibling.textContent = op === 'mul' ? 'かける数の分子' : 'わる数の分子'; document.querySelector('#dR').previousElementSibling.textContent = op === 'mul' ? 'かける数の分母' : 'わる数の分母';
  $('opSel').value = op; $('opSel').disabled = lesson.lock;
  const res = `${fr(n, m)}${rd !== m ? ` ＝ ${fr(rn, rd)}` : ''}${rn > rd && rd > 1 ? `（${Math.floor(rn / rd)} と ${fr(rn % rd, rd)}）` : ''}`;
  if (op === 'mul') { $('calc').innerHTML = `しき：${fr(a, b)} × ${fr(c, d)}<br>面積図：<b></b><br>答え：<span></span>`; hideable($('calc').querySelector('b'), `1 マスは 1/${b * d} m²、ぬったのは ${a} × ${c} ＝ ${a * c} マス`, hidden); hideable($('calc').querySelector('span'), `${fr(a, b)} × ${fr(c, d)} ＝ (${a} × ${c})/(${b} × ${d}) ＝ ${res}`, hidden); }
  else { $('calc').innerHTML = `しき：${fr(a, b)} ÷ ${fr(c, d)}<br>わる数の逆数をかける：<b></b><br>答え：<span></span>`; hideable($('calc').querySelector('b'), `${fr(a, b)} ÷ ${fr(c, d)} ＝ ${fr(a, b)} × ${fr(d, c)}`, hidden); hideable($('calc').querySelector('span'), `(${a} × ${d})/(${b} × ${c}) ＝ ${res}<br>たしかめ：${fr(...red(n, m))} × ${fr(c, d)} ＝ ${fr(...red(a, b))}（面積）`, hidden); }
  redraw();
}
for (const k of ['a', 'b', 'c', 'd']) slider(`${k}R`, k, state, update, Math.round);
$('opSel').addEventListener('change', (e) => { state.op = e.target.value; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('fraction-multiply', (v, { entered }) => {
  if (entered) { for (const [k, mx] of [['a', 12], ['b', 9], ['c', 9], ['d', 9]]) if (num(v[k]) !== null) state[k] = Math.max(1, Math.min(mx, Math.round(num(v[k])))); if (v.op === 'mul' || v.op === 'div') state.op = v.op; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
