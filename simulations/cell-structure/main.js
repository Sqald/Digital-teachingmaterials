'use strict';

/*
 * 細胞のつくり（生物基礎 (1) 生物の特徴）
 * 模式図の部品（中心・大きさは 0〜1 の割合）を押すと名前とはたらき。大きさくらべは対数の目もり（およその大きさ）。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const PART = {
  mem: ['細胞膜', 'うすい膜。物質の出入りを調節する。'], nuc: ['核', '核膜に包まれ、DNA（遺伝情報）が入っている。'], mito: ['ミトコンドリア', '呼吸を行い、有機物からエネルギー（ATP）をとり出す。'],
  chl: ['葉緑体', '光合成を行い、光のエネルギーで有機物をつくる。'], wall: ['細胞壁', 'セルロースなどでできたかたい壁。細胞の形を保つ。'], vac: ['液胞', '水や色素などをためる。成長した植物細胞では大きい。'],
  cyto: ['細胞質基質', '細胞小器官のまわりを満たす液体の部分。いろいろな化学反応が起こる。'], dna: ['DNA（核様体）', '核膜に包まれず、細胞質の中にある。'], rib: ['リボソーム', 'タンパク質を合成する。原核細胞にも真核細胞にもある。'], fla: ['べん毛', '回転して細菌を泳がせる。'],
};
const SIZE = [['ウイルス', 1e-7], ['大腸菌', 3e-6], ['ミトコンドリア', 2e-6], ['葉緑体', 5e-6], ['ヒトの赤血球', 7.5e-6], ['ヒトの口の細胞', 6e-5], ['ゾウリムシ', 2e-4], ['ヒトの卵', 1.4e-4], ['タマネギの表皮細胞', 3e-4]];
const state = { cell: 'animal', sel: null, z: -4.3 };
const lesson = { answer: 'show', lock: false };
const cv = $('plane'), ctx = cv.getContext('2d');
let hits = [];
function blob(x, y, rx, ry, fill, stroke, lw = 2) { ctx.fillStyle = fill; ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); ctx.stroke(); }
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, cx = W / 2, cy = H / 2; ctx.clearRect(0, 0, W, H); hits = [];
  const add = (key, x, y, rr) => hits.push([key, x, y, rr]);
  if (state.cell === 'size') {
    const span = 10 ** state.z, pxPerM = (W - 40) / span; ctx.fillStyle = '#1f2933'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'left';
    const vis = SIZE.filter(([, s]) => s * pxPerM > 2 && s * pxPerM < W * 3).sort((a, b) => a[1] - b[1]);
    let x = 20; vis.forEach(([n, s], i) => { const d = s * pxPerM; if (x + Math.min(d, W) > W && i) return; ctx.fillStyle = `hsla(${i * 40},60%,55%,0.35)`; ctx.strokeStyle = `hsl(${i * 40},50%,40%)`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x + d / 2, cy, d / 2, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#1f2933'; ctx.textAlign = 'center'; ctx.fillText(n, x + Math.min(d, W) / 2, cy + Math.min(d / 2, H * 0.4) + 16 + (i % 2) * 14); x += d + 14; });
    const bar = span / 5, bl = bar * pxPerM; ctx.fillStyle = '#1f2933'; ctx.fillRect(20, H - 24, bl, 4); ctx.textAlign = 'left'; ctx.fillText(bar >= 1e-3 ? `${fmt(bar * 1e3, 2)} mm` : bar >= 1e-6 ? `${fmt(bar * 1e6, 2)} µm` : `${fmt(bar * 1e9, 0)} nm`, 24 + bl, H - 18);
    return;
  }
  if (state.cell === 'bact') {
    const rx = W * 0.3, ry = H * 0.18; ctx.strokeStyle = '#8a6b4a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx + rx, cy); for (let k = 0; k < 40; k++) ctx.lineTo(cx + rx + 12 + k * 4, cy + Math.sin(k * 0.6) * 8); ctx.stroke(); add('fla', cx + rx + 50, cy, 26);
    blob(cx, cy, rx + 8, ry + 8, '#efe3cf', '#8a6b4a', 4); add('wall', cx, cy - ry - 8, 10); blob(cx, cy, rx, ry, '#f8f4ea', '#c8a640'); add('mem', cx, cy + ry, 8); add('cyto', cx - rx * 0.6, cy, 18);
    ctx.strokeStyle = '#d0402b'; ctx.lineWidth = 2; ctx.beginPath(); for (let k = 0; k <= 60; k++) { const a = k / 60 * Math.PI * 4; ctx.lineTo(cx + Math.cos(a) * 40 + Math.sin(a * 3) * 10, cy + Math.sin(a) * 20); } ctx.stroke(); add('dna', cx, cy, 34);
    ctx.fillStyle = '#5b6672'; for (let k = 0; k < 20; k++) { ctx.beginPath(); ctx.arc(cx - rx * 0.8 + ((k * 37) % (rx * 1.6)), cy - ry * 0.7 + ((k * 23) % (ry * 1.4)), 2, 0, 7); ctx.fill(); } add('rib', cx + rx * 0.6, cy + ry * 0.4, 14);
  } else {
    const plant = state.cell === 'plant', rx = W * 0.36, ry = H * 0.4;
    if (plant) { ctx.fillStyle = '#d8eac8'; ctx.strokeStyle = '#4a7a2a'; ctx.lineWidth = 6; ctx.fillRect(cx - rx - 6, cy - ry - 6, 2 * rx + 12, 2 * ry + 12); ctx.strokeRect(cx - rx - 6, cy - ry - 6, 2 * rx + 12, 2 * ry + 12); add('wall', cx - rx - 6, cy, 10); ctx.fillStyle = '#f6fbef'; ctx.strokeStyle = '#7ab04a'; ctx.lineWidth = 2; ctx.fillRect(cx - rx, cy - ry, 2 * rx, 2 * ry); ctx.strokeRect(cx - rx, cy - ry, 2 * rx, 2 * ry); add('mem', cx + rx, cy - ry * 0.5, 8); blob(cx + rx * 0.15, cy + ry * 0.1, rx * 0.55, ry * 0.6, 'rgba(160,200,240,0.4)', '#7aa8d8'); add('vac', cx + rx * 0.15, cy + ry * 0.1, rx * 0.4); for (const [x, y] of [[-0.75, -0.6], [-0.7, 0.55], [0.75, -0.6], [0.6, 0.75], [-0.2, -0.78]]) { blob(cx + rx * x, cy + ry * y, 20, 11, '#5aa040', '#2f6a20'); add('chl', cx + rx * x, cy + ry * y, 18); } }
    else { blob(cx, cy, rx, ry, '#fdf1e8', '#d08a5a'); add('mem', cx + rx, cy, 10); }
    add('cyto', cx - rx * 0.3, cy + ry * 0.6, 18);
    const nx = plant ? cx - rx * 0.5 : cx - rx * 0.1, ny = plant ? cy - ry * 0.05 : cy; blob(nx, ny, 46, 40, '#e8d8f0', '#9a4ab0', 3); ctx.fillStyle = '#9a4ab0'; ctx.beginPath(); ctx.arc(nx + 6, ny - 4, 10, 0, 7); ctx.fill(); add('nuc', nx, ny, 40);
    for (const [x, y] of plant ? [[0.6, -0.15], [-0.5, 0.45]] : [[0.5, -0.4], [0.55, 0.35], [-0.6, 0.45], [-0.55, -0.5]]) { const mx = cx + rx * x, my = cy + ry * y; blob(mx, my, 24, 12, '#f2b49a', '#c0583a'); ctx.strokeStyle = '#c0583a'; ctx.lineWidth = 1; ctx.beginPath(); for (let k = -18; k <= 18; k += 6) { ctx.moveTo(mx + k, my - 8); ctx.lineTo(mx + k + 3, my + 8); } ctx.stroke(); add('mito', mx, my, 22); }
  }
  hits.forEach(([key, x, y, rr]) => { if (state.sel === key) { ctx.strokeStyle = COLORS.warm; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, Math.max(rr, 12), 0, 7); ctx.stroke(); } if (!hidden) { ctx.fillStyle = '#1f2933'; ctx.font = `700 11px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.strokeText(PART[key][0], x, y - Math.max(rr, 12) - 4); ctx.fillText(PART[key][0], x, y - Math.max(rr, 12) - 4); } });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show';
  document.querySelectorAll('#cellSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.c === state.cell); b.disabled = lesson.lock && b.dataset.c !== state.cell; });
  $('zRow').hidden = state.cell !== 'size'; $('hint').hidden = state.cell === 'size'; $('zR').value = state.z; const span = 10 ** state.z; $('zV').textContent = span >= 1e-3 ? `${fmt(span * 1e3, 2)} mm` : span >= 1e-6 ? `${fmt(span * 1e6, 1)} µm` : `${fmt(span * 1e9, 0)} nm`;
  if (state.cell === 'size') { $('calc').innerHTML = `画面の幅 ＝ ${$('zV').textContent}<br>1 µm（マイクロメートル）＝ 1/1000 mm、1 nm ＝ 1/1000 µm<br>光学顕微鏡で見えるのは約 0.2 µm まで。それより小さいものは電子顕微鏡で見る。`; }
  else { const p = state.sel ? PART[state.sel] : null; $('calc').innerHTML = p ? `名前：<b></b><br>はたらき：${p[1]}` : '部分を押してください。'; if (p) hideable($('calc').querySelector('b'), p[0], hidden); }
  redraw();
}
document.querySelectorAll('#cellSeg button').forEach((b) => b.addEventListener('click', () => { state.cell = b.dataset.c; state.sel = null; update(); }));
$('zR').addEventListener('input', (e) => { state.z = Number(e.target.value); update(); });
cv.addEventListener('click', (e) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = null, bd = Infinity; hits.forEach(([k, hx, hy, rr]) => { const d = Math.hypot(hx - x, hy - y); if (d < Math.max(rr, 14) && d < bd) { bd = d; best = k; } }); if (best) { state.sel = best; update(); } });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('cell-structure', (v, { entered }) => {
  if (entered) { if (['animal', 'plant', 'bact', 'size'].includes(v.cell)) state.cell = v.cell; state.sel = null; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
