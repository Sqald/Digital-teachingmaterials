'use strict';

/*
 * 整数の計算機（中1 素因数分解・数A 整数の性質・計算ツール）
 * 整数を入れると、素因数分解・約数の個数と総和・約数の一覧・n 進法の表し方を求める。
 * 2つ入れると、最大公約数・最小公倍数を素因数のベン図とユークリッドの互除法で求める。
 */

const { hideable, fmt } = window.Plot;
const $ = (id) => document.getElementById(id);
const MAX = 1e12;
const SUP = (n) => String(n).split('').map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('');

const state = { a: '360', b: '84', n: 2 };
const lesson = { answer: 'show', numLock: false };

function factor(n) {
  const f = [];
  for (let p = 2; p * p <= n; p += p === 2 ? 1 : 2) {
    let e = 0;
    while (n % p === 0) { n /= p; e++; }
    if (e) f.push([p, e]);
  }
  if (n > 1) f.push([n, 1]);
  return f;
}
const facStr = (f) => (f.length ? f.map(([p, e]) => `${p}${e > 1 ? SUP(e) : ''}`).join(' × ') : '1');
function divisors(f) {
  let ds = [1];
  for (const [p, e] of f) {
    const next = [];
    for (const d of ds) { let q = 1; for (let k = 0; k <= e; k++) { next.push(d * q); q *= p; } }
    ds = next;
  }
  return ds.sort((x, y) => x - y);
}
const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
function read(s) {
  const t = String(s || '').normalize('NFKC').replace(/[,\s]/g, '');
  if (t === '') return { v: null };
  if (!/^\d+$/.test(t)) return { err: '正の整数を入れてください' };
  const v = Number(t);
  if (v < 1) return { err: '1 以上の整数を入れてください' };
  if (v > MAX) return { err: `${MAX.toLocaleString()} までの数にしてください` };
  return { v };
}

// ---------- ベン図 ----------
function drawVenn(fa, fb, a, b, hidden) {
  const c = $('venn');
  const r = c.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  c.width = Math.max(1, Math.round(r.width * dpr)); c.height = Math.max(1, Math.round(r.height * dpr));
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, r.width, r.height);
  const W = r.width, H = r.height;
  if (!fb) return;
  const R = Math.min(H * 0.44, W * 0.27);
  const cx1 = W / 2 - R * 0.62, cx2 = W / 2 + R * 0.62, cy = H / 2;
  ctx.lineWidth = 2;
  ctx.fillStyle = 'rgba(31,122,209,0.12)'; ctx.strokeStyle = '#1f7ad1';
  ctx.beginPath(); ctx.arc(cx1, cy, R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(226,112,58,0.12)'; ctx.strokeStyle = '#e2703a';
  ctx.beginPath(); ctx.arc(cx2, cy, R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.font = `700 15px ${window.Plot.FONT}`;
  ctx.fillStyle = '#1f7ad1'; ctx.textAlign = 'center';
  ctx.fillText(`a ＝ ${a}`, cx1 - R * 0.35, cy - R - 6 < 14 ? 14 : cy - R + 18);
  ctx.fillStyle = '#e2703a';
  ctx.fillText(`b ＝ ${b}`, cx2 + R * 0.35, cy - R - 6 < 14 ? 14 : cy - R + 18);
  // 素因数を1つずつ並べる
  const ma = new Map(fa), mb = new Map(fb);
  const primes = [...new Set([...ma.keys(), ...mb.keys()])].sort((x, y) => x - y);
  const onlyA = [], both = [], onlyB = [];
  for (const p of primes) {
    const ea = ma.get(p) || 0, eb = mb.get(p) || 0, m = Math.min(ea, eb);
    for (let k = 0; k < m; k++) both.push(p);
    for (let k = m; k < ea; k++) onlyA.push(p);
    for (let k = m; k < eb; k++) onlyB.push(p);
  }
  const put = (arr, x, w) => {
    const per = Math.max(1, Math.floor(w / 30));
    arr.forEach((p, i) => {
      const row = Math.floor(i / per), col = i % per, n = Math.min(per, arr.length - row * per);
      const px = x + (col - (n - 1) / 2) * 30, py = cy + (row - (Math.ceil(arr.length / per) - 1) / 2) * 26;
      ctx.fillStyle = '#1f2933';
      ctx.font = `700 ${p > 999 ? 12 : 17}px ${window.Plot.FONT}`;
      ctx.fillText(String(p), px, py + 6);
    });
  };
  if (hidden) {
    ctx.fillStyle = '#5b6672'; ctx.font = `700 22px ${window.Plot.FONT}`;
    for (const x of [cx1 - R * 0.55, W / 2, cx2 + R * 0.55]) ctx.fillText('？', x, cy + 8);
    return;
  }
  put(onlyA, cx1 - R * 0.55, R * 0.7);
  put(both, W / 2, R * 0.6);
  put(onlyB, cx2 + R * 0.55, R * 0.7);
}

// ---------- 表示 ----------
function update() {
  for (const k of ['a', 'b']) {
    const el = $(`${k}In`);
    if (document.activeElement !== el) el.value = state[k];
    el.disabled = lesson.numLock;
  }
  const hidden = lesson.answer !== 'show';
  const A = read(state.a), B = read(state.b);
  $('err').textContent = A.err ? `a：${A.err}` : B.err ? `b：${B.err}` : '';
  const a = A.v, b = B.v;
  $('nRange').value = state.n;
  $('nVal').textContent = `${state.n} 進法`;
  if (!a) { $('fac').textContent = ''; $('gl').innerHTML = ''; $('divs').innerHTML = ''; $('divInfo').textContent = ''; $('bases').innerHTML = ''; drawVenn(null, null); return; }
  const fa = factor(a), fb = b ? factor(b) : null;
  $('fac').innerHTML = `${a} ＝ <b></b>${b ? `<br>${b} ＝ <b></b>` : ''}`;
  const fbs = $('fac').querySelectorAll('b');
  hideable(fbs[0], facStr(fa), hidden);
  if (b) hideable(fbs[1], facStr(fb), hidden);

  // 約数
  const da = divisors(fa);
  const cnt = fa.reduce((m, [, e]) => m * (e + 1), 1);
  const sum = da.reduce((s, d) => s + d, 0);
  $('divInfo').innerHTML = `a の約数の個数 ＝ ${fa.map(([, e]) => `(${e}＋1)`).join(' × ') || '1'} ＝ <b></b>、約数の総和 ＝ <b></b>${fa.length === 1 && fa[0][1] === 1 ? '<br>a は素数' : ''}`;
  const dbs = $('divInfo').querySelectorAll('b');
  hideable(dbs[0], `${cnt} 個`, hidden);
  hideable(dbs[1], sum.toLocaleString(), hidden);
  const common = b ? new Set(divisors(fb)) : new Set();
  $('divs').innerHTML = hidden ? '' : da.slice(0, 240).map((d) => `<span class="${common.has(d) ? 'c' : ''}">${d}</span>`).join('') + (da.length > 240 ? '<span>…</span>' : '');

  // 最大公約数・最小公倍数
  $('vennStage').hidden = !b; $('vennLabel').hidden = !b; $('euPanel').hidden = !b;
  if (b) {
    const g = gcd(a, b), l = (a / g) * b;
    $('gl').innerHTML = `最大公約数 ＝ まん中の素因数の積 ＝ <b></b><br>最小公倍数 ＝ 図の中のすべての素因数の積 ＝ <b></b>${g === 1 ? '<br>a と b は互いに素' : ''}<br><span class="note">a × b ＝ 最大公約数 × 最小公倍数（${(a * b).toLocaleString()}）</span>`;
    const gb = $('gl').querySelectorAll('b');
    hideable(gb[0], g.toLocaleString(), hidden);
    hideable(gb[1], l.toLocaleString(), hidden);
    // 互除法
    const rows = [];
    let x = Math.max(a, b), y = Math.min(a, b);
    while (y && rows.length < 40) { rows.push(`${x} ＝ ${y} × ${Math.floor(x / y)} ＋ ${x % y}`); [x, y] = [y, x % y]; }
    $('eu').innerHTML = rows.map((r) => `<div>${r}</div>`).join('') + '<div>余りが 0 になる直前の割る数が最大公約数 → <b></b></div>';
    hideable($('eu').querySelector('b'), String(g), hidden);
  } else $('gl').innerHTML = '';
  drawVenn(fa, fb, a, b, hidden);

  // n 進法
  const rows = [];
  let q = a;
  const steps = [];
  while (q > 0 && steps.length < 60) { steps.push(`${q} ÷ ${state.n} ＝ ${Math.floor(q / state.n)} あまり ${(q % state.n).toString(state.n).toUpperCase()}`); q = Math.floor(q / state.n); }
  rows.push([`${state.n} 進法`, `<b></b><sub>(${state.n})</sub>`]);
  rows.push(['求め方（割り算をくり返して、あまりを下から読む）', steps.slice(0, 12).join('<br>') + (steps.length > 12 ? '<br>…' : '')]);
  rows.push(['2 進法', `${a.toString(2)}<sub>(2)</sub>`]);
  rows.push(['16 進法', `${a.toString(16).toUpperCase()}<sub>(16)</sub>`]);
  $('bases').innerHTML = rows.map(([h, v]) => `<tr><th>${h}</th></tr><tr><td>${v}</td></tr>`).join('');
  hideable($('bases').querySelector('b'), a.toString(state.n).toUpperCase(), hidden);
  if (hidden) $('bases').querySelectorAll('tr').forEach((tr, i) => { if (i > 1) tr.hidden = true; });
}

$('aIn').addEventListener('input', (e) => { state.a = e.target.value; update(); });
$('bIn').addEventListener('input', (e) => { state.b = e.target.value; update(); });
$('nRange').addEventListener('input', (e) => { state.n = Number(e.target.value); update(); });
new ResizeObserver(() => update()).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('number-calculator', (v, { entered }) => {
  if (entered) {
    if (v.a !== null && v.a !== '' && Number.isFinite(Number(v.a))) state.a = String(Math.round(Number(v.a)));
    if (v.b !== null && v.b !== '' && Number.isFinite(Number(v.b))) state.b = String(Math.round(Number(v.b)));
    else if (v.single) state.b = '';
    const n = Number(v.base);
    if (v.base !== null && v.base !== '' && Number.isFinite(n)) state.n = Math.min(16, Math.max(2, Math.round(n)));
  }
  lesson.numLock = !!v.numLock;
  lesson.answer = v.answer;
  update();
});
