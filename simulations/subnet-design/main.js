'use strict';

/*
 * サブネットを設計する（基本情報 ネットワーク）。部署の台数に合うサブネットを自分で書き、範囲・境界・台数・重なりを本物のビット計算で判定する。
 */
const { $, canvas, range, esc, num } = window.Kit;
const { hideable, redrawer, FONT } = window.Plot;
const { toInt, toIp, parseCidr, mask, net } = window.Net;
const EX = {
  school: { base: '192.168.10.0/24', d: [['1 年の教室', 100], ['2 年の教室', 50], ['職員室', 25], ['サーバ', 10]] },
  office: { base: '172.16.0.0/22', d: [['営業', 400], ['開発', 200], ['総務', 60], ['会議室', 30], ['ルータ間', 2]] },
  tight: { base: '10.0.0.0/25', d: [['A 室', 60], ['B 室', 30], ['C 室', 14], ['D 室', 6]] },
  over: { base: '192.168.0.0/24', d: [['A 室', 130], ['B 室', 130]] },
};
const COL = ['#cfe3f7', '#fbd7c3', '#d5efe2', '#fff0b3', '#e6d8f5', '#f7d3e1', '#d6eef2', '#e4e4d4'];
const state = { ex: 'school', base: EX.school.base, d: [], h: 30 };
const lesson = { answer: 'show' };
const cv = $('cv');
const need = (h) => { let p = 30; while (p > 0 && 2 ** (32 - p) - 2 < h) p--; return p; };
function load(k) { state.ex = k; $('exSel').value = k; state.base = EX[k].base; $('baseIn').value = state.base; state.d = EX[k].d.map(([n, h]) => ({ n, h, c: '' })); renderTable(); update(); }
function check(row, i) {
  const b = parseCidr(state.base), c = parseCidr(row.c);
  if (!row.c.trim()) return { st: 'none', t: '—' };
  if (!c) return { st: 'bad', t: '書き方がちがう（例 192.168.10.0/25）' };
  if (!b) return { st: 'bad', t: '全体のアドレスがまちがい' };
  if (net(c.ip, c.p) !== c.ip) return { st: 'bad', t: `始まりが境界にない（/${c.p} は ${2 ** (32 - c.p)} の倍数から。${toIp(net(c.ip, c.p))} なら OK）`, c };
  if (c.p < b.p || net(c.ip, b.p) !== net(b.ip, b.p)) return { st: 'bad', t: '全体のアドレスの外', c };
  const cap = 2 ** (32 - c.p) - 2;
  if (cap < row.h) return { st: 'bad', t: `小さすぎる（${cap} 台分しかない）`, c };
  const lo = c.ip >>> 0, hi = lo + 2 ** (32 - c.p) - 1;
  for (let j = 0; j < state.d.length; j++) { if (j === i) continue; const o = parseCidr(state.d[j].c); if (!o) continue; const a = net(o.ip, o.p) >>> 0, z = a + 2 ** (32 - o.p) - 1; if (lo <= z && a <= hi) return { st: 'bad', t: `${state.d[j].n} と重なっている`, c }; }
  return { st: 'ok', t: `OK：${toIp(lo)}〜${toIp(hi)}`, c, cap, lo, hi };
}
// 大きい順（または小さい順）に、あいている一番前へ置く
function alloc(desc) {
  const b = parseCidr(state.base); if (!b) return;
  const start = net(b.ip, b.p) >>> 0, end = start + 2 ** (32 - b.p), order = state.d.map((d, i) => i).sort((x, y) => (desc ? state.d[y].h - state.d[x].h : state.d[x].h - state.d[y].h));
  state.d.forEach((d) => { d.c = ''; }); let used = [];
  order.forEach((i) => { const p = need(state.d[i].h), size = 2 ** (32 - p); let at = start; for (;;) { if (at + size > end) break; const hit = used.find(([a, s]) => at < a + s && a < at + size); if (!hit) { state.d[i].c = `${toIp(at)}/${p}`; used.push([at, size]); break; } at = Math.ceil((hit[0] + hit[1]) / size) * size; } });
  renderTable(); update();
}
function renderTable() {
  $('tb').innerHTML = `<tr><th>部署</th><th class="num">必要な台数</th><th>割り当てるサブネット</th><th>判定</th></tr>${state.d.map((d, i) => `<tr><td>${esc(d.n)}</td><td class="num"><input class="text" data-h="${i}" type="number" min="1" max="100000" value="${d.h}" style="width:6em" aria-label="${esc(d.n)}の台数"></td><td><input class="text mono" data-c="${i}" value="${esc(d.c)}" placeholder="例 192.168.10.0/25" style="width:13em" aria-label="${esc(d.n)}のサブネット"></td><td id="st${i}"></td></tr>`).join('')}`;
  $('tb').querySelectorAll('[data-h]').forEach((el) => el.addEventListener('input', () => { const v = Math.max(1, Math.round(Number(el.value)) || 1); state.d[Number(el.dataset.h)].h = v; update(); }));
  $('tb').querySelectorAll('[data-c]').forEach((el) => el.addEventListener('input', () => { state.d[Number(el.dataset.c)].c = el.value; update(); }));
}
function draw() {
  const { ctx, W, H } = canvas(cv), b = parseCidr(state.base), L = 10, R = W - 10, top = 22, h = H - 48;
  ctx.fillStyle = '#f4f5f7'; ctx.strokeStyle = '#5b6672'; ctx.fillRect(L, top, R - L, h); ctx.strokeRect(L, top, R - L, h);
  if (!b) return;
  const start = net(b.ip, b.p) >>> 0, size = 2 ** (32 - b.p), X = (a) => L + ((a - start) / size) * (R - L);
  ctx.font = `11px ${FONT}`; ctx.textBaseline = 'middle';
  state.d.forEach((d, i) => { const r = check(d, i); if (!r.c) return; const lo = net(r.c.ip, r.c.p) >>> 0, s = 2 ** (32 - r.c.p), x1 = Math.max(L, X(lo)), x2 = Math.min(R, X(lo + s)); if (x2 <= x1) return; ctx.fillStyle = r.st === 'ok' ? COL[i % 8] : '#f6b8a0'; ctx.fillRect(x1, top, x2 - x1, h); ctx.strokeStyle = r.st === 'ok' ? '#5b6672' : '#b4471a'; ctx.strokeRect(x1, top, x2 - x1, h); ctx.fillStyle = '#1f2933'; ctx.textAlign = 'center'; if (x2 - x1 > 34) { ctx.font = `700 11px ${FONT}`; ctx.fillText(d.n, (x1 + x2) / 2, top + h / 2 - 7, x2 - x1 - 4); ctx.font = `11px ${FONT}`; ctx.fillText(`/${r.c.p}`, (x1 + x2) / 2, top + h / 2 + 8); } });
  ctx.fillStyle = '#5b6672'; ctx.textBaseline = 'top'; ctx.textAlign = 'left'; ctx.fillText(toIp(start), L, top + h + 5); ctx.textAlign = 'right'; ctx.fillText(toIp(start + size - 1), R, top + h + 5); ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillText(`全体 ${size.toLocaleString()} 個のアドレス`, L, top - 3);
}
const redraw = redrawer(draw);
function update() {
  const b = parseCidr(state.base); let used = 0, waste = 0, ok = 0, bad = 0;
  state.d.forEach((d, i) => { const r = check(d, i), cell = $(`st${i}`); if (cell) { cell.textContent = lesson.answer === 'show' || r.st === 'none' ? r.t : r.st === 'ok' ? '？（おくと判定）' : '？'; cell.className = lesson.answer !== 'show' ? '' : r.st === 'ok' ? 'good' : r.st === 'bad' ? 'bad' : ''; } if (r.st === 'ok') { ok++; used += 2 ** (32 - r.c.p); waste += r.cap - d.h; } else if (r.st === 'bad') bad++; });
  const total = b ? 2 ** (32 - b.p) : 0;
  $('sUsed').textContent = used.toLocaleString(); $('sFree').textContent = b ? (total - used).toLocaleString() : '—'; $('sWaste').textContent = waste.toLocaleString();
  const n = state.d.length, sum = state.d.reduce((s, d) => s + 2 ** (32 - need(d.h)), 0);
  $('verdict').innerHTML = !b ? '<span class="pill warn">全体のアドレスの書き方がちがいます</span>（例 192.168.10.0/24）' : ok === n ? '<span class="pill ok">全部の部署を割り当てられた！</span> 将来ふえたら、どこが足りなくなる？' : sum > total ? `<span class="pill warn">入りきらない</span> 必要なアドレス ${sum.toLocaleString()} 個 ＞ 全体 ${total.toLocaleString()} 個。もっと大きなアドレスが必要。` : `あと ${n - ok - bad} 部署。${bad ? `直すところが ${bad} か所。` : ''}自分でサブネットを書くか、自動のボタンで比べよう。`;
  const h = state.h, p = need(h), size = 2 ** (32 - p), m = mask(p);
  $('hR').value = h; $('hV').textContent = `${h} 台`;
  hideable($('hCalc'), `2<sup>${32 - p}</sup> − 2 ＝ ${(size - 2).toLocaleString()} 台 ≧ ${h} 台 なので<br><b>/${p}</b>（マスク ${toIp(m)}）<br>アドレスは ${size.toLocaleString()} 個、余るのは ${(size - 2 - h).toLocaleString()} 台分`, lesson.answer !== 'show');
  redraw();
}
$('exSel').addEventListener('change', (e) => load(e.target.value));
$('baseIn').addEventListener('input', (e) => { state.base = e.target.value; update(); });
$('autoBtn').addEventListener('click', () => alloc(true));
$('badBtn').addEventListener('click', () => alloc(false));
$('clearBtn').addEventListener('click', () => { state.d.forEach((d) => { d.c = ''; }); renderTable(); update(); });
range('hR', (v) => { state.h = Math.max(1, Math.round(v)); update(); });
new ResizeObserver(redraw).observe(cv);
load('school');
window.Steps.init('subnet-design', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.ex) load(v.ex); if (num(v.h) !== null) state.h = Math.max(1, Math.round(num(v.h))); if (v.auto === 'large') alloc(true); if (v.auto === 'small') alloc(false); }
  $('autoBtn').disabled = !!v.autoLock; $('badBtn').disabled = !!v.autoLock;
  update();
});
