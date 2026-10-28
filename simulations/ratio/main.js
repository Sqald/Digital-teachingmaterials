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
 * 比と比の値（算数 小6）
 * 2 つのコップ。ジュースと牛乳の量を層でかき、まざった色（ジュースの割合で色をまぜる）を上にかく。比の値 a/b が等しければ同じ味。
 */

const state = { a: 2, b: 3, c: 4, d: 6 };
const lesson = { answer: 'show', lock: false };
const f2 = (x) => String(Math.round(x * 100) / 100);
const mix = (j, m) => { const t = j + m > 0 ? j / (j + m) : 0, A = [232, 140, 30], B = [250, 248, 240]; return `rgb(${A.map((v, i) => Math.round(B[i] + (v - B[i]) * t)).join(',')})`; };
const simp = (a, b) => { const k = 10, A = Math.round(a * k), B = Math.round(b * k), g = gcd(A, B); return A && B ? `${A / g}：${B / g}` : `${f2(a)}：${f2(b)}`; };
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), U = (H - 90) / 20;
  const cup = (x, j, m, name) => { const w = Math.min(W * 0.28, 160), yb = H - 40; ctx.fillStyle = 'rgba(232,140,30,0.85)'; ctx.fillRect(x, yb - j * U, w * 0.45, j * U); ctx.fillStyle = 'rgba(240,240,232,1)'; ctx.fillRect(x, yb - j * U - m * U, w * 0.45, m * U); ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1; ctx.strokeRect(x, yb - (j + m) * U, w * 0.45, (j + m) * U);
    ctx.fillStyle = '#1f2933'; ctx.font = `12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('まぜる前', x + w * 0.22, yb + 16);
    const x2 = x + w * 0.55; ctx.fillStyle = mix(j, m); ctx.fillRect(x2, yb - (j + m) * U, w * 0.45, (j + m) * U); ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x2, yb - 20 * U); ctx.lineTo(x2, yb); ctx.lineTo(x2 + w * 0.45, yb); ctx.lineTo(x2 + w * 0.45, yb - 20 * U); ctx.stroke(); ctx.fillStyle = '#1f2933'; ctx.fillText('まぜた後', x2 + w * 0.22, yb + 16);
    ctx.font = `700 16px ${FONT}`; ctx.fillText(`${name}　${f2(j)}：${f2(m)}`, x + w / 2, 24); if (!hidden && m > 0) { ctx.font = `13px ${FONT}`; ctx.fillText(`比の値 ${f2(j / m)}`, x + w / 2, 44); } };
  cup(W * 0.08, state.a, state.b, '①'); cup(W * 0.56, state.c, state.d, '②');
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { a, b, c, d } = state, v1 = b > 0 ? a / b : null, v2 = d > 0 ? c / d : null, same = v1 !== null && v2 !== null && Math.abs(v1 - v2) < 1e-9;
  for (const k of ['a', 'b', 'c', 'd']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = f2(state[k]); } $('aR').disabled = $('bR').disabled = lesson.lock;
  $('calc').innerHTML = `① ${f2(a)}：${f2(b)}　② ${f2(c)}：${f2(d)}<br>比の値：<b></b><br>同じ味？：<span></span>`;
  hideable($('calc').querySelector('b'), `① ${f2(a)} ÷ ${f2(b)} ＝ ${v1 === null ? '―' : f2(v1)}、② ${f2(c)} ÷ ${f2(d)} ＝ ${v2 === null ? '―' : f2(v2)}`, hidden);
  hideable($('calc').querySelector('span'), same ? `同じ味（${f2(a)}：${f2(b)} ＝ ${f2(c)}：${f2(d)}、簡単にすると ${simp(a, b)}）` : `ちがう味（${v1 !== null && v2 !== null ? (v1 > v2 ? '① の方がジュースがこい' : '② の方がジュースがこい') : '牛乳が 0'}）`, hidden);
  redraw();
}
for (const k of ['a', 'b', 'c', 'd']) slider(`${k}R`, k, state, update, (x) => Math.round(x * 10) / 10);
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('ratio', (v, { entered }) => {
  if (entered) for (const k of ['a', 'b', 'c', 'd']) if (num(v[k]) !== null) state[k] = Math.max(0, Math.min(10, num(v[k])));
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
