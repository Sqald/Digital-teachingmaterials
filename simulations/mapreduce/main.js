'use strict';

/*
 * MapReduce で分けて集める。入れた文章を単語（空白・句読点で区切る）か文字に分け、Map の台数で行を分けて（単語, 1）を作り、単語のハッシュで Reduce の台数へ振り分け（Shuffle）、合計する（Reduce）を本当に計算する。1 台で数えた結果と一致するか確かめる。処理時間は「Map の仕事 ÷ 台数 ＋ 送る手間 ＋ Reduce の仕事 ÷ 台数 ＋ 台数ごとの準備」の簡単なモデル。
 */
const { $, canvas, seg, num, esc } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const PRE = { en: ['英語の文', 'the cat sat on the mat\nthe dog sat on the log\na cat and a dog\nthe cat saw the dog\nthe end'], ja: ['日本語の文（空白で区切る）', 'わたし は 本 が 好き\nあなた は 本 と 音楽 が 好き\nわたし は 音楽 も 好き\n本 を 読む'], song: ['早口ことば（文字）', 'となりのきゃくはよくかきくうきゃくだ\nなまむぎなまごめなまたまご\nすもももももももものうち'] };
const state = { t: PRE.en[1], unit: 'word', M: 3, Rn: 2 };
const lesson = { answer: 'show' };
const cv = $('cv');
const toks = (line) => (state.unit === 'word' ? line.toLowerCase().split(/[\s、。,.!?！？「」]+/).filter(Boolean) : [...line.replace(/[\s、。,.!?！？「」]/g, '')]);
const hash = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.codePointAt(0)) >>> 0; return h; };
function run() {
  const lines = state.t.split('\n').filter((l) => l.trim()), M = Array.from({ length: state.M }, () => []); lines.forEach((l, i) => M[i % state.M].push(l));
  const mapOut = M.map((ls) => ls.flatMap((l) => toks(l).map((w) => [w, 1])));
  const red = Array.from({ length: state.Rn }, () => new Map()); mapOut.flat().forEach(([w]) => { const r = hash(w) % state.Rn; red[r].set(w, (red[r].get(w) || 0) + 1); });
  const all = new Map(); lines.forEach((l) => toks(l).forEach((w) => all.set(w, (all.get(w) || 0) + 1)));
  const merged = new Map(red.flatMap((m) => [...m])), ok = all.size === merged.size && [...all].every(([w, c]) => merged.get(w) === c);
  return { M, mapOut, red, all, ok, pairs: mapOut.flat().length };
}
const timeOf = (m, r, P, K) => P / m + P * 0.15 + K / r + 0.5 * (m + r);
function draw() {
  const { ctx, W, H } = canvas(cv), Rr = run(), P = Math.max(1, Rr.pairs) * 1000, K = Math.max(1, Rr.all.size) * 1000, L = 40, R = W - 10, T = 10, B = H - 18, t1 = timeOf(1, 1, P, K), mx = t1 * 1.05, X = (m) => L + ((m - 1) / 7) * (R - L), Y = (t) => B - (t / mx) * (B - T);
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, B); ctx.lineTo(R, B); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; for (let m = 1; m <= 8; m++) ctx.fillText(`${m} 台`, X(m), H - 4); ctx.textAlign = 'left'; ctx.fillText('処理時間の目安（このデータが 1,000 倍あるとき）', L + 4, T + 8);
  ctx.strokeStyle = COLORS.main; ctx.lineWidth = 2; ctx.beginPath(); for (let m = 1; m <= 8; m++) { const t = timeOf(m, state.Rn, P, K); if (m === 1) ctx.moveTo(X(m), Y(t)); else ctx.lineTo(X(m), Y(t)); } ctx.stroke(); ctx.lineWidth = 1;
  ctx.strokeStyle = '#c4ccd4'; ctx.setLineDash([4, 3]); ctx.beginPath(); for (let m = 1; m <= 8; m++) { const t = t1 / m; if (m === 1) ctx.moveTo(X(m), Y(t)); else ctx.lineTo(X(m), Y(t)); } ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(X(state.M), Y(timeOf(state.M, state.Rn, P, K)), 5, 0, 7); ctx.fill();
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', Rr = run();
  if (document.activeElement !== $('tIn')) $('tIn').value = state.t;
  $('mR').value = state.M; $('mV').textContent = `${state.M} 台`; $('rR').value = state.Rn; $('rV').textContent = `${state.Rn} 台`;
  const mapCol = Rr.M.map((ls, i) => `<div class="w"><b>Map ${i + 1}</b>：${ls.map(esc).join(' / ') || '（なし）'}<br>→ ${Rr.mapOut[i].slice(0, 12).map(([w]) => `(${esc(w)},1)`).join(' ')}${Rr.mapOut[i].length > 12 ? ' …' : ''}</div>`).join('');
  const shCol = Rr.red.map((m, r) => `<div class="w"><b>Reduce ${r + 1} へ</b>：${[...m.keys()].map(esc).join('・') || '（なし）'}</div>`).join('');
  const redCol = Rr.red.map((m, r) => `<div class="w"><b>Reduce ${r + 1}</b>：${hide ? '？' : [...m].sort((a, b) => b[1] - a[1]).map(([w, c]) => `${esc(w)}＝${c}`).join('、')}</div>`).join('');
  $('mr').innerHTML = `<div class="col"><h4>① Map（分けて数える）</h4>${mapCol}</div><div class="col"><h4>② Shuffle（同じ単語を集める）</h4>${shCol}<div class="w" style="color:#5b6672">送り先 ＝ 単語のハッシュ値 mod ${state.Rn}</div></div><div class="col"><h4>③ Reduce（合計する）</h4>${redCol}</div>`;
  const top = [...Rr.all].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 3);
  $('sTop').textContent = hide ? '？' : top.map(([w, c]) => `${w}×${c}`).join(' '); $('sOk').textContent = hide ? '？' : Rr.ok ? '同じ' : 'ちがう'; $('sOk').className = `v ${hide ? '' : Rr.ok ? 'good' : 'bad'}`;
  const P = Math.max(1, Rr.pairs) * 1000, K = Math.max(1, Rr.all.size) * 1000, t1 = timeOf(1, 1, P, K), tm = timeOf(state.M, state.Rn, P, K);
  $('calc').innerHTML = hide ? '予想してから開こう。' : `Map が作った組 ${Rr.pairs} 個、ちがう${state.unit === 'word' ? '単語' : '文字'} ${Rr.all.size} 種類<br>目安：1 台 ${t1.toFixed(0)} → Map ${state.M} 台・Reduce ${state.Rn} 台で ${tm.toFixed(0)}（${(t1 / tm).toFixed(2)} 倍速い。台数ぶん速くはならない）`;
  redraw();
}
$('tIn').addEventListener('input', (e) => { state.t = e.target.value; render(); });
const setUnit = seg('unitSeg', (v) => { state.unit = v; render(); });
$('preSel').innerHTML = Object.entries(PRE).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('preSel').addEventListener('change', (e) => { state.t = PRE[e.target.value][1]; if (e.target.value === 'song') { state.unit = 'char'; setUnit('char'); } else { state.unit = 'word'; setUnit('word'); } render(); });
$('mR').addEventListener('input', (e) => { state.M = Math.round(Number(e.target.value)); render(); });
$('rR').addEventListener('input', (e) => { state.Rn = Math.round(Number(e.target.value)); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('mapreduce', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.pre && PRE[v.pre]) { state.t = PRE[v.pre][1]; $('preSel').value = v.pre; state.unit = v.pre === 'song' ? 'char' : 'word'; setUnit(state.unit); } if (num(v.M)) state.M = num(v.M); if (num(v.Rn)) state.Rn = num(v.Rn); }
  render();
});
