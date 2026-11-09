'use strict';

/*
 * 動的計画法（0-1 ナップサック問題）。表 dp[i][w] ＝ max(dp[i−1][w], dp[i−1][w−重さi]＋価値i) を 1 マスずつ本当にうめ、参照したマスを示す。右下から逆にたどって選んだ荷物を求め、総当たり（2ⁿ 通り）と、価値÷重さの大きい順に入れる方法（貪欲法）の結果ともくらべる。
 */
const { $, num, esc } = window.Kit;
const PRE = { camp: ['キャンプの荷物', [['ライト', 1, 4], ['ねぶくろ', 4, 9], ['なべ', 3, 5], ['本', 2, 2], ['カメラ', 2, 6], ['いす', 5, 7]], 8], trap: ['貪欲法が失敗する例', [['A', 5, 10], ['B', 4, 7], ['C', 4, 7]], 8], small: ['3 つだけ', [['りんご', 2, 3], ['パン', 3, 4], ['水', 4, 5]], 5] };
const state = { items: PRE.camp[1].map((x) => x.slice()), W: 8, k: 0 };
const lesson = { answer: 'show' };
function solve() { const n = state.items.length, W = state.W, dp = Array.from({ length: n + 1 }, () => Array(W + 1).fill(0)), order = []; for (let i = 1; i <= n; i++) for (let w = 0; w <= W; w++) { const [, wt, v] = state.items[i - 1]; const a = dp[i - 1][w], b = wt <= w ? dp[i - 1][w - wt] + v : -1; dp[i][w] = Math.max(a, b); order.push({ i, w, a, b, wt, v, take: b > a }); } const pick = []; let w = W; for (let i = n; i >= 1; i--) if (dp[i][w] !== dp[i - 1][w]) { pick.push(i - 1); w -= state.items[i - 1][1]; } return { dp, order, pick: pick.reverse() }; }
function brute() { const n = state.items.length; let best = 0; for (let m = 0; m < 1 << n; m++) { let w = 0, v = 0; for (let i = 0; i < n; i++) if ((m >> i) & 1) { w += state.items[i][1]; v += state.items[i][2]; } if (w <= state.W) best = Math.max(best, v); } return best; }
function greedy() { const idx = state.items.map((x, i) => i).sort((a, b) => state.items[b][2] / state.items[b][1] - state.items[a][2] / state.items[a][1]); let w = 0, v = 0; const pick = []; idx.forEach((i) => { if (w + state.items[i][1] <= state.W) { w += state.items[i][1]; v += state.items[i][2]; pick.push(i); } }); return { v, pick }; }
function render() {
  const hide = lesson.answer !== 'show', S = solve(), n = state.items.length, W = state.W, total = S.order.length, k = Math.min(state.k, total), cur = S.order[k - 1], filled = new Set(S.order.slice(0, k).map((o) => `${o.i},${o.w}`));
  $('items').innerHTML = `<tr><th>#</th><th>荷物</th><th>重さ</th><th>価値</th><th></th></tr>${state.items.map(([nm, wt, v], i) => `<tr><td>${i + 1}</td><td><input class="text" data-i="${i}" data-f="0" value="${esc(nm)}"></td><td><input class="text mono" type="number" min="1" data-i="${i}" data-f="1" value="${wt}"></td><td><input class="text mono" type="number" min="0" data-i="${i}" data-f="2" value="${v}"></td><td><button class="btn" data-del="${i}" aria-label="消す">✕</button></td></tr>`).join('')}<tr><td colspan="5"><button class="btn" id="addBtn">荷物を足す</button></td></tr>`;
  const done = k === total, path = new Set(); if (done && !hide) { let w = W; for (let i = n; i >= 1; i--) { path.add(`${i},${w}`); if (S.dp[i][w] !== S.dp[i - 1][w]) w -= state.items[i - 1][1]; } }
  let h = `<tr><th>荷物＼重さ</th>${Array.from({ length: W + 1 }, (_, w) => `<th>${w}</th>`).join('')}</tr><tr><th>なし</th>${Array.from({ length: W + 1 }, () => '<td>0</td>').join('')}</tr>`;
  for (let i = 1; i <= n; i++) { h += `<tr><th>${i} ${esc(state.items[i - 1][0])}</th>`; for (let w = 0; w <= W; w++) { const key = `${i},${w}`, isNow = cur && cur.i === i && cur.w === w; const src = cur && !hide && ((i === cur.i - 1 && w === cur.w) || (i === cur.i - 1 && cur.b >= 0 && w === cur.w - cur.wt)); h += `<td class="${isNow ? 'now' : src ? 'src' : ''} ${path.has(key) ? 'path' : ''} ${filled.has(key) ? '' : 'empty'}">${filled.has(key) ? S.dp[i][w] : '·'}</td>`; } h += '</tr>'; }
  $('dp').innerHTML = h;
  if (cur && !hide && cur.i === 1) { const rows = $('dp').rows[1].cells; rows[cur.w + 1].className = 'src'; if (cur.b >= 0) rows[cur.w - cur.wt + 1].className = 'src'; }
  $('kR').max = total; $('kR').value = k; $('kV').textContent = `${k} ／ ${total}`;
  $('msg').innerHTML = !cur ? '「1 マス」で表をうめよう。' : hide ? `(${cur.i}, ${cur.w}) のマスはいくつ？` : `(${esc(state.items[cur.i - 1][0])} まで, 重さ ${cur.w})：入れない → 上のマス ${cur.a}、${cur.b < 0 ? `入れる → 重さ ${cur.wt} が入らない` : `入れる → 上の行の重さ ${cur.w - cur.wt} のマス ${cur.b - cur.v} ＋ 価値 ${cur.v} ＝ ${cur.b}`}　→ <b>${Math.max(cur.a, cur.b)}</b>`;
  const best = S.dp[n][W], G = greedy(), bf = brute();
  $('wR').value = W; $('wV').textContent = W;
  $('sV').textContent = hide || !done ? '？' : best; $('sI').textContent = hide || !done ? '？' : S.pick.map((i) => state.items[i][0]).join('・') || 'なし';
  $('calc').innerHTML = hide || !done ? '表を最後までうめると答えが出る。' : `表のマス ${n} × ${W + 1} ＝ ${n * (W + 1)} 個（総当たりは 2^${n} ＝ ${2 ** n} 通り、その答えも ${bf}${bf === best ? ' で同じ' : ' でちがう！'}）<br>価値÷重さの大きい順に入れる方法（貪欲法）：${G.pick.map((i) => state.items[i][0]).join('・')} で価値 ${G.v}${G.v < best ? ' → 一番よい答えにならない' : ''}`;
  $('addBtn').addEventListener('click', () => { if (state.items.length < 8) { state.items.push([`荷物${state.items.length + 1}`, 2, 3]); state.k = 0; render(); } });
}
$('items').addEventListener('change', (e) => { const el = e.target, i = Number(el.dataset.i); if (Number.isNaN(i)) return; const f = Number(el.dataset.f); state.items[i][f] = f ? Math.max(f === 1 ? 1 : 0, Math.min(f === 1 ? 15 : 99, Math.round(num(el.value) ?? 1))) : el.value; state.k = 0; render(); });
$('items').addEventListener('click', (e) => { const d = e.target.closest('[data-del]'); if (d && state.items.length > 1) { state.items.splice(Number(d.dataset.del), 1); state.k = 0; render(); } });
$('preSel').innerHTML = '<option value="">お手本を入れる…</option>' + Object.entries(PRE).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('preSel').addEventListener('change', (e) => { const p = PRE[e.target.value]; if (p) { state.items = p[1].map((x) => x.slice()); state.W = p[2]; state.k = 0; render(); } });
$('wR').addEventListener('input', (e) => { state.W = Math.round(Number(e.target.value)); state.k = 0; render(); });
$('kR').addEventListener('input', (e) => { state.k = Math.round(Number(e.target.value)); render(); });
$('prevBtn').addEventListener('click', () => { state.k = Math.max(0, state.k - 1); render(); });
$('nextBtn').addEventListener('click', () => { state.k++; render(); });
$('rowBtn').addEventListener('click', () => { state.k = Math.ceil((state.k + 1) / (state.W + 1)) * (state.W + 1); render(); });
$('endBtn').addEventListener('click', () => { state.k = 1e9; render(); });
render();
window.Steps.init('dynamic-programming', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.pre && PRE[v.pre]) { state.items = PRE[v.pre][1].map((x) => x.slice()); state.W = PRE[v.pre][2]; $('preSel').value = v.pre; } if (num(v.W)) state.W = num(v.W); state.k = v.fill === 'all' ? 1e9 : v.fill === 'row' ? state.W + 1 : 0; }
  render();
});
