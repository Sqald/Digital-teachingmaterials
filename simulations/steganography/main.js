'use strict';

/*
 * 画像に秘密の文章をかくす（ステガノグラフィー）。画素の R・G・B の下位ビットに、長さ（32 ビット）＋ UTF-8 の文章を本当に書きこみ、同じ順番で読み出す。画像は canvas で描いた風景か、生徒が開いた画像。
 */
const { $, seg, num, rng } = window.Kit;
const W = 320, H = 200;
const state = { msg: 'ひみつの暗号：明日の放課後、図書室の 3 番目のたなを見て。', bits: 1, view: 'stego', orig: null, stego: null, info: null };
const lesson = { answer: 'show' };
function scene() {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#7fb8e8'); sky.addColorStop(1, '#d9eefb'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(250, 50, 24, 0, 7); g.fill();
  const R = rng(11); g.fillStyle = '#6a9a5b'; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, 120 + Math.sin(x / 40) * 18 + R() * 6); g.lineTo(W, H); g.fill();
  g.fillStyle = '#3f6e45'; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 6) g.lineTo(x, 155 + Math.sin(x / 23 + 1) * 10 + R() * 5); g.lineTo(W, H); g.fill();
  g.fillStyle = '#8a5a3c'; g.fillRect(60, 130, 8, 30); g.fillStyle = '#2f5d34'; g.beginPath(); g.arc(64, 124, 18, 0, 7); g.fill();
  const im = g.getImageData(0, 0, W, H); for (let i = 0; i < im.data.length; i += 4) { const n = (R() - 0.5) * 10; im.data[i] += n; im.data[i + 1] += n; im.data[i + 2] += n; }
  return im;
}
const cap = (bits) => Math.floor((W * H * 3 * bits) / 8) - 4;
function embed(im, text, bits) {
  const out = new ImageData(new Uint8ClampedArray(im.data), im.width, im.height), msg = new TextEncoder().encode(text), all = new Uint8Array(4 + msg.length);
  new DataView(all.buffer).setUint32(0, msg.length); all.set(msg, 4);
  const max = Math.floor((im.width * im.height * 3 * bits) / 8); if (all.length > max) return null;
  let bit = 0; const total = all.length * 8, mask = (1 << bits) - 1;
  for (let p = 0; p < im.width * im.height && bit < total; p++) for (let ch = 0; ch < 3 && bit < total; ch++) {
    let v = 0; for (let k = 0; k < bits; k++) { const b = bit < total ? (all[bit >> 3] >> (7 - (bit & 7))) & 1 : 0; v = (v << 1) | b; bit++; }
    const i = p * 4 + ch; out.data[i] = (out.data[i] & ~mask) | v;
  }
  return out;
}
function extract(im, bits) {
  const mask = (1 << bits) - 1, bitsArr = []; const need = (n) => { let p = bitsArr.length / bits; while (bitsArr.length < n && p < im.width * im.height * 3) { const v = im.data[Math.floor(p / 3) * 4 + (p % 3)] & mask; for (let k = bits - 1; k >= 0; k--) bitsArr.push((v >> k) & 1); p++; } };
  const byte = (k) => { need((k + 1) * 8); let v = 0; for (let b = 0; b < 8; b++) v = (v << 1) | (bitsArr[k * 8 + b] || 0); return v; };
  const len = ((byte(0) << 24) | (byte(1) << 16) | (byte(2) << 8) | byte(3)) >>> 0;
  if (len > cap(bits) || len > 100000) return { ok: false, len };
  const out = new Uint8Array(len); for (let k = 0; k < len; k++) out[k] = byte(4 + k);
  const text = new TextDecoder('utf-8', { fatal: false }).decode(out);
  return { ok: !text.includes('�'), len, text };
}
function paint(cv, im) { cv.width = im.width; cv.height = im.height; cv.getContext('2d').putImageData(im, 0, 0); }
function render() {
  const hide = lesson.answer !== 'show';
  $('bR').value = state.bits; $('bV').textContent = `${state.bits} ビット`;
  if (!state.orig) return;
  paint($('cvA'), state.orig);
  const st = state.stego || state.orig;
  let shown = st;
  if (state.view !== 'stego') {
    const d = new ImageData(st.width, st.height), mask = (1 << state.bits) - 1;
    for (let i = 0; i < d.data.length; i += 4) { for (let c = 0; c < 3; c++) d.data[i + c] = state.view === 'diff' ? Math.min(255, Math.abs(st.data[i + c] - state.orig.data[i + c]) * (255 / mask)) : (st.data[i + c] & 1) * 255; d.data[i + 3] = 255; }
    shown = d;
  }
  paint($('cvB'), shown);
  $('capB').textContent = state.view === 'stego' ? '秘密入りの画像' : state.view === 'diff' ? `ちがい（${255 / ((1 << state.bits) - 1)} 倍に強調）` : '一番下のビットだけ（1＝明るい）';
  const msgB = new TextEncoder().encode(state.msg).length, C = cap(state.bits);
  $('sCap').textContent = `${C.toLocaleString()} バイト`; $('sUse').textContent = `${(msgB + 4).toLocaleString()} バイト`;
  let sum = 0, n = 0; if (state.stego) for (let i = 0; i < st.data.length; i += 4) for (let c = 0; c < 3; c++) { sum += Math.abs(st.data[i + c] - state.orig.data[i + c]); n++; }
  $('sDiff').textContent = hide ? '？' : n ? (sum / n).toFixed(3) : '—';
  $('calc').innerHTML = `かくせる量 ＝ ${W} × ${H} 画素 × 3 色 × ${state.bits} ビット ÷ 8 − 4（長さ）<br>＝ <b>${C.toLocaleString()} バイト</b>（日本語なら約 ${Math.floor(C / 3).toLocaleString()} 文字）<br>この文章：${msgB} バイト ＋ 長さ 4 バイト<br>色の最大の変化 ＝ 2<sup>${state.bits}</sup> − 1 ＝ ${(1 << state.bits) - 1}（0〜255 のうち）`;
  const p0 = state.orig.data, p1 = st.data, bin = (v) => v.toString(2).padStart(8, '0'), hl = (v) => `${bin(v).slice(0, 8 - state.bits)}<span class="lo">${bin(v).slice(8 - state.bits)}</span>`;
  $('pix').innerHTML = hide ? '予想してから開こう。' : ['赤', '緑', '青'].map((c, k) => `${c}：${p0[k]} → ${p1[k]}　${hl(p1[k])}`).join('<br>');
  $('dlBtn').href = (() => { const c = document.createElement('canvas'); paint(c, st); return c.toDataURL('image/png'); })();
}
function doHide() { const r = embed(state.orig, state.msg, state.bits); if (!r) { $('extract').innerHTML = '<span class="pill warn">長すぎる</span> この画像とビット数ではかくしきれない。'; return; } state.stego = r; const x = extract(r, state.bits); $('extract').innerHTML = `取り出してみると：<b>${Kit.esc(x.text)}</b>`; render(); }
const Kit = window.Kit;
$('msgIn').addEventListener('input', (e) => { state.msg = e.target.value; });
$('hideBtn').addEventListener('click', doHide);
const setView = seg('viewSeg', (v) => { state.view = v; render(); });
$('bR').addEventListener('input', (e) => { state.bits = Math.round(Number(e.target.value)); doHide(); });
function showExtract(im, label) { const x = extract(im, state.bits); $('extract').innerHTML = x.ok && x.len ? `${label}から取り出した：<b>${Kit.esc(x.text)}</b>` : `${label}から取り出せなかった（長さが ${x.len.toLocaleString()} バイトになってしまった・文字にならない）。<br>うめたビットがこわれたか、ビット数がちがう。`; }
$('jpgBtn').addEventListener('click', () => { const c = document.createElement('canvas'); paint(c, state.stego || state.orig); c.toBlob((bl) => { const img = new Image(); img.onload = () => { const d = document.createElement('canvas'); d.width = W; d.height = H; const g = d.getContext('2d'); g.drawImage(img, 0, 0); showExtract(g.getImageData(0, 0, W, H), 'JPEG（品質 90%）にした画像'); }; img.src = URL.createObjectURL(bl); }, 'image/jpeg', 0.9); });
$('fileIn').addEventListener('change', (e) => { const f = e.target.files[0]; if (!f) return; const img = new Image(); img.onload = () => { const d = document.createElement('canvas'); d.width = img.width; d.height = img.height; const g = d.getContext('2d'); g.drawImage(img, 0, 0); const im = g.getImageData(0, 0, img.width, img.height); showExtract(im, `「${f.name}」`); if (img.width === W && img.height === H) { state.orig = im; state.stego = null; render(); } }; img.src = URL.createObjectURL(f); });
state.orig = scene(); $('msgIn').value = state.msg; doHide();
window.Steps.init('steganography', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (num(v.bits)) state.bits = Math.max(1, Math.min(4, Math.round(num(v.bits)))); if (v.view) { state.view = v.view; setView(v.view); } if (v.msg) { state.msg = v.msg; $('msgIn').value = v.msg; } doHide(); }
  render();
});
