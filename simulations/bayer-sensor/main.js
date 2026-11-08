'use strict';

/*
 * カメラのセンサーと色（ベイヤー配列とデモザイク）。描いた景色の各画素で RGGB のうち 1 色だけを残し、最近傍・双線形の補間で本当に色を補う。押した画素の補間の計算を出す。
 */
const { $, seg, num } = window.Kit;
const W = 96, H = 64;
const state = { view: 'raw', dem: 'lin', z: 3, pick: [20, 20] };
const lesson = { answer: 'show' };
function scene() {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, 40); sky.addColorStop(0, '#5aa9e6'); sky.addColorStop(1, '#cfe8f7'); g.fillStyle = sky; g.fillRect(0, 0, W, 40); g.fillStyle = '#6aa84f'; g.fillRect(0, 40, W, 24);
  g.fillStyle = '#e8694a'; g.beginPath(); g.arc(22, 30, 10, 0, 7); g.fill(); g.fillStyle = '#ffd34d'; g.fillRect(40, 18, 16, 22); g.fillStyle = '#8e44ad'; g.fillRect(44, 24, 8, 8);
  for (let x = 62; x < 92; x++) { g.fillStyle = x % 2 ? '#fff' : '#1f2933'; g.fillRect(x, 8, 1, 26); }
  g.fillStyle = '#1f2933'; g.font = '700 9px sans-serif'; g.fillText('ABC', 6, 58);
  return g.getImageData(0, 0, W, H);
}
const chOf = (x, y) => (y % 2 === 0 ? (x % 2 === 0 ? 0 : 1) : x % 2 === 0 ? 1 : 2); // RGGB
const SRC = scene();
const raw = new Uint8ClampedArray(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) raw[y * W + x] = SRC.data[(y * W + x) * 4 + chOf(x, y)];
const rv = (x, y) => raw[Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x))];
function demosaic(how) {
  const out = new ImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 4;
    for (let ch = 0; ch < 3; ch++) {
      if (chOf(x, y) === ch) { out.data[o + ch] = rv(x, y); continue; }
      const ns = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; if (chOf(xx, yy) === ch) ns.push(rv(xx, yy)); }
      out.data[o + ch] = how === 'near' ? ns[0] : ns.reduce((a, b) => a + b, 0) / ns.length;
    }
    out.data[o + 3] = 255;
  }
  return out;
}
function put(id, im) { const c = $(id); c.width = W * state.z; c.height = H * state.z; const t = document.createElement('canvas'); t.width = W; t.height = H; t.getContext('2d').putImageData(im, 0, 0); const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(t, 0, 0, W * state.z, H * state.z); const [px, py] = state.pick; g.strokeStyle = '#000'; g.lineWidth = 2; g.strokeRect(px * state.z - 1, py * state.z - 1, state.z + 2, state.z + 2); }
function render() {
  const hide = lesson.answer !== 'show', R = new ImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 4, v = raw[y * W + x], ch = chOf(x, y); if (state.view === 'gray') { R.data[o] = R.data[o + 1] = R.data[o + 2] = v; } else R.data[o + ch] = v; R.data[o + 3] = 255; }
  const D = demosaic(state.dem);
  put('c0', SRC); put('c1', R); put('c2', hide ? R : D);
  $('cap1').textContent = state.view === 'gray' ? 'センサーが測った明るさ' : 'センサーが測った値（その色だけ）';
  $('zR').value = state.z; $('zV').textContent = `${state.z} 倍`;
  $('sR').textContent = '25%'; $('sG').textContent = '50%'; $('sB').textContent = '25%';
  let e = 0; for (let i = 0; i < W * H * 4; i += 4) for (let ch = 0; ch < 3; ch++) e += Math.abs(D.data[i + ch] - SRC.data[i + ch]); $('sErr').textContent = hide ? '？' : (e / (W * H * 3)).toFixed(1);
  const [x, y] = state.pick, ch = chOf(x, y), nm = ['赤', '緑', '青'], o = (y * W + x) * 4;
  const how = (c) => { if (c === ch) return `測った値 ${rv(x, y)}`; const ns = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; if (chOf(xx, yy) === c) ns.push(rv(xx, yy)); } return state.dem === 'near' ? `となりの ${ns[0]} を借りる` : `まわりの ${ns.length} つ (${ns.join(' ＋ ')}) ÷ ${ns.length} ＝ ${(ns.reduce((a, b) => a + b, 0) / ns.length).toFixed(1)}`; };
  $('calc').innerHTML = `(${x}, ${y}) の画素は「${nm[ch]}」のフィルタ<br>${[0, 1, 2].map((c) => `${nm[c]}：${how(c)}`).join('<br>')}${hide ? '' : `<br>本当の色 (${SRC.data[o]}, ${SRC.data[o + 1]}, ${SRC.data[o + 2]}) → 補った色 (${D.data[o]}, ${D.data[o + 1]}, ${D.data[o + 2]})`}`;
}
['c0', 'c1', 'c2'].forEach((id) => $(id).addEventListener('pointerdown', (e) => { const c = $(id), r = c.getBoundingClientRect(); state.pick = [Math.min(W - 1, Math.floor(((e.clientX - r.left) / r.width) * W)), Math.min(H - 1, Math.floor(((e.clientY - r.top) / r.height) * H))]; render(); }));
const setView = seg('viewSeg', (v) => { state.view = v; render(); });
const setDem = seg('demSeg', (v) => { state.dem = v; render(); });
$('zR').addEventListener('input', (e) => { state.z = Math.round(Number(e.target.value)); render(); });
render();
window.Steps.init('bayer-sensor', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.view) { state.view = v.view; setView(v.view); } if (v.dem) { state.dem = v.dem; setDem(v.dem); } if (num(v.z)) state.z = num(v.z); if (v.pick) { const m = String(v.pick).match(/(\d+)\D+(\d+)/); if (m) state.pick = [Math.min(W - 1, Number(m[1])), Math.min(H - 1, Number(m[2]))]; } }
  render();
});
