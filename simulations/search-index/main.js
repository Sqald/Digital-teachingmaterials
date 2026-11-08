'use strict';

/*
 * 検索エンジンのしくみ（転置索引）。文書を文字 2-gram に切って「見出し → (文書, 回数)」の転置索引を本当に作り、TF-IDF の合計で順位をつける。全部読む場合の文字数ともくらべる。文書は教材用の架空のお知らせ。
 */
const { $, esc, seg } = window.Kit;
const DOCS = ['図書室の新しい本：宇宙の図鑑と、料理の本が入りました。', '運動会のお知らせ：リレーの練習は月曜日の放課後から始まります。', '理科の自由研究：月の満ち欠けを毎日観察して記録しよう。', '吹奏楽部の練習：音楽室で火曜日と木曜日に練習します。', '図書委員会からのお願い：本は二週間以内に返しましょう。', '給食の献立：明日はカレーライスと野菜のサラダです。', '宇宙飛行士の講演会：体育館で宇宙の仕事について話を聞きます。', '保健室から：手洗いとうがいで、かぜを予防しましょう。', '修学旅行の持ち物：しおりをよく読んで準備しましょう。', '野球部の練習試合：日曜日の朝九時に運動場に集合。'];
const state = { docs: DOCS.slice(), q: '宇宙の本', sc: 'tfidf' };
const lesson = { answer: 'show' };
const clean = (s) => s.replace(/[\s、。：「」！？・,.!?]/g, '');
const grams = (s) => { const c = [...clean(s)]; if (c.length === 1) return [c[0]]; return c.slice(0, -1).map((x, i) => x + c[i + 1]); };
function buildIndex() { const I = new Map(); state.docs.forEach((d, k) => grams(d).forEach((g) => { if (!I.has(g)) I.set(g, new Map()); const m = I.get(g); m.set(k, (m.get(k) || 0) + 1); })); return I; }
function render() {
  const hide = lesson.answer !== 'show', I = buildIndex(), N = state.docs.length, Q = [...new Set(grams(state.q))], score = new Map(), used = [];
  Q.forEach((g) => { const m = I.get(g); used.push([g, m]); if (!m) return; const idf = Math.log10(N / m.size); m.forEach((tf, k) => { score.set(k, (score.get(k) || 0) + (state.sc === 'tfidf' ? tf * idf : tf)); }); });
  const order = [...score.entries()].sort((a, b) => b[1] - a[1]);
  const qs = new Set(Q), hl = (d) => { const c = [...d], on = c.map(() => false); c.forEach((x, i) => { if (i + 1 < c.length && qs.has(x + c[i + 1])) { on[i] = true; on[i + 1] = true; } }); return c.map((x, i) => (on[i] ? `<mark>${esc(x)}</mark>` : esc(x))).join(''); };
  $('res').innerHTML = !state.q.trim() ? '<div class="note">言葉を入れよう。</div>' : order.length ? order.slice(0, 5).map(([k, s], i) => `<div class="readout" style="margin:4px 0"><b>${i + 1} 位</b>（文書 ${k + 1}・点 ${hide ? '？' : s.toFixed(2)}）<br>${hl(state.docs[k])}</div>`).join('') : '<div class="note">見つからなかった。</div>';
  $('idx').innerHTML = `<tr><th>見出し</th><th>どの文書に何回（文書の番号：回数）</th><th class="num">めずらしさ IDF</th></tr>${used.map(([g, m]) => `<tr><td class="mono">${esc(g)}</td><td>${m ? [...m.entries()].map(([k, c]) => `${k + 1}：${c}`).join('、') : '（なし）'}</td><td class="num">${m ? Math.log10(N / m.size).toFixed(2) : '—'}</td></tr>`).join('')}`;
  const looked = used.reduce((a, [, m]) => a + (m ? m.size : 0), 0), chars = state.docs.reduce((a, d) => a + [...d].length, 0);
  $('sIdx').textContent = `${Q.length} 行・${looked} 件`; $('sScan').textContent = `${chars.toLocaleString()} 文字`;
  $('calc').innerHTML = hide ? '点数は、予想してから開こう。' : `検索語を 2 文字ずつ：${Q.map(esc).join('・') || '—'}<br>IDF ＝ log<sub>10</sub>(文書の数 ${N} ÷ その見出しがある文書の数)<br>点 ＝ ${state.sc === 'tfidf' ? '（回数 × IDF）' : '回数'} の合計${order[0] ? `<br>1 位の文書 ${order[0][0] + 1}：${Q.filter((g) => I.get(g)?.get(order[0][0])).map((g) => { const m = I.get(g), tf = m.get(order[0][0]); return state.sc === 'tfidf' ? `${tf}×${Math.log10(N / m.size).toFixed(2)}` : `${tf}`; }).join(' ＋ ')} ＝ ${order[0][1].toFixed(2)}` : ''}`;
  $('size').innerHTML = `文書 ${N} 個・全部で ${chars.toLocaleString()} 文字 → 見出し ${I.size.toLocaleString()} 種類<br><span class="note">本物の検索エンジンは何千億ページの索引を、たくさんのコンピュータに分けて持っている。</span>`;
}
$('qIn').addEventListener('input', (e) => { state.q = e.target.value.slice(0, 30); render(); });
const setSc = seg('scSeg', (v) => { state.sc = v; render(); });
$('addBtn').addEventListener('click', () => { const t = $('addIn').value.trim(); if (!t) return; state.docs.push(t.slice(0, 80)); $('addIn').value = ''; render(); });
$('qIn').value = state.q;
render();
window.Steps.init('search-index', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.q) { state.q = v.q; $('qIn').value = v.q; } if (v.sc) { state.sc = v.sc; setSc(v.sc); } if (v.reset) state.docs = DOCS.slice(); }
  render();
});
