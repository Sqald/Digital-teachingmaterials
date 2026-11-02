'use strict';

/*
 * 豆電球に明かりをつける（小3 理科 電気の通り道）
 * 2 本の導線のはしを、乾電池の＋極・−極・どこにもつながない、から選ぶ。右の導線のとちゅうには物をはさめる。
 * 明かりがつくのは「一方が＋極、もう一方が−極」で、はさんだ物が電気を通すとき（回路が 1 つのわになるとき）だけ。
 */

const { hideable, COLORS, FONT, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const cv = $('scene');
const fit = () => { const c = cv.getContext('2d'), r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, r.width, r.height); return [c, r.width, r.height]; };

// [id, 名前, 電気を通すか, 何でできている, 色]
const ITEMS = [
  ['none', 'なし（そのままつなぐ）', true, '', ''],
  ['nail', '鉄のくぎ', true, '鉄', '#6b7682'],
  ['copper', '銅線', true, '銅', '#c47a3a'],
  ['foil', 'アルミはく', true, 'アルミニウム', '#d9dee3'],
  ['yen10', '10 円玉', true, '銅', '#c47a3a'],
  ['can', '空きかん（表面のまま）', false, '表面は塗料', '#d0402b'],
  ['canScraped', '空きかん（けずった所）', true, 'アルミニウム（けずって金属が出た）', '#c9d1d9'],
  ['paper', '紙', false, '紙', '#fffdf4'],
  ['ruler', 'プラスチックのじょうぎ', false, 'プラスチック', '#bfe3f2'],
  ['glass', 'ガラス', false, 'ガラス', '#e1f2f7'],
  ['wood', 'わりばし', false, '木', '#e3c48d'],
  ['rubber', '輪ゴム', false, 'ゴム', '#d9a35b'],
];
const item = (id) => ITEMS.find((x) => x[0] === id) || ITEMS[0];
const state = { left: 'minus', right: 'plus', item: 'none', flow: true, guess: null, phase: 0 };
const lesson = { answer: 'show', lock: false };
const hidden = () => lesson.answer !== 'show' && !state.guess;
const closedLoop = () => (state.left === 'plus' && state.right === 'minus') || (state.left === 'minus' && state.right === 'plus');
const lit = () => closedLoop() && item(state.item)[2];

let paths = null;
function draw() {
  const [c, W, H] = fit();
  c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H);
  const on = lit() && !hidden();
  // 乾電池（横向き、右が＋極）
  const bx = W * 0.5, by = H * 0.82, bw = W * 0.3, bh = H * 0.13;
  c.fillStyle = '#2f3b47'; c.fillRect(bx - bw / 2, by - bh / 2, bw * 0.75, bh); c.fillStyle = '#c9a227'; c.fillRect(bx - bw / 2 + bw * 0.75, by - bh / 2, bw * 0.25, bh);
  c.strokeStyle = COLORS.ink; c.lineWidth = 2; c.strokeRect(bx - bw / 2, by - bh / 2, bw, bh);
  c.fillStyle = '#8d99a6'; c.fillRect(bx + bw / 2, by - bh * 0.18, 10, bh * 0.36);
  c.fillStyle = '#fff'; c.font = `700 ${Math.round(bh * 0.5)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('−', bx - bw / 2 + 14, by); c.fillStyle = COLORS.ink; c.fillText('＋', bx + bw / 2 - 16, by);
  c.font = `12px ${FONT}`; c.fillStyle = COLORS.soft; c.fillText('乾電池', bx, by + bh / 2 + 12);
  const P = [bx + bw / 2 + 10, by], M = [bx - bw / 2, by];
  // 豆電球とソケット
  const sx = W * 0.5, sy = H * 0.3, r = H * 0.09;
  if (on) { const g = c.createRadialGradient(sx, sy - r * 0.4, 2, sx, sy - r * 0.4, r * 3); g.addColorStop(0, 'rgba(255,214,64,0.9)'); g.addColorStop(1, 'rgba(255,214,64,0)'); c.fillStyle = g; c.beginPath(); c.arc(sx, sy - r * 0.4, r * 3, 0, 7); c.fill(); }
  c.fillStyle = on ? '#fff3b0' : 'rgba(225,240,250,0.9)'; c.strokeStyle = COLORS.ink; c.lineWidth = 2; c.beginPath(); c.arc(sx, sy - r * 0.6, r, Math.PI * 0.8, Math.PI * 2.2); c.lineTo(sx + r * 0.5, sy + r * 0.3); c.lineTo(sx - r * 0.5, sy + r * 0.3); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = on ? '#e2703a' : '#5b6672'; c.lineWidth = 2; c.beginPath(); c.moveTo(sx - r * 0.3, sy + r * 0.2); c.lineTo(sx - r * 0.3, sy - r * 0.5); for (let i = 0; i <= 6; i++) c.lineTo(sx - r * 0.3 + (i * r * 0.6) / 6, sy - r * 0.5 + (i % 2 ? -r * 0.15 : 0)); c.lineTo(sx + r * 0.3, sy + r * 0.2); c.stroke();
  c.fillStyle = '#d9dee3'; c.fillRect(sx - r * 0.6, sy + r * 0.3, r * 1.2, r * 0.6); c.strokeStyle = COLORS.ink; c.lineWidth = 1.5; c.strokeRect(sx - r * 0.6, sy + r * 0.3, r * 1.2, r * 0.6);
  c.fillStyle = '#e8dcc0'; c.fillRect(sx - r * 1.1, sy + r * 0.9, r * 2.2, r * 0.45); c.strokeRect(sx - r * 1.1, sy + r * 0.9, r * 2.2, r * 0.45);
  c.fillStyle = COLORS.soft; c.font = `12px ${FONT}`; c.fillText('豆電球とソケット', sx, sy - r * 1.9);
  // 導線
  const Ls = [sx - r * 0.9, sy + r * 1.35], Rs = [sx + r * 0.9, sy + r * 1.35];
  const target = (v, side) => (v === 'plus' ? P : v === 'minus' ? M : side < 0 ? [W * 0.12, H * 0.62] : [W * 0.88, H * 0.62]);
  const lt = target(state.left, -1), rt = target(state.right, 1);
  const lPath = [Ls, [W * 0.18, sy + r * 2], [W * 0.18, H * 0.66], lt[0] === W * 0.12 ? lt : [lt[0] - (lt === P ? -14 : 14), H * 0.66], lt];
  const tx = W * 0.82, ty1 = H * 0.42, ty2 = H * 0.58;
  const rPath = [Rs, [tx, sy + r * 2], [tx, ty1], [tx, ty2], [tx, H * 0.66], rt[0] === W * 0.88 ? rt : [rt[0] + (rt === M ? -14 : 14), H * 0.66], rt];
  c.lineJoin = 'round'; c.lineCap = 'round';
  const wire = (pts, col) => { c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); };
  wire(lPath, '#c0392b'); wire(rPath.slice(0, 3), '#2471a3'); wire(rPath.slice(3), '#2471a3');
  // はさむ物（ty1 と ty2 のあいだ）
  const it = item(state.item);
  if (it[0] === 'none') wire([[tx, ty1], [tx, ty2]], '#2471a3');
  else { c.fillStyle = it[4]; c.strokeStyle = COLORS.ink; c.lineWidth = 1.5; c.fillRect(tx - 26, ty1 + 4, 52, ty2 - ty1 - 8); c.strokeRect(tx - 26, ty1 + 4, 52, ty2 - ty1 - 8); c.fillStyle = COLORS.ink; c.font = `700 11px ${FONT}`; c.textAlign = 'right'; c.fillText(it[1], tx - 32, (ty1 + ty2) / 2); c.textAlign = 'center'; }
  [[tx, ty1], [tx, ty2]].forEach(([x, y]) => { c.fillStyle = '#5b6672'; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); });
  [lt, rt].forEach((p) => { if (p !== P && p !== M) { c.fillStyle = '#c9a227'; c.beginPath(); c.arc(p[0], p[1], 5, 0, 7); c.fill(); } });
  // 電気の流れ（＋極 → 豆電球 → −極）
  paths = null;
  if (on && state.flow) {
    const toBulb = state.right === 'plus' ? rPath.slice().reverse() : lPath.slice().reverse();
    const fromBulb = state.right === 'plus' ? lPath : rPath;
    const loop = [...toBulb, ...fromBulb];
    const seg = []; let total = 0; for (let i = 1; i < loop.length; i++) { const l = Math.hypot(loop[i][0] - loop[i - 1][0], loop[i][1] - loop[i - 1][1]); seg.push(l); total += l; }
    c.fillStyle = '#f2b51d';
    for (let d = (state.phase * 40) % 24; d < total; d += 24) { let s = d, i = 0; while (i < seg.length && s > seg[i]) { s -= seg[i]; i++; } if (i >= seg.length) break; const a = loop[i], b = loop[i + 1], k = seg[i] ? s / seg[i] : 0; c.beginPath(); c.arc(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, 3.5, 0, 7); c.fill(); }
    paths = true;
  }
}
const redraw = redrawer(draw);
function update() {
  ['left', 'right'].forEach((k) => document.querySelectorAll(`#${k}Seg button`).forEach((b) => { b.classList.toggle('active', b.dataset.v === state[k]); b.disabled = lesson.lock && b.dataset.v !== state[k]; }));
  $('itemSel').value = state.item; $('itemSel').disabled = lesson.lock; $('flowChk').checked = state.flow;
  const key = lit() ? 'on' : 'off';
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === key ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === key ? 'ok' : 'ng') : ''}`;
  const it = item(state.item);
  let txt;
  if (state.left === 'free' || state.right === 'free') txt = 'はなれている導線があるので、わになっていない → つかない';
  else if (!closedLoop()) txt = '2 本とも同じ極につながっている。＋極から豆電球を通って−極にもどる道がない → つかない';
  else if (!it[2]) txt = `回路はできているが、とちゅうの${it[1]}（${it[3]}）が電気を通さない → つかない`;
  else txt = `＋極 → 豆電球 → −極 と 1 つのわ（回路）になっている${it[0] === 'none' ? '' : `。${it[1]}（${it[3]}）は電気を通す`} → つく`;
  $('calc').innerHTML = '<b></b>'; hideable($('calc').querySelector('b'), txt, hidden()); $('calc').querySelector('b').style.fontSize = '0.95rem';
  redraw();
}
ITEMS.forEach(([id, n]) => { const o = document.createElement('option'); o.value = id; o.textContent = n; $('itemSel').append(o); });
['left', 'right'].forEach((k) => document.querySelectorAll(`#${k}Seg button`).forEach((b) => b.addEventListener('click', () => { state[k] = b.dataset.v; state.guess = null; update(); })));
$('itemSel').addEventListener('change', (e) => { state.item = e.target.value; state.guess = null; update(); });
$('flowChk').addEventListener('change', (e) => { state.flow = e.target.checked; update(); });
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
let last = performance.now();
function tick(now) { state.phase += (now - last) / 1000; last = now; if (paths) redraw(); requestAnimationFrame(tick); }
requestAnimationFrame(tick);
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('bulb-circuit', (v, { entered }) => {
  if (entered) {
    if (['plus', 'minus', 'free'].includes(v.left)) state.left = v.left;
    if (['plus', 'minus', 'free'].includes(v.right)) state.right = v.right;
    if (v.item && ITEMS.some((x) => x[0] === v.item)) state.item = v.item;
    if (typeof v.flow === 'boolean') state.flow = v.flow;
    state.guess = null;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
