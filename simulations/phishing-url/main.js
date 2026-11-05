'use strict';

/*
 * あやしい URL を見分ける（情報Ⅰ (1)(4)）。すべて架空の名前（.example や架空の会社）で、見分ける練習をするだけの画面。入力は外に送らない。
 */
const { $, esc, num, rng } = window.Kit;
const Q = [
  { type: 'url', title: 'さくら銀行のログイン画面', url: 'https://www.sakura-bank.example/login', real: true, why: 'ドメインは sakura-bank.example。公式のドメイン（下の「お題の前提」）と同じ。' },
  { type: 'url', title: 'さくら銀行のログイン画面', url: 'https://www.sakura-bank.example.login-check.xyz/', real: false, why: '最後のドメインは login-check.xyz。sakura-bank.example はただの飾り（サブドメイン）。' },
  { type: 'url', title: 'さくら銀行のログイン画面', url: 'https://www.sakura-bamk.example/login', real: false, why: 'bank ではなく bamk（m）。似た文字で別のドメインにしている。' },
  { type: 'url', title: 'さくら銀行のログイン画面', url: 'http://sakura-bank.example.secure-pay.top/verify', real: false, why: 'ドメインは secure-pay.top。さらに http で暗号化もされていない。' },
  { type: 'url', title: 'さくら銀行のお知らせ', url: 'https://news.sakura-bank.example/2026/11/info', real: true, why: 'news はサブドメイン。持ち主は sakura-bank.example で公式と同じ。' },
  { type: 'url', title: 'かえで通販の注文画面', url: 'https://kaede-shop.example/order?from=mail&id=88', real: true, why: 'ドメインは kaede-shop.example。? より後ろは入力の情報で、持ち主とは関係ない。' },
  { type: 'url', title: 'かえで通販の注文画面', url: 'https://example.net/kaede-shop.example/order', real: false, why: 'ドメインは example.net。kaede-shop.example は / より後ろにあるだけ。' },
  { type: 'url', title: 'かえで通販の注文画面', url: 'https://kaede-sh0p.example/order', real: false, why: 'shop の o が数字の 0 になっている。' },
  { type: 'mail', title: 'メール', from: 'さくら銀行 <info@sakura-bank-security.example>', subject: '【至急】口座が停止されました。24 時間以内に確認を', body: '下のリンクからログインして、暗証番号を入力してください。', url: 'https://sakura-bank-security.example/login', real: false, why: '差出人の名前はだれでも名乗れる。「至急」であせらせ、暗証番号を入力させようとしている。銀行はメールで暗証番号をたずねない。' },
  { type: 'mail', title: 'メール', from: 'かえで通販 <order@kaede-shop.example>', subject: 'ご注文ありがとうございます（注文番号 88）', body: '自分で注文した商品の確認メールです。配送状況は公式サイトで確かめられます。', url: 'https://kaede-shop.example/order?id=88', real: true, why: '自分の注文と合っていて、ドメインも公式どおり。あせらせる言葉もない。それでも心配なら公式アプリから確かめる。' },
  { type: 'mail', title: 'SMS', from: '宅配のお知らせ', subject: 'お荷物をお届けに上がりましたが不在でした', body: '再配達はこちらから。', url: 'https://bit.example/3xYz', real: false, why: '短縮 URL で行き先が見えない。不在の通知を装う SMS はよくある手口。配達会社の公式アプリや伝票の番号で確かめる。' },
  { type: 'url', title: 'さくら銀行のログイン画面', url: 'https://sakura-bank.example.@login-check.xyz/', real: false, why: '@ より前はユーザー名として扱われる。本当の行き先は login-check.xyz。' },
];
const state = { i: 0, order: [], ok: 0, answered: false };
const lesson = {};
const MULTI = ['co.jp', 'ne.jp', 'or.jp', 'ac.jp', 'ed.jp', 'go.jp', 'gr.jp', 'co.uk', 'com.au'];
function parseUrl(u) { const m = u.trim().match(/^([a-zA-Z][a-zA-Z0-9+.-]*):\/\/([^/?#]*)([^?#]*)(\?[^#]*)?(#.*)?$/); if (!m) return null; let host = m[2], user = ''; if (host.includes('@')) { const k = host.lastIndexOf('@'); user = host.slice(0, k); host = host.slice(k + 1); } host = host.replace(/:\d+$/, ''); const L = host.split('.'), last2 = L.slice(-2).join('.'), n = MULTI.includes(last2) ? 3 : 2, reg = L.slice(-n).join('.'), sub = L.slice(0, Math.max(0, L.length - n)).join('.'); return { scheme: m[1], user, host, sub, reg, path: m[3], query: m[4] || '' }; }
function hiUrl(u) { const p = parseUrl(u); if (!p) return esc(u); const i = u.lastIndexOf(p.reg, u.indexOf(p.host) + p.host.length), a = u.slice(0, i), b = u.slice(i, i + p.reg.length), c = u.slice(i + p.reg.length); return `${esc(a)}<span style="background:#fff3b8;font-weight:700">${esc(b)}</span>${esc(c)}`; }
function renderPanel() { const p = parseUrl($('url').value); if (!p) { $('parts').innerHTML = '<tr><td>https:// から始まる形で書こう</td></tr>'; $('owner').textContent = ''; return; } $('parts').innerHTML = [['プロトコル', p.scheme], ...(p.user ? [['（ユーザー名）', p.user]] : []), ['サブドメイン', p.sub || '—'], ['ドメイン（持ち主）', p.reg], ['パス', p.path || '/'], ['クエリ', p.query || '—']].map(([k, v]) => `<tr class="${k.startsWith('ドメイン') ? 'on' : ''}"><th>${k}</th><td class="mono" style="white-space:normal;word-break:break-all">${esc(v)}</td></tr>`).join(''); $('owner').innerHTML = `このページの持ち主は <b class="mono">${esc(p.reg)}</b>${p.scheme === 'http' ? '　<span class="pill warn">暗号化なし</span>' : ''}`; }
function render() {
  const q = Q[state.order[state.i]];
  $('prog').textContent = `${Math.min(state.i + 1, Q.length)} / ${Q.length} 問`; $('score').textContent = `正解 ${state.ok}`;
  $('explain').hidden = !state.answered; $('next').hidden = !state.answered; $('real').disabled = $('fake').disabled = state.answered || !q;
  if (!q) { $('card').innerHTML = `<div class="readout" style="font-size:1.2rem">おわり！ <b>${state.ok} / ${Q.length}</b> 問正解</div>`; $('explain').hidden = true; $('next').hidden = true; return; }
  const u = state.answered ? hiUrl(q.url) : esc(q.url);
  $('card').innerHTML = q.type === 'url' ? `<div class="label">${esc(q.title)}</div><div class="row" style="border:1px solid var(--line);border-radius:999px;padding:8px 14px;background:#fff"><span>${q.url.startsWith('https') ? '🔒' : '⚠'}</span><span class="mono" style="word-break:break-all">${u}</span></div><div class="note">お題の前提：公式のドメインは sakura-bank.example（さくら銀行）、kaede-shop.example（かえで通販）です。すべて架空です。</div>` : `<div class="label">${esc(q.title)}</div><div class="readout" style="line-height:1.8"><b>差出人：</b>${esc(q.from)}<br><b>件名：</b>${esc(q.subject)}<br>${esc(q.body)}<br><span class="mono" style="color:#1f7ad1;word-break:break-all">${u}</span></div>`;
}
function ans(real) { const q = Q[state.order[state.i]]; if (!q || state.answered) return; const ok = real === q.real; if (ok) state.ok++; state.answered = true; $('explain').innerHTML = `${ok ? '<span class="pill ok">正解</span>' : '<span class="pill warn">ちがう</span>'} これは <b>${q.real ? '本物' : 'あやしい'}</b>。${esc(q.why)}`; $('url').value = q.url; renderPanel(); render(); }
function restart(seed) { const R = rng(seed ?? 5); state.order = R.shuffle(Q.map((_, i) => i)); state.i = 0; state.ok = 0; state.answered = false; render(); }
$('real').addEventListener('click', () => ans(true)); $('fake').addEventListener('click', () => ans(false));
$('next').addEventListener('click', () => { state.i++; state.answered = false; render(); });
$('restart').addEventListener('click', () => restart());
$('url').addEventListener('input', renderPanel);
restart(); renderPanel();
window.Steps.init('phishing-url', (v, { entered }) => {
  if (entered) { if (v.reset) restart(num(v.seed) ?? 5); if (v.url) { $('url').value = String(v.url); renderPanel(); } }
});
