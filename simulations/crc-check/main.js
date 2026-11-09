'use strict';

/*
 * CRC の計算。データ（ビット列、または文字の UTF-8 バイト列）に生成多項式のけた数 − 1 個の 0 をつけ、2 を法とする割り算を 1 段ずつ本当に行って余りを出す。受け取った側の検査、ビットをこわしたときの判定、ランダムな誤りでの見のがしの割合も計算する。CRC-8 は x⁸＋x²＋x＋1（初期値 0）で、"123456789" の値 F4 と一致する。
 */
const { $, seg, rng, num } = window.Kit;
const GENS = [['1011', 'x³ ＋ x ＋ 1（3 ビットの余り）'], ['10011', 'x⁴ ＋ x ＋ 1（4 ビット）'], ['11', 'x ＋ 1（1 ビット＝パリティと同じ）'], ['100000111', 'x⁸ ＋ x² ＋ x ＋ 1（CRC-8）']];
const state = { kind: 'bits', m: '1101011011', g: '1011', k: 999, flips: new Set() };
const lesson = { answer: 'show' };
function msgBits() { if (state.kind === 'bits') return [...state.m.replace(/[^01]/g, '')].map(Number); return [...new TextEncoder().encode(state.m)].flatMap((b) => [...b.toString(2).padStart(8, '0')].map(Number)); }
function divide(bits, g) {
  const G = [...g].map(Number), r = G.length - 1, a = [...bits], steps = [{ a: [...a], i: -1 }];
  for (let i = 0; i + r < a.length; i++) { if (a[i]) { for (let j = 0; j <= r; j++) a[i + j] ^= G[j]; steps.push({ a: [...a], i }); } }
  return { rem: a.slice(a.length - r), steps, r };
}
function render() {
  const hide = lesson.answer !== 'show', M = msgBits(), r = state.g.length - 1;
  if (document.activeElement !== $('mIn')) $('mIn').value = state.m;
  if (!M.length) { $('div').textContent = 'データを入れよう。'; return; }
  const D = divide([...M, ...Array(r).fill(0)], state.g), K = Math.min(state.k, D.steps.length - 1), crc = D.rem;
  $('kR').max = D.steps.length - 1; $('kR').value = K; $('kV').textContent = `${K} ／ ${D.steps.length - 1}`;
  const show = D.steps.length > 40 ? D.steps.slice(Math.max(0, K - 30), K + 1) : D.steps.slice(0, K + 1);
  let h = ''; show.forEach((s, n) => { const prev = D.steps[D.steps.indexOf(s) - 1]; if (s.i >= 0) h += `${' '.repeat(s.i)}<span class="g">${state.g}</span>  ← ${s.i + 1} けた目の 1 にそろえて XOR\n${s.a.map((b, j) => `<span class="${j < s.i + 1 ? 'done' : j >= M.length ? (D.steps.indexOf(s) === D.steps.length - 1 ? 'r' : 'z') : ''}">${b}</span>`).join('')}\n`; else h += `${s.a.map((b, j) => `<span class="${j >= M.length ? 'z' : ''}">${b}</span>`).join('')}  ← データ ＋ 0 を ${r} 個\n`; });
  if (K === D.steps.length - 1) h += `${' '.repeat(M.length)}<span class="r">${hide ? '?'.repeat(r) : crc.join('')}</span>  ← 余り`;
  $('div').innerHTML = h;
  const sendBits = [...M, ...crc], rcv = sendBits.map((b, i) => (state.flips.has(i) ? b ^ 1 : b)), RR = divide(rcv, state.g).rem, okR = RR.every((b) => !b);
  $('send').innerHTML = rcv.map((b, i) => `<button data-i="${i}" class="${b ? 'on' : ''} ${i >= M.length ? 'crc' : ''} ${state.flips.has(i) ? 'flip' : ''}" aria-label="${i + 1} 番目のビット">${hide && i >= M.length ? '?' : b}</button>`).join('');
  const hex = parseInt(crc.join(''), 2).toString(16).toUpperCase().padStart(Math.ceil(r / 4), '0');
  $('sC').textContent = hide ? '？' : `${crc.join('')}${r >= 8 ? `（${hex}）` : ''}`; $('sR').textContent = hide ? '？' : RR.join(''); $('sJ').textContent = hide ? '？' : okR ? (state.flips.size ? '見のがした！' : 'こわれていない') : 'こわれている'; $('sJ').className = `v ${hide ? '' : okR && state.flips.size ? 'bad' : okR ? 'good' : 'bad'}`;
  $('calc').innerHTML = hide ? '余りを予想してから開こう。' : `割る数 ${state.g} ＝ ${GENS.find((g) => g[0] === state.g)[1]}<br>データ ${M.length} ビット ＋ 余り ${r} ビットを送る<br>受け取った側：全体を ${state.g} で割った余り ＝ ${RR.join('')}${state.flips.size ? `（${state.flips.size} か所こわした）` : ''}`;
  const Rg = rng(3); let miss = { 1: 0, 2: 0, 3: 0, b: 0 }; const N = 2500;
  [1, 2, 3].forEach((e) => { for (let t = 0; t < N; t++) { const x = [...sendBits]; const ps = new Set(); while (ps.size < Math.min(e, x.length)) ps.add(Rg.int(x.length)); ps.forEach((p) => { x[p] ^= 1; }); if (divide(x, state.g).rem.every((b) => !b)) miss[e]++; } });
  for (let t = 0; t < N; t++) { const x = [...sendBits], L = Math.min(x.length, 1 + Rg.int(r)), s = Rg.int(x.length - L + 1); x[s] ^= 1; if (L > 1) x[s + L - 1] ^= 1; for (let j = s + 1; j < s + L - 1; j++) if (Rg() < 0.5) x[j] ^= 1; if (divide(x, state.g).rem.every((b) => !b)) miss.b++; }
  $('exp').innerHTML = hide ? '' : `1 ビットこわす：見のがし ${(miss[1] / N * 100).toFixed(1)}%<br>2 ビットこわす：見のがし ${(miss[2] / N * 100).toFixed(1)}%<br>3 ビットこわす：見のがし ${(miss[3] / N * 100).toFixed(1)}%<br>${r} ビット以内にかたまった誤り：見のがし ${(miss.b / N * 100).toFixed(1)}%`;
}
$('send').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (!b) return; const i = Number(b.dataset.i); if (state.flips.has(i)) state.flips.delete(i); else state.flips.add(i); render(); });
$('mIn').addEventListener('input', (e) => { state.m = e.target.value; state.k = 999; state.flips.clear(); render(); });
const setKind = seg('kindSeg', (v) => { state.kind = v; state.m = v === 'bits' ? '1101011011' : '123456789'; if (v === 'text') state.g = '100000111'; $('gSel').value = state.g; state.k = 999; state.flips.clear(); render(); });
$('gSel').innerHTML = GENS.map(([g, n]) => `<option value="${g}">${g}：${n}</option>`).join('');
$('gSel').addEventListener('change', (e) => { state.g = e.target.value; state.k = 999; state.flips.clear(); render(); });
$('kR').addEventListener('input', (e) => { state.k = Math.round(Number(e.target.value)); render(); });
$('gSel').value = state.g; render();
window.Steps.init('crc-check', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.kind) { state.kind = v.kind; setKind(v.kind); } if (v.m) state.m = v.m; if (v.g) { state.g = v.g; $('gSel').value = v.g; } state.k = v.at === 'start' ? 0 : 999; state.flips = new Set(String(v.flip || '').split(/[ ,]+/).filter(Boolean).map((x) => Number(x) - 1)); }
  render();
});
