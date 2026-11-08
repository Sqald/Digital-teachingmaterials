'use strict';

/*
 * 家の Wi-Fi の電波マップ（通信）。受信の強さ ＝ 送信 15 dBm − 1 m での自由空間損失 − 35 log10(距離) − 通ったかべの損失、で本当に計算して色をぬる。かべは線分で、ルーターから各点への線分との交わりを数える。損失の値は目安。
 */
const { $, canvas, seg, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const WX = 12, WY = 10, HOUSE = 8;
const MAT = { concrete: ['コンクリート（外かべ）', 12, 18, '#5b6672'], wood: ['木・石こうボード', 5, 8, '#b08d62'], glass: ['ガラス', 2, 4, '#7fc4e8'], tile: ['タイル（風呂）', 10, 15, '#8e9fb0'], metal: ['金属（冷蔵庫）', 20, 25, '#3b4652'] };
const WALLS = [[0, 0, 12, 0, 'concrete'], [12, 0, 12, 8, 'concrete'], [12, 8, 0, 8, 'concrete'], [0, 8, 0, 0, 'concrete'], [0, 4, 2, 4, 'wood'], [3, 4, 6, 4, 'wood'], [7, 4, 9, 4, 'wood'], [9, 4, 12, 4, 'tile'], [5, 0, 5, 4, 'wood'], [9, 0, 9, 4, 'tile'], [7, 4, 7, 6, 'glass'], [11, 6.4, 11.8, 6.4, 'metal'], [11.8, 6.4, 11.8, 7.6, 'metal'], [11.8, 7.6, 11, 7.6, 'metal'], [11, 7.6, 11, 6.4, 'metal']];
const ROOMS = [['寝室', 2.5, 2], ['子ども部屋', 7, 2], ['風呂', 10.5, 2], ['リビング', 3.5, 6.2], ['台所', 9.5, 6.2], ['庭', 6, 9.2]];
const RPOS = { living: ['リビングのすみ', 0.6, 7.4], center: ['家の真ん中', 6.5, 4.4], tv: ['リビングのテレビの横', 3, 6], kitchen: ['台所（冷蔵庫の横）', 10.6, 7.2] };
const DPOS = { living: ['リビング', 5, 7], bed: ['寝室', 2, 1.5], kids: ['子ども部屋', 7, 2], bath: ['風呂', 10.5, 2], garden: ['庭', 6, 9.5] };
const state = { f: '2.4', r: [3, 6], d: [5, 7], ext: false, e: [7, 2] };
const lesson = { answer: 'show' };
const cv = $('cv');
const fspl1 = () => 20 * Math.log10(state.f === '5' ? 5200 : 2437) - 27.55;
function cross(ax, ay, bx, by, cx, cy, dx, dy) { const d = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx); if (Math.abs(d) < 1e-12) return false; const t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / d, u = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / d; return t > 0 && t < 1 && u >= 0 && u <= 1; }
function rssiFrom(src, x, y, detail) {
  const d = Math.max(0.5, Math.hypot(x - src[0], y - src[1])), k = state.f === '5' ? 2 : 1; let wl = 0; const hit = [];
  WALLS.forEach((w) => { if (cross(src[0], src[1], x, y, w[0], w[1], w[2], w[3])) { wl += MAT[w[4]][k]; hit.push(w[4]); } });
  const v = 15 - fspl1() - 35 * Math.log10(d) - wl;
  return detail ? { v, d, wl, hit } : v;
}
function rssi(x, y, detail) { const a = rssiFrom(state.r, x, y, detail); if (!state.ext) return detail ? { ...a, from: 'ルーター' } : a; const b = rssiFrom(state.e, x, y, detail); if (detail) return (b.v > a.v ? { ...b, from: '中継器' } : { ...a, from: 'ルーター' }); return Math.max(a, b); }
const LEVELS = [[-50, 'とても強い', 144, 866], [-60, '強い', 100, 400], [-67, 'ふつう（動画 OK）', 65, 200], [-75, '弱い', 20, 50], [-82, 'ぎりぎり', 6, 6]];
const level = (v) => LEVELS.find((l) => v >= l[0]) || [null, 'つながらない', 0, 0];
const color = (v) => { const t = Math.max(0, Math.min(1, (v + 90) / 60)); const h = 120 * t; return `hsl(${h},70%,${55 + 15 * (1 - t)}%)`; };
let view = null, drag = null;
function draw() {
  const { ctx, W, H } = canvas(cv), s = Math.min(W / WX, H / WY), ox = (W - WX * s) / 2, oy = (H - WY * s) / 2, X = (x) => ox + x * s, Y = (y) => oy + y * s; view = { s, ox, oy };
  const hide = lesson.answer !== 'show', g = 0.2;
  if (!hide) for (let x = 0; x < WX; x += g) for (let y = 0; y < WY; y += g) { ctx.fillStyle = color(rssi(x + g / 2, y + g / 2)); ctx.fillRect(X(x), Y(y), g * s + 0.6, g * s + 0.6); }
  else { ctx.fillStyle = '#f2f4f6'; ctx.fillRect(X(0), Y(0), WX * s, WY * s); }
  WALLS.forEach(([a, b, c, d, m]) => { ctx.strokeStyle = MAT[m][3]; ctx.lineWidth = m === 'concrete' ? 5 : m === 'metal' ? 4 : 3; ctx.beginPath(); ctx.moveTo(X(a), Y(b)); ctx.lineTo(X(c), Y(d)); ctx.stroke(); });
  ctx.lineWidth = 1; ctx.fillStyle = 'rgba(31,41,51,0.75)'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ROOMS.forEach(([n, x, y]) => ctx.fillText(n, X(x), Y(y)));
  ctx.fillText('冷蔵庫', X(11.4), Y(7.0) - 16);
  const ap = (p, label, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), 9, 0, 7); ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = 2; [14, 20].forEach((r) => { ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), r, -2.4, -0.7); ctx.stroke(); }); ctx.lineWidth = 1; ctx.fillStyle = COLORS.ink; ctx.font = '700 11px sans-serif'; ctx.fillText(label, X(p[0]), Y(p[1]) + 18); };
  ap(state.r, 'ルーター', '#1f7ad1'); if (state.ext) ap(state.e, '中継器', '#8e44ad');
  ctx.fillStyle = '#1f2933'; ctx.fillRect(X(state.d[0]) - 6, Y(state.d[1]) - 10, 12, 20); ctx.fillStyle = '#ffd34d'; ctx.fillRect(X(state.d[0]) - 4, Y(state.d[1]) - 8, 8, 13);
  const src = state.ext && rssiFrom(state.e, ...state.d) > rssiFrom(state.r, ...state.d) ? state.e : state.r;
  ctx.strokeStyle = 'rgba(31,41,51,0.6)'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(X(src[0]), Y(src[1])); ctx.lineTo(X(state.d[0]), Y(state.d[1])); ctx.stroke(); ctx.setLineDash([]);
  // 凡例
  const lx = X(0) + 4, ly = Y(WY) - 14; for (let i = 0; i < 120; i++) { ctx.fillStyle = color(-90 + i / 2); ctx.fillRect(lx + i, ly, 1, 8); } ctx.fillStyle = COLORS.ink; ctx.font = '10px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('−90', lx, ly - 7); ctx.textAlign = 'right'; ctx.fillText('−30 dBm', lx + 120, ly - 7);
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', R = rssi(...state.d, true), L = level(R.v), k = state.f === '5' ? 3 : 2;
  $('extC').checked = state.ext;
  $('sRssi').textContent = hide ? '？' : `${Math.round(R.v)} dBm`; $('sQ').textContent = hide ? '？' : L[1]; $('sRate').textContent = hide ? '？' : `${L[k]} Mbps`;
  $('sQ').className = `v ${hide ? '' : R.v >= -67 ? 'good' : 'bad'}`;
  const cnt = {}; R.hit.forEach((m) => { cnt[m] = (cnt[m] || 0) + 1; });
  $('calc').innerHTML = hide ? '予想してから開こう。' : `${R.from}からの距離 ${R.d.toFixed(2)} m<br>強さ ＝ 送信 15 − 1 m で弱まる分 ${fspl1().toFixed(1)} − 35 × log<sub>10</sub>(${R.d.toFixed(2)}) ${Object.entries(cnt).map(([m, n]) => `− ${MAT[m][0]} ${MAT[m][state.f === '5' ? 2 : 1]}${n > 1 ? ` × ${n}` : ''}`).join(' ')}<br>＝ 15 − ${fspl1().toFixed(1)} − ${(35 * Math.log10(R.d)).toFixed(1)} − ${R.wl} ＝ <b>${R.v.toFixed(1)} dBm</b>`;
  let good = 0, all = 0; for (let x = 0.1; x < WX; x += 0.2) for (let y = 0.1; y < HOUSE; y += 0.2) { all++; if (rssi(x, y) >= -67) good++; }
  $('cover').innerHTML = hide ? '' : `家の中で −67 dBm 以上（動画 OK）の広さ：<b>${Math.round((good / all) * 100)}%</b>`;
  $('mat').innerHTML = `<tr><th>材料</th><th class="num">2.4 GHz</th><th class="num">5 GHz</th></tr>${Object.values(MAT).map(([n, a, b]) => `<tr><td>${n}</td><td class="num">${a}</td><td class="num">${b}</td></tr>`).join('')}`;
  redraw();
}
const toW = (e) => { const r = cv.getBoundingClientRect(); return [Math.max(0.1, Math.min(WX - 0.1, (e.clientX - r.left - view.ox) / view.s)), Math.max(0.1, Math.min(WY - 0.1, (e.clientY - r.top - view.oy) / view.s))]; };
cv.addEventListener('pointerdown', (e) => { if (!view) return; const p = toW(e), dd = (q) => Math.hypot(q[0] - p[0], q[1] - p[1]); const c = [['r', dd(state.r)], ['d', dd(state.d)], ...(state.ext ? [['e', dd(state.e)]] : [])].sort((a, b) => a[1] - b[1])[0]; drag = c[1] < 1.2 ? c[0] : 'd'; state[drag] = p; cv.setPointerCapture?.(e.pointerId); render(); });
cv.addEventListener('pointermove', (e) => { if (!drag) return; state[drag] = toW(e); render(); });
['pointerup', 'pointercancel'].forEach((t) => cv.addEventListener(t, () => { drag = null; }));
cv.style.touchAction = 'none';
$('rSel').innerHTML = '<option value="">ルーターの場所…</option>' + Object.entries(RPOS).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('dSel').innerHTML = '<option value="">スマホの場所…</option>' + Object.entries(DPOS).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('rSel').addEventListener('change', (e) => { const p = RPOS[e.target.value]; if (p) { state.r = [p[1], p[2]]; render(); } });
$('dSel').addEventListener('change', (e) => { const p = DPOS[e.target.value]; if (p) { state.d = [p[1], p[2]]; render(); } });
const setF = seg('fSeg', (v) => { state.f = v; render(); });
$('extC').addEventListener('change', (e) => { state.ext = e.target.checked; render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('wifi-heatmap', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (v.router && RPOS[v.router]) { state.r = RPOS[v.router].slice(1); $('rSel').value = v.router; }
    if (v.dev && DPOS[v.dev]) { state.d = DPOS[v.dev].slice(1); $('dSel').value = v.dev; }
    if (v.f) { state.f = v.f; setF(v.f); }
    if (v.ext) state.ext = v.ext === 'on';
  }
  render();
});
