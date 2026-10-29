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
 * 誤り検出・訂正（パリティ）（情報Ⅰ (4)）
 * n×n のデータ ＋ 各行・各列の偶数パリティ（右はしの列と下の行、右下はパリティのパリティ）。
 * puzzle：「雑音を入れる」で 1 ビットをかくれて反転させる。生徒はおかしい行・列を見つけてそのマスをクリックする。
 * row：1 行のデータ ＋ パリティ 1 ビット。雑音は 1〜2 ビット。
 */

const state = { mode: 'puzzle', n: 5, g: [], noise: [], picked: null, sent: [] };
const lesson = { answer: 'show', lock: false };
const M = () => (state.mode === 'row' ? 1 : state.n);
function newData() { const n = state.n, rows = M(), cols = state.mode === 'row' ? 8 : n; const g = Array.from({ length: rows }, () => Array.from({ length: cols }, () => (Math.random() < 0.5 ? 1 : 0))); g.forEach((r) => r.push(r.reduce((s, x) => s ^ x, 0))); if (state.mode !== 'row') { const pr = []; for (let i = 0; i <= cols; i++) pr.push(g.reduce((s, r) => s ^ r[i], 0)); g.push(pr); } state.g = g; state.sent = g.map((r) => [...r]); state.noise = []; state.picked = null; }
const rowBad = (j) => state.g[j].reduce((s, x) => s ^ x, 0) === 1;
const colBad = (i) => state.mode !== 'row' && state.g.reduce((s, r) => s ^ r[i], 0) === 1;
let geo = null;
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), G = state.g, rows = G.length, cols = G[0].length, S = Math.min((W - 120) / cols, (H - 70) / rows, 60), x0 = (W - cols * S) / 2 - 20, y0 = 30;
  geo = { x0, y0, S };
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const par = i === cols - 1 || (state.mode !== 'row' && j === rows - 1), x = x0 + i * S, y = y0 + j * S, nz = state.noise.some(([a, b]) => a === j && b === i), pick = state.picked && state.picked[0] === j && state.picked[1] === i;
    ctx.fillStyle = par ? '#eef1f4' : '#fff'; ctx.fillRect(x, y, S, S); if (nz && (state.mode !== 'puzzle' ? !hidden : state.picked !== null)) { ctx.fillStyle = 'rgba(232,184,48,0.6)'; ctx.fillRect(x, y, S, S); } ctx.strokeStyle = pick ? COLORS.red : '#9aa5b1'; ctx.lineWidth = pick ? 3 : 1; ctx.strokeRect(x, y, S, S);
    ctx.fillStyle = G[j][i] ? '#1f2933' : '#9aa5b1'; ctx.font = `700 ${S * 0.45}px ui-monospace, monospace`; ctx.textAlign = 'center'; ctx.fillText(String(G[j][i]), x + S / 2, y + S * 0.65); }
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0 + (cols - 1) * S, y0 - 6); ctx.lineTo(x0 + (cols - 1) * S, y0 + rows * S + 6); if (state.mode !== 'row') { ctx.moveTo(x0 - 6, y0 + (rows - 1) * S); ctx.lineTo(x0 + cols * S + 6, y0 + (rows - 1) * S); } ctx.stroke();
  ctx.font = `700 13px ${FONT}`; for (let j = 0; j < rows; j++) { const bad = rowBad(j); ctx.fillStyle = bad ? COLORS.red : '#2e9e5b'; ctx.textAlign = 'left'; ctx.fillText(bad ? '✕ 奇数' : '○', x0 + cols * S + 8, y0 + j * S + S * 0.62); }
  if (state.mode !== 'row') for (let i = 0; i < cols; i++) { const bad = colBad(i); ctx.fillStyle = bad ? COLORS.red : '#2e9e5b'; ctx.textAlign = 'center'; ctx.fillText(bad ? '✕' : '○', x0 + i * S + S / 2, y0 + rows * S + 18); }
  ctx.fillStyle = '#5b6672'; ctx.font = `12px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText('灰色のマス：パリティビット（1 の数が偶数になるようにつけたもの）', 10, 16);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', m = state.mode, bads = state.g.map((_, j) => rowBad(j)).filter(Boolean).length + (m !== 'row' ? state.g[0].map((_, i) => colBad(i)).filter(Boolean).length : 0), same = state.g.every((r, j) => r.join() === state.sent[j].join());
  $('modeSel').value = m; $('modeSel').disabled = lesson.lock; $('nRow').hidden = m === 'row'; $('nR').value = state.n; $('nV').textContent = `${state.n} × ${state.n}`;
  let j = '';
  if (m === 'puzzle') { if (!state.noise.length) j = '「雑音を入れる」と、どこか 1 ビットが反転して届く'; else if (state.picked === null) j = '✕ の行と列を見て、まちがえたマスをクリックしよう'; else { const [a, b] = state.noise[0], ok = state.picked[0] === a && state.picked[1] === b; j = ok ? '<b style="color:#2e9e5b">正解！ そのビットを直したよ</b>' : `<span style="color:#d0402b">ちがう。正しくは ${a + 1} 行 ${b + 1} 列</span>`; } }
  else j = state.noise.length ? (bads ? `<span style="color:#d0402b">パリティが合わない → まちがいに気づける</span>` : same ? '正しく届いた' : '<b style="color:#d0402b">パリティは合っているのに、データがちがう！（2 ビットまちがい）</b>') : '「雑音を入れる」で、とちゅうでビットが反転する';
  $('judge').innerHTML = j;
  $('calc').innerHTML = `おかしい行・列の数：${bads}<br>まちがえた場所：<b></b>`;
  hideable($('calc').querySelector('b'), state.noise.length ? state.noise.map(([a, b]) => (m === 'row' ? `${b + 1} ビット目` : `${a + 1} 行 ${b + 1} 列`)).join('、') : 'なし', hidden && !(m === 'puzzle' && state.picked !== null));
  redraw();
}
cv.addEventListener('click', (e) => { if (!geo) return; const r = cv.getBoundingClientRect(), i = Math.floor((e.clientX - r.left - geo.x0) / geo.S), j = Math.floor((e.clientY - r.top - geo.y0) / geo.S); if (j < 0 || j >= state.g.length || i < 0 || i >= state.g[0].length) return; if (state.mode === 'puzzle') { if (!state.noise.length || state.picked !== null) return; state.picked = [j, i]; const [a, b] = state.noise[0]; if (j === a && i === b) state.g[j][i] ^= 1; } else { if (lesson.lock && state.mode === 'row') return; state.g[j][i] ^= 1; if (state.mode === 'free') state.sent = state.g.map((r) => [...r]); } update(); });
$('noiseBtn').addEventListener('click', () => { if (state.mode === 'puzzle' && state.noise.length && state.picked === null) return; if (state.mode === 'puzzle') { newData(); } state.g = state.sent.map((r) => [...r]); state.noise = []; state.picked = null; const k = state.mode === 'row' ? (Math.random() < 0.5 ? 1 : 2) : 1, rows = state.g.length, cols = state.g[0].length; while (state.noise.length < k) { const a = Math.floor(Math.random() * rows), b = Math.floor(Math.random() * cols); if (!state.noise.some(([x, y]) => x === a && y === b)) state.noise.push([a, b]); } state.noise.forEach(([a, b]) => (state.g[a][b] ^= 1)); update(); });
$('newBtn').addEventListener('click', () => { newData(); update(); });
$('modeSel').addEventListener('change', (e) => { state.mode = e.target.value; newData(); update(); });
slider('nR', 'n', state, () => { newData(); update(); }, Math.round);
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
newData(); update();

window.Steps.init('error-detection', (v, { entered }) => {
  if (entered) { if (['puzzle', 'row', 'free'].includes(v.mode)) state.mode = v.mode; if (num(v.n) !== null) state.n = Math.max(3, Math.min(7, Math.round(num(v.n)))); newData(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
