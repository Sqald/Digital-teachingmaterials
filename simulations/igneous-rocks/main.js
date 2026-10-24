'use strict';

/*
 * 火成岩のつくり（中1 理2-(2) 火山と地震）
 * マグマが地下深くでゆっくり冷えると、結晶が大きく成長し、同じくらいの大きさの結晶がすき間なく並ぶ（等粒状組織 → 深成岩）。
 * 地下である程度結晶ができたあと、地表近くで急に冷えると、大きな結晶（斑晶）のまわりを小さな結晶やガラス（石基）がうめる（斑状組織 → 火山岩）。
 * 結晶の「できる数」と「成長する速さ」を冷える速さで変えて、格子の上で結晶を成長させる。白っぽさで鉱物の割合と岩石名が変わる。
 */

const { hideable, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const GW = 160, GH = 100;
const state = { mode: 'deep', white: 0.5, cool: 0.15, grid: null, seeds: [], t: 0, run: false, guess: null };
const lesson = { answer: 'show', lock: false };
// 鉱物：[名前, 色, 白っぽいマグマでの割合, 黒っぽいマグマでの割合]
const MINERALS = [['石英', '#f2f2ee', 0.3, 0], ['長石', '#e8e0d0', 0.5, 0.45], ['黒雲母', '#2b2b2b', 0.15, 0.05], ['角閃石', '#3a4a3a', 0.05, 0.15], ['輝石', '#3f5a3a', 0, 0.2], ['かんらん石', '#8a9a3a', 0, 0.15]];
function pickMineral() {
  const w = state.white, r = Math.random();
  let acc = 0;
  for (const [n, col, a, b] of MINERALS) { acc += a * w + b * (1 - w); if (r <= acc) return col; }
  return MINERALS[1][1];
}
function reset() { state.grid = new Int32Array(GW * GH).fill(-1); state.seeds = []; state.t = 0; state.run = false; }
reset();

// 1回分の結晶化。rate：できる数、grow：成長の速さ
function crystallize(nuc, grow, steps) {
  for (let s = 0; s < steps; s++) {
    for (let k = 0; k < nuc; k++) { const i = Math.floor(Math.random() * GW * GH); if (state.grid[i] < 0) { state.seeds.push({ x: i % GW, y: Math.floor(i / GW), col: pickMineral(), r: 0.5, ax: 0.6 + Math.random() * 0.8 }); state.grid[i] = state.seeds.length - 1; } }
    state.seeds.forEach((sd, id) => {
      sd.r += grow * (0.6 + Math.random() * 0.4);
      const R = Math.ceil(sd.r);
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
        if ((dx * sd.ax) ** 2 + (dy / sd.ax) ** 2 > sd.r * sd.r) continue;
        const x = sd.x + dx, y = sd.y + dy; if (x < 0 || y < 0 || x >= GW || y >= GH) continue;
        const i = y * GW + x; if (state.grid[i] < 0) state.grid[i] = id;
      }
    });
  }
}
const isPor = () => state.mode === 'surface';

const cv = $('scene'), ctx = cv.getContext('2d');
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, cw = W / GW, ch = H / GH;
  const glass = `rgb(${Math.round(90 + 120 * state.white)},${Math.round(80 + 110 * state.white)},${Math.round(75 + 100 * state.white)})`;
  c.fillStyle = state.t === 0 ? 'rgb(230,100,40)' : glass; c.fillRect(0, 0, W, H);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const id = state.grid[y * GW + x]; if (id >= 0) { c.fillStyle = state.seeds[id].col; c.fillRect(x * cw, y * ch, cw + 0.6, ch + 0.6); } }
  // 結晶のさかいめ
  c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 0.6; c.beginPath();
  for (let y = 0; y < GH - 1; y++) for (let x = 0; x < GW - 1; x++) { const a = state.grid[y * GW + x]; if (a !== state.grid[y * GW + x + 1]) { c.moveTo((x + 1) * cw, y * ch); c.lineTo((x + 1) * cw, (y + 1) * ch); } if (a !== state.grid[(y + 1) * GW + x]) { c.moveTo(x * cw, (y + 1) * ch); c.lineTo((x + 1) * cw, (y + 1) * ch); } }
  c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.85)'; c.fillRect(6, 6, 150, 22); c.fillStyle = '#1f2933'; c.font = `700 12px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('ルーペで見たようす', 12, 17);
}
function rockName() {
  const w = state.white, deep = !isPor();
  const i = w > 0.66 ? 0 : w > 0.33 ? 1 : 2;
  return { name: (deep ? ['花こう岩', 'せん緑岩', 'はんれい岩'] : ['流紋岩', '安山岩', '玄武岩'])[i], i, deep };
}
function update() {
  const hidden = lesson.answer !== 'show' && !state.guess, rn = rockName();
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('wR').value = state.white; $('wV').textContent = `${fmt(state.white * 100, 0)}%`; $('cR').value = state.cool; $('cV').textContent = `${fmt(state.cool * 100, 0)}%`;
  $('wR').disabled = lesson.lock || state.t > 0; $('cR').disabled = lesson.lock;
  const key = isPor() ? 'por' : 'eq';
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === key ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === key ? 'ok' : 'ng') : ''}`;
  $('info').innerHTML = '<b></b>';
  hideable($('info').querySelector('b'), isPor() ? `斑状組織（火山岩）：地下でゆっくり育った大きな結晶（斑晶）を、地表近くで急に冷えてできた小さな結晶やガラス（石基）がとり囲む。→ ${rn.name}` : `等粒状組織（深成岩）：地下深くでゆっくり冷えたので、どの結晶も大きく育ち、すき間なく組み合わさっている。→ ${rn.name}`, hidden);
  $('info').querySelector('b').style.fontSize = '0.92rem';
  const names = [['流紋岩', '安山岩', '玄武岩'], ['花こう岩', 'せん緑岩', 'はんれい岩']];
  $('tbl').innerHTML = `<tr><th></th><th>白っぽい</th><th>中間</th><th>黒っぽい</th></tr>` + names.map((row, d) => `<tr><th>${d ? '深成岩（等粒状）' : '火山岩（斑状）'}</th>${row.map((n, i) => `<td class="${!hidden && rn.deep === !!d && rn.i === i ? 'cur' : ''}">${n}</td>`).join('')}</tr>`).join('') + '<tr><th>多い鉱物</th><td>石英・長石・黒雲母</td><td>長石・角閃石</td><td>長石・輝石・かんらん石</td></tr>';
  draw();
}
function cool() {
  reset(); state.t = 1;
  // 冷える速さが大きいほど、結晶がたくさんでき、大きく育つ前に固まる
  const k = state.cool;
  if (isPor()) { crystallize(0.06, 0.5, 30); crystallize(15 + k * 50, 0.3 - k * 0.15, 6); $('msg').textContent = '地下で少しだけ結晶ができてから、地表近くで急に冷えた'; }
  else { crystallize(0.1 + k * 3, 0.45 - k * 0.3, 70); $('msg').textContent = '地下深くで長い時間をかけて冷えた'; }
  update();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.cool = state.mode === 'deep' ? 0.15 : 0.7; state.guess = null; reset(); $('msg').textContent = ''; update(); }));
$('wR').addEventListener('input', (e) => { state.white = Number(e.target.value); update(); });
$('cR').addEventListener('input', (e) => { state.cool = Number(e.target.value); if (state.t > 0) cool(); else update(); });
$('goBtn').addEventListener('click', cool);
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
new ResizeObserver(draw).observe(document.querySelector('.sim'));
update();

window.Steps.init('igneous-rocks', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    const w = Number(v.white); if (v.white !== null && v.white !== '' && Number.isFinite(w)) state.white = Math.min(1, Math.max(0, w));
    state.guess = null; reset(); if (v.start === 'cooled') cool();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
