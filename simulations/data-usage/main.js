'use strict';

/*
 * 動画 1 時間で何ギガ？（データ通信量）。用途ごとの速さ（Mbps、目安）と 1 日の時間から、1 時間・1 日・30 日のデータ量を本当に計算し、Wi-Fi の割合を引いて、プランの上限とくらべる。
 */
const { $, canvas, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const ACT = [['video', '動画', { '360p': 0.7, '720p': 2.5, '1080p': 5, '4K': 16 }, '720p', 1.5, '#e2703a'], ['short', 'SNS・短い動画', { 標準: 1.2 }, '標準', 1, '#8e44ad'], ['music', '音楽', { 標準: 0.16, 高音質: 0.32 }, '標準', 1, '#23885b'], ['call', 'ビデオ通話', { 標準: 1.5 }, '標準', 0, '#1f7ad1'], ['web', 'ウェブ・調べもの', { 標準: 0.3 }, '標準', 0.5, '#16a085'], ['game', 'オンラインゲーム', { 標準: 0.1 }, '標準', 0.5, '#c0392b']];
const PLANS = [3, 7, 20, 50, 100];
const state = { h: Object.fromEntries(ACT.map((a) => [a[0], a[4]])), q: Object.fromEntries(ACT.map((a) => [a[0], a[3]])), plan: 7, wifi: 50 };
const lesson = { answer: 'show' };
const cv = $('cv');
const gbh = (mbps) => (mbps * 3600) / 8 / 1000;
function calc() { const rows = ACT.map(([k, n, Q, , , c]) => { const m = Q[state.q[k]], day = gbh(m) * state.h[k]; return { k, n, m, day, month: day * 30, c }; }); const all = rows.reduce((a, r) => a + r.month, 0), mob = all * (1 - state.wifi / 100); return { rows, all, mob }; }
function draw() {
  const { ctx, W, H } = canvas(cv), C = calc(), hide = lesson.answer !== 'show', mx = Math.max(state.plan * 1.2, C.mob * 1.05), L = 10, R = W - 10, X = (g) => L + (g / mx) * (R - L), y = H * 0.35, h = H * 0.3;
  ctx.fillStyle = '#eef0f2'; ctx.fillRect(L, y, R - L, h);
  if (!hide) { let x = 0; C.rows.forEach((r) => { const g = r.month * (1 - state.wifi / 100); ctx.fillStyle = r.c; ctx.fillRect(X(x), y, X(x + g) - X(x), h); x += g; }); }
  ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X(state.plan), y - 14); ctx.lineTo(X(state.plan), y + h + 14); ctx.stroke(); ctx.lineWidth = 1;
  ctx.fillStyle = '#c0392b'; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(`上限 ${state.plan} GB`, X(state.plan), y - 18);
  ctx.fillStyle = '#5b6672'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left'; let lx = L; C.rows.forEach((r) => { ctx.fillStyle = r.c; ctx.fillRect(lx, H - 14, 10, 10); ctx.fillStyle = '#5b6672'; ctx.fillText(r.n, lx + 13, H - 5); lx += ctx.measureText(r.n).width + 26; });
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', C = calc(), f = (g) => (g < 1 ? `${(g * 1000).toFixed(0)} MB` : `${g.toFixed(2)} GB`);
  $('tb').innerHTML = `<tr><th>使い方</th><th>画質など</th><th>1 日の時間</th><th class="num">1 時間で</th><th class="num">30 日で</th></tr>${C.rows.map((r) => { const Q = ACT.find((a) => a[0] === r.k)[2]; return `<tr><td>${r.n}</td><td>${Object.keys(Q).length > 1 ? `<select data-q="${r.k}" aria-label="${r.n}の画質">${Object.keys(Q).map((q) => `<option ${q === state.q[r.k] ? 'selected' : ''}>${q}</option>`).join('')}</select>` : '—'}</td><td><input type="range" data-h="${r.k}" min="0" max="8" step="0.25" value="${state.h[r.k]}" aria-label="${r.n}を使う時間" style="width:7em"> ${state.h[r.k]} 時間</td><td class="num">${f(gbh(r.m))}</td><td class="num">${hide ? '？' : f(r.month)}</td></tr>`; }).join('')}`;
  $('planSel').value = state.plan; $('wR').value = state.wifi; $('wV').textContent = `${state.wifi}%`;
  $('sM').textContent = hide ? '？' : f(C.mob); $('sM').className = `v ${hide ? '' : C.mob > state.plan ? 'bad' : 'good'}`;
  const day = C.mob > 0 ? Math.ceil(state.plan / (C.mob / 30)) : Infinity; $('sDay').textContent = hide ? '？' : day > 30 ? 'こえない' : `${day} 日目`;
  const v = C.rows[0];
  $('calc').innerHTML = hide ? '予想してから開こう。' : `動画（${state.q.video}）：${v.m} Mbps × 3600 ÷ 8 ÷ 1000 ＝ <b>${gbh(v.m).toFixed(2)} GB／時間</b><br>全部で 1 日 ${C.rows.reduce((a, r) => a + r.day, 0).toFixed(2)} GB × 30 日 ＝ ${C.all.toFixed(1)} GB<br>Wi-Fi の分 ${state.wifi}% を引くと ${C.mob.toFixed(1)} GB${C.mob > state.plan ? `（${(C.mob - state.plan).toFixed(1)} GB たりない）` : ''}`;
  redraw();
}
$('tb').addEventListener('input', (e) => { const k = e.target.dataset.h; if (k) { state.h[k] = Number(e.target.value); render(); } });
$('tb').addEventListener('change', (e) => { const k = e.target.dataset.q; if (k) { state.q[k] = e.target.value; render(); } });
$('planSel').innerHTML = PLANS.map((p) => `<option value="${p}">毎月 ${p} GB まで</option>`).join('');
$('planSel').addEventListener('change', (e) => { state.plan = Number(e.target.value); render(); });
$('wR').addEventListener('input', (e) => { state.wifi = Math.round(Number(e.target.value)); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('data-usage', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.q) state.q.video = v.q; if (num(v.video) !== null) state.h.video = num(v.video); if (num(v.wifi) !== null) state.wifi = num(v.wifi); if (num(v.plan)) state.plan = num(v.plan); }
  render();
});
