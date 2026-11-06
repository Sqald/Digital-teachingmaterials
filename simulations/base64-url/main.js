'use strict';

/*
 * Base64 と URL エンコード（基本情報 ネットワーク）。入力を UTF-8 のバイト列にして、Base64 を自前で計算する（しくみの表を出すため）。結果は btoa と一致する。
 */
const { $, seg, range, esc, num } = window.Kit;
const { hideable } = window.Plot;
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const state = { mode: 'b64', dir: 'enc', inp: '日本語', sz: 1000, res: '', err: '' };
const lesson = { answer: 'show' };
const te = new TextEncoder(), td = new TextDecoder('utf-8', { fatal: true });
function b64enc(bytes) { let s = ''; for (let i = 0; i < bytes.length; i += 3) { const a = bytes[i], b = bytes[i + 1], c = bytes[i + 2], n = (a << 16) | ((b ?? 0) << 8) | (c ?? 0); s += ABC[(n >> 18) & 63] + ABC[(n >> 12) & 63] + (b === undefined ? '=' : ABC[(n >> 6) & 63]) + (c === undefined ? '=' : ABC[n & 63]); } return s; }
function b64dec(t) { const s = t.replace(/\s+/g, ''); if (s.length % 4 || /[^A-Za-z0-9+/=]/.test(s) || /=[^=]/.test(s)) throw new Error('Base64 として読めない文字列です（4 文字ずつ。使える文字は英数字と + / =）'); const out = []; for (let i = 0; i < s.length; i += 4) { const c = [0, 1, 2, 3].map((k) => (s[i + k] === '=' ? 0 : ABC.indexOf(s[i + k]))), n = (c[0] << 18) | (c[1] << 12) | (c[2] << 6) | c[3]; out.push((n >> 16) & 255); if (s[i + 2] !== '=') out.push((n >> 8) & 255); if (s[i + 3] !== '=') out.push(n & 255); } return new Uint8Array(out); }
function compute() {
  state.err = '';
  try {
    if (state.mode === 'b64') state.res = state.dir === 'enc' ? b64enc(te.encode(state.inp)) : td.decode(b64dec(state.inp));
    else state.res = state.dir === 'enc' ? encodeURIComponent(state.inp) : decodeURIComponent(state.inp);
  } catch (e) { state.res = ''; state.err = e.message.includes('Base64') ? e.message : '元にもどせませんでした（途中で切れている、または文字コードがちがう）'; }
}
const bin = (v, n) => v.toString(2).padStart(n, '0');
function render() {
  compute();
  const hide = lesson.answer !== 'show', enc = state.dir === 'enc';
  $('inp').value !== state.inp && ($('inp').value = state.inp);
  hideable($('out'), esc(state.res) || '（なし）', hide);
  $('err').textContent = state.err;
  const bytes = enc ? te.encode(state.inp) : (state.err ? new Uint8Array() : te.encode(state.res));
  const list = [...bytes].slice(0, 6);
  if (state.mode === 'b64') {
    const rows = []; for (let i = 0; i < list.length; i += 3) { const g = list.slice(i, i + 3), bits = g.map((b) => bin(b, 8)).join('').padEnd(24, '0'), six = [0, 6, 12, 18].map((p) => bits.slice(p, p + 6)), used = Math.ceil((g.length * 8) / 6); rows.push(`<tr><td class="mono">${g.map((b) => b.toString(16).padStart(2, '0')).join(' ')}</td><td class="mono" style="white-space:normal">${g.map((b) => bin(b, 8)).join(' ')}</td><td class="mono" style="white-space:normal">${six.map((x, k) => (k < used ? x : '------')).join(' ')}</td><td class="mono">${six.map((x, k) => (k < used ? ABC[parseInt(x, 2)] : '=')).join('')}</td></tr>`); }
    $('tb').innerHTML = `<tr><th>バイト（16 進）</th><th>ビット</th><th>6 ビットずつ</th><th>文字</th></tr>${rows.join('') || '<tr><td colspan="4" class="note">入力なし</td></tr>'}`;
    $('how').innerHTML = `「${esc(enc ? state.inp : state.res).slice(0, 12)}」は UTF-8 で ${bytes.length} バイト。3 バイトごとに 4 文字になるので、Base64 は ${Math.ceil(bytes.length / 3) * 4} 文字${bytes.length % 3 ? `（${3 - (bytes.length % 3)} バイト足りない分を = で埋める）` : ''}。`;
  } else {
    const chars = [...(enc ? state.inp : state.res)].slice(0, 8);
    $('tb').innerHTML = `<tr><th>文字</th><th>UTF-8 のバイト</th><th>URL での書き方</th></tr>${chars.map((c) => { const b = [...te.encode(c)]; return `<tr><td>${esc(c)}</td><td class="mono">${b.map((x) => x.toString(16).toUpperCase().padStart(2, '0')).join(' ')}</td><td class="mono">${esc(encodeURIComponent(c))}</td></tr>`; }).join('')}`;
    $('how').innerHTML = '英数字と - _ . ~ などはそのまま。それ以外はバイトごとに %16 進数 にする。';
  }
  const n = state.sz, out = Math.ceil(n / 3) * 4; $('szR').value = n; $('szV').textContent = `${n.toLocaleString()} B`;
  $('calc').innerHTML = `3 バイトの組 ＝ ⌈${n.toLocaleString()} ÷ 3⌉ ＝ ${Math.ceil(n / 3).toLocaleString()} 組<br>文字数 ＝ ${Math.ceil(n / 3).toLocaleString()} × 4 ＝ <b>${out.toLocaleString()}</b> 文字<br>元の ${(out / n).toFixed(3)} 倍`;
}
const setM = seg('modeSeg', (v) => { state.mode = v; state.dir = 'enc'; setD('enc'); render(); });
const setD = seg('dirSeg', (v) => { state.dir = v; render(); });
$('inp').addEventListener('input', (e) => { state.inp = e.target.value; render(); });
$('swapBtn').addEventListener('click', () => { if (!state.res) return; state.inp = state.res; state.dir = state.dir === 'enc' ? 'dec' : 'enc'; setD(state.dir); render(); });
range('szR', (v) => { state.sz = Math.max(1, Math.round(v)); render(); });
$('fileIn').addEventListener('change', async (e) => { const f = e.target.files[0]; if (!f) return; const buf = new Uint8Array(await f.slice(0, 3000000).arrayBuffer()), s = b64enc(buf); $('fileOut').innerHTML = `${esc(f.name)}：${f.size.toLocaleString()} バイト${f.size > 3000000 ? '（はじめの 3 MB だけ）' : ''}<br>Base64 にすると ${s.length.toLocaleString()} 文字（${(s.length / buf.length).toFixed(3)} 倍）<br><span class="mono">${esc(s.slice(0, 60))}…</span>`; });
$('fileOut').textContent = 'ファイルを選ぶと大きさを比べられる';
render();
window.Steps.init('base64-url', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.mode) { state.mode = v.mode; setM(v.mode); } if (v.dir) { state.dir = v.dir; setD(v.dir); } if (v.inp) state.inp = v.inp; if (num(v.sz) !== null) state.sz = Math.max(1, Math.round(num(v.sz))); }
  render();
});
