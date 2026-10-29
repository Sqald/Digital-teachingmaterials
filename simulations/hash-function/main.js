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
 * ハッシュ関数と改ざん検出（情報Ⅰ (4)）
 * ブラウザの crypto.subtle.digest('SHA-256') で文 A・B のハッシュ値を求め、256 ビットを 16×16 のマスでかく（1 は色つき）。
 * aval：A と B でちがうビットを赤でしめす。pass：保存されたハッシュ値と、入力したパスワードのハッシュ値をくらべる。tamper：公開されたハッシュ値と、いまの文書のハッシュ値をくらべる。
 */

const SETS = { aval: ['こんにちは', 'こんにちわ'], pass: ['sakura2024', ''], tamper: ['けいやく書：A さんは B さんに 10000 円をはらう。', 'けいやく書：A さんは B さんに 10000 円をはらう。'] };
const state = { mode: 'aval', a: SETS.aval[0], b: SETS.aval[1], ha: null, hb: null };
const lesson = { answer: 'show', lock: false };
const sha = async (s) => { const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(buf)]; };
const hex = (h) => (h ? h.map((x) => x.toString(16).padStart(2, '0')).join('') : '…');
const bits = (h) => (h ? h.flatMap((x) => Array.from({ length: 8 }, (_, i) => (x >> (7 - i)) & 1)) : []);
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), A = bits(state.ha), B = bits(state.hb), S = Math.min((W - 60) / 32, (H - 70) / 16), g = (x0, arr, other, title) => { ctx.fillStyle = '#1f2933'; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(title, x0, 20); for (let k = 0; k < 256; k++) { const i = k % 16, j = Math.floor(k / 16), x = x0 + i * S, y = 30 + j * S, v = arr[k], diff = other.length && v !== other[k] && state.mode !== 'pass' && !hidden; ctx.fillStyle = v ? (diff ? COLORS.red : '#1f7ad1') : diff ? 'rgba(208,64,43,0.25)' : '#eef1f4'; ctx.fillRect(x + 0.5, y + 0.5, S - 1, S - 1); } };
  const names = { aval: ['文 A のハッシュ値', '文 B のハッシュ値'], pass: ['保存されているハッシュ値', '入力したパスワードのハッシュ値'], tamper: ['公開されたハッシュ値（はじめの文書）', 'いまの文書のハッシュ値'] }[state.mode];
  g(20, A, B, names[0]); g(W / 2 + 10, B, A, names[1]);
  ctx.fillStyle = '#5b6672'; ctx.font = `12px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText('256 ビット（1 は色つき）。16 進数で 64 文字', 20, H - 10);
}
const redraw = redrawer(draw);
async function recompute() { const [ha, hb] = await Promise.all([sha(state.a), sha(state.b)]); state.ha = ha; state.hb = hb; update(); }
function update() {
  const hidden = lesson.answer !== 'show', m = state.mode, A = bits(state.ha), B = bits(state.hb), diff = A.filter((v, i) => v !== B[i]).length, same = hex(state.ha) === hex(state.hb);
  $('modeSel').value = m; $('modeSel').disabled = lesson.lock;
  $('aLbl').textContent = { aval: '文 A', pass: 'サーバに登録したパスワード（本当は保存されない）', tamper: 'はじめの文書（ハッシュ値を公開した）' }[m]; $('bLbl').textContent = { aval: '文 B（1 文字だけかえてみよう）', pass: 'ログインで入力するパスワード', tamper: 'いまの文書（書きかえてみよう）' }[m];
  if (document.activeElement !== $('aIn')) $('aIn').value = state.a; if (document.activeElement !== $('bIn')) $('bIn').value = state.b; $('aIn').readOnly = m === 'tamper' && lesson.lock;
  $('judge').innerHTML = m === 'pass' ? (state.b === '' ? 'パスワードを入力しよう' : same ? '<b style="color:#2e9e5b">ハッシュ値が一致 → ログインできる</b>' : '<span style="color:#d0402b">ハッシュ値がちがう → ログインできない</span>') : m === 'tamper' ? (same ? '<b style="color:#2e9e5b">一致：書きかえられていない</b>' : '<b style="color:#d0402b">ちがう：書きかえ（改ざん）がある！</b>') : '';
  $('judge').hidden = m === 'aval';
  $('calc').innerHTML = `${m === 'pass' ? '保存' : 'A'}：<span style="font-family:ui-monospace,monospace;font-size:0.8em;word-break:break-all">${hex(state.ha)}</span><br>${m === 'pass' ? '入力' : 'B'}：<span style="font-family:ui-monospace,monospace;font-size:0.8em;word-break:break-all">${hex(state.hb)}</span><br>ちがうビットの数：<b></b>`;
  hideable($('calc').querySelector('b'), `${diff} / 256${diff ? `（約 ${Math.round((diff / 256) * 100)}%）` : '（同じ）'}`, hidden);
  redraw();
}
$('aIn').addEventListener('input', (e) => { state.a = e.target.value.slice(0, 500); recompute(); });
$('bIn').addEventListener('input', (e) => { state.b = e.target.value.slice(0, 500); recompute(); });
$('modeSel').addEventListener('change', (e) => { state.mode = e.target.value; [state.a, state.b] = SETS[state.mode]; recompute(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); recompute();

window.Steps.init('hash-function', (v, { entered }) => {
  if (entered) { if (SETS[v.mode]) { state.mode = v.mode; [state.a, state.b] = SETS[v.mode]; } if (v.a) state.a = String(v.a); if (v.b !== undefined && v.b !== null && v.b !== '') state.b = String(v.b); recompute(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
