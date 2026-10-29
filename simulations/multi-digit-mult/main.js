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
 * かけ算の筆算と面積図（算数 小3〜小4）
 * a × b を、たて a（十の位・一の位）× よこ b（十の位・一の位）の長方形に分ける。筆算（b の一の位をかけた段・十の位をかけた段）を下の小さいキャンバスにかく。
 */

const state = { a: 23, b: 14, grid: false };
const lesson = { answer: 'show', lock: false };
const PC = ['rgba(208,64,43,0.45)', 'rgba(31,122,209,0.4)', 'rgba(46,158,91,0.4)', 'rgba(232,184,48,0.6)'];
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), { a, b } = state, a1 = Math.floor(a / 10) * 10, a0 = a % 10, b1 = Math.floor(b / 10) * 10, b0 = b % 10, U = Math.min((W - 110) / b, (H - 70) / a), x0 = 70, y0 = 36;
  const parts = [[0, 0, b1, a1, 0], [b1, 0, b0, a1, 1], [0, a1, b1, a0, 2], [b1, a1, b0, a0, 3]];
  for (const [x, y, w, h, c] of parts) { if (!w || !h) continue; ctx.fillStyle = PC[c]; ctx.fillRect(x0 + x * U, y0 + y * U, w * U, h * U); ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.strokeRect(x0 + x * U, y0 + y * U, w * U, h * U); if (w * U > 40 && h * U > 18) { ctx.fillStyle = '#1f2933'; ctx.font = `700 ${Math.min(15, h * U * 0.4)}px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(`${h}×${w}`, x0 + (x + w / 2) * U, y0 + (y + h / 2) * U); if (!hidden) { ctx.font = `${Math.min(13, h * U * 0.32)}px ${FONT}`; ctx.fillText(`＝ ${h * w}`, x0 + (x + w / 2) * U, y0 + (y + h / 2) * U + 16); } } }
  if (state.grid && U >= 4) { ctx.strokeStyle = 'rgba(31,41,51,0.15)'; ctx.lineWidth = 0.5; for (let i = 1; i < b; i++) { ctx.beginPath(); ctx.moveTo(x0 + i * U, y0); ctx.lineTo(x0 + i * U, y0 + a * U); ctx.stroke(); } for (let j = 1; j < a; j++) { ctx.beginPath(); ctx.moveTo(x0, y0 + j * U); ctx.lineTo(x0 + b * U, y0 + j * U); ctx.stroke(); } }
  ctx.fillStyle = '#1f2933'; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'center'; if (b1) ctx.fillText(String(b1), x0 + (b1 / 2) * U, y0 - 8); if (b0) ctx.fillText(String(b0), x0 + (b1 + b0 / 2) * U, y0 - 8); ctx.textAlign = 'right'; if (a1) ctx.fillText(String(a1), x0 - 8, y0 + (a1 / 2) * U + 4); if (a0) ctx.fillText(String(a0), x0 - 8, y0 + (a1 + a0 / 2) * U + 4);
  // 筆算
  const hc = $('hissan'), hx = hc.getContext('2d'), r = hc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; hc.width = Math.max(1, r.width * dpr); hc.height = Math.max(1, r.height * dpr); hx.setTransform(dpr, 0, 0, dpr, 0, 0); hx.clearRect(0, 0, r.width, r.height);
  const cw = 22, rx = r.width / 2 + 60, row = 30, line = (y, w) => { hx.strokeStyle = '#1f2933'; hx.lineWidth = 1.5; hx.beginPath(); hx.moveTo(rx - w * cw, y); hx.lineTo(rx + 4, y); hx.stroke(); };
  const put = (s, y, col, shift = 0) => { hx.fillStyle = col; hx.font = `700 20px ui-monospace, monospace`; hx.textAlign = 'center'; [...s].reverse().forEach((d, i) => hx.fillText(d, rx - (i + shift + 0.5) * cw, y)); };
  put(String(a), 24, '#1f2933'); put(String(b), 24 + row, '#1f2933'); hx.font = `700 18px ${FONT}`; hx.fillStyle = '#1f2933'; hx.fillText('×', rx - 5 * cw, 24 + row); line(32 + row, 5);
  const p0 = a * b0, p1 = a * (b1 / 10); if (b1) { put(hidden ? '?'.repeat(String(p0).length) : String(p0), 24 + 2 * row, '#d0402b'); put(hidden ? '?'.repeat(String(p1).length) : String(p1), 24 + 3 * row, '#1f7ad1', 1); line(32 + 3 * row, 5); put(hidden ? '?' : String(a * b), 24 + 4 * row, '#1f2933'); } else put(hidden ? '?' : String(a * b), 24 + 2 * row, '#1f2933');
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { a, b } = state, a1 = Math.floor(a / 10) * 10, a0 = a % 10, b1 = Math.floor(b / 10) * 10, b0 = b % 10;
  $('aR').value = a; $('aV').textContent = a; $('bR').value = b; $('bV').textContent = b; $('aR').disabled = $('bR').disabled = lesson.lock; $('gridChk').checked = state.grid;
  const terms = [[a1, b1], [a1, b0], [a0, b1], [a0, b0]].filter(([x, y]) => x && y);
  $('calc').innerHTML = `${a} × ${b}<br>面積図：<b></b><br>筆算：<span></span>`;
  hideable($('calc').querySelector('b'), `${terms.map(([x, y]) => `${x}×${y}`).join(' ＋ ')} ＝ ${terms.map(([x, y]) => x * y).join(' ＋ ')} ＝ ${a * b}`, hidden);
  hideable($('calc').querySelector('span'), b1 ? `${a} × ${b0} ＝ ${a * b0}（赤：図の右の 2 つ）、${a} × ${b1} ＝ ${a * b1}（青：図の左の 2 つ）、${a * b0} ＋ ${a * b1} ＝ ${a * b}` : `${a} × ${b0} ＝ ${a * b}`, hidden);
  redraw();
}
slider('aR', 'a', state, update, Math.round); slider('bR', 'b', state, update, Math.round);
$('gridChk').addEventListener('change', (e) => { state.grid = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('multi-digit-mult', (v, { entered }) => {
  if (entered) { if (num(v.a) !== null) state.a = Math.max(10, Math.min(99, Math.round(num(v.a)))); if (num(v.b) !== null) state.b = Math.max(2, Math.min(99, Math.round(num(v.b)))); if (v.grid !== undefined && v.grid !== null) state.grid = !!v.grid; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
