'use strict';

/*
 * アクセスログから攻撃を見つける（応用情報 セキュリティ）。種つきの乱数で架空のログ 3000 行を作り、ふつうの利用の中に 4 種類の攻撃を混ぜる。全部架空のデータで、IP は説明用の範囲。
 */
const { $, canvas, seg, rng, esc, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const PAGES = ['/', '/index.html', '/news', '/about', '/contact', '/img/logo.png', '/css/main.css', '/js/app.js', '/search?q=test', '/product/1', '/product/2', '/login', '/mypage'];
const SCAN = ['/admin', '/admin.php', '/wp-login.php', '/.env', '/.git/config', '/phpmyadmin', '/backup.zip', '/config.php', '/db.sql', '/test', '/old', '/server-status', '/robots.txt.bak', '/shell.php', '/console'];
const BRUTE = '203.0.113.66', SCANNER = '198.51.100.23', SQLI = '203.0.113.150', THIEF = '192.0.2.200';
function makeLog() {
  const R = rng(2026), rows = [], users = Array.from({ length: 80 }, (_, i) => `192.0.2.${10 + i}`), push = (m, ip, method, path, st, size) => rows.push({ t: m, ip, method, path, st, size });
  for (let i = 0; i < 2670; i++) { const m = Math.floor((540 + 60 * 8 * R() + 30 * R.normal()) % 1440), ip = R.pick(users), p = R.pick(PAGES); let st = 200, me = 'GET'; if (p === '/login' && R() < 0.5) { me = 'POST'; st = R() < 0.85 ? 302 : 401; } else if (R() < 0.01) st = 404; else if (R() < 0.003) st = 500; else if (R() < 0.05) st = 304; push(m, ip, me, p, st, st === 200 ? 500 + R.int(60000) : 300); }
  for (let i = 0; i < 180; i++) push(620 + Math.floor(i / 6), BRUTE, 'POST', '/login', i === 179 ? 302 : 401, 320);
  for (let i = 0; i < 120; i++) push(780 + Math.floor(i / 8), SCANNER, 'GET', SCAN[i % SCAN.length], 404, 280);
  const inj = ["/search?q=' OR '1'='1", "/search?q=1' UNION SELECT name,password FROM users--", "/product/1' AND 1=1--", "/search?q=<script>alert(1)</script>"];
  for (let i = 0; i < 24; i++) push(860 + i, SQLI, 'GET', inj[i % inj.length], i % 4 === 1 ? 200 : 500, 2000);
  for (let i = 0; i < 6; i++) push(960 + i, THIEF, 'GET', '/mypage/export?all=1', 200, 48000000 + i * 777777);
  rows.sort((a, b) => a.t - b.t); return rows;
}
const LOG = makeLog();
const TASKS = [
  { id: 'brute', q: 'パスワードの総当たりをしている IP は？', a: BRUTE, hint: '状態コード 401 で絞って、IP ごとに集計しよう。' },
  { id: 'hit', q: 'その IP は、ログインに成功してしまった？ 成功した時刻は？（時:分）', a: '10:49', hint: 'その IP で絞って 302 を探そう。' },
  { id: 'scan', q: '存在しないページを次々と試している IP は？', a: SCANNER, hint: '404 で絞って集計しよう。' },
  { id: 'sql', q: 'SQL インジェクションらしいものを送っている IP は？', a: SQLI, hint: 'パスに OR や UNION や \' が含まれるものを探そう。' },
  { id: 'big', q: '異常に大きなデータを持ち出している IP は？', a: THIEF, hint: '/mypage/export という言葉で絞りこもう。' },
];
const state = { q: '', st: '', me: '', grp: 'ip', from: null, ans: {}, tasksOn: true };
const lesson = { answer: 'show' };
const cv = $('cv');
const mm = (t) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
function filtered() { const q = state.q.toLowerCase(); return LOG.filter((r) => (!state.me || r.method === state.me) && (!state.st || (state.st.length === 1 ? String(r.st)[0] === state.st : String(r.st) === state.st)) && (state.from === null || (r.t >= state.from && r.t < state.from + 30)) && (!q || `${r.ip} ${r.method} ${r.path} ${r.st}`.toLowerCase().includes(q))); }
function draw() {
  const { ctx, W, H } = canvas(cv), rows = filtered(), bins = new Array(48).fill(0), all = new Array(48).fill(0); LOG.forEach((r) => all[Math.floor(r.t / 30)]++); rows.forEach((r) => bins[Math.floor(r.t / 30)]++);
  const max = Math.max(...all, 1), bw = (W - 8) / 48, B = H - 16;
  all.forEach((v, i) => { const h = (v / max) * (B - 4); ctx.fillStyle = '#e6e9ed'; ctx.fillRect(4 + i * bw, B - h, bw - 1, h); const h2 = (bins[i] / max) * (B - 4); ctx.fillStyle = state.from === i * 30 ? COLORS.warm : COLORS.main; ctx.fillRect(4 + i * bw, B - h2, bw - 1, h2); });
  ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textBaseline = 'top'; for (let h = 0; h <= 24; h += 3) { ctx.textAlign = h === 0 ? 'left' : h === 24 ? 'right' : 'center'; ctx.fillText(`${h}時`, 4 + h * 2 * bw, B + 3); }
}
const redraw = redrawer(draw);
function render() {
  const rows = filtered();
  $('q').value !== state.q && ($('q').value = state.q); $('stSel').value = state.st; $('mSel').value = state.me;
  $('count').textContent = `${rows.length.toLocaleString()} 行（全部 ${LOG.length.toLocaleString()} 行）${state.from !== null ? `・${mm(state.from)} から 30 分` : ''}`;
  $('tb').innerHTML = `<tr><th>時刻</th><th>IP</th><th>メソッド</th><th>パス</th><th class="num">状態</th><th class="num">大きさ</th></tr>${rows.slice(0, 200).map((r) => `<tr><td class="mono">${mm(r.t)}</td><td class="mono" data-f="${r.ip}" style="cursor:pointer">${r.ip}</td><td>${r.method}</td><td class="mono" style="white-space:normal;overflow-wrap:anywhere">${esc(r.path)}</td><td class="num ${r.st >= 400 ? 'bad' : ''}">${r.st}</td><td class="num">${r.size.toLocaleString()}</td></tr>`).join('')}${rows.length > 200 ? `<tr><td colspan="6" class="note">先頭の 200 行だけ表示。絞りこもう。</td></tr>` : ''}`;
  $('tb').querySelectorAll('[data-f]').forEach((c) => c.addEventListener('click', () => { state.q = c.dataset.f; render(); }));
  const cnt = {}, key = { ip: (r) => r.ip, path: (r) => r.path, status: (r) => String(r.st) }[state.grp]; rows.forEach((r) => { const k = key(r); cnt[k] = (cnt[k] || 0) + 1; });
  const list = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 12), m = list.length ? list[0][1] : 1;
  $('grp').innerHTML = `<tr><th>${{ ip: 'IP', path: 'パス', status: '状態' }[state.grp]}</th><th class="num">行数</th></tr>${list.map(([k, v]) => `<tr data-g="${esc(k)}" style="cursor:pointer"><td class="mono" style="white-space:normal;overflow-wrap:anywhere">${esc(k)}</td><td class="num"><span style="display:inline-block;height:9px;background:#b7d3ee;width:${(v / m) * 60}px;margin-right:6px"></span>${v.toLocaleString()}</td></tr>`).join('')}`;
  $('grp').querySelectorAll('[data-g]').forEach((c) => c.addEventListener('click', () => { const v = c.dataset.g; if (state.grp === 'status') state.st = v; else state.q = v; render(); }));
  $('tasks').innerHTML = TASKS.map((t, i) => { const a = state.ans[t.id], done = a !== undefined && a.trim() === t.a; return `<div style="margin-bottom:8px"><div class="note"><b>${i + 1}.</b> ${esc(t.q)}${done ? ' <span class="pill ok">正解！</span>' : ''}</div><div class="row"><input class="text mono" data-t="${t.id}" style="flex:1;min-width:8em" value="${esc(a ?? '')}" aria-label="課題 ${i + 1} の答え"><button class="btn" data-c="${t.id}">答える</button>${lesson.answer === 'show' ? `<button class="btn" data-h="${t.id}">ヒント</button>` : ''}</div><div class="note" id="m-${t.id}"></div></div>`; }).join('');
  $('tasks').querySelectorAll('[data-c]').forEach((b) => b.addEventListener('click', () => { const id = b.dataset.c, el = $('tasks').querySelector(`[data-t="${id}"]`); state.ans[id] = el.value; const t = TASKS.find((x) => x.id === id); render(); if (el.value.trim() !== t.a) $(`m-${id}`).textContent = 'ちがうようです。もう一度調べよう。'; }));
  $('tasks').querySelectorAll('[data-h]').forEach((b) => b.addEventListener('click', () => { const t = TASKS.find((x) => x.id === b.dataset.h); $(`m-${t.id}`).textContent = t.hint; }));
  redraw();
}
$('q').addEventListener('input', (e) => { state.q = e.target.value; render(); });
$('stSel').addEventListener('change', (e) => { state.st = e.target.value; render(); });
$('mSel').addEventListener('change', (e) => { state.me = e.target.value; render(); });
$('clearBtn').addEventListener('click', () => { state.q = ''; state.st = ''; state.me = ''; state.from = null; render(); });
$('unTimeBtn').addEventListener('click', () => { state.from = null; render(); });
seg('grpSeg', (v) => { state.grp = v; render(); });
cv.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(), i = Math.floor(((e.clientX - r.left - 4) / (r.width - 8)) * 48); if (i >= 0 && i < 48) { state.from = i * 30; render(); } });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('log-analysis', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { state.q = v.q || ''; state.st = v.st || ''; state.me = ''; state.from = null; if (v.clear) state.ans = {}; }
  render();
});
