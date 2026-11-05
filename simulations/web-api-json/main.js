'use strict';

/*
 * Web API と JSON（情報Ⅰ (3)(4)）。実際の通信はせず、教材の中の模擬サーバが答える。データはすべて架空。
 */
const { $, canvas, esc, rng, num } = window.Kit;
const { redrawer, COLORS, FONT } = window.Plot;
const CITY = { sakura: ['桜市', 14], kaede: ['楓市', 8], ume: ['梅町', 18] };
const BOOKS = [{ id: 1, title: 'はじめての統計', author: '青木 花', year: 2021, tags: ['数学', 'データ'] }, { id: 2, title: '海の生きもの図鑑', author: '森 太郎', year: 2018, tags: ['理科'] }, { id: 3, title: 'プログラミングの考え方', author: '青木 花', year: 2023, tags: ['情報', 'プログラム'] }, { id: 4, title: '町の歴史', author: '川上 陽', year: 2009, tags: ['社会'] }, { id: 5, title: 'データで見る日本', author: '森 太郎', year: 2022, tags: ['社会', 'データ'] }];
const EP = {
  weather: { path: '/api/weather', name: '天気（架空の町）', params: [['city', 'sakura', ['sakura', 'kaede', 'ume']], ['days', '5', null]] },
  books: { path: '/api/books', name: '図書室の本（架空）', params: [['q', 'データ', null], ['limit', '3', null]] },
  grades: { path: '/api/secret', name: '成績（鍵が必要）', params: [['key', '', null]] },
};
const state = { ep: 'weather', url: '', res: null, code: 0, calls: 0, t0: 0, task: 0 };
const cv = $('cv');
const TASKS = [
  { q: '町の名前を取り出そう（weather）', ep: 'weather', a: (d) => d.city },
  { q: '1 日目の最高気温を取り出そう（weather）', ep: 'weather', a: (d) => d.forecast[0].max },
  { q: '最後の日の天気を取り出そう（days＝5 のとき）', ep: 'weather', a: (d) => d.forecast[d.forecast.length - 1].sky },
  { q: 'はじめの本の 2 つ目のタグを取り出そう（q＝データ）', ep: 'books', a: (d) => d.items[0].tags[1] },
];
function server(u) {
  const m = u.match(/^(\/api\/[a-z]+)(?:\?(.*))?$/); if (!m) return [404, { error: 'そのアドレスはありません', hint: '/api/weather などを使おう' }];
  const q = Object.fromEntries(new URLSearchParams(m[2] || ''));
  state.calls++; if (state.calls > 30) return [429, { error: 'たのみすぎです。少し待ってからやり直してください' }];
  if (m[1] === '/api/weather') { if (!q.city) return [400, { error: 'city が必要です' }]; const c = CITY[q.city]; if (!c) return [404, { error: `町 ${q.city} は見つかりません`, cities: Object.keys(CITY) }]; const days = Math.min(14, Math.max(1, Number(q.days) || 3)), R = rng(q.city.length * 31 + 7); return [200, { city: c[0], unit: '℃', forecast: Array.from({ length: days }, (_, i) => { const mx = Math.round(c[1] + R.normal() * 3 + i * 0.3); return { day: i + 1, max: mx, min: mx - 6 - R.int(3), sky: R.pick(['晴れ', 'くもり', '雨']), rain: R.int(10) * 10 }; }) }]; }
  if (m[1] === '/api/books') { const w = (q.q || '').trim(), hits = BOOKS.filter((b) => !w || b.title.includes(w) || b.tags.includes(w) || b.author.includes(w)); return [200, { query: w, count: hits.length, items: hits.slice(0, Number(q.limit) || 10) }]; }
  if (m[1] === '/api/secret') { if (!q.key) return [401, { error: 'API キーがありません' }]; if (q.key !== 'demo123') return [403, { error: 'この API キーでは見られません' }]; return [200, { name: '例の生徒', scores: { 国語: 72, 数学: 88, 情報: 95 } }]; }
  return [404, { error: 'そのアドレスはありません' }];
}
function fromParams() { const e = EP[state.ep], sp = new URLSearchParams(); e.params.forEach(([k]) => { const v = $(`p_${k}`)?.value ?? ''; if (v !== '') sp.set(k, v); }); const s = sp.toString(); state.url = e.path + (s ? `?${s}` : ''); $('url').value = state.url; py(); }
function renderParams() { const e = EP[state.ep], b = $('params'); b.innerHTML = e.params.map(([k, d, ch]) => `<label class="mono">${k} = ${ch ? `<select id="p_${k}" aria-label="${k}">${ch.map((c) => `<option ${c === d ? 'selected' : ''}>${c}</option>`).join('')}</select>` : `<input class="text" id="p_${k}" value="${esc(d)}" style="width:7em;padding:3px 6px" aria-label="${k}">`}</label>`).join(''); e.params.forEach(([k]) => { $(`p_${k}`).addEventListener('input', fromParams); $(`p_${k}`).addEventListener('change', fromParams); }); fromParams(); }
function render() {
  const t = state.res, txt = t === null ? '' : JSON.stringify(t, null, 2), S = state.code;
  $('status').textContent = S ? `${S} ${{ 200: 'OK', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 429: 'Too Many Requests' }[S] || ''}` : 'まだ送っていません'; $('status').className = `pill ${S === 200 ? 'ok' : S ? 'warn' : ''}`;
  $('meta').textContent = S ? `Content-Type: application/json ／ ${new Blob([txt]).size} バイト` : '';
  // 値を押せるように JSON を組み立てる
  const build = (v, path, ind) => { const sp = ' '.repeat(ind); if (Array.isArray(v)) { if (!v.length) return '[]'; return `[\n${v.map((x, i) => `${sp}  ${build(x, `${path}[${i}]`, ind + 2)}`).join(',\n')}\n${sp}]`; } if (v && typeof v === 'object') { const ks = Object.keys(v); return `{\n${ks.map((k) => `${sp}  <span style="color:#9fd0ff">"${esc(k)}"</span>: ${build(v[k], `${path}["${k}"]`, ind + 2)}`).join(',\n')}\n${sp}}`; } return `<span data-p="${esc(path)}" style="cursor:pointer;color:#ffd79a">${esc(JSON.stringify(v))}</span>`; };
  $('json').innerHTML = t === null ? 'ここにレスポンスが出ます' : build(t, '', 0);
  py(); evalPath(); redraw();
}
function evalPath() { const p = $('path').value.trim(), box = $('pathRes'); if (state.res === null) { box.textContent = '先にリクエストを送ろう'; return; } try { let v = state.res; const re = /\[\s*(?:"([^"]*)"|'([^']*)'|(-?\d+))\s*\]/g; let m, last = 0; while ((m = re.exec(p))) { if (m.index !== last) throw new Error('書き方'); last = re.lastIndex; const key = m[1] ?? m[2] ?? Number(m[3]); if (v === null || v === undefined || typeof v !== 'object') throw new Error(`${key} の前の値は取り出せません`); if (typeof key === 'number') { const a = key < 0 ? v.length + key : key; if (!Array.isArray(v)) throw new Error('配列ではありません'); if (a < 0 || a >= v.length) throw new Error(`添字 ${key} は範囲の外です`); v = v[a]; } else { if (!(key in v)) throw new Error(`"${key}" という名前はありません`); v = v[key]; } } if (last !== p.length) throw new Error('["名前"] や [0] の形で書こう'); box.textContent = `→ ${JSON.stringify(v)}`; const T = TASKS[state.task % TASKS.length]; let ok = false; try { ok = T.ep === state.ep && JSON.stringify(T.a(state.res)) === JSON.stringify(v); } catch { ok = false; } $('taskRes').innerHTML = ok ? '<span class="pill ok">正解！</span>' : ''; } catch (e) { box.textContent = `× ${e.message}`; $('taskRes').textContent = ''; } }
function py() { $('py').textContent = `import requests\nres = requests.get("https://example.com${state.url}")\ndata = res.json()\nprint(data${$('path').value.trim()})`; }
function draw() { const { ctx, W, H } = canvas(cv), d = state.res; let vals = null, labels = []; if (d && d.forecast) { vals = d.forecast.map((f) => f.max); labels = d.forecast.map((f) => `${f.day}日目`); } else if (d && d.scores) { vals = Object.values(d.scores); labels = Object.keys(d.scores); } else if (d && d.items) { vals = d.items.map((b) => b.year - 2000); labels = d.items.map((b) => b.title.slice(0, 5)); } if (!vals || !vals.length) { ctx.fillStyle = COLORS.soft; ctx.font = `13px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('もらったデータをここにグラフにします', W / 2, H / 2); return; } const mx = Math.max(...vals, 1), bw = W / vals.length; vals.forEach((v, i) => { const h = ((H - 40) * v) / mx; ctx.fillStyle = COLORS.main; ctx.fillRect(i * bw + bw * 0.15, H - 20 - h, bw * 0.7, h); ctx.fillStyle = COLORS.ink; ctx.font = `11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(v, (i + 0.5) * bw, H - 24 - h); ctx.fillText(labels[i], (i + 0.5) * bw, H - 5); }); }
const redraw = redrawer(draw);
$('epSel').innerHTML = Object.entries(EP).map(([k, e]) => `<option value="${k}">${e.path}（${e.name}）</option>`).join('');
$('epSel').addEventListener('change', (e) => { state.ep = e.target.value; renderParams(); });
$('url').addEventListener('input', (e) => { state.url = e.target.value.trim(); py(); });
$('sendBtn').addEventListener('click', () => { const [c, d] = server(state.url); state.code = c; state.res = d; render(); });
$('json').addEventListener('click', (e) => { const t = e.target.closest('[data-p]'); if (t) { $('path').value = t.dataset.p; py(); evalPath(); } });
$('path').addEventListener('input', () => { py(); evalPath(); });
const renderTask = () => { $('task').textContent = TASKS[state.task % TASKS.length].q; $('taskRes').textContent = ''; };
$('taskNext').addEventListener('click', () => { state.task++; renderTask(); evalPath(); });
new ResizeObserver(redraw).observe(cv);
renderParams(); renderTask(); render();
window.Steps.init('web-api-json', (v, { entered }) => {
  if (entered) { if (v.ep) { state.ep = v.ep; $('epSel').value = v.ep; renderParams(); } if (v.url) { state.url = String(v.url); $('url').value = state.url; } if (num(v.task)) { state.task = num(v.task) - 1; renderTask(); } if (v.send) { const [c, d] = server(state.url); state.code = c; state.res = d; render(); } }
});
