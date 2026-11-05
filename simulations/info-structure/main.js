'use strict';

/*
 * 情報の構造化（情報Ⅰ (2)）LATCH。同じ出し物の一覧を 5 通りに並べかえて、お題の答えを押すまでの時間をはかる。
 */
const { $, seg, esc, rng, num } = window.Kit;
const ITEMS = [
  ['お化け屋敷', 'おばけやしき', '2F', 10, '展示・体験', 95], ['たこ焼き', 'たこやき', '中庭', 11, '食べ物', 88], ['クレープ', 'くれーぷ', '中庭', 10, '食べ物', 92], ['合唱', 'がっしょう', '体育館', 13, 'ステージ', 60],
  ['ダンス', 'だんす', '体育館', 14, 'ステージ', 90], ['写真展', 'しゃしんてん', '3F', 10, '展示・体験', 30], ['科学実験', 'かがくじっけん', '3F', 11, '展示・体験', 55], ['焼きそば', 'やきそば', '中庭', 12, '食べ物', 80],
  ['軽音ライブ', 'けいおんらいぶ', '体育館', 15, 'ステージ', 85], ['迷路', 'めいろ', '2F', 11, '展示・体験', 50], ['茶道', 'さどう', '1F', 13, '展示・体験', 25], ['演劇', 'えんげき', '体育館', 11, 'ステージ', 70],
  ['わたあめ', 'わたあめ', '1F', 12, '食べ物', 45], ['書道', 'しょどう', '1F', 14, '展示・体験', 20], ['射的', 'しゃてき', '2F', 13, '展示・体験', 65], ['ポップコーン', 'ぽっぷこーん', '1F', 15, '食べ物', 40],
].map(([name, kana, place, time, cat, pop]) => ({ name, kana, place, time, cat, pop }));
const PLACES = ['3F', '2F', '1F', '中庭', '体育館'];
const TASKS = [
  { id: 'T', q: '13 時に始まるものを 1 つ見つけて押そう', ok: (x) => x.time === 13 },
  { id: 'L', q: '中庭にある出し物を 1 つ見つけて押そう', ok: (x) => x.place === '中庭' },
  { id: 'A', q: '「えんげき」を見つけて押そう', ok: (x) => x.name === '演劇' },
  { id: 'H', q: 'いちばん人気の出し物を押そう', ok: (x) => x.pop === 95 },
  { id: 'C', q: 'ステージの出し物を 1 つ見つけて押そう', ok: (x) => x.cat === 'ステージ' },
];
const ORG = { L: '場所', A: '五十音', T: '時間', C: '分類', H: '人気順' };
const state = { org: 'L', task: null, t0: 0, log: {}, idx: 0, seed: 1 };
let timerId = null;
let R = rng(1);
function groups() {
  const by = (f, keys) => keys.map((k) => ({ title: k, list: ITEMS.filter((x) => f(x) === k) }));
  if (state.org === 'L') return by((x) => x.place, PLACES);
  if (state.org === 'T') return by((x) => x.time, [10, 11, 12, 13, 14, 15]).map((g) => ({ ...g, title: `${g.title} 時` }));
  if (state.org === 'C') return by((x) => x.cat, ['食べ物', '展示・体験', 'ステージ']);
  if (state.org === 'H') return [{ title: '人気の高い順', list: ITEMS.slice().sort((a, b) => b.pop - a.pop) }];
  return [{ title: '五十音順', list: ITEMS.slice().sort((a, b) => a.kana.localeCompare(b.kana, 'ja')) }];
}
function render() {
  const b = $('board'); b.innerHTML = '';
  const gs = groups();
  b.style.gridTemplateColumns = gs.length === 1 ? 'repeat(auto-fill,minmax(120px,1fr))' : `repeat(auto-fit,minmax(${gs.length > 4 ? 100 : 140}px,1fr))`;
  gs.forEach((g) => {
    const box = document.createElement('div');
    box.style.cssText = gs.length === 1 ? 'display:contents' : 'background:var(--bg);border-radius:10px;padding:6px;display:flex;flex-direction:column;gap:4px';
    if (gs.length > 1) { const h = document.createElement('div'); h.className = 'label'; h.textContent = g.title; box.append(h); }
    g.list.forEach((x) => {
      const it = document.createElement('button'); it.className = 'btn'; it.style.cssText = 'justify-content:flex-start;background:#fff;font-size:.88rem;padding:6px 8px;text-align:left;';
      it.innerHTML = `${esc(x.name)}<span class="note" style="margin-left:auto;padding-left:6px">${state.org === 'H' ? `♥${x.pop}` : ''}</span>`;
      it.addEventListener('click', () => pick(x, it));
      box.append(it);
    });
    b.append(box);
  });
}
function renderLog() {
  const rows = TASKS.map((t) => `<tr><th>${esc(t.q.replace(/を.*$/, ''))}</th>${Object.keys(ORG).map((o) => { const v = state.log[`${t.id}${o}`]; const isBest = v !== undefined && Object.keys(ORG).every((p) => state.log[`${t.id}${p}`] === undefined || state.log[`${t.id}${p}`] >= v); return `<td class="num ${isBest ? 'good' : ''}">${v === undefined ? '' : v.toFixed(1)}</td>`; }).join('')}</tr>`).join('');
  $('log').innerHTML = `<tr><th>お題＼並べ方</th>${Object.values(ORG).map((n) => `<th>${n}</th>`).join('')}</tr>${rows}`;
  const count = Object.keys(state.log).length;
  $('insight').textContent = count < 4 ? 'お題ごとに、並べ方を変えて何回か試そう。' : '時間のお題は時間の並べ方が、場所のお題は場所の並べ方が速かったかな？　知りたいことに合わせて並べると速い。';
}
function start() {
  state.task = TASKS[state.idx % TASKS.length]; state.idx++;
  $('task').innerHTML = `<b>お題：</b>${esc(state.task.q)}`;
  state.t0 = performance.now();
  clearInterval(timerId);
  timerId = setInterval(() => { $('timer').textContent = `${((performance.now() - state.t0) / 1000).toFixed(1)} 秒`; }, 100);
}
function pick(x, el) {
  if (!state.task) return;
  if (!state.task.ok(x)) { el.style.background = '#fdeee6'; return; }
  const t = (performance.now() - state.t0) / 1000; clearInterval(timerId);
  $('timer').textContent = `${t.toFixed(1)} 秒`; el.style.background = '#e7f5ee';
  const key = `${state.task.id}${state.org}`;
  state.log[key] = state.log[key] === undefined ? t : Math.min(state.log[key], t);
  $('task').innerHTML = `<span class="pill ok">正解</span> ${t.toFixed(1)} 秒（並べ方：${ORG[state.org]}）。並べ方を変えて、同じお題でもう一度やるには「お題スタート」。`;
  state.task = null; renderLog();
}
const setOrg = seg('orgSeg', (v) => { state.org = v; render(); });
$('goBtn').addEventListener('click', start);
$('clearBtn').addEventListener('click', () => { state.log = {}; renderLog(); });
render(); renderLog();
window.Steps.init('info-structure', (v, { entered }) => {
  if (entered) {
    if (v.org) { state.org = v.org; setOrg(v.org); render(); }
    const i = TASKS.findIndex((t) => t.id === v.task);
    if (i >= 0) state.idx = i;
    if (v.clear) { state.log = {}; renderLog(); }
  }
});
