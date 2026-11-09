'use strict';

/*
 * SWOT 分析と PPM。SWOT は項目を 4 つの箱に入れ（移動・削除可）、強み・弱み × 機会・脅威の組み合わせ（クロス SWOT）を作戦の文として作る。PPM は商品の円（相対シェア・市場成長率・売上）をドラッグで動かし、成長率 10%・相対シェア 1.0 をさかいに 4 つの区分を本当に判定して、区分ごとのよくある作戦を出す。題材は架空。
 */
const { $, canvas, seg, esc } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const PRE = {
  club: ['文化祭のクレープ屋（部活）', { S: ['料理が得意な部員が多い', '去年の味の評判がよい'], W: ['宣伝が苦手', '部員が少ない'], O: ['今年は来場者がふえる見こみ', 'SNS で話題になりやすい'], T: ['となりのクラスもクレープ屋', '材料のねだんが上がった'] }, [['クレープ', 1.6, 4, 60], ['タピオカ', 0.4, 22, 30], ['焼きそば', 0.3, 2, 20], ['チュロス', 1.4, 18, 35]]],
  shop: ['町の本屋（架空）', { S: ['店員がくわしい', '駅に近い'], W: ['お店がせまい', 'ネットで買えない'], O: ['読書会がブームになっている', '近くに新しい学校ができる'], T: ['ネット書店が便利', '本を読む人がへっている'] }, [['雑誌', 1.8, 2, 50], ['参考書', 1.2, 12, 40], ['まんが', 0.6, 15, 30], ['カフェ', 0.3, 25, 15]]],
};
const QN = { S: '強み（S）', W: '弱み（W）', O: '機会（O）', T: '脅威（T）' };
const state = { tab: 'swot', sw: { S: [], W: [], O: [], T: [] }, prods: [], drag: -1 };
const lesson = { answer: 'show' };
const cv = $('cv');
function usePre(k) { const [, sw, pr] = PRE[k]; state.sw = Object.fromEntries(Object.entries(sw).map(([q, a]) => [q, a.slice()])); state.prods = pr.map((p) => p.slice()); }
const cls = (share, g) => (g >= 10 ? (share >= 1 ? '花形' : '問題児') : share >= 1 ? '金のなる木' : '負け犬');
const STRAT = { 花形: 'シェアを守るため投資を続ける。いずれ金のなる木へ', 金のなる木: 'あまり投資せず、かせいだお金をほかに回す', 問題児: '投資して花形に育てるか、手を引くかを決める', 負け犬: '手を引く（やめる・縮小する）ことを考える' };
let G = null;
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', L = 46, R = W - 12, T = 12, B = H - 34, sx = (s) => L + ((Math.log10(4) - Math.log10(s)) / (Math.log10(4) - Math.log10(0.25))) * (R - L), sy = (g) => B - ((g + 5) / 35) * (B - T); G = { sx, sy, L, R, T, B };
  const mx = sx(1), my = sy(10); [['花形', L, T, mx, my, '#fff4c2'], ['問題児', mx, T, R, my, '#fbe3e0'], ['金のなる木', L, my, mx, B, '#dcf1e5'], ['負け犬', mx, my, R, B, '#eef0f2']].forEach(([n, x1, y1, x2, y2, c]) => { ctx.fillStyle = c; ctx.fillRect(x1, y1, x2 - x1, y2 - y1); ctx.fillStyle = '#5b6672'; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(hide ? '？' : n, (x1 + x2) / 2, y1 + 18); });
  ctx.strokeStyle = '#5b6672'; ctx.strokeRect(L, T, R - L, B - T); ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; [4, 2, 1, 0.5, 0.25].forEach((s) => ctx.fillText(s, sx(s), B + 12)); ctx.fillText('← 相対的な市場シェア（大きい ← → 小さい）', (L + R) / 2, H - 6); ctx.textAlign = 'right'; [0, 10, 20, 30].forEach((g) => ctx.fillText(`${g}%`, L - 4, sy(g) + 3)); ctx.save(); ctx.translate(12, (T + B) / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillText('市場の成長率', 0, 0); ctx.restore();
  const cols = ['#1f7ad1', '#e2703a', '#23885b', '#8e44ad', '#b4521f'];
  state.prods.forEach(([n, s, g, sales], i) => { const x = sx(s), y = sy(g), r = 6 + Math.sqrt(sales) * 2.2; ctx.fillStyle = cols[i % cols.length]; ctx.globalAlpha = 0.65; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.globalAlpha = 1; ctx.fillStyle = '#1f2933'; ctx.font = '700 11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(n, x, y + 4); });
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show';
  $('swotBox').style.display = state.tab === 'swot' ? '' : 'none'; $('ppmBox').style.display = state.tab === 'ppm' ? '' : 'none';
  $('sw').innerHTML = ['S', 'W', 'O', 'T'].map((q) => `<div class="q"><h4>${QN[q]}<small style="font-weight:400;color:#5b6672">${q === 'S' || q === 'W' ? '　内部' : '　外部'}</small></h4>${state.sw[q].map((it, i) => `<div><span style="flex:1">${esc(it)}</span><select data-q="${q}" data-i="${i}" aria-label="移す">${['S', 'W', 'O', 'T'].map((t) => `<option ${t === q ? 'selected' : ''}>${t}</option>`).join('')}</select><button class="btn" data-dq="${q}" data-i="${i}" aria-label="消す" style="padding:0 5px">✕</button></div>`).join('')}</div>`).join('');
  if (state.tab === 'swot') {
    $('resLabel').textContent = '作戦（クロス SWOT）';
    const pick = (q) => state.sw[q][0] || `（${QN[q]}がない）`;
    const ideas = [['SO（強み × 機会）', `「${pick('S')}」を生かして「${pick('O')}」をつかむ`], ['ST（強み × 脅威）', `「${pick('S')}」で「${pick('T')}」に負けないようにする`], ['WO（弱み × 機会）', `「${pick('W')}」を直して「${pick('O')}」を生かす`], ['WT（弱み × 脅威）', `「${pick('W')}」と「${pick('T')}」が重なる最悪をさける`]];
    $('res').innerHTML = hide ? '4 つの組み合わせで、どんな作戦ができる？ 考えてから開こう。' : ideas.map(([h, t]) => `<b>${h}</b>：${esc(t)}`).join('<br>');
    const cnt = ['S', 'W', 'O', 'T'].map((q) => `${q} ${state.sw[q].length} 個`).join('・');
    $('calc').innerHTML = `書き出した数：${cnt}<br><span class="note">内部（S・W）は自分たちのこと、外部（O・T）は世の中の変化。入れる所をまちがえていないか確かめよう</span>`;
  } else {
    $('resLabel').textContent = '商品の区分と作戦';
    $('res').innerHTML = hide ? 'それぞれの商品はどの区分？ 予想してから開こう。' : state.prods.map(([n, s, g]) => { const c = cls(s, g); return `<b>${esc(n)}</b>：${c}（シェア ${s.toFixed(2)}・成長 ${g.toFixed(0)}%）→ ${STRAT[c]}`; }).join('<br>');
    $('calc').innerHTML = '円をドラッグして動かせる。さかい目は成長率 10%・相対シェア 1.0（一番のライバルと同じ）';
  }
  redraw();
}
$('sw').addEventListener('change', (e) => { const s = e.target; if (!s.dataset.q) return; const [it] = state.sw[s.dataset.q].splice(Number(s.dataset.i), 1); state.sw[s.value].push(it); render(); });
$('sw').addEventListener('click', (e) => { const b = e.target.closest('[data-dq]'); if (b) { state.sw[b.dataset.dq].splice(Number(b.dataset.i), 1); render(); } });
$('itBtn').addEventListener('click', () => { const t = $('itIn').value.trim(); if (!t) return; state.sw[$('itSel').value].push(t); $('itIn').value = ''; render(); });
const setTab = seg('tabSeg', (v) => { state.tab = v; render(); });
const toData = (x, y) => [10 ** (Math.log10(4) - ((x - G.L) / (G.R - G.L)) * (Math.log10(4) - Math.log10(0.25))), ((G.B - y) / (G.B - G.T)) * 35 - 5];
cv.addEventListener('pointerdown', (e) => { if (!G) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; state.drag = state.prods.findIndex(([, s, g, sales]) => Math.hypot(G.sx(s) - x, G.sy(g) - y) < 8 + Math.sqrt(sales) * 2.2); if (state.drag >= 0) cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', (e) => { if (state.drag < 0) return; const r = cv.getBoundingClientRect(), [s, g] = toData(e.clientX - r.left, e.clientY - r.top); state.prods[state.drag][1] = Math.max(0.25, Math.min(4, s)); state.prods[state.drag][2] = Math.max(-5, Math.min(30, g)); render(); });
cv.addEventListener('pointerup', () => { state.drag = -1; });
$('preSel').innerHTML = Object.entries(PRE).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('preSel').addEventListener('change', (e) => { usePre(e.target.value); render(); });
new ResizeObserver(redraw).observe(cv);
usePre('club'); render();
window.Steps.init('ppm-swot', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.pre && PRE[v.pre]) { usePre(v.pre); $('preSel').value = v.pre; } if (v.tab) { state.tab = v.tab; setTab(v.tab); } }
  render();
});
