'use strict';

/*
 * 画像を賢く縮める（シームカービング）。エネルギー＝となりとの明るさの差の絶対値の和。M(y,x)＝e(y,x)＋min(M(y−1,x−1), M(y−1,x), M(y−1,x+1)) の動的計画法で最小の縦の線を本当に求め、1 本ずつぬき取る。どの段でぬいたかを記録して、好きな幅の画像を作る。
 */
const { $, seg, rng, num } = window.Kit;
const state = { k: 60, view: 'img', W: 240, H: 160, src: null, removed: null, seams: [], costs: [], max: 120 };
const lesson = { answer: 'show' };
function scene() {
  const c = document.createElement('canvas'); c.width = 240; c.height = 160; const g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, 110); sky.addColorStop(0, '#7fb8e8'); sky.addColorStop(1, '#cfe8f7'); g.fillStyle = sky; g.fillRect(0, 0, 240, 160);
  g.fillStyle = '#7aa864'; g.fillRect(0, 110, 240, 50);
  g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(205, 30, 14, 0, 7); g.fill();
  g.fillStyle = '#8a5a3c'; g.fillRect(160, 70, 10, 45); g.fillStyle = '#2f6d3a'; g.beginPath(); g.arc(165, 62, 24, 0, 7); g.fill();
  g.fillStyle = '#f2c9a0'; g.beginPath(); g.arc(60, 66, 10, 0, 7); g.fill(); g.fillStyle = '#e2703a'; g.fillRect(48, 77, 24, 30); g.fillStyle = '#34495e'; g.fillRect(50, 107, 8, 16); g.fillRect(62, 107, 8, 16);
  g.fillStyle = '#c0392b'; g.fillRect(96, 92, 34, 24); g.fillStyle = '#7f2a20'; g.beginPath(); g.moveTo(92, 92); g.lineTo(113, 74); g.lineTo(134, 92); g.fill();
  const im = g.getImageData(0, 0, 240, 160), R = rng(5); for (let i = 0; i < im.data.length; i += 4) { const n = (R() - 0.5) * 6; im.data[i] += n; im.data[i + 1] += n; im.data[i + 2] += n; }
  return im;
}
const lum = (d, i) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
// もとの画像の上で、ぬいた線を順に記録する
function carveAll() {
  const { W, H } = state, d = state.src.data, idx = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => x)), removed = Array.from({ length: H }, () => new Int16Array(W).fill(32767));
  state.seams = []; state.costs = []; state.dp = null;
  const L = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => lum(d, (y * W + x) * 4)));
  for (let s = 0; s < state.max; s++) {
    const w = W - s, e = Array.from({ length: H }, (_, y) => new Float32Array(w));
    for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) { const c = L[y][idx[y][x]], l = L[y][idx[y][Math.max(0, x - 1)]], r = L[y][idx[y][Math.min(w - 1, x + 1)]], u = L[Math.max(0, y - 1)][idx[Math.max(0, y - 1)][x]], dn = L[Math.min(H - 1, y + 1)][idx[Math.min(H - 1, y + 1)][x]]; e[y][x] = Math.abs(r - l) + Math.abs(dn - u); }
    const M = Array.from({ length: H }, () => new Float32Array(w)); M[0].set(e[0]);
    for (let y = 1; y < H; y++) for (let x = 0; x < w; x++) M[y][x] = e[y][x] + Math.min(M[y - 1][Math.max(0, x - 1)], M[y - 1][x], M[y - 1][Math.min(w - 1, x + 1)]);
    let bx = 0; for (let x = 1; x < w; x++) if (M[H - 1][x] < M[H - 1][bx]) bx = x;
    const seam = new Int16Array(H); seam[H - 1] = bx;
    for (let y = H - 2; y >= 0; y--) { const p = seam[y + 1]; let best = p; for (const q of [p - 1, p + 1]) if (q >= 0 && q < w && M[y][q] < M[y][best]) best = q; seam[y] = best; }
    if (s === 0) state.e0 = e;
    state.costs.push(M[H - 1][bx]);
    const orig = new Int16Array(H); for (let y = 0; y < H; y++) { orig[y] = idx[y][seam[y]]; removed[y][orig[y]] = s; idx[y].splice(seam[y], 1); }
    state.seams.push(orig);
  }
  state.removed = removed;
}
function imageAt(k) {
  const { W, H } = state, w = W - k, out = new ImageData(w, H), d = state.src.data;
  for (let y = 0; y < H; y++) { let x2 = 0; for (let x = 0; x < W; x++) if (state.removed[y][x] >= k) { const i = (y * W + x) * 4, o = (y * w + x2) * 4; out.data[o] = d[i]; out.data[o + 1] = d[i + 1]; out.data[o + 2] = d[i + 2]; out.data[o + 3] = 255; x2++; } }
  return out;
}
function scaled(k) {
  const { W, H } = state, w = W - k, out = new ImageData(w, H), d = state.src.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) { const sx = Math.min(W - 1, Math.floor(((x + 0.5) * W) / w)), i = (y * W + sx) * 4, o = (y * w + x) * 4; out.data[o] = d[i]; out.data[o + 1] = d[i + 1]; out.data[o + 2] = d[i + 2]; out.data[o + 3] = 255; }
  return out;
}
function put(id, im) { const c = $(id); c.width = im.width; c.height = im.height; c.style.width = `${(im.width / state.W) * 100}%`; c.getContext('2d').putImageData(im, 0, 0); }
function render() {
  const hide = lesson.answer !== 'show', { W, H } = state, k = state.k;
  $('kR').max = state.max; $('kR').value = k; $('kV').textContent = `${k} px`;
  // 左：もとの画像（見せ方つき）
  const A = new ImageData(W, H), d = state.src.data;
  if (state.view === 'energy') { const e = state.e0; let mx = 1; e.forEach((r) => r.forEach((v) => { mx = Math.max(mx, v); })); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = Math.min(255, (e[y][x] / mx) * 255 * 2.5), o = (y * W + x) * 4; A.data[o] = v; A.data[o + 1] = v; A.data[o + 2] = v; A.data[o + 3] = 255; } }
  else A.data.set(d);
  if (state.view === 'seams') for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (state.removed[y][x] < k) { const o = (y * W + x) * 4; A.data[o] = 230; A.data[o + 1] = 40; A.data[o + 2] = 40; }
  if (k < state.max && state.view !== 'seams') { const s = state.seams[k]; for (let y = 0; y < H; y++) { const o = (y * W + s[y]) * 4; A.data[o] = 230; A.data[o + 1] = 30; A.data[o + 2] = 30; } }
  put('cA', A); put('cB', imageAt(k)); put('cC', scaled(k));
  $('capA').textContent = state.view === 'energy' ? 'エネルギー（白いほど目立つ）' : state.view === 'seams' ? `ぬいた ${k} 本の線（赤）` : 'もとの画像（赤＝次にぬく線）';
  $('sW').textContent = `${W - k} px`; $('sE').textContent = hide ? '？' : k < state.max ? Math.round(state.costs[k]).toLocaleString() : '—';
  $('calc').innerHTML = hide ? 'どこがぬかれると思う？ 予想してから開こう。' : `${k + 1} 本目の線：上から下まで ${H} 画素のエネルギーの合計が一番小さい<br>合計 ＝ ${k < state.max ? Math.round(state.costs[k]).toLocaleString() : '—'}（1 本目 ${Math.round(state.costs[0]).toLocaleString()}、${state.max} 本目 ${Math.round(state.costs[state.max - 1]).toLocaleString()}）<br>表の作り方：M(y, x) ＝ e(y, x) ＋ min(左上, 真上, 右上 の M)<br>1 本求める計算 ＝ ${W - k} × ${H} ＝ ${((W - k) * H).toLocaleString()} マス`;
  const digits = Math.floor(H * Math.log10(3) + Math.log10(W - k));
  $('brute').innerHTML = `線の数はおよそ ${W - k} × 3<sup>${H - 1}</sup> ≒ 10 の ${digits} 乗 本<br>1 秒に 1 兆本調べても、終わるまで 10 の ${digits - 12 - 7} 乗 年以上<br>動的計画法なら ${((W - k) * H).toLocaleString()} マスの計算だけ`;
}
const setView = seg('viewSeg', (v) => { state.view = v; render(); });
$('kR').addEventListener('input', (e) => { state.k = Math.round(Number(e.target.value)); render(); });
$('fileIn').addEventListener('change', (e) => { const f = e.target.files[0]; if (!f) return; const img = new Image(); img.onload = () => { const s = Math.min(1, 240 / img.width, 180 / img.height), w = Math.max(40, Math.round(img.width * s)), h = Math.max(30, Math.round(img.height * s)), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(img, 0, 0, w, h); state.src = g.getImageData(0, 0, w, h); state.W = w; state.H = h; state.max = Math.floor(w / 2); state.k = Math.min(state.k, state.max); carveAll(); render(); }; img.src = URL.createObjectURL(f); });
state.src = scene(); carveAll(); render();
window.Steps.init('seam-carving', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (num(v.k) !== null) state.k = Math.max(0, Math.min(state.max, Math.round(num(v.k)))); if (v.view) { state.view = v.view; setView(v.view); } }
  render();
});
