'use strict';

/*
 * 時計の上で見る 鍵交換と公開鍵暗号
 * 「p でわったあまり」の数を円（時計）にならべ、かけ算 1 回ごとに矢印でとぶようすを見せる。
 *   DH：1 から g を a 回かけると A。もらった数を自分の秘密の回数だけかけると、2 人とも同じ点 K に着く。
 *   RSA：1 から m を e 回かけると c。c を d 回かけると m にもどる。
 * 盗聴者は本当に 1 つずつためす（DH は離散対数の総当たり、RSA は n をわってみる素因数分解）。
 * 「かけ算にしてみる」で、べき乗のかわりに g × a を使うと、点が規則正しくならび、逆算が一瞬でできてしまうことを見せる。
 * 数は小さい（p ≦ 211、n ≦ 899）。ふつうの数で計算できる。
 */
const { $, esc, canvas } = window.Kit;
const { redrawer } = window.Plot;

// ---------- 数の計算 ----------
const isPrime = (n) => { if (!Number.isInteger(n) || n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
// 素数でない値が来たら、動かした向きにある一番近い素数にする（矢印キーで 1 ずつ動かしても止まらないように）
function primeToward(v, cur, lo, hi) {
  v = Math.min(hi, Math.max(lo, Math.round(v)));
  if (isPrime(v)) return v;
  if (v > cur) { for (let x = v; x <= hi; x++) if (isPrime(x)) return x; }
  for (let x = v; x >= lo; x--) if (isPrime(x)) return x;
  for (let x = v; x <= hi; x++) if (isPrime(x)) return x;
  return cur;
}
const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
// a × x を m でわると 1 あまる x（なければ null）。ユークリッドの互除法
function inv(a, m) {
  let r0 = m, r1 = ((a % m) + m) % m, s0 = 0, s1 = 1;
  while (r1) { const q = Math.floor(r0 / r1); [r0, r1] = [r1, r0 - q * r1]; [s0, s1] = [s1, s0 - q * s1]; }
  return r0 === 1 ? ((s0 % m) + m) % m : null;
}
const powmod = (b, e, m) => { let r = 1 % m; b %= m; while (e > 0) { if (e % 2) r = (r * b) % m; b = (b * b) % m; e = Math.floor(e / 2); } return r; };
// 1 から base を k 回「かける」（mult のときは 0 から k 回「たす」）道のり
function walk(base, k, N, add) {
  const s = [add ? 0 : 1 % N];
  for (let i = 0; i < k; i++) s.push(add ? (s[i] + base) % N : (s[i] * base) % N);
  return s;
}
function order(g, p) { let x = g % p, k = 1; while (x !== 1 && k < p) { x = (x * g) % p; k++; } return k; }
function primRoot(p) { for (let g = 2; g < p; g++) if (order(g, p) === p - 1) return g; return 2; }

// ---------- 状態 ----------
const S = {
  mode: 'dh',
  dh: { p: 23, g: 5, a: 6, b: 15, mult: false },
  rsa: { p: 5, q: 11, e: 3, m: 8, all: false, word: 'HELLO' },
  ph: 0, k: 0, playing: false, revealed: true,
};
const lesson = { answer: 'show' };
const hidden = () => lesson.answer === 'hide' && !S.revealed;
const C = { A: '#d0402b', B: '#1f6fd1', eve: '#e08a00', g: '#b88a00', K: '#7a3fb0', gray: '#8a96a3' };

function modelDH() {
  const { p, g, a, b, mult } = S.dh;
  const sA = walk(g, a, p, mult), sB = walk(g, b, p, mult), A = sA[a], B = sB[b];
  const kA = walk(B, a, p, mult), kB = walk(A, b, p, mult), K = kA[a];
  const ord = mult ? p : order(g, p);
  let eveX = 1, eveSeq = [mult ? 0 : 1], ginv = null;
  if (mult) { ginv = inv(g, p); eveX = (A * ginv) % p; }
  else { let x = 1; for (let i = 1; i <= p; i++) { x = (x * g) % p; eveSeq.push(x); if (x === A) { eveX = i; break; } } }
  const phases = [
    { id: 'pub', label: '① 公開する', L: 0 },
    { id: 'A', label: '② A さんの計算', L: a },
    { id: 'B', label: '③ B さんの計算', L: b },
    { id: 'swap', label: '④ 交換する', L: 1 },
    { id: 'key', label: '⑤ 鍵をつくる', L: Math.max(a, b) },
    { id: 'eve', label: '⑥ 盗聴者がさがす', L: mult ? 1 : eveX, eve: true },
  ];
  return { kind: 'dh', N: p, p, g, a, b, mult, sA, sB, A, B, kA, kB, K, ord, eveX, eveSeq, ginv, phases };
}
function modelRSA() {
  const { p, q, e, m, all } = S.rsa;
  const n = p * q, phi = (p - 1) * (q - 1), same = p === q, g = gcd(e, phi), valid = !same && g === 1;
  const d = valid ? inv(e, phi) : null;
  const sE = walk(m, e, n, false), c = sE[e];
  const sD = d !== null ? walk(c, d, n, false) : [1], m2 = d !== null ? sD[d] : null;
  const tries = [];
  for (let k = 2; k * k <= n; k++) { tries.push({ k, r: n % k }); if (n % k === 0) break; }
  const f = tries.length && tries[tries.length - 1].r === 0 ? tries[tries.length - 1].k : null;
  const map = [], hits = new Array(n).fill(0);
  for (let x = 0; x < n; x++) { map.push(powmod(x, e, n)); hits[map[x]]++; }
  const phases = [
    { id: 'keys', label: '① 鍵をつくる', L: 0 },
    { id: 'enc', label: '② 暗号にする', L: e },
    { id: 'send', label: '③ 送る', L: 1 },
    { id: 'dec', label: '④ 元にもどす', L: d ?? 0 },
    { id: 'eve', label: '⑤ 盗聴者が破る', L: tries.length, eve: true },
  ];
  return { kind: 'rsa', N: n, p, q, n, phi, e, m, all, same, g, valid, d, sE, c, sD, m2, tries, f, map, hits, phases };
}
const model = () => (S.mode === 'dh' ? modelDH() : modelRSA());
const idx = (M, id) => M.phases.findIndex((x) => x.id === id);
function prog(M, id) { const i = idx(M, id), L = M.phases[i].L; return i < S.ph ? L : i === S.ph ? Math.min(S.k, L) : 0; }
function done(M, id) { const i = idx(M, id); return i < S.ph || (i === S.ph && S.k >= M.phases[i].L); }

// ---------- 文字の表し方 ----------
const sup = (b, e) => `${b}<sup>${e}</sup>`;
const hide = (v) => (hidden() ? '<span class="hid" data-open title="押すと開きます">？</span>' : `<b>${v}</b>`);
function seqHTML(s, mark) {
  const out = s.length > 18 ? [...s.slice(0, 13).map((v, i) => [v, i]), ['…', -1], ...s.slice(-4).map((v, i) => [v, s.length - 4 + i])] : s.map((v, i) => [v, i]);
  return out.map(([v, i]) => (i === s.length - 1 && mark ? `<span class="hit">${v}</span>` : v)).join(' → ');
}

// ---------- 時計をかく ----------
const cvC = $('clock'), cvS = $('scatter');
function arrowHead(ctx, x1, y1, x2, y2, size) {
  const t = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath(); ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - size * Math.cos(t - 0.42), y2 - size * Math.sin(t - 0.42));
  ctx.lineTo(x2 - size * Math.cos(t + 0.42), y2 - size * Math.sin(t + 0.42));
  ctx.closePath(); ctx.fill();
}
// 式を（指数を小さく上に）かく。parts = [[文字, 上つきか, 色]]
function expr(ctx, parts, x, y, size) {
  const w = parts.map(([t, s]) => { ctx.font = `${s ? size * 0.62 : size}px ${window.Kit.FONT}`; return ctx.measureText(t).width; });
  let cx = x - w.reduce((a, b) => a + b, 0) / 2;
  parts.forEach(([t, s, col], i) => {
    ctx.font = `${s ? '' : '700 '}${s ? size * 0.62 : size}px ${window.Kit.FONT}`;
    ctx.fillStyle = col || '#1f2933'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(t, cx, s ? y - size * 0.42 : y); cx += w[i];
  });
  return w.reduce((a, b) => a + b, 0);
}
function bubble(ctx, x, y, text, col) {
  ctx.font = `700 12px ${window.Kit.FONT}`;
  const w = ctx.measureText(text).width + 12, h = 20;
  ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, 6); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y + 0.5);
}

function drawClock() {
  const M = model(), { ctx, W, H } = canvas(cvC), N = M.N;
  const cx = W / 2, cy = H / 2 + 4, R = Math.max(40, Math.min(W, H) / 2 - 58);
  const ang = (v) => -Math.PI / 2 + (2 * Math.PI * v) / N;
  const P = (v, r = R) => [cx + r * Math.cos(ang(v)), cy + r * Math.sin(ang(v))];
  const curPh = M.phases[S.ph].id;

  // 円と目もり
  ctx.strokeStyle = '#dde3e9'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
  const step = N <= 30 ? 1 : N <= 70 ? 5 : N <= 150 ? 10 : N <= 400 ? 25 : 50;
  ctx.fillStyle = '#9aa5b1';
  for (let v = 0; v < N; v++) { const [x, y] = P(v); ctx.beginPath(); ctx.arc(x, y, N <= 100 ? 2.2 : 1.3, 0, 7); ctx.fill(); }
  ctx.font = `${N <= 30 ? 12 : 10.5}px ${window.Kit.FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#5b6672';
  for (let v = 0; v < N; v += step) { const [x, y] = P(v, R + 13); ctx.fillText(String(v), x, y); }

  // すべての矢印（RSA）
  if (M.kind === 'rsa' && M.all) {
    ctx.lineWidth = 1;
    for (let x = 0; x < N; x++) {
      if (M.map[x] === x) continue;
      const [x1, y1] = P(x), [x2, y2] = P(M.map[x]);
      ctx.strokeStyle = 'rgba(90,102,114,0.2)'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    for (let v = 0; v < N; v++) {
      const [x, y] = P(v);
      if (M.hits[v] >= 2) { ctx.fillStyle = '#d0402b'; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 7); ctx.fill(); }
      else if (M.hits[v] === 0) { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#d0402b'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); ctx.stroke(); }
    }
  }

  // 矢印の道のり
  const walkers = [];
  if (M.kind === 'dh') {
    walkers.push({ id: 'A', seq: M.sA, k: prog(M, 'A'), col: C.A });
    walkers.push({ id: 'B', seq: M.sB, k: prog(M, 'B'), col: C.B });
    const kk = prog(M, 'key');
    walkers.push({ id: 'key', seq: M.kA, k: Math.min(kk, M.a), col: C.A, dash: true });
    walkers.push({ id: 'key', seq: M.kB, k: Math.min(kk, M.b), col: C.B, dash: true });
    if (!M.mult) walkers.push({ id: 'eve', seq: M.eveSeq, k: prog(M, 'eve'), col: C.eve });
  } else {
    walkers.push({ id: 'enc', seq: M.sE, k: prog(M, 'enc'), col: C.A });
    if (M.d !== null) walkers.push({ id: 'dec', seq: M.sD, k: prog(M, 'dec'), col: C.B });
  }
  for (const w of walkers) {
    if (!w.k) continue;
    const active = w.id === curPh, faded = !active && ['key', 'eve', 'dec'].includes(curPh);
    ctx.setLineDash(w.dash ? [6, 4] : []);
    for (let i = 0; i < w.k; i++) {
      const [x1, y1] = P(w.seq[i]), [x2, y2] = P(w.seq[i + 1]);
      const age = w.k - 1 - i;
      const al = active ? Math.max(0.16, 1 - age * 0.09) : faded ? 0.12 : 0.4;
      ctx.globalAlpha = al; ctx.strokeStyle = w.col; ctx.fillStyle = w.col; ctx.lineWidth = active && age < 3 ? 2.6 : 1.6;
      if (w.seq[i] === w.seq[i + 1]) { const [lx, ly] = P(w.seq[i], R + 9); ctx.beginPath(); ctx.arc(lx, ly, 8, 0, 7); ctx.stroke(); continue; }
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      if ((active && age < 3) || (!active && !faded && age === 0)) { ctx.setLineDash([]); arrowHead(ctx, x1, y1, x2, y2, 9); ctx.setLineDash(w.dash ? [6, 4] : []); }
    }
    ctx.setLineDash([]); ctx.globalAlpha = faded ? 0.3 : 1;
    for (let i = 1; i <= w.k; i++) { const [x, y] = P(w.seq[i]); ctx.fillStyle = w.col; ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
    if (active) { const [x, y] = P(w.seq[w.k]); ctx.fillStyle = w.col; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill(); ctx.stroke(); }
  }

  // 盗聴者のわり算（RSA）：ためした数に印
  if (M.kind === 'rsa') {
    const ek = prog(M, 'eve');
    for (let i = 0; i < ek; i++) { const t = M.tries[i], [x, y] = P(t.k); ctx.strokeStyle = t.r === 0 ? '#d0402b' : C.eve; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.stroke(); }
  }

  // 名札
  const tags = [];
  const add = (v, text, col) => tags.push({ v, text, col });
  if (M.kind === 'dh') {
    add(M.mult ? 0 : 1, 'スタート', C.gray);
    add(M.g, `g = ${M.g}`, C.g);
    if (done(M, 'A')) add(M.A, `A = ${M.A}`, C.A);
    if (done(M, 'B')) add(M.B, `B = ${M.B}`, C.B);
    if (prog(M, 'key') >= Math.max(M.a, M.b)) add(M.K, hidden() ? '鍵 K = ？' : `鍵 K = ${M.K}`, C.K);
  } else {
    add(1, 'スタート', C.gray);
    add(M.m, `m = ${M.m}`, C.K);
    if (done(M, 'enc')) add(M.c, `c = ${M.c}`, C.A);
    if (M.d !== null && done(M, 'dec')) add(M.m2, hidden() ? 'もどった数 ＝ ？' : `もどった数 ${M.m2}`, C.B);
    if (done(M, 'eve') && M.f) add(M.f, `${M.f} でわり切れた！`, '#d0402b');
  }
  const used = {};
  for (const t of tags) {
    const n = (used[t.v] = (used[t.v] || 0) + 1) - 1;
    const [x, y] = P(t.v, R + 34 + n * 22);
    bubble(ctx, Math.min(W - 50, Math.max(50, x)), Math.min(H - 12, Math.max(12, y)), t.text, t.col);
  }

  // まん中の式
  const center = centerExpr(M);
  if (center.length) {
    const size = Math.max(15, Math.min(26, R / 6.5));
    const lines = center.length, boxH = lines * size * 1.6 + 10;
    ctx.font = `700 ${size}px ${window.Kit.FONT}`;
    let maxW = 0; for (const parts of center) { let w = 0; for (const [t, s] of parts) { ctx.font = `${s ? size * 0.62 : size}px ${window.Kit.FONT}`; w += ctx.measureText(t).width; } maxW = Math.max(maxW, w); }
    ctx.fillStyle = 'rgba(255,255,255,0.88)'; ctx.beginPath(); ctx.roundRect(cx - maxW / 2 - 12, cy - boxH / 2, maxW + 24, boxH, 10); ctx.fill();
    center.forEach((parts, i) => expr(ctx, parts, cx, cy - boxH / 2 + 5 + size * 1.6 * (i + 0.72), size));
  }

  // 凡例
  ctx.font = `12px ${window.Kit.FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const legend = M.kind === 'dh' ? [[C.A, 'A さんの計算'], [C.B, 'B さんの計算'], [C.eve, '盗聴者']] : [[C.A, '暗号にする（e 回）'], [C.B, '元にもどす（d 回）'], [C.eve, '盗聴者']];
  legend.forEach(([col, t], i) => { ctx.fillStyle = col; ctx.fillRect(8, 12 + i * 18, 14, 4); ctx.fillStyle = '#3e4c59'; ctx.fillText(t, 28, 14 + i * 18); });
  ctx.fillStyle = '#5b6672'; ctx.textAlign = 'right';
  ctx.fillText(`${N} でわったあまりの時計（0〜${N - 1}）`, W - 8, 14);
}

function centerExpr(M) {
  const id = M.phases[S.ph].id, k = S.k;
  if (M.kind === 'dh') {
    const { p, g } = M, mul = M.mult;
    const pw = (b, e, r, col) => (mul ? [[`${b} × ${e}`, false, col], [` mod ${p} = ${r}`, false, col]] : [[String(b), false, col], [String(e), true, col], [` mod ${p} = ${r}`, false, col]]);
    if (id === 'pub') return [[[`p = ${p}　g = ${g}`]]];
    if (id === 'A') return [pw(g, prog(M, 'A'), M.sA[prog(M, 'A')], C.A)];
    if (id === 'B') return [pw(g, prog(M, 'B'), M.sB[prog(M, 'B')], C.B)];
    if (id === 'swap') return [[[`A = ${M.A}`, false, C.A], ['　⇄　'], [`B = ${M.B}`, false, C.B]]];
    if (id === 'key') {
      const kk = prog(M, 'key'), ka = Math.min(kk, M.a), kb = Math.min(kk, M.b), end = kk >= Math.max(M.a, M.b) && hidden();
      return [pw(M.B, ka, end ? '？' : M.kA[ka], C.A), pw(M.A, kb, end ? '？' : M.kB[kb], C.B)];
    }
    if (id === 'eve') {
      if (mul) return k ? [[[`a = ${M.A} × ${M.ginv} mod ${p} = ${M.eveX}`, false, C.eve]]] : [[['a = ？', false, C.eve]]];
      const x = prog(M, 'eve');
      return [pw(g, x, M.eveSeq[x], C.eve), [[M.eveSeq[x] === M.A && x ? `A と同じ！ a は ${x}` : `A = ${M.A} になる回数は？`, false, C.eve]]];
    }
  } else {
    const { n } = M;
    const pw = (b, e, r, col) => [[String(b), false, col], [String(e), true, col], [` mod ${n} = ${r}`, false, col]];
    if (id === 'keys') return [[[`n = ${M.p} × ${M.q} = ${n}`]], [[M.valid ? `公開鍵 e = ${M.e}　秘密鍵 d = ${M.d}` : 'この e では d がない', false, M.valid ? '#1f2933' : '#d0402b']]];
    if (id === 'enc') return [pw(M.m, prog(M, 'enc'), M.sE[prog(M, 'enc')], C.A)];
    if (id === 'send') return [[[`c = ${M.c} を送る`, false, C.A]]];
    if (id === 'dec') {
      if (M.d === null) return [[['d がないので、もどせない', false, '#d0402b']]];
      const x = prog(M, 'dec'), end = x >= M.d && hidden();
      return [pw(M.c, x, end ? '？' : M.sD[x], C.B)];
    }
    if (id === 'eve') {
      const x = prog(M, 'eve'), t = M.tries[x - 1];
      if (!t) return [[[`${n} を小さい数でわってみる`, false, C.eve]]];
      return [[[`${n} ÷ ${t.k} → あまり ${t.r}`, false, t.r === 0 ? '#d0402b' : C.eve]]];
    }
  }
  return [];
}

// ---------- 散らばりのグラフ ----------
function drawScatter() {
  const M = model(), { ctx, W, H } = canvas(cvS);
  const pad = { l: 40, r: 12, t: 10, b: 30 }, x0 = pad.l, x1 = W - pad.r, y0 = H - pad.b, y1 = pad.t;
  const N = M.N, xs = M.kind === 'dh' ? [1, N - 1] : [0, N - 1];
  const X = (v) => x0 + ((v - xs[0]) / Math.max(1, xs[1] - xs[0])) * (x1 - x0), Y = (v) => y0 - (v / Math.max(1, N - 1)) * (y0 - y1);
  ctx.strokeStyle = '#c3ccd5'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, y1); ctx.lineTo(x0, y0); ctx.lineTo(x1, y0); ctx.stroke();
  ctx.fillStyle = '#5b6672'; ctx.font = `11px ${window.Kit.FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.fillText(String(xs[0]), X(xs[0]), y0 + 4); ctx.fillText(String(xs[1]), X(xs[1]), y0 + 4);
  ctx.fillText(M.kind === 'dh' ? (M.mult ? 'かけた数 x（よこ）' : 'かけた回数 x（よこ）') : '送る数 m（よこ）', (x0 + x1) / 2, y0 + 14);
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText('0', x0 - 5, y0); ctx.fillText(String(N - 1), x0 - 5, y1);
  const r = N <= 60 ? 3.4 : N <= 250 ? 2.4 : 1.6;
  const pts = [];
  if (M.kind === 'dh') for (let x = 1; x < N; x++) pts.push([x, M.mult ? (M.g * x) % N : powmod(M.g, x, N)]);
  else for (let x = 0; x < N; x++) pts.push([x, M.map[x]]);
  const eveK = M.kind === 'dh' && !M.mult ? prog(M, 'eve') : 0;
  for (const [x, y] of pts) {
    ctx.fillStyle = M.kind === 'rsa' && M.hits[y] >= 2 ? '#d0402b' : x <= eveK ? C.eve : '#7b8794';
    ctx.beginPath(); ctx.arc(X(x), Y(y), r, 0, 7); ctx.fill();
  }
  const mark = (x, y, col, t) => {
    ctx.strokeStyle = col; ctx.setLineDash([3, 3]); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(x), y0); ctx.lineTo(X(x), Y(y)); ctx.lineTo(x0, Y(y)); ctx.stroke(); ctx.setLineDash([]);
    ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(X(x), Y(y), r + 4, 0, 7); ctx.stroke();
    ctx.fillStyle = col; ctx.font = `700 11px ${window.Kit.FONT}`; ctx.textAlign = X(x) > x1 - 80 ? 'right' : 'left'; ctx.textBaseline = 'bottom'; ctx.fillText(t, X(x) + (X(x) > x1 - 80 ? -8 : 8), Y(y) - 4);
  };
  if (M.kind === 'dh') { mark(M.a, M.A, C.A, `a = ${M.a} → A = ${M.A}`); mark(M.b, M.B, C.B, `b = ${M.b} → B = ${M.B}`); }
  else mark(M.m, M.c, C.A, `m = ${M.m} → c = ${M.c}`);
}

// ---------- 表と文 ----------
function knowTable(M) {
  const cell = (st, v) => (st === 'yes' ? `<td class="yes">${v}</td>` : st === 'leak' ? `<td class="leak">${v}</td>` : st === 'never' ? '<td class="never">✕</td>' : '<td class="not">まだ</td>');
  const rows = [];
  if (M.kind === 'dh') {
    const swap = done(M, 'swap'), eve = done(M, 'eve'), kk = prog(M, 'key'), K = hidden() ? '？' : M.K;
    rows.push(['p, g <span class="tagpub">公開</span>', ['yes', `${M.p}, ${M.g}`], ['yes', `${M.p}, ${M.g}`], ['yes', `${M.p}, ${M.g}`]]);
    rows.push(['a <span class="tagsec">秘密</span>', ['yes', M.a], ['never'], eve ? ['leak', M.eveX] : ['never']]);
    rows.push(['b <span class="tagsec">秘密</span>', ['never'], ['yes', M.b], ['never']]);
    rows.push(['A（送る）', done(M, 'A') ? ['yes', M.A] : ['not'], swap ? ['yes', M.A] : ['not'], swap ? ['yes', M.A] : ['not']]);
    rows.push(['B（送る）', swap ? ['yes', M.B] : ['not'], done(M, 'B') ? ['yes', M.B] : ['not'], swap ? ['yes', M.B] : ['not']]);
    rows.push(['鍵 K', kk >= M.a ? ['yes', K] : ['not'], kk >= M.b ? ['yes', K] : ['not'], eve ? ['leak', K] : ['never']]);
    return `<tr><th></th><th>A さん</th><th>B さん</th><th>盗聴者</th></tr>` + rows.map(([n, ...c]) => `<tr><td class="item">${n}</td>${c.map((x) => cell(...x)).join('')}</tr>`).join('');
  }
  const eve = done(M, 'eve') && M.f, sent = done(M, 'send'), m2 = hidden() ? '？' : M.m2;
  rows.push(['p, q <span class="tagsec">秘密</span>', ['never'], ['yes', `${M.p}, ${M.q}`], eve ? ['leak', `${M.f}, ${M.n / M.f}`] : ['never']]);
  rows.push(['n, e <span class="tagpub">公開</span>', ['yes', `${M.n}, ${M.e}`], ['yes', `${M.n}, ${M.e}`], ['yes', `${M.n}, ${M.e}`]]);
  rows.push(['φ, d <span class="tagsec">秘密</span>', ['never'], ['yes', `${M.phi}, ${M.d ?? 'なし'}`], eve && M.d !== null ? ['leak', `${M.phi}, ${M.d}`] : ['never']]);
  rows.push(['m（中身）', ['yes', M.m], M.d !== null && done(M, 'dec') ? ['yes', m2] : M.d === null ? ['never'] : ['not'], eve && M.d !== null ? ['leak', M.m] : ['never']]);
  rows.push(['c（暗号文）', done(M, 'enc') ? ['yes', M.c] : ['not'], sent ? ['yes', M.c] : ['not'], sent ? ['yes', M.c] : ['not']]);
  return `<tr><th></th><th>送る A さん</th><th>受け取る B さん</th><th>盗聴者</th></tr>` + rows.map(([n, ...c]) => `<tr><td class="item">${n}</td>${c.map((x) => cell(...x)).join('')}</tr>`).join('');
}

function captionDH(M) {
  const id = M.phases[S.ph].id, w = M.mult ? 'たす' : 'かける', { p, g, a, b } = M;
  const kk = prog(M, 'key');
  switch (id) {
    case 'pub': return `2 人は、<b>みんなに聞こえる所で</b> p = ${p} と g = ${g} を決める。円には 0〜${p - 1} がならぶ。この世界の計算は「${M.mult ? 'たして' : 'かけて'} ${p} でわったあまり」をとるので、${p} をこえると円をぐるっと回って、もどってくる。`;
    case 'A': return `A さんは秘密の数 <b>a = ${a}</b> を決め、${M.mult ? 0 : 1} から g = ${g} を <b>${a} 回${w}</b>。${S.k < a ? `いま ${S.k} 回目。` : `着いた数 <b style="color:${C.A}">A = ${M.A}</b> だけを相手に送る。`}${M.mult ? '' : '矢印は円の上を、とびとびにとびまわる。'}`;
    case 'B': return `B さんも秘密の数 <b>b = ${b}</b> を決め、g = ${g} を <b>${b} 回${w}</b>。${S.k < b ? `いま ${S.k} 回目。` : `着いた数 <b style="color:${C.B}">B = ${M.B}</b> を送る。`}`;
    case 'swap': return `A = ${M.A} と B = ${M.B} を交換する。<b>盗聴者にも見えている。</b>でも、秘密の a と b は一度も送っていない（右の表を見よう）。`;
    case 'key': return kk < Math.max(a, b) ? `A さんはもらった B = ${M.B} を a = ${a} 回、B さんはもらった A = ${M.A} を b = ${b} 回${w}。2 本の点線は、ちがう道を通る…（いま ${kk} 回目）` : `2 人とも<b>同じ点 K = ${hidden() ? '？' : M.K}</b> に着いた！ これが 2 人だけの鍵。${M.mult ? 'g × a × b' : `g<sup>a×b</sup>`} を、順番を入れかえて計算しただけだから同じになる。`;
    case 'eve':
      if (M.mult) return S.k ? `かけ算なら、わり算（g の逆数をかける）で <b>1 回の計算で a = ${M.eveX}</b> が出てしまう。p が何けたでも一瞬。だから鍵交換には「べき乗」を使う。` : '盗聴者は p, g, A, B を知っている。かけ算だったら、a を出せる？';
      { const x = prog(M, 'eve'); return x >= M.eveX ? `${M.eveX} 回目で A = ${M.A} に着いた → <b style="color:${C.eve}">a = ${M.eveX}</b> がばれた（鍵 K = B<sup>a</sup> も計算できる）。p = ${p} なら最大 ${M.ord} 回でよいが、本物の p は 600 けたほど。` : `盗聴者は A = ${M.A} になるまで、g を 1 回ずつかけてためすしかない（${x} 回目）。とびとびなので、近づいているかどうかもわからない。`; }
  }
  return '';
}
function captionRSA(M) {
  const id = M.phases[S.ph].id;
  switch (id) {
    case 'keys': return M.same ? '<span class="warnbox">p と q はちがう素数にしよう。</span>' : `受け取る <b>B さん</b>が鍵をつくる。秘密の素数 p = ${M.p}, q = ${M.q} から <b>n = ${M.n}</b> と <b>e = ${M.e}</b> をみんなに公開し、<b>d = ${M.d ?? '？'}</b> は自分だけが持つ。${M.valid ? '' : '<span class="warnbox">この e は φ と共通の約数があるので使えない。</span>'}`;
    case 'enc': return `送る A さんは、公開された n と e だけを使う。1 から m = ${M.m} を <b>e = ${M.e} 回かける</b>。${S.k < M.e ? `いま ${S.k} 回目。` : `<b style="color:${C.A}">c = ${M.c}</b> になった。`}`;
    case 'send': return `c = ${M.c} を送る。盗聴者にも見えている。でも d を知らないと、元にもどせない。`;
    case 'dec':
      if (M.d === null) return '<span class="warnbox">この e には d がない。「すべての数の矢印」で、同じ点に 2 本以上の矢印が来ているのを確かめよう。</span>';
      return S.k < M.d ? `B さんは c = ${M.c} を、秘密の <b>d = ${M.d} 回かける</b>（いま ${S.k} 回目）。どこに着く？` : `<b>m = ${hidden() ? '？' : M.m2}</b> にもどった！ m<sup>e×d</sup> で、e × d = ${M.e * M.d} は φ = ${M.phi} の倍数＋1 なので、ちょうど一回りして元の点にもどる。`;
    case 'eve': {
      const x = prog(M, 'eve');
      if (x >= M.tries.length && M.d === null) return `${M.f} でわり切れた → p, q = ${M.f}, ${M.n / M.f}。でも、この e では d がないので、だれにも元にもどせない（e を φ と共通の約数のない数にしよう）。`;
      return x >= M.tries.length ? `${M.f} でわり切れた → p, q = ${M.f}, ${M.n / M.f} → φ と d がわかり、<b style="color:${C.eve}">m = ${M.m}</b> がばれた。n = ${M.n} なら ${M.tries.length} 回のわり算ですむ。本物の n は 600 けたほど。` : `盗聴者は d を作るために、n = ${M.n} を小さい数から順にわってみる（素因数分解）。`;
    }
  }
  return '';
}

function calcDH(M) {
  const { p, g, a, b } = M, mul = M.mult, w = mul ? 'たす' : 'かける';
  const f = (x, e) => (mul ? `${x} × ${e}` : sup(x, e));
  return [
    `<b style="color:${C.A}">A さん</b>：${mul ? 0 : 1} から g = ${g} を a = ${a} 回${w}（毎回 ${p} でわったあまり）<div class="seq">${seqHTML(M.sA, true)}</div>A = ${f(g, a)} mod ${p} = <b>${M.A}</b>`,
    `<b style="color:${C.B}">B さん</b>：g = ${g} を b = ${b} 回${w}<div class="seq">${seqHTML(M.sB, true)}</div>B = ${f(g, b)} mod ${p} = <b>${M.B}</b>`,
    `<b style="color:${C.K}">鍵</b><br>A さん：${f('B', 'a')} mod p = ${f(M.B, a)} mod ${p} = ${hide(M.K)}<br>B さん：${f('A', 'b')} mod p = ${f(M.A, b)} mod ${p} = ${hide(M.K)}<br>` +
      (mul ? `どちらも g × a × b = ${g} × ${a * b} mod ${p}` : `どちらも (g<sup>a</sup>)<sup>b</sup> = g<sup>a×b</sup> = ${sup(g, a * b)} mod ${p}`),
  ].join('<hr style="border:0;border-top:1px solid #e6e9ed;margin:6px 0">');
}
function calcRSA(M) {
  const { p, q, n, phi, e } = M;
  const parts = [`n = p × q = ${p} × ${q} = <b>${n}</b><br>φ = (p − 1) × (q − 1) = ${p - 1} × ${q - 1} = <b>${phi}</b>`];
  if (M.same) parts.push('<span class="warnbox">p と q が同じだと、n から √n で p がすぐわかり、φ の式も成り立たない。</span>');
  else if (M.valid) parts.push(`e = ${e}：φ = ${phi} との最大公約数は 1 ✓<br>d = <b>${M.d}</b>：e × d = ${e * M.d} = ${(e * M.d - 1) / phi} × ${phi} + 1（φ でわると 1 あまる数。ユークリッドの互除法で出す）<br>公開鍵 (n, e) = (${n}, ${e})　秘密鍵 d = ${M.d}`);
  else parts.push(`<span class="warnbox">e = ${e} と φ = ${phi} は ${M.g} でわり切れる（最大公約数 ${M.g}）。e × d を φ でわって 1 あまる d がないので、元にもどせない。</span>`);
  parts.push(`<b style="color:${C.A}">暗号にする</b>：c = ${sup('m', 'e')} mod n = ${sup(M.m, e)} mod ${n} = <b>${M.c}</b><div class="seq">${seqHTML(M.sE, true)}</div>`);
  if (M.d !== null) parts.push(`<b style="color:${C.B}">元にもどす</b>：${sup('c', 'd')} mod n = ${sup(M.c, M.d)} mod ${n} = ${hide(M.m2)}<div class="seq">${hidden() ? '（答えを開くと見える）' : seqHTML(M.sD, true)}</div>`);
  return parts.join('<hr style="border:0;border-top:1px solid #e6e9ed;margin:6px 0">');
}
function eveText(M) {
  if (M.kind === 'dh') {
    if (M.mult) return `盗聴者が知っているのは p = ${M.p}, g = ${M.g}, A = ${M.A}, B = ${M.B}。<br>かけ算なら A = g × a mod p なので、<b>a = A × g<sup>−1</sup> mod p</b>。<br>g<sup>−1</sup> は「g × □ を p でわると 1 あまる数」= ${M.ginv}（${M.g} × ${M.ginv} = ${M.g * M.ginv} = ${Math.floor((M.g * M.ginv) / M.p)} × ${M.p} + 1）。<br>a = ${M.A} × ${M.ginv} mod ${M.p} = <b>${M.eveX}</b> → <b>1 回の計算でばれる</b>。`;
    const x = prog(M, 'eve'), list = M.eveSeq.slice(1, x + 1);
    return `盗聴者が知っているのは p = ${M.p}, g = ${M.g}, A = ${M.A}, B = ${M.B}。a を知るには、<b>g を何回かけると A になるか</b>（離散対数）を、1 回ずつためす。<br>` +
      (S.ph === idx(M, 'eve') ? `<div class="seq">${list.map((v, i) => (v === M.A ? `<span class="hit">${i + 1} 回：${v}</span>` : `${i + 1} 回：${v}`)).slice(-40).join('、')}</div>` : '<span class="note">「⑥ 盗聴者がさがす」を押すと、本当にためす。</span>') +
      `<br>g = ${M.g} は ${M.ord} 回かけると 1 にもどる。${M.ord === M.p - 1 ? 'すべての点を通る（原始根）ので、さがす候補は最大 ' + M.ord + ' 個。' : `<b>${M.ord} 個の点しか通らない</b>ので、さがす候補が少なくなってしまう（g は原始根を選ぶ）。`}<br>本物は p が 600 けたほど（2048 ビット）。1 秒に 1 兆回ためしても、10<sup>590</sup> 年以上かかる（総当たりより速い方法もあるが、それでも終わらない大きさにしている）。`;
  }
  const x = prog(M, 'eve'), list = M.tries.slice(0, x);
  return `盗聴者が知っているのは n = ${M.n}, e = ${M.e}, c = ${M.c}。d を作るには φ = (p − 1)(q − 1) がいるので、<b>n を素因数分解</b>しなければならない。<br>` +
    (S.ph === idx(M, 'eve') ? `<div class="seq">${list.map((t) => (t.r === 0 ? `<span class="hit">÷${t.k} あまり 0</span>` : `÷${t.k} あまり ${t.r}`)).join('、')}</div>` : '<span class="note">「⑤ 盗聴者が破る」を押すと、本当にわってみる。</span>') +
    (x >= M.tries.length && M.f && M.d !== null ? `p = ${M.f}, q = ${M.n / M.f} → φ = ${M.phi} → d = ${M.d} → m = ${sup(M.c, M.d)} mod ${M.n} = <b>${M.m}</b><br>` : '') +
    `<br>本物の n は 600 けたほど。わってみる候補は √n ≈ 10<sup>300</sup> 個あり、総当たりではまず終わらない。かける（p × q）のは一瞬なのに、分ける（素因数分解）のはとても大変。この差が安全さのもと。`;
}
const IDEAS = {
  dh: [
    '円は「p でわったあまり」の世界。かけ算のたびに、矢印が円の上をとびまわる。',
    '<b>行きは簡単、帰りは大変</b>：g を a 回かけて A を出すのは速い。A から a を当てるには、1 つずつためすしかない（下のグラフで、点がばらばらに散らばっているのがその理由）。',
    '2 人はちがう道を通るのに同じ点に着く：(g<sup>a</sup>)<sup>b</sup> と (g<sup>b</sup>)<sup>a</sup> はどちらも g<sup>ab</sup>（指数法則）。',
    '「かけ算にしてみる」と、点がまっすぐな線にならび、わり算で逆算できてしまう。べき乗を使うわけがわかる。',
    'g を、すべての点を通る数（原始根）にしないと、通る点が少なくなって、さがすのが楽になる。',
    'DH は相手がだれかを確かめない。途中でなりすまされると破られるので、電子証明書と組み合わせる。',
  ],
  rsa: [
    '鍵をつくる人（受け取る人）が、n と e を公開し、d だけを秘密にする。だれでも暗号にできるが、もどせるのは d を持つ人だけ。',
    'm を e 回かけて c、c を d 回かけると m にもどる。e × d が「φ の倍数＋1」なので、ちょうど一回りする。',
    '「すべての数の矢印」を見ると、どの点にもちょうど 1 本ずつ矢印が来ている（並べかえになっている）。だから元にもどせる。e が φ と共通の約数をもつと、同じ点に 2 本来て、もどせなくなる。',
    '盗聴者は n から p と q を見つければ d を作れる。小さい n はすぐ分解できるが、600 けたの n は分解できない。',
    '送る数の候補が少ない（A〜Z の 26 通りなど）と、全部を e 乗して c とくらべれば当たってしまう。実際は m にランダムな詰めものをしてから暗号にする。',
  ],
};

// ---------- 画面の更新 ----------
const redrawC = redrawer(drawClock), redrawS = redrawer(drawScatter);
function renderLetters(M) {
  const word = S.rsa.word.toUpperCase().replace(/[^A-Z]/g, '');
  if (M.n <= 26) { $('letters').innerHTML = '<span class="note">n が 27 以上でないと、A〜Z（1〜26）を送れない。p, q を大きくしよう。</span>'; return; }
  $('letters').innerHTML = [...word].map((ch) => { const v = ch.charCodeAt(0) - 64; return `<button type="button" data-m="${v}" class="${v === M.m ? 'on' : ''}">${ch}<small>${v}→${powmod(v, M.e, M.n)}</small></button>`; }).join('') + (word ? `<span class="note" style="align-self:center">暗号文：${[...word].map((ch) => powmod(ch.charCodeAt(0) - 64, M.e, M.n)).join(' ')}</span>` : '');
}
function update() {
  const M = model();
  if (S.ph >= M.phases.length) S.ph = 0;
  S.k = Math.min(S.k, M.phases[S.ph].L);
  $('dhBox').hidden = M.kind !== 'dh'; $('rsaBox').hidden = M.kind !== 'rsa';
  $('multLbl').hidden = M.kind !== 'dh'; $('allLbl').hidden = M.kind !== 'rsa';
  $('phases').innerHTML = M.phases.map((x, i) => `<button type="button" data-i="${i}" class="${i === S.ph ? 'now' : i < S.ph ? 'done' : ''}${x.eve ? ' eve' : ''}">${x.label}</button>`).join('');
  const L = M.phases[S.ph].L, last = S.ph === M.phases.length - 1;
  $('playBtn').textContent = S.playing ? '⏸ 止める' : S.k >= L && !last ? '▶ 次の場面へ' : '▶ 再生';
  $('playBtn').disabled = !S.playing && S.k >= L && last;
  $('stepBtn').disabled = S.k >= L && last; $('backBtn').disabled = S.k === 0 && S.ph === 0; $('endBtn').disabled = S.k >= L;
  $('cap').innerHTML = M.kind === 'dh' ? captionDH(M) : captionRSA(M);
  $('know').innerHTML = knowTable(M);
  $('calc').innerHTML = M.kind === 'dh' ? calcDH(M) : calcRSA(M);
  $('eve').innerHTML = eveText(M);
  $('idea').innerHTML = IDEAS[M.kind].map((t) => `<li>${t}</li>`).join('');
  if (M.kind === 'dh') {
    $('scLabel').textContent = M.mult ? `かけた数 x と、g × x mod ${M.p} の値` : `かけた回数 x と、g の x 乗 mod ${M.p} の値（盗聴者は「たて」から「よこ」を当てたい）`;
    $('scNote').innerHTML = M.mult ? '点がまっすぐな線にならぶ → たての値から、よこの x をすぐ逆算できる。' : '点がばらばらに散らばる → たての値（A）を見ても、よこの x（a）の手がかりがない。だから 1 つずつためすしかない。';
    $('ordNote').innerHTML = M.mult ? '' : M.ord === M.p - 1 ? `g = ${M.g} は ${M.ord} 回で 1 にもどる → 1〜${M.p - 1} のすべての点を通る（原始根）。` : `<span class="warnbox">g = ${M.g} は ${M.ord} 回で 1 にもどる → ${M.ord} 個の点しか通らない。原始根の例：${primRoot(M.p)}</span>`;
    for (const [id, v] of [['dp', M.p], ['dg', M.g], ['da', M.a], ['db', M.b]]) { $(id + 'R').value = v; $(id + 'V').textContent = v; }
  } else {
    $('scLabel').textContent = `送る数 m と、暗号文 c = m の ${M.e} 乗 mod ${M.n}`;
    $('scNote').innerHTML = M.valid ? 'どの高さ（c）にも点がちょうど 1 つ → 数の並べかえになっているので、元にもどせる。でも並び方はばらばら。' : '<span style="color:#d0402b">赤い点は、同じ c になる m が 2 つ以上あるもの</span> → c から m を 1 つに決められない。';
    for (const [id, v] of [['rp', M.p], ['rq', M.q], ['re', M.e], ['rm', M.m]]) { $(id + 'R').value = v; $(id + 'V').textContent = v; }
    renderLetters(M);
  }
  redrawC(); redrawS();
}

// ---------- 再生 ----------
let timer = 0;
function stop() { S.playing = false; clearTimeout(timer); }
function tick() {
  const M = model(), L = M.phases[S.ph].L;
  if (S.k >= L) { stop(); update(); return; }
  S.k++; update();
  if (S.k >= L) { stop(); update(); return; }
  timer = setTimeout(tick, Math.min(520, Math.max(35, 2600 / L)));
}
function play() {
  const M = model();
  if (S.k >= M.phases[S.ph].L) { if (S.ph >= M.phases.length - 1) return; S.ph++; S.k = 0; }
  S.playing = true; update();
  timer = setTimeout(tick, 350);
}
$('playBtn').addEventListener('click', () => { if (S.playing) { stop(); update(); } else play(); });
$('stepBtn').addEventListener('click', () => { stop(); const M = model(); if (S.k < M.phases[S.ph].L) S.k++; else if (S.ph < M.phases.length - 1) { S.ph++; S.k = M.phases[S.ph].L ? 1 : 0; } update(); });
$('backBtn').addEventListener('click', () => { stop(); const M = model(); if (S.k > 0) S.k--; else if (S.ph > 0) { S.ph--; S.k = Math.max(0, M.phases[S.ph].L - 1); } update(); });
$('endBtn').addEventListener('click', () => { stop(); S.k = model().phases[S.ph].L; update(); });
$('resetBtn').addEventListener('click', () => { stop(); S.ph = 0; S.k = 0; S.revealed = lesson.answer !== 'hide'; update(); });
$('phases').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; stop(); S.ph = Number(b.dataset.i); S.k = 0; play(); });

// 値を変えたら、いまの場面を最後まで進めた形で見せる（動かしながら結果が変わるのを見られる）
function changed() { stop(); S.k = model().phases[S.ph].L; update(); }
function clampDH() {
  const d = S.dh;
  $('dgR').max = d.p - 1; $('daR').max = d.p - 2; $('dbR').max = d.p - 2;
  if (d.g > d.p - 1 || d.g < 2) d.g = primRoot(d.p);
  d.a = Math.min(Math.max(1, d.a), d.p - 2); d.b = Math.min(Math.max(1, d.b), d.p - 2);
}
function clampRSA() {
  const r = S.rsa, n = r.p * r.q, phi = (r.p - 1) * (r.q - 1);
  $('reR').max = Math.max(3, phi - 1); $('rmR').max = n - 1;
  r.e = Math.min(Math.max(2, r.e), Math.max(3, phi - 1)); r.m = Math.min(Math.max(0, r.m), n - 1);
}
$('dpR').addEventListener('input', (e) => { S.dh.p = primeToward(Number(e.target.value), S.dh.p, 5, 211); clampDH(); changed(); });
$('dgR').addEventListener('input', (e) => { S.dh.g = Math.round(Number(e.target.value)); clampDH(); changed(); });
$('daR').addEventListener('input', (e) => { S.dh.a = Math.round(Number(e.target.value)); clampDH(); changed(); });
$('dbR').addEventListener('input', (e) => { S.dh.b = Math.round(Number(e.target.value)); clampDH(); changed(); });
$('rpR').addEventListener('input', (e) => { S.rsa.p = primeToward(Number(e.target.value), S.rsa.p, 3, 31); clampRSA(); changed(); });
$('rqR').addEventListener('input', (e) => { S.rsa.q = primeToward(Number(e.target.value), S.rsa.q, 3, 31); clampRSA(); changed(); });
$('reR').addEventListener('input', (e) => { S.rsa.e = Math.round(Number(e.target.value)); clampRSA(); changed(); });
$('rmR').addEventListener('input', (e) => { S.rsa.m = Math.round(Number(e.target.value)); clampRSA(); changed(); });
$('multChk').addEventListener('change', (e) => { S.dh.mult = e.target.checked; changed(); });
$('allChk').addEventListener('change', (e) => { S.rsa.all = e.target.checked; update(); });
$('wordIn').addEventListener('input', (e) => { S.rsa.word = e.target.value; update(); });
$('letters').addEventListener('click', (e) => { const b = e.target.closest('button[data-m]'); if (!b) return; S.rsa.m = Number(b.dataset.m); clampRSA(); changed(); });
// 「？」を押すと答えを開く
document.addEventListener('click', (e) => { if (e.target.closest('[data-open]')) { S.revealed = true; update(); } });
const setMode = window.Kit.seg('modeSeg', (v) => { stop(); S.mode = v; S.ph = 0; S.k = 0; update(); });
new ResizeObserver(() => { redrawC(); redrawS(); }).observe(cvC);
clampDH(); clampRSA(); update();

window.Steps.init('pubkey-clock', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    stop();
    const num = window.Kit.num;
    if (v.mode) { S.mode = v.mode; setMode(v.mode); }
    if (num(v.dp) !== null) S.dh.p = primeToward(num(v.dp), 23, 5, 211);
    if (num(v.dg) !== null) S.dh.g = Math.round(num(v.dg));
    if (num(v.da) !== null) S.dh.a = Math.round(num(v.da));
    if (num(v.db) !== null) S.dh.b = Math.round(num(v.db));
    if (v.mult) { S.dh.mult = v.mult === 'on'; $('multChk').checked = S.dh.mult; }
    if (num(v.rp) !== null) S.rsa.p = primeToward(num(v.rp), 5, 3, 31);
    if (num(v.rq) !== null) S.rsa.q = primeToward(num(v.rq), 11, 3, 31);
    if (num(v.re) !== null) S.rsa.e = Math.round(num(v.re));
    if (num(v.rm) !== null) S.rsa.m = Math.round(num(v.rm));
    if (v.all) { S.rsa.all = v.all === 'on'; $('allChk').checked = S.rsa.all; }
    if (v.word) { S.rsa.word = v.word; $('wordIn').value = v.word; }
    clampDH(); clampRSA();
    const M = model();
    if (num(v.ph) !== null) S.ph = Math.min(M.phases.length - 1, Math.max(0, Math.round(num(v.ph)) - 1));
    else if (v.mode) S.ph = 0;
    S.k = v.from === 'start' ? 0 : model().phases[S.ph].L;
    S.revealed = lesson.answer !== 'hide';
  }
  update();
});
