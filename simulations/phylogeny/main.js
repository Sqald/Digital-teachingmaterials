'use strict';

/*
 * 系統樹と分子進化（生物 (2) 生物の系統）
 * シトクロム c のアミノ酸のちがいの数（めやす、実際の値に近い）。UPGMA（平均距離法）で、いちばん近い 2 つをまとめていく。
 * 分岐の高さ ＝ まとめたときの距離 ÷ 2。年代 ＝ 高さ × (基準の年代 ÷ ヒトとウマの分岐の高さ)。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const NAMES = ['ヒト', 'アカゲザル', 'イヌ', 'ウマ', 'ニワトリ', 'マグロ', '酵母'];
const D0 = [
  [0, 1, 11, 12, 13, 21, 45], [1, 0, 10, 11, 12, 20, 45], [11, 10, 0, 6, 10, 18, 45], [12, 11, 6, 0, 11, 19, 46],
  [13, 12, 10, 11, 0, 17, 46], [21, 20, 18, 19, 17, 0, 47], [45, 45, 45, 46, 46, 47, 0],
];
const state = { step: 0, cal: 90 };
const lesson = { answer: 'show', lock: false };
function upgma() {
  let cl = NAMES.map((n, i) => ({ id: i, members: [i], h: 0, kids: null, name: n })), D = D0.map((r) => r.slice()), next = NAMES.length; const merges = [];
  let idx = cl.map((_, i) => i);
  while (cl.length > 1) {
    let best = [0, 1], bd = Infinity; for (let a = 0; a < cl.length; a++) for (let b = a + 1; b < cl.length; b++) if (D[a][b] < bd) { bd = D[a][b]; best = [a, b]; }
    const [a, b] = best, A = cl[a], B = cl[b], node = { id: next++, members: [...A.members, ...B.members], h: bd / 2, kids: [A, B], d: bd };
    merges.push({ a: A, b: B, node, d: bd });
    const row = cl.map((c, i) => (i === a || i === b ? 0 : (D[a][i] * A.members.length + D[b][i] * B.members.length) / (A.members.length + B.members.length)));
    const keep = cl.map((_, i) => i).filter((i) => i !== a && i !== b);
    const nd = keep.map((i) => keep.map((j) => D[i][j]));
    keep.forEach((i, k) => nd[k].push(row[i])); nd.push([...keep.map((i) => row[i]), 0]);
    cl = [...keep.map((i) => cl[i]), node]; D = nd; void idx;
  }
  return { merges, root: cl[0] };
}
const U = upgma();
const calH = U.merges.find((m) => m.node.members.includes(0) && m.node.members.includes(3) && !(m.a.members.includes(0) && m.a.members.includes(3)) && !(m.b.members.includes(0) && m.b.members.includes(3))).node.h;
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height; ctx.clearRect(0, 0, W, H);
  const order = U.root.members, yOf = {}; order.forEach((m, i) => { yOf[m] = 24 + (i * (H - 70)) / (order.length - 1); });
  const maxH = U.root.h, xL = 90, xR = W - 30, X = (h) => xL + (h / maxH) * (xR - xL);
  // 時間軸
  ctx.strokeStyle = '#c3cad2'; ctx.fillStyle = '#5b6672'; ctx.font = `10px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.beginPath(); ctx.moveTo(xL, H - 30); ctx.lineTo(xR, H - 30); ctx.stroke();
  for (let h = 0; h <= maxH; h += 5) { ctx.fillRect(X(h), H - 30, 1, 5); ctx.fillText(hidden ? `${h * 2}` : `${Math.round((h * state.cal) / calH)}`, X(h), H - 14); }
  ctx.fillText(hidden ? 'ちがいの数' : '百万年前（基準から見つもり）', (xL + xR) / 2, H - 2);
  NAMES.forEach((n, i) => { ctx.fillStyle = '#1f2933'; ctx.font = `700 13px ${Plot.FONT}`; ctx.textAlign = 'right'; ctx.fillText(n, xL - 8, yOf[i] + 4); });
  const yNode = (c) => (c.kids ? (yNode(c.kids[0]) + yNode(c.kids[1])) / 2 : yOf[c.id]);
  U.merges.slice(0, state.step).forEach((m, k) => { const y1 = yNode(m.a), y2 = yNode(m.b), x = X(m.node.h); ctx.strokeStyle = k === state.step - 1 ? COLORS.red : '#1f7ad1'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(X(m.a.h), y1); ctx.lineTo(x, y1); ctx.lineTo(x, y2); ctx.lineTo(X(m.b.h), y2); ctx.stroke(); });
  U.merges.slice(state.step).forEach(() => {});
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', m = U.merges[state.step - 1];
  $('nextBtn').disabled = state.step >= U.merges.length; $('cR').value = state.cal; $('cV').textContent = `${state.cal} 百万年前`; $('cR').disabled = lesson.lock;
  const hits = m ? [m.a.members, m.b.members] : null;
  $('tblBox').innerHTML = `<table class="tbl"><tr><th></th>${NAMES.map((n) => `<th>${n}</th>`).join('')}</tr>${NAMES.map((n, i) => `<tr><th>${n}</th>${NAMES.map((_, j) => `<td class="${hits && ((hits[0].includes(i) && hits[1].includes(j)) || (hits[1].includes(i) && hits[0].includes(j))) ? 'hit' : ''}">${i === j ? '－' : D0[i][j]}</td>`).join('')}</tr>`).join('')}</table>`;
  const rate = calH / state.cal; // ちがいの数/2 あたり
  $('calc').innerHTML = `${state.step} 回まとめた${m ? `：${m.a.members.map((i) => NAMES[i]).join('・')} と ${m.b.members.map((i) => NAMES[i]).join('・')}（平均のちがい ${fmt(m.d, 1)}）` : ''}<br>分子時計：アミノ酸 1 つがかわるのに約 <b></b><br>ヒトと酵母が分かれた時期：<span></span>`;
  hideable($('calc').querySelector('b'), `${fmt(state.cal / (calH * 2), 1)} 百万年（ヒトとウマ ${state.cal} 百万年前から）`, hidden);
  hideable($('calc').querySelector('span'), `約 ${Math.round(U.root.h / rate)} 百万年前（実際は 10 億年以上前。ちがいが多いと同じ場所が何度もかわり、数が少なく見える）`, hidden);
  redraw();
}
$('nextBtn').addEventListener('click', () => { state.step = Math.min(U.merges.length, state.step + 1); update(); });
$('resetBtn').addEventListener('click', () => { state.step = 0; update(); });
$('cR').addEventListener('input', (e) => { state.cal = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('phylogeny', (v, { entered }) => {
  if (entered) { const s = Number(v.step); state.step = v.step !== null && v.step !== '' && v.step !== undefined && Number.isFinite(s) ? Math.max(0, Math.min(U.merges.length, Math.round(s))) : 0; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
