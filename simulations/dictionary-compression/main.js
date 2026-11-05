'use strict';

/*
 * 辞書式圧縮（情報Ⅰ (2)）LZ77。文字を 1 手ずつ処理し、前の窓の中で最長の一致をさがす。
 * データ量の計算：文字 1 つ＝2 バイト（UTF-16 と考える）、参照 1 つ＝3 バイト（きょり 2 バイト＋長さ 1 バイト）、
 * どちらかを区別する印を 1 トークンあたり 1 ビット足す。
 */
const { $, range, num, esc } = window.Kit;
const { hideable } = window.Plot;
const EX = {
  rep: 'となりの客はよく柿食う客だ。となりの客はよく柿食う客だ。となりの客はよく柿食う客だ。',
  poem: 'かえるのうたが きこえてくるよ ぐわ ぐわ ぐわ ぐわ げげげげげげげげ ぐわ ぐわ ぐわ',
  rand: 'kQ7zP2mXv9wT4bNc8sRf1LgY6dJh3UeA0oIy5',
  same: 'あああああああああああああああああああああああああああああああ',
};
const state = { src: EX.rep, win: 64, min: 3, pos: 0, tokens: [], last: null };
const lesson = { answer: 'show' };
function find(i) {
  const s = state.src; let best = { len: 0, dist: 0 };
  for (let j = Math.max(0, i - state.win); j < i; j++) { let l = 0; while (i + l < s.length && s[j + l] === s[i + l] && l < 255) l++; if (l >= best.len && l > 0) best = { len: l, dist: i - j }; }
  return best;
}
function step() {
  const s = state.src;
  if (state.pos >= s.length) return false;
  const m = find(state.pos);
  if (m.len >= state.min) { state.tokens.push({ d: m.dist, l: m.len }); state.last = { start: state.pos, len: m.len, from: state.pos - m.dist }; state.pos += m.len; }
  else { state.tokens.push({ c: s[state.pos] }); state.last = { start: state.pos, len: 1, from: null }; state.pos++; }
  return true;
}
const decode = () => { let out = ''; for (const t of state.tokens) { if (t.c !== undefined) out += t.c; else for (let k = 0; k < t.l; k++) out += out[out.length - t.d]; } return out; };
const sizeOf = () => state.tokens.reduce((a, t) => a + (t.c !== undefined ? 2 : 3), 0) + state.tokens.length / 8;
function reset() { state.pos = 0; state.tokens = []; state.last = null; update(); }
function update() {
  $('winR').value = state.win; $('winV').textContent = `${state.win} 文字`;
  $('minR').value = state.min; $('minV').textContent = `${state.min} 文字`;
  if (document.activeElement !== $('src')) $('src').value = state.src;
  const s = state.src, L = state.last;
  let html = '';
  for (let i = 0; i < s.length; i++) {
    let st = '';
    if (L && i >= L.start && i < L.start + L.len) st = 'background:#bcd6ef;font-weight:700';
    else if (L && L.from !== null && i >= L.from && i < L.from + L.len) st = 'background:#fbd7c3';
    else if (i >= state.pos) st = 'color:#a5afb9';
    html += `<span style="${st}">${esc(s[i])}</span>`;
  }
  $('view').innerHTML = html || '（文章がありません）';
  $('tokens').innerHTML = state.tokens.map((t) => (t.c !== undefined ? esc(t.c) : `<span class="pill warn">◀${t.d},${t.l}</span>`)).join(' ') || '—';
  $('explain').textContent = !L ? '「1 手進む」を押そう。' : L.from === null ? `「${s[L.start]}」は、前に ${state.min} 文字以上同じ所がないので、文字のまま書く。` : `「${s.slice(L.start, L.start + L.len)}」は ${L.start - L.from} 文字前と同じ。${L.len} 文字分を 1 つの参照で書く。`;
  const orig = s.length * 2, now = sizeOf() + (s.length - state.pos) * 2, done = state.pos >= s.length, hidden = lesson.answer !== 'show';
  $('before').textContent = `${orig} B`;
  hideable($('after'), `${now.toFixed(1)} B`, hidden && !done);
  hideable($('ratio'), `${((now / (orig || 1)) * 100).toFixed(0)}%`, hidden && !done);
  const lit = state.tokens.filter((t) => t.c !== undefined).length, ref = state.tokens.length - lit;
  $('calc').innerHTML = `文字 ${lit} 個 × 2 B ＋ 参照 ${ref} 個 × 3 B ＋ 印 ${state.tokens.length} ビット ÷ 8${done ? '' : `<br>まだの文字 ${s.length - state.pos} 個 × 2 B`}`;
  const d = decode();
  $('restore').innerHTML = `復元すると：${d === s.slice(0, state.pos) ? '<span class="pill ok">もとと完全に同じ</span>' : '<span class="pill warn">ちがう</span>'}`;
}
$('src').addEventListener('input', (e) => { state.src = e.target.value.slice(0, 1200); reset(); });
$('stepBtn').addEventListener('click', () => { step(); update(); });
$('allBtn').addEventListener('click', () => { while (step()); update(); });
$('resetBtn').addEventListener('click', reset);
$('exSel').addEventListener('change', (e) => { if (e.target.value) { state.src = EX[e.target.value]; e.target.value = ''; reset(); } });
range('winR', (v) => { state.win = Math.round(v); reset(); });
range('minR', (v) => { state.min = Math.round(v); reset(); });
update();
window.Steps.init('dictionary-compression', (v, { entered }) => {
  if (entered) {
    if (v.ex && EX[v.ex]) state.src = EX[v.ex];
    if (num(v.win)) state.win = num(v.win);
    if (num(v.min)) state.min = num(v.min);
    reset();
  }
  lesson.answer = v.answer;
  update();
});
