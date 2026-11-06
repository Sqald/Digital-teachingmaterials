'use strict';

/*
 * デジタル署名（応用情報 セキュリティ）。SHA-256 を n より小さく切りつめた値に、小さな RSA（31 ビット程度）で署名する。安全のためでなく、計算を追えるようにするための大きさ。
 */
const { $, esc } = window.Kit;
const { sha256 } = window.Crypt;
function modpow(b, e, m) { let r = 1n; b %= m; while (e > 0n) { if (e & 1n) r = (r * b) % m; b = (b * b) % m; e >>= 1n; } return r; }
function inv(a, m) { let [r0, r1, s0, s1] = [m, a % m, 0n, 1n]; while (r1) { const q = r0 / r1; [r0, r1] = [r1, r0 - q * r1]; [s0, s1] = [s1, s0 - q * s1]; } return ((s0 % m) + m) % m; }
function keypair(p, q) { const n = p * q, phi = (p - 1n) * (q - 1n), e = 65537n; return { n, e, d: inv(e, phi) }; }
const ALICE = keypair(46337n, 46349n), MAL = keypair(46381n, 46399n);
const hashOf = (t, n) => { const h = sha256(t), v = BigInt(`0x${[...h.slice(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('')}`); return v % n; };
const state = { msg: '100 万円を X さんに払います。A', sig: null, wMsg: '', wSig: '', pub: ALICE, sent: false, swapped: false, cert: '' };
const lesson = { answer: 'show' };
function render() {
  $('h1').textContent = `SHA-256 を切りつめて ${hashOf(state.msg, ALICE.n)}`;
  $('sig').textContent = state.sig === null ? '（まだ）' : state.sig.toString();
  $('keys').innerHTML = `公開鍵 (n, e) ＝ (${ALICE.n}, ${ALICE.e})<br>秘密鍵 d ＝ ${lesson.hideD ? '？（本人しか知らない）' : ALICE.d}`;
  $('pubUsed').innerHTML = `(n, e) ＝ (${state.pub.n}, ${state.pub.e})<br>${state.swapped ? '<span class="pill warn">すりかえられた鍵</span>' : '本物の A さんの鍵'}`;
  $('certMsg').innerHTML = state.cert || 'この鍵は本当に A さんのもの？';
  const hide = lesson.answer !== 'show';
  if (!state.sent) { $('verify').textContent = '文書と署名が届くと、ここで確かめる。'; $('msg').textContent = '文書を書いて、署名して送ろう。'; return; }
  let sigV = null; try { const t = state.wSig.trim(); if (/^\d+$/.test(t)) sigV = BigInt(t); } catch { /* 読めない */ }
  if (sigV === null) { $('verify').innerHTML = '<span class="pill warn">署名が読めない</span>'; $('msg').textContent = ''; return; }
  const P = state.pub, a = modpow(sigV, P.e, P.n), b = hashOf(state.wMsg, P.n), ok = a === b;
  window.Plot.hideable($('verify'), `署名を公開鍵で計算：${sigV}<sup>${P.e}</sup> mod ${P.n} ＝ <b>${a}</b><br>届いた文書のハッシュ値（n で割った余り）＝ <b>${b}</b><br>${ok ? '<span class="pill ok">一致</span> 正しい署名' : '<span class="pill warn">不一致</span> 署名がおかしい'}`, hide);
  $('msg').innerHTML = hide ? '検証は通る？ 予想してから開こう。' : ok && state.swapped ? '<span class="pill warn">だまされた！</span> 公開鍵ごとすりかえると検証が通ってしまう。「この鍵は本当に A さんのもの？」が問題。' : ok ? '本人が署名し、文書は変わっていない。' : state.wMsg !== state.msg ? '1 文字変えるとハッシュ値が全く変わるので、改ざんに気づける。' : '署名が正しくない。本人の秘密鍵で作られていない。';
}
$('msgIn').addEventListener('input', (e) => { state.msg = e.target.value; state.sig = null; state.sent = false; render(); });
$('signBtn').addEventListener('click', () => { state.sig = modpow(hashOf(state.msg, ALICE.n), ALICE.d, ALICE.n); render(); });
$('sendBtn').addEventListener('click', () => { if (state.sig === null) state.sig = modpow(hashOf(state.msg, ALICE.n), ALICE.d, ALICE.n); state.wMsg = state.msg; state.wSig = state.sig.toString(); $('wireMsg').value = state.wMsg; $('wireSig').value = state.wSig; state.sent = true; state.pub = ALICE; state.swapped = false; state.cert = ''; render(); });
$('wireMsg').addEventListener('input', (e) => { state.wMsg = e.target.value; render(); });
$('wireSig').addEventListener('input', (e) => { state.wSig = e.target.value; render(); });
$('fakeBtn').addEventListener('click', () => { if (!state.sent) return; state.wSig = modpow(hashOf(state.wMsg, MAL.n), MAL.d, MAL.n).toString(); $('wireSig').value = state.wSig; render(); });
$('swapBtn').addEventListener('click', () => { if (!state.sent) return; state.pub = MAL; state.swapped = true; state.wSig = modpow(hashOf(state.wMsg, MAL.n), MAL.d, MAL.n).toString(); $('wireSig').value = state.wSig; state.cert = ''; render(); });
$('certBtn').addEventListener('click', () => { state.cert = state.swapped ? '<span class="pill warn">証明書と合わない！</span> 認証局が保証する A さんの鍵は、これとちがう。すりかえに気づけた。' : '<span class="pill ok">証明書と合う</span> 認証局が「これは A さんの鍵」と保証している。'; render(); });
$('msgIn').value = state.msg; render();
window.Steps.init('digital-signature', (v, { entered }) => {
  lesson.answer = v.answer; lesson.hideD = v.hideD;
  if (entered) { if (v.msg) { state.msg = v.msg; $('msgIn').value = v.msg; } if (v.reset) { state.sig = null; state.sent = false; state.pub = ALICE; state.swapped = false; state.cert = ''; $('wireMsg').value = ''; $('wireSig').value = ''; } if (v.autoSend) $('sendBtn').click(); }
  render();
});
