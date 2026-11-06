'use strict';

/*
 * 素因数分解の難しさと RSA（応用情報 セキュリティ）。素数はミラー・ラビン法で判定し、半素数を試し割りで本当に分解して時間を測る。
 * 大きな桁の見積もりは試し割りの場合で、実際の最良の方法（数体ふるい法）はずっと速い。
 */
const { $, canvas, range, rng, chart, duration, big, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const state = { d: 8, n: 0n, p: 0n, q: 0n, res: null, pts: [], speed: 0, e: 309, msg: '42', crack: '' };
const lesson = { answer: 'show' };
const cv = $('cv');
let R = rng(12);
function modpow(b, e, m) { let r = 1n; b %= m; while (e > 0n) { if (e & 1n) r = (r * b) % m; b = (b * b) % m; e >>= 1n; } return r; }
function isPrime(n) { if (n < 2n) return false; for (const p of [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n]) { if (n % p === 0n) return n === p; } let d = n - 1n, s = 0; while (!(d & 1n)) { d >>= 1n; s++; } outer: for (const a of [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n]) { let x = modpow(a, d, n); if (x === 1n || x === n - 1n) continue; for (let i = 1; i < s; i++) { x = (x * x) % n; if (x === n - 1n) continue outer; } return false; } return true; }
function randPrime(digits) { const lo = 10 ** (digits - 1), hi = 10 ** digits - 1; for (;;) { const c = BigInt(Math.floor(lo + R() * (hi - lo))) | 1n; if (isPrime(c)) return c; } }
function semiprime(d) { const a = Math.ceil(d / 2), b = d - a; for (let t = 0; t < 400; t++) { const p = randPrime(Math.max(1, a)), q = randPrime(Math.max(1, b)); if (p !== q && String(p * q).length === d) return p < q ? [p, q] : [q, p]; } const p = randPrime(a); return [p, randPrime(Math.max(1, b))]; }
// 試し割り。Number の範囲で速く割る
function factor(nb) { const t0 = performance.now(); if (nb > BigInt(Number.MAX_SAFE_INTEGER)) return { err: true }; const n = Number(nb); if (n < 2) return { err2: true }; let tries = 0; if (n % 2 === 0) return { p: 2, q: n / 2, tries: 1, ms: performance.now() - t0 }; const lim = Math.floor(Math.sqrt(n)); for (let d = 3; d <= lim; d += 2) { tries++; if (n % d === 0) return { p: d, q: n / d, tries, ms: performance.now() - t0 }; } return { prime: true, tries, ms: performance.now() - t0 }; }
function fresh() { const [p, q] = semiprime(state.d); state.p = p; state.q = q; state.n = p * q; state.res = null; state.crack = ''; $('nIn').value = state.n.toString(); }
function run() { const t = $('nIn').value.trim(); if (!/^\d+$/.test(t)) { state.res = { bad: true }; return; } const nb = BigInt(t), r = factor(nb); state.res = { ...r, nb }; if (r.tries && r.ms >= 0.05) { state.speed = r.tries / (r.ms / 1000); state.pts.push([String(nb).length, Math.max(r.ms, 0.01)]); } }
function draw() {
  const { ctx, W, H } = canvas(cv), pts = state.pts, hasFit = state.speed > 0, line = []; if (hasFit) for (let d = 2; d <= 15; d += 1) { const avg = 10 ** (d / 2) / 2; line.push([d, Math.max((avg / state.speed) * 1000, 0.001)]); }
  chart(ctx, { x: 0, y: 0, w: W, h: H }, { x: [2, 15], y: [0.001, 100000], log: true, logStep: 2, xLabel: '桁数', yLabel: 'かかった時間（ミリ秒・目もりは 100 倍ずつ）', xTicks: 1, xFmt: (v) => String(v), yFmt: (t) => { const e = Math.round(Math.log10(t)); return e >= 3 ? `${10 ** (e - 3)} 秒` : `${10 ** e} ms`; }, series: [{ data: line, color: '#c3ccd5', dash: [5, 4], width: 1.6 }, { data: pts, color: COLORS.warm, dots: 4, noLine: true }] });
}
const redraw = redrawer(draw);
function render() {
  $('dR').value = state.d; $('dV').textContent = `${state.d} 桁`;
  $('mul').textContent = `${state.p} × ${state.q} ＝ ${state.n}`;
  const r = state.res, hide = lesson.answer !== 'show';
  $('res').innerHTML = !r ? `${$('nIn').value} はどんな素数の積？ 予想したら分解してみよう。` : r.bad ? '数字だけで書こう。' : r.err ? '<span class="pill warn">大きすぎる</span> この教材の試し割りは 16 桁くらいまで。' : r.err2 ? '2 以上の数を入れよう。' : hide ? 'どれくらいかかる？' : r.prime ? `<span class="pill ok">素数でした</span> √n まで ${r.tries.toLocaleString()} 回割って、割り切れなかった。（${r.ms.toFixed(2)} ms）` : `${r.nb} ＝ <b>${r.p.toLocaleString()} × ${r.q.toLocaleString()}</b><br>${r.tries.toLocaleString()} 回割った（${r.ms.toFixed(2)} ms）`;
  const N = state.n, e = 65537n, phi = (state.p - 1n) * (state.q - 1n), m = /^\d+$/.test(state.msg) ? BigInt(state.msg) % N : 0n, gcd = (a, b) => (b ? gcd(b, a % b) : a), useE = gcd(e, phi) === 1n ? e : 3n, C = N > 1n ? modpow(m, useE, N) : 0n;
  state.cur = { C, useE, phi };
  $('rsa').innerHTML = `公開鍵 n ＝ ${N}、e ＝ ${useE}<br>暗号文 ＝ ${state.msg}<sup>${useE}</sup> mod n ＝ <b>${C}</b>`;
  $('crack').innerHTML = state.crack || '盗聴者は n と e と暗号文を知っている。解読できる？';
  const E = state.e; $('eR').value = E; $('eV').textContent = `${E} 桁`;
  const sp = state.speed || 1e8, sec = 10 ** (E / 2 - Math.log10(2)) / sp, yrsLog = E / 2 - Math.log10(2) - Math.log10(sp) - 7.5;
  $('est').innerHTML = `試し割りで平均 √n ÷ 2 ≒ 10<sup>${(E / 2 - 0.3).toFixed(1)}</sup> 回<br>毎秒 ${big(sp)} 回の計算で ${sec < 3e9 ? `約 <b>${duration(sec)}</b>` : `約 <b>10<sup>${yrsLog.toFixed(0)}</sup> 年</b>`}<br><span class="note">宇宙の年齢は約 1.4 × 10<sup>10</sup> 年。賢い方法ならもっと速いが、2020 年に分解された記録でも RSA-250（250 桁）で、計算機約 2700 年分の計算が必要だった。</span>`;
  redraw();
}
range('dR', (v) => { state.d = Math.round(v); fresh(); render(); });
range('eR', (v) => { state.e = Math.round(v); render(); });
$('newBtn').addEventListener('click', () => { fresh(); render(); });
$('nIn').addEventListener('input', () => { state.res = null; render(); });
$('msgIn').addEventListener('input', (e) => { state.msg = e.target.value; state.crack = ''; render(); });
$('facBtn').addEventListener('click', () => { run(); render(); });
$('crackBtn').addEventListener('click', () => {
  const r = factor(state.n); if (!r.p) { state.crack = 'この数は分解できなかった。'; render(); return; }
  const inv = (a, m) => { let [r0, r1, s0, s1] = [m, a % m, 0n, 1n]; while (r1) { const k = r0 / r1; [r0, r1] = [r1, r0 - k * r1]; [s0, s1] = [s1, s0 - k * s1]; } return ((s0 % m) + m) % m; };
  const { C, useE } = state.cur, p = BigInt(r.p), q = BigInt(r.q), phi = (p - 1n) * (q - 1n), d = inv(useE, phi), m = modpow(C, d, state.n);
  state.crack = `n ＝ ${p} × ${q}（${r.ms.toFixed(2)} ms）<br>φ ＝ (p−1)(q−1) ＝ ${phi}<br>d ＝ e の逆数 ＝ ${d}<br>解読 ＝ ${C}<sup>d</sup> mod n ＝ <b>${m}</b> <span class="pill warn">読めた！</span>`; render();
});
$('sweepBtn').addEventListener('click', () => { const keep = R; state.pts = []; for (let d = 6; d <= 15; d++) { for (let k = 0; k < 2; k++) { const [p, q] = semiprime(d), r = factor(p * q); if (r.tries) { if (r.ms >= 0.05) state.speed = r.tries / (r.ms / 1000); state.pts.push([d, Math.max(r.ms, 0.01)]); } } } $('sweepMsg').textContent = `${state.pts.length} 個の数を測った。点線は「桁が 2 増えると 10 倍」の線。`; render(); });
$('msgIn').value = state.msg; fresh(); render();
window.Steps.init('rsa-factor', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (num(v.d) !== null) state.d = Math.max(2, Math.min(15, Math.round(num(v.d)))); if (num(v.e) !== null) state.e = Math.round(num(v.e)); R = rng(12); fresh(); }
  render();
});
