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
 * 単位量あたりの大きさ（こみぐあい）（算数 小5）
 * 部屋 A・B を、面積に比例する大きさの長方形（よこ：たて ＝ 2：1 くらい）でかき、人数分の点を決まった乱数でちらす。
 */

const state = { aa: 10, pa: 15, ab: 12, pb: 16, unit: 'pp', grid: false };
const lesson = { answer: 'show', lock: false };
const f2 = (v) => String(Math.round(v * 100) / 100);
const rnd = (seed) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };
function room(x0, y0, area, people, U, name, seed) {
  const cols = Math.max(2, Math.round(Math.sqrt(area * 2))), rows = Math.ceil(area / cols), full = Math.floor(area / cols), rem = area - full * cols; // ます目でならべた形（いちばん下の行は rem こ）
  ctx.fillStyle = '#fffaf0'; for (let j = 0; j < rows; j++) { const n = j < full ? cols : rem; ctx.fillRect(x0, y0 + j * U, n * U, U); }
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + cols * U, y0); ctx.lineTo(x0 + cols * U, y0 + full * U); if (rem) { ctx.lineTo(x0 + rem * U, y0 + full * U); ctx.lineTo(x0 + rem * U, y0 + rows * U); ctx.lineTo(x0, y0 + rows * U); } else ctx.lineTo(x0, y0 + full * U); ctx.closePath(); ctx.stroke();
  if (state.grid) { ctx.strokeStyle = 'rgba(31,41,51,0.25)'; ctx.lineWidth = 1; for (let j = 0; j < rows; j++) { const n = j < full ? cols : rem; for (let i = 0; i < n; i++) ctx.strokeRect(x0 + i * U, y0 + j * U, U, U); } }
  const r = rnd(seed); for (let k = 0; k < people; k++) { const c = Math.floor(r() * area), j = Math.floor(c / cols), i = c % cols, px = x0 + (i + 0.15 + r() * 0.7) * U, py = y0 + (j + 0.15 + r() * 0.7) * U; ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.arc(px, py, Math.max(3, U * 0.12), 0, 7); ctx.fill(); }
  ctx.fillStyle = '#1f2933'; ctx.font = `700 15px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(`${name}：${area} m²・${people} 人`, x0, y0 - 10);
  return rows;
}
function draw() {
  const [W, H] = setup(), dims = (a) => { const c = Math.max(2, Math.round(Math.sqrt(a * 2))); return [c, Math.ceil(a / c)]; }, [ca, ra] = dims(state.aa), [cb, rb] = dims(state.ab), U = Math.min((W - 80) / (ca + cb), (H - 60) / Math.max(ra, rb));
  room(20, 40, state.aa, state.pa, U, 'A', 12345); room(60 + ca * U, 40, state.ab, state.pb, U, 'B', 67890);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { aa, pa, ab, pb, unit } = state;
  for (const k of ['aa', 'pa', 'ab', 'pb']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = state[k]; $(`${k}R`).disabled = lesson.lock; } $('unitSel').value = unit; $('gridChk').checked = state.grid;
  const A = unit === 'pp' ? pa / aa : aa / pa, B = unit === 'pp' ? pb / ab : ab / pb, u = unit === 'pp' ? '人' : 'm²', moreA = unit === 'pp' ? A > B : A < B, eq = Math.abs(pa / aa - pb / ab) < 1e-9;
  const sA = unit === 'pp' ? `${pa} ÷ ${aa} ＝ ${f2(A)} ${u}` : `${aa} ÷ ${pa} ＝ ${f2(A)} ${u}`, sB = unit === 'pp' ? `${pb} ÷ ${ab} ＝ ${f2(B)} ${u}` : `${ab} ÷ ${pb} ＝ ${f2(B)} ${u}`;
  $('calc').innerHTML = `${unit === 'pp' ? '1 m² あたりの人数' : '1 人あたりの面積'}<br>A：<b></b><br>B：<i></i><br>こんでいるのは：<span></span>`;
  hideable($('calc').querySelector('b'), sA, hidden); hideable($('calc').querySelector('i'), sB, hidden); hideable($('calc').querySelector('span'), eq ? '同じ' : moreA ? 'A' : 'B', hidden);
  redraw();
}
for (const k of ['aa', 'pa', 'ab', 'pb']) slider(`${k}R`, k, state, update, Math.round);
$('unitSel').addEventListener('change', (e) => { state.unit = e.target.value; update(); });
$('gridChk').addEventListener('change', (e) => { state.grid = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('per-unit', (v, { entered }) => {
  if (entered) { for (const k of ['aa', 'pa', 'ab', 'pb']) if (num(v[k]) !== null) state[k] = Math.round(num(v[k])); if (v.unit === 'pp' || v.unit === 'ap') state.unit = v.unit; if (v.grid !== undefined && v.grid !== null) state.grid = !!v.grid; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
