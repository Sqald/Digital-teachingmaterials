'use strict';

/*
 * ネット広告の追跡（サードパーティ Cookie）。画面の中だけの模擬のブラウザで、各サイトにうめこまれた広告会社への通信と Cookie の送り返しを本当にまねして、広告会社の記録と表示する広告がどう変わるかを見せる。ドメインはすべて例示用（.example）。
 */
const { $, esc } = window.Kit;
const SITES = [['news', 'まいにちニュース', 'news.example', 'ニュース'], ['cook', 'かんたん料理', 'cook.example', '料理'], ['sport', 'スポーツ速報', 'sports.example', 'スポーツ'], ['game', 'ゲーム攻略', 'game.example', 'ゲーム'], ['trip', '旅行ガイド', 'trip.example', '旅行']];
const ADS = { 料理: '🍳 新しいフライパン 20% 引き！', スポーツ: '👟 ランニングシューズ', ゲーム: '🎮 新作ゲーム予約受付中', 旅行: '✈ 沖縄ツアー 特別価格', ニュース: '📰 新聞の定期購読' };
const TRACKER = 'ads.example';
const state = { jar: {}, log: [], db: {}, block: false, cur: null, n: 0 };
const lesson = { answer: 'show' };
const newId = () => `id-${(Math.floor(Math.random() * 9000) + 1000)}`;
function visit(k) {
  const s = SITES.find((x) => x[0] === k); state.cur = k; state.n++;
  if (!state.jar[s[2]]) state.jar[s[2]] = `visit=${state.n}`;
  const had = state.block ? null : state.jar[TRACKER], tid = had || newId();
  if (!had && !state.block) state.jar[TRACKER] = tid;
  state.log.unshift(`GET https://${TRACKER}/ad.js　Referer: ${s[2]}　${had ? `Cookie: uid=${had}` : `（Cookie なし）→ 広告会社が新しい uid=${tid} を${state.block ? '作るが、ブラウザは保存しない' : '保存させる'}`}`);
  (state.db[tid] = state.db[tid] || []).push(s[3]);
  const prof = state.db[tid], counts = {}; prof.slice(0, -1).forEach((c) => { counts[c] = (counts[c] || 0) + 1; });
  const fav = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  state.ad = fav ? [ADS[fav[0]], `前に「${fav[0]}」のサイトを見たから`] : ['🏷 いろいろな人向けの広告', 'まだあなたのことを知らない'];
  render();
}
function render() {
  const hide = lesson.answer !== 'show', s = SITES.find((x) => x[0] === state.cur);
  $('blockC').checked = state.block;
  $('sites').innerHTML = SITES.map(([k, n, d]) => `<button class="btn ${state.cur === k ? 'primary' : ''}" data-s="${k}">${n}<span class="note">（${d}）</span></button>`).join('');
  $('page').innerHTML = s ? `<b>${esc(s[1])}</b> <span class="note">https://${s[2]}/</span><div class="note">${s[3]}の記事が並んでいる…</div><div class="ad"><span class="note">広告（${TRACKER} から）</span><br>${hide ? '？' : `${esc(state.ad[0])}<br><span class="note">選ばれた理由：${esc(state.ad[1])}</span>`}</div>` : 'サイトのボタンを押して見に行こう。';
  $('log').innerHTML = state.log.slice(0, 12).map((l) => `<div>${esc(l)}</div>`).join('') || '（まだない）';
  $('jar').innerHTML = Object.entries(state.jar).map(([d, v]) => `${d === TRACKER ? '<b>' : ''}${esc(d)}：${esc(v)}${d === TRACKER ? '</b>' : ''}`).join('<br>') || '（空）';
  $('db').innerHTML = hide ? '？' : Object.entries(state.db).map(([id, l]) => `${esc(id)}：${l.map(esc).join(' → ')}`).join('<br>') || '（まだない）';
}
$('sites').addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (b) visit(b.dataset.s); });
$('blockC').addEventListener('change', (e) => { state.block = e.target.checked; render(); });
$('clearBtn').addEventListener('click', () => { state.jar = {}; render(); });
render();
window.Steps.init('web-tracking', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.reset) { state.jar = {}; state.log = []; state.db = {}; state.cur = null; } if (v.block) state.block = v.block === 'on'; }
  render();
});
