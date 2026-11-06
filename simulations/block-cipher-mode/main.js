'use strict';

/*
 * 共通鍵暗号と暗号モード（応用情報 セキュリティ）。assets/cryptokit.js の AES-128 で、本当に画像の画素を暗号化・復号する。
 * 画像は 128×96（RGB 36864 バイト）。自分の画像はこの画面の中だけで読み、どこにも送らない。IV は説明のため固定。
 */
const { $, seg, esc, num } = window.Kit;
const { aesKey, aesEnc, aesDec, hex } = window.Crypt;
const W = 128, H = 96, BS = 16;
const state = { mode: 'ecb', pic: 'shape', key: 'himitsu-key', txt: 'AAAAAAAAAAAAAAAABBBBBBBBBBBBBBBBAAAAAAAAAAAAAAAA', broken: false, covered: false };
const IV = Uint8Array.from({ length: 16 }, (_, i) => (i * 37 + 11) & 255);
let plain = null, cipher = null;
const keyBytes = () => { const b = new Uint8Array(16), t = new TextEncoder().encode(state.key); b.set(t.slice(0, 16)); return b; };
function picture(kind) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  if (kind === 'grad') { for (let i = 0; i < W; i++) { x.fillStyle = `rgb(${i * 2},${255 - i * 2},${(i * 3) % 255})`; x.fillRect(i, 0, 1, H); } }
  else { x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H); if (kind === 'shape') { x.fillStyle = '#1f7ad1'; x.beginPath(); x.arc(42, 48, 28, 0, 7); x.fill(); x.fillStyle = '#e2703a'; x.fillRect(74, 24, 42, 48); x.fillStyle = '#23885b'; x.beginPath(); x.moveTo(20, 90); x.lineTo(60, 90); x.lineTo(40, 70); x.fill(); } else { x.fillStyle = '#000'; x.font = '700 44px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('秘密', W / 2, H / 2); } }
  return toRGB(x);
}
function toRGB(x) { const d = x.getImageData(0, 0, W, H).data, o = new Uint8Array(W * H * 3); for (let i = 0, j = 0; i < d.length; i += 4) { o[j++] = d[i]; o[j++] = d[i + 1]; o[j++] = d[i + 2]; } return o; }
// PKCS は使わず、ちょうど 16 の倍数の長さとして扱う（端は 0 埋め）
function pad(b) { const n = Math.ceil(b.length / BS) * BS || BS, o = new Uint8Array(n); o.set(b); return o; }
function enc(mode, keyW, data) {
  const o = new Uint8Array(data.length); let prev = IV, ctr = 0;
  for (let i = 0; i < data.length; i += BS) {
    const b = data.subarray(i, i + BS); let out;
    if (mode === 'ecb') out = aesEnc(keyW, b);
    else if (mode === 'cbc') { const x = new Uint8Array(BS); for (let k = 0; k < BS; k++) x[k] = b[k] ^ prev[k]; out = aesEnc(keyW, x); prev = out; }
    else { const c = IV.slice(); new DataView(c.buffer).setUint32(12, ctr++); const s = aesEnc(keyW, c); out = new Uint8Array(BS); for (let k = 0; k < BS; k++) out[k] = b[k] ^ s[k]; }
    o.set(out, i);
  }
  return o;
}
function dec(mode, keyW, data) {
  const o = new Uint8Array(data.length); let prev = IV, ctr = 0;
  for (let i = 0; i < data.length; i += BS) {
    const b = data.subarray(i, i + BS); let out;
    if (mode === 'ecb') out = aesDec(keyW, b);
    else if (mode === 'cbc') { const x = aesDec(keyW, b); out = new Uint8Array(BS); for (let k = 0; k < BS; k++) out[k] = x[k] ^ prev[k]; prev = b; }
    else { const c = IV.slice(); new DataView(c.buffer).setUint32(12, ctr++); const s = aesEnc(keyW, c); out = new Uint8Array(BS); for (let k = 0; k < BS; k++) out[k] = b[k] ^ s[k]; }
    o.set(out, i);
  }
  return o;
}
function show(id, rgb) { const c = $(id); c.width = W; c.height = H; const x = c.getContext('2d'), im = x.createImageData(W, H); for (let i = 0, j = 0; i < im.data.length; i += 4) { im.data[i] = rgb[j++]; im.data[i + 1] = rgb[j++]; im.data[i + 2] = rgb[j++]; im.data[i + 3] = 255; } x.putImageData(im, 0, 0); }
function run() {
  const w = aesKey(keyBytes()), data = pad(plain); cipher = enc(state.mode, w, data);
  const c2 = cipher.slice(); let diff = 0;
  if (state.broken) { const pos = (W * 3 * (H >> 1)) + (W * 3 >> 1); c2[pos - (pos % BS)] ^= 0x80; }
  const back = dec(state.mode, w, c2); for (let i = 0; i < plain.length; i++) if (back[i] !== plain[i]) diff++;
  show('c0', plain); show('c1', cipher.subarray(0, plain.length)); show('c2', back.subarray(0, plain.length));
  $('brk').textContent = state.broken ? '1 ビットこわした' : 'そのまま';
  $('brkMsg').innerHTML = state.broken ? `元とちがうバイト：<b>${diff}</b> 個（${state.mode === 'ctr' ? '1 ビットだけ' : state.mode === 'cbc' ? '2 ブロックに広がる' : '1 ブロック全部'}）` : '';
  $('msg').innerHTML = { ecb: '<span class="pill warn">ECB</span> 同じ色の 16 バイトは同じ暗号になるので、形がそのまま見える。', cbc: '<span class="pill ok">CBC</span> 前の暗号文と混ぜるので、同じ内容でも別の暗号になる。', ctr: '<span class="pill ok">CTR</span> 番号を暗号化した乱数のような列と XOR するので、形は見えない。' }[state.mode];
  $('keyHex').textContent = `鍵（16 バイト）：${hex(keyBytes())}`;
  textBlocks(w);
}
function textBlocks(w) {
  const t = pad(new TextEncoder().encode(state.txt)), c = enc(state.mode, w, t), rows = [], seen = {}; let dup = 0;
  for (let i = 0; i < c.length; i += BS) { const h = hex(c.subarray(i, i + BS)); if (seen[h]) dup++; seen[h] = true; rows.push(h); }
  $('blocks').innerHTML = `<tr><th>#</th><th>元の文字</th><th>暗号文（16 進）</th></tr>${rows.slice(0, 6).map((h, i) => `<tr class="${rows.indexOf(h) !== i ? 'on' : ''}"><td>${i + 1}</td><td class="mono">${esc(new TextDecoder().decode(t.subarray(i * BS, i * BS + BS)).replace(/\0/g, ''))}</td><td class="mono" id="${i === 0 ? 'firstBlock' : ''}">${h}</td></tr>`).join('')}`;
  $('sDup').textContent = `${dup} 組`;
}
function loadPic(k) { state.pic = k; plain = picture(k); }
const setMode = seg('modeSeg', (v) => { state.mode = v; run(); });
$('picSel').addEventListener('change', (e) => { loadPic(e.target.value); run(); });
$('fileIn').addEventListener('change', async (e) => { const f = e.target.files[0]; if (!f) return; const bmp = await createImageBitmap(f), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(bmp, 0, 0, W, H); plain = toRGB(x); run(); });
$('keyIn').addEventListener('input', (e) => { state.key = e.target.value; run(); });
$('txtIn').addEventListener('input', (e) => { state.txt = e.target.value; run(); });
$('breakBtn').addEventListener('click', () => { state.broken = true; run(); });
$('fixBtn').addEventListener('click', () => { state.broken = false; run(); });
$('cover').addEventListener('click', () => { $('cover').hidden = true; });
$('keyIn').value = state.key; $('txtIn').value = state.txt; loadPic('shape'); run();
window.Steps.init('block-cipher-mode', (v, { entered }) => {
  if (entered) { if (v.mode) { state.mode = v.mode; setMode(v.mode); } if (v.pic) { $('picSel').value = v.pic; loadPic(v.pic); } state.broken = v.broken === 'on'; run(); $('cover').hidden = v.answer !== 'hide'; }
  $('modeSeg').querySelectorAll('button').forEach((b) => { b.disabled = !!v.modeLock && b.dataset.v !== state.mode; });
});
