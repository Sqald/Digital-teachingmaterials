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
 * ハフマン符号（情報Ⅰ (2)）
 * 文字の出てくる回数を数え、回数の少ない 2 つの木を合わせる手順を 1 回ずつ進める（同じ回数なら先に並んでいる方）。
 * 葉は下の線にならべ、内側の節の高さは「子の高さの大きい方 ＋ 1」。
 */

const state = { text: 'ABRACADABRA', step: 0 };
const lesson = { answer: 'show', lock: false };
function build() {
  const cnt = new Map(); for (const ch of state.text) cnt.set(ch, (cnt.get(ch) || 0) + 1);
  let forest = [...cnt.entries()].sort((a, b) => b[1] - a[1]).map(([ch, n], i) => ({ ch, n, h: 0, id: i }));
  const hist = [forest.slice()]; let id = forest.length;
  while (forest.length > 1) { const s = forest.map((t, i) => [t, i]).sort((a, b) => a[0].n - b[0].n || a[1] - b[1]); const [A, B] = [s[0][0], s[1][0]], node = { n: A.n + B.n, l: A, r: B, h: Math.max(A.h, B.h) + 1, id: id++ }; const pos = Math.min(forest.indexOf(A), forest.indexOf(B)); forest = forest.filter((t) => t !== A && t !== B); forest.splice(pos, 0, node); hist.push(forest.slice()); }
  return { cnt, hist };
}
const codes = (t, pre = '', out = {}) => { if (!t) return out; if (t.ch !== undefined) out[t.ch] = pre || '0'; else { codes(t.l, pre + '0', out); codes(t.r, pre + '1', out); } return out; };
function draw() {
  const [W, H] = setup(), { hist } = build(), F = hist[Math.min(state.step, hist.length - 1)], leaves = []; const walk = (t) => { if (t.ch !== undefined) leaves.push(t); else { walk(t.l); walk(t.r); } }; F.forEach(walk);
  const n = leaves.length, maxH = Math.max(1, ...F.map((t) => t.h)), dx = (W - 40) / Math.max(1, n), dy = Math.min(60, (H - 90) / maxH), yb = H - 40, pos = new Map();
  leaves.forEach((t, i) => pos.set(t, [20 + (i + 0.5) * dx, yb]));
  const place = (t) => { if (pos.has(t)) return pos.get(t); const a = place(t.l), b = place(t.r), p = [(a[0] + b[0]) / 2, yb - t.h * dy]; pos.set(t, p); return p; };
  F.forEach(place);
  const edge = (t) => { if (t.ch !== undefined) return; const p = pos.get(t); for (const [c, lab] of [[t.l, '0'], [t.r, '1']]) { const q = pos.get(c); ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(...p); ctx.lineTo(...q); ctx.stroke(); ctx.fillStyle = lab === '0' ? COLORS.red : COLORS.main; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(lab, (p[0] + q[0]) / 2 + (lab === '0' ? -8 : 8), (p[1] + q[1]) / 2); edge(c); } };
  F.forEach(edge);
  const node = (t) => { const [x, y] = pos.get(t), leaf = t.ch !== undefined; ctx.fillStyle = leaf ? '#fffaf0' : '#e8eef8'; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, leaf ? 17 : 13, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#1f2933'; ctx.textAlign = 'center'; if (leaf) { ctx.font = `700 15px ${FONT}`; ctx.fillText(t.ch === ' ' ? '␣' : t.ch, x, y + 5); ctx.font = `11px ${FONT}`; ctx.fillStyle = '#5b6672'; ctx.fillText(`${t.n} 回`, x, y + 32); } else { ctx.font = `700 12px ${FONT}`; ctx.fillText(String(t.n), x, y + 4); node(t.l); node(t.r); } };
  F.forEach(node);
  ctx.fillStyle = '#5b6672'; ctx.font = `12px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(`手順 ${Math.min(state.step, hist.length - 1)} / ${hist.length - 1}`, 10, 18);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { cnt, hist } = build(), done = state.step >= hist.length - 1, C = codes(hist[hist.length - 1][0]), k = cnt.size, fixed = Math.max(1, Math.ceil(Math.log2(Math.max(2, k)))), N = [...state.text].length, hb = [...cnt.entries()].reduce((s, [ch, n]) => s + n * C[ch].length, 0);
  $('prevBtn').disabled = state.step <= 0; $('nextBtn').disabled = done; if (document.activeElement !== $('txtIn')) $('txtIn').value = state.text; $('txtIn').disabled = lesson.lock;
  $('tbl').innerHTML = `<tr><th>文字</th><th>回数</th><th>符号</th></tr>${[...cnt.entries()].sort((a, b) => b[1] - a[1]).map(([ch, n]) => `<tr><td>${ch === ' ' ? '␣' : ch.replace(/[<&]/g, '')}</td><td>${n}</td><td data-c="${encodeURIComponent(ch)}"></td></tr>`).join('')}`;
  for (const ch of cnt.keys()) hideable($('tbl').querySelector(`[data-c="${encodeURIComponent(ch)}"]`), C[ch], hidden && !done);
  $('calc').innerHTML = `${N} 文字・${k} 種類<br>同じ長さの符号：${fixed} ビット × ${N} ＝ ${fixed * N} ビット<br>ハフマン符号：<b></b>`;
  hideable($('calc').querySelector('b'), `${hb} ビット（1 文字平均 ${(hb / N).toFixed(2)} ビット、${Math.round((hb / (fixed * N)) * 100)}%）<br>${[...state.text].map((ch) => C[ch]).join(' ')}`, hidden && !done);
  redraw();
}
$('nextBtn').addEventListener('click', () => { state.step++; update(); });
$('prevBtn').addEventListener('click', () => { state.step = Math.max(0, state.step - 1); update(); });
$('allBtn').addEventListener('click', () => { state.step = 999; update(); });
$('txtIn').addEventListener('input', (e) => { state.text = [...e.target.value].slice(0, 40).join('') || 'A'; state.step = 0; update(); });
$('setSel').addEventListener('change', (e) => { if (e.target.value) { state.text = e.target.value; state.step = 0; } e.target.value = ''; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('huffman', (v, { entered }) => {
  if (entered) { if (v.text) state.text = [...String(v.text)].slice(0, 40).join(''); state.step = 0; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
