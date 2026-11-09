'use strict';

/*
 * 似た画像を探す（知覚ハッシュ）。描いた画像と、その変形（縮小・明るく・切りぬき・圧縮・左右反転）、別の画像から、8×8 グレーの aHash・dHash（9×8）を本当に計算してハミング距離でくらべる。画素の SHA-256 もくらべる。
 */
const { $, seg, num } = window.Kit;
const { sha256, hex } = window.Crypt;
const state = { alg: 'a', base: 0, th: 10, imgs: [] };
const lesson = { answer: 'show' };
function scene(g, w, h, kind) {
  if (kind === 'b') { g.fillStyle = '#f6c27a'; g.fillRect(0, 0, w, h); g.fillStyle = '#c0392b'; g.beginPath(); g.arc(w * 0.3, h * 0.4, h * 0.25, 0, 7); g.fill(); g.fillStyle = '#2f6d3a'; g.fillRect(w * 0.55, h * 0.2, w * 0.3, h * 0.6); return; }
  const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#5aa9e6'); sky.addColorStop(1, '#d9eefb'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(w * 0.78, h * 0.25, h * 0.12, 0, 7); g.fill(); g.fillStyle = '#5b8c5a'; g.beginPath(); g.moveTo(0, h); g.lineTo(w * 0.35, h * 0.45); g.lineTo(w * 0.6, h * 0.7); g.lineTo(w * 0.8, h * 0.5); g.lineTo(w, h); g.fill();
}
function make(label, fn) { const c = document.createElement('canvas'); fn(c); return { label, c }; }
function base(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; scene(c.getContext('2d'), w, h); return c; }
function build() {
  const B = base(240, 160), copy = (w, h, f) => (c) => { c.width = w; c.height = h; const g = c.getContext('2d'); f(g); };
  state.imgs = [
    make('もとの写真', copy(240, 160, (g) => g.drawImage(B, 0, 0))),
    make('小さくした', copy(80, 53, (g) => g.drawImage(B, 0, 0, 80, 53))),
    make('明るくした', copy(240, 160, (g) => { g.filter = 'brightness(1.3)'; g.drawImage(B, 0, 0); })),
    make('少し切りぬいた', copy(220, 147, (g) => g.drawImage(B, 10, 7, 220, 147, 0, 0, 220, 147))),
    make('文字を入れた', copy(240, 160, (g) => { g.drawImage(B, 0, 0); g.fillStyle = '#fff'; g.font = '700 22px sans-serif'; g.fillText('旅行の思い出', 12, 150); })),
    make('左右反転', copy(240, 160, (g) => { g.translate(240, 0); g.scale(-1, 1); g.drawImage(B, 0, 0); })),
    make('ちがう写真', copy(240, 160, (g) => scene(g, 240, 160, 'b'))),
  ];
  state.imgs.forEach((im) => { im.a = hashOf(im.c, 'a'); im.d = hashOf(im.c, 'd'); im.sha = hex(sha256(new Uint8Array(im.c.getContext('2d').getImageData(0, 0, im.c.width, im.c.height).data.buffer))).slice(0, 16); });
}
function hashOf(c, alg) {
  const w = alg === 'a' ? 8 : 9, t = document.createElement('canvas'); t.width = w; t.height = 8; const g = t.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w, 8);
  const d = g.getImageData(0, 0, w, 8).data, L = []; for (let i = 0; i < w * 8; i++) L.push(0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]);
  if (alg === 'a') { const m = L.reduce((a, b) => a + b, 0) / 64; return { bits: L.map((v) => (v > m ? 1 : 0)), mean: m }; }
  const bits = []; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) bits.push(L[y * 9 + x] > L[y * 9 + x + 1] ? 1 : 0); return { bits };
}
const ham = (a, b) => a.reduce((s, v, i) => s + (v !== b[i] ? 1 : 0), 0);
function render() {
  const hide = lesson.answer !== 'show', B = state.imgs[state.base];
  $('tR').value = state.th; $('tV').textContent = `${state.th} ビット`;
  $('gal').innerHTML = state.imgs.map((im, i) => { const h = im[state.alg].bits, d = ham(B[state.alg].bits, h); return `<button class="card2 ${i === state.base ? 'sel' : ''}" data-i="${i}"><canvas data-c="${i}"></canvas><div>${im.label}</div><div class="bits">${h.map((b) => `<span style="background:${b ? '#1f2933' : '#fff'}"></span>`).join('')}</div><div class="d ${hide ? '' : d <= state.th ? 'good' : 'bad'}">${i === state.base ? 'もと' : hide ? 'ちがい ？' : `ちがい ${d}`}</div></button>`; }).join('');
  state.imgs.forEach((im, i) => { const c = document.querySelector(`[data-c="${i}"]`); c.width = im.c.width; c.height = im.c.height; c.getContext('2d').drawImage(im.c, 0, 0); });
  const sim = state.imgs.filter((im, i) => i !== state.base && ham(B[state.alg].bits, im[state.alg].bits) <= state.th).map((im) => im.label);
  $('msg').innerHTML = hide ? '？' : `「${B.label}」に似ている：${sim.join('・') || 'なし'}`;
  const o = state.imgs[1];
  $('calc').innerHTML = `${state.alg === 'a' ? `8×8 の明るさの平均 ${B.a.mean.toFixed(1)} より明るい画素 → 1` : '9×8 にして、右どなりより明るい → 1'}<br>ちがい ＝ 2 枚の 64 ビットで、ちがう所の数（ハミング距離）<br>ふつうのハッシュ（SHA-256 の先頭）<br>もと：${B.sha}<br>${o.label}：${o.sha}<br><span class="note">少しでもちがえば、まったく別の値になる</span>`;
}
$('gal').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) { state.base = Number(b.dataset.i); render(); } });
const setAlg = seg('algSeg', (v) => { state.alg = v; render(); });
$('tR').addEventListener('input', (e) => { state.th = Math.round(Number(e.target.value)); render(); });
$('fileIn').addEventListener('change', (e) => { const f = e.target.files[0]; if (!f) return; const img = new Image(); img.onload = () => { const s = Math.min(1, 240 / img.width), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); const im = { label: f.name.slice(0, 16), c }; im.a = hashOf(c, 'a'); im.d = hashOf(c, 'd'); im.sha = hex(sha256(new Uint8Array(c.getContext('2d').getImageData(0, 0, c.width, c.height).data.buffer))).slice(0, 16); state.imgs.push(im); render(); }; img.src = URL.createObjectURL(f); });
build(); render();
window.Steps.init('image-similar', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.alg) { state.alg = v.alg; setAlg(v.alg); } if (num(v.th) !== null) state.th = num(v.th); state.base = 0; }
  render();
});
