'use strict';

/*
 * スパムフィルタ（単純ベイズ分類器）。文を 2 文字ずつ（文字の 2-gram）に分け、教えたメールから言葉ごとの回数を数え、ラプラス平滑化した P(言葉｜迷惑)・P(言葉｜ふつう) と事前確率から、対数オッズの和で迷惑の確率を本当に計算する。メールは架空の例文。
 */
const { $, canvas, esc, num } = window.Kit;
const { redrawer } = window.Plot;
const TRAIN = [
  ['おめでとうございます！あなたが当選しました。賞金を受け取るにはこちらをクリック', 1], ['無料プレゼント実施中。今すぐ登録で豪華賞品が当たる', 1], ['【重要】アカウントが停止されました。至急こちらから確認してください', 1], ['副業で月100万円！誰でも簡単に稼げる方法を無料で公開', 1], ['限定セール本日まで。今すぐクリックして無料クーポンを受け取ろう', 1], ['当選のお知らせ。賞品の発送先を入力してください', 1], ['お支払い情報の確認が必要です。至急ログインしてください', 1], ['簡単登録で今すぐ現金プレゼント。期間限定です', 1],
  ['明日の部活は体育館で行います。集合は4時です', 0], ['宿題のプリントを忘れたので写真を送ってもらえますか', 0], ['今週の学級通信を配布します。保護者の方もご確認ください', 0], ['日曜日の練習試合の集合場所は駅前です', 0], ['図書室から本の返却のお願いです。今週中に返してください', 0], ['文化祭の準備について、放課後に打ち合わせをします', 0], ['お誕生日おめでとう！今度みんなでケーキを食べよう', 0], ['明日の数学の小テストの範囲は教科書の30ページまでです', 0],
];
const TEST = [['当選おめでとうございます。こちらをクリックして賞品を受け取ってください', 1], ['アカウント確認のため至急ログインが必要です', 1], ['無料で稼げる副業を今すぐチェック', 1], ['期間限定の豪華プレゼントに登録しよう', 1], ['お支払いが確認できません。こちらから情報を入力', 1], ['今だけ現金が当たるキャンペーン実施中', 1], ['明日の集合時間は8時に変更になりました', 0], ['体育館の使用について先生から連絡があります', 0], ['プリントの写真ありがとう。助かりました', 0], ['放課後の練習は中止です', 0], ['おめでとう！試合に勝ったね。今度お祝いしよう', 0], ['本の返却期限は来週の金曜日までです', 0]];
const state = { train: TRAIN.map((x) => x.slice()), msg: '【当選】おめでとうございます！無料で賞品を受け取るにはクリック', th: 0.9 };
const lesson = { answer: 'show' };
const cv = $('cv');
const toks = (s) => { const c = s.replace(/[\s、。！？!?.,【】「」『』（）()・:：0-9０-９]/g, ''); const out = new Set(); for (let i = 0; i + 1 < c.length; i++) out.add(c.slice(i, i + 2)); return [...out]; };
function model() { const cnt = [new Map(), new Map()], n = [0, 0]; state.train.forEach(([s, y]) => { n[y]++; toks(s).forEach((t) => cnt[y].set(t, (cnt[y].get(t) || 0) + 1)); }); return { cnt, n }; }
function classify(M, s) {
  const T = toks(s), lp = Math.log((M.n[1] + 1) / (M.n[0] + 1)); let sum = lp; const parts = [];
  T.forEach((t) => { const a = M.cnt[1].get(t) || 0, b = M.cnt[0].get(t) || 0; if (!a && !b) return; const ps = (a + 1) / (M.n[1] + 2), ph = (b + 1) / (M.n[0] + 2), w = Math.log(ps / ph); sum += w; parts.push({ t, a, b, ps, ph, w }); });
  return { p: 1 / (1 + Math.exp(-sum)), parts, prior: lp, T };
}
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', C = classify(model(), state.msg), P = [...C.parts].sort((x, y) => Math.abs(y.w) - Math.abs(x.w)).slice(0, 10), cx = W / 2, bh = (H - 20) / Math.max(1, P.length), mx = Math.max(1, ...P.map((p) => Math.abs(p.w)));
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(cx, 4); ctx.lineTo(cx, H - 14); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('← ふつうらしい', 4, H - 2); ctx.textAlign = 'right'; ctx.fillText('迷惑らしい →', W - 4, H - 2);
  if (hide) return;
  P.forEach((p, i) => { const y = 6 + i * bh, w = (p.w / mx) * (W / 2 - 60); ctx.fillStyle = p.w > 0 ? 'rgba(192,57,43,0.75)' : 'rgba(35,136,91,0.75)'; ctx.fillRect(w > 0 ? cx : cx + w, y, Math.abs(w), bh * 0.7); ctx.fillStyle = '#1f2933'; ctx.font = '12px sans-serif'; ctx.textAlign = w > 0 ? 'right' : 'left'; ctx.fillText(`「${p.t}」`, cx + (w > 0 ? -4 : 4), y + bh * 0.55); });
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', M = model(), C = classify(M, state.msg), spam = C.p >= state.th;
  if (document.activeElement !== $('mIn')) $('mIn').value = state.msg;
  $('thR').value = state.th; $('thV').textContent = `${(state.th * 100).toFixed(0)}%`;
  $('sP').textContent = hide ? '？' : `${(C.p * 100).toFixed(1)}%`; $('sJ').textContent = hide ? '？' : spam ? '迷惑メール' : 'ふつう'; $('sJ').className = `v ${hide ? '' : spam ? 'bad' : 'good'}`;
  $('toks').innerHTML = `2 文字ずつの言葉：${C.T.map((t) => { const p = C.parts.find((x) => x.t === t); return `<span class="tok" style="background:${!p || hide ? '#f2f4f6' : p.w > 0 ? '#fbe3e0' : '#dcf1e5'}">${esc(t)}</span>`; }).join('')}`;
  const top = [...C.parts].sort((x, y) => Math.abs(y.w) - Math.abs(x.w))[0];
  $('calc').innerHTML = hide ? '迷惑メールだと思う？ 予想してから開こう。' : `教えたメール：迷惑 ${M.n[1]} 通・ふつう ${M.n[0]} 通<br>${top ? `いちばん効いた言葉「${esc(top.t)}」：迷惑 ${top.a} 通・ふつう ${top.b} 通に出た<br>P(言葉｜迷惑) ＝ (${top.a}＋1)÷(${M.n[1]}＋2) ＝ ${top.ps.toFixed(3)}、P(言葉｜ふつう) ＝ (${top.b}＋1)÷(${M.n[0]}＋2) ＝ ${top.ph.toFixed(3)} → 比 ${(top.ps / top.ph).toFixed(2)} 倍<br>` : ''}全部の言葉の比をかけ合わせると、迷惑：ふつう ＝ ${Math.exp(Math.log(C.p) - Math.log(1 - C.p)).toPrecision(3)} ： 1 → 迷惑の確率 ${(C.p * 100).toFixed(1)}%`;
  $('train').innerHTML = state.train.map(([s, y], i) => `<div><button class="lab ${y ? 's' : 'h'}" data-i="${i}" aria-label="ラベルを入れかえる">${y ? '迷惑' : 'ふつう'}</button><span class="t">${esc(s)}</span><button class="btn" data-del="${i}" aria-label="消す" style="padding:0 6px">✕</button></div>`).join('');
  let ok = 0, fn = 0, fp = 0; const rows = TEST.map(([s, y]) => { const r = classify(M, s), j = r.p >= state.th ? 1 : 0; if (j === y) ok++; else if (y) fn++; else fp++; return `<div><span class="lab ${y ? 's' : 'h'}">${y ? '本当は迷惑' : '本当はふつう'}</span><span class="t">${esc(s)}</span><span class="res">${hide ? '？' : `${j === y ? '○' : '×'} ${(r.p * 100).toFixed(0)}%`}</span></div>`; });
  $('test').innerHTML = rows.join(''); $('sA').textContent = hide ? '？' : `${ok} ／ 12`; $('sFN').textContent = hide ? '？' : `${fn} 通`; $('sFP').textContent = hide ? '？' : `${fp} 通`; $('sFP').className = `v ${hide ? '' : fp ? 'bad' : 'good'}`;
  redraw();
}
$('chkBtn').addEventListener('click', () => { state.msg = $('mIn').value; render(); });
$('asS').addEventListener('click', () => { const s = $('mIn').value.trim(); if (s) state.train.push([s, 1]); state.msg = s; render(); });
$('asH').addEventListener('click', () => { const s = $('mIn').value.trim(); if (s) state.train.push([s, 0]); state.msg = s; render(); });
$('train').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'), d = e.target.closest('[data-del]'); if (b) { const i = Number(b.dataset.i); state.train[i][1] ^= 1; render(); } if (d) { state.train.splice(Number(d.dataset.del), 1); render(); } });
$('thR').addEventListener('input', (e) => { state.th = Number(e.target.value); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('spam-filter', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.msg) state.msg = v.msg; if (num(v.th)) state.th = num(v.th); if (v.data === 'reset') state.train = TRAIN.map((x) => x.slice()); if (v.data === 'few') state.train = [TRAIN[0], TRAIN[8]].map((x) => x.slice()); if (v.data === 'biased') state.train = TRAIN.filter(([, y]) => y).map((x) => x.slice()).concat([TRAIN[8]].map((x) => x.slice())); }
  render();
});
