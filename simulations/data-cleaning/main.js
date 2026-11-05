'use strict';

/*
 * データクリーニング（情報Ⅰ (4)）。架空のアンケート結果の表を、ボタンか手で直す。平均・中央値・グラフをその場で計算する。
 */
const { $, canvas, chart, esc } = window.Kit;
const { redrawer, COLORS, fmt, FONT } = window.Plot;
const RAW = `あおい,165,吹奏楽部
けんた,１７２,サッカー部
さくら,158,吹奏楽
だいち,,情報部
はる,170,サッカー
みく,1600,吹奏楽部
ゆう,162,じょうほう部
りん,168,サッカー部
そうた,175,サッカー部
ひな,155 cm,吹奏楽部
あおい,165,吹奏楽部
たくみ,17.1,情報部
まお,160,美術部
れん,0,サッカー部
ゆい,,美術部`;
const ALIAS = { '吹奏楽': '吹奏楽部', 'サッカー': 'サッカー部', 'じょうほう部': '情報部', '情報': '情報部', '美術': '美術部' };
const state = { rows: [], ops: [] };
const parse = (s) => s.split(/\r?\n/).filter((l) => l.trim()).map((l) => { const p = l.split(','); return { name: (p[0] || '').trim(), h: (p[1] ?? '').trim(), club: (p[2] || '').trim() }; });
const num = (s) => (s !== '' && /^[0-9.]+$/.test(s) ? Number(s) : null);
const suspect = (r, i, rows) => ({ name: rows.findIndex((x) => x.name === r.name && x.h === r.h && x.club === r.club) !== i, h: (() => { const v = num(r.h); return r.h === '' || v === null || v < 100 || v > 220; })(), club: !!ALIAS[r.club] });
function stats() { const hs = state.rows.map((r) => num(r.h)).filter((v) => v !== null), n = hs.length, s = hs.slice().sort((a, b) => a - b); return { hs, mean: n ? hs.reduce((a, b) => a + b, 0) / n : 0, med: n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : 0 }; }
function drawCharts() {
  const { hs } = stats();
  { const { ctx, W, H } = canvas($('h1')), xm = Math.max(220, ...hs.map((v) => Math.min(v, 2000))), bins = 20, bw = xm / bins, c = new Array(bins).fill(0); hs.forEach((v) => { const b = Math.min(bins - 1, Math.floor(v / bw)); c[b]++; }); const q = chart(ctx, { x: 0, y: 0, w: W, h: H }, { x: [0, xm], y: [0, Math.max(...c, 3) * 1.1], yTicks: 1, xLabel: '身長の値', yLabel: '人', padL: 26, series: [] }); c.forEach((v, i) => { if (v) { ctx.fillStyle = COLORS.main; ctx.fillRect(q.X(i * bw) + 0.5, q.Y(v), Math.max(1, q.X(bw) - q.X(0) - 1), q.y0 - q.Y(v)); } }); }
  { const { ctx, W, H } = canvas($('h2')), m = new Map(); state.rows.forEach((r) => m.set(r.club || '（空）', (m.get(r.club || '（空）') || 0) + 1)); const ks = [...m.entries()].sort((a, b) => b[1] - a[1]), mx = Math.max(...ks.map((k) => k[1]), 1), rh = (H - 4) / Math.max(ks.length, 1); ctx.font = `11px ${FONT}`; ks.forEach(([k, v], i) => { const y = 2 + i * rh; ctx.fillStyle = ALIAS[k] ? COLORS.red : COLORS.second; ctx.fillRect(90, y + 1, ((W - 120) * v) / mx, rh - 3); ctx.fillStyle = COLORS.ink; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(k, 86, y + rh / 2); ctx.textAlign = 'left'; ctx.fillText(v, 94 + ((W - 120) * v) / mx, y + rh / 2); }); }
}
const redraw = redrawer(drawCharts);
function update() {
  let bad = 0;
  $('tbl').innerHTML = `<tr><th>名前</th><th>身長</th><th>部活</th></tr>` + state.rows.map((r, i) => { const s = suspect(r, i, state.rows); bad += (s.name ? 1 : 0) + (s.h ? 1 : 0) + (s.club ? 1 : 0); return `<tr>${['name', 'h', 'club'].map((k) => `<td class="${s[k] ? 'bad' : ''}" contenteditable="true" spellcheck="false" data-i="${i}" data-k="${k}">${esc(r[k])}</td>`).join('')}</tr>`; }).join('');
  const st = stats();
  $('n').textContent = `${state.rows.length} 行`; $('mean').textContent = `${st.mean.toFixed(1)}`; $('med').textContent = `${st.med}`; $('bad').textContent = bad; $('bad').className = `v ${bad ? 'bad' : 'good'}`;
  redraw();
}
const set = (f) => { state.rows = f(state.rows); update(); };
$('tbl').addEventListener('focusout', (e) => { const td = e.target.closest('td[contenteditable]'); if (!td) return; state.rows[Number(td.dataset.i)][td.dataset.k] = td.textContent.trim(); update(); });
$('zen').addEventListener('click', () => set((rs) => rs.map((r) => ({ ...r, h: r.h.normalize('NFKC').replace(/\s*cm$/i, '').trim() }))));
$('yure').addEventListener('click', () => set((rs) => rs.map((r) => ({ ...r, club: ALIAS[r.club] || r.club }))));
$('dropNa').addEventListener('click', () => set((rs) => rs.filter((r) => r.h !== '')));
$('fillNa').addEventListener('click', () => { const m = stats().mean; set((rs) => rs.map((r) => (r.h === '' ? { ...r, h: m.toFixed(1) } : r))); });
$('outlier').addEventListener('click', () => set((rs) => rs.filter((r) => { const v = num(r.h); return v === null || (v >= 100 && v <= 220); })));
$('dupBtn').addEventListener('click', () => set((rs) => rs.filter((r, i) => rs.findIndex((x) => x.name === r.name && x.h === r.h && x.club === r.club) === i)));
$('resetBtn').addEventListener('click', () => { state.rows = parse($('csv').value); update(); });
$('loadBtn').addEventListener('click', () => { state.rows = parse($('csv').value); update(); });
for (const c of ['h1', 'h2']) new ResizeObserver(redraw).observe($(c));
$('csv').value = RAW; state.rows = parse(RAW); update();
window.Steps.init('data-cleaning', (v, { entered }) => {
  if (entered && v.reset) { $('csv').value = RAW; state.rows = parse(RAW); update(); }
});
