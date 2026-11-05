'use strict';

/*
 * データ構造（情報Ⅱ (4)）。配列でスタックとキューを実際に動かす。ブラウザの戻る・印刷待ち・かっこの確認に使う。ページ名は架空。
 */
const { $, canvas, seg, esc } = window.Kit;
const { redrawer, COLORS, FONT } = window.Plot;
const PAGES = ['トップ', '時間割', '部活', 'お知らせ', '図書室'];
const state = { mode: 'both', stack: [], queue: [], out: [], back: ['トップ'], fwd: [], cur: 'トップ', printq: [], printed: [], pc: 0, pst: [], pi: 0, pmsg: '', n: 1 };
const lesson = {};
const cv = $('cv');
const nextName = () => { const v = $('item').value.trim() || `D${state.n}`; return v; };
function box(ctx, x, y, w, h, t, c = '#bcd6ef') { ctx.fillStyle = c; ctx.strokeStyle = COLORS.ink; ctx.beginPath(); ctx.roundRect(x, y, w, h, 5); ctx.fill(); ctx.stroke(); ctx.fillStyle = COLORS.ink; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, x + w / 2, y + h / 2); }
function stackDraw(ctx, x, W, H, arr, title, c) { const bw = Math.min(W, 150), x0 = x + (W - bw) / 2, bh = Math.min(30, (H - 60) / 8), by = H - 18; ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0 - 4, 44); ctx.lineTo(x0 - 4, by + 2); ctx.lineTo(x0 + bw + 4, by + 2); ctx.lineTo(x0 + bw + 4, 44); ctx.stroke(); ctx.lineWidth = 1; arr.slice(-8).forEach((v, i) => box(ctx, x0, by - (i + 1) * (bh + 2) + 2, bw, bh, v, c)); ctx.fillStyle = COLORS.ink; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(title, x + W / 2, 14); ctx.fillStyle = COLORS.soft; ctx.font = `11px ${FONT}`; ctx.fillText('↑↓ 上から出し入れ', x + W / 2, 32); }
function queueDraw(ctx, x, W, H, arr, title, c) { const y = H / 2 - 22, bw = Math.min(60, (W - 60) / 7); ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 10, y - 6); ctx.lineTo(x + W - 10, y - 6); ctx.moveTo(x + 10, y + 50); ctx.lineTo(x + W - 10, y + 50); ctx.stroke(); ctx.lineWidth = 1; arr.slice(0, 7).forEach((v, i) => box(ctx, x + W - 16 - (i + 1) * (bw + 3), y, bw, 44, v, c)); ctx.fillStyle = COLORS.ink; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(title, x + W / 2, 14); ctx.fillStyle = COLORS.soft; ctx.font = `11px ${FONT}`; ctx.fillText('左から入り、右から出る →', x + W / 2, y + 70); }
function draw() {
  const { ctx, W, H } = canvas(cv), m = state.mode;
  if (m === 'both') { stackDraw(ctx, 0, W * 0.42, H, state.stack, 'スタック', '#bcd6ef'); queueDraw(ctx, W * 0.46, W * 0.54, H, state.queue, 'キュー', '#fbd7c3'); ctx.textAlign = 'left'; ctx.fillStyle = COLORS.ink; ctx.font = `12px ${FONT}`; }
  if (m === 'browser') { stackDraw(ctx, 0, W * 0.33, H, state.back.slice(0, -1), '戻るの履歴', '#bcd6ef'); box(ctx, W * 0.36, H * 0.4, W * 0.28, 50, `見ているページ：${state.cur}`, '#fff3b8'); stackDraw(ctx, W * 0.67, W * 0.33, H, state.fwd, '進むの履歴', '#fbd7c3'); }
  if (m === 'print') { queueDraw(ctx, 0, W * 0.75, H, state.printq, '印刷待ちのキュー', '#fbd7c3'); ctx.fillStyle = COLORS.ink; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('印刷できた', W * 0.87, 14); state.printed.slice(-5).forEach((v, i) => box(ctx, W * 0.78, 30 + i * 34, W * 0.2, 30, v, '#e7f5ee')); }
  if (m === 'paren') { const s = $('parenIn').value; const cw = Math.min(30, W / Math.max(1, s.length + 2)); [...s].forEach((c, i) => box(ctx, 10 + i * cw, 12, cw - 2, 32, c, i === state.pi ? '#fff3b8' : i < state.pi ? '#eef1f4' : '#fff')); stackDraw(ctx, W * 0.3, W * 0.4, H, state.pst, '', '#bcd6ef'); }
}
const redraw = redrawer(draw);
function update() {
  const m = state.mode;
  $('bothBox').hidden = m !== 'both'; $('browserBox').hidden = m !== 'browser'; $('printBox').hidden = m !== 'print'; $('parenBox').hidden = m !== 'paren';
  const codes = { both: ['Stack = []', 'Stack に A を追加       # 入れる', 'x = Stack の最後を取り出す', '', 'Queue = []', 'Queue に A を追加', 'x = Queue の最初を取り出す'], browser: ['# リンクを開く', '戻る履歴 に 今のページ を積む', '進む履歴 を空にする', '', '# 戻るボタン', '進む履歴 に 今のページ を積む', '今のページ = 戻る履歴 から取り出す'], print: ['# 頼まれたら', 'Queue に 文書 を追加', '', '# 印刷機があいたら', '文書 = Queue の最初を取り出す'], paren: ['( や [ が来たら積む', ') や ] が来たら 取り出して', '  組が合わなければ まちがい', '最後にスタックが空なら 正しい'] };
  $('prog').innerHTML = codes[m].map((l) => `<span class="ln">${esc(l) || ' '}</span>`).join('');
  if (m === 'browser') { const b = $('links'); b.innerHTML = ''; PAGES.filter((p) => p !== state.cur).forEach((p) => { const a = document.createElement('button'); a.className = 'btn'; a.textContent = p; a.addEventListener('click', () => { state.back.push(p); state.cur = p; state.fwd = []; $('msg').textContent = `${p} を開いた（進むの履歴は消える）`; update(); }); b.append(a); }); $('backBtn').disabled = state.back.length < 2; $('fwdBtn').disabled = !state.fwd.length; }
  redraw();
}
$('pushBtn').addEventListener('click', () => { const v = nextName(); state.stack.push(v); state.queue.push(v); state.n++; const code = v.charCodeAt(0); if (v.length === 1 && code >= 65 && code < 90) $('item').value = String.fromCharCode(code + 1); $('msg').textContent = `${v} を両方に入れた`; update(); });
$('popBtn').addEventListener('click', () => { if (!state.stack.length) { $('msg').textContent = '空です'; return; } const a = state.stack.pop(), b = state.queue.shift(); $('msg').innerHTML = `スタックからは <b>${esc(a)}</b>、キューからは <b>${esc(b)}</b> が出た`; update(); });
$('seqBtn').addEventListener('click', () => { for (const v of 'ABCD') { state.stack.push(v); state.queue.push(v); } update(); });
$('clrBtn').addEventListener('click', () => { state.stack = []; state.queue = []; $('item').value = 'A'; update(); });
$('backBtn').addEventListener('click', () => { if (state.back.length < 2) return; state.fwd.push(state.back.pop()); state.cur = state.back[state.back.length - 1]; $('msg').textContent = `${state.cur} にもどった`; update(); });
$('fwdBtn').addEventListener('click', () => { if (!state.fwd.length) return; const p = state.fwd.pop(); state.back.push(p); state.cur = p; update(); });
$('sendBtn').addEventListener('click', () => { const v = `文書${state.pc + 1}`; state.pc++; state.printq.push(v); update(); });
$('procBtn').addEventListener('click', () => { const v = state.printq.shift(); if (v) state.printed.push(v); $('msg').textContent = v ? `${v} を印刷した（先に頼んだものから）` : '待っている文書はありません'; update(); });
const resetParen = () => { state.pi = 0; state.pst = []; $('msg').textContent = ''; redraw(); };
$('parenReset').addEventListener('click', resetParen); $('parenIn').addEventListener('input', resetParen);
$('parenStep').addEventListener('click', () => { const s = $('parenIn').value; if (state.pi >= s.length) { $('msg').innerHTML = state.pst.length ? `<span class="pill warn">閉じていないかっこがある</span>` : '<span class="pill ok">かっこは正しい</span>'; return; } const c = s[state.pi], pair = { ')': '(', ']': '[', '}': '{' }; if ('([{'.includes(c)) { state.pst.push(c); $('msg').textContent = `${c} を積んだ`; } else if (pair[c]) { const t = state.pst.pop(); if (t !== pair[c]) { $('msg').innerHTML = `<span class="pill warn">${c} に合うかっこがない！</span>`; state.pi = s.length; redraw(); return; } $('msg').textContent = `${c} と ${t} が組になった`; } state.pi++; redraw(); });
$('gBtn').addEventListener('click', () => { const ans = $('gKind').value === 'stack' ? 'C B A' : 'A B C', g = $('gIn').value.trim().toUpperCase().replace(/[\s,、]+/g, ' '); $('gRes').innerHTML = g === ans ? '<span class="pill ok">正解！</span>' : `<span class="pill warn">${ans}</span>`; });
const setMode = seg('modeSeg', (v) => { state.mode = v; $('msg').textContent = ''; update(); });
new ResizeObserver(redraw).observe(cv);
update();
window.Steps.init('stack-queue', (v, { entered }) => {
  if (entered && v.mode) { state.mode = v.mode; setMode(v.mode); update(); }
});
