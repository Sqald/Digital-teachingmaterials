'use strict';

/*
 * 文字化けを起こしてみる（身近な技術・文字コード）。ブラウザの TextDecoder で本当にデコードする。Shift_JIS・EUC-JP への変換は、全部の 2 バイトの組をデコードして逆引きの表を作って行う。
 */
const { $, esc, seg, rng } = window.Kit;
const NAME = { 'utf-8': 'UTF-8', shift_jis: 'Shift_JIS', 'euc-jp': 'EUC-JP', 'windows-1252': '欧米用（Latin-1）' };
const QUIZ = [['こんにちは', 'utf-8', 'shift_jis'], ['文字化け', 'shift_jis', 'utf-8'], ['ありがとう', 'utf-8', 'windows-1252'], ['情報の授業', 'euc-jp', 'shift_jis'], ['テスト', 'shift_jis', 'euc-jp'], ['日本語', 'utf-8', 'euc-jp']];
const state = { text: 'こんにちは', enc: 'utf-8', dec: 'shift_jis', q: 0 };
const lesson = { answer: 'show' };
const TABLE = {};
function table(enc) {
  if (TABLE[enc]) return TABLE[enc];
  if (enc === 'windows-1252') { const m = new Map(); for (let x = 0x80; x < 0x100; x++) { const c = new TextDecoder(enc).decode(new Uint8Array([x])); if (!m.has(c)) m.set(c, [x]); } return (TABLE[enc] = m); }
  const ranges = enc === 'shift_jis' ? [[0x81, 0x9f], [0xe0, 0xfc]] : [[0xa1, 0xfe]], trail = enc === 'shift_jis' ? [0x40, 0xfc] : [0xa1, 0xfe];
  const pairs = []; for (const [a, b] of ranges) for (let l = a; l <= b; l++) for (let t = trail[0]; t <= trail[1]; t++) if (t !== 0x7f) pairs.push([l, t]);
  const buf = new Uint8Array(pairs.length * 3); pairs.forEach(([l, t], i) => { buf[i * 3] = l; buf[i * 3 + 1] = t; buf[i * 3 + 2] = 10; });
  const parts = new TextDecoder(enc).decode(buf).split('\n'), m = new Map();
  pairs.forEach((p, i) => { const c = parts[i]; if (c && [...c].length === 1 && c !== '�' && !m.has(c)) m.set(c, p); });
  return (TABLE[enc] = m);
}
// 文字ごとのバイト（変換できない文字は ? にする）
function encodeChars(s, enc) {
  return [...s].map((c) => {
    const k = c.codePointAt(0);
    if (enc === 'utf-8') return { c, b: [...new TextEncoder().encode(c)] };
    if (k < 0x80) return { c, b: [k] };
    if (k >= 0xff61 && k <= 0xff9f) return { c, b: enc === 'shift_jis' ? [k - 0xff61 + 0xa1] : [0x8e, k - 0xff61 + 0xa1] };
    const p = table(enc).get(c); return p ? { c, b: p } : { c, b: [0x3f], lost: true };
  });
}
const encode = (s, enc) => new Uint8Array(encodeChars(s, enc).flatMap((x) => x.b));
const decode = (bytes, dec) => new TextDecoder(dec).decode(bytes);
// 読む側の区切り方：1 文字ずつデコードしてバイト数を数える
function splitAs(bytes, dec) {
  const out = []; let i = 0;
  while (i < bytes.length) {
    let done = false;
    for (let n = 1; n <= 4 && i + n <= bytes.length; n++) { const s = new TextDecoder(dec).decode(bytes.slice(i, i + n)); if (s && !s.includes('�') && [...s].length === 1) { out.push({ c: s, b: [...bytes.slice(i, i + n)] }); i += n; done = true; break; } }
    if (!done) { out.push({ c: '�', b: [bytes[i]] }); i++; }
  }
  return out;
}
const hx = (b) => b.toString(16).toUpperCase().padStart(2, '0');
const show = (c) => (c === '�' ? '�' : c.charCodeAt(0) < 0x20 || (c.charCodeAt(0) >= 0x80 && c.charCodeAt(0) < 0xa0) ? '␣' : c);
// 直してみる：まちがえて読んだ文字列を、読んだ方式で書き戻して、正しい方式で読む
function repair(garbled, enc, dec) {
  const back = encodeChars(garbled, dec); const lost = garbled.includes('�') || back.some((x) => x.lost);
  return { text: decode(new Uint8Array(back.flatMap((x) => x.b)), enc), lost };
}
function render() {
  const hide = lesson.answer !== 'show', chars = encodeChars(state.text, state.enc), bytes = new Uint8Array(chars.flatMap((x) => x.b)), out = decode(bytes, state.dec);
  $('bytes').innerHTML = chars.map((x) => `<div class="ch"><div class="c">${esc(x.lost ? '?' : x.c)}</div><div class="h">${x.b.map(hx).join(' ')}</div></div>`).join('');
  $('out').textContent = hide ? '？' : out;
  $('bytes2').innerHTML = hide ? '<div class="note">予想してから開こう。</div>' : splitAs(bytes, state.dec).map((x) => `<div class="ch"><div class="c">${esc(show(x.c))}</div><div class="h">${x.b.map(hx).join(' ')}</div></div>`).join('');
  $('sN').textContent = `${[...state.text].length} 文字`; $('sB').textContent = `${bytes.length} バイト`;
  const lostEnc = chars.some((x) => x.lost), R = repair(out, state.enc, state.dec), ok = !lostEnc && R.text === state.text;
  $('sFix').textContent = hide ? '？' : state.enc === state.dec ? '化けていない' : ok ? '直せる' : '直せない';
  $('sFix').className = `v ${hide ? '' : ok ? 'good' : 'bad'}`;
  $('fix').innerHTML = hide ? '' : lostEnc ? `${NAME[state.enc]} にない文字があり、保存した時点で「?」になった。` : state.enc === state.dec ? '同じ方式で読むので、そのまま読める。' : `化けた文字を ${NAME[state.dec]} で書き戻し、${NAME[state.enc]} で読み直すと<br>「${esc(R.text)}」${ok ? '<span class="pill ok">もとどおり</span>' : '<span class="pill warn">もとに戻らない</span>'}${R.lost ? '<br>「�」になったバイトは、もう何だったかわからない。' : ''}`;
  const Q = QUIZ[state.q]; $('qText').textContent = decode(encode(Q[0], Q[1]), Q[2]);
}
const setEnc = seg('encSeg', (v) => { state.enc = v; render(); });
const setDec = seg('decSeg', (v) => { state.dec = v; render(); });
$('tIn').addEventListener('input', (e) => { state.text = e.target.value; render(); });
$('qTry').addEventListener('click', () => {
  const Q = QUIZ[state.q], g = decode(encode(Q[0], Q[1]), Q[2]), R = repair(g, $('qEnc').value, $('qDec').value), same = $('qEnc').value === Q[1] && $('qDec').value === Q[2];
  $('qOut').innerHTML = `直した結果：「${esc(R.text)}」<br>${R.text === Q[0] ? `<span class="pill ok">正解！</span> ${NAME[Q[1]]} で書いたものを ${NAME[Q[2]]} で読んでいた。` : same ? '<span class="pill ok">組み合わせは正解</span> でも「�」になった所は、もとのバイトが消えたので戻せない。' : '<span class="pill warn">ちがうみたい</span> 別の組み合わせを試そう。'}`;
});
$('qNext').addEventListener('click', () => { state.q = (state.q + 1) % QUIZ.length; $('qOut').textContent = ''; render(); });
$('tIn').value = state.text;
render();
window.Steps.init('mojibake', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.text) { state.text = v.text; $('tIn').value = v.text; } if (v.enc) { state.enc = v.enc; setEnc(v.enc); } if (v.dec) { state.dec = v.dec; setDec(v.dec); } }
  render();
});
