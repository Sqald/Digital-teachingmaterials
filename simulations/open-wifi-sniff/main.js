'use strict';

/*
 * 暗号化なしの Wi-Fi で見えるもの（模擬）。架空の 3 人の通信（DNS・HTTP のログイン・HTTPS・VPN）を、Wi-Fi の暗号化と各自の守り方に応じて「近くの人に見える形」に変えて表示する。実際の通信は何もしない。ドメインはすべて .example。
 */
const { $, seg, esc } = window.Kit;
const USERS = [['A さん', 'shop.example にログイン'], ['B さん', 'bank.example で残高を見る'], ['C さん', 'news.example を読む']];
const PLAIN = { 0: [['DNS', 'shop.example の住所は？'], ['HTTP', 'POST /login  id=aoi&password=sakura2026'], ['HTTP', 'GET /cart  Cookie: session=7f3a9c']], 1: [['DNS', 'bank.example の住所は？'], ['HTTP', 'GET /balance  （残高 52,800 円）']], 2: [['DNS', 'news.example の住所は？'], ['HTTP', 'GET /sports/today']] };
const state = { wifi: 'open', prot: ['http', 'https', 'vpn'] };
const lesson = { answer: 'show' };
const DOM = ['shop.example', 'bank.example', 'news.example'];
function view() {
  const rows = []; let pw = false, body = 0; const doms = new Set();
  USERS.forEach((u, k) => PLAIN[k].forEach(([pr, txt]) => {
    let to = DOM[k], shown, leak = false;
    if (state.wifi === 'wpa') { shown = '（Wi-Fi の暗号で、外からは読めない）'; to = '？'; }
    else if (state.prot[k] === 'vpn') { to = 'vpn.example'; shown = pr === 'DNS' ? '（VPN の中なので見えない）' : '（VPN で暗号化されていて読めない）'; }
    else if (pr === 'DNS') { shown = txt; doms.add(DOM[k]); leak = true; }
    else if (state.prot[k] === 'https') { shown = `HTTPS（${DOM[k]} への暗号化された通信。中身は読めない）`; doms.add(DOM[k]); }
    else { shown = txt; leak = true; body++; doms.add(DOM[k]); if (/password/.test(txt)) pw = true; }
    rows.push({ who: u[0], to, pr: state.wifi === 'wpa' ? '？' : state.prot[k] === 'vpn' ? 'VPN' : pr === 'HTTP' && state.prot[k] === 'https' ? 'HTTPS' : pr, shown, leak });
  }));
  return { rows, pw, body, doms };
}
function render() {
  const hide = lesson.answer !== 'show', V = view();
  $('users').innerHTML = `<tr><th>人</th><th>していること</th><th>守り方</th></tr>${USERS.map(([n, d], k) => `<tr><td>${n}</td><td>${d}</td><td><select data-u="${k}" aria-label="${n}の守り方"><option value="http" ${state.prot[k] === 'http' ? 'selected' : ''}>HTTP（https でない）</option><option value="https" ${state.prot[k] === 'https' ? 'selected' : ''}>HTTPS</option><option value="vpn" ${state.prot[k] === 'vpn' ? 'selected' : ''}>VPN</option></select></td></tr>`).join('')}`;
  $('pk').innerHTML = `<tr><th>だれ</th><th>あて先</th><th>種類</th><th>見える内容</th></tr>${V.rows.map((r) => `<tr class="${!hide && r.leak ? 'leak' : ''}"><td>${r.who}</td><td>${esc(r.to)}</td><td>${r.pr}</td><td>${hide ? '？' : esc(r.shown)}</td></tr>`).join('')}`;
  $('sPw').textContent = hide ? '？' : V.pw ? '見えた' : '見えない'; $('sPw').className = `v ${hide ? '' : V.pw ? 'bad' : 'good'}`;
  $('sDom').textContent = hide ? '？' : `${V.doms.size} 個`; $('sBody').textContent = hide ? '？' : `${V.body} 件`;
  $('msg').innerHTML = hide ? 'だれの何が見えると思う？ 予想してから開こう。' : V.pw ? '<span class="pill warn">危険</span> パスワードとログインの印（Cookie）がそのまま見えている。なりすましに使われるかもしれない。' : V.doms.size ? '中身は守られているが、どのサイトを見たかはわかる。' : '<span class="pill ok">安全</span> 外からは、ほとんど何もわからない。';
}
$('users').addEventListener('change', (e) => { const s = e.target.closest('[data-u]'); if (s) { state.prot[Number(s.dataset.u)] = s.value; render(); } });
const setWifi = seg('wifiSeg', (v) => { state.wifi = v; render(); });
render();
window.Steps.init('open-wifi-sniff', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.wifi) { state.wifi = v.wifi; setWifi(v.wifi); } if (v.prot === 'http') state.prot = ['http', 'http', 'http']; if (v.prot === 'https') state.prot = ['https', 'https', 'https']; if (v.prot === 'mix') state.prot = ['http', 'https', 'vpn']; if (v.prot === 'vpn') state.prot = ['vpn', 'vpn', 'vpn']; }
  render();
});
