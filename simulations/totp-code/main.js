'use strict';

/*
 * ワンタイムパスワードを計算する（TOTP、RFC 6238）。Crypt.hmac(Crypt.sha1) で本当に HMAC-SHA1 を計算し、動的切り捨て（RFC 4226）で 6・8 けたにする。RFC 6238 の試験ベクトルと一致することを確かめてある。
 */
const { $, seg, num } = window.Kit;
const { hmac, sha1, hex } = window.Crypt;
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const b32dec = (s) => { const c = s.toUpperCase().replace(/[^A-Z2-7]/g, ''); let bits = 0, v = 0; const out = []; for (const ch of c) { v = (v << 5) | B32.indexOf(ch); bits += 5; if (bits >= 8) { out.push((v >>> (bits - 8)) & 255); bits -= 8; } } return new Uint8Array(out); };
const b32enc = (b) => { let bits = 0, v = 0, out = ''; for (const x of b) { v = (v << 8) | x; bits += 8; while (bits >= 5) { out += B32[(v >>> (bits - 5)) & 31]; bits -= 5; } } if (bits) out += B32[(v << (5 - bits)) & 31]; return out; };
const state = { sec: 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', mode: 'now', fixT: 59, digits: 6, skew: 0 };
const lesson = { answer: 'show' };
function totp(key, t, digits) {
  const ctr = Math.floor(t / 30), msg = new Uint8Array(8), dv = new DataView(msg.buffer);
  dv.setUint32(0, Math.floor(ctr / 4294967296)); dv.setUint32(4, ctr >>> 0);
  const h = hmac(sha1, key, msg), off = h[19] & 15, bin = (((h[off] & 127) << 24) | (h[off + 1] << 16) | (h[off + 2] << 8) | h[off + 3]) >>> 0;
  return { ctr, msg, h, off, bin, code: String(bin % 10 ** digits).padStart(digits, '0') };
}
const nowT = () => (state.mode === 'now' ? Math.floor(Date.now() / 1000) : state.fixT);
function ring(left) { const c = $('ring'), g = c.getContext('2d'); g.clearRect(0, 0, 110, 110); g.lineWidth = 10; g.strokeStyle = '#e6e9ed'; g.beginPath(); g.arc(55, 55, 44, 0, 7); g.stroke(); g.strokeStyle = left <= 5 ? '#c0392b' : '#1f7ad1'; g.beginPath(); g.arc(55, 55, 44, -Math.PI / 2, -Math.PI / 2 + (left / 30) * 2 * Math.PI); g.stroke(); g.fillStyle = '#1f2933'; g.font = '700 22px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`${left}`, 55, 55); }
let lastKey = '';
function render(force) {
  const hide = lesson.answer !== 'show', key = b32dec(state.sec), t = nowT(), R = totp(key, t, state.digits), left = 30 - (t % 30), k = `${state.sec}|${R.ctr}|${state.digits}|${hide}`;
  ring(left);
  if (!force && k === lastKey) return; lastKey = k;
  $('uri').textContent = `otpauth://totp/教材?secret=${state.sec}&digits=${state.digits}&period=30`;
  $('code').textContent = hide ? '？'.repeat(state.digits) : `${R.code.slice(0, state.digits / 2)} ${R.code.slice(state.digits / 2)}`;
  $('when').textContent = `UNIX 時間 ${t.toLocaleString()} 秒（${new Date(t * 1000).toLocaleString('ja-JP')}）`;
  $('tIn').value = state.mode === 'fix' ? state.fixT : t;
  const hx = hex(R.h).match(/../g), bytes = hx.map((b, i) => (i === 19 ? `<i>${b}</i>` : i >= R.off && i < R.off + 4 ? `<b>${b}</b>` : b)).join(' ');
  $('steps').innerHTML = `<tr><th>段</th><th>計算</th><th>結果</th></tr>
<tr><td>1</td><td>カウンター ＝ ⌊ ${t.toLocaleString()} ÷ 30 ⌋</td><td class="mono">${R.ctr.toLocaleString()}</td></tr>
<tr><td>2</td><td>カウンターを 8 バイトに</td><td class="mono">${hex(R.msg).match(/../g).join(' ')}</td></tr>
<tr><td>3</td><td>鍵 ${key.length} バイト（Base32 を読みもどす）</td><td class="mono">${hex(key).match(/../g).join(' ')}</td></tr>
<tr><td>4</td><td>HMAC-SHA1（鍵, カウンター）＝ 20 バイト</td><td class="mono hx">${hide ? '？' : bytes}</td></tr>
<tr><td>5</td><td>最後のバイト <i>${hx[19]}</i> の下 4 ビット ＝ 取り出す場所</td><td class="mono">${hide ? '？' : `${R.off}（${R.off} バイト目から 4 バイト）`}</td></tr>
<tr><td>6</td><td>その 4 バイトの先頭ビットを 0 にした数</td><td class="mono">${hide ? '？' : R.bin.toLocaleString()}</td></tr>
<tr><td>7</td><td>10<sup>${state.digits}</sup> で割った余り</td><td class="mono">${hide ? '？' : `<b>${R.code}</b>`}</td></tr>`;
  $('guess').innerHTML = `1 回で当たる確率 ＝ 1 ÷ ${(10 ** state.digits).toLocaleString()}<br>30 秒に 3 回まで試せるとして、1 日で当たる確率<br>≒ 3 × 2,880 回 ÷ ${(10 ** state.digits).toLocaleString()} ＝ ${((3 * 2880) / 10 ** state.digits * 100).toFixed(state.digits === 6 ? 2 : 4)}%<br><span class="note">実際のサービスは、まちがいが続くとロックする。</span>`;
}
function tryLogin() {
  const t = nowT(), key = b32dec(state.sec), want = $('tryIn').value.replace(/\D/g, ''), phoneT = t + state.skew;
  const ok = [-1, 0, 1].map((w) => [w, totp(key, t + w * 30, state.digits).code]), hit = ok.find(([, c]) => c === want);
  $('tryOut').innerHTML = `スマホの時計で計算した数：<span class="mono">${totp(key, phoneT, state.digits).code}</span><br>サーバは、前後 30 秒を含む 3 つを受け付ける：${ok.map(([w, c]) => `<span class="mono">${c}</span>`).join('・')}<br>${hit ? `<span class="pill ok">ログインできた</span>${hit[0] ? '（時計が少しずれていても大丈夫）' : ''}` : '<span class="pill warn">ちがう</span> 時刻がずれすぎているか、鍵がちがう。'}`;
}
$('secIn').addEventListener('input', (e) => { const v = e.target.value.toUpperCase().replace(/[^A-Z2-7]/g, ''); if (v.length >= 16) { state.sec = v; render(true); } });
$('rndBtn').addEventListener('click', () => { const b = new Uint8Array(20); crypto.getRandomValues(b); state.sec = b32enc(b); $('secIn').value = state.sec; render(true); });
const setT = seg('tSeg', (v) => { state.mode = v; if (v === 'fix') state.fixT = Math.floor(Date.now() / 1000); render(true); });
$('tIn').addEventListener('change', (e) => { const n = Number(e.target.value); if (Number.isFinite(n) && n >= 0) { state.mode = 'fix'; setT('fix'); state.fixT = Math.floor(n); render(true); } });
const setD = seg('dSeg', (v) => { state.digits = Number(v); render(true); });
$('tryBtn').addEventListener('click', tryLogin);
$('skR').addEventListener('input', (e) => { state.skew = Math.round(Number(e.target.value)); $('skV').textContent = `${state.skew} 秒`; $('tryIn').value = totp(b32dec(state.sec), nowT() + state.skew, state.digits).code; tryLogin(); });
$('secIn').value = state.sec; $('skV').textContent = '0 秒';
setInterval(() => render(false), 250);
render(true);
window.Steps.init('totp-code', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (v.secret) { state.sec = v.secret; $('secIn').value = v.secret; }
    if (num(v.time) !== null) { state.mode = 'fix'; setT('fix'); state.fixT = Math.floor(num(v.time)); } else if (v.time === '' && v.live) { state.mode = 'now'; setT('now'); }
    if (v.digits) { state.digits = Number(v.digits); setD(v.digits); }
  }
  render(true);
});
