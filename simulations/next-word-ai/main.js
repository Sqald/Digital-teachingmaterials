'use strict';

/*
 * 生成 AI のしくみ（情報Ⅰ (1)）
 * 文章を Intl.Segmenter で語に分け、前の n 語 → 次の語 の回数表をつくる（n-gram）。
 * 回数^(1/温度) の割合で次の語を選ぶ。ほんとうに学習と生成をブラウザの中で行う。
 */
const { $, seg, range, num, esc, rng } = window.Kit;
const { redrawer } = window.Plot;
const CORPUS = {
  fact: '東京は日本の首都です。パリはフランスの首都です。ローマはイタリアの首都です。ロンドンはイギリスの首都です。ソウルは韓国の首都です。日本の首都は東京です。フランスの首都はパリです。イタリアの首都はローマです。富士山は日本で一番高い山です。エベレストは世界で一番高い山です。琵琶湖は日本で一番大きい湖です。',
  story: '昔あるところにおじいさんとおばあさんがいました。おじいさんは山へ芝刈りに行きました。おばあさんは川へ洗濯に行きました。川から大きな桃が流れてきました。おばあさんは桃を家に持って帰りました。桃を切ると元気な男の子が出てきました。男の子は大きくなると鬼を退治に行きました。男の子は犬と猿と雉を連れて行きました。',
  weather: '今日の天気は晴れです。明日の天気は雨です。今日は晴れのち曇りでしょう。明日は曇りのち雨でしょう。あさっては雨のち晴れでしょう。午後は雨が降るでしょう。夜は雪が降るでしょう。朝は晴れて気温が上がるでしょう。今日の気温は高いでしょう。明日の気温は低いでしょう。',
  own: 'ここに好きな文章を書いたり、はりつけたりしてみよう。文章が長いほど、それらしい文になります。',
};
const START = { fact: 'パリ', story: 'おじいさん', weather: '今日', own: 'ここ' };
const state = { corpus: 'fact', n: 1, T: 1, tokens: [], out: [], table: new Map(), vocab: 0, text: CORPUS.fact, seed: 1 };
const lesson = { answer: 'show' };
let R = rng(1);
const segr = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('ja', { granularity: 'word' }) : null;
const tokenize = (s) => { if (segr) return [...segr.segment(s)].map((x) => x.segment).filter((x) => x.trim()); return s.split(/(?<=[。、\s])/).filter((x) => x.trim()); };
function train() {
  state.tokens = tokenize(state.text);
  state.table = new Map();
  const t = state.tokens;
  for (let n = 1; n <= 3; n++) for (let i = 0; i + n < t.length; i++) {
    const key = t.slice(i, i + n).join('|');
    if (!state.table.has(key)) state.table.set(key, new Map());
    const m = state.table.get(key); m.set(t[i + n], (m.get(t[i + n]) || 0) + 1);
  }
  state.vocab = new Set(t).size;
}
// 今の文脈で使える表をさがす（長い文脈から順に。なければ短くする）
function lookup() {
  for (let n = Math.min(state.n, state.out.length); n >= 1; n--) {
    const k = state.out.slice(-n).join('|'), m = state.table.get(k);
    if (m) return { n, k, m };
  }
  return null;
}
function probs(m) {
  const arr = [...m.entries()], pow = arr.map(([, c]) => c ** (1 / state.T)), s = pow.reduce((a, b) => a + b, 0);
  return arr.map(([w, c], i) => ({ w, c, p: pow[i] / s })).sort((a, b) => b.p - a.p);
}
function nextWord() {
  const f = lookup();
  if (!f) return false;
  let u = R();
  for (const x of probs(f.m)) { u -= x.p; if (u <= 0) { state.out.push(x.w); return true; } }
  return false;
}
function restart() {
  const typed = $('startIn').value.trim();
  const words = tokenize(typed || START[state.corpus] || state.tokens[0] || '');
  state.out = words.length ? words : [state.tokens[0] || ''];
  update();
}
function update() {
  $('corpusSel').value = state.corpus;
  $('tR').value = state.T; $('tV').textContent = state.T.toFixed(1);
  $('tNote').textContent = state.T < 0.4 ? 'ほぼいつも、いちばん確率の高い語を選ぶ' : state.T > 1.8 ? '確率の低い語も選びやすい（文がくずれやすい）' : '学習した文の割合に近い確率で選ぶ';
  $('nTok').textContent = state.tokens.length; $('nVocab').textContent = state.vocab;
  $('text').innerHTML = state.out.map((w, i) => `<span style="${i === state.out.length - 1 ? 'background:#fff3b8;border-radius:4px' : ''}">${esc(w)}</span>`).join('<span style="color:#b9c4cf"> ・</span>');
  const f = lookup(), box = $('bars');
  box.innerHTML = '';
  if (!f) { $('tableLabel').textContent = 'この言葉は学習した文章にないので、続きを選べない（学習していないことは出せない）'; return; }
  $('tableLabel').textContent = `「${f.k.replace(/\|/g, ' ')}」の次に来た言葉（学習した文章の中で数えた）`;
  const list = probs(f.m), hidden = lesson.answer !== 'show';
  list.slice(0, 8).forEach((x) => {
    const b = document.createElement('button');
    b.className = 'btn'; b.style.cssText = 'position:relative;justify-content:flex-start;overflow:hidden;background:#fff;text-align:left';
    const pct = Math.round(x.p * 1000) / 10;
    b.innerHTML = `<span style="position:absolute;left:0;top:0;bottom:0;width:${hidden ? 0 : pct}%;background:#bcd6ef"></span><span style="position:relative"><b>${esc(x.w)}</b>　${hidden ? '？' : `${pct}%（${x.c} 回）`}</span>`;
    b.addEventListener('click', () => { state.out.push(x.w); update(); });
    box.append(b);
  });
  if (list.length > 8) { const d = document.createElement('div'); d.className = 'note'; d.textContent = `ほか ${list.length - 8} 語`; box.append(d); }
}
function setCorpus(c, keepText) { state.corpus = c; if (!keepText) state.text = CORPUS[c]; $('corpus').value = state.text; train(); $('startIn').value = ''; restart(); }
$('corpusSel').addEventListener('change', (e) => setCorpus(e.target.value));
$('corpus').addEventListener('input', (e) => { state.text = e.target.value.slice(0, 20000); state.corpus = 'own'; CORPUS.own = state.text; train(); restart(); });
const setCtx = seg('ctxSeg', (v) => { state.n = Number(v); update(); });
range('tR', (v) => { state.T = v; update(); });
$('oneBtn').addEventListener('click', () => { nextWord(); update(); });
$('tenBtn').addEventListener('click', () => { for (let i = 0; i < 15; i++) if (!nextWord()) break; update(); });
$('backBtn').addEventListener('click', () => { if (state.out.length > 1) state.out.pop(); update(); });
$('resetBtn').addEventListener('click', restart);
$('startIn').addEventListener('change', restart);
setCorpus('fact');
window.Steps.init('next-word-ai', (v, { entered }) => {
  if (entered) {
    if (v.corpus) setCorpus(v.corpus);
    if (v.start) { $('startIn').value = String(v.start); }
    if (num(v.n)) { state.n = num(v.n); setCtx(String(state.n)); }
    if (num(v.T)) state.T = num(v.T);
    if (num(v.seed) !== null) R = rng(num(v.seed));
    restart();
  }
  lesson.answer = v.answer;
  update();
});
