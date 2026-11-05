'use strict';

/*
 * DNS で名前からアドレスをさがす（情報Ⅰ (4)）
 * 例の階層の表（架空の名前と、文書用に予約された IP アドレス）を持ち、権威サーバへの反復問い合わせを行う。
 * 「自分で選ぶ」では、生徒が次に聞くサーバを押す。
 */
const { $, canvas, range, seg, num, esc } = window.Kit;
const { redrawer, COLORS, FONT, hideable } = window.Plot;
const TREE = { name: '.', label: 'ルート', ms: 20, kids: {
  jp: { label: 'jp', ms: 15, kids: {
    ed: { label: 'ed.jp', ms: 12, kids: { 'sakura-koukou': { label: 'sakura-koukou.ed.jp', ms: 10, hosts: { www: '192.0.2.10', mail: '192.0.2.25' } } } },
    ac: { label: 'ac.jp', ms: 12, kids: { 'mirai-u': { label: 'mirai-u.ac.jp', ms: 10, hosts: { www: '198.51.100.8' } } } },
    co: { label: 'co.jp', ms: 12, kids: { 'kaisha-rei': { label: 'kaisha-rei.co.jp', ms: 10, hosts: { www: '203.0.113.5', shop: '203.0.113.9' } } } },
  } },
  com: { label: 'com', ms: 40, kids: { example: { label: 'example.com', ms: 60, hosts: { www: '198.51.100.77' } } } },
} };
const NAMES = ['www.sakura-koukou.ed.jp', 'mail.sakura-koukou.ed.jp', 'www.mirai-u.ac.jp', 'shop.kaisha-rei.co.jp', 'www.example.com', 'wwww.sakura-koukou.ed.jp', 'www.nai-gakkou.ed.jp'];
$('hosts').innerHTML = NAMES.map((n) => `<option value="${n}">`).join('');
const state = { host: NAMES[0], mode: 'me', ttl: 300, now: 0, cache: new Map(), run: null, log: [], asked: 0, ms: 0, ans: null };
const lesson = { answer: 'show' };
const cv = $('cv');
// 図の位置を決める
const NODES = []; const EDGES = [];
(function layout(n, depth, a, b, parent, path) { const x = (a + b) / 2; const me = { n, depth, x, path, parent }; NODES.push(me); if (parent) EDGES.push([parent, me]); const ks = Object.entries(n.kids || {}); ks.forEach(([k, c], i) => layout(c, depth + 1, a + ((b - a) * i) / ks.length, a + ((b - a) * (i + 1)) / ks.length, me, [k, ...path])); })(TREE, 0, 0, 1, null, []);
function start() {
  const labels = state.host.trim().toLowerCase().split('.').filter(Boolean);
  state.log = []; state.asked = 0; state.ms = 0; state.ans = null; state.run = { labels, cur: null, expect: TREE, done: false, trail: [] };
  const c = state.cache.get(state.host);
  if (c && c.exp > state.now) { state.ans = c.ip; state.run.done = true; say(`キャッシュに答えがあった：${state.host} → ${c.ip}（問い合わせ 0 回）`, true); update(); return; }
  // 途中までのキャッシュ（ゾーン）があれば、そこから聞ける
  let z = TREE; for (let i = labels.length - 1; i >= 0; i--) { const nx = z.kids && z.kids[labels[i]]; if (!nx) break; const ck = state.cache.get(`zone:${nx.label}`); if (ck && ck.exp > state.now) z = nx; else break; }
  state.run.expect = z;
  if (z !== TREE) say(`キャッシュから「${z.label} の担当」はわかっている。ルートからやり直さなくてよい。`);
  say(state.mode === 'me' ? `<b>${esc(state.host)}</b> の答えをさがす。図のサーバを押して聞こう。${z === TREE ? 'まずは誰に聞く？' : ''}` : `<b>${esc(state.host)}</b> の答えをさがす。`);
  update();
}
function say(html, now) { state.log.push(html); }
function ask(node) {
  const r = state.run; if (!r || r.done) return;
  state.asked++; state.ms += node.ms; r.trail.push(node);
  if (node !== r.expect) { say(`<span style="color:#b4471a">${node.label} に聞いたが「それは私の担当ではない」と言われた（${node.ms} ms のむだ）。</span>`); update(); return; }
  const remain = r.labels.slice(); const depth = NODES.find((m) => m.n === node).depth; const idx = remain.length - 1 - depth;
  if (node.hosts) {
    const key = remain[0];
    if (remain.length === depth + 1 && node.hosts[key]) { state.ans = node.hosts[key]; r.done = true; state.cache.set(state.host, { ip: state.ans, exp: state.now + state.ttl }); say(`<b>${node.label}</b>：「${esc(state.host)} は <b>${state.ans}</b> です」`); }
    else { r.done = true; state.ans = 'NX'; say(`<b>${node.label}</b>：「その名前はありません（NXDOMAIN）」`); }
  } else {
    const nextKey = remain[idx], nx = node.kids[nextKey];
    if (!nx) { r.done = true; state.ans = 'NX'; say(`<b>${node.label}</b>：「その名前はありません（NXDOMAIN）」`); }
    else { r.expect = nx; state.cache.set(`zone:${nx.label}`, { ip: '担当サーバ', exp: state.now + state.ttl }); say(`<b>${node.label}</b>：「${nx.label} のことは ${nx.label} の担当サーバに聞いて」`); }
  }
  update();
}
const pos = (m, W, H) => { const depths = 3; return [70 + m.x * (W - 140), 26 + (m.depth / depths) * (H - 52)]; };
function draw() {
  const { ctx, W, H } = canvas(cv), r = state.run, labels = r ? r.labels : [];
  EDGES.forEach(([a, b]) => { const [x1, y1] = pos(a, W, H), [x2, y2] = pos(b, W, H); ctx.strokeStyle = '#cfd5db'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); });
  NODES.forEach((m) => {
    const [x, y] = pos(m, W, H), asked = r && r.trail.includes(m.n), next = r && !r.done && r.expect === m.n && state.mode === 'auto';
    const w = Math.max(44, 7.2 * m.n.label.length + 10), cached = state.cache.get(`zone:${m.n.label}`);
    ctx.fillStyle = asked ? '#bcd6ef' : cached && cached.exp > state.now ? '#e7f5ee' : '#fff'; ctx.strokeStyle = next ? COLORS.warm : COLORS.ink; ctx.lineWidth = next ? 3 : 1.2;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - 14, w, 28, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = COLORS.ink; ctx.font = `12px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(m.n.label, x, y);
  });
  if (r) { let prev = null; ctx.strokeStyle = COLORS.warm; ctx.lineWidth = 3; r.trail.forEach((n, i) => { const m = NODES.find((z) => z.n === n), [x, y] = pos(m, W, H); ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(x - Math.max(44, 7.2 * n.label.length + 10) / 2, y - 14, 9, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `700 11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(i + 1, x - Math.max(44, 7.2 * n.label.length + 10) / 2, y - 13); }); }
}
const redraw = redrawer(draw);
function update() {
  if (document.activeElement !== $('host')) $('host').value = state.host;
  $('ttlR').value = state.ttl; $('ttlV').textContent = `${state.ttl} 秒`;
  $('asked').textContent = `${state.asked} 回`; const hidden = lesson.answer !== 'show';
  hideable($('time'), `${state.ms} ms`, hidden && !(state.run && state.run.done));
  $('log').innerHTML = state.log.map((l, i) => `<div class="${i === state.log.length - 1 ? 'now' : ''}">${l}</div>`).join('') || '「問い合わせ開始」を押そう。';
  $('log').scrollTop = 1e6;
  const r = state.run;
  $('prompt').innerHTML = !r ? '人の代わりにあなたが「リゾルバ」になります。' : r.done ? (state.ans === 'NX' ? '<span class="pill warn">見つからなかった</span> つづりをまちがえるとこうなる。' : `<span class="pill ok">答え</span> <b class="mono">${esc(state.ans)}</b>　もう一度開始すると、キャッシュでどうなる？`) : state.mode === 'me' ? '次に聞くサーバを図の中から押そう。' : '「自動で進める」で 1 つずつ聞く。';
  const rows = [...state.cache.entries()].map(([k, v]) => `<tr class="${v.exp <= state.now ? 'off' : ''}"><td>${esc(k.replace('zone:', '担当: '))}</td><td>${esc(v.ip)}</td><td class="num">${v.exp <= state.now ? '期限切れ' : `あと ${v.exp - state.now} 秒`}</td></tr>`).join('');
  $('cache').innerHTML = `<tr><th>名前</th><th>値</th><th>のこり</th></tr>${rows || '<tr><td colspan=3>まだ何もありません</td></tr>'}`;
  redraw();
}
$('startBtn').addEventListener('click', start);
$('autoBtn').addEventListener('click', () => { if (!state.run || state.run.done) start(); if (state.run && !state.run.done) ask(state.run.expect); });
$('host').addEventListener('input', (e) => { state.host = e.target.value; });
const setMode = seg('modeSeg', (v) => { state.mode = v; update(); });
range('ttlR', (v) => { state.ttl = Math.round(v); update(); });
$('waitBtn').addEventListener('click', () => { state.now += 120; update(); });
$('flushBtn').addEventListener('click', () => { state.cache.clear(); update(); });
cv.addEventListener('pointerdown', (e) => { if (state.mode !== 'me') return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; const hit = NODES.find((m) => { const [a, b] = pos(m, r.width, r.height), w = Math.max(44, 7.2 * m.n.label.length + 10); return Math.abs(x - a) < w / 2 && Math.abs(y - b) < 16; }); if (hit) { if (!state.run || state.run.done) start(); if (state.run && !state.run.done) ask(hit.n); } });
new ResizeObserver(redraw).observe(cv);
update();
window.Steps.init('dns-lookup', (v, { entered }) => {
  if (entered) {
    if (v.host) state.host = String(v.host);
    if (num(v.ttl) !== null) state.ttl = num(v.ttl);
    if (v.mode) { state.mode = v.mode; setMode(v.mode); }
    if (v.flush) { state.cache.clear(); state.run = null; state.log = []; state.asked = 0; state.ms = 0; }
  }
  lesson.answer = v.answer;
  update();
});
