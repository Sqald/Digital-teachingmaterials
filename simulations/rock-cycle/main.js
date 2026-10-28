'use strict';

/*
 * 岩石の循環（地学基礎 (1) 岩石）
 * 5 つの状態と矢印（はたらき）。「粒の旅」は、いまの状態から出る矢印を無作為に選んで進む。
 */

const { hideable, COLORS, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const N = { magma: ['マグマ', 0.5, 0.86, '#e2703a'], igneous: ['火成岩', 0.15, 0.5, '#c86a3a'], sediment: ['堆積物（れき・砂・泥）', 0.5, 0.12, '#d8c070'], sedimentary: ['堆積岩', 0.85, 0.5, '#b89a70'], meta: ['変成岩', 0.62, 0.55, '#7a8a9a'] };
const E = [
  ['magma', 'igneous', '冷え固まる', '地表や地下でマグマが冷えて固まる。急に冷えると火山岩（玄武岩・安山岩など）、ゆっくりだと深成岩（花こう岩・はんれい岩など）'],
  ['igneous', 'sediment', '風化・侵食・運搬', '地表に出た岩石が、温度変化や水・生物のはたらきでくずれ、川などで運ばれる'],
  ['sedimentary', 'sediment', '風化・侵食・運搬', '隆起して地表に出た堆積岩もくずれて運ばれる'],
  ['meta', 'sediment', '風化・侵食・運搬', '隆起して地表に出た変成岩もくずれて運ばれる'],
  ['sediment', 'sedimentary', '堆積・続成作用', '海や湖の底に積もり、上の重みで押し固められ、すき間に物質がしみこんで固まる（れき岩・砂岩・泥岩・石灰岩など）'],
  ['sedimentary', 'meta', '変成作用（熱・圧力）', '地下深くで高い圧力や熱を受け、とけずに鉱物や組織が変わる（ホルンフェルス・結晶片岩・大理石など）'],
  ['igneous', 'meta', '変成作用（熱・圧力）', '火成岩も地下深くで熱や圧力を受けると変成岩になる'],
  ['meta', 'magma', 'とける', '地下深くでさらに熱くなるととけてマグマになる'],
  ['sedimentary', 'magma', 'とける', 'プレートとともに地下深くにしずみこみ、とける'],
];
const state = { sel: null, at: 'magma', trip: [] };
const lesson = { answer: 'show', lock: false };
const cv = $('plane'), ctx = cv.getContext('2d');
let dots = [];
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, P = (k) => [N[k][1] * W, N[k][2] * H], bw = Math.min(150, W * 0.26), bh = 42; ctx.clearRect(0, 0, W, H); dots = [];
  E.forEach(([a, b, n], i) => { const [x1, y1] = P(a), [x2, y2] = P(b), bend = 0.12 * (i % 2 ? 1 : -1), mx = (x1 + x2) / 2 - (y2 - y1) * bend, my = (y1 + y2) / 2 + (x2 - x1) * bend, on = state.sel === i || (state.trip.length && state.trip[state.trip.length - 1].e === i);
    ctx.strokeStyle = on ? COLORS.red : '#7a8a9a'; ctx.lineWidth = on ? 3 : 1.8; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(mx, my, x2, y2); ctx.stroke();
    const t = 0.62, ax = (1 - t) ** 2 * x1 + 2 * (1 - t) * t * mx + t * t * x2, ay = (1 - t) ** 2 * y1 + 2 * (1 - t) * t * my + t * t * y2, tx = 2 * (1 - t) * (mx - x1) + 2 * t * (x2 - mx), ty = 2 * (1 - t) * (my - y1) + 2 * t * (y2 - my), an = Math.atan2(ty, tx);
    ctx.fillStyle = ctx.strokeStyle; ctx.beginPath(); ctx.moveTo(ax + 9 * Math.cos(an), ay + 9 * Math.sin(an)); ctx.lineTo(ax + 9 * Math.cos(an + 2.5), ay + 9 * Math.sin(an + 2.5)); ctx.lineTo(ax + 9 * Math.cos(an - 2.5), ay + 9 * Math.sin(an - 2.5)); ctx.closePath(); ctx.fill();
    const lx = 0.25 * x1 + 0.5 * mx + 0.25 * x2, ly = 0.25 * y1 + 0.5 * my + 0.25 * y2; ctx.beginPath(); ctx.arc(lx, ly, 7, 0, 7); ctx.fill(); dots.push([lx, ly, i]);
    if (!hidden) { ctx.font = `10px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.strokeText(n, lx, ly - 10); ctx.fillStyle = '#1f2933'; ctx.fillText(n, lx, ly - 10); } });
  Object.entries(N).forEach(([k, [n, , , col]]) => { const [x, y] = P(k); ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x - bw / 2, y - bh / 2, bw, bh, 10); ctx.fill(); ctx.strokeStyle = state.at === k && state.trip.length ? COLORS.red : '#fff'; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.font = `700 ${W < 600 ? 11 : 13}px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(n, x, y + 5); });
  if (state.trip.length) { const [x, y] = P(state.at); ctx.fillStyle = '#1f2933'; ctx.beginPath(); ctx.arc(x + bw / 2 - 8, y - bh / 2 + 8, 6, 0, 7); ctx.fill(); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show';
  if (state.sel !== null) { const [a, b, n, d] = E[state.sel]; $('calc').innerHTML = `${N[a][0]} → <b></b><br>はたらき：<span></span>`; hideable($('calc').querySelector('b'), N[b][0], hidden); hideable($('calc').querySelector('span'), `${n}：${d}`, hidden); }
  else $('calc').textContent = '矢印の点を押してください。';
  $('trip').innerHTML = state.trip.length ? `粒の旅：${['マグマ', ...state.trip.map((t) => `（${E[t.e][2]}）→ ${N[t.to][0]}`)].join(' ')}` : '粒の旅：マグマから出発';
  redraw();
}
$('tripBtn').addEventListener('click', () => { const out = E.map((e, i) => [e, i]).filter(([e]) => e[0] === state.at); const [e, i] = out[Math.floor(Math.random() * out.length)]; state.trip.push({ e: i, to: e[1] }); state.at = e[1]; if (state.trip.length > 8) state.trip.shift(); update(); });
$('resetBtn').addEventListener('click', () => { state.trip = []; state.at = 'magma'; state.sel = null; update(); });
cv.addEventListener('click', (e) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, d = dots.find(([dx, dy]) => Math.hypot(dx - x, dy - y) < 14); if (d) { state.sel = d[2]; update(); } });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('rock-cycle', (v, { entered }) => {
  if (entered) { state.sel = null; state.trip = []; state.at = 'magma'; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
