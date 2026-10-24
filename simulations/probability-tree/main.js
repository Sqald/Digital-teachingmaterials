'use strict';

/*
 * 樹形図で求める確率（中2 D(2) 確率）
 * 硬貨・カード・くじの取り出し方を樹形図にして、起こりうるすべての場合と、あてはまる場合を数える。
 * くじやカードを「戻す・戻さない」で樹形図の枝の数が変わること、くじは先にひいても後にひいても当たる確率が同じことを確かめる。
 * 実験（ランダムに何回もひく）の相対度数が、樹形図から求めた確率に近づくことも見る。
 */

const { hideable, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);

const state = { sc: 'coin', n: { coin: 3, card: 4, lot: 5 }, a: 2, rep: false, set: false, ev: { coin: 'k', card: 'even', lot: 'B' }, k: 2, trials: 0, hits: 0, last: null };
const lesson = { answer: 'show', tree: 'show', lock: false };

const EVENTS = {
  coin: [['k', '表がちょうど □ 枚出る'], ['atleast', '少なくとも1枚は表が出る'], ['same', '全部同じ面が出る']],
  card: [['even', '2けたの数が偶数'], ['m3', '2けたの数が3の倍数'], ['big', '十の位の数が一の位の数より大きい'], ['sumEven', '2枚の数の和が偶数'], ['has1', '1のカードをひく']],
  lot: [['A', 'A が当たる'], ['B', 'B が当たる'], ['both', '2人とも当たる'], ['atleast', '少なくとも1人は当たる']],
};
const SUB = '₀₁₂₃₄₅₆₇₈₉';

function items() {
  if (state.sc === 'coin') return [{ id: 'H', label: '表', v: 1 }, { id: 'T', label: '裏', v: 0 }];
  if (state.sc === 'card') return Array.from({ length: state.n.card }, (_, i) => ({ id: String(i + 1), label: String(i + 1), v: i + 1 }));
  const n = state.n.lot, a = Math.min(state.a, n - 1);
  return Array.from({ length: n }, (_, i) => (i < a ? { id: `w${i}`, label: `当${SUB[i + 1]}`, v: 1 } : { id: `l${i}`, label: `は${SUB[i - a + 1]}`, v: 0 }));
}
const depth = () => (state.sc === 'coin' ? state.n.coin : 2);
const replace = () => state.sc === 'coin' || (state.rep && !(state.sc === 'card' && state.set));

// 樹形図（枝の列）をつくる
function build() {
  const its = items(), D = depth(), leaves = [];
  function rec(path) {
    if (path.length === D) { leaves.push(path); return { path, kids: [] }; }
    let next = its;
    if (!replace()) next = its.filter((x) => !path.includes(x));
    if (state.sc === 'card' && state.set && path.length) next = next.filter((x) => x.v > path[path.length - 1].v);
    return { path, kids: next.map((x) => rec([...path, x])) };
  }
  const root = rec([]);
  return { root, leaves };
}

function test(path) {
  const ev = state.ev[state.sc];
  if (state.sc === 'coin') {
    const h = path.filter((x) => x.v).length;
    return ev === 'k' ? h === state.k : ev === 'atleast' ? h >= 1 : h === 0 || h === path.length;
  }
  if (state.sc === 'card') {
    const [a, b] = path.map((x) => x.v), num = a * 10 + b;
    return { even: num % 2 === 0, m3: num % 3 === 0, big: a > b, sumEven: (a + b) % 2 === 0, has1: a === 1 || b === 1 }[ev];
  }
  const [A, B] = path.map((x) => x.v);
  return { A: A === 1, B: B === 1, both: A && B, atleast: A || B }[ev];
}
const leafText = (p) => (state.sc === 'card' && !state.set ? `${p[0].v}${p[1].v}` : p.map((x) => x.label).join(state.sc === 'coin' ? '' : '・'));

function gcd(a, b) { return b ? gcd(b, a % b) : a; }
const frac = (n, d) => { const g = gcd(n, d) || 1; return d / g === 1 ? `${n / g}` : `${n / g}/${d / g}`; };

const cv = $('tree'), ctx = cv.getContext('2d');
function draw() {
  const { root, leaves } = build(), hidden = lesson.answer !== 'show';
  const W = cv.getBoundingClientRect().width || 600;
  const rowH = leaves.length > 24 ? 17 : leaves.length > 12 ? 21 : 28;
  const H = leaves.length * rowH + 36;
  cv.style.height = `${H}px`;
  const dpr = window.devicePixelRatio || 1;
  cv.width = W * dpr; cv.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  if (lesson.tree !== 'show') return;
  const D = depth(), colW = Math.min(110, (W - 150) / D);
  const fs = rowH < 20 ? 12 : 14;
  ctx.font = `700 ${fs}px ${FONT}`; ctx.textBaseline = 'middle';
  // 見出し
  const heads = state.sc === 'coin' ? Array.from({ length: D }, (_, i) => `${i + 1}枚目`) : state.sc === 'card' ? ['1枚目', '2枚目'] : ['A', 'B'];
  ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center';
  heads.forEach((h, i) => ctx.fillText(h, 30 + (i + 1) * colW, 12));
  ctx.fillText(state.sc === 'card' && !state.set ? 'できる数' : '結果', 30 + D * colW + 70, 12);
  let li = 0;
  function place(node) {
    if (!node.kids.length) { node.y = 32 + (li++ + 0.5) * rowH; return node.y; }
    const ys = node.kids.map(place);
    node.y = (ys[0] + ys[ys.length - 1]) / 2;
    return node.y;
  }
  place(root);
  function paint(node) {
    const x = 30 + node.path.length * colW;
    for (const k of node.kids) {
      const kx = 30 + k.path.length * colW;
      const hit = !hidden && !k.kids.length && test(k.path);
      ctx.strokeStyle = hit ? '#23885b' : '#9aa5b1'; ctx.lineWidth = hit ? 2 : 1.2;
      ctx.beginPath(); ctx.moveTo(node.path.length ? x + 14 : x, node.y); ctx.lineTo(kx - 14, k.y); ctx.stroke();
      paint(k);
    }
    if (node.path.length) {
      const it = node.path[node.path.length - 1];
      ctx.fillStyle = state.sc === 'lot' ? (it.v ? '#d0402b' : '#1f2933') : state.sc === 'coin' ? (it.v ? '#1f7ad1' : '#1f2933') : '#1f2933';
      ctx.textAlign = 'center'; ctx.fillText(it.label, x, node.y);
    } else { ctx.fillStyle = '#1f2933'; ctx.beginPath(); ctx.arc(x, node.y, 3, 0, Math.PI * 2); ctx.fill(); }
    if (!node.kids.length) {
      const hit = !hidden && test(node.path);
      const tx = x + 30;
      ctx.textAlign = 'left';
      if (hit) { ctx.fillStyle = 'rgba(35,136,91,0.14)'; ctx.fillRect(tx - 6, node.y - rowH / 2 + 2, 110, rowH - 4); }
      ctx.fillStyle = hit ? '#23885b' : '#5b6672';
      ctx.fillText(leafText(node.path), tx, node.y);
    }
  }
  paint(root);
}

function update() {
  const { leaves } = build(), hidden = lesson.answer !== 'show', sc = state.sc;
  $('scSel').value = sc; $('scSel').disabled = lesson.lock;
  const nInfo = { coin: ['硬貨の枚数', 1, 4], card: ['カードの枚数', 3, 6], lot: ['くじの本数', 2, 6] }[sc];
  state.n[sc] = Math.min(nInfo[2], Math.max(nInfo[1], state.n[sc]));
  $('nName').textContent = nInfo[0]; $('nR').min = nInfo[1]; $('nR').max = nInfo[2];
  $('nR').value = state.n[sc]; $('nV').textContent = state.n[sc];
  $('aRow').hidden = sc !== 'lot';
  state.a = Math.min(state.a, state.n.lot - 1);
  $('aR').max = state.n.lot - 1; $('aR').value = state.a; $('aV').textContent = state.a;
  $('repSeg').hidden = sc === 'coin' || (sc === 'card' && state.set);
  document.querySelectorAll('#repSeg button').forEach((b) => b.classList.toggle('active', (b.dataset.r === '1') === state.rep));
  $('setRow').hidden = sc !== 'card'; $('setChk').checked = state.set;
  for (const el of [$('nR'), $('aR'), $('setChk'), ...document.querySelectorAll('#repSeg button')]) el.disabled = lesson.lock;
  let evs = EVENTS[sc];
  if (sc === 'card' && state.set) evs = evs.filter(([k]) => k === 'sumEven' || k === 'has1');
  if (!evs.some(([k]) => k === state.ev[sc])) state.ev[sc] = evs[0][0];
  $('evSel').innerHTML = evs.map(([k, t]) => `<option value="${k}">${t.replace('□', 'k')}</option>`).join('');
  $('evSel').value = state.ev[sc];
  $('kRow').hidden = !(sc === 'coin' && state.ev.coin === 'k');
  $('kR').max = state.n.coin; state.k = Math.min(state.k, state.n.coin); $('kR').value = state.k; $('kV').textContent = state.k;
  const its = items();
  const desc = sc === 'coin' ? `硬貨を ${state.n.coin} 枚投げる` : sc === 'card' ? `1〜${state.n.card} のカードから${state.set ? '2枚を同時にひく' : `1枚ずつ2回ひく（${state.rep ? '1回目を戻す' : '戻さない'}）`}` : `${state.n.lot} 本中 ${state.a} 本が当たりのくじを、A→B の順にひく（${state.rep ? 'A がひいたくじを戻す' : '戻さない'}）`;
  $('title').textContent = desc;
  const fav = leaves.filter(test).length, tot = leaves.length;
  const evName = (EVENTS[sc].find(([k]) => k === state.ev[sc])[1]).replace('□', String(state.k));
  const how = sc === 'coin' ? `2 を ${state.n.coin} 回かけて ${tot} 通り` : replace() ? `${its.length} × ${its.length} ＝ ${tot} 通り` : state.set ? `${tot} 通り（同じ組を1回だけ数える）` : `${its.length} × ${its.length - 1} ＝ ${tot} 通り`;
  $('res').innerHTML = `起こりうる場合：${how}<br>${evName}場合：<b></b><br>確率：<b></b>`;
  const bs = $('res').querySelectorAll('b');
  hideable(bs[0], `${fav} 通り`, hidden);
  hideable(bs[1], `${fav}/${tot}${frac(fav, tot) !== `${fav}/${tot}` ? ` ＝ ${frac(fav, tot)}` : ''}（≒ ${fmt(fav / tot, 3)}）`, hidden);
  const rel = state.trials ? state.hits / state.trials : 0;
  $('exp').innerHTML = state.trials ? `${state.trials} 回中 ${state.hits} 回 → 相対度数 ${fmt(rel, 3)}${state.last ? `<br><small>最後の結果：${leafText(state.last)}</small>` : ''}` : 'ボタンを押すと、実際にランダムにひいてみます。';
  $('treeStage').classList.toggle('covered', lesson.tree !== 'show');
  draw();
}

function trial(n) {
  const its = items(), D = depth();
  for (let i = 0; i < n; i++) {
    let path = [];
    if (state.sc === 'card' && state.set) {
      const pool = its.slice(); path = [];
      for (let j = 0; j < 2; j++) path.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
      path.sort((a, b) => a.v - b.v);
    } else {
      for (let j = 0; j < D; j++) { const pool = replace() ? its : its.filter((x) => !path.includes(x)); path.push(pool[Math.floor(Math.random() * pool.length)]); }
    }
    state.trials++; if (test(path)) state.hits++; state.last = path;
  }
  update();
}
const resetTrials = () => { state.trials = 0; state.hits = 0; state.last = null; };

$('scSel').addEventListener('change', (e) => { state.sc = e.target.value; resetTrials(); update(); });
$('nR').addEventListener('input', (e) => { state.n[state.sc] = Number(e.target.value); resetTrials(); update(); });
$('aR').addEventListener('input', (e) => { state.a = Number(e.target.value); resetTrials(); update(); });
$('kR').addEventListener('input', (e) => { state.k = Number(e.target.value); resetTrials(); update(); });
document.querySelectorAll('#repSeg button').forEach((b) => b.addEventListener('click', () => { state.rep = b.dataset.r === '1'; resetTrials(); update(); }));
$('setChk').addEventListener('change', (e) => { state.set = e.target.checked; resetTrials(); update(); });
$('evSel').addEventListener('change', (e) => { state.ev[state.sc] = e.target.value; resetTrials(); update(); });
$('t1').addEventListener('click', () => trial(1));
$('t100').addEventListener('click', () => trial(100));
$('t1000').addEventListener('click', () => trial(1000));
$('tReset').addEventListener('click', () => { resetTrials(); update(); });
new ResizeObserver(() => draw()).observe(document.querySelector('.sim'));
update();

window.Steps.init('probability-tree', (v, { entered }) => {
  if (entered) {
    if (v.scene) state.sc = v.scene;
    const n = Number(v.n);
    if (v.n !== null && v.n !== '' && Number.isFinite(n)) state.n[state.sc] = Math.round(n);
    if (v.replace === 'yes') state.rep = true; else if (v.replace === 'no') state.rep = false;
    if (v.event) state.ev[state.sc] = v.event;
    resetTrials();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  lesson.tree = v.tree;
  update();
});
