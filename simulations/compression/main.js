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
 * データの圧縮（ランレングス）（情報Ⅰ (2)）
 * 24×16 の白黒の絵。各行を「白から始まるランの長さ」の列にして、1 つの数を 5 ビット（0〜31）で記録する。
 * パズル：お題の絵の符号だけを見せ、生徒がマスをぬってもとにもどす。
 */

const CW = 24, CH = 16, NB = 5;
const gen = (f) => Array.from({ length: CH }, (_, j) => Array.from({ length: CW }, (_, i) => (f(i, j) ? '#' : '.')).join(''));
const PICS = {
  heart: gen((i, j) => { const x = (i - 11.5) / 9.5, y = 1.15 - j * 0.1433; return (x * x + y * y - 1) ** 3 - x * x * y ** 3 <= 0; }),
  stripe: gen((i, j) => Math.floor(j / 2) % 2 === 1),
  check: gen((i, j) => (i + j) % 2 === 1),
  blank: gen(() => false),
};
const toGrid = (p) => p.map((r) => [...r].map((c) => (c === '#' ? 1 : 0)));
const state = { mode: 'enc', pic: 'heart', g: toGrid(PICS.heart), target: toGrid(PICS.heart) };
const lesson = { answer: 'show', lock: false };
const runs = (row) => { const out = []; let cur = 0, n = 0; for (const b of row) { if (b === cur) n++; else { out.push(n); cur = b; n = 1; } } out.push(n); return out; };
let geo = null;
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), S = Math.min((W * 0.56) / CW, (H - 30) / CH), x0 = 14, y0 = (H - S * CH) / 2, G = state.g, T = state.mode === 'dec' ? state.target : G;
  geo = { x0, y0, S };
  for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { ctx.fillStyle = G[j][i] ? '#1f2933' : '#fff'; ctx.fillRect(x0 + i * S, y0 + j * S, S, S); ctx.strokeStyle = '#c5ccd3'; ctx.lineWidth = 1; ctx.strokeRect(x0 + i * S, y0 + j * S, S, S); }
  const xc = x0 + CW * S + 20; ctx.font = `700 ${Math.min(14, S * 0.75)}px ui-monospace, monospace`; ctx.textAlign = 'left';
  for (let j = 0; j < CH; j++) { const rr = runs(T[j]), ok = state.mode === 'dec' && runs(G[j]).join() === rr.join(); ctx.fillStyle = state.mode === 'dec' ? (ok ? '#2e9e5b' : '#1f2933') : '#1f2933'; const txt = state.mode === 'enc' && hidden ? '?' : rr.join(', '); ctx.fillText(txt + (ok ? '  ✓' : ''), xc, y0 + (j + 0.7) * S); }
  ctx.fillStyle = '#5b6672'; ctx.font = `12px ${FONT}`; ctx.fillText(state.mode === 'dec' ? '符号（これを見てぬろう）' : '符号（白, 黒, 白, …）', xc, y0 - 6);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', T = state.mode === 'dec' ? state.target : state.g, cnt = T.reduce((s, r) => s + runs(r).length, 0), raw = CW * CH, comp = cnt * NB, solved = state.mode === 'dec' && state.g.every((r, j) => r.join() === state.target[j].join());
  $('modeSel').value = state.mode; $('picSel').value = state.pic; $('modeSel').disabled = lesson.lock;
  $('judge').hidden = state.mode !== 'dec'; $('judge').innerHTML = state.mode === 'dec' ? (solved ? '<b style="color:#2e9e5b">もとの絵にもどった！</b>' : '符号のとおりにマスをぬろう') : '';
  $('calc').innerHTML = `もとのデータ：${CW} × ${CH} ＝ ${raw} ビット<br>圧縮後：<b></b><br>圧縮率：<span></span>`;
  hideable($('calc').querySelector('b'), `数が ${cnt} こ × ${NB} ビット ＝ ${comp} ビット`, hidden && !solved); hideable($('calc').querySelector('span'), `${comp} ÷ ${raw} ＝ ${(comp / raw * 100).toFixed(0)}%${comp > raw ? '（もとより大きくなった！）' : ''}`, hidden && !solved);
  redraw();
}
cv.addEventListener('click', (e) => { if (!geo) return; const r = cv.getBoundingClientRect(), i = Math.floor((e.clientX - r.left - geo.x0) / geo.S), j = Math.floor((e.clientY - r.top - geo.y0) / geo.S); if (i < 0 || i >= CW || j < 0 || j >= CH) return; state.g[j][i] ^= 1; update(); });
$('modeSel').addEventListener('change', (e) => { state.mode = e.target.value; if (state.mode === 'dec') { state.target = toGrid(PICS[state.pic]); state.g = toGrid(PICS.blank); } else state.g = toGrid(PICS[state.pic]); update(); });
$('picSel').addEventListener('change', (e) => { state.pic = e.target.value; if (state.mode === 'dec') { state.target = toGrid(PICS[state.pic]); state.g = toGrid(PICS.blank); } else state.g = toGrid(PICS[state.pic]); update(); });
$('clrBtn').addEventListener('click', () => { state.g = toGrid(PICS.blank); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('compression', (v, { entered }) => {
  if (entered) { if (v.mode === 'enc' || v.mode === 'dec') state.mode = v.mode; if (PICS[v.pic]) state.pic = v.pic; if (state.mode === 'dec') { state.target = toGrid(PICS[state.pic]); state.g = toGrid(PICS.blank); } else state.g = toGrid(PICS[state.pic]); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
