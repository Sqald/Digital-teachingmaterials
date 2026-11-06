'use strict';

/*
 * 無線 LAN のチャネルと干渉（基本情報 ネットワーク）。重なりの度合いと距離から干渉の量を求める単純なモデルで速さを計算する。
 * 速さ ＝ 最大 ÷ (1 ＋ 干渉の合計)。干渉 ＝ チャネルの重なり × 距離の近さ。
 */
const { $, canvas, seg, range, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const MAX = 100, COL = ['#1f7ad1', '#e2703a', '#23885b', '#7a4bb0', '#c2317a', '#5b6672', '#b58900', '#0f8b8d'];
const START = [[0.2, 0.3], [0.5, 0.25], [0.8, 0.35], [0.3, 0.75], [0.7, 0.72]];
const state = { band: '24', ap: [], sel: 0, range: 35, drag: null };
const lesson = { answer: 'show' };
const cv = $('cv'), sp = $('sp');
const reset = () => { state.ap = START.map(([x, y]) => ({ x, y, ch: 1 })); state.sel = 0; };
const overlap = (a, b) => { if (state.band === '5') return a === b ? 1 : 0; return Math.max(0, 1 - Math.abs(a - b) / 5); };
const near = (A, B) => { const dx = (A.x - B.x) * 160, dy = (A.y - B.y) * 90; return Math.max(0, 1 - Math.hypot(dx, dy) / (state.range * 2)); };
function rates() { return state.ap.map((A, i) => { let c = 0; state.ap.forEach((B, j) => { if (i !== j) c += overlap(A.ch, B.ch) * near(A, B); }); return { c, r: MAX / (1 + c) }; }); }
function auto() { const set = state.band === '5' ? [36, 40, 44, 48, 52, 56, 60, 64] : [1, 6, 11]; state.ap.forEach((a) => { a.ch = set[0]; }); state.ap.forEach((a, i) => { let best = set[0], bv = Infinity; set.forEach((c) => { let v = 0; state.ap.forEach((b, j) => { if (j < i && b.ch === c) v += near(a, b); }); if (v < bv - 1e-9) { bv = v; best = c; } }); a.ch = best; }); }
function draw() {
  const { ctx, W, H } = canvas(cv); ctx.fillStyle = '#fbfaf6'; ctx.fillRect(0, 0, W, H); ctx.strokeStyle = '#c9cfd6'; ctx.lineWidth = 2; ctx.strokeRect(2, 2, W - 4, H - 4); ctx.lineWidth = 1;
  const R = rates(), pr = (state.range / 160) * W;
  state.ap.forEach((a, i) => { const x = a.x * W, y = a.y * H, c = COL[i % 8]; ctx.fillStyle = `${c}22`; ctx.strokeStyle = `${c}88`; ctx.beginPath(); ctx.arc(x, y, pr, 0, 7); ctx.fill(); ctx.stroke(); });
  state.ap.forEach((a, i) => { const x = a.x * W, y = a.y * H, c = COL[i % 8]; ctx.fillStyle = '#fff'; ctx.strokeStyle = c; ctx.lineWidth = i === state.sel ? 4 : 2; ctx.beginPath(); ctx.roundRect(x - 26, y - 17, 52, 34, 6); ctx.fill(); ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = COLORS.ink; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(`CH ${a.ch}`, x, y - 6); ctx.font = '11px sans-serif'; ctx.fillStyle = lesson.answer === 'show' ? (R[i].r > 80 ? '#23885b' : R[i].r > 50 ? '#b58900' : '#b4471a') : '#5b6672'; ctx.fillText(lesson.answer === 'show' ? `${R[i].r.toFixed(0)} Mbps` : '？', x, y + 8); });
}
function drawSp() {
  const { ctx, W, H } = canvas(sp), is5 = state.band === '5', lo = is5 ? 32 : -1, hi = is5 ? 68 : 15, X = (c) => 12 + ((c - lo) / (hi - lo)) * (W - 24), y0 = H - 18;
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(8, y0); ctx.lineTo(W - 8, y0); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  const ticks = is5 ? [36, 40, 44, 48, 52, 56, 60, 64] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]; ticks.forEach((c) => ctx.fillText(c, X(c), y0 + 3));
  const hw = is5 ? 2 : 2.5;
  state.ap.forEach((a, i) => { const c = COL[i % 8]; ctx.strokeStyle = c; ctx.fillStyle = `${c}22`; ctx.lineWidth = i === state.sel ? 3 : 1.6; ctx.beginPath(); ctx.moveTo(X(a.ch - hw), y0); ctx.quadraticCurveTo(X(a.ch), y0 - (H - 24) * 2, X(a.ch + hw), y0); ctx.fill(); ctx.stroke(); ctx.lineWidth = 1; });
}
const redraw = redrawer(() => { draw(); drawSp(); });
function update() {
  const s = state.ap[state.sel], is5 = state.band === '5', R = rates(), hide = lesson.answer !== 'show', sum = R.reduce((a, b) => a + b.r, 0), min = Math.min(...R.map((x) => x.r));
  $('selT').textContent = s ? `選んでいる機器：${state.sel + 1} 番` : '機器を押して選ぼう';
  const cr = $('chR'); cr.min = is5 ? 36 : 1; cr.max = is5 ? 64 : 13; cr.setAttribute('data-snap', is5 ? '36,40,44,48,52,56,60,64' : '1,6,11');
  if (s) { cr.value = s.ch; $('chV').textContent = `CH ${s.ch}`; } cr.disabled = !s;
  $('rangeR').value = state.range; $('rangeV').textContent = `${Math.round(state.range)} m`;
  $('sSum').textContent = hide ? '？' : `${sum.toFixed(0)} Mbps`; $('sMin').textContent = hide ? '？' : `${min.toFixed(0)} Mbps`;
  $('tb').innerHTML = `<tr><th>機器</th><th class="num">干渉</th><th class="num">速さ</th></tr>${R.map((r, i) => `<tr class="${i === state.sel ? 'on' : ''}"><td>${i + 1} 番（CH ${state.ap[i].ch}）</td><td class="num">${hide ? '？' : r.c.toFixed(2)}</td><td class="num">${hide ? '？' : `${r.r.toFixed(1)} Mbps`}</td></tr>`).join('')}`;
  const r = s && R[state.sel]; $('calc').innerHTML = !s ? '' : hide ? '速さの計算は隠している' : `${state.sel + 1} 番の速さ ＝ ${MAX} ÷ (1 ＋ ${r.c.toFixed(2)}) ＝ <b>${r.r.toFixed(1)} Mbps</b><br><span class="note">干渉 ＝ チャネルの重なり × 距離の近さ の合計</span>`;
  $('msg').innerHTML = hide ? 'チャネルを変えて、機器をドラッグして、一番速い置き方を探そう。' : min > 90 ? '<span class="pill ok">干渉がほとんどない</span> すばらしい設計！' : `一番遅い機器は ${min.toFixed(0)} Mbps。チャネルを 5 つ以上離すか、機器を離そう。`;
  $('delBtn').disabled = !s || state.ap.length <= 1; $('addBtn').disabled = state.ap.length >= 8;
  redraw();
}
const setBand = seg('bandSeg', (v) => { state.band = v; state.ap.forEach((a) => { a.ch = v === '5' ? 36 : 1; }); update(); });
range('chR', (v) => { if (state.ap[state.sel]) state.ap[state.sel].ch = state.band === '5' ? 36 + Math.round((v - 36) / 4) * 4 : Math.round(v); update(); });
range('rangeR', (v) => { state.range = v; update(); });
$('sameBtn').addEventListener('click', () => { const c = state.band === '5' ? 36 : 1; state.ap.forEach((a) => { a.ch = c; }); update(); });
$('autoBtn').addEventListener('click', () => { auto(); update(); });
$('addBtn').addEventListener('click', () => { state.ap.push({ x: 0.5, y: 0.5, ch: state.band === '5' ? 36 : 1 }); state.sel = state.ap.length - 1; update(); });
$('delBtn').addEventListener('click', () => { state.ap.splice(state.sel, 1); state.sel = 0; update(); });
cv.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; const i = state.ap.findIndex((a) => Math.abs(a.x * r.width - x) < 28 && Math.abs(a.y * r.height - y) < 20); if (i >= 0) { state.sel = i; if (!lesson.moveLock) { state.drag = i; cv.setPointerCapture?.(e.pointerId); } update(); } });
cv.addEventListener('pointermove', (e) => { if (state.drag === null) return; const r = cv.getBoundingClientRect(), a = state.ap[state.drag]; a.x = Math.max(0.08, Math.min(0.92, (e.clientX - r.left) / r.width)); a.y = Math.max(0.1, Math.min(0.9, (e.clientY - r.top) / r.height)); update(); });
window.addEventListener('pointerup', () => { state.drag = null; });
new ResizeObserver(redraw).observe(cv);
reset(); update();
window.Steps.init('wifi-channel', (v, { entered }) => {
  lesson.answer = v.answer; lesson.moveLock = v.moveLock;
  if (entered) { if (v.band) { state.band = v.band; setBand(v.band); } reset(); state.ap.forEach((a) => { a.ch = state.band === '5' ? 36 : 1; }); if (num(v.range) !== null) state.range = num(v.range); if (v.start === 'auto') auto(); }
  update();
});
