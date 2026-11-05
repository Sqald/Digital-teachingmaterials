'use strict';

/*
 * 認証のしくみ（情報Ⅰ (4)）
 * 生徒が同じ言葉を打つキーの間かくを実際にはかって「打ち方の特徴」を登録し、新しい入力とのずれからスコアを計算する。
 * ワンタイムパスワードは WebCrypto の HMAC-SHA-1 で本物の TOTP（RFC 6238）を計算する。
 */
const { $, canvas, chart, seg, range, num, rng } = window.Kit;
const { hideable, redrawer, COLORS, FONT } = window.Plot;
const PHRASE = 'password';
const state = { tab: 'bio', th: 50, who: 'me', enroll: [], cur: [], times: [], me: [], other: [], last: null, k: [10, 3, 1], use: [true, true, false] };
const lesson = { answer: 'show' };
const NEED = 5;
const cv = $('cv');
const profile = () => { const n = state.enroll.length; if (!n) return null; const L = state.enroll[0].length, mu = new Array(L).fill(0), sd = new Array(L).fill(0); state.enroll.forEach((e) => e.forEach((v, i) => { mu[i] += v / n; })); state.enroll.forEach((e) => e.forEach((v, i) => { sd[i] += (v - mu[i]) ** 2 / n; })); return { mu, sd: sd.map((v) => Math.max(25, Math.sqrt(v))) }; };
// スコア：平均からのずれが小さいほど 100 に近い
const score = (iv) => { const p = profile(); let s = 0; iv.forEach((v, i) => { s += Math.abs(v - p.mu[i]) / p.sd[i]; }); return Math.max(0, Math.min(100, 100 - (s / iv.length) * 22)); };
// 例の分布（まだデータが少ないときの見本）
const R0 = rng(4), SAMPLE = { me: Array.from({ length: 300 }, () => Math.min(100, Math.max(0, 72 + R0.normal() * 12))), other: Array.from({ length: 300 }, () => Math.min(100, Math.max(0, 38 + R0.normal() * 14))) };
const data = () => ({ me: state.me.length >= 4 ? state.me : SAMPLE.me, other: state.other.length >= 4 ? state.other : SAMPLE.other, sample: state.me.length < 4 || state.other.length < 4 });
function draw() {
  if (state.tab !== 'bio') return;
  const { ctx, W, H } = canvas(cv), d = data(), bins = 25, bw = 100 / bins, hist = (a) => { const c = new Array(bins).fill(0); a.forEach((v) => { c[Math.min(bins - 1, Math.floor(v / bw))]++; }); return c.map((x) => x / a.length); };
  const A = hist(d.me), B = hist(d.other), ym = Math.max(...A, ...B, 0.05) * 1.2, hidden = lesson.answer !== 'show';
  const c = chart(ctx, { x: 0, y: 0, w: W, h: H }, { x: [0, 100], xTicks: 10, y: [0, ym], xLabel: 'スコア（高いほど本人らしい）', yLabel: `割合${d.sample ? '（今は例のデータ）' : ''}`, padL: 44, yFmt: (v) => `${Math.round(v * 100)}%`, series: [] });
  if (!hidden) { A.forEach((v, i) => { ctx.fillStyle = 'rgba(31,122,209,.55)'; ctx.fillRect(c.X(i * bw), c.Y(v), c.X(bw) - c.X(0) - 1, c.y0 - c.Y(v)); }); B.forEach((v, i) => { ctx.fillStyle = 'rgba(226,112,58,.55)'; ctx.fillRect(c.X(i * bw), c.Y(v), c.X(bw) - c.X(0) - 1, c.y0 - c.Y(v)); }); }
  const x = c.X(state.th); ctx.strokeStyle = COLORS.red; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, c.y0); ctx.lineTo(x, c.y1); ctx.stroke(); ctx.lineWidth = 1;
  ctx.fillStyle = COLORS.main; ctx.font = `700 12px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText('青：本人', c.x0 + 6, c.y1 + 14); ctx.fillStyle = COLORS.warm; ctx.fillText('橙：他人', c.x0 + 60, c.y1 + 14);
  if (state.last !== null) { ctx.fillStyle = COLORS.ink; ctx.beginPath(); ctx.arc(c.X(state.last), c.y0 - 8, 6, 0, 7); ctx.fill(); }
}
const redraw = redrawer(draw);
function update() {
  $('bioBox').hidden = state.tab !== 'bio'; $('otpBox').hidden = state.tab !== 'otp';
  $('thR').value = state.th; $('thV').textContent = state.th;
  const n = state.enroll.length;
  $('bioLabel').innerHTML = n < NEED ? `<b>登録：</b>「${PHRASE}」と打って Enter を押す。いつもの打ち方で ${NEED} 回。` : `<b>確認：</b>「${PHRASE}」と打って Enter。隣の人にも打ってもらおう。`;
  $('count').textContent = n < NEED ? `登録 ${n} / ${NEED}` : `本人 ${state.me.length} 回・他人 ${state.other.length} 回`;
  const d = data(), f = d.me.filter((v) => v < state.th).length / d.me.length, a = d.other.filter((v) => v >= state.th).length / d.other.length, hidden = lesson.answer !== 'show';
  hideable($('frr'), `${(f * 100).toFixed(0)}%`, hidden); hideable($('far'), `${(a * 100).toFixed(0)}%`, hidden);
  $('roc').innerHTML = `しきい値を上げる → 他人は通りにくいが、本人もはじかれやすい。<br>銀行の金庫とスマホのロック、どちらを厳しくする？`;
  [0, 1, 2].forEach((i) => { $(`k${i + 1}`).value = state.k[i]; $(`v${i + 1}`).textContent = `${state.k[i]}%`; $(`c${i + 1}`).checked = state.use[i]; });
  let p = 1, parts = []; state.use.forEach((u, i) => { if (u) { p *= state.k[i] / 100; parts.push(`${state.k[i]}%`); } });
  $('mfa').innerHTML = parts.length ? `破られる確率 ＝ ${parts.join(' × ')} ＝ <b>${(p * 100).toFixed(p < 0.0001 ? 5 : 3)}%</b><br><span class="note">それぞれが無関係だと仮定した計算</span>` : '要素を選ぼう';
  redraw();
}
function finishTyping() {
  const txt = $('typeIn').value;
  if (txt !== PHRASE || state.times.length !== PHRASE.length) { $('verdict').innerHTML = `<span class="pill warn">「${PHRASE}」と正しく打とう（まちがえたら消さずにやり直し）</span>`; $('typeIn').value = ''; state.times = []; return; }
  const iv = state.times.slice(1).map((t, i) => t - state.times[i]);
  if (state.enroll.length < NEED) { state.enroll.push(iv); $('verdict').textContent = `記録しました：キーの間かく ${iv.map((v) => Math.round(v)).join('・')} ミリ秒`; }
  else {
    const s = score(iv); state.last = s; (state.who === 'me' ? state.me : state.other).push(s);
    const ok = s >= state.th;
    $('verdict').innerHTML = `スコア <b>${s.toFixed(0)}</b>（しきい値 ${state.th}）→ ${ok ? '<span class="pill ok">本人と判定</span>' : '<span class="pill warn">他人と判定</span>'}`;
  }
  $('typeIn').value = ''; state.times = []; update();
}
$('typeIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); finishTyping(); return; } if (e.key === 'Backspace') { state.times = []; $('typeIn').value = ''; e.preventDefault(); return; } if (e.key.length === 1 && !e.repeat) state.times.push(performance.now()); });
$('resetBtn').addEventListener('click', () => { Object.assign(state, { enroll: [], me: [], other: [], last: null, times: [] }); $('verdict').textContent = ''; $('typeIn').value = ''; update(); });
const setWho = seg('whoSeg', (v) => { state.who = v; });
const setTab = seg('tabSeg', (v) => { state.tab = v; update(); });
range('thR', (v) => { state.th = Math.round(v); update(); });
[0, 1, 2].forEach((i) => { range(`k${i + 1}`, (v) => { state.k[i] = v; update(); }); $(`c${i + 1}`).addEventListener('change', (e) => { state.use[i] = e.target.checked; update(); }); });
// TOTP
const SECRET = new TextEncoder().encode('digital-teaching-materials-demo');
let keyP = null;
async function totp(counter) { keyP = keyP || crypto.subtle.importKey('raw', SECRET, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']); const k = await keyP, b = new ArrayBuffer(8), dv = new DataView(b); dv.setUint32(4, counter); const h = new Uint8Array(await crypto.subtle.sign('HMAC', k, b)), o = h[19] & 15, v = (((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1000000; return String(v).padStart(6, '0'); }
let lastCounter = null;
async function tick() { const now = Date.now() / 1000, c = Math.floor(now / 30), left = 30 - Math.floor(now % 30); if (c !== lastCounter) { const prev = await totp(c - 1), cur = await totp(c); $('otpPhone').textContent = cur; $('otpOld').textContent = prev; lastCounter = c; } $('otpLeft').textContent = `あと ${left} 秒で変わる`; }
setInterval(tick, 1000); tick();
$('loginBtn').addEventListener('click', async () => { const pw = $('pass').value === 'sakura', c = Math.floor(Date.now() / 30000), code = $('code').value.trim(), good = code === await totp(c); $('loginRes').innerHTML = pw && good ? '<span class="pill ok">ログインできた</span> 2 つの要素（知識と所有）がそろった。' : !pw ? '<span class="pill warn">パスワードがちがう</span>' : code === $('otpOld').textContent ? '<span class="pill warn">古い番号</span> 30 秒前の番号はもう使えない。盗まれても大丈夫なわけ。' : '<span class="pill warn">番号がちがう</span> パスワードだけ知っていても入れない。'; });
new ResizeObserver(redraw).observe(cv);
update();
window.Steps.init('authentication', (v, { entered }) => {
  if (entered) { if (v.tab) { state.tab = v.tab; setTab(v.tab); } if (num(v.th) !== null) state.th = num(v.th); }
  lesson.answer = v.answer;
  update();
});
