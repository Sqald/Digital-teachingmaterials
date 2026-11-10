'use strict';

/*
 * 事前計算の攻撃。4 けたの暗証番号（0000〜9999）のハッシュ値は SHA-256（assets/cryptokit.js）で本当に計算する。
 *   全部の表：1 万通りのハッシュ値 → 暗証番号 の表（Map）を作り、もれたハッシュ値を引く。
 *   チェーンの表：縮める関数 R_i(h) ＝ (h の先頭 8 けたの 16 進数 ＋ i) mod 10000。m 本のチェーン（長さ t）の最初と最後だけを覚える。
 *     引くとき：位置 j ＝ t−1 から 0 まで、h から終わりまでたどって最後の暗証番号が表にあれば、そのチェーンを最初からたどり直して確かめる。
 *   ソルト：利用者ごとに 4 けたの 16 進のソルトを前に付けてハッシュする。表は「ソルトなし」で作るので当たらない。
 * もれたデータ（利用者と暗証番号）は架空。時間は performance.now() で実際に測る。
 */
const { $, seg, num, esc } = window.Kit;
const H = (s) => window.Crypt.hex(window.Crypt.sha256(s));
const pin = (n) => String(n).padStart(4, '0');
const USERS = [['さくら', 1234], ['ゆうと', 2580], ['はると', 7351], ['みお', 1111], ['そうた', 4096], ['あおい', 913]];
const SALTS = ['3f9a', 'c21e', '07bd', 'e5a0', '9c44', '1d7f'];
const state = { mode: 'full', salt: false, m: 500, t: 20, table: null, rt: null, results: null, buildMs: 0, crackMs: 0, hashes: 0 };
const lesson = { answer: 'show' };
const leaked = () => USERS.map(([name, p], i) => ({ name, p, salt: state.salt ? SALTS[i] : '', h: H((state.salt ? SALTS[i] : '') + pin(p)) }));
const red = (h, i) => (parseInt(h.slice(0, 8), 16) + i) % 10000;
function build() {
  const t0 = performance.now(); let n = 0;
  if (state.mode === 'full') { const T = new Map(); for (let p = 0; p < 10000; p++) { T.set(H(pin(p)), p); n++; } state.table = T; state.rt = null; }
  else { const ends = new Map(), covered = new Set(); for (let c = 0; c < state.m; c++) { const start = (c * 7919) % 10000; let p = start; for (let i = 0; i < state.t; i++) { covered.add(p); const h = H(pin(p)); n++; p = red(h, i); } if (!ends.has(p)) ends.set(p, start); } state.rt = { ends, covered: covered.size }; state.table = null; }
  state.buildMs = performance.now() - t0; state.hashes = n; state.results = null;
}
function lookupRainbow(h) {
  let n = 0; const { ends } = state.rt;
  for (let j = state.t - 1; j >= 0; j--) {
    let p = red(h, j); n++; for (let i = j + 1; i < state.t; i++) { p = red(H(pin(p)), i); n++; }
    if (ends.has(p)) { let q = ends.get(p); for (let i = 0; i < state.t; i++) { const hq = H(pin(q)); n++; if (hq === h) return { p: q, n }; q = red(hq, i); } }
  }
  return { p: null, n };
}
function crack() {
  if (!state.table && !state.rt) build();
  const t0 = performance.now(); let n = 0;
  state.results = leaked().map((u) => { if (state.table) { n++; const p = state.table.get(u.h); return { ...u, found: p === undefined ? null : p }; } const r = lookupRainbow(u.h); n += r.n; return { ...u, found: r.p }; });
  state.crackMs = performance.now() - t0; state.crackOps = n;
}
function render() {
  const hide = lesson.answer !== 'show', L = leaked(), R = state.results;
  document.querySelectorAll('.only-r').forEach((e) => { e.style.display = state.mode === 'rainbow' ? '' : 'none'; });
  $('saltBtn').setAttribute('aria-pressed', String(state.salt)); $('mR').value = state.m; $('mV').textContent = `${state.m} 本`; $('tR').value = state.t; $('tV').textContent = `${state.t} 回`;
  $('leak').innerHTML = `<tr><th>利用者</th><th>もれたハッシュ値${state.salt ? '（ソルト）' : ''}</th><th>表で引いた結果</th></tr>${L.map((u, i) => `<tr><td>${esc(u.name)}</td><td class="h">${u.h.slice(0, 24)}…${state.salt ? `<br>ソルト ${u.salt}` : ''}</td><td>${R ? (hide ? '？' : R[i].found !== null ? `<span class="ok">${pin(R[i].found)}（ばれた）</span>` : '<span class="safe">見つからない</span>') : '—'}</td></tr>`).join('')}`;
  const found = R ? R.filter((r) => r.found !== null).length : 0, size = state.mode === 'full' ? 10000 : state.m;
  $('stats').innerHTML = [['表の行数', `${size.toLocaleString('ja-JP')} 行`], ['表を作る計算', `${state.hashes.toLocaleString('ja-JP')} 回（${state.buildMs.toFixed(0)} ミリ秒）`], ['ばれた人', R ? (hide ? '？' : `${found} / ${R.length} 人`) : '—'], ['引くのにかかった', R ? `${state.crackMs.toFixed(1)} ミリ秒` : '—']].map(([k, v]) => `<div class="stat"><span class="k">${k}</span><span class="v" style="font-size:0.95rem">${v}</span></div>`).join('');
  const rt = state.rt;
  $('calc').innerHTML = `${state.mode === 'full' ? `全部の表：1 万通りのハッシュ値を計算し、1 万行の表を作った。引くのは 1 回さがすだけ。` : rt ? `チェーンの表：${state.m} 本 × 長さ ${state.t} ＝ 最大 ${state.m * state.t} 通り。重なりがあり、実際にふくまれる暗証番号は ${rt.covered.toLocaleString('ja-JP')} 通り（${(rt.covered / 100).toFixed(1)}%）。表は ${state.m} 行だけ（全部の表の ${((state.m / 10000) * 100).toFixed(1)}%）。そのかわり、引くときに ${state.crackOps ? state.crackOps.toLocaleString('ja-JP') : '何百'} 回ほど計算する。` : '「表を作る」を押そう。'}${state.salt ? '<br>ソルトがあると、同じ暗証番号でもハッシュ値が人ごとにちがう。ソルトなしで作った表では見つからない。ソルトが 16 進 4 けた（65,536 通り）なら、表は 65,536 倍必要。' : ''}<br>同じ暗証番号の人がいると：ソルトなしではハッシュ値も同じになり、1 人ばれると全員ばれる。`;
  // チェーンの例
  let p = 1234, s = '1234'; for (let i = 0; i < 4; i++) { const h = H(pin(p)); p = red(h, i); s += ` → ${h.slice(0, 8)}… → R${i} → ${pin(p)}`; }
  $('chain').textContent = `${s} …（最初の 1234 と最後だけ覚える）`;
}
const setMode = seg('modeSeg', (v) => { state.mode = v; state.table = null; state.rt = null; state.results = null; state.hashes = 0; render(); });
$('buildBtn').addEventListener('click', () => { build(); render(); });
$('crackBtn').addEventListener('click', () => { crack(); render(); });
$('saltBtn').addEventListener('click', () => { state.salt = !state.salt; state.results = null; render(); });
[['m', 'mR'], ['t', 'tR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.rt = null; state.results = null; state.hashes = 0; render(); }));
render();
window.Steps.init('rainbow-table', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (v.mode === 'full' || v.mode === 'rainbow') { state.mode = v.mode; setMode(v.mode); }
    if (v.salt === 'on' || v.salt === 'off') state.salt = v.salt === 'on';
    ['m', 't'].forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); });
    state.table = null; state.rt = null; state.results = null; state.hashes = 0;
    if (v.run === 'build') build(); if (v.run === 'crack') { build(); crack(); }
  }
  render();
});
