'use strict';

/*
 * 浮動小数点数の形式（IEEE 754）。32 ビット（1・8・23）と 16 ビット（1・5・10）の形式で、入れた数を最近接偶数丸めでビットにし（32 ビットは Float32Array の結果とも一致する）、ビットから値を計算する。中に入っている値は BigInt で正確な 10 進数にして最後のけたまで出す。
 */
const { $, seg, num } = window.Kit;
const FMT = { 32: [8, 23], 16: [5, 10] };
const PRE = [['0.1', '0.1'], ['1', '1'], ['−2.5', '-2.5'], ['1/3', String(1 / 3)], ['16777217', '16777217'], ['最大', 'max'], ['最小の正規化数', 'minn'], ['いちばん小さい数', 'mins'], ['∞', 'Infinity'], ['ＮａＮ', 'NaN']];
const state = { fmt: 32, bits: [], x: '0.1' };
const lesson = { answer: 'show' };
const E = () => FMT[state.fmt][0], F = () => FMT[state.fmt][1], BIAS = () => 2 ** (E() - 1) - 1, N = () => 1 + E() + F();
function encode(x) {
  const e = E(), f = F(), bias = BIAS(), s = x < 0 || Object.is(x, -0) ? 1 : 0, ax = Math.abs(x); let ex, mant;
  if (Number.isNaN(x)) { ex = 2 ** e - 1; mant = 2 ** (f - 1); }
  else if (ax === Infinity) { ex = 2 ** e - 1; mant = 0; }
  else if (ax === 0) { ex = 0; mant = 0; }
  else {
    let k = Math.floor(Math.log2(ax)); if (2 ** k > ax) k--; if (2 ** (k + 1) <= ax) k++;
    let sub = false; if (k < 1 - bias) { k = 1 - bias; sub = true; }
    const m = ax * 2 ** (f - k); let fl = Math.floor(m); const d = m - fl; if (d > 0.5 || (d === 0.5 && fl % 2 === 1)) fl++;
    if (sub) { if (fl >= 2 ** f) { ex = 1; mant = fl - 2 ** f; } else { ex = 0; mant = fl; } }
    else { if (fl >= 2 ** (f + 1)) { fl /= 2; k++; } ex = k + bias; mant = fl - 2 ** f; if (ex >= 2 ** e - 1) { ex = 2 ** e - 1; mant = 0; } }
  }
  const out = [s]; for (let i = e - 1; i >= 0; i--) out.push(Math.floor(ex / 2 ** i) % 2); for (let i = f - 1; i >= 0; i--) out.push(Math.floor(mant / 2 ** i) % 2); return out;
}
function decode(b) {
  const e = E(), f = F(), bias = BIAS(), s = b[0], ex = b.slice(1, 1 + e).reduce((a, v) => a * 2 + v, 0), mant = b.slice(1 + e).reduce((a, v) => a * 2 + v, 0);
  if (ex === 2 ** e - 1) return { s, ex, mant, kind: mant ? 'nan' : 'inf', v: mant ? NaN : s ? -Infinity : Infinity };
  const sub = ex === 0, M = sub ? mant : 2 ** f + mant, k = (sub ? 1 - bias : ex - bias) - f;
  return { s, ex, mant, kind: sub ? (mant ? 'sub' : 'zero') : 'norm', M, k, v: (s ? -1 : 1) * M * 2 ** k };
}
function exact(M, k, s) { if (!M) return s ? '−0' : '0'; let str; if (k >= 0) str = (BigInt(M) << BigInt(k)).toString(); else { const d = -k, q = BigInt(M) * 5n ** BigInt(d), t = q.toString().padStart(d + 1, '0'); str = `${t.slice(0, t.length - d)}.${t.slice(t.length - d)}`.replace(/0+$/, '').replace(/\.$/, ''); } return (s ? '−' : '') + str; }
function special(k) { const e = E(), f = F(), b = Array(N()).fill(0); if (k === 'max') { for (let i = 1; i < e; i++) b[i] = 1; for (let i = 1 + e; i < N(); i++) b[i] = 1; } if (k === 'minn') b[e] = 1; if (k === 'mins') b[N() - 1] = 1; return b; }
function setX(str) { state.x = str; const sp = ['max', 'minn', 'mins'].includes(str); state.bits = sp ? special(str) : encode(Number(str)); if (sp) state.x = ''; }
function render() {
  const hide = lesson.answer !== 'show', e = E(), D = decode(state.bits), bias = BIAS();
  $('bits').innerHTML = state.bits.map((v, i) => `${i === 1 || i === 1 + e ? '<span class="gap"></span>' : ''}<button data-i="${i}" class="${i === 0 ? 's' : i <= e ? 'e' : 'f'} ${v ? 'on' : ''}" aria-label="${i === 0 ? '符号' : i <= e ? '指数' : '仮数'}のビット ${v}">${v}</button>`).join('');
  let hx = 0n; state.bits.forEach((v) => { hx = hx * 2n + BigInt(v); }); $('hex').textContent = `16 進で ${hx.toString(16).toUpperCase().padStart(N() / 4, '0')}`;
  if (document.activeElement !== $('xIn')) $('xIn').value = state.x;
  const val = D.kind === 'nan' ? 'ＮａＮ' : D.kind === 'inf' ? (D.s ? '−∞' : '∞') : Number(D.v.toPrecision(9)).toString();
  $('sVal').textContent = hide ? '？' : val;
  const xin = num(state.x); $('sErr').textContent = hide || xin === null || !Number.isFinite(D.v) ? '—' : D.v === xin ? '0（ぴったり）' : (D.v - xin).toExponential(2);
  const sb = state.bits.slice(1, 1 + e).join(''), fb = state.bits.slice(1 + e).join('');
  $('calc').innerHTML = hide ? 'このビットはどんな数？ 予想してから開こう。' : D.kind === 'nan' ? `指数が全部 1、仮数が 0 でない → ＮａＮ（数ではない。0 ÷ 0 など）` : D.kind === 'inf' ? '指数が全部 1、仮数が 0 → 無限大（大きすぎてあふれた）' : D.kind === 'zero' ? '指数も仮数も全部 0 → 0' :
    `符号 ${D.s} → ${D.s ? '−' : '＋'}<br>指数 ${sb} ＝ ${D.ex}　→ 2 の ${D.kind === 'sub' ? `${1 - bias} 乗（非正規化数：先頭は 0.）` : `(${D.ex} − ${bias}) ＝ ${D.ex - bias} 乗`}<br>仮数 ${D.kind === 'sub' ? '0.' : '1.'}${fb}（2 進）＝ ${D.kind === 'sub' ? '' : '1 ＋ '}${D.mant} ÷ 2^${F()} ＝ ${(D.M / 2 ** F()).toPrecision(10)}<br>値 ＝ ${D.s ? '−' : ''}${(D.M / 2 ** F()).toPrecision(10)} × 2^${D.k + F()}`;
  $('exact').innerHTML = hide || !Number.isFinite(D.v) ? '' : `中に入っている本当の値：<br>${exact(D.M, D.k, D.s)}`;
}
$('bits').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (!b) return; state.bits[Number(b.dataset.i)] ^= 1; state.x = ''; render(); });
$('xBtn').addEventListener('click', () => { const s = $('xIn').value.trim().replace(/[−ー]/g, '-'); if (s && (num(s) !== null || /^-?(Infinity|NaN)$/.test(s))) setX(s); render(); });
$('xIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('xBtn').click(); });
$('pre').innerHTML = PRE.map(([n, v]) => `<button class="btn" data-x="${v}">${n}</button>`).join('');
$('pre').addEventListener('click', (e) => { const b = e.target.closest('[data-x]'); if (b) { setX(b.dataset.x); render(); } });
const setFmt = seg('fmtSeg', (v) => { state.fmt = Number(v); setX(state.x || '0.1'); render(); });
setX('0.1'); render();
window.Steps.init('ieee754', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.fmt) { state.fmt = Number(v.fmt); setFmt(v.fmt); } if (v.x !== '' && v.x !== undefined && v.x !== null) setX(String(v.x)); }
  render();
});
