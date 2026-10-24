'use strict';

/*
 * 素因数分解と約数（中1 A(1) 素数・素因数分解）
 * 数を選び、因数の木を自分で枝分かれさせて（または、わり算をくり返して）素因数分解する。
 * どの素数から分けても、最後に出てくる素数の組は同じになる（素因数分解の一意性）。
 * 素因数の組み合わせで約数の表をつくり、約数の個数・平方数にするためにかける数を考える。
 */

const { hideable, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const SUP = (n) => String(n).split('').map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('');
const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31];

const state = { n: 360, method: 'tree', tree: null, sel: null, ladder: [] };
const lesson = { answer: 'show', nLock: false };

const isPrime = (n) => { if (n < 2) return false; for (let p = 2; p * p <= n; p++) if (n % p === 0) return false; return true; };
function factor(n) {
  const f = [];
  for (let p = 2; p * p <= n; p++) { let e = 0; while (n % p === 0) { n /= p; e++; } if (e) f.push([p, e]); }
  if (n > 1) f.push([n, 1]);
  return f;
}
const facStr = (f) => f.map(([p, e]) => `${p}${e > 1 ? SUP(e) : ''}`).join(' × ');

function reset() { state.tree = { v: state.n, kids: null }; state.sel = isPrime(state.n) ? null : state.tree; state.ladder = [state.n]; $('msg').textContent = ''; }
const leaves = (t, out = []) => { if (!t.kids) out.push(t); else t.kids.forEach((k) => leaves(k, out)); return out; };
const done = () => (state.method === 'tree' ? leaves(state.tree).every((l) => isPrime(l.v)) : isPrime(state.ladder[state.ladder.length - 1]) || state.ladder[state.ladder.length - 1] === 1);

function split(p) {
  const msg = $('msg');
  msg.className = 'msg';
  if (state.method === 'tree') {
    const node = state.sel;
    if (!node) { msg.textContent = '分ける数（赤い丸）を押して選んでください'; return; }
    if (node.v % p !== 0) { msg.textContent = `${node.v} は ${p} でわり切れません`; return; }
    if (node.v === p) { msg.textContent = `${p} は素数なので、これ以上分けられません`; return; }
    node.kids = [{ v: p, kids: null }, { v: node.v / p, kids: null }];
    state.sel = leaves(state.tree).find((l) => !isPrime(l.v)) || null;
  } else {
    const last = state.ladder[state.ladder.length - 1];
    if (last % p !== 0) { msg.textContent = `${last} は ${p} でわり切れません`; return; }
    if (last === p) { state.ladder.push(1); }
    else state.ladder.push(last / p);
    state.ladder.divs = (state.ladder.divs || []).concat([p]);
  }
  msg.textContent = '';
  if (done()) { msg.className = 'msg ok'; msg.textContent = 'すべて素数になりました！'; }
  update();
}
function autoAll() {
  let guard = 0;
  while (!done() && guard++ < 50) {
    if (state.method === 'tree') {
      const node = leaves(state.tree).find((l) => !isPrime(l.v));
      state.sel = node;
      split(factor(node.v)[0][0]);
    } else {
      const last = state.ladder[state.ladder.length - 1];
      split(factor(last)[0][0]);
    }
  }
}

// ---------- かく ----------
const canvas = $('plane');
let hits = [];
function draw() {
  const r = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, Math.round(r.width * dpr)); canvas.height = Math.max(1, Math.round(r.height * dpr));
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, r.width, r.height);
  const W = r.width, H = r.height;
  hits = [];
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (state.method === 'tree') {
    // 葉に順番をつけて x を決める
    const depth = (t) => (t.kids ? 1 + Math.max(...t.kids.map(depth)) : 0);
    const D = depth(state.tree);
    const nLeaves = leaves(state.tree).length;
    let k = 0;
    const pos = new Map();
    const place = (t, d) => {
      if (!t.kids) { pos.set(t, { x: (k + 0.5) / nLeaves, d }); k++; return; }
      t.kids.forEach((c) => place(c, d + 1));
      const xs = t.kids.map((c) => pos.get(c).x);
      pos.set(t, { x: (Math.min(...xs) + Math.max(...xs)) / 2, d });
    };
    place(state.tree, 0);
    const dy = Math.min(70, (H - 60) / Math.max(1, D));
    const R = Math.min(24, Math.max(15, W / (nLeaves * 2.6)));
    const P = (t) => { const p = pos.get(t); return [24 + p.x * (W - 48), 34 + p.d * dy]; };
    const walk = (t) => {
      if (t.kids) for (const c of t.kids) { const [x1, y1] = P(t), [x2, y2] = P(c); ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x1, y1 + R * 0.8); ctx.lineTo(x2, y2 - R * 0.8); ctx.stroke(); walk(c); }
    };
    walk(state.tree);
    const all = [];
    const collect = (t) => { all.push(t); if (t.kids) t.kids.forEach(collect); };
    collect(state.tree);
    for (const t of all) {
      const [x, y] = P(t);
      const prime = isPrime(t.v), leaf = !t.kids;
      ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2);
      ctx.fillStyle = leaf ? (prime ? '#e3effb' : '#fdeee6') : '#fff';
      ctx.fill();
      ctx.lineWidth = t === state.sel ? 4 : 2;
      ctx.strokeStyle = leaf ? (prime ? '#1f7ad1' : '#d0402b') : '#c3cad1';
      ctx.stroke();
      ctx.fillStyle = '#1f2933';
      ctx.font = `700 ${t.v >= 1000 ? 13 : t.v >= 100 ? 15 : 17}px ${FONT}`;
      ctx.fillText(String(t.v), x, y + 1);
      if (leaf && !prime) hits.push({ x, y, r: R + 4, t });
    }
  } else {
    // はしご（すだれ算）
    const L = state.ladder, divs = L.divs || [];
    const row = Math.min(46, (H - 30) / Math.max(1, L.length));
    const x0 = W / 2 - 40;
    ctx.font = `700 22px ${FONT}`;
    for (let i = 0; i < L.length; i++) {
      const y = 26 + i * row;
      ctx.fillStyle = '#1f2933';
      ctx.textAlign = 'left';
      ctx.fillText(String(L[i]), x0 + 10, y);
      if (i < divs.length) {
        ctx.fillStyle = '#1f7ad1';
        ctx.textAlign = 'right';
        ctx.fillText(String(divs[i]), x0 - 12, y);
        ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x0, y - row * 0.45); ctx.lineTo(x0, y + row * 0.45); ctx.lineTo(x0 + 120, y + row * 0.45); ctx.stroke();
      }
    }
    ctx.textAlign = 'left';
    ctx.font = `14px ${FONT}`;
    ctx.fillStyle = '#5b6672';
    ctx.fillText('左の数（わった素数）と、いちばん下の数をかけ合わせる', 16, H - 14);
  }
}

// ---------- 表示 ----------
function update() {
  const hidden = lesson.answer !== 'show';
  $('nRange').value = state.n;
  $('nRange').disabled = lesson.nLock;
  $('randBtn').disabled = lesson.nLock;
  $('nVal').textContent = state.n;
  document.querySelectorAll('#methodSeg button').forEach((b) => b.classList.toggle('active', b.dataset.m === state.method));
  $('pickLabel').textContent = state.method === 'tree' ? 'まだ分けられる数（赤い丸）を押してから、わる素数を選ぶ' : 'いちばん下の数をわる素数を選ぶ';
  $('primes').innerHTML = PRIMES.map((p) => `<button class="btn" type="button" data-p="${p}">${p}</button>`).join('');
  $('primes').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => split(Number(b.dataset.p))));
  const f = factor(state.n);
  const fin = done();
  if (isPrime(state.n)) $('result').textContent = `${state.n} は素数です`;
  else if (fin) {
    const ps = state.method === 'tree' ? leaves(state.tree).map((l) => l.v) : (state.ladder.divs || []).concat(state.ladder[state.ladder.length - 1] === 1 ? [] : [state.ladder[state.ladder.length - 1]]);
    ps.sort((a, b) => a - b);
    $('result').innerHTML = `${state.n} ＝ ${ps.join(' × ')} ＝ ${facStr(f)}`;
  } else $('result').innerHTML = `${state.n} ＝ <span style="color:#5b6672">（分けている途中）</span>`;

  // 約数の表（素因数が2種類まではマス目の表、それ以上は一覧）
  const t = $('divTable');
  const cnt = f.reduce((m, [, e]) => m * (e + 1), 1);
  if (f.length === 2) {
    const [[p, a], [q, b]] = f;
    let html = `<tr><th>×</th>${Array.from({ length: b + 1 }, (_, j) => `<th>${q}${j > 1 ? SUP(j) : j === 1 ? '' : '⁰'}</th>`).join('')}</tr>`;
    for (let i = 0; i <= a; i++) html += `<tr><th>${p}${i > 1 ? SUP(i) : i === 1 ? '' : '⁰'}</th>${Array.from({ length: b + 1 }, (_, j) => `<td class="d">${p ** i * q ** j}</td>`).join('')}</tr>`;
    t.innerHTML = html;
  } else {
    let ds = [1];
    for (const [p, e] of f) { const nx = []; for (const d of ds) for (let k = 0; k <= e; k++) nx.push(d * p ** k); ds = nx; }
    ds.sort((x, y) => x - y);
    t.innerHTML = `<tr>${ds.slice(0, 60).map((d) => `<td class="d">${d}</td>`).join('')}${ds.length > 60 ? '<td>…</td>' : ''}</tr>`;
  }
  t.querySelectorAll('td.d').forEach((td) => { const v = td.textContent; hideable(td, v, hidden); });
  $('divInfo').innerHTML = `約数の個数 ＝ ${f.map(([p, e]) => `(${p} の指数 ${e} ＋ 1)`).join(' × ')} ＝ <b></b>`;
  hideable($('divInfo').querySelector('b'), `${cnt} 個`, hidden);
  // 平方数
  const odd = f.filter(([, e]) => e % 2 === 1).map(([p]) => p);
  const k = odd.reduce((m, p) => m * p, 1);
  $('square').innerHTML = k === 1 ? `${state.n} はすでに平方数（${Math.round(Math.sqrt(state.n))}²）です。どの素数の指数も偶数。`
    : `指数が奇数の素数：${odd.join('・')}<br>${state.n} に <b></b> をかけると平方数 <b></b>、${state.n} を <b></b> でわっても平方数 <b></b>`;
  if (k !== 1) {
    const bs = $('square').querySelectorAll('b');
    hideable(bs[0], String(k), hidden);
    hideable(bs[1], `${state.n * k}（＝${Math.round(Math.sqrt(state.n * k))}²）`, hidden);
    hideable(bs[2], String(k), hidden);
    hideable(bs[3], `${state.n / k}（＝${Math.round(Math.sqrt(state.n / k))}²）`, hidden);
  }
  draw();
}

// ---------- 操作 ----------
canvas.addEventListener('pointerdown', (e) => {
  const r = canvas.getBoundingClientRect();
  const x = e.clientX - r.left, y = e.clientY - r.top;
  const h = hits.find((q) => Math.hypot(q.x - x, q.y - y) < q.r);
  if (h) { state.sel = h.t; $('msg').textContent = ''; update(); }
});
$('nRange').addEventListener('input', (e) => { state.n = Number(e.target.value); reset(); update(); });
$('randBtn').addEventListener('click', () => {
  // 素因数が3つ以上ある、ほどよい数を選ぶ
  let n;
  do { n = 12 + Math.floor(Math.random() * 989); } while (factor(n).reduce((s, [, e]) => s + e, 0) < 3 || factor(n).some(([p]) => p > 31));
  state.n = n; reset(); update();
});
$('autoBtn').addEventListener('click', autoAll);
$('resetBtn').addEventListener('click', () => { reset(); update(); });
document.querySelectorAll('#methodSeg button').forEach((b) => b.addEventListener('click', () => { state.method = b.dataset.m; reset(); update(); }));
reset();
new ResizeObserver(() => draw()).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('prime-factorization', (v, { entered }) => {
  if (entered) {
    const n = Number(v.n);
    if (v.n !== null && v.n !== '' && Number.isFinite(n) && n >= 2) state.n = Math.min(1000, Math.round(n));
    if (v.method) state.method = v.method;
    reset();
    if (v.auto) autoAll();
  }
  lesson.nLock = !!v.nLock;
  lesson.answer = v.answer;
  update();
});
