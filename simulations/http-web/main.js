'use strict';

/*
 * Web ページが表示されるまで（情報Ⅰ (4)）
 * 架空のサイトのファイル一覧を持ち、HTML → その中の CSS・画像・JavaScript の順に取りに行く流れを、
 * 速度と往復の時間から計算して時間の図にする。本物の通信はしない（教材の中の模擬サーバ）。
 */
const { $, canvas, range, num, esc } = window.Kit;
const { redrawer, COLORS, FONT, hideable } = window.Plot;
const SITE = {
  '/': { type: 'text/html', size: 6000, deps: ['/style.css', '/hero.jpg', '/logo.png', '/app.js'], title: '桜高校 文化祭 2026', body: '<h2>桜高校 文化祭 2026</h2><p>11 月 3 日に開催します。みなさんの来場を待っています。</p>' },
  '/access': { type: 'text/html', size: 3000, deps: ['/style.css', '/map.png'], title: 'アクセス', body: '<h2>アクセス</h2><p>駅から歩いて 5 分です。</p>' },
  '/old': { redirect: '/access' },
  '/style.css': { type: 'text/css', size: 15000 },
  '/hero.jpg': { type: 'image/jpeg', size: 900000 },
  '/logo.png': { type: 'image/png', size: 40000 },
  '/map.png': { type: 'image/png', size: 300000 },
  '/app.js': { type: 'text/javascript', size: 120000 },
};
const HOST = 'bunkasai.example';
const URLS = [`https://${HOST}/`, `https://${HOST}/access`, `https://${HOST}/old`, `https://${HOST}/nai`];
$('urls').innerHTML = URLS.map((u) => `<option value="${u}">`).join('');
const COLOR = { 'text/html': COLORS.main, 'text/css': COLORS.second, 'image/jpeg': COLORS.warm, 'image/png': COLORS.warm, 'text/javascript': COLORS.third };
const state = { url: URLS[0], bw: 10, rtt: 80, par: 2, https: true, cache: new Set(), log: [], sel: 0, t: 0, end: 0, playing: false };
const lesson = { answer: 'show' };
const cv = $('cv');
const txMs = (bytes) => (bytes * 8) / (state.bw * 1e6) * 1000;
function load(reload) {
  if (reload === 'same') state.cache = new Set(state.prevCache || []); else state.prevCache = new Set(state.cache);
  const u = state.url.trim(), m = u.match(/^(https?):\/\/([^/]+)(\/.*)?$/), log = [];
  let t = 0;
  if (!m || m[2] !== HOST) { state.log = [{ path: u, status: 0, type: '', size: 0, start: 0, end: 0, note: 'DNS で見つからない名前（この教材のサイトだけ読めます）' }]; state.end = 0; render(); return; }
  t += state.rtt; const dns = t; log.push({ path: `DNS: ${HOST}`, status: 'DNS', type: 'dns', size: 100, start: 0, end: t, note: 'IP アドレスを調べる' });
  const connect = state.rtt * (state.https ? 2 : 1); log.push({ path: state.https ? 'TCP＋TLS の接続' : 'TCP の接続', status: 'CONN', type: 'conn', size: 200, start: t, end: t + connect, note: state.https ? '暗号化の準備に往復がふえる' : '' }); t += connect;
  let path = m[3] || '/';
  const fetchOne = (p, at) => {
    const f = SITE[p];
    if (!f) { const e = at + state.rtt + txMs(300); log.push({ path: p, status: 404, type: 'text/html', size: 300, start: at, end: e, note: 'そのファイルはない' }); return { end: e, f: null }; }
    if (f.redirect) { const e = at + state.rtt; log.push({ path: p, status: 301, type: '', size: 200, start: at, end: e, location: f.redirect, note: `別の場所（${f.redirect}）へ移動した` }); return { end: e, f, next: f.redirect }; }
    const cached = state.cache.has(p) && reload !== 'hard';
    const e = at + state.rtt + (cached ? 0 : txMs(f.size));
    log.push({ path: p, status: cached ? 304 : 200, type: f.type, size: cached ? 200 : f.size, start: at, end: e, note: cached ? 'キャッシュと同じなので本体は送られない' : '' });
    state.cache.add(p);
    return { end: e, f };
  };
  let r = fetchOne(path, t);
  while (r.next) { path = r.next; r = fetchOne(path, r.end); }
  const page = r.f; t = r.end;
  if (page && page.deps) {
    const slots = new Array(state.par).fill(t);
    for (const d of page.deps) { const i = slots.indexOf(Math.min(...slots)); const q = fetchOne(d, slots[i]); slots[i] = q.end; }
    t = Math.max(...slots);
  }
  state.log = log; state.end = t; state.page = page; state.path = path; state.sel = Math.min(state.sel, log.length - 1);
  render();
}
function drawWaterfall() {
  const { ctx, W, H } = canvas(cv), L = state.log, n = L.length, rowH = Math.min(22, (H - 18) / Math.max(1, n)), maxT = Math.max(state.end, 100), X = (t) => 150 + (t / maxT) * (W - 160);
  ctx.font = `11px ${FONT}`; ctx.textBaseline = 'middle';
  const st = window.Plot.niceStep(maxT, 6); ctx.strokeStyle = '#e6e9ed'; ctx.fillStyle = COLORS.soft; ctx.textAlign = 'center';
  for (let t = 0; t <= maxT; t += st) { ctx.beginPath(); ctx.moveTo(X(t), 0); ctx.lineTo(X(t), H - 14); ctx.stroke(); ctx.fillText(t >= 1000 ? `${(t / 1000).toFixed(1)}s` : `${Math.round(t)}ms`, X(t), H - 6); }
  L.forEach((e, i) => {
    const y = i * rowH + 2, c = e.status === 404 || e.status === 0 ? COLORS.red : COLOR[e.type] || '#9aa5b1';
    if (i === state.sel) { ctx.fillStyle = '#e3effb'; ctx.fillRect(0, y - 1, W, rowH); }
    ctx.fillStyle = COLORS.ink; ctx.textAlign = 'left'; ctx.fillText(e.path.length > 22 ? `${e.path.slice(0, 21)}…` : e.path, 2, y + rowH / 2);
    ctx.fillStyle = c; ctx.fillRect(X(e.start), y + 3, Math.max(2, X(e.end) - X(e.start)), rowH - 6);
  });
}
const redraw = redrawer(drawWaterfall);
const human = (b) => (b >= 1e6 ? `${(b / 1e6).toFixed(2)} MB` : b >= 1000 ? `${(b / 1000).toFixed(0)} KB` : `${b} B`);
function render() {
  $('bwR').value = state.bw; $('bwV').textContent = state.bw; $('rttR').value = state.rtt; $('rttV').textContent = state.rtt; $('parR').value = state.par; $('parV').textContent = state.par; $('httpsChk').checked = state.https;
  if (document.activeElement !== $('url')) $('url').value = state.url;
  const list = $('list'); list.innerHTML = '';
  state.log.forEach((e, i) => { const b = document.createElement('button'); b.className = 'btn'; b.style.cssText = 'justify-content:space-between;padding:4px 8px;font-size:.82rem'; if (i === state.sel) b.setAttribute('aria-pressed', 'true'); b.innerHTML = `<span class="mono">${esc(e.path)}</span><span class="pill ${e.status === 404 ? 'warn' : e.status === 304 ? 'ok' : ''}">${e.status || '失敗'}</span>`; b.addEventListener('click', () => { state.sel = i; render(); }); list.append(b); });
  const e = state.log[state.sel];
  if (e) {
    const isReq = typeof e.status === 'number' && e.status > 0;
    $('req').textContent = isReq ? `GET ${e.path} HTTP/1.1\nHost: ${HOST}\nUser-Agent: （ブラウザの名前）\nAccept: ${e.type || '*/*'}${e.status === 304 ? '\nIf-None-Match: "前にもらった印"' : ''}` : `（${e.note || 'HTTP の前の準備'}）`;
    const names = { 200: 'OK', 301: 'Moved Permanently', 304: 'Not Modified', 404: 'Not Found' };
    $('res').textContent = isReq ? `HTTP/1.1 ${e.status} ${names[e.status]}\nContent-Type: ${e.type}\nContent-Length: ${e.status === 200 ? e.size : 0}${e.location ? `\nLocation: ${e.location}` : ''}\n\n${e.status === 200 && e.type === 'text/html' ? `<!doctype html>\n<html>\n<head>\n  <title>${SITE[e.path].title}</title>\n${(SITE[e.path].deps || []).filter((d) => d.endsWith('.css')).map((d) => `  <link rel="stylesheet" href="${d}">`).join('\n')}\n</head>\n<body>\n  ${SITE[e.path].body}\n${(SITE[e.path].deps || []).filter((d) => !d.endsWith('.css')).map((d) => (d.endsWith('.js') ? `  <script src="${d}"></script>` : `  <img src="${d}">`)).join('\n')}\n</body>\n</html>` : e.status === 200 ? '（ファイルの中身）' : e.status === 404 ? '<h1>ページが見つかりません</h1>' : ''}` : '';
  }
  const hidden = lesson.answer !== 'show';
  hideable($('total'), state.end >= 1000 ? `${(state.end / 1000).toFixed(2)} 秒` : `${Math.round(state.end)} ミリ秒`, hidden);
  $('count').textContent = `${state.log.filter((x) => typeof x.status === 'number' && x.status).length} 回`;
  hideable($('bytes'), human(state.log.reduce((a, x) => a + x.size, 0)), hidden);
  const p = state.page, last = state.log.find((x) => x.path === state.path);
  if (!state.log.length || state.log[0].status === 0) $('page').innerHTML = `<p style="color:#b4471a">このサイトにアクセスできません：${esc(state.log[0]?.note || '')}</p>`;
  else if (last && last.status === 404 || !p) $('page').innerHTML = '<h1>404 Not Found</h1><p>ページが見つかりません</p>';
  else {
    const has = (x) => state.log.some((l) => l.path === x);
    const styled = has('/style.css');
    $('page').innerHTML = `<div style="${styled ? 'font-family:var(--font);color:#23304a' : ''}">${p.body}${has('/logo.png') ? `<div style="display:inline-block;width:42px;height:42px;background:#e2703a;border-radius:50%;vertical-align:middle;margin-right:8px"></div>` : ''}${has('/hero.jpg') ? '<div style="height:60px;background:linear-gradient(90deg,#f6b6c5,#fce8ee);border-radius:8px;margin-top:8px"></div>' : ''}${has('/map.png') ? '<div style="height:60px;background:repeating-linear-gradient(45deg,#dfeee0,#dfeee0 8px,#fff 8px,#fff 16px);border-radius:8px;margin-top:8px"></div>' : ''}</div>`;
  }
  redraw();
}
$('goBtn').addEventListener('click', () => { state.sel = 0; load(); });
$('reloadBtn').addEventListener('click', () => { state.sel = 0; load(); });
$('clearBtn').addEventListener('click', () => { state.cache.clear(); load(); });
$('url').addEventListener('input', (e) => { state.url = e.target.value; });
$('url').addEventListener('keydown', (e) => { if (e.key === 'Enter') load(); });
for (const [k, r, re] of [['bw', 'bwR'], ['rtt', 'rttR'], ['par', 'parR']]) range(r, (v) => { state[k] = k === 'par' ? Math.round(v) : v; load('same'); });
$('httpsChk').addEventListener('change', (e) => { state.https = e.target.checked; load('same'); });
new ResizeObserver(redraw).observe(cv);
load();
window.Steps.init('http-web', (v, { entered }) => {
  if (entered) {
    if (v.url) state.url = String(v.url);
    for (const k of ['bw', 'rtt', 'par']) if (num(v[k]) !== null) state[k] = num(v[k]);
    if (v.clear) state.cache.clear();
    state.sel = 0;
  }
  lesson.answer = v.answer;
  if (entered) load(); else render();
});
