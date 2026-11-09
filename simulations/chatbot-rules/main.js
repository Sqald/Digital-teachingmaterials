'use strict';

/*
 * 自分でチャットボットを作る。ルール（キーワード → 返事）を上から順に調べ、最初に合ったものを返す。キーワードは「、」で区切ると「どれか」、「＋」でつなぐと「全部」。キーワード「＊が好き」のように ＊ を書くと、その部分を返事の ＊ に入れる。テストの質問 12 個で、合った数と正しかった数を本当に数える。
 */
const { $, esc } = window.Kit;
const PRE = {
  simple: ['お手本：あいさつだけ', [['こんにちは、おはよう', 'こんにちは！ 元気？'], ['天気', '今日は晴れだよ'], ['さようなら、またね', 'またね！']]],
  more: ['お手本：いろいろ', [['こんにちは、おはよう', 'こんにちは！ 元気？'], ['天気', '今日は晴れだよ'], ['時間、何時', '今は午後 3 時だよ'], ['＊が好き', '＊が好きなんだね！ どんな所が好き？'], ['名前', 'ぼくはルールくん。きみの名前は？'], ['ありがとう', 'どういたしまして'], ['さようなら、またね', 'またね！']]],
  better: ['お手本：順番と否定を工夫', [['じゃなく、ではなく', 'ごめん、もう一度ちがう言い方で聞いて'], ['＊が好きじゃない', '＊は苦手なんだね'], ['こんにちは、おはよう', 'こんにちは！ 元気？'], ['天気', '今日は晴れだよ'], ['時間、何時', '今は午後 3 時だよ'], ['＊が好き', '＊が好きなんだね！ どんな所が好き？'], ['名前', 'ぼくはルールくん。きみの名前は？'], ['ありがとう', 'どういたしまして'], ['さようなら、またね', 'またね！']]],
};
const TESTS = [['こんにちは', 'こんにちは'], ['今日の天気は？', '晴れ'], ['いま何時？', '3 時'], ['ネコが好き', 'ネコが好き'], ['きみの名前は？', 'ルールくん'], ['ありがとう！', 'どういたしまして'], ['またね', 'またね'], ['天気じゃなくて時間を教えて', 'ちがう言い方'], ['ピーマンが好きじゃない', 'ピーマンは苦手'], ['好きな食べ物は？', '—'], ['明日の天気は？', '—'], ['おなかすいた', '—']];
const FALLBACK = 'うーん、よくわからないや';
const state = { rules: PRE.more[1].map((r) => r.slice()), log: [] };
const lesson = { answer: 'show' };
function reply(text) {
  for (let i = 0; i < state.rules.length; i++) {
    const [kw, ans] = state.rules[i]; if (!kw.trim()) continue;
    if (kw.includes('＊')) { const [pre, post] = kw.split('＊'); const re = new RegExp(`(.+?)${post.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`); const m = text.match(re); if (m && (!pre || text.includes(pre))) { const w = m[1].replace(/^.*[、。！？\s]/, ''); return { i, text: ans.split('＊').join(w), kw }; } continue; }
    const ors = kw.split(/[、,]/).map((s) => s.trim()).filter(Boolean);
    if (ors.some((o) => o.split('＋').every((a) => text.includes(a.trim())))) return { i, text: ans, kw };
  }
  return { i: -1, text: FALLBACK };
}
function render() {
  const hide = lesson.answer !== 'show';
  $('chat').innerHTML = state.log.map(([me, r]) => `<div class="me">${esc(me)}</div><div class="bot">${esc(r.text)}</div>${hide ? '' : `<div class="why">${r.i >= 0 ? `ルール ${r.i + 1}（「${esc(r.kw)}」）に合った` : 'どのルールにも合わない'}</div>`}`).join('') || '<div class="why">下の入力らんから話しかけよう。</div>';
  $('chat').scrollTop = 1e6;
  if (document.activeElement?.closest?.('#rules')) return renderStats();
  $('rules').innerHTML = `<tr><th>#</th><th>キーワード</th><th>返事</th><th></th></tr>${state.rules.map(([k, a], i) => `<tr><td>${i + 1}</td><td><input class="text" data-i="${i}" data-f="0" value="${esc(k)}" aria-label="${i + 1} 行目のキーワード"></td><td><input class="text" data-i="${i}" data-f="1" value="${esc(a)}" aria-label="${i + 1} 行目の返事"></td><td><button class="btn" data-up="${i}" aria-label="上へ">↑</button><button class="btn" data-del="${i}" aria-label="消す">✕</button></td></tr>`).join('')}`;
  renderStats();
}
function renderStats() {
  const hide = lesson.answer !== 'show';
  const res = TESTS.map(([q, want]) => { const r = reply(q); const ok = want === '—' ? r.i === -1 : r.text.includes(want); return { q, r, ok }; });
  const hit = res.filter((x) => x.r.i >= 0).length, ok = res.filter((x) => x.ok).length;
  $('sHit').textContent = hide ? '？' : `${hit} ／ 12`; $('sOk').textContent = hide ? '？' : `${ok} ／ 12`; $('sOk').className = `v ${hide ? '' : ok >= 10 ? 'good' : 'bad'}`;
  $('calc').innerHTML = hide ? '予想してから開こう。' : res.map((x) => `${x.ok ? '○' : '×'} ${esc(x.q)} → ${esc(x.r.text)}`).join('<br>') + '<br><span class="note">「—」の質問は、知らないと正直に答えられたら ○</span>';
}
function send() { const t = $('msgIn').value.trim(); if (!t) return; state.log.push([t, reply(t)]); $('msgIn').value = ''; render(); }
$('sendBtn').addEventListener('click', send);
$('msgIn').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) send(); });
$('clrBtn').addEventListener('click', () => { state.log = []; render(); });
$('rules').addEventListener('input', (e) => { const el = e.target; if (el.dataset.i === undefined) return; state.rules[Number(el.dataset.i)][Number(el.dataset.f)] = el.value; renderStats(); });
$('rules').addEventListener('click', (e) => { const d = e.target.closest('[data-del]'), u = e.target.closest('[data-up]'); if (d) { state.rules.splice(Number(d.dataset.del), 1); render(); } if (u && Number(u.dataset.up) > 0) { const i = Number(u.dataset.up); [state.rules[i - 1], state.rules[i]] = [state.rules[i], state.rules[i - 1]]; render(); } });
$('addBtn').addEventListener('click', () => { state.rules.push(['', '']); render(); });
$('preSel').innerHTML = '<option value="">お手本を入れる…</option>' + Object.entries(PRE).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('preSel').addEventListener('change', (e) => { const p = PRE[e.target.value]; if (p) { state.rules = p[1].map((r) => r.slice()); render(); } });
render();
window.Steps.init('chatbot-rules', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.pre && PRE[v.pre]) { state.rules = PRE[v.pre][1].map((r) => r.slice()); $('preSel').value = v.pre; } if (v.say) { state.log = []; String(v.say).split('/').map((s) => s.trim()).filter(Boolean).forEach((t) => state.log.push([t, reply(t)])); } }
  render();
});
