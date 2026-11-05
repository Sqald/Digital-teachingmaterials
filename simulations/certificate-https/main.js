'use strict';

/*
 * HTTPS と電子証明書（情報Ⅰ (4)）
 * WebCrypto の ECDSA で教材用の認証局の鍵を作り、証明書の文に本当に署名・検証する。盗み見の例は AES-GCM で本当に暗号化する。
 * サイトはすべて架空。
 */
const { $, esc, num } = window.Kit;
const today = new Date().getFullYear();
const dt = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const SITES = [
  { id: 'ok', label: '桜銀行', url: 'https://www.sakura-ginkou.example/', cert: { 'ドメイン': 'www.sakura-ginkou.example', '発行した認証局': '教材ルート CA', '有効期限': dt(today + 1, 3, 31), '公開鍵': 'BH3f…a91c' }, safe: true, why: 'ドメインも期限も署名も正しい。' },
  { id: 'typo', label: '桜銀行（広告のリンク）', url: 'https://www.sakura-g1nkou.example/', cert: { 'ドメイン': 'www.sakura-g1nkou.example', '発行した認証局': '教材ルート CA', '有効期限': dt(today + 1, 1, 15), '公開鍵': 'A81d…77f0' }, safe: false, why: '鍵マークは出るが、ginkou の i が 1 になった別のドメイン。証明書はそのドメインの持ち主にも発行される。' },
  { id: 'expired', label: '学校サイト', url: 'https://www.koukou-rei.example/', cert: { 'ドメイン': 'www.koukou-rei.example', '発行した認証局': '教材ルート CA', '有効期限': dt(today - 1, 6, 30), '公開鍵': 'C0e2…13ab' }, safe: false, why: '期限切れ。管理が止まっているか、古い証明書を悪用しているかもしれない。' },
  { id: 'self', label: 'お店', url: 'https://shop-rei.example/', cert: { 'ドメイン': 'shop-rei.example', '発行した認証局': 'あやしい自称 CA', '有効期限': dt(today + 2, 2, 2), '公開鍵': '9a3f…eeee' }, self: true, safe: false, why: 'ブラウザが信頼する認証局の署名がない。誰でも作れる証明書。' },
  { id: 'wrong', label: '動画サイト', url: 'https://www.douga-rei.example/', cert: { 'ドメイン': 'mail.douga-rei-other.example', '発行した認証局': '教材ルート CA', '有効期限': dt(today + 1, 9, 9), '公開鍵': '77bb…0c1d' }, safe: false, why: '証明書のドメインが、見ているサイトと合わない。途中で別のサーバにすりかわったおそれがある。' },
  { id: 'http', label: '掲示板', url: 'http://keijiban-rei.example/', cert: null, safe: false, why: '暗号化も証明書もない。入力した内容は途中で読まれる。' },
];
const state = { site: 'ok', edit: {}, answered: {}, score: [0, 0], ca: null, fake: null, sigs: {} };
const lesson = { answer: 'show' };
const enc = new TextEncoder();
const fp = (obj) => JSON.stringify(Object.keys(obj).sort().map((k) => [k, obj[k]]));
async function setup() {
  const algo = { name: 'ECDSA', namedCurve: 'P-256' };
  state.ca = await crypto.subtle.generateKey(algo, true, ['sign', 'verify']);
  state.fake = await crypto.subtle.generateKey(algo, true, ['sign', 'verify']);
  for (const s of SITES) if (s.cert) state.sigs[s.id] = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, s.self ? state.fake.privateKey : state.ca.privateKey, enc.encode(fp(s.cert)));
  state.aes = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
  await render(); await renderWire();
}
const cur = () => SITES.find((s) => s.id === state.site);
const curCert = () => { const s = cur(); return s.cert ? { ...s.cert, ...(state.edit[s.id] || {}) } : null; };
const hexOf = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
async function render() {
  const s = cur(), box = $('sites'); box.innerHTML = '';
  SITES.forEach((x) => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = x.label + (state.answered[x.id] === undefined ? '' : state.answered[x.id] ? ' ○' : ' ×'); if (x.id === state.site) b.setAttribute('aria-pressed', 'true'); b.addEventListener('click', () => { state.site = x.id; $('res').textContent = ''; render(); }); box.append(b); });
  $('addr').textContent = s.url; $('lock').textContent = s.url.startsWith('https') ? '🔒' : '⚠';
  const c = curCert(), table = $('cert');
  if (!c) { table.innerHTML = '<tr><td>このサイトには証明書がありません</td></tr>'; }
  else {
    table.innerHTML = Object.entries(c).map(([k, v]) => `<tr><th>${k}</th><td><input class="text mono" data-k="${k}" value="${esc(v)}" style="padding:2px 6px;font-size:.82rem" aria-label="${k}"></td></tr>`).join('') + `<tr><th>署名</th><td class="mono" style="font-size:.7rem;white-space:normal;word-break:break-all">${hexOf(state.sigs[s.id]).slice(0, 48)}…</td></tr>`;
    table.querySelectorAll('input').forEach((i) => i.addEventListener('change', (e) => { const t = state.edit[s.id] = state.edit[s.id] || {}; t[e.target.dataset.k] = e.target.value; render(); }));
  }
  const host = s.url.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  let rows = [];
  if (!c) rows = [['暗号化', false, 'HTTP なので暗号化されない']];
  else {
    const caTrust = c['発行した認証局'] === '教材ルート CA';
    const sigOK = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, state.ca.publicKey, state.sigs[s.id], enc.encode(fp(c)));
    rows = [
      ['発行者を信頼できる', caTrust, caTrust ? 'ブラウザの一覧にある認証局' : '一覧にない認証局'],
      ['署名が正しい', sigOK, sigOK ? '認証局の公開鍵で検証できた' : '検証に失敗した（書きかえられたか、別の鍵で署名）'],
      ['ドメインが合う', c['ドメイン'] === host, `証明書 ${c['ドメイン']}／見ている ${host}`],
      ['期限内', new Date(c['有効期限']) > new Date(), `有効期限 ${c['有効期限']}`],
    ];
  }
  $('checks').innerHTML = rows.map(([n, ok, d]) => `<div><span class="pill ${ok ? 'ok' : 'warn'}">${ok ? '○' : '×'} ${n}</span> <span class="note">${esc(d)}</span></div>`).join('');
  const [a, b] = state.score; $('score').textContent = `正解 ${a} ／ まちがい ${b}`;
}
async function renderWire() {
  const m = $('msg').value, on = $('httpsChk').checked;
  if (!on) { $('wire').textContent = `POST /order HTTP/1.1\nHost: shop.example\n\n${m}`; $('wireNote').textContent = 'そのまま読める！ 同じ無線 LAN にいる人などに見られるおそれがある。'; return; }
  const iv = crypto.getRandomValues(new Uint8Array(12)), ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, state.aes, enc.encode(m));
  $('wire').textContent = hexOf(ct); $('wireNote').textContent = '本物の AES-GCM で暗号化した。同じ文でも毎回ちがう値になる（押すたびに変わる）。';
}
function answer(yes) { const s = cur(), ok = yes === s.safe; state.score[ok ? 0 : 1]++; state.answered[s.id] = ok; $('res').textContent = `${ok ? '○ そのとおり。' : '× おしい。'}${s.why}`; $('res').className = `result ${ok ? 'ok' : 'ng'}`; render(); }
$('yes').addEventListener('click', () => answer(true)); $('no').addEventListener('click', () => answer(false));
$('msg').addEventListener('input', renderWire); $('httpsChk').addEventListener('change', renderWire);
setup();
window.Steps.init('certificate-https', (v, { entered }) => {
  if (entered && v.site) { state.site = v.site; if (state.ca) render(); }
  if (entered && v.https !== undefined && v.https !== null && v.https !== '') { $('httpsChk').checked = v.https === 'on'; if (state.aes) renderWire(); }
});
