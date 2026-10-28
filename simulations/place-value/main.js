'use strict';

/*
 * 大きな数と位取り（算数 小4）
 * 数は「1000 倍した整数（BigInt）」で持つ（小数第 3 位まで）。位取り表は 千兆の位〜1/1000 の位。
 */

const { hideable, COLORS, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const PL = ['千兆', '百兆', '十兆', '一兆', '千億', '百億', '十億', '一億', '千万', '百万', '十万', '一万', '千', '百', '十', '一', '1/10', '1/100', '1/1000'];
const state = { n: 32000000000n, shift: 0, anim: 0 };
const lesson = { answer: 'show', lock: false };
const MAX = 10n ** 19n;
function parse(s) { s = s.replace(/[,\s]/g, '').normalize('NFKC'); if (!/^\d*(\.\d*)?$/.test(s) || !s || s === '.') return null; const [i, f = ''] = s.split('.'); return BigInt((i || '0') + (f + '000').slice(0, 3)); }
function digits() { const s = state.n.toString().padStart(19, '0'); return s.split('').map(Number); }
function toStr(n) { const s = n.toString().padStart(4, '0'), i = s.slice(0, -3).replace(/^0+(?=\d)/, ''), f = s.slice(-3).replace(/0+$/, ''); return f ? `${i}.${f}` : i; }
function reading(n) {
  let ip = n / 1000n, f = n % 1000n; if (ip === 0n && f === 0n) return 'ゼロ';
  const units = ['', '万', '億', '兆']; const parts = []; let k = 0;
  while (ip > 0n) { const g = Number(ip % 10000n); if (g) parts.unshift(`${g}${units[k]}`); ip /= 10000n; k++; }
  let s = parts.join(''); if (f) s += `${s ? '' : '0'}.${f.toString().padStart(3, '0').replace(/0+$/, '')}`; return s;
}
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, D = digits(), first = Math.max(0, Math.min(D.findIndex((d) => d > 0), 12)), from = Math.min(first, 8), cols = PL.slice(from), cw = (W - 10) / cols.length, y = H * 0.3, h = H * 0.42, off = state.anim * cw * state.shift;
  ctx.clearRect(0, 0, W, H);
  cols.forEach((n, i) => { const x = 5 + i * cw, idx = from + i, grp = idx < 4 ? 0 : idx < 8 ? 1 : idx < 12 ? 2 : idx < 16 ? 3 : 4; ctx.fillStyle = ['#f3e8f8', '#e8eef8', '#e8f6ea', '#fff6e0', '#f0f0f0'][grp]; ctx.fillRect(x, y, cw - 2, h); ctx.fillStyle = '#5b6672'; ctx.font = `${Math.min(13, cw * 0.32)}px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(n.replace('一兆', '兆').replace('一億', '億').replace('一万', '万'), x + cw / 2, y - 6);
    const d = D[idx], show = idx <= 15 ? D.slice(0, idx + 1).some((v) => v > 0) || idx === 15 : D.slice(idx).some((v) => v > 0); if (show) { ctx.fillStyle = idx === 15 ? '#1f2933' : '#1f2933'; ctx.font = `700 ${Math.min(34, cw * 0.7)}px ui-monospace, monospace`; ctx.fillText(String(d), x + cw / 2 - off, y + h * 0.66); } });
  const dot = 5 + (16 - from) * cw - 1; ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.arc(dot, y + h * 0.82, 4, 0, 7); ctx.fill();
  ctx.fillStyle = '#1f2933'; ctx.font = `700 16px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText(hidden ? '読み方：？' : `読み方：${reading(state.n)}`, 8, H - 10);
}
const redraw = redrawer(draw);
function update() { const hidden = lesson.answer !== 'show'; $('nIn').value = toStr(state.n); $('calc').innerHTML = `数：${toStr(state.n)}<br>読み方：<b></b>`; hideable($('calc').querySelector('b'), reading(state.n), hidden); redraw(); }
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.shift) { state.anim = Math.min(1, state.anim + dt * 3); if (state.anim >= 1) { state.n = state.shift < 0 ? state.n * 10n ** BigInt(-state.shift) : state.n / 10n ** BigInt(state.shift); if (state.n >= MAX) state.n = MAX - 1n; state.shift = 0; state.anim = 0; update(); } else draw(); } requestAnimationFrame(loop); }
const mul = (k) => { if (state.shift) return; if (k > 0 && state.n * 10n ** BigInt(k) >= MAX) return; if (k < 0 && state.n % 10n ** BigInt(-k) !== 0n) return; state.shift = -k; state.anim = 0; };
$('x10Btn').addEventListener('click', () => mul(1)); $('x100Btn').addEventListener('click', () => mul(2)); $('x1000Btn').addEventListener('click', () => mul(3)); $('d10Btn').addEventListener('click', () => mul(-1));
$('nIn').addEventListener('change', (e) => { const n = parse(e.target.value); if (n !== null && n < MAX) state.n = n; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('place-value', (v, { entered }) => {
  if (entered && v.number) { const n = parse(String(v.number)); if (n !== null && n < MAX) state.n = n; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
