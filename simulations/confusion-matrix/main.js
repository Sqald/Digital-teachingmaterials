'use strict';

/*
 * 分類の評価（情報Ⅱ (3)）。「いいえ」「はい」のスコアを正規分布とし、しきい値以上を「はい」と判定したときの混同行列を計算する。
 * 全部で 10000 件として人数に直す。メールの文はすべて架空。
 */
const { $, canvas, chart, seg, range, rng, num } = window.Kit;
const { hideable, redrawer, COLORS, FONT } = window.Plot;
const SC = {
  spam: { name: '迷惑メール', pos: '迷惑メール', neg: 'ふつうのメール', pr: 30, sep: 35, adv: '大事なメールを捨てる（空ぶり）のが困る → 適合率を重視', th: 60 },
  med: { name: 'まれな病気', pos: '病気', neg: '病気でない', pr: 1, sep: 40, adv: '病気を見のがすのが困る → 再現率を重視。そのあと精密検査をする', th: 35 },
  gate: { name: '空港の検査', pos: '危険物あり', neg: '危険物なし', pr: 0.5, sep: 30, adv: '危険物の見のがしは絶対だめ → 再現率を重視。ひっかかる人はふえる', th: 25 },
};
const MAILS = [['【重要】アカウントが停止されます。今すぐこちらをクリック', 1], ['明日の部活は体育館で 16 時からです', 0], ['おめでとうございます！100 万円が当選しました', 1], ['図書室の本の返却期限のお知らせ', 0], ['あなただけの限定オファー！今なら無料', 1], ['遠足のしおりを送ります。確認してください', 0], ['宅配便の不在通知：こちらから再配達を依頼（短い URL）', 1], ['模試の結果を返却します（職員室前）', 0], ['クレジットカードの確認が必要です。24 時間以内に入力を', 1], ['文化祭の係の集合場所が変わりました', 0]];
const state = { sc: 'spam', th: 60, pr: 30, sep: 35, lazy: false, mi: 0, my: { tp: 0, fp: 0, fn: 0, tn: 0 } };
const lesson = { answer: 'show' };
const cv = $('cv');
const erf = (x) => { const s = Math.sign(x), a = Math.abs(x), t = 1 / (1 + 0.5 * a), r = 1 - t * Math.exp(-a * a - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))); return s * r; };
const Phi = (z) => 0.5 * (1 + erf(z / Math.SQRT2));
const SD = 13;
const muN = () => 50 - state.sep / 2, muP = () => 50 + state.sep / 2;
function mat() { const N = 10000, P = (N * state.pr) / 100, Q = N - P; if (state.lazy) return { tp: 0, fn: P, fp: 0, tn: Q }; const tp = P * (1 - Phi((state.th - muP()) / SD)), fp = Q * (1 - Phi((state.th - muN()) / SD)); return { tp, fn: P - tp, fp, tn: Q - fp }; }
function draw() {
  const { ctx, W, H } = canvas(cv), s = SC[state.sc], pdf = (x, m) => Math.exp(-(((x - m) / SD) ** 2) / 2) / (SD * Math.sqrt(2 * Math.PI)), PN = (1 - state.pr / 100), PP = state.pr / 100, ym = Math.max(pdf(muN(), muN()) * PN, pdf(muP(), muP()) * Math.max(PP, 0.15)) * 1.15;
  const c = chart(ctx, { x: 0, y: 0, w: W, h: H }, { x: [0, 100], xTicks: 10, y: [0, ym], yTicks: ym, yFmt: () => '', xLabel: 'AI のスコア（高いほど「はい」らしい）', padL: 12, series: [] });
  const area = (m, k, col, a, b) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(c.X(a), c.y0); for (let x = a; x <= b; x += 0.5) ctx.lineTo(c.X(x), c.Y(pdf(x, m) * k)); ctx.lineTo(c.X(b), c.y0); ctx.closePath(); ctx.fill(); };
  const showK = Math.max(PP, 0.02), th = state.lazy ? 100 : state.th;
  area(muN(), PN, 'rgba(31,122,209,.25)', 0, th); area(muN(), PN, 'rgba(208,64,43,.45)', th, 100); area(muP(), showK, 'rgba(226,112,58,.3)', 0, th); area(muP(), showK, 'rgba(35,136,91,.55)', th, 100);
  ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(c.X(th), c.y0); ctx.lineTo(c.X(th), c.y1); ctx.stroke(); ctx.lineWidth = 1;
  ctx.font = `12px ${FONT}`; ctx.fillStyle = COLORS.ink; ctx.textAlign = 'left'; ctx.fillText(`← ${s.neg}（青）`, c.x0 + 6, c.y1 + 12); ctx.textAlign = 'right'; ctx.fillText(`${s.pos}（橙・緑）→`, c.x1 - 6, c.y1 + 12);
}
const redraw = redrawer(draw);
function update() {
  const s = SC[state.sc], m = mat(), hidden = lesson.answer !== 'show', r = (v) => Math.round(v).toLocaleString('ja-JP');
  $('thR').value = state.th; $('thV').textContent = state.th; $('prR').value = state.pr; $('prV').textContent = `${state.pr}%`; $('sepR').value = state.sep; $('sepV').textContent = state.sep;
  $('mx').innerHTML = `<tr><th></th><th>AI：はい</th><th>AI：いいえ</th></tr><tr><th>本当は ${s.pos}</th><td class="good">${r(m.tp)}<div class="note">正しく検出</div></td><td class="bad">${r(m.fn)}<div class="note">見のがし</div></td></tr><tr><th>本当は ${s.neg}</th><td class="bad">${r(m.fp)}<div class="note">空ぶり</div></td><td class="good">${r(m.tn)}<div class="note">正しく判定</div></td></tr>`;
  const n = m.tp + m.tn + m.fp + m.fn, acc = (m.tp + m.tn) / n, pre = m.tp + m.fp ? m.tp / (m.tp + m.fp) : 0, rec = m.tp + m.fn ? m.tp / (m.tp + m.fn) : 0, f1 = pre + rec ? (2 * pre * rec) / (pre + rec) : 0, pc = (v) => `${(v * 100).toFixed(1)}%`;
  hideable($('acc'), pc(acc), hidden); hideable($('pre'), pc(pre), hidden); hideable($('rec'), pc(rec), hidden); hideable($('f1'), f1.toFixed(3), hidden);
  $('calc').innerHTML = `正解率 ＝ (${r(m.tp)} ＋ ${r(m.tn)}) ÷ ${r(n)}　　適合率 ＝ ${r(m.tp)} ÷ (${r(m.tp)} ＋ ${r(m.fp)})　　再現率 ＝ ${r(m.tp)} ÷ (${r(m.tp)} ＋ ${r(m.fn)})`;
  $('advice').innerHTML = state.lazy ? `<span class="pill warn">全部「いいえ」</span> 正解率は ${pc(acc)} なのに、再現率は 0%！ 1 つも見つけていない。` : `<b>${s.name}</b>：${s.adv}`;
  $('lazyBtn').setAttribute('aria-pressed', String(state.lazy));
  const q = MAILS[state.mi % MAILS.length]; $('mail').textContent = q[0];
  const y = state.my, tot = y.tp + y.fp + y.fn + y.tn; $('myScore').textContent = tot ? `正解 ${y.tp + y.tn}/${tot}　適合率 ${y.tp + y.fp ? Math.round((y.tp / (y.tp + y.fp)) * 100) : 0}%　再現率 ${y.tp + y.fn ? Math.round((y.tp / (y.tp + y.fn)) * 100) : 0}%` : 'まだ判定していません';
  redraw();
}
const judge = (yes) => { const q = MAILS[state.mi % MAILS.length], y = state.my; if (q[1] && yes) y.tp++; else if (q[1]) y.fn++; else if (yes) y.fp++; else y.tn++; state.mi++; update(); };
$('mailY').addEventListener('click', () => judge(true)); $('mailN').addEventListener('click', () => judge(false));
$('lazyBtn').addEventListener('click', () => { state.lazy = !state.lazy; update(); });
const applySc = (k) => { state.sc = k; state.pr = SC[k].pr; state.sep = SC[k].sep; state.th = SC[k].th; state.lazy = false; };
const setSc = seg('scSeg', (v) => { applySc(v); update(); });
for (const [k, r] of [['th', 'thR'], ['pr', 'prR'], ['sep', 'sepR']]) range(r, (v) => { state[k] = v; state.lazy = false; update(); });
cv.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(), L = 12, R = 14; state.th = Math.max(0, Math.min(100, Math.round(((e.clientX - r.left - L) / (r.width - L - R)) * 100))); state.lazy = false; update(); });
new ResizeObserver(redraw).observe(cv);
update();
window.Steps.init('confusion-matrix', (v, { entered }) => {
  if (entered) { if (v.sc) { applySc(v.sc); setSc(v.sc); } for (const k of ['th', 'pr', 'sep']) if (num(v[k]) !== null) state[k] = num(v[k]); state.lazy = !!v.lazy; }
  lesson.answer = v.answer;
  update();
});
