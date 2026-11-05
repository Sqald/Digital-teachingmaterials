'use strict';

/*
 * レイアウトの 4 原則（情報Ⅰ (2)）
 * 文字のかたまりをドラッグして動かし、整列（左端のそろい）・近接（見出しと本文のきょり）・反復（色）・対比（題名の大きさ）を計算して判定する。
 */
const { $, canvas, seg, range, num } = window.Kit;
const { redrawer, COLORS, FONT } = window.Plot;
const W0 = 600, H0 = 460;
const BAD = { title: [150, 30], date: [340, 400], place: [60, 310], h1: [320, 110], b1: [40, 210], h2: [80, 160], b2: [300, 240], h3: [420, 310], b3: [90, 390] };
const GOOD = { title: [40, 30], date: [40, 105], place: [40, 130], h1: [40, 185], b1: [40, 210], h2: [40, 270], b2: [40, 295], h3: [40, 355], b3: [40, 380] };
const TEXT = { title: '文化祭 2026', date: '11 月 3 日（火）9:30〜15:30', place: '会場：第一高校（駅から歩いて 5 分）', h1: 'ステージ', b1: '吹奏楽・ダンス・軽音ライブ', h2: '展示', b2: '科学実験・写真・美術部の作品', h3: '食べ物', b3: 'クレープ・焼きそば・たこ焼き' };
const PAIR = [['h1', 'b1'], ['h2', 'b2'], ['h3', 'b3']];
const MIX = { h1: '#d0402b', h2: '#23885b', h3: '#8a4fd1' };
const state = { pos: JSON.parse(JSON.stringify(BAD)), size: 24, rep: 'same', grid: false, snap: false };
const cv = $('cv');
let drag = null, ctxM = null;
const fontOf = (k) => (k === 'title' ? `800 ${state.size}px ${FONT}` : k[0] === 'h' ? `700 17px ${FONT}` : `14px ${FONT}`);
const colorOf = (k) => (k === 'title' ? COLORS.ink : k[0] === 'h' ? (state.rep === 'same' ? COLORS.main : MIX[k]) : '#3a4550');
function boxOf(k) { ctxM = ctxM || cv.getContext('2d'); ctxM.save(); ctxM.setTransform(1, 0, 0, 1, 0, 0); ctxM.font = fontOf(k); const w = ctxM.measureText(TEXT[k]).width; ctxM.restore(); const h = k === 'title' ? state.size * 1.2 : k[0] === 'h' ? 22 : 19, [x, y] = state.pos[k]; return { x, y, w, h }; }
function scale() { const r = cv.getBoundingClientRect(), k = Math.min(r.width / W0, r.height / H0); return { k, ox: (r.width - W0 * k) / 2, oy: (r.height - H0 * k) / 2, r }; }
function draw() {
  const { ctx, W, H } = canvas(cv), { k, ox, oy } = scale();
  ctx.save(); ctx.translate(ox, oy); ctx.scale(k, k);
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W0, H0); ctx.strokeStyle = '#c9ced4'; ctx.strokeRect(0, 0, W0, H0);
  if (state.grid) { ctx.strokeStyle = '#f0a58a'; ctx.setLineDash([4, 4]); const xs = new Set(Object.keys(TEXT).map((t) => Math.round(state.pos[t][0]))); for (const x of xs) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H0); ctx.stroke(); } ctx.setLineDash([]); }
  for (const key of Object.keys(TEXT)) { const b = boxOf(key); ctx.font = fontOf(key); ctx.fillStyle = colorOf(key); ctx.textBaseline = 'top'; ctx.textAlign = 'left'; ctx.fillText(TEXT[key], b.x, b.y); if (drag && drag.k === key) { ctx.strokeStyle = COLORS.warm; ctx.strokeRect(b.x - 3, b.y - 3, b.w + 6, b.h + 6); } }
  ctx.restore();
}
const redraw = redrawer(draw);
function judge() {
  const keys = Object.keys(TEXT), xs = keys.map((t) => Math.round(state.pos[t][0]));
  const edges = [...new Set(xs)]; let groups = 0; const used = new Set(); for (const x of xs) { if (used.has(x)) continue; const near = xs.filter((v) => Math.abs(v - x) <= 6); near.forEach((v) => used.add(v)); groups++; }
  const align = Math.max(0, Math.min(1, (keys.length - groups) / (keys.length - 2)));
  const dist = PAIR.map(([a, b]) => { const A = boxOf(a), B = boxOf(b); return Math.hypot(A.x - B.x, A.y + A.h - B.y); });
  const between = []; PAIR.forEach(([a], i) => PAIR.forEach(([, b], j) => { if (i !== j) { const A = boxOf(a), B = boxOf(b); between.push(Math.hypot(A.x - B.x, A.y - B.y)); } }));
  const maxIn = Math.max(...dist), minOut = Math.min(...between), near = maxIn < 22 ? 1 : maxIn < minOut * 0.6 ? 0.7 : Math.max(0, 1 - maxIn / 150);
  const rep = state.rep === 'same' ? 1 : 0, contrast = Math.max(0, Math.min(1, (state.size - 17) / 19));
  return { align, near, rep, contrast, groups, maxIn };
}
function update() {
  const j = judge();
  $('tsR').value = state.size; $('tsV').textContent = `${state.size}px`;
  $('gridBtn').setAttribute('aria-pressed', String(state.grid));
  const rows = [['近接', j.near, `見出しと本文の一番大きな離れ ${Math.round(j.maxIn)}px`], ['整列', j.align, `左端の種類 ${j.groups} 通り（少ないほどよい）`], ['反復', j.rep, state.rep === 'same' ? '見出しの色がそろっている' : '同じ役割なのに色がちがう'], ['対比', j.contrast, `題名 ${state.size}px と 見出し 17px の差`]];
  $('checks').innerHTML = rows.map(([n, v, d]) => `<div><span class="pill ${v > 0.75 ? 'ok' : v > 0.4 ? '' : 'warn'}">${n} ${Math.round(v * 100)}</span> <span class="note">${d}</span></div>`).join('');
  const total = Math.round(((j.near + j.align + j.rep + j.contrast) / 4) * 100);
  $('total').textContent = `${total} 点`; $('total').className = `v ${total >= 80 ? 'good' : total < 50 ? 'bad' : ''}`;
  redraw();
}
const toP = (e) => { const { k, ox, oy, r } = scale(); return [(e.clientX - r.left - ox) / k, (e.clientY - r.top - oy) / k]; };
cv.addEventListener('pointerdown', (e) => { const [x, y] = toP(e); for (const key of Object.keys(TEXT).reverse()) { const b = boxOf(key); if (x >= b.x - 4 && x <= b.x + b.w + 4 && y >= b.y - 4 && y <= b.y + b.h + 4) { drag = { k: key, dx: x - b.x, dy: y - b.y }; cv.setPointerCapture?.(e.pointerId); redraw(); return; } } });
cv.addEventListener('pointermove', (e) => { if (!drag) return; const [x, y] = toP(e); let nx = x - drag.dx, ny = y - drag.dy; if (state.snap) { for (const t of Object.keys(TEXT)) if (t !== drag.k && Math.abs(state.pos[t][0] - nx) < 10) nx = state.pos[t][0]; } state.pos[drag.k] = [Math.max(0, Math.min(W0 - 20, nx)), Math.max(0, Math.min(H0 - 20, ny))]; update(); });
window.addEventListener('pointerup', () => { if (drag) { drag = null; update(); } });
$('badBtn').addEventListener('click', () => { state.pos = JSON.parse(JSON.stringify(BAD)); state.size = 24; state.rep = 'mix'; setRep('mix'); update(); });
$('goodBtn').addEventListener('click', () => { state.pos = JSON.parse(JSON.stringify(GOOD)); state.size = 48; state.rep = 'same'; setRep('same'); update(); });
$('gridBtn').addEventListener('click', () => { state.grid = !state.grid; update(); });
$('snapChk').addEventListener('change', (e) => { state.snap = e.target.checked; });
const setRep = seg('repSeg', (v) => { state.rep = v; update(); });
range('tsR', (v) => { state.size = Math.round(v); update(); });
new ResizeObserver(redraw).observe(cv);
update();
window.Steps.init('layout-design', (v, { entered }) => {
  if (entered) {
    if (v.pic === 'bad') { state.pos = JSON.parse(JSON.stringify(BAD)); state.size = 24; state.rep = 'mix'; setRep('mix'); }
    if (v.pic === 'good') { state.pos = JSON.parse(JSON.stringify(GOOD)); state.size = 48; state.rep = 'same'; setRep('same'); }
    if (num(v.size)) state.size = num(v.size);
    state.grid = !!v.grid;
  }
  update();
});
