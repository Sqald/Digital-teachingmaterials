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
 * 帯グラフと円グラフ（算数 小5）
 * 表の項目（名前・数）から百分率（四捨五入して整数、合計 100 になるよう最大の項目で調整）を出し、帯グラフと円グラフをかく。
 * 大きい順にならべ、「その他」はさいご。
 */

const SETS = { lunch: [['カレー', 34], ['あげパン', 22], ['からあげ', 18], ['ハンバーグ', 12], ['その他', 14]], land: [['森林', 66], ['農地', 12], ['宅地', 5], ['道路', 4], ['その他', 13]], time: [['すいみん', 9], ['学校', 7], ['家での勉強', 1.5], ['遊び', 2.5], ['その他', 4]] };
const PAL = ['#d0402b', '#1f7ad1', '#e8b830', '#2e9e5b', '#7c4db8', '#9aa5b1', '#e67e22', '#16a085'];
const state = { items: SETS.lunch.map((x) => [...x]) };
const lesson = { answer: 'show', lock: false };
function pct() {
  const tot = state.items.reduce((s, [, v]) => s + Math.max(0, v), 0); if (tot <= 0) return { tot, rows: [] };
  let rows = state.items.map(([n, v], i) => ({ n, v: Math.max(0, v), i, raw: (Math.max(0, v) / tot) * 100 })); rows.forEach((r) => (r.p = Math.round(r.raw)));
  const sum = rows.reduce((s, r) => s + r.p, 0); if (sum !== 100) { const other = rows.find((r) => r.n === 'その他'), big = other || rows.reduce((a, b) => (b.v > a.v ? b : a)); big.p += 100 - sum; big.adj = 100 - sum; }
  rows.sort((a, b) => (a.n === 'その他') - (b.n === 'その他') || b.v - a.v); return { tot, rows };
}
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), { rows } = pct(); if (!rows.length) return;
  const bx = 20, bw = W - 40, by = 40, bh = 46; let x = bx;
  ctx.fillStyle = '#1f2933'; ctx.font = `700 14px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText('帯グラフ', bx, by - 12);
  rows.forEach((r) => { const w = (bw * r.p) / 100; ctx.fillStyle = PAL[r.i % PAL.length]; ctx.globalAlpha = 0.75; ctx.fillRect(x, by, w, bh); ctx.globalAlpha = 1; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(x, by, w, bh); ctx.fillStyle = '#1f2933'; ctx.font = `12px ${FONT}`; ctx.textAlign = 'center'; if (w > 36) { ctx.fillText(r.n, x + w / 2, by + 20); ctx.fillText(hidden ? '？%' : `${r.p}%`, x + w / 2, by + 36); } x += w; });
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1; ctx.font = `10px ${FONT}`; ctx.textAlign = 'center'; for (let k = 0; k <= 100; k += 10) { const xx = bx + (bw * k) / 100; ctx.beginPath(); ctx.moveTo(xx, by + bh); ctx.lineTo(xx, by + bh + (k % 50 ? 4 : 7)); ctx.stroke(); ctx.fillText(String(k), xx, by + bh + 17); }
  const R = Math.min((H - by - bh - 60) / 2, W / 4), cx = W / 2, cy = by + bh + 40 + R; let a = -Math.PI / 2;
  ctx.fillStyle = '#1f2933'; ctx.font = `700 14px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText('円グラフ', bx, by + bh + 46);
  rows.forEach((r) => { const da = (2 * Math.PI * r.p) / 100; ctx.fillStyle = PAL[r.i % PAL.length]; ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, a, a + da); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); if (r.p >= 5) { const m = a + da / 2; ctx.fillStyle = '#1f2933'; ctx.font = `12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(r.n, cx + R * 0.62 * Math.cos(m), cy + R * 0.62 * Math.sin(m)); ctx.fillText(hidden ? '？%' : `${r.p}%`, cx + R * 0.62 * Math.cos(m), cy + R * 0.62 * Math.sin(m) + 14); } a += da; });
  for (let k = 0; k < 100; k += 10) { const t = -Math.PI / 2 + (2 * Math.PI * k) / 100; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx + R * Math.cos(t), cy + R * Math.sin(t)); ctx.lineTo(cx + (R + 6) * Math.cos(t), cy + (R + 6) * Math.sin(t)); ctx.stroke(); }
}
const redraw = redrawer(draw);
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function table() {
  const hidden = lesson.answer !== 'show', { tot, rows } = pct(), byI = Object.fromEntries(rows.map((r) => [r.i, r]));
  $('tbl').innerHTML = `<tr><th>項目</th><th>数</th><th>百分率</th></tr>${state.items.map(([n, v], i) => `<tr><td><input data-i="${i}" data-k="0" value="${esc(n)}" aria-label="項目 ${i + 1} の名前"></td><td><input data-i="${i}" data-k="1" value="${v}" inputmode="decimal" aria-label="項目 ${i + 1} の数"></td><td class="p" data-p="${i}"></td></tr>`).join('')}<tr><td>合計</td><td style="text-align:right">${Math.round(tot * 100) / 100}</td><td class="p">100%</td></tr>`;
  state.items.forEach((_, i) => { const r = byI[i]; hideable($('tbl').querySelector(`[data-p="${i}"]`), r ? `${r.p}%${r.adj ? `（${r.adj > 0 ? '+' : ''}${r.adj}）` : ''}` : '', hidden); });
  $('tbl').querySelectorAll('input').forEach((el) => { el.disabled = lesson.lock; el.addEventListener('change', (e) => { const i = Number(e.target.dataset.i), k = Number(e.target.dataset.k); state.items[i][k] = k ? Math.max(0, Number(String(e.target.value).normalize('NFKC')) || 0) : e.target.value; update(); }); });
}
function update() {
  const hidden = lesson.answer !== 'show', { tot, rows } = pct(); table(); $('addBtn').disabled = lesson.lock || state.items.length >= 8; $('delBtn').disabled = lesson.lock || state.items.length <= 2; $('setSel').disabled = lesson.lock;
  const top = rows[0]; $('calc').innerHTML = top ? `${top.n} の割合：<b></b>` : '数を入れてください'; if (top) hideable($('calc').querySelector('b'), `${top.v} ÷ ${Math.round(tot * 100) / 100} ＝ ${(top.v / tot).toFixed(3)} → 約 ${Math.round(top.raw)}%`, hidden);
  redraw();
}
$('addBtn').addEventListener('click', () => { const k = state.items.findIndex(([n]) => n === 'その他'); state.items.splice(k < 0 ? state.items.length : k, 0, [`項目 ${state.items.length + 1}`, 5]); update(); });
$('delBtn').addEventListener('click', () => { state.items.pop(); update(); });
$('setSel').addEventListener('change', (e) => { if (SETS[e.target.value]) state.items = SETS[e.target.value].map((x) => [...x]); e.target.value = ''; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('band-pie-graph', (v, { entered }) => {
  if (entered && SETS[v.set]) state.items = SETS[v.set].map((x) => [...x]);
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
