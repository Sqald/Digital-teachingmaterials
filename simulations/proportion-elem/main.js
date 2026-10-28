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
 * 比例と反比例（表とグラフ）（算数 小6）
 * 比例 y ＝ a·x、反比例 y ＝ a ÷ x。表は x ＝ 1〜6。グラフは 0〜10 の x で、いまの x の点を赤でしめす。
 * 場面：水そう（x 分で y cm、a は 1 分に上がる cm）／面積 a cm² の長方形（よこ x cm・たて y cm）。
 */

const state = { mode: 'dir', ctx: 'water', a: 3, x: 2 };
const lesson = { answer: 'show', lock: false };
const f2 = (v) => String(Math.round(v * 100) / 100);
const yOf = (x) => (state.mode === 'dir' ? state.a * x : state.a / x);
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), ymax = state.mode === 'dir' ? Math.max(10, state.a * 10) : Math.max(10, state.a), gx0 = 50, gx1 = W * 0.62, gy0 = H - 40, gy1 = 24, X = (x) => gx0 + (x / 10) * (gx1 - gx0), Y = (y) => gy0 - (y / ymax) * (gy0 - gy1);
  const st = ymax > 60 ? 20 : ymax > 25 ? 5 : ymax > 12 ? 2 : 1;
  ctx.strokeStyle = '#eef1f4'; ctx.lineWidth = 1; for (let x = 0; x <= 10; x++) { ctx.beginPath(); ctx.moveTo(X(x), gy0); ctx.lineTo(X(x), gy1); ctx.stroke(); } for (let y = 0; y <= ymax; y += st) { ctx.beginPath(); ctx.moveTo(gx0, Y(y)); ctx.lineTo(gx1, Y(y)); ctx.stroke(); }
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(gx0, gy1 - 6); ctx.lineTo(gx0, gy0); ctx.lineTo(gx1 + 8, gy0); ctx.stroke();
  ctx.fillStyle = '#1f2933'; ctx.font = `11px ${FONT}`; ctx.textAlign = 'center'; for (let x = 0; x <= 10; x += 2) ctx.fillText(String(x), X(x), gy0 + 14); ctx.textAlign = 'right'; for (let y = 0; y <= ymax; y += st * (ymax / st > 12 ? 2 : 1)) ctx.fillText(String(y), gx0 - 6, Y(y) + 4); ctx.textAlign = 'left'; ctx.font = `700 13px ${FONT}`; ctx.fillText('x', gx1 + 10, gy0 + 4); ctx.fillText('y', gx0 - 4, gy1 - 10);
  if (!hidden) { ctx.save(); ctx.beginPath(); ctx.rect(gx0, gy1 - 4, gx1 - gx0, gy0 - gy1 + 4); ctx.clip(); ctx.strokeStyle = COLORS.main; ctx.lineWidth = 2.5; ctx.beginPath(); let first = true; for (let i = 0; i <= 400; i++) { const x = state.mode === 'dir' ? (i / 400) * 10 : 0.05 + (i / 400) * 9.95, y = yOf(x); if (first) { ctx.moveTo(X(x), Y(y)); first = false; } else ctx.lineTo(X(x), Y(y)); } ctx.stroke(); ctx.restore(); for (let x = 1; x <= 6; x++) { ctx.fillStyle = COLORS.main; ctx.beginPath(); ctx.arc(X(x), Y(yOf(x)), 3.5, 0, 7); ctx.fill(); } }
  const y = yOf(state.x); if (y <= ymax) { ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.arc(X(state.x), Y(y), 6, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(208,64,43,0.5)'; ctx.setLineDash([4, 3]); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(state.x), gy0); ctx.lineTo(X(state.x), Y(y)); ctx.lineTo(gx0, Y(y)); ctx.stroke(); ctx.setLineDash([]); }
  // 場面の絵
  const px = W * 0.68, pw = W * 0.3, py = 30, ph = H - 70;
  if (state.ctx === 'water') { const hcm = Math.min(y, 40), tankH = 40; ctx.fillStyle = 'rgba(31,122,209,0.35)'; ctx.fillRect(px + pw * 0.15, py + ph * (1 - hcm / tankH), pw * 0.7, (ph * hcm) / tankH); ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px + pw * 0.15, py); ctx.lineTo(px + pw * 0.15, py + ph); ctx.lineTo(px + pw * 0.85, py + ph); ctx.lineTo(px + pw * 0.85, py); ctx.stroke(); ctx.fillStyle = '#1f2933'; ctx.font = `12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(`${f2(state.x)} 分`, px + pw / 2, py + ph + 16); ctx.fillText(hidden ? '深さ □ cm' : `深さ ${f2(y)} cm`, px + pw / 2, py - 8); }
  else { const s = Math.min(pw / 10, ph / Math.max(10, state.a)), w = Math.min(state.x, 10) * s, h = Math.min(y * s, ph); ctx.fillStyle = 'rgba(232,184,48,0.5)'; ctx.fillRect(px, py + ph - h, w, h); ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.strokeRect(px, py + ph - h, w, h); ctx.fillStyle = '#1f2933'; ctx.font = `12px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(`よこ ${f2(state.x)} cm`, px, py + ph + 16); ctx.fillText(hidden ? 'たて □ cm' : `たて ${f2(y)} cm`, px + w + 4, py + ph - h / 2); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { mode, a } = state, xs = [1, 2, 3, 4, 5, 6];
  $('modeSel').value = mode; $('ctxSel').value = state.ctx; $('modeSel').disabled = $('aR').disabled = lesson.lock; $('aR').value = a; $('aV').textContent = f2(a); $('xR').value = state.x; $('xV').textContent = f2(state.x);
  $('tbl').innerHTML = `<tr><th>x</th>${xs.map((x) => `<td>${x}</td>`).join('')}</tr><tr><th>y</th>${xs.map((x, i) => `<td data-y="${i}"></td>`).join('')}</tr>`; xs.forEach((x, i) => hideable($('tbl').querySelector(`[data-y="${i}"]`), f2(yOf(x)), hidden));
  $('calc').innerHTML = `x ＝ ${f2(state.x)} のとき y ＝ <b></b><br>きまり：<span></span>`;
  hideable($('calc').querySelector('b'), mode === 'dir' ? `${f2(a)} × ${f2(state.x)} ＝ ${f2(yOf(state.x))}` : `${f2(a)} ÷ ${f2(state.x)} ＝ ${f2(yOf(state.x))}`, hidden);
  hideable($('calc').querySelector('span'), mode === 'dir' ? `y ÷ x ＝ ${f2(a)} でいつも同じ。x が 2 倍になると y も 2 倍（${f2(yOf(1))} → ${f2(yOf(2))}）` : `x × y ＝ ${f2(a)} でいつも同じ。x が 2 倍になると y は 1/2（${f2(yOf(1))} → ${f2(yOf(2))}）`, hidden);
  redraw();
}
slider('aR', 'a', state, update, (v) => Math.round(v * 10) / 10); slider('xR', 'x', state, update, (v) => Math.round(v * 10) / 10);
$('modeSel').addEventListener('change', (e) => { state.mode = e.target.value; state.ctx = state.mode === 'dir' ? 'water' : 'rect'; if (state.mode === 'inv' && state.a < 6) state.a = 12; if (state.mode === 'dir' && state.a > 6) state.a = 3; update(); });
$('ctxSel').addEventListener('change', (e) => { state.ctx = e.target.value; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('proportion-elem', (v, { entered }) => {
  if (entered) { if (v.mode === 'dir' || v.mode === 'inv') { state.mode = v.mode; state.ctx = v.mode === 'dir' ? 'water' : 'rect'; } if (num(v.a) !== null) state.a = num(v.a); if (num(v.x) !== null) state.x = num(v.x); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
