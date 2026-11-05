'use strict';

/*
 * データの種類と尺度水準（情報Ⅰ (4)）
 * カードを 4 つの箱に分ける。さらに例のデータで平均や比を計算して、尺度に合う計算か判定する。
 */
const { $, range, esc, num } = window.Kit;
const L = { N: '名義', O: '順序', I: '間隔', R: '比例' }, CLR = { N: '#1f7ad1', O: '#23885b', I: '#e2703a', R: '#8a4fd1' };
const CARDS = [['血液型', 'N', 'A/B/O/AB に順番はない'], ['出席番号', 'N', '番号は名前の代わり。足しても意味がない'], ['郵便番号', 'N', '数字だが名前の代わり'], ['都道府県', 'N', '分類のみ'], ['マラソンの順位', 'O', '順番はあるが、差は同じとは限らない'], ['成績の 5 段階', 'O', '順番のある段階'], ['満足度（とても・まあ…）', 'O', '段階。平均を使うこともあるが注意する'], ['気温（℃）', 'I', '差には意味があるが、0℃ は「ない」ではない'], ['西暦', 'I', '差には意味があるが、2 倍の年は意味がない'], ['身長', 'R', '0 は長さがない。何倍と言える'], ['お小づかいの額', 'R', '0 円は「ない」。比に意味がある'], ['50m 走のタイム', 'R', '0 秒が基準。何倍と言える']];
const DATA = {
  blood: { name: '血液型（A＝1, B＝2, O＝3, AB＝4 と入力）', v: [1, 1, 3, 2, 1, 4, 3, 1, 2, 3, 1, 3], scale: 'N', fmt: (x) => ['', 'A', 'B', 'O', 'AB'][x] ?? x },
  rank: { name: 'マラソンの順位', v: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], scale: 'O' },
  temp: { name: '1 週間の気温（℃）', v: [8, 10, 7, 15, 13, 9, 11], scale: 'I' },
  height: { name: '身長（cm）', v: [158, 163, 171, 149, 166, 175, 160, 168], scale: 'R' },
};
const OPS = [
  { name: '最頻値', min: 'N', f: (a) => { const m = {}; a.forEach((x) => { m[x] = (m[x] || 0) + 1; }); return Number(Object.entries(m).sort((p, q) => q[1] - p[1])[0][0]); } },
  { name: '中央値', min: 'O', f: (a) => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; } },
  { name: '平均値', min: 'I', f: (a) => a.reduce((x, y) => x + y, 0) / a.length },
  { name: '最大 ÷ 最小（何倍）', min: 'R', f: (a) => Math.max(...a) / Math.min(...a) },
];
const ORDER = ['N', 'O', 'I', 'R'];
const state = { placed: {}, sel: null, col: 'blood', a: 20, b: 10 };
const lesson = { answer: 'show' };
function renderCards() {
  const c = $('cards'); c.innerHTML = '';
  CARDS.forEach(([name]) => { if (state.placed[name]) return; const b = document.createElement('button'); b.className = 'btn'; b.textContent = name; if (state.sel === name) b.setAttribute('aria-pressed', 'true'); b.addEventListener('click', () => { state.sel = name; renderCards(); }); c.append(b); });
  const bins = $('bins'); bins.innerHTML = '';
  ORDER.forEach((k) => {
    const d = document.createElement('button'); d.className = 'btn'; d.style.cssText = `flex:1;min-width:130px;flex-direction:column;align-items:stretch;gap:4px;border-top:5px solid ${CLR[k]};min-height:6em;justify-content:flex-start;background:#fff`;
    const inside = Object.entries(state.placed).filter(([, v]) => v.bin === k).map(([n, v]) => `<div class="note" style="color:${v.ok || lesson.answer !== 'show' ? '' : '#b4471a'}">${lesson.answer === 'show' ? (v.ok ? '○ ' : '× ') : ''}${esc(n)}</div>`).join('');
    d.innerHTML = `<b>${L[k]}尺度</b>${inside}`;
    d.addEventListener('click', () => { if (!state.sel) return; const card = CARDS.find((x) => x[0] === state.sel); state.placed[state.sel] = { bin: k, ok: card[1] === k, why: card[2] }; $('judge').innerHTML = `${card[1] === k ? '<span class="pill ok">正解</span>' : `<span class="pill warn">${L[card[1]]}尺度</span>`} ${esc(state.sel)}：${esc(card[2])}`; state.sel = null; renderCards(); });
    bins.append(d);
  });
  const done = Object.values(state.placed); if (done.length === CARDS.length) $('judge').innerHTML += `<br><b>${done.filter((x) => x.ok).length} / ${CARDS.length} 正解</b>`;
}
function renderCalc() {
  const d = DATA[state.col], idx = ORDER.indexOf(d.scale), hidden = lesson.answer !== 'show';
  $('calcT').innerHTML = `<tr><th>計算</th><th>結果</th><th>意味がある？</th></tr>` + OPS.map((op) => { const ok = ORDER.indexOf(op.min) <= idx, v = op.f(d.v), s = d.fmt && op.name === '最頻値' ? d.fmt(v) : Number(v.toFixed(2)); return `<tr><td>${op.name}</td><td class="num">${s}</td><td class="${hidden ? '' : ok ? 'good' : 'bad'}">${hidden ? '？' : ok ? '○ 使える' : '× 意味がない'}</td></tr>`; }).join('');
  $('insight').innerHTML = hidden ? '計算はできても、意味があるとは限らない。どれが使える？' : { blood: '血液型を数字で入力しても、平均 2.2 に意味はない。最頻値（いちばん多い血液型）は言える。', rank: '順位は順番を言える。1 位と 2 位の差と、2 位と 3 位の差が同じとは限らないので平均はふつう使わない。', temp: '気温の平均には意味があるが、「何倍」には意味がない。', height: '身長は 0 が基準なので、何倍と言える。すべての計算が使える。' }[state.col];
}
function renderTemp() {
  $('aR').value = state.a; $('aV').textContent = `${state.a}℃`; $('bR').value = state.b; $('bV').textContent = `${state.b}℃`;
  const f = (c) => c * 1.8 + 32, k = (c) => c + 273.15;
  const ratio = (x, y) => (y === 0 ? '—' : (x / y).toFixed(2));
  $('temp').innerHTML = `摂氏（℃）：${state.a} ÷ ${state.b} ＝ <b>${ratio(state.a, state.b)}</b> 倍<br>華氏（°F）：${f(state.a).toFixed(0)} ÷ ${f(state.b).toFixed(0)} ＝ <b>${ratio(f(state.a), f(state.b))}</b> 倍<br>絶対温度（K）：${k(state.a).toFixed(0)} ÷ ${k(state.b).toFixed(0)} ＝ <b>${ratio(k(state.a), k(state.b))}</b> 倍<br><span class="note">単位で答えが変わる → ℃ の「何倍」に意味はない。差は どの目もりでも正しく比べられる。</span>`;
}
function update() { renderCards(); renderCalc(); renderTemp(); $('colSel').value = state.col; }
$('colSel').innerHTML = Object.entries(DATA).map(([k, d]) => `<option value="${k}">${d.name}</option>`).join('');
$('colSel').addEventListener('change', (e) => { state.col = e.target.value; renderCalc(); });
range('aR', (v) => { state.a = Math.round(v); renderTemp(); });
range('bR', (v) => { state.b = Math.round(v); renderTemp(); });
update();
window.Steps.init('scale-level', (v, { entered }) => {
  if (entered) { if (v.col) state.col = v.col; if (v.clear) state.placed = {}; if (num(v.a) !== null) state.a = num(v.a); if (num(v.b) !== null) state.b = num(v.b); }
  lesson.answer = v.answer;
  update();
});
