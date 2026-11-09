'use strict';

/*
 * UTF-8 のしくみ。文字列をコードポイントに分け、型（1〜4 バイト）にビットを流しこんで符号化し、TextEncoder の結果と照らし合わせる。16 進のバイト列を自作の復号器で 1 バイトずつ読み、続きのバイトがない・余分な続きのバイト・むだに長い形・サロゲートの範囲・U+10FFFF をこえる をエラーとして示す。
 */
const { $, esc } = window.Kit;
const state = { t: 'Aあ€😀', sel: 1, hex: 'E3 81 82 41' };
const lesson = { answer: 'show' };
const TPL = [[0x7f, ['0xxxxxxx']], [0x7ff, ['110xxxxx', '10xxxxxx']], [0xffff, ['1110xxxx', '10xxxxxx', '10xxxxxx']], [0x10ffff, ['11110xxx', '10xxxxxx', '10xxxxxx', '10xxxxxx']]];
function enc(cp) { const [, tpl] = TPL.find(([m]) => cp <= m), nx = tpl.join('').split('x').length - 1, bits = cp.toString(2).padStart(nx, '0'); let k = 0; const bytes = tpl.map((t) => [...t].map((c) => (c === 'x' ? bits[k++] : c)).join('')); return { tpl, bits, nx, bytes }; }
const H2 = (v) => v.toString(16).toUpperCase().padStart(2, '0');
function decode(bytes) {
  const out = []; let i = 0;
  while (i < bytes.length) {
    const b = bytes[i], n = b < 0x80 ? 1 : (b & 0xe0) === 0xc0 ? 2 : (b & 0xf0) === 0xe0 ? 3 : (b & 0xf8) === 0xf0 ? 4 : 0;
    if (!n) { out.push({ bytes: [b], err: (b & 0xc0) === 0x80 ? '続きのバイト（10 で始まる）なのに、先頭がない' : '先頭のバイトとして使えない値' }); i++; continue; }
    let cp = n === 1 ? b : b & (0xff >> (n + 1)), j = 1; for (; j < n; j++) { const c = bytes[i + j]; if (c === undefined || (c & 0xc0) !== 0x80) break; cp = (cp << 6) | (c & 0x3f); }
    if (j < n) { out.push({ bytes: bytes.slice(i, i + j), err: `${n} バイトの文字のはずなのに、続きのバイトが ${n - 1} 個ない` }); i += j; continue; }
    const seq = bytes.slice(i, i + n); i += n;
    if (cp <= [0, 0x7f, 0x7ff, 0xffff][n - 1]) out.push({ bytes: seq, err: `U+${cp.toString(16).toUpperCase().padStart(4, '0')} をむだに長い ${n} バイトで書いている（禁止）` });
    else if (cp >= 0xd800 && cp <= 0xdfff) out.push({ bytes: seq, err: 'サロゲートの範囲（UTF-16 用の番号）は使えない' });
    else if (cp > 0x10ffff) out.push({ bytes: seq, err: 'U+10FFFF より大きい番号はない' });
    else out.push({ bytes: seq, cp });
  }
  return out;
}
function render() {
  const hide = lesson.answer !== 'show', cps = [...state.t].map((c) => c.codePointAt(0));
  if (document.activeElement !== $('tIn')) $('tIn').value = state.t; if (document.activeElement !== $('hIn')) $('hIn').value = state.hex;
  state.sel = Math.min(state.sel, Math.max(0, cps.length - 1));
  $('chars').innerHTML = cps.map((cp, i) => `<button data-i="${i}" class="${i === state.sel ? 'now' : ''}">${esc(cp === 32 ? '␣' : String.fromCodePoint(cp))}<small>U+${cp.toString(16).toUpperCase().padStart(4, '0')}</small></button>`).join('');
  if (cps.length) {
    const cp = cps[state.sel], E = enc(cp), te = [...new TextEncoder().encode(String.fromCodePoint(cp))].map(H2).join(' '), mine = E.bytes.map((b) => H2(parseInt(b, 2))).join(' ');
    let k = 0; const colored = E.tpl.map((t) => [...t].map((c) => (c === 'x' ? `<span class="pay">${hide ? 'x' : E.bits[k++]}</span>` : `<span class="fix">${c}</span>`)).join('')).join(' ');
    $('u8').innerHTML = `「${esc(String.fromCodePoint(cp))}」 番号 U+${cp.toString(16).toUpperCase().padStart(4, '0')} ＝ ${cp}（10 進）<br>番号を 2 進数で ${E.nx} けたに：<span class="pay">${cp.toString(2).padStart(E.nx, '0')}</span>（U+${TPL.find(([m]) => cp <= m)[0].toString(16).toUpperCase()} までなので ${E.tpl.length} バイトの型）<br>型：${E.tpl.map((t) => t.replace(/x/g, '<span class="pad">x</span>').replace(/^([01]+)/, '<span class="fix">$1</span>')).join(' ')}<br>流しこむ：${colored}<br>16 進：<b>${hide ? '？' : mine}</b>${hide ? '' : `（ブラウザの TextEncoder：${te} ${te === mine ? '一致' : 'ちがう！'}）`}`;
  } else $('u8').textContent = '文字を入れよう。';
  const b8 = new TextEncoder().encode(state.t).length, b16 = state.t.length * 2;
  $('sN').textContent = `${cps.length} 個`; $('s8').textContent = hide ? '？' : `${b8} バイト`; $('s16').textContent = hide ? '？' : `${b16} バイト`; $('s32').textContent = hide ? '？' : `${cps.length * 4} バイト`;
  const nfc = state.t.normalize('NFC'), nfd = state.t.normalize('NFD');
  $('calc').innerHTML = hide ? '何バイトになる？ 予想してから開こう。' : `UTF-8：英数字は 1 バイト、日本語の多くは 3 バイト、絵文字は 4 バイト<br>UTF-16：2 バイト単位（U+FFFF をこえる文字は 4 バイト）<br>UTF-32：どの文字も 4 バイト${nfc !== nfd || nfc !== state.t ? `<br>見た目が同じでも、組み合わせ方で番号の並びがちがう文字がある（é は 1 文字 U+00E9 か、e ＋ U+0301）` : ''}`;
  const bytes = state.hex.split(/[\s,]+/).filter(Boolean).map((h) => parseInt(h, 16)).filter((v) => v >= 0 && v <= 255), D = decode(bytes);
  $('dec').innerHTML = !bytes.length ? '' : D.map((d) => (d.err ? `<span class="err" title="${esc(d.err)}">${d.bytes.map(H2).join(' ')} → ${hide ? '？' : `エラー：${esc(d.err)}`}</span>` : `<span class="${d.bytes.length > 1 ? 'lead' : 'cont'}">${d.bytes.map(H2).join(' ')} → ${hide ? '？' : `「${esc(String.fromCodePoint(d.cp))}」U+${d.cp.toString(16).toUpperCase().padStart(4, '0')}`}</span>`)).join('');
}
$('tIn').addEventListener('input', (e) => { state.t = e.target.value; render(); });
document.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', () => { state.t = b.dataset.t; state.sel = 0; render(); }));
$('chars').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) { state.sel = Number(b.dataset.i); render(); } });
$('hBtn').addEventListener('click', () => { state.hex = $('hIn').value; render(); });
$('hIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('hBtn').click(); });
document.querySelectorAll('[data-h]').forEach((b) => b.addEventListener('click', () => { state.hex = b.dataset.h; render(); }));
render();
window.Steps.init('utf8-bytes', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.t) { state.t = v.t; state.sel = 0; } if (v.sel !== '' && v.sel !== undefined && v.sel !== null && Number.isFinite(Number(v.sel))) state.sel = Math.max(0, Number(v.sel) - 1); if (v.hex) state.hex = v.hex; }
  render();
});
