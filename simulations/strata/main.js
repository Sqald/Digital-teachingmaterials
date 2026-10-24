'use strict';

/*
 * 地層の重なりと柱状図（中1 理2-(2) 地層の重なりと過去の様子）
 * 4 地点のボーリング調査の柱状図から、かぎ層（火山灰の層）の標高を求め、地層がどの向きに低くなっているかを読みとる。
 * 標高 ＝ 地表の標高 − 地表からの深さ。地層は平らな板のように重なっているとし、傾きの向きと大きさ・断層のずれを無段階で変えられる。
 */

const { hideable, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const SITES = [['A', 100, 100, 60], ['B', 300, 100, 55], ['C', 100, 300, 50], ['D', 300, 300, 55]]; // x（東）, y（南）, 地表の標高
// かぎ層の上面からの高さで、層のさかいを決める（上から）
const LAYERS = [['れき', 99, '#c8b08a'], ['砂', 12, '#e8d8a0'], ['泥', 6, '#a8a090'], ['火山灰', 0, '#f2f2f2'], ['砂', -1.5, '#e8d8a0'], ['れき', -8, '#c8b08a'], ['石灰岩', -15, '#d8e0e8']];
const state = { dir: 'E', g: 3, fault: 0, guess: null };
const lesson = { answer: 'show', lock: false };
const DV = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
function ashTop(x, y) {
  const [dx, dy] = DV[state.dir];
  return 40 - (state.g / 100) * ((x - 200) * dx + (y - 200) * dy) - (x > 200 ? state.fault : 0);
}
function column(s) { // 地表から 30 m までの層
  const [, x, y, z] = s, a = ashTop(x, y), out = [];
  for (let i = 0; i < LAYERS.length; i++) {
    const top = i === 0 ? z : a + LAYERS[i][1], bot = i + 1 < LAYERS.length ? a + LAYERS[i + 1][1] : -999;
    const t = Math.min(z, top), b = Math.max(z - 30, bot);
    if (t > b) out.push([LAYERS[i][0], z - t, z - b, LAYERS[i][2]]);
  }
  return out;
}

const mc = $('map'), mctx = mc.getContext('2d');
function drawMap() {
  const r = mc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  mc.width = r.width * dpr; mc.height = r.height * dpr;
  const c = mctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, k = W / 400;
  c.fillStyle = '#eef5e6'; c.fillRect(0, 0, W, W);
  c.strokeStyle = '#b8c8a8'; c.lineWidth = 1; for (let v = 0; v <= 400; v += 100) { c.beginPath(); c.moveTo(v * k, 0); c.lineTo(v * k, W); c.moveTo(0, v * k); c.lineTo(W, v * k); c.stroke(); }
  if (state.fault > 0) { c.strokeStyle = '#d0402b'; c.lineWidth = 2; c.setLineDash([8, 5]); c.beginPath(); c.moveTo(200 * k, 0); c.lineTo(200 * k, W); c.stroke(); c.setLineDash([]); }
  for (const [n, x, y, z] of SITES) { c.fillStyle = '#1f2933'; c.beginPath(); c.arc(x * k, y * k, 7, 0, Math.PI * 2); c.fill(); c.font = `700 14px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(`${n}（${z} m）`, x * k + 10, y * k - 10); }
  c.fillStyle = '#1f2933'; c.font = `700 14px ${FONT}`; c.textAlign = 'center'; c.fillText('北 ↑', W - 24, 16);
  c.fillStyle = '#5b6672'; c.font = `11px ${FONT}`; c.textAlign = 'left'; c.fillText('1 目もり 100 m', 6, W - 8);
}
const cc = $('cols'), cctx = cc.getContext('2d');
function drawCols() {
  const r = cc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cc.width = r.width * dpr; cc.height = r.height * dpr;
  const c = cctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, top = 24, pm = (H - top - 14) / 30;
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#5b6672'; c.font = `11px ${FONT}`; c.textAlign = 'right'; c.textBaseline = 'middle';
  for (let d = 0; d <= 30; d += 5) { c.fillText(`${d}`, 26, top + d * pm); c.fillRect(28, top + d * pm, 4, 1); }
  c.save(); c.translate(10, H / 2); c.rotate(-Math.PI / 2); c.textAlign = 'center'; c.fillText('地表からの深さ（m）', 0, 0); c.restore();
  SITES.forEach((s, i) => {
    const x = 50 + i * (W - 60) / 4, w = (W - 60) / 4 - 26;
    for (const [n, t, b, col] of column(s)) {
      c.fillStyle = col; c.fillRect(x, top + t * pm, w, (b - t) * pm); c.strokeStyle = '#5b6672'; c.strokeRect(x, top + t * pm, w, (b - t) * pm);
      if (n === 'れき') { c.fillStyle = '#8a7050'; for (let k = 0; k < (b - t) * 1.5; k++) { c.beginPath(); c.arc(x + 5 + ((k * 37) % 100) / 100 * (w - 10), top + (t + ((k * 53) % 100) / 100 * (b - t)) * pm, 2, 0, Math.PI * 2); c.fill(); } }
      if (n === '火山灰') { c.fillStyle = '#d0402b'; c.font = `700 10px ${FONT}`; c.textAlign = 'left'; c.fillText('火山灰', x + w + 2, top + ((t + b) / 2) * pm); }
    }
    c.fillStyle = '#1f2933'; c.font = `700 13px ${FONT}`; c.textAlign = 'center'; c.fillText(s[0], x + w / 2, 12);
  });
}
const sc = $('sec'), sctx = sc.getContext('2d');
function drawSec() {
  const r = sc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  sc.width = r.width * dpr; sc.height = r.height * dpr;
  const c = sctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, half = W / 2 - 10;
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
  const Z = (z) => H - 10 - ((z - 0) / 70) * (H - 20);
  [['西 A ── B 東', (u) => [u, 100], 0], ['北 A ── C 南', (u) => [100, u], W / 2 + 10]].forEach(([lab, pt, ox]) => {
    for (let px = 0; px < half; px += 2) {
      const u = (px / half) * 400, [x, y] = pt(u), a = ashTop(x, y);
      for (let i = LAYERS.length - 1; i >= 1; i--) { const t = a + LAYERS[i][1] + (i === 1 ? 20 : 0); c.fillStyle = LAYERS[i][2]; const b = i + 1 < LAYERS.length ? a + LAYERS[i + 1][1] : 0; c.fillRect(ox + px, Z(t), 2, Z(b) - Z(t)); }
    }
    c.fillStyle = '#1f2933'; c.font = `700 12px ${FONT}`; c.textAlign = 'left'; c.fillText(lab, ox + 4, 12);
  });
}
function dirAnswer() { return state.g === 0 ? '0' : state.dir; }
function update() {
  const hidden = lesson.answer !== 'show' && !state.guess;
  document.querySelectorAll('#dirSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.d === state.dir); b.disabled = lesson.lock && b.dataset.d !== state.dir; });
  $('gR').value = state.g; $('gV').textContent = hidden ? '？' : `${fmt(state.g, 1)} m`; $('fR').value = state.fault; $('fV').textContent = `${fmt(state.fault, 1)} m`;
  $('gR').disabled = $('fR').disabled = lesson.lock;
  $('dirSeg').style.visibility = hidden ? 'hidden' : '';
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === dirAnswer() ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === dirAnswer() ? 'ok' : 'ng') : ''}`;
  $('tbl').innerHTML = '<tr><th>地点</th><th>地表の標高</th><th>火山灰の上面の深さ</th><th>火山灰の上面の標高</th></tr>' + SITES.map((s) => { const a = column(s).find((l) => l[0] === '火山灰'); return `<tr><th>${s[0]}</th><td>${s[3]} m</td><td>${a ? `${fmt(a[1], 1)} m` : '30 m より深い'}</td><td></td></tr>`; }).join('');
  [...$('tbl').rows].slice(1).forEach((tr, i) => { const s = SITES[i], a = column(s).find((l) => l[0] === '火山灰'); hideable(tr.cells[3], a ? `${s[3]} − ${fmt(a[1], 1)} ＝ ${fmt(s[3] - a[1], 1)} m` : '—', hidden); });
  $('secStage').classList.toggle('covered', hidden);
  drawMap(); drawCols(); drawSec();
}
document.querySelectorAll('#dirSeg button').forEach((b) => b.addEventListener('click', () => { state.dir = b.dataset.d; state.guess = null; update(); }));
$('gR').addEventListener('input', (e) => { state.g = Number(e.target.value); state.guess = null; update(); });
$('fR').addEventListener('input', (e) => { state.fault = Number(e.target.value); update(); });
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
new ResizeObserver(() => { drawMap(); drawCols(); drawSec(); }).observe(document.querySelector('.sim'));
update();

window.Steps.init('strata', (v, { entered }) => {
  if (entered) {
    if (v.dir) state.dir = v.dir;
    const g = Number(v.slope); if (v.slope !== null && v.slope !== '' && Number.isFinite(g)) state.g = Math.min(8, Math.max(0, g));
    const f = Number(v.fault); if (v.fault !== null && v.fault !== '' && Number.isFinite(f)) state.fault = Math.min(10, Math.max(0, f));
    state.guess = null;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
