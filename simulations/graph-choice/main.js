'use strict';

/*
 * 目的に合ったグラフと誤解をまねくグラフ（情報Ⅰ (2)(4)）
 * 1 つのデータを棒・折れ線・円・帯・散布図でかく。軸の始まりを 0 からずらしたときの「見かけの倍率」を計算して出す。
 */
const { $, canvas, seg, range, num, esc } = window.Kit;
const { redrawer, COLORS, FONT, fmt, niceStep } = window.Plot;
const DS = {
  time: { csv: '4月,120\n5月,135\n6月,128\n7月,160\n8月,210\n9月,175\n10月,180\n11月,190', best: 'line', why: '時間とともにどう変わるかを見るには折れ線グラフが合う。', y: '人' },
  cat: { csv: '1組,72\n2組,74\n3組,71\n4組,75', best: 'bar', why: '量の大小をくらべるには棒グラフが合う（軸は 0 から）。', y: '点' },
  part: { csv: '徒歩,35\n自転車,28\n電車,22\nバス,10\nその他,5', best: 'pie', why: '全体に対する内訳は円グラフや帯グラフが合う。', y: '%' },
  pair: { csv: '1,48\n2,55\n2.5,50\n3,60\n4,62\n4.5,70\n5,68\n6,76\n7,74\n8,85', best: 'scatter', why: '2 つの量の関係を見るには散布図が合う。', y: '点', x: '時間' },
};
const QUIZ = [
  ['1 年間の気温の変わり方を見せたい', 'line'], ['クラスごとの図書の貸出数をくらべたい', 'bar'], ['お小づかいの使いみちの割合を見せたい', 'pie'], ['身長と体重に関係があるか調べたい', 'scatter'], ['この 10 年で、年代ごとの人口の割合がどう変わったかをくらべたい', 'band'],
];
const TYPE = { bar: '棒', line: '折れ線', pie: '円', band: '帯', scatter: '散布図' };
const PAL = ['#1f7ad1', '#e2703a', '#23885b', '#8a4fd1', '#c58a00', '#d0402b', '#3aa6a6', '#9aa5b1'];
const state = { ds: 'time', type: 'bar', start: 0, stretch: 100, pie3d: false, rows: [], q: 0, score: 0 };
const lesson = { quiz: true };
const cv = $('cv');
const parse = (txt) => txt.split(/\r?\n/).map((l) => l.split(',')).filter((p) => p.length >= 2 && p[1].trim() !== '' && Number.isFinite(Number(p[1]))).map((p) => [p[0].trim(), Number(p[1])]);
function axisInfo() {
  const v = state.rows.map((r) => r[1]), mx = Math.max(...v, 0), mn = Math.min(...v, 0 + Infinity);
  const start = (mn * state.start) / 100;
  return { mx: mx * 1.08 || 1, mn, start, v };
}
function draw() {
  const { ctx, W, H } = canvas(cv), rows = state.rows, t = state.type;
  if (!rows.length) { ctx.fillStyle = COLORS.soft; ctx.fillText('データがありません', 20, 30); return; }
  const h = H * (state.stretch / 100), oy = H - h, L = 48, R = 16, T = oy + 18, B = H - 30, { mx, start } = axisInfo();
  const total = rows.reduce((a, r) => a + Math.max(0, r[1]), 0);
  if (t === 'pie') {
    const cx = W / 2 - 60, cy = H / 2 + (state.pie3d ? 6 : 0), r = Math.min(W * 0.28, H * 0.42), ky = state.pie3d ? 0.5 : 1;
    let a = -Math.PI / 2 + (state.pie3d ? 0.6 : 0);
    const slices = rows.map((row, i) => { const b = a + (Math.max(0, row[1]) / total) * Math.PI * 2, s = { a, b, i, row }; a = b; return s; });
    if (state.pie3d) { for (let d = 26; d > 0; d -= 2) slices.forEach((s) => { ctx.fillStyle = PAL[s.i % 8]; ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.ellipse(cx, cy + d, r, r * ky, 0, s.a, s.b); ctx.lineTo(cx, cy + d); ctx.fill(); ctx.globalAlpha = 1; }); }
    slices.forEach((s) => { ctx.fillStyle = PAL[s.i % 8]; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.ellipse(cx, cy, r, r * ky, 0, s.a, s.b); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.stroke(); });
    ctx.font = `13px ${FONT}`; ctx.textAlign = 'left'; slices.forEach((s, i) => { ctx.fillStyle = PAL[s.i % 8]; ctx.fillRect(W - 170, 26 + i * 22, 12, 12); ctx.fillStyle = COLORS.ink; ctx.fillText(`${s.row[0]} ${fmt((s.row[1] / total) * 100, 1)}%`, W - 152, 37 + i * 22); });
    return;
  }
  if (t === 'band') {
    let x = 30; const w = W - 60, y0 = H / 2 - 40, bh = 80; ctx.font = `12px ${FONT}`; ctx.textAlign = 'center';
    rows.forEach((r, i) => { const dx = (Math.max(0, r[1]) / total) * w; ctx.fillStyle = PAL[i % 8]; ctx.fillRect(x, y0, dx, bh); ctx.strokeStyle = '#fff'; ctx.strokeRect(x, y0, dx, bh); ctx.fillStyle = '#fff'; if (dx > 34) { ctx.fillText(r[0], x + dx / 2, y0 + bh / 2 - 4); ctx.fillText(`${fmt((r[1] / total) * 100, 1)}%`, x + dx / 2, y0 + bh / 2 + 12); } x += dx; });
    return;
  }
  const Y = (v) => B - ((v - start) / (mx - start || 1)) * (B - T);
  ctx.strokeStyle = COLORS.grid; ctx.fillStyle = COLORS.soft; ctx.font = `11px ${FONT}`; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  const st = niceStep(mx - start, 6); for (let v = Math.ceil(start / st) * st; v <= mx; v += st) { ctx.beginPath(); ctx.moveTo(L, Y(v)); ctx.lineTo(W - R, Y(v)); ctx.stroke(); ctx.fillText(fmt(v, 1), L - 6, Y(v)); }
  ctx.strokeStyle = COLORS.soft; ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, B); ctx.lineTo(W - R, B); ctx.stroke();
  if (start > 0) { ctx.fillStyle = COLORS.red; ctx.textAlign = 'left'; ctx.font = `700 12px ${FONT}`; ctx.fillText(`軸が ${fmt(start, 1)} から始まっている！`, L + 6, T - 8); }
  ctx.textBaseline = 'alphabetic'; ctx.font = `11px ${FONT}`;
  const n = rows.length, gw = (W - L - R) / n;
  if (t === 'bar') rows.forEach((r, i) => { ctx.fillStyle = COLORS.main; const y = Y(Math.max(r[1], start)); ctx.fillRect(L + i * gw + gw * 0.15, y, gw * 0.7, B - y); ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center'; ctx.fillText(r[0], L + i * gw + gw / 2, B + 14); });
  if (t === 'line') { ctx.strokeStyle = COLORS.main; ctx.lineWidth = 2.5; ctx.beginPath(); rows.forEach((r, i) => { const x = L + i * gw + gw / 2, y = Y(r[1]); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.stroke(); rows.forEach((r, i) => { ctx.fillStyle = COLORS.main; ctx.beginPath(); ctx.arc(L + i * gw + gw / 2, Y(r[1]), 4, 0, 7); ctx.fill(); ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center'; ctx.fillText(r[0], L + i * gw + gw / 2, B + 14); }); ctx.lineWidth = 1; }
  if (t === 'scatter') { const xs = rows.map((r, i) => (Number.isFinite(Number(r[0])) ? Number(r[0]) : i + 1)), xM = Math.max(...xs) * 1.08, X = (v) => L + (v / xM) * (W - L - R - 6); xs.forEach((x, i) => { ctx.fillStyle = COLORS.main; ctx.beginPath(); ctx.arc(X(x), Y(rows[i][1]), 5, 0, 7); ctx.fill(); }); ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center'; const sx = niceStep(xM, 6); for (let v = sx; v <= xM; v += sx) ctx.fillText(fmt(v, 1), X(v), B + 14); }
}
const redraw = redrawer(draw);
function renderQuiz() { const q = QUIZ[state.q % QUIZ.length]; $('quizQ').textContent = q[0]; const box = $('quizA'); box.innerHTML = ''; for (const [k, name] of Object.entries(TYPE)) { const b = document.createElement('button'); b.className = 'btn'; b.textContent = name; b.addEventListener('click', () => { const ok = k === q[1]; state.score += ok ? 1 : 0; box.querySelector('.result')?.remove(); const r = document.createElement('span'); r.className = `result ${ok ? 'ok' : 'ng'}`; r.textContent = ok ? '○ そのとおり！' : `△ ${TYPE[q[1]]}グラフが合う`; box.append(r); setTimeout(() => { state.q++; renderQuiz(); }, ok ? 800 : 1800); }); box.append(b); } }
function update() {
  $('dsSel').value = state.ds; $('startR').value = state.start; $('startV').textContent = `${Math.round(state.start)}%`;
  $('stR').value = state.stretch; $('stV').textContent = `${Math.round(state.stretch)}%`; $('pie3d').checked = state.pie3d;
  const d = DS[state.ds], ok = state.type === d.best || (state.ds === 'part' && state.type === 'band');
  $('fit').innerHTML = ok ? `<span class="pill ok">合っている</span> ${d.why}` : `<span class="pill warn">もっと合うグラフがある</span> ${d.why}`;
  const { mx, mn, start, v } = axisInfo(), a = Math.max(...v), b = Math.min(...v), trueR = b ? a / b : 0, look = b - start > 0 ? (a - start) / (b - start) : Infinity;
  $('calc').innerHTML = state.type === 'pie' || state.type === 'band' ? (state.pie3d && state.type === 'pie' ? '3D にすると、手前の部分が実際より大きく見える。' : '全体を 100% としたときの割合を見る。') : `最大 ${fmt(a, 1)} と最小 ${fmt(b, 1)} の本当の倍率 ＝ <b>${fmt(trueR, 2)}</b> 倍<br>棒の長さの見た目 ＝ (${fmt(a, 1)} − ${fmt(start, 1)}) ÷ (${fmt(b, 1)} − ${fmt(start, 1)}) ＝ <b style="color:${look / trueR > 1.2 ? '#b4471a' : ''}">${Number.isFinite(look) ? fmt(look, 2) : '∞'}</b> 倍`;
  if (document.activeElement !== $('csv')) $('csv').value = state.rows.map((r) => r.join(',')).join('\n');
  redraw();
}
function setDs(id) { state.ds = id; state.rows = parse(DS[id].csv); state.start = 0; state.stretch = 100; $('csvNote').textContent = id === 'pair' ? '左の列は勉強時間（x）、右の列は得点（y）' : '1 行に 1 つ、名前と値をカンマで分けて書く'; update(); }
$('dsSel').addEventListener('change', (e) => setDs(e.target.value));
const setType = seg('typeSeg', (v) => { state.type = v; update(); });
range('startR', (v) => { state.start = v; update(); });
range('stR', (v) => { state.stretch = v; update(); });
$('pie3d').addEventListener('change', (e) => { state.pie3d = e.target.checked; update(); });
$('csv').addEventListener('input', (e) => { state.rows = parse(e.target.value); update(); });
new ResizeObserver(redraw).observe(cv);
setDs('time'); renderQuiz();
window.Steps.init('graph-choice', (v, { entered }) => {
  if (entered) {
    if (v.ds) setDs(v.ds);
    if (v.type) { state.type = v.type; setType(v.type); }
    if (num(v.start) !== null) state.start = num(v.start);
    if (num(v.stretch) !== null) state.stretch = num(v.stretch);
    state.pie3d = !!v.pie3d;
  }
  update();
});
