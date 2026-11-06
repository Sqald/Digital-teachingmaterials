'use strict';

/*
 * Cookie とセッション（基本情報 ネットワーク・セキュリティ）。ページの中の模擬サーバで、ログイン・Cookie・盗難（模擬）を体験する。
 * セッション ID は crypto.getRandomValues で作る。ユーザーは guest / password のみ。
 */
const { $, esc } = window.Kit;
const USERS = { guest: 'password', hanako: 'hana2026' };
const state = { sess: {}, jar: null, accept: true, httpOnly: false, secure: false, stolen: null, wire: '', view: '', atk: '', atkV: '' };
const lesson = {};
const rid = () => [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, '0')).join('');
function log(req, res) { state.wire = `▶ ブラウザ → サーバ\n${req}\n\n◀ サーバ → ブラウザ\n${res}`; }
const flags = () => `${state.secure ? '; Secure' : ''}${state.httpOnly ? '; HttpOnly' : ''}`;
function login() {
  const u = $('user').value.trim(), p = $('pw').value, req = `POST /login\nname=${u}&password=${'*'.repeat(p.length)}`;
  if (USERS[u] !== p) { log(req, '401 名前かパスワードがちがう'); state.view = '<span class="pill warn">ログインできない</span> 名前 guest、パスワード password で試そう。'; return; }
  const id = rid(); state.sess[id] = { user: u, alive: true };
  log(req, `200 OK\nSet-Cookie: sid=${id}${flags()}`);
  if (state.accept) { state.jar = id; state.view = `<span class="pill ok">ログインした</span> ${esc(u)} さん。番号を Cookie で受け取った。`; }
  else { state.view = 'ログインは成功したが、Cookie を受け取らなかった。マイページを開くとどうなる？'; }
}
function mypage() {
  const c = state.jar, req = `GET /mypage${c ? `\nCookie: sid=${c}` : '\n（Cookie なし）'}`, s = c && state.sess[c];
  if (s && s.alive) { log(req, `200 OK\n${s.user} さんのページ`); state.view = `<b>${esc(s.user)} さんのマイページ</b>：成績・住所が見える`; }
  else { log(req, '302 /login に移動'); state.view = '<span class="pill warn">ログイン画面に戻された</span> サーバは、だれからの通信かわからない。'; }
}
function logout() { const c = state.jar; if (c && state.sess[c]) state.sess[c].alive = false; state.jar = null; log(`POST /logout${c ? `\nCookie: sid=${c}` : ''}`, '200 OK\nSet-Cookie: sid=; 期限切れ'); state.view = 'ログアウトした。サーバの記録も無効になる。'; }
function render() {
  $('myView').innerHTML = state.view || 'まずログイン：名前 guest、パスワード password';
  $('jar').textContent = state.jar ? `sid=${state.jar}${flags()}` : '（なし）';
  const rows = Object.entries(state.sess);
  $('sess').innerHTML = `<tr><th>セッション ID</th><th>だれ</th><th>状態</th></tr>${rows.map(([k, v]) => `<tr class="${v.alive ? '' : 'off'}"><td class="mono">${k.slice(0, 8)}…</td><td>${esc(v.user)}</td><td>${v.alive ? '有効' : '無効'}</td></tr>`).join('') || '<tr><td colspan="3" class="note">まだない</td></tr>'}`;
  $('wire').textContent = state.wire || '（まだやりとりがない）';
  $('attackMsg').innerHTML = state.atk || '他人の Cookie を盗めるのは、どんな場合？';
  $('attackView').innerHTML = state.atkV || '—';
  $('cookieChk').checked = state.accept; $('httponlyChk').checked = state.httpOnly; $('secureChk').checked = state.secure;
  $('useBtn').disabled = !state.stolen;
}
const acts = { loginBtn: login, mypageBtn: mypage, logoutBtn: logout };
Object.entries(acts).forEach(([id, f]) => $(id).addEventListener('click', () => { f(); render(); }));
$('expireBtn').addEventListener('click', () => { Object.values(state.sess).forEach((s) => { s.alive = false; }); state.view = 'すべてのセッションの期限が切れた。もう一度ログインが必要。'; render(); });
$('cookieChk').addEventListener('change', (e) => { state.accept = e.target.checked; if (!state.accept) state.jar = null; render(); });
$('httponlyChk').addEventListener('change', (e) => { state.httpOnly = e.target.checked; render(); });
$('secureChk').addEventListener('change', (e) => { state.secure = e.target.checked; render(); });
$('xssBtn').addEventListener('click', () => { if (!state.jar) state.atk = 'Cookie がまだないので、盗むものがない。'; else if (state.httpOnly) { state.atk = '<span class="pill ok">防げた</span> HttpOnly があるので、スクリプトは Cookie を読めない。'; } else { state.stolen = state.jar; state.atk = `<span class="pill warn">盗まれた！</span> スクリプトが読みとった：sid=${state.jar.slice(0, 8)}…`; } render(); });
$('wifiBtn').addEventListener('click', () => { if (!state.jar) state.atk = 'Cookie がまだないので、盗むものがない。'; else if (state.secure) { state.atk = '<span class="pill ok">防げた</span> Secure があるので Cookie は暗号化された HTTPS でだけ送られ、盗み見ても読めない。'; } else { state.stolen = state.jar; state.atk = `<span class="pill warn">盗まれた！</span> 暗号化されていない通信から見えた：sid=${state.jar.slice(0, 8)}…`; } render(); });
$('useBtn').addEventListener('click', () => { const s = state.sess[state.stolen]; state.atkV = s && s.alive ? `<span class="pill warn">なりすまし成功</span> パスワードを知らないのに ${esc(s.user)} さんのページが見えた！` : '<span class="pill ok">失敗</span> この番号はもう無効。ログアウトや時間切れで守られた。'; render(); });
render();
window.Steps.init('cookie-session', (v, { entered }) => {
  if (entered) { if (v.clear) Object.assign(state, { sess: {}, jar: null, stolen: null, wire: '', view: '', atk: '', atkV: '' }); if (v.accept) state.accept = v.accept === 'on'; if (v.httpOnly) state.httpOnly = v.httpOnly === 'on'; if (v.secure) state.secure = v.secure === 'on'; if (v.fill) { $('user').value = 'guest'; $('pw').value = 'password'; } }
  render();
});
