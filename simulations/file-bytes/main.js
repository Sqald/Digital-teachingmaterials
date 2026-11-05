'use strict';

/*
 * ファイルの中身を見る（情報Ⅰ (2)）。FileReader で手元のファイルを読み、16 進ダンプ・先頭のバイト列による種類の判定・エントロピーを出す。
 */
const { $, canvas, esc, rng, num } = window.Kit;
const { hideable, redrawer, COLORS, FONT } = window.Plot;
const MAGIC = [
  { n: 'PNG 画像', b: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] }, { n: 'JPEG 画像', b: [0xff, 0xd8, 0xff] }, { n: 'GIF 画像', b: [0x47, 0x49, 0x46, 0x38] }, { n: 'PDF 文書', b: [0x25, 0x50, 0x44, 0x46] }, { n: 'ZIP（Word・Excel・PowerPoint の文書もこの形）', b: [0x50, 0x4b, 0x03, 0x04] }, { n: 'MP3 音声（ID3 つき）', b: [0x49, 0x44, 0x33] }, { n: 'WAV 音声 / WebP など（RIFF）', b: [0x52, 0x49, 0x46, 0x46] }, { n: 'BMP 画像', b: [0x42, 0x4d] }, { n: 'UTF-8 のテキスト（BOM つき）', b: [0xef, 0xbb, 0xbf] },
];
const QUIZ = MAGIC.slice(0, 5);
const state = { bytes: new Uint8Array(0), name: '', q: 0 };
const lesson = { answer: 'show' };
const cv = $('cv');
const hex2 = (v) => v.toString(16).padStart(2, '0').toUpperCase();
function kindOf(b) { for (const m of MAGIC) if (m.b.every((v, i) => b[i] === v)) return m; try { new TextDecoder('utf-8', { fatal: true }).decode(b.slice(0, 4096)); return { n: 'テキストらしい（UTF-8 として読める）', b: [] }; } catch { return { n: '種類はわからない', b: [] }; } }
function entropy(b) { if (!b.length) return 0; const c = new Array(256).fill(0); b.forEach((v) => c[v]++); return c.reduce((s, x) => (x ? s - (x / b.length) * Math.log2(x / b.length) : s), 0); }
function setBytes(b, name) { state.bytes = b; state.name = name; update(); }
function draw() { const { ctx, W, H } = canvas(cv), c = new Array(256).fill(0); state.bytes.forEach((v) => c[v]++); const mx = Math.max(1, ...c), bw = (W - 8) / 256; c.forEach((v, i) => { const h = (Math.sqrt(v / mx)) * (H - 20); ctx.fillStyle = COLORS.main; ctx.fillRect(4 + i * bw, H - 14 - h, Math.max(1, bw - 0.3), h); }); ctx.fillStyle = COLORS.soft; ctx.font = `10px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText('00', 4, H - 2); ctx.textAlign = 'right'; ctx.fillText('FF', W - 4, H - 2); }
const redraw = redrawer(draw);
function update() {
  const b = state.bytes, m = kindOf(b), mg = m.b.length, N = Math.min(b.length, 512);
  $('kind').innerHTML = b.length ? `<b>${esc(state.name)}</b>　→　<span class="pill ok">${esc(m.n)}</span>` : 'ファイルを選ぶか、例を選ぼう。';
  let html = '';
  for (let i = 0; i < N; i += 16) { const row = b.slice(i, i + 16); html += `<span class="ln"><span style="color:#7c8b99">${i.toString(16).padStart(6, '0')}  </span>`; for (let j = 0; j < 16; j++) { const v = row[j]; html += v === undefined ? '   ' : `<span data-i="${i + j}" style="cursor:pointer;${i + j < mg ? 'background:#e2703a;color:#fff' : ''}">${hex2(v)}</span> `; } html += ' <span style="color:#9fb3c6">'; row.forEach((v) => { html += v >= 32 && v < 127 ? esc(String.fromCharCode(v)) : '.'; }); html += '</span></span>'; }
  if (b.length > N) html += `<span class="ln" style="color:#7c8b99">（のこり ${(b.length - N).toLocaleString('ja-JP')} バイト）</span>`;
  $('dump').innerHTML = html;
  $('size').textContent = b.length >= 1024 ? `${(b.length / 1024).toFixed(1)} KB（${b.length.toLocaleString('ja-JP')} バイト）` : `${b.length} バイト`;
  const e = entropy(b); hideable($('ent'), `${e.toFixed(2)} ビット`, lesson.answer !== 'show');
  $('entNote').innerHTML = lesson.answer !== 'show' ? '最大は 8 ビット（全部の値が同じ割合）。この値が小さいほど、よく縮む。' : `最大は 8 ビット（全部の値が同じ割合）。${e > 7.5 ? 'ほぼ最大：圧縮ずみか暗号化ずみの可能性が高い。' : e > 4 ? 'かたよりがある：まだ圧縮できそう。' : 'かたよりが大きい：よく縮む。'}`;
  redraw();
}
function renderQuiz() { const q = QUIZ[state.q % QUIZ.length]; $('qHex').textContent = `${q.b.map(hex2).join(' ')} …`; $('qRes').textContent = ''; const box = $('qBtns'); box.innerHTML = ''; ['PNG', 'JPEG', 'GIF', 'PDF', 'ZIP'].forEach((n, i) => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = n; b.addEventListener('click', () => { const ok = i === state.q % QUIZ.length; $('qRes').innerHTML = ok ? '<span class="pill ok">正解！</span>' : `<span class="pill warn">${esc(q.n)}</span>`; }); box.append(b); }); const ascii = q.b.every((v) => v >= 32 && v < 127); $('qRes').innerHTML = `<span class="note">文字として読むと：${esc(q.b.map((v) => (v >= 32 && v < 127 ? String.fromCharCode(v) : '.')).join(''))}</span>`; }
$('fileIn').addEventListener('change', (e) => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => setBytes(new Uint8Array(r.result), f.name); r.readAsArrayBuffer(f); });
async function sample(k) {
  if (k === 'text') return setBytes(new TextEncoder().encode('こんにちは。Hello, world! これは UTF-8 の文章です。日本語は 1 文字 3 バイト、英字は 1 バイトです。'), 'memo.txt');
  if (k === 'same') return setBytes(new Uint8Array(2000).fill(65), 'aaaa.txt');
  if (k === 'rand') { const r = rng(7); return setBytes(Uint8Array.from({ length: 2000 }, () => r.int(256)), 'random.bin'); }
  if (k === 'png') { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#bcd6ef'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#e2703a'; g.beginPath(); g.arc(32, 32, 20, 0, 7); g.fill(); c.toBlob(async (bl) => setBytes(new Uint8Array(await bl.arrayBuffer()), 'picture.png'), 'image/png'); }
}
$('sampleSel').addEventListener('change', (e) => { if (e.target.value) sample(e.target.value); });
$('dump').addEventListener('click', (e) => { const t = e.target.closest('[data-i]'); if (!t) return; const i = Number(t.dataset.i), v = state.bytes[i]; $('pick').textContent = `${i} バイト目：16 進数 ${hex2(v)} ＝ 10 進数 ${v} ＝ 2 進数 ${v.toString(2).padStart(8, '0')}${v >= 32 && v < 127 ? `（文字なら「${String.fromCharCode(v)}」）` : ''}`; });
$('qNext').addEventListener('click', () => { state.q++; renderQuiz(); });
new ResizeObserver(redraw).observe(cv);
sample('text'); renderQuiz();
window.Steps.init('file-bytes', (v, { entered }) => {
  if (entered && v.sample) { $('sampleSel').value = v.sample; sample(v.sample); }
  lesson.answer = v.answer;
  update();
});
