'use strict';

/*
 * グリーンバックの合成（クロマキー）。各画素と消す色の RGB の距離を本当に計算し、しきい値とぼかしの幅でとう明度を決めて背景と合成する。見本の画像は描いたもの（緑の照明のむらと、ふちの緑のにじみあり）。
 */
const { $, rng, num } = window.Kit;
const W = 240, H = 160;
const state = { bg: 'space', shirt: false, key: [79, 212, 104], t: 130, soft: 20, src: null, own: false };
const lesson = { answer: 'show' };
function person(green) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), R = rng(3);
  const grd = g.createRadialGradient(120, 70, 20, 120, 80, 180); grd.addColorStop(0, '#4fd468'); grd.addColorStop(1, '#227a35'); g.fillStyle = grd; g.fillRect(0, 0, W, H);
  g.fillStyle = '#5a3d2b'; g.beginPath(); g.arc(120, 48, 24, Math.PI, 0); g.fill();
  g.fillStyle = '#f2c9a0'; g.beginPath(); g.arc(120, 56, 20, 0, 7); g.fill();
  g.fillStyle = green ? '#43b85a' : '#1f7ad1'; g.beginPath(); g.moveTo(84, H); g.lineTo(92, 86); g.quadraticCurveTo(120, 74, 148, 86); g.lineTo(156, H); g.fill();
  g.fillStyle = '#1f2933'; g.fillRect(110, 52, 4, 4); g.fillRect(126, 52, 4, 4); g.fillStyle = '#c0392b'; g.fillRect(114, 64, 12, 3);
  const im = g.getImageData(0, 0, W, H); for (let i = 0; i < im.data.length; i += 4) { const n = (R() - 0.5) * 14; im.data[i] += n; im.data[i + 1] += n; im.data[i + 2] += n; }
  return im;
}
function mask(green) { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#000'; g.beginPath(); g.arc(120, 48, 24, Math.PI, 0); g.fill(); g.beginPath(); g.arc(120, 56, 20, 0, 7); g.fill(); g.beginPath(); g.moveTo(84, H); g.lineTo(92, 86); g.quadraticCurveTo(120, 74, 148, 86); g.lineTo(156, H); g.fill(); return g.getImageData(0, 0, W, H).data; }
const PERSON_MASK = mask();
function bgImg(k) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  if (k === 'space') { g.fillStyle = '#141b3a'; g.fillRect(0, 0, W, H); const R = rng(8); g.fillStyle = '#fff'; for (let i = 0; i < 80; i++) g.fillRect(R() * W, R() * H, 1.5, 1.5); g.fillStyle = '#5aa9e6'; g.beginPath(); g.arc(200, 130, 50, 0, 7); g.fill(); }
  else if (k === 'sea') { const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#7fd0f5'); s.addColorStop(0.55, '#c8eefc'); s.addColorStop(0.56, '#2f86c4'); s.addColorStop(1, '#1f5f99'); g.fillStyle = s; g.fillRect(0, 0, W, H); g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(40, 30, 16, 0, 7); g.fill(); }
  else { g.fillStyle = '#e9e2d0'; g.fillRect(0, 0, W, H); g.fillStyle = '#2f5d34'; g.fillRect(20, 16, 200, 70); g.fillStyle = '#fff'; g.font = '16px sans-serif'; g.fillText('情報 1', 34, 44); g.fillStyle = '#b08d62'; g.fillRect(0, 130, W, 30); }
  return g.getImageData(0, 0, W, H);
}
function render() {
  const hide = lesson.answer !== 'show', src = state.src || person(state.shirt), bg = bgImg(state.bg), A = new ImageData(W, H), O = new ImageData(W, H), [kr, kg, kb] = state.key;
  let gone = 0, bad = 0, pn = 0;
  for (let i = 0; i < W * H; i++) {
    const o = i * 4, d = Math.hypot(src.data[o] - kr, src.data[o + 1] - kg, src.data[o + 2] - kb), a = state.soft ? Math.max(0, Math.min(1, (d - state.t) / state.soft + 0.5)) : d > state.t ? 1 : 0;
    if (a < 0.5) gone++; if (!state.own && PERSON_MASK[o + 3] > 200) { pn++; if (a < 0.5) bad++; }
    A.data[o] = A.data[o + 1] = A.data[o + 2] = a * 255; A.data[o + 3] = 255;
    for (let c = 0; c < 3; c++) O.data[o + c] = src.data[o + c] * a + bg.data[o + c] * (1 - a); O.data[o + 3] = 255;
  }
  $('c0').getContext('2d').putImageData(src, 0, 0); $('c1').getContext('2d').putImageData(A, 0, 0); $('c2').getContext('2d').putImageData(hide ? bg : O, 0, 0);
  $('keySw').style.background = `rgb(${kr},${kg},${kb})`; $('keyV').textContent = `(${kr}, ${kg}, ${kb})`;
  $('tR').value = state.t; $('tV').textContent = state.t; $('sR').value = state.soft; $('sV').textContent = state.soft; $('shirtC').checked = state.shirt;
  $('sGone').textContent = hide ? '？' : `${((gone / (W * H)) * 100).toFixed(1)}%`;
  $('sBad').textContent = hide || state.own ? '—' : `${((bad / pn) * 100).toFixed(1)}%`; $('sBad').className = `v ${hide || state.own ? '' : bad / pn > 0.02 ? 'bad' : 'good'}`;
  const o = (60 * W + 20) * 4, d = Math.hypot(src.data[o] - kr, src.data[o + 1] - kg, src.data[o + 2] - kb);
  $('calc').innerHTML = `左上の背景の画素 (${src.data[o]}, ${src.data[o + 1]}, ${src.data[o + 2]}) と消す色の距離<br>＝ √((${src.data[o]}−${kr})² ＋ (${src.data[o + 1]}−${kg})² ＋ (${src.data[o + 2]}−${kb})²) ＝ ${d.toFixed(1)}<br>${d < state.t ? `しきい値 ${state.t} より小さい → 消す` : `しきい値 ${state.t} 以上 → 残す`}`;
}
$('bgSel').innerHTML = [['space', '宇宙'], ['sea', '海'], ['room', '教室']].map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
$('bgSel').addEventListener('change', (e) => { state.bg = e.target.value; render(); });
$('shirtC').addEventListener('change', (e) => { state.shirt = e.target.checked; state.src = null; state.own = false; render(); });
$('tR').addEventListener('input', (e) => { state.t = Math.round(Number(e.target.value)); render(); });
$('sR').addEventListener('input', (e) => { state.soft = Math.round(Number(e.target.value)); render(); });
$('c0').addEventListener('pointerdown', (e) => { const c = $('c0'), r = c.getBoundingClientRect(), x = Math.min(W - 1, Math.floor(((e.clientX - r.left) / r.width) * W)), y = Math.min(H - 1, Math.floor(((e.clientY - r.top) / r.height) * H)), d = c.getContext('2d').getImageData(x, y, 1, 1).data; state.key = [d[0], d[1], d[2]]; render(); });
$('fileIn').addEventListener('change', (e) => { const f = e.target.files[0]; if (!f) return; const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), s = Math.max(W / img.width, H / img.height); g.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s); state.src = g.getImageData(0, 0, W, H); state.own = true; render(); }; img.src = URL.createObjectURL(f); });
render();
window.Steps.init('chroma-key', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (num(v.t) !== null) state.t = num(v.t); if (num(v.soft) !== null) state.soft = num(v.soft); if (v.shirt) { state.shirt = v.shirt === 'on'; state.src = null; state.own = false; } if (v.bg) { state.bg = v.bg; $('bgSel').value = v.bg; } }
  render();
});
