'use strict';

/*
 * おすすめ表示とフィルターバブル（情報Ⅰ (1)）
 * 話題ごとの重みを持ち、重み^k の割合で記事を選ぶ。読むとその話題の重みがふえ、読まれなかった話題は少し減る。
 * ランダム割合 ε の記事は重みに関係なく選ぶ。
 */
const { $, canvas, rng, range, chart, num, esc } = window.Kit;
const { hideable, redrawer, COLORS } = window.Plot;
const TOPICS = [
  { name: 'スポーツ', color: '#1f7ad1', items: ['県大会で 2 年生エースが完封', '100m の日本記録まであと 0.05 秒', 'マラソンの給水の工夫', '部活の練習は長いほどよい？', 'サッカーの新しい戦術を図解', '車いすテニスの魅力'] },
  { name: '音楽', color: '#e2703a', items: ['ヒット曲に共通のコード進行', '吹奏楽部の定期演奏会レポート', '音楽配信の収入のしくみ', '合唱コンクールで勝つ指揮', 'ボカロ曲の作り方入門', 'ライブの音響の裏側'] },
  { name: '科学', color: '#23885b', items: ['深海で新種のイカを発見', '小惑星のかけらが語ること', 'なぜ猫は液体のように入る？', 'リチウムイオン電池の次は？', 'AI が見つけた新しい薬', 'オーロラはなぜ光る'] },
  { name: '社会', color: '#8a4fd1', items: ['18 歳の投票率はどう変わった', '町の図書館が閉まる理由', '外国から来た高校生の 1 日', 'バスの路線がなくなる地域', '働き方はどう変わるか', '給食費の無償化を考える'] },
  { name: '料理', color: '#c58a00', items: ['10 分で作れるお弁当', '冷凍ご飯をおいしく戻す科学', 'だしのうまみを比べた', '世界の朝ごはん図鑑', '残りものカレーの工夫', 'パンがふくらむしくみ'] },
];
const state = { e: 10, k: 2, w: [1, 1, 1, 1, 1], read: 0, hist: [], feed: [], seed: 5 };
const lesson = { answer: 'show' };
let R = rng(state.seed);
const cv = $('cv');
const probs = () => { const pow = state.w.map((x) => x ** state.k), s = pow.reduce((a, b) => a + b, 0), e = state.e / 100; return pow.map((x) => (1 - e) * (x / s) + e / TOPICS.length); };
const pickTopic = (p) => { let u = R(); for (let i = 0; i < p.length; i++) { u -= p[i]; if (u <= 0) return i; } return p.length - 1; };
function makeFeed() { const p = probs(); const used = new Set(); state.feed = Array.from({ length: 6 }, () => { const t = pickTopic(p); let title = R.pick(TOPICS[t].items); for (let k = 0; k < 8 && used.has(title); k++) title = R.pick(TOPICS[t].items); used.add(title); return { t, title }; }); }
function record() { state.hist.push(probs()); }
function read(t) { state.w = state.w.map((x, i) => (i === t ? x + 1 : Math.max(0.2, x * 0.97))); state.read++; record(); makeFeed(); update(); }
function reset() { state.w = [1, 1, 1, 1, 1]; state.read = 0; R = rng(state.seed); state.hist = []; record(); makeFeed(); update(); }
const effective = (p) => Math.exp(-p.reduce((s, x) => s + (x > 0 ? x * Math.log(x) : 0), 0));
function draw() {
  const { ctx, W, H } = canvas(cv), hist = state.hist, hidden = lesson.answer !== 'show', n = Math.max(20, hist.length - 1);
  const c = chart(ctx, { x: 0, y: 0, w: W, h: H }, { x: [0, n], y: [0, 100], xLabel: '読んだ記事の数', yLabel: 'おすすめの割合（%）', padL: 36, series: [] });
  if (hidden) return;
  // 積み上げの面
  for (let t = TOPICS.length - 1; t >= 0; t--) {
    ctx.beginPath(); ctx.moveTo(c.X(0), c.Y(0));
    hist.forEach((p, i) => { let s = 0; for (let j = 0; j <= t; j++) s += p[j]; ctx.lineTo(c.X(i), c.Y(s * 100)); });
    ctx.lineTo(c.X(hist.length - 1), c.Y(0)); ctx.closePath();
    ctx.fillStyle = TOPICS[t].color; ctx.globalAlpha = 0.9; ctx.fill(); ctx.globalAlpha = 1;
  }
}
const redraw = redrawer(draw);
function update() {
  $('eR').value = state.e; $('eV').textContent = `${Math.round(state.e)}%`;
  $('kR').value = state.k; $('kV').textContent = state.k.toFixed(1);
  const f = $('feed'); f.innerHTML = '';
  state.feed.forEach((a) => { const b = document.createElement('button'); b.className = 'btn'; b.style.cssText = `display:block;text-align:left;border-left:6px solid ${TOPICS[a.t].color};min-height:4.2em;background:#fff`; b.innerHTML = `<span class="note">${TOPICS[a.t].name}</span><br>${esc(a.title)}`; b.addEventListener('click', () => read(a.t)); f.append(b); });
  $('roundPill').textContent = `読んだ記事 ${state.read} 本`;
  const p = probs(), hidden = lesson.answer !== 'show';
  hideable($('div'), `${effective(p).toFixed(2)} / 5`, hidden);
  const mx = p.indexOf(Math.max(...p));
  hideable($('top'), `${TOPICS[mx].name} ${Math.round(p[mx] * 100)}%`, hidden);
  $('weights').innerHTML = TOPICS.map((t, i) => `<span style="color:${t.color};font-weight:700">${t.name}</span> ${hidden ? '？' : `${Math.round(p[i] * 100)}%`}`).join('　');
  $('legend').innerHTML = TOPICS.map((t) => `<span><i style="border-color:${t.color}"></i>${t.name}</span>`).join('');
  redraw();
}
$('autoBtn').addEventListener('click', () => { reset(); const like = [0.3, 0.2, 0.2, 0.15, 0.15]; for (let i = 0; i < 30; i++) { const score = state.feed.map((a) => like[a.t] * (0.5 + R())); const best = state.feed[score.indexOf(Math.max(...score))]; state.w = state.w.map((x, j) => (j === best.t ? x + 1 : Math.max(0.2, x * 0.97))); state.read++; record(); makeFeed(); } update(); });
$('resetBtn').addEventListener('click', reset);
range('eR', (v) => { state.e = v; state.hist[state.hist.length - 1] = probs(); makeFeed(); update(); });
range('kR', (v) => { state.k = v; state.hist[state.hist.length - 1] = probs(); makeFeed(); update(); });
new ResizeObserver(redraw).observe(cv);
reset();
window.Steps.init('filter-bubble', (v, { entered }) => {
  if (entered) {
    if (num(v.e) !== null) state.e = num(v.e);
    if (num(v.k) !== null) state.k = num(v.k);
    if (num(v.seed) !== null) state.seed = num(v.seed);
    if (v.reset) reset();
  }
  lesson.answer = v.answer;
  update();
});
