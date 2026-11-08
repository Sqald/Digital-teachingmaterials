'use strict';

/*
 * 写真を拡大するとぼやける理由（画像の補間）。最近傍・双線形・双 3 次（Keys、a＝−0.5）の補間で本当に拡大し、縮めてからもどしたときの元の画像との平均誤差（明るさ 0〜255 の差の平均）をくらべる。
 */
const { $, seg, num } = window.Kit;
const state = { src: 'face', mode: 'up', s: 6, pick: null };
const lesson = { answer: 'show' };
function makeSrc(k) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  if (k === 'face') { c.width = 16; c.height = 12; g.fillStyle = '#ffd34d'; g.fillRect(0, 0, 16, 12); g.fillStyle = '#1f2933'; g.fillRect(4, 3, 2, 2); g.fillRect(10, 3, 2, 2); g.fillRect(4, 8, 8, 1); g.fillRect(3, 7, 1, 1); g.fillRect(12, 7, 1, 1); g.fillStyle = '#e2703a'; g.fillRect(2, 5, 2, 1); g.fillRect(12, 5, 2, 1); }
  else if (k === 'text') { c.width = 24; c.height = 12; g.fillStyle = '#fff'; g.fillRect(0, 0, 24, 12); g.fillStyle = '#1f2933'; g.font = '700 11px sans-serif'; g.textBaseline = 'top'; g.fillText('ABC', 1, 0); }
  else { c.width = 96; c.height = 64; const gr = g.createLinearGradient(0, 0, 96, 64); gr.addColorStop(0, '#2f6fb0'); gr.addColorStop(1, '#f6c27a'); g.fillStyle = gr; g.fillRect(0, 0, 96, 64); g.fillStyle = '#2f5d34'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(10 + i * 16, 50, 9, 0, 7); g.fill(); } g.fillStyle = '#fff'; g.fillRect(40, 10, 16, 2); g.fillRect(47, 4, 2, 14); g.strokeStyle = '#c0392b'; g.lineWidth = 1; for (let x = 0; x < 96; x += 4) { g.beginPath(); g.moveTo(x, 28); g.lineTo(x + 2, 34); g.stroke(); } }
  return g.getImageData(0, 0, c.width, c.height);
}
const px = (im, x, y, ch) => im.data[(Math.max(0, Math.min(im.height - 1, y)) * im.width + Math.max(0, Math.min(im.width - 1, x))) * 4 + ch];
const cub = (t) => { const a = -0.5, u = Math.abs(t); return u <= 1 ? (a + 2) * u ** 3 - (a + 3) * u ** 2 + 1 : u < 2 ? a * u ** 3 - 5 * a * u ** 2 + 8 * a * u - 4 * a : 0; };
function resize(im, w, h, how) {
  const out = new ImageData(w, h), sx = im.width / w, sy = im.height / h;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const fx = (x + 0.5) * sx - 0.5, fy = (y + 0.5) * sy - 0.5, o = (y * w + x) * 4;
    for (let ch = 0; ch < 3; ch++) {
      let v;
      if (how === 'near') v = px(im, Math.round(fx), Math.round(fy), ch);
      else if (how === 'lin') { const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0; v = (1 - tx) * (1 - ty) * px(im, x0, y0, ch) + tx * (1 - ty) * px(im, x0 + 1, y0, ch) + (1 - tx) * ty * px(im, x0, y0 + 1, ch) + tx * ty * px(im, x0 + 1, y0 + 1, ch); }
      else if (how === 'area') { let s = 0, n = 0; for (let yy = Math.floor(y * sy); yy < Math.ceil((y + 1) * sy); yy++) for (let xx = Math.floor(x * sx); xx < Math.ceil((x + 1) * sx); xx++) { s += px(im, xx, yy, ch); n++; } v = s / n; }
      else { const x0 = Math.floor(fx), y0 = Math.floor(fy); v = 0; for (let j = -1; j <= 2; j++) for (let i = -1; i <= 2; i++) v += px(im, x0 + i, y0 + j, ch) * cub(fx - (x0 + i)) * cub(fy - (y0 + j)); }
      out.data[o + ch] = Math.max(0, Math.min(255, Math.round(v)));
    }
    out.data[o + 3] = 255;
  }
  return out;
}
function put(id, im) { const c = $(id); c.width = im.width; c.height = im.height; c.getContext('2d').putImageData(im, 0, 0); }
const err = (a, b) => { let s = 0, n = 0; for (let i = 0; i < a.data.length; i += 4) for (let ch = 0; ch < 3; ch++) { s += Math.abs(a.data[i + ch] - b.data[i + ch]); n++; } return s / n; };
let small = null, outs = null;
function render() {
  const hide = lesson.answer !== 'show', src = makeSrc(state.src);
  $('sR').value = state.s; $('sV').textContent = `${state.s} 倍`;
  if (state.mode === 'up') { small = src; outs = ['near', 'lin', 'cubic'].map((h) => resize(src, src.width * state.s, src.height * state.s, h)); put('c0', resize(src, src.width * state.s, src.height * state.s, 'near')); $('cap0').textContent = `もとの画像 ${src.width}×${src.height}（画素が見えるように拡大）`; ['e1', 'e2', 'e3'].forEach((id) => { $(id).textContent = '—'; }); $('emsg').textContent = '「縮めてからもどす」にすると、もとの画像とのちがいを数で比べられる。'; }
  else { small = resize(src, Math.max(2, Math.round(src.width / state.s)), Math.max(2, Math.round(src.height / state.s)), 'area'); outs = ['near', 'lin', 'cubic'].map((h) => resize(small, src.width, src.height, h)); put('c0', src); $('cap0').textContent = `もとの画像 ${src.width}×${src.height}（${small.width}×${small.height} に縮めてもどす）`; const E = outs.map((o) => err(o, src)); ['e1', 'e2', 'e3'].forEach((id, i) => { $(id).textContent = hide ? '？' : E[i].toFixed(1); }); const best = E.indexOf(Math.min(...E)); $('emsg').innerHTML = hide ? '一番もとに近いのはどれ？ 予想しよう。' : `明るさ（0〜255）の差の平均。一番小さいのは${['最近傍', '線形', '3 次'][best]}。でも 0 にはならない＝失った情報はもどらない。`; }
  outs.forEach((o, i) => put(`c${i + 1}`, o));
  showCalc();
}
function showCalc() {
  if (!state.pick || !small) { $('calc').textContent = '右の画像を押そう。'; return; }
  const W = outs[1].width, H = outs[1].height, [x, y] = state.pick, sx = small.width / W, sy = small.height / H, fx = (x + 0.5) * sx - 0.5, fy = (y + 0.5) * sy - 0.5, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0, v = (a, b) => px(small, a, b, 0);
  $('calc').innerHTML = `出来上がりの (${x}, ${y}) → もとの画像の (${fx.toFixed(2)}, ${fy.toFixed(2)})<br>まわり 4 つの赤の値：${v(x0, y0)}, ${v(x0 + 1, y0)}, ${v(x0, y0 + 1)}, ${v(x0 + 1, y0 + 1)}<br>重み：${((1 - tx) * (1 - ty)).toFixed(2)}, ${(tx * (1 - ty)).toFixed(2)}, ${((1 - tx) * ty).toFixed(2)}, ${(tx * ty).toFixed(2)}<br>赤 ＝ <b>${outs[1].data[(y * W + x) * 4]}</b>（最近傍なら ${outs[0].data[(y * W + x) * 4]}）`;
}
['c1', 'c2', 'c3'].forEach((id) => $(id).addEventListener('pointerdown', (e) => { const c = $(id), r = c.getBoundingClientRect(); state.pick = [Math.min(c.width - 1, Math.floor(((e.clientX - r.left) / r.width) * c.width)), Math.min(c.height - 1, Math.floor(((e.clientY - r.top) / r.height) * c.height))]; showCalc(); }));
$('srcSel').innerHTML = [['face', 'ドット絵の顔（16×12）'], ['text', '文字 ABC（24×12）'], ['scene', '風景（96×64）']].map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
$('srcSel').addEventListener('change', (e) => { state.src = e.target.value; state.pick = null; render(); });
const setMode = seg('modeSeg', (v) => { state.mode = v; state.pick = null; render(); });
$('sR').addEventListener('input', (e) => { state.s = Math.round(Number(e.target.value)); state.pick = null; render(); });
render();
window.Steps.init('image-upscale', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.src) { state.src = v.src; $('srcSel').value = v.src; } if (v.mode) { state.mode = v.mode; setMode(v.mode); } if (num(v.s)) state.s = Math.max(2, Math.min(12, Math.round(num(v.s)))); state.pick = null; }
  render();
});
