'use strict';

/*
 * VPN とトンネル（基本情報 ネットワーク・セキュリティ）。HTTPS と VPN の組み合わせごとに、途中の人から見える情報を表にする。暗号文はブラウザの Web Crypto（AES-GCM）で本当に作る。
 */
const { $, canvas, range, esc, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const { box, arrow } = window.Net;
const WHO = [['cafe', 'カフェの Wi-Fi'], ['isp', 'プロバイダ'], ['vpn', 'VPN サーバ'], ['site', '目的のサイト']];
const ME = '192.0.2.10', VPN = '198.51.100.7', SITE = '203.0.113.50', HOST = 'score.example.jp';
const state = { https: false, vpn: false, who: 'cafe', msg: 'テストの点数は 85 点でした', ov: 60, cipher: '' };
const lesson = { answer: 'show' };
const cv = $('cv');
// 見えるか（true）隠れているか。{ from, to, host, msg }
function view(w) {
  const H = state.https, V = state.vpn;
  if (w === 'vpn' && !V) return null;
  if (w === 'cafe' || w === 'isp') return V ? { from: ME, to: VPN, host: false, msg: false } : { from: ME, to: SITE, host: true, msg: !H };
  if (w === 'vpn') return { from: ME, to: SITE, host: true, msg: !H };
  return { from: V ? VPN : ME, to: SITE, host: true, msg: true };
}
function draw() {
  const { ctx, W, H } = canvas(cv), xs = state.vpn ? [0.06, 0.28, 0.5, 0.72, 0.93] : [0.08, 0.36, 0.64, 0.92], y = H * 0.55, labels = state.vpn ? ['自分', 'カフェ', 'プロバイダ', 'VPN', 'サイト'] : ['自分', 'カフェ', 'プロバイダ', 'サイト'], keys = state.vpn ? ['me', 'cafe', 'isp', 'vpn', 'site'] : ['me', 'cafe', 'isp', 'site'], bw = Math.min(W * 0.14, 90), bh = 38;
  if (state.vpn) { ctx.fillStyle = '#e6d8f5'; ctx.strokeStyle = '#7a4bb0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(xs[0] * W, y - 26, (xs[3] - xs[0]) * W, 52, 16); ctx.fill(); ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = '#7a4bb0'; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText('暗号化のトンネル', ((xs[0] + xs[3]) / 2) * W, y - 28); }
  for (let i = 0; i < xs.length - 1; i++) arrow(ctx, xs[i] * W + bw / 2, y, xs[i + 1] * W - bw / 2, y, { color: '#5b6672' });
  keys.forEach((k, i) => box(ctx, xs[i] * W - bw / 2, y - bh / 2, bw, bh, labels[i], { fill: k === state.who ? '#fff0b3' : k === 'me' ? '#e3effb' : '#fff', stroke: k === state.who ? '#b58900' : '#5b6672', width: k === state.who ? 3 : 1.5, size: 12 }));
  state.hit = keys.map((k, i) => ({ k, x: xs[i], w: bw }));
}
const redraw = redrawer(draw);
const cell = (v, shown) => (shown ? `<td class="bad">${esc(v)}</td>` : '<td class="good">🔒 見えない</td>');
function update() {
  const hide = lesson.answer !== 'show', opts = WHO.filter(([k]) => k !== 'vpn' || state.vpn); $('whoSel').innerHTML = opts.map(([k, n]) => `<option value="${k}">${n}から見る</option>`).join(''); if (!opts.find(([k]) => k === state.who)) state.who = 'cafe'; $('whoSel').value = state.who;
  $('httpsChk').checked = state.https; $('vpnChk').checked = state.vpn;
  const v = view(state.who), name = WHO.find(([k]) => k === state.who)[1];
  $('whoT').textContent = `${name}から見えるもの`;
  $('tb').innerHTML = hide ? '<tr><td class="note">どこまで見えるか予想しよう（答えは隠している）</td></tr>' : `<tr><th>送信元の IP</th><th>あて先の IP</th><th>サイトの名前</th><th>内容</th></tr><tr>${cell(v.from === ME ? `${v.from}（自分）` : `${v.from}（VPN）`, true)}${cell(v.to === VPN ? `${v.to}（VPN）` : `${v.to}（サイト）`, true)}${cell(HOST, v.host)}${cell(state.msg, v.msg)}</tr>`;
  const inner = (t, c) => `<div style="border:2px solid ${c};border-radius:8px;padding:6px;margin-top:4px;font-size:0.82rem">${t}</div>`;
  const ip = `<span class="mono">IP：${ME} → ${SITE}</span>`, body = state.https ? `🔒 TLS で暗号化：${esc(state.msg)}` : esc(state.msg), orig = inner(`元のパケット<br>${ip}<br>${body}`, '#5b6672');
  $('wrap').innerHTML = state.vpn ? inner(`<b style="color:#7a4bb0">外側のパケット</b><br><span class="mono">IP：${ME} → ${VPN}</span><br>🔒 ここから下は全部暗号化${orig}`, '#7a4bb0') : orig;
  $('cipher').textContent = (state.https || state.vpn) ? (state.cipher || '計算中…') : `暗号化なし：${state.msg}`;
  const inner0 = 1500 - 20 - 20, ov = state.vpn ? state.ov : 0, pay = inner0 - ov; $('ovR').value = state.ov; $('ovV').textContent = `${state.ov} B`;
  $('calc').innerHTML = `1 パケットの最大は 1500 バイト<br>IP 20 ＋ TCP 20 ${state.vpn ? `＋ VPN ${state.ov} ` : ''}を引くと<br>入る内容 ＝ 1500 − 40${state.vpn ? ` − ${state.ov}` : ''} ＝ <b>${pay} バイト</b>（効率 ${((pay / 1500) * 100).toFixed(1)}%）`;
  redraw();
}
async function encrypt() {
  try { const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt']), iv = crypto.getRandomValues(new Uint8Array(12)), c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(state.msg)); state.cipher = [...new Uint8Array(c)].map((b) => b.toString(16).padStart(2, '0')).join(' '); }
  catch { state.cipher = '（このブラウザでは暗号化の機能が使えません。https で開いてください）'; }
  update();
}
$('httpsChk').addEventListener('change', (e) => { state.https = e.target.checked; update(); });
$('vpnChk').addEventListener('change', (e) => { state.vpn = e.target.checked; update(); });
$('whoSel').addEventListener('change', (e) => { state.who = e.target.value; update(); });
$('msgIn').addEventListener('input', (e) => { state.msg = e.target.value; encrypt(); update(); });
range('ovR', (v) => { state.ov = Math.round(v); update(); });
cv.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, h = (state.hit || []).find((a) => Math.abs(a.x * r.width - x) < a.w / 2 + 4 && a.k !== 'me'); if (h) { state.who = h.k; update(); } });
new ResizeObserver(redraw).observe(cv);
$('msgIn').value = state.msg; update(); encrypt();
window.Steps.init('vpn-tunnel', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.https) state.https = v.https === 'on'; if (v.vpn) state.vpn = v.vpn === 'on'; if (v.who) state.who = v.who; if (num(v.ov) !== null) state.ov = Math.max(0, Math.round(num(v.ov))); }
  update();
});
