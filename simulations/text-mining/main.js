'use strict';

/*
 * テキストマイニング（情報Ⅰ (4)）。Intl.Segmenter で語に分け、出現回数と同じ文での共起を数える。すべて画面の中で計算する。
 * 例の文章はこの教材のために書いたもの。
 */
const { $, canvas, seg, range, num, esc } = window.Kit;
const { hideable, redrawer, COLORS, FONT } = window.Plot;
const EX = {
  a: 'プログラミングの授業が楽しかった。自分で書いたプログラムが動くとうれしい。データの分析の授業はグラフを作るのが楽しかった。暗号の授業は難しかったがおもしろかった。プログラムのエラーを直すのは大変だった。友だちと協力してプログラムを直した。データの授業でアンケートの結果を分析した。情報の授業は難しいけれど役に立つと思う。パソコンの使い方がわかるようになった。',
  b: 'バスケットボールの試合が楽しかった。チームで協力するとうれしい。パスの練習が大変だった。シュートが入ったときがうれしかった。持久走は大変だったが、体力がついた。友だちと協力して作戦を考えた。体育の授業は体を動かすので楽しい。試合に負けてくやしかった。準備運動の大切さがわかった。練習で体力がついた。',
  c: '桜町は山と川にかこまれた町です。春には川ぞいの桜が満開になり、町の人が集まります。夏には川で花火大会があります。秋には山の紅葉を見に観光客が来ます。冬には山に雪がふり、スキー場がにぎわいます。町の名物は川魚の料理です。町の人は山と川を大切にしています。観光客のために、駅から川までのバスがあります。',
};
const state = { text: EX.a, view: 'cloud', stopH: true, min: 1, top: 30, stops: new Set(), hits: [] };
const lesson = { answer: 'show' };
const cv = $('cv');
const seger = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('ja', { granularity: 'word' }) : null;
const words = (s) => (seger ? [...seger.segment(s)].filter((x) => x.isWordLike).map((x) => x.segment) : s.split(/[\s、。]+/).filter(Boolean));
const hira = /^[぀-ゟ]+$/;
function analyze() {
  const sents = state.text.split(/[。！？\n.!?]+/).filter((s) => s.trim());
  const count = new Map(), co = new Map(); let total = 0;
  const keep = (w) => !(state.stopH && hira.test(w)) && !state.stops.has(w) && w.length >= 1 && !/^[0-9]+$/.test(w);
  for (const s of sents) { const list = words(s), ks = new Set(); for (const w of list) { total++; if (keep(w)) { count.set(w, (count.get(w) || 0) + 1); ks.add(w); } } const arr = [...ks]; for (let i = 0; i < arr.length; i++) for (let j = i + 1; j < arr.length; j++) { const key = arr[i] < arr[j] ? `${arr[i]}\u0000${arr[j]}` : `${arr[j]}\u0000${arr[i]}`; co.set(key, (co.get(key) || 0) + 1); } }
  const top = [...count.entries()].filter(([, c]) => c >= state.min).sort((a, b) => b[1] - a[1]).slice(0, state.top);
  return { top, co, total, voc: count.size, sents: sents.length };
}
const PAL = [COLORS.main, COLORS.warm, COLORS.second, COLORS.third, '#c58a00', '#3aa6a6', '#b4471a'];
function draw() {
  const { ctx, W, H } = canvas(cv), a = analyze(), hidden = lesson.answer !== 'show'; state.hits = [];
  if (!a.top.length) { ctx.fillStyle = COLORS.soft; ctx.font = `14px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('語がありません', W / 2, H / 2); return; }
  if (hidden) { ctx.fillStyle = COLORS.soft; ctx.font = `700 16px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('いちばん多い語は？ 予想してから開こう', W / 2, H / 2); return; }
  const mx = a.top[0][1], mn = a.top[a.top.length - 1][1];
  if (state.view === 'bar') {
    const list = a.top.slice(0, 20), rh = (H - 6) / list.length; ctx.textBaseline = 'middle'; ctx.font = `12px ${FONT}`;
    list.forEach(([w, c], i) => { const y = 3 + i * rh, bw = ((W - 150) * c) / mx; ctx.fillStyle = COLORS.ink; ctx.textAlign = 'right'; ctx.fillText(w, 100, y + rh / 2); ctx.fillStyle = COLORS.main; ctx.fillRect(106, y + 2, bw, rh - 4); ctx.fillStyle = COLORS.ink; ctx.textAlign = 'left'; ctx.fillText(c, 110 + bw, y + rh / 2); state.hits.push({ w, x: 0, y, W, H: rh }); });
    return;
  }
  if (state.view === 'net') {
    const list = a.top.slice(0, 22), n = list.length, pos = list.map((_, i) => { const t = (i / n) * 6.283 - 1.57, r = 0.4 + 0.05 * (i % 2); return [W / 2 + Math.cos(t) * r * W * 0.95, H / 2 + Math.sin(t) * r * H * 0.95]; }), idx = new Map(list.map(([w], i) => [w, i]));
    let mxC = 1; a.co.forEach((v, k) => { const [p, q] = k.split('\u0000'); if (idx.has(p) && idx.has(q)) mxC = Math.max(mxC, v); });
    a.co.forEach((v, k) => { const [p, q] = k.split('\u0000'); if (!idx.has(p) || !idx.has(q) || (v < 2 && mxC >= 2)) return; const A = pos[idx.get(p)], B = pos[idx.get(q)]; ctx.strokeStyle = 'rgba(31,122,209,.45)'; ctx.lineWidth = 0.6 + (v / mxC) * 4; ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke(); });
    ctx.lineWidth = 1;
    list.forEach(([w, c], i) => { const [x, y] = pos[i], s = 11 + (c / mx) * 10; ctx.font = `700 ${s}px ${FONT}`; const tw = ctx.measureText(w).width; ctx.fillStyle = '#fff'; ctx.fillRect(x - tw / 2 - 3, y - s / 2 - 2, tw + 6, s + 4); ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(w, x, y); state.hits.push({ w, x: x - tw / 2, y: y - s / 2, W: tw, H: s }); });
    return;
  }
  // ワードクラウド：大きい語から、うずまき状にあいている所へ置く
  const placed = []; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  a.top.forEach(([w, c], i) => {
    const s = mx === mn ? 22 : 13 + ((c - mn) / (mx - mn)) * Math.min(52, H * 0.16); ctx.font = `700 ${s}px ${FONT}`; const tw = ctx.measureText(w).width, th = s * 1.1;
    for (let t = 0; t < 900; t++) { const ang = t * 0.35, r = t * 0.55, x = W / 2 + Math.cos(ang) * r * 1.6 - tw / 2, y = H / 2 + Math.sin(ang) * r - th / 2; if (x < 2 || y < 2 || x + tw > W - 2 || y + th > H - 2) continue; if (placed.every((p) => x + tw < p.x || p.x + p.W < x || y + th < p.y || p.y + p.H < y)) { ctx.fillStyle = PAL[i % PAL.length]; ctx.fillText(w, x, y); const box = { w, x, y, W: tw, H: th }; placed.push(box); state.hits.push(box); break; } }
  });
}
const redraw = redrawer(draw);
function update() {
  const a = analyze(), hidden = lesson.answer !== 'show';
  if (document.activeElement !== $('src')) $('src').value = state.text;
  $('tok').textContent = a.total; $('voc').textContent = a.voc; $('sent').textContent = a.sents;
  $('stopChk').checked = state.stopH; $('minR').value = state.min; $('minV').textContent = `${state.min} 回`; $('topR').value = state.top; $('topV').textContent = `${state.top} 語`;
  const st = $('stops'); st.innerHTML = state.stops.size ? '' : '<span class="note">図の語を押すとここに入る</span>';
  [...state.stops].forEach((w) => { const b = document.createElement('button'); b.className = 'btn'; b.style.padding = '2px 8px'; b.textContent = `${w} ×`; b.addEventListener('click', () => { state.stops.delete(w); update(); }); st.append(b); });
  $('top').innerHTML = `よく出る語：<b id="topW"></b>`;
  hideable($('topW'), a.top.slice(0, 5).map(([w, c]) => `${esc(w)}(${c})`).join('、') || '—', hidden);
  redraw();
}
const setView = seg('viewSeg', (v) => { state.view = v; redraw(); });
$('exSel').addEventListener('change', (e) => { state.text = EX[e.target.value]; state.stops.clear(); update(); });
$('src').addEventListener('input', (e) => { state.text = e.target.value.slice(0, 50000); update(); });
$('stopChk').addEventListener('change', (e) => { state.stopH = e.target.checked; update(); });
range('minR', (v) => { state.min = Math.round(v); update(); });
range('topR', (v) => { state.top = Math.round(v); update(); });
cv.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, h = state.hits.find((b) => x >= b.x && x <= b.x + b.W && y >= b.y && y <= b.y + b.H); if (h) { state.stops.add(h.w); update(); } });
new ResizeObserver(redraw).observe(cv);
update();
window.Steps.init('text-mining', (v, { entered }) => {
  if (entered) {
    if (v.ex && EX[v.ex]) { state.text = EX[v.ex]; $('exSel').value = v.ex; state.stops.clear(); }
    if (v.view) { state.view = v.view; setView(v.view); }
    state.stopH = v.stop !== 'off';
  }
  lesson.answer = v.answer;
  update();
});
