'use strict';

/*
 * TCP の接続と切断（基本情報 ネットワーク）。生徒が送る側と旗を選び、状態遷移とシーケンス番号を本来の規則で判定する。正しくない手順はそう伝える。
 */
const { $, canvas, seg, range, num } = window.Kit;
const { hideable, redrawer, COLORS } = window.Plot;
const { arrow } = window.Net;
const ISN = { C: 1000, S: 5000 };
const state = { side: 'C', pk: [], st: { C: 'CLOSED', S: 'LISTEN' }, seq: { C: ISN.C, S: ISN.S }, ack: { C: 0, S: 0 }, len: 100, half: 0, flood: false, msg: '' };
const lesson = { answer: 'show' };
const cv = $('cv');
const WORD = { CLOSED: '閉じている', LISTEN: '待ち受け中', SYN_SENT: 'SYN を送った', SYN_RCVD: 'SYN を受けた', ESTABLISHED: '接続中', FIN_WAIT_1: '切りたいと伝えた', FIN_WAIT_2: '相手の FIN 待ち', CLOSE_WAIT: '相手が切りたがっている', LAST_ACK: '最後の ACK 待ち', TIME_WAIT: '少し待って閉じる' };
const other = (s) => (s === 'C' ? 'S' : 'C');
const NAME = { C: 'クライアント', S: 'サーバ' };
// 送れるかを判定して、状態と番号を進める。だめなら理由を返す
function apply(s, f) {
  const o = other(s), a = state.st[s], b = state.st[o]; let why = null, say = '';
  const P = { s, f, seq: state.seq[s], ack: null, len: 0 };
  if (f === 'SYN') { if (a !== 'CLOSED') why = `${NAME[s]}はもう手順を始めている（または待ち受ける側）。`; else { state.st[s] = 'SYN_SENT'; state.st[o] = 'SYN_RCVD'; state.ack[o] = P.seq + 1; state.seq[s]++; say = `SYN は「番号 ${P.seq} から始めたい」という意味。SYN は 1 つ分に数える。`; } }
  else if (f === 'SYN+ACK') { if (a !== 'SYN_RCVD') why = 'SYN を受けた側だけが SYN+ACK を返せる。'; else { P.ack = state.ack[s]; state.seq[s]++; state.ack[o] = P.seq + 1; state.st[s] = 'SYN_RCVD'; state.st[o] = 'ESTABLISHED'; state.synAcked = true; say = `ack ${P.ack} ＝「次は ${P.ack} 番から送って」。`; } }
  else if (f === 'ACK') {
    P.ack = state.ack[s];
    if (a === 'ESTABLISHED' && b === 'SYN_RCVD') { state.st[o] = 'ESTABLISHED'; say = '3 回のやりとりが終わり、両方とも接続中になった！'; }
    else if (a === 'CLOSE_WAIT' && b === 'FIN_WAIT_1') { state.st[o] = 'FIN_WAIT_2'; say = 'FIN を受け取ったことを伝えた。こちらはまだ送るデータがあれば送れる。'; }
    else if (a === 'TIME_WAIT' && b === 'LAST_ACK') { state.st[o] = 'CLOSED'; state.done = true; say = '4 回のやりとりで切断できた。相手はすぐ閉じ、こちらは少し待って閉じる。'; }
    else if (a === 'ESTABLISHED' && b === 'ESTABLISHED' && state.pendingAck === s) { state.pendingAck = null; say = `受け取った。次は ${P.ack} 番から。`; }
    else why = '今は ACK を送る場面ではない。';
  } else if (f === 'DATA') {
    if (a !== 'ESTABLISHED' || b !== 'ESTABLISHED') { why = b === 'CLOSE_WAIT' || a === 'FIN_WAIT_1' || a === 'FIN_WAIT_2' ? 'FIN を送った側は、もうデータを送れない。' : '接続していないので、データは送れない。'; }
    else { P.len = state.len; state.seq[s] += state.len; state.ack[o] = state.seq[s]; state.pendingAck = o; say = `seq ${P.seq}、大きさ ${state.len} バイト → 相手は次に ${state.seq[s]} 番を待つ。`; }
  } else if (f === 'FIN') {
    if (a === 'ESTABLISHED' && b === 'ESTABLISHED') { state.st[s] = 'FIN_WAIT_1'; state.st[o] = 'CLOSE_WAIT'; state.seq[s]++; state.ack[o] = P.seq + 1; say = '「送るものは終わった」と伝えた。'; }
    else if (a === 'CLOSE_WAIT' && b === 'FIN_WAIT_2') { state.st[s] = 'LAST_ACK'; state.st[o] = 'TIME_WAIT'; state.seq[s]++; state.ack[o] = P.seq + 1; say = 'こちらも送り終わった。あとは相手の ACK を待つ。'; }
    else why = a === 'CLOSE_WAIT' ? '先に、受け取った FIN へ ACK を返そう。' : '今は FIN を送る場面ではない。';
  }
  if (why) { state.msg = `<span class="pill warn">送れない</span> ${why}`; return false; }
  state.pk.push(P); state.msg = say; return true;
}
const SCRIPT = [['C', 'SYN'], ['S', 'SYN+ACK'], ['C', 'ACK'], ['C', 'DATA'], ['S', 'ACK'], ['C', 'FIN'], ['S', 'ACK'], ['S', 'FIN'], ['C', 'ACK']];
function auto() { const i = state.pk.length; if (i >= SCRIPT.length) return; const [s, f] = SCRIPT[i]; apply(s, f); state.side = other(s); setSide(state.side); update(); }
function fresh() { Object.assign(state, { pk: [], st: { C: 'CLOSED', S: 'LISTEN' }, seq: { ...ISN }, ack: { C: 0, S: 0 }, msg: '', pendingAck: null, done: false, synAcked: false }); }
function replay(list) { fresh(); list.forEach((p) => apply(p.s, p.f)); }
function draw() {
  const { ctx, W, H } = canvas(cv), L = W * 0.14, R = W * 0.86, top = 34, rowH = Math.min(46, (H - top - 12) / Math.max(4, state.pk.length));
  ctx.font = '700 13px sans-serif'; ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText('クライアント', L, 6); ctx.fillText('サーバ', R, 6);
  ctx.strokeStyle = '#7c8894'; ctx.lineWidth = 2; [L, R].forEach((x) => { ctx.beginPath(); ctx.moveTo(x, top - 6); ctx.lineTo(x, H - 4); ctx.stroke(); }); ctx.lineWidth = 1;
  const hide = lesson.answer !== 'show';
  state.pk.forEach((p, i) => { const y1 = top + i * rowH + 2, y2 = y1 + rowH * 0.8, c = p.f === 'DATA' ? '#23885b' : p.f === 'FIN' ? '#b4471a' : p.f.includes('SYN') ? COLORS.main : '#7a4bb0', fx = p.s === 'C' ? L : R, tx = p.s === 'C' ? R : L; arrow(ctx, fx, y1, tx, y2, { color: c, width: 2 }); const text = `${p.f === 'DATA' ? `データ ${p.len} B` : p.f}  seq=${p.seq}${p.ack !== null ? `  ack=${hide ? '？' : p.ack}` : ''}`; ctx.font = '700 12px sans-serif'; const w = ctx.measureText(text).width + 10, mx = (L + R) / 2, my = (y1 + y2) / 2; ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fillRect(mx - w / 2, my - 9, w, 18); ctx.fillStyle = c; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, mx, my); });
}
const redraw = redrawer(draw);
function update() {
  $('sC').textContent = WORD[state.st.C]; $('sS').textContent = WORD[state.st.S];
  $('msg').innerHTML = state.msg || 'まず、だれがどの旗を送る？ クライアントから SYN を送ってみよう。';
  $('lenR').value = state.len; $('lenV').textContent = `${state.len} B`;
  const last = [...state.pk].reverse().find((p) => p.f === 'DATA'), base = last ? last.seq : ISN.C + 1, next = base + state.len;
  hideable($('calc'), `seq ${base} から ${state.len} バイト送ると<br>次の番号 ＝ ${base} ＋ ${state.len} ＝ <b>${next}</b><br>受け取った側は ack ${next} を返す`, lesson.answer !== 'show');
  $('flood').innerHTML = state.flood ? `<span class="pill warn">SYN を受けた待ちが 100 件</span> ACK が来ないので、サーバは場所を持ったまま待ち続ける。正しい人がつなげなくなる（SYN クッキーなどで防ぐ）。<br><b>他人のサーバに試してはいけません。</b>` : 'ACK を返さないと、サーバはどうなる？';
  $('undoBtn').disabled = !state.pk.length;
  redraw();
}
const setSide = seg('sideSeg', (v) => { state.side = v; });
document.querySelectorAll('[data-f]').forEach((b) => b.addEventListener('click', () => { const ok = apply(state.side, b.dataset.f); if (ok && state.pk.length > 16) { state.pk.shift(); } update(); }));
$('undoBtn').addEventListener('click', () => { const l = state.pk.slice(0, -1); replay(l); update(); });
$('resetBtn').addEventListener('click', () => { fresh(); state.flood = false; update(); });
$('autoBtn').addEventListener('click', auto);
$('floodBtn').addEventListener('click', () => { state.flood = true; update(); });
range('lenR', (v) => { state.len = Math.max(1, Math.round(v)); update(); });
new ResizeObserver(redraw).observe(cv);
fresh(); update();
window.Steps.init('tcp-handshake', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { fresh(); state.flood = false; if (num(v.len) !== null) state.len = Math.max(1, Math.round(num(v.len))); const n = v.start === 'est' ? 3 : v.start === 'data' ? 5 : 0; for (let i = 0; i < n; i++) auto(); }
  document.querySelectorAll('[data-f]').forEach((b) => { b.disabled = !!v.flagLock; });
  update();
});
