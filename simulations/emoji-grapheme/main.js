'use strict';

/*
 * 絵文字は何文字？（身近な技術・文字コード）。Intl.Segmenter で見た目のまとまり（書記素クラスタ）を、TextEncoder で UTF-8 のバイトを本当に数える。
 */
const { $, esc, num } = window.Kit;
const EX = [
  ['family', '家族', '👨‍👩‍👧‍👦'], ['flag', '日本の国旗', '🇯🇵'], ['skin', '肌の色を変えた手', '👍🏽'], ['rainbow', '虹の旗', '🏳️‍🌈'], ['key', 'キーキャップの 1', '1️⃣'],
  ['heart', '目がハートの顔と、ハート', '😍❤️'], ['kanji', 'めずらしい漢字「𠮷」', '𠮷野家'], ['dakuten', '「が」の 2 つの作り方', 'が が'], ['abc', 'ふつうの文字', 'Aあ亜'], ['cook', '料理をする人', '🧑🏻‍🍳'],
];
const ADDS = [['👨', '男の人'], ['👩', '女の人'], ['👧', '女の子'], ['👦', '男の子'], ['🧑', '人'], ['‍', 'つなぐ（ZWJ）'], ['🏻', '肌の色 1'], ['🏽', '肌の色 3'], ['🏿', '肌の色 5'], ['❤', 'ハート'], ['️', '絵文字で出す'], ['💋', 'キス'], ['🍳', 'フライパン'], ['🦰', '赤い髪'], ['🏳', '白い旗'], ['🌈', '虹'], ['🇯', '地域の文字 J'], ['🇵', '地域の文字 P'], ['゙', '濁点（あとからつける）']];
const NAMES = { 0x200d: 'つなぐ記号（ZWJ）', 0xfe0f: '絵文字で出す指定', 0xfe0e: '文字で出す指定', 0x20e3: '四角で囲む', 0x3099: 'あとからつける濁点', 0x309a: 'あとからつける半濁点', 0x1f3fb: '肌の色 1（明るい）', 0x1f3fc: '肌の色 2', 0x1f3fd: '肌の色 3', 0x1f3fe: '肌の色 4', 0x1f3ff: '肌の色 5（濃い）', 0x20: '空白' };
const state = { text: EX[0][2] };
const lesson = { answer: 'show' };
const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('ja', { granularity: 'grapheme' }) : null;
const graphemes = (s) => (seg ? [...seg.segment(s)].map((x) => x.segment) : [...s]);
const enc = new TextEncoder();
const hex = (n, w) => n.toString(16).toUpperCase().padStart(w, '0');
function cpName(c) {
  if (NAMES[c]) return NAMES[c];
  if (c >= 0x1f1e6 && c <= 0x1f1ff) return `地域の文字 ${String.fromCharCode(65 + c - 0x1f1e6)}`;
  if (c >= 0xd800 && c <= 0xdfff) return '半分だけの文字';
  return '';
}
const kind = (c) => (c === 0x200d ? 'join' : c === 0xfe0f || c === 0xfe0e || (c >= 0x1f3fb && c <= 0x1f3ff) || c === 0x20e3 || c === 0x3099 || c === 0x309a ? 'mod' : '');
function render() {
  const hide = lesson.answer !== 'show', s = state.text, G = graphemes(s), C = [...s], B = enc.encode(s).length;
  $('show').textContent = s || '　';
  $('tIn').value !== s && ($('tIn').value = s);
  $('sG').textContent = hide ? '？' : `${G.length}`; $('sC').textContent = hide ? '？' : `${C.length}`; $('sU').textContent = hide ? '？' : `${s.length}`; $('sB').textContent = hide ? '？' : `${B}`;
  const per = C.map((ch) => { const c = ch.codePointAt(0); return { c, b: enc.encode(ch).length, u: ch.length }; });
  const byB = [1, 2, 3, 4].map((n) => per.filter((p) => p.b === n).length);
  $('calc').innerHTML = hide ? '数を予想してから開こう。' : `UTF-8：${byB.map((n, i) => (n ? `${i + 1} バイトの文字 ${n} 個` : '')).filter(Boolean).join('、') || 'なし'}<br>＝ ${byB.map((n, i) => (n ? `${i + 1}×${n}` : '')).filter(Boolean).join(' ＋ ') || '0'} ＝ <b>${B} バイト</b><br>UTF-16：番号が 65535 より大きい文字は 2 単位（サロゲートペア）。${per.filter((p) => p.u === 2).length} 個が 2 単位 → <b>${s.length}</b>`;
  $('parts').innerHTML = G.map((g) => `<div class="gbox"><div class="note">見た目 1 つ「<span style="font-size:1.4em">${esc(g)}</span>」＝ ${[...g].length} 文字・${enc.encode(g).length} バイト</div><div class="cps">${[...g].map((ch) => { const c = ch.codePointAt(0), k = kind(c), shown = k === 'join' ? '⛓' : c === 0x20 ? '␣' : ch; return `<div class="cp ${k}"><div class="g">${esc(shown)}</div><div class="u">U+${hex(c, 4)}</div><div class="u">${[...enc.encode(ch)].map((x) => hex(x, 2)).join(' ')}</div><div class="n">${cpName(c)}</div></div>`; }).join('')}</div></div>`).join('') || '<div class="note">文字を書くか、上のボタンで組み立てよう。</div>';
  const a = $('cA').value, b = $('cB').value;
  $('cmp').innerHTML = !a && !b ? '' : `そのままくらべる：${a === b ? '<span class="pill ok">同じ</span>' : '<span class="pill warn">ちがう</span>'}（${[...a].length} 文字 と ${[...b].length} 文字）<br>そろえて（NFC 正規化して）くらべる：${a.normalize('NFC') === b.normalize('NFC') ? '<span class="pill ok">同じ</span>' : '<span class="pill warn">ちがう</span>'}`;
}
function set(s) { state.text = s; render(); }
$('exSel').innerHTML = EX.map(([k, n]) => `<option value="${k}">${n}</option>`).join('') + '<option value="">（自分で書く）</option>';
$('exSel').addEventListener('change', (e) => { const x = EX.find((r) => r[0] === e.target.value); if (x) set(x[2]); });
$('tIn').addEventListener('input', (e) => { state.text = e.target.value; $('exSel').value = ''; render(); });
$('adds').innerHTML = ADDS.map(([c, n], i) => `<button class="btn" data-i="${i}" title="${n}" aria-label="${n} を足す">${c === '‍' ? '⛓' : c === '️' ? '🎨' : c === '゙' ? '゛' : c}</button>`).join('');
$('adds').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (!b) return; $('exSel').value = ''; set(state.text + ADDS[Number(b.dataset.i)][0]); });
$('popBtn').addEventListener('click', () => { const c = [...state.text]; c.pop(); set(c.join('')); });
$('clrBtn').addEventListener('click', () => { $('exSel').value = ''; set(''); });
['cA', 'cB'].forEach((id) => $(id).addEventListener('input', render));
$('cA').value = 'が'; $('cB').value = 'が';
render();
window.Steps.init('emoji-grapheme', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.ex) { const x = EX.find((r) => r[0] === v.ex); if (x) { $('exSel').value = v.ex; state.text = x[2]; } } if (v.text) { state.text = v.text; $('exSel').value = ''; } }
  render();
});
