'use strict';

/*
 * HTTP リクエストを組み立てる（基本情報 ネットワーク）。生徒が書いた文字列を解釈して、ページの中の模擬サーバが状態コードを返す。外には通信しない。
 */
const { $, esc } = window.Kit;
const { hideable } = window.Plot;
const CODES = [[200, 'OK', '成功'], [201, 'Created', '作った'], [204, 'No Content', '成功（返す中身なし）'], [301, 'Moved Permanently', '引っ越した'], [400, 'Bad Request', '書き方がおかしい'], [401, 'Unauthorized', 'ログインが必要'], [404, 'Not Found', '見つからない'], [405, 'Method Not Allowed', 'その操作はできない'], [500, 'Internal Server Error', 'サーバの故障']];
const REASON = Object.fromEntries(CODES.map(([c, r]) => [c, r]));
const EX = {
  home: ['GET', '/', 'Host: example.jp', ''], list: ['GET', '/notes', 'Host: example.jp', ''],
  add: ['POST', '/notes', 'Host: example.jp\nContent-Type: application/json', '{"text": "テストは金曜"}'],
  secret: ['GET', '/secret', 'Host: example.jp', ''], old: ['GET', '/old', 'Host: example.jp', ''], none: ['GET', '/nothing', 'Host: example.jp', ''], boom: ['GET', '/boom', 'Host: example.jp', ''],
};
const state = { notes: [], got: new Set(), res: '' };
const lesson = { answer: 'show' };
const init = () => { state.notes = [{ id: 1, text: '買うもの：ノート' }, { id: 2, text: '宿題は 3 ページ' }]; };
function parseHeaders(t) { const h = {}, bad = []; t.split('\n').forEach((l) => { if (!l.trim()) return; const i = l.indexOf(':'); if (i <= 0) bad.push(l); else h[l.slice(0, i).trim().toLowerCase()] = l.slice(i + 1).trim(); }); return { h, bad }; }
// 模擬サーバ：[状態コード, ヘッダ, 本文]
function serve(m, path, hdr, body) {
  const { h, bad } = parseHeaders(hdr), json = (o, code = 200) => [code, { 'Content-Type': 'application/json' }, JSON.stringify(o, null, 1)], html = (b) => [200, { 'Content-Type': 'text/html' }, b];
  if (bad.length) return [400, {}, `ヘッダの書き方がおかしい：${bad[0]}`];
  if (!h.host) return [400, {}, 'HTTP/1.1 では Host ヘッダが必ず必要です'];
  if (!path.startsWith('/')) return [400, {}, 'パスは / で始めます'];
  const not = (allow) => [405, { Allow: allow }, `この場所で ${m} はできません`];
  if (path === '/') return m === 'GET' || m === 'HEAD' ? html('<h1>ようこそ</h1>') : not('GET, HEAD');
  if (path === '/old') return [301, { Location: '/' }, ''];
  if (path === '/boom') return [500, {}, 'サーバの中でエラーが起きました（送った側は悪くない）'];
  if (path === '/secret') { if (h.authorization !== 'Bearer abc123') return [401, { 'WWW-Authenticate': 'Bearer' }, h.authorization ? '合言葉がちがいます' : 'ログインが必要です。Authorization: Bearer abc123 を足してみよう']; return m === 'GET' ? json({ secret: 'テストの範囲は 3 章' }) : not('GET'); }
  if (path === '/notes') {
    if (m === 'GET' || m === 'HEAD') return json(state.notes);
    if (m === 'POST') { if (!/json/.test(h['content-type'] || '')) return [400, {}, 'Content-Type: application/json を付けて JSON を送ってください']; let o; try { o = JSON.parse(body); } catch { return [400, {}, '本文が JSON として読めません']; } if (!o || typeof o.text !== 'string') return [400, {}, '{"text": "…"} の形で送ってください']; const id = Math.max(0, ...state.notes.map((n) => n.id)) + 1, n = { id, text: o.text }; state.notes.push(n); return [201, { Location: `/notes/${id}`, 'Content-Type': 'application/json' }, JSON.stringify(n)]; }
    return not('GET, HEAD, POST');
  }
  const k = path.match(/^\/notes\/(\d+)$/);
  if (k) {
    const i = state.notes.findIndex((n) => n.id === Number(k[1]));
    if (i < 0) return [404, {}, 'そのメモはありません'];
    if (m === 'GET' || m === 'HEAD') return json(state.notes[i]);
    if (m === 'DELETE') { state.notes.splice(i, 1); return [204, {}, '']; }
    if (m === 'PUT') { let o; try { o = JSON.parse(body); } catch { return [400, {}, '本文が JSON として読めません']; } if (!o || typeof o.text !== 'string') return [400, {}, '{"text": "…"} の形で送ってください']; state.notes[i].text = o.text; return json(state.notes[i]); }
    return not('GET, HEAD, PUT, DELETE');
  }
  return [404, {}, `${path} は見つかりません`];
}
const rawText = () => { const b = $('body').value, m = $('mSel').value, hd = $('hdr').value.trim(); return `${m} ${$('path').value} HTTP/1.1\n${hd}${hd ? '\n' : ''}${b && m !== 'GET' ? `\n${b}` : ''}`; };
function send() {
  const m = $('mSel').value, [code, hs, body] = serve(m, $('path').value.trim(), $('hdr').value, $('body').value);
  state.got.add(code);
  const headLines = Object.entries(hs).map(([k, v]) => `${k}: ${v}`).join('\n');
  state.res = { code, text: `HTTP/1.1 ${code} ${REASON[code]}\n${headLines}${headLines ? '\n' : ''}${m === 'HEAD' || !body ? '' : `\n${body}`}` };
  update();
}
function update() {
  $('raw').textContent = rawText();
  const hide = lesson.answer !== 'show';
  $('res').textContent = state.res ? state.res.text : '（まだ送っていない）';
  $('res').style.color = !state.res ? '' : state.res.code < 300 ? '#a8e6c3' : state.res.code < 400 ? '#ffe39a' : '#ffb59d';
  $('codes').innerHTML = `<tr><th>コード</th><th>意味</th><th></th></tr>${CODES.map(([c, r, j]) => { const g = state.got.has(c); return `<tr class="${g ? 'on' : ''}"><td class="mono">${c}</td><td>${hide && !g ? '？' : `${r}（${j}）`}</td><td>${g ? '✓' : ''}</td></tr>`; }).join('')}`;
  $('sGot').textContent = `${state.got.size} ／ ${CODES.length}`;
}
function loadEx(k) { const e = EX[k]; if (!e) return; $('mSel').value = e[0]; $('path').value = e[1]; $('hdr').value = e[2]; $('body').value = e[3]; update(); }
['mSel', 'path', 'hdr', 'body'].forEach((id) => { $(id).addEventListener('input', update); $(id).addEventListener('change', update); });
$('sendBtn').addEventListener('click', send);
$('exSel').addEventListener('change', (e) => loadEx(e.target.value));
$('resetBtn').addEventListener('click', () => { init(); state.got.clear(); state.res = ''; update(); });
init(); loadEx('list');
window.Steps.init('http-request', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.ex) { loadEx(v.ex); $('exSel').value = v.ex; } state.res = ''; if (v.clear) { init(); state.got.clear(); } }
  update();
});
