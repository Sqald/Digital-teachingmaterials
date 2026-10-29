'use strict';

const { hideable, COLORS, FONT, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const cv = $('plane'), ctx = cv.getContext('2d');
const setup = () => { const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, r.width, r.height); return [r.width, r.height]; };
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const slider = (id, key, state, upd, f = Number) => $(id).addEventListener('input', (e) => { state[key] = f(Number(e.target.value)); upd(); });
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const lcm = (a, b) => (a / gcd(a, b)) * b;
const fr = (n, d) => { if (d < 0) { n = -n; d = -d; } return d === 1 ? String(n) : `${n}/${d}`; };
const red = (n, d) => { const g = gcd(n, d); return [n / g, d / g]; };

/*
 * プロトコルの階層とカプセル化（情報Ⅰ (4)）
 * 送信側で 4 層のヘッダを順につけ、電気信号で送り、受信側で下から順にはずす。全 10 手。
 * quiz：つぎの手でつく／はずれるヘッダを 4 つのボタンから選ぶ。
 */

const LAYERS = [
  { name: 'アプリケーション層', proto: 'HTTP', head: 'HTTP：GET /index.html', col: '#e8b830' },
  { name: 'トランスポート層', proto: 'TCP', head: 'TCP：ポート 80・番号 1', col: '#2e9e5b' },
  { name: 'インターネット層', proto: 'IP', head: 'IP：あて先 203.0.113.5', col: '#1f7ad1' },
  { name: 'ネットワークインタフェース層', proto: 'イーサネット', head: 'MAC：あて先 00:1A:…', col: '#7c4db8' },
];
const STEPS = [{ side: 's', n: 0, msg: 'ブラウザが「ページを送って」というメッセージをつくる' }, { side: 's', n: 1, msg: 'HTTP ヘッダをつける（何をほしいか）' }, { side: 's', n: 2, msg: 'TCP ヘッダをつける（どのアプリあてか＝ポート番号、順番の番号）' }, { side: 's', n: 3, msg: 'IP ヘッダをつける（あて先のコンピュータの IP アドレス）' }, { side: 's', n: 4, msg: 'イーサネットヘッダをつける（となりの機器の MAC アドレス）' }, { side: 'w', n: 4, msg: '0 と 1 の電気信号・光・電波になって送られる' }, { side: 'r', n: 4, msg: 'イーサネットヘッダを読んで、はずす' }, { side: 'r', n: 3, msg: 'IP ヘッダを読んで、はずす（自分あてか確かめる）' }, { side: 'r', n: 2, msg: 'TCP ヘッダを読んで、はずす（順番を確かめ、ポート 80 のアプリへ）' }, { side: 'r', n: 1, msg: 'HTTP ヘッダを読んで、はずす → サーバのアプリがメッセージを受けとる' }];
const state = { k: 0, mode: 'watch', wrong: '' };
const lesson = { answer: 'show', lock: false };
function draw() {
  const [W, H] = setup(), s = STEPS[state.k], lw = W * 0.3, x1 = 10, x2 = W - lw - 10, lh = (H - 60) / 4;
  [[x1, '送る側（パソコン）'], [x2, '受ける側（サーバ）']].forEach(([x, t]) => { ctx.fillStyle = '#1f2933'; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(t, x + lw / 2, 16); LAYERS.forEach((L, i) => { const y = 24 + i * lh; ctx.fillStyle = L.col + '22'; ctx.fillRect(x, y, lw, lh - 6); ctx.strokeStyle = L.col; ctx.lineWidth = 2; ctx.strokeRect(x, y, lw, lh - 6); ctx.fillStyle = '#1f2933'; ctx.font = `700 12px ${FONT}`; ctx.fillText(L.name, x + lw / 2, y + 18); ctx.font = `11px ${FONT}`; ctx.fillStyle = '#5b6672'; ctx.fillText(L.proto, x + lw / 2, y + 34); }); });
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.moveTo(x1 + lw, H - 26); ctx.lineTo(x2, H - 26); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#5b6672'; ctx.font = `12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('ケーブル・電波', W / 2, H - 32);
  // パケット（封筒）の形：いまついているヘッダ
  const nh = s.side === 's' ? s.n : s.side === 'w' ? 4 : s.n - 1, heads = Array.from({ length: nh }, (_, i) => nh - 1 - i), row = s.side === 's' ? Math.max(0, s.n - 1) : Math.max(0, s.n - 2), layerY = s.side === 'w' ? H - 70 : 24 + row * lh + lh / 2 - 15, pw = Math.max(170, W - 2 * lw - 48), px = s.side === 's' ? x1 + lw + 14 : s.side === 'w' ? (W - pw) / 2 : x2 - 14 - pw, w = (pw * 0.72) / 4, dw = pw * 0.28;
  let x = px; heads.forEach((i) => { const L = LAYERS[i]; ctx.fillStyle = L.col; ctx.fillRect(x, layerY, w, 30); ctx.fillStyle = '#fff'; ctx.font = `700 ${w < 50 ? 9 : 11}px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(L.proto === 'イーサネット' ? 'MAC' : L.proto, x + w / 2, layerY + 19); x += w; });
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1.5; ctx.fillRect(x, layerY, dw, 30); ctx.strokeRect(px, layerY, x + dw - px, 30); ctx.fillStyle = '#1f2933'; ctx.font = `700 11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('データ', x + dw / 2, layerY + 19);
  if (s.side === 'w') { ctx.fillStyle = COLORS.red; ctx.font = `12px ui-monospace, monospace`; ctx.fillText('0110100101101110…', W / 2, H - 8); }
}
const redraw = redrawer(draw);
const ANSW = (k) => { const s = STEPS[k]; if (s.side === 'w') return 'signal'; return LAYERS[(s.side === 's' ? s.n : s.n) - 1] ? LAYERS[(s.n) - 1].proto : 'data'; };
function update() {
  const hidden = lesson.answer !== 'show', s = STEPS[state.k], quiz = state.mode === 'quiz', nk = state.k + 1, nextAns = nk < STEPS.length ? ANSW(nk) : null;
  $('modeSel').value = state.mode; $('modeSel').disabled = lesson.lock; $('prevBtn').disabled = state.k <= 0; $('nextBtn').disabled = state.k >= STEPS.length - 1; $('nextBtn').hidden = quiz && !!nextAns;
  $('quizRow').hidden = !quiz || !nextAns; $('quizRow').innerHTML = nextAns ? `<span>つぎに${nk <= 4 ? 'つける' : nk === 5 ? '起こる' : 'はずす'}のは？</span>${['HTTP', 'TCP', 'IP', 'イーサネット', ...(nk === 5 ? ['signal'] : [])].map((p) => `<button class="btn" type="button" data-p="${p}">${p === 'signal' ? '電気信号で送る' : p}</button>`).join('')}` : '';
  $('quizRow').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { if (b.dataset.p === nextAns) { state.k++; state.wrong = ''; } else state.wrong = b.dataset.p; update(); }));
  $('judge').hidden = !quiz; $('judge').innerHTML = state.wrong ? `<span style="color:#d0402b">${state.wrong === 'signal' ? '電気信号' : state.wrong} ではない。もう一度考えよう</span>` : state.k >= STEPS.length - 1 ? '<b style="color:#2e9e5b">メッセージが届いた！</b>' : '';
  $('calc').innerHTML = `手順 ${state.k + 1} / ${STEPS.length}<br>${s.msg}<br>ヘッダの中身：<b></b>`;
  hideable($('calc').querySelector('b'), s.n && s.side !== 'w' ? LAYERS[s.n - 1].head : s.side === 'w' ? '（全部まとめて 0 と 1 に）' : '（まだヘッダなし）', hidden && quiz);
  redraw();
}
$('nextBtn').addEventListener('click', () => { state.k = Math.min(STEPS.length - 1, state.k + 1); state.wrong = ''; update(); });
$('prevBtn').addEventListener('click', () => { state.k = Math.max(0, state.k - 1); state.wrong = ''; update(); });
$('modeSel').addEventListener('change', (e) => { state.mode = e.target.value; state.k = 0; state.wrong = ''; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('protocol-layers', (v, { entered }) => {
  if (entered) { if (v.mode === 'watch' || v.mode === 'quiz') state.mode = v.mode; state.k = 0; state.wrong = ''; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
