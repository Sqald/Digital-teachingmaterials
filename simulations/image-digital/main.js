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
 * 画像のデジタル化（画素と階調）（情報Ⅰ (2)）
 * 風景の絵（オフスクリーンに 256×256 でかく）を N×N に平均して標本化し、各色を b ビット（2ᵇ 段階）に量子化してならべる。
 * ドット絵モード：8×8 の白黒をクリックでぬり、行ごとの 0/1 と 16 進数を出す。
 */

const state = { mode: 'photo', col: 'gray', res: 16, bits: 2, grid: false, dot: [0x3c, 0x42, 0xa5, 0x81, 0xa5, 0x99, 0x42, 0x3c] };
const lesson = { answer: 'show', lock: false };
const SRC = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const sky = g.createLinearGradient(0, 0, 0, 170); sky.addColorStop(0, '#4a8fd8'); sky.addColorStop(1, '#cfe6f7'); g.fillStyle = sky; g.fillRect(0, 0, 256, 256); g.fillStyle = '#f7c948'; g.beginPath(); g.arc(196, 60, 26, 0, 7); g.fill(); g.fillStyle = '#6c7f95'; g.beginPath(); g.moveTo(0, 180); g.lineTo(70, 90); g.lineTo(130, 170); g.lineTo(180, 110); g.lineTo(256, 180); g.lineTo(256, 256); g.lineTo(0, 256); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(70, 90); g.lineTo(55, 110); g.lineTo(85, 110); g.fill(); const gr = g.createLinearGradient(0, 170, 0, 256); gr.addColorStop(0, '#5bb15e'); gr.addColorStop(1, '#2f7a3a'); g.fillStyle = gr; g.fillRect(0, 175, 256, 81); g.fillStyle = '#7a4a2a'; g.fillRect(40, 160, 10, 40); g.fillStyle = '#2e8b3e'; g.beginPath(); g.arc(45, 150, 24, 0, 7); g.fill(); g.fillStyle = '#d0402b'; g.fillRect(150, 195, 40, 30); g.fillStyle = '#8a2a1d'; g.beginPath(); g.moveTo(145, 196); g.lineTo(170, 176); g.lineTo(195, 196); g.fill(); return g.getImageData(0, 0, 256, 256).data; })();
function sample(N) { const out = [], s = 256 / N; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let r = 0, g = 0, b = 0, n = 0; for (let y = Math.floor(j * s); y < Math.floor((j + 1) * s); y += Math.max(1, Math.floor(s / 4))) for (let x = Math.floor(i * s); x < Math.floor((i + 1) * s); x += Math.max(1, Math.floor(s / 4))) { const k = (y * 256 + x) * 4; r += SRC[k]; g += SRC[k + 1]; b += SRC[k + 2]; n++; } out.push([r / n, g / n, b / n]); } return out; }
const SRCC = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(SRC), 256, 256), 0, 0); return c; })();
const q = (v, b) => { const L = 2 ** b - 1; return Math.round((Math.round((v / 255) * L) / L) * 255); };
let geo = null;
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup();
  if (state.mode === 'dot') {
    const S = Math.min((H - 30) / 8, W * 0.45 / 8), x0 = 20, y0 = 15; geo = { x0, y0, S };
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const on = (state.dot[j] >> (7 - i)) & 1; ctx.fillStyle = on ? '#1f2933' : '#fff'; ctx.fillRect(x0 + i * S, y0 + j * S, S, S); ctx.strokeStyle = '#c5ccd3'; ctx.lineWidth = 1; ctx.strokeRect(x0 + i * S, y0 + j * S, S, S); }
    ctx.font = `700 ${Math.min(18, S * 0.45)}px ui-monospace, monospace`; ctx.textAlign = 'left'; for (let j = 0; j < 8; j++) { ctx.fillStyle = '#1f2933'; ctx.fillText(hidden ? '????????' : state.dot[j].toString(2).padStart(8, '0'), x0 + 8 * S + 20, y0 + (j + 0.68) * S); ctx.fillStyle = COLORS.main; ctx.fillText(hidden ? '??' : state.dot[j].toString(16).toUpperCase().padStart(2, '0'), x0 + 8 * S + 20 + S * 5.2, y0 + (j + 0.68) * S); }
    return;
  }
  const N = state.res, P = sample(N), size = Math.min(H - 20, W / 2 - 20), xo = 10, yo = (H - size) / 2, px = size / N;
  ctx.drawImage(SRCC, xo, yo, size, size);
  ctx.fillStyle = '#5b6672'; ctx.font = `12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('もとの絵', xo + size / 2, yo - 2 > 10 ? yo - 4 : 12);
  const x1 = W - size - 10;
  P.forEach(([r, g, b], k) => { const i = k % N, j = Math.floor(k / N); let c; if (state.col === 'gray') { const v = q(0.299 * r + 0.587 * g + 0.114 * b, state.bits); c = `rgb(${v},${v},${v})`; } else c = `rgb(${q(r, state.bits)},${q(g, state.bits)},${q(b, state.bits)})`; ctx.fillStyle = c; ctx.fillRect(x1 + i * px, yo + j * px, px + 0.5, px + 0.5); });
  if (state.grid && px >= 4) { ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 0.5; for (let i = 0; i <= N; i++) { ctx.beginPath(); ctx.moveTo(x1 + i * px, yo); ctx.lineTo(x1 + i * px, yo + size); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x1, yo + i * px); ctx.lineTo(x1 + size, yo + i * px); ctx.stroke(); } }
  ctx.fillStyle = '#5b6672'; ctx.fillText(`デジタル化（${N}×${N}、${2 ** state.bits} 段階）`, x1 + size / 2, yo - 2 > 10 ? yo - 4 : 12);
}
const redraw = redrawer(draw);
const fmtB = (bits) => { const B = bits / 8; return B >= 1024 * 1024 ? `${(B / 1048576).toFixed(2)} MB` : B >= 1024 ? `${(B / 1024).toFixed(1)} KB` : `${B} バイト`; };
function update() {
  const hidden = lesson.answer !== 'show', dot = state.mode === 'dot', N = state.res, per = state.bits * (state.col === 'rgb' ? 3 : 1), tot = dot ? 64 : N * N * per;
  $('modeSel').value = state.mode; $('colSel').value = state.col; $('colSel').hidden = dot; $('resRow').hidden = $('bitRow').hidden = dot; $('gridChk').parentElement.hidden = dot; $('gridChk').checked = state.grid;
  $('resR').value = N; $('resV').textContent = N; $('bitR').value = state.bits; $('bitV').textContent = state.bits; $('resR').disabled = $('bitR').disabled = $('modeSel').disabled = lesson.lock;
  $('calc').innerHTML = dot ? `8 × 8 ＝ 64 画素、1 画素 1 ビット（白 0・黒 1）<br>データ量：<b></b>` : `画素の数：${N} × ${N} ＝ ${N * N}<br>1 画素：${state.col === 'rgb' ? `${state.bits} ビット × 3 色 ＝ ` : ''}${per} ビット（${state.col === 'rgb' ? `${2 ** state.bits} の 3 乗 ＝ ${(2 ** (3 * state.bits)).toLocaleString()} 色` : `${2 ** state.bits} 段階`}）<br>データ量：<b></b>`;
  hideable($('calc').querySelector('b'), dot ? '64 ビット ＝ 8 バイト' : `${N * N} × ${per} ＝ ${tot.toLocaleString()} ビット ＝ ${fmtB(tot)}`, hidden);
  redraw();
}
cv.addEventListener('click', (e) => { if (state.mode !== 'dot' || !geo || lesson.lock) return; const r = cv.getBoundingClientRect(), i = Math.floor((e.clientX - r.left - geo.x0) / geo.S), j = Math.floor((e.clientY - r.top - geo.y0) / geo.S); if (i < 0 || i > 7 || j < 0 || j > 7) return; state.dot[j] ^= 1 << (7 - i); update(); });
slider('resR', 'res', state, update, Math.round); slider('bitR', 'bits', state, update, Math.round);
$('modeSel').addEventListener('change', (e) => { state.mode = e.target.value; update(); });
$('colSel').addEventListener('change', (e) => { state.col = e.target.value; update(); });
$('gridChk').addEventListener('change', (e) => { state.grid = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('image-digital', (v, { entered }) => {
  if (entered) { if (v.mode === 'photo' || v.mode === 'dot') state.mode = v.mode; if (v.col === 'gray' || v.col === 'rgb') state.col = v.col; if (num(v.res) !== null) state.res = Math.max(4, Math.min(128, Math.round(num(v.res)))); if (num(v.bits) !== null) state.bits = Math.max(1, Math.min(8, Math.round(num(v.bits)))); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
