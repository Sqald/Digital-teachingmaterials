'use strict';

/*
 * 芳香族化合物の反応（化学 (4) 芳香族化合物）
 * 化合物（ノード）と反応（矢印）の流れ図。位置は 0〜1 の割合で手でならべた。
 */

const { hideable, COLORS, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const N = {
  bz: ['ベンゼン', 'C₆H₆', 0.42, 0.42, '無色の液体。置換反応をしやすい。'],
  nb: ['ニトロベンゼン', 'C₆H₅NO₂', 0.42, 0.1, '淡黄色の油状の液体。水より重い。'],
  an: ['アニリン', 'C₆H₅NH₂', 0.66, 0.1, '弱い塩基。さらし粉で赤紫色。'],
  dz: ['塩化ベンゼンジアゾニウム', 'C₆H₅N₂Cl', 0.87, 0.1, '5℃ 以下でないと分解して N₂ が出る。'],
  az: ['p-ヒドロキシアゾベンゼン', 'C₆H₅N＝NC₆H₄OH', 0.87, 0.36, '橙赤色のアゾ染料（カップリング）。'],
  cl: ['クロロベンゼン', 'C₆H₅Cl', 0.15, 0.1, '無色の液体。'],
  sa: ['ベンゼンスルホン酸', 'C₆H₅SO₃H', 0.15, 0.42, '強い酸。水にとける。'],
  cu: ['クメン', 'C₆H₅CH(CH₃)₂', 0.15, 0.72, 'ベンゼンとプロペンからつくる。'],
  ph: ['フェノール', 'C₆H₅OH', 0.42, 0.72, '弱い酸。塩化鉄(Ⅲ) で紫色。'],
  sl: ['サリチル酸', 'C₆H₄(OH)COOH', 0.66, 0.72, 'カルボキシ基とヒドロキシ基をもつ。'],
  as: ['アセチルサリチル酸', '', 0.87, 0.62, '解熱鎮痛剤（アスピリン）。'],
  ms: ['サリチル酸メチル', '', 0.87, 0.86, '消炎鎮痛剤（湿布）。においがある。'],
  tl: ['トルエン', 'C₆H₅CH₃', 0.66, 0.33, 'ベンゼン環にメチル基がついたもの。'],
  ba: ['安息香酸', 'C₆H₅COOH', 0.66, 0.53, '白い結晶。弱い酸。'],
};
const E = [
  ['bz', 'nb', '濃硝酸 ＋ 濃硫酸（ニトロ化）'], ['nb', 'an', 'スズ ＋ 塩酸で還元 → NaOH 水溶液'], ['an', 'dz', '亜硝酸ナトリウム ＋ 塩酸、氷で冷やす（ジアゾ化）'], ['dz', 'az', 'ナトリウムフェノキシドと反応（カップリング）'],
  ['bz', 'cl', '塩素 ＋ 鉄（塩素化）'], ['bz', 'sa', '濃硫酸（スルホン化）'], ['sa', 'ph', 'NaOH で中和 → 固体の NaOH と高温で融解（アルカリ融解）→ 酸'],
  ['bz', 'cu', 'プロペン ＋ 触媒'], ['cu', 'ph', '酸素で酸化 → 硫酸で分解（クメン法、アセトンもできる）'], ['ph', 'sl', 'NaOH → CO₂（高温・高圧）→ 酸'],
  ['sl', 'as', '無水酢酸（アセチル化）'], ['sl', 'ms', 'メタノール ＋ 濃硫酸（エステル化）'], ['tl', 'ba', '過マンガン酸カリウムで酸化'],
];
const state = { open: new Set(['bz', 'tl']), sel: 'bz', selE: null };
const lesson = { answer: 'show', lock: false };
const cv = $('plane'), ctx = cv.getContext('2d');
let boxes = [], arrows = [];
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, bw = Math.min(140, W * 0.17), bh = 40; ctx.clearRect(0, 0, W, H); boxes = []; arrows = [];
  const P = (k) => [N[k][2] * W, N[k][3] * H + 20];
  E.forEach(([a, b, t], i) => { const [x1, y1] = P(a), [x2, y2] = P(b); const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L; const sx = x1 + ux * Math.min(bw / 2 / Math.abs(ux || 1e-9), bh / 2 / Math.abs(uy || 1e-9)), sy = y1 + uy * Math.min(bw / 2 / Math.abs(ux || 1e-9), bh / 2 / Math.abs(uy || 1e-9)); const ex = x2 - ux * Math.min(bw / 2 / Math.abs(ux || 1e-9), bh / 2 / Math.abs(uy || 1e-9)), ey = y2 - uy * Math.min(bw / 2 / Math.abs(ux || 1e-9), bh / 2 / Math.abs(uy || 1e-9)); const on = state.selE === i; ctx.strokeStyle = on ? COLORS.red : '#7a8a9a'; ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = on ? 3 : 2; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke(); ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex - ux * 10 - uy * 5, ey - uy * 10 + ux * 5); ctx.lineTo(ex - ux * 10 + uy * 5, ey - uy * 10 - ux * 5); ctx.closePath(); ctx.fill(); arrows.push([(sx + ex) / 2, (sy + ey) / 2, i]); ctx.beginPath(); ctx.arc((sx + ex) / 2, (sy + ey) / 2, 6, 0, 7); ctx.fill(); });
  Object.entries(N).forEach(([k, v]) => { const [x, y] = P(k), shown = !hidden || state.open.has(k), on = state.sel === k; ctx.fillStyle = on ? '#fff3e8' : '#fff'; ctx.strokeStyle = on ? COLORS.warm : '#5b6672'; ctx.lineWidth = on ? 3 : 1.5; ctx.beginPath(); ctx.roundRect(x - bw / 2, y - bh / 2, bw, bh, 8); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#1f2933'; ctx.textAlign = 'center'; ctx.font = `700 ${W < 600 ? 10 : 12}px ${Plot.FONT}`; ctx.fillText(shown ? v[0] : '？', x, y - (v[1] && shown ? 2 : -4)); if (shown && v[1]) { ctx.font = `${W < 600 ? 9 : 11}px ${Plot.FONT}`; ctx.fillStyle = '#5b6672'; ctx.fillText(v[1], x, y + 13); } boxes.push([x, y, bw, bh, k]); });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show';
  if (state.selE !== null) { const [a, b, t] = E[state.selE]; const sh = (k) => !hidden || state.open.has(k); $('calc').innerHTML = `反応：<b>${t}</b><br>${sh(a) ? N[a][0] : '？'} → <span></span>`; hideable($('calc').querySelector('span'), N[b][0], hidden && !state.open.has(b)); }
  else { const k = state.sel, v = N[k], sh = !hidden || state.open.has(k); $('calc').innerHTML = sh ? `<b>${v[0]}</b> ${v[1]}<br>${v[4] || ''}<br>つくり方：${E.filter((e) => e[1] === k).map((e) => `${!hidden || state.open.has(e[0]) ? N[e[0]][0] : '？'} から「${e[2]}」`).join('<br>') || '（出発物質）'}` : 'まだ開いていない化合物です。矢印を押して何ができるか考えよう。'; }
  redraw();
}
$('plane').addEventListener('click', (e) => {
  const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  const a = arrows.find(([ax, ay]) => Math.hypot(ax - x, ay - y) < 14); if (a) { state.selE = a[2]; const [from, to] = E[a[2]]; if (state.open.has(from) || lesson.answer === 'show') state.open.add(to); update(); return; }
  const b = boxes.find(([bx, by, bw, bh]) => Math.abs(x - bx) < bw / 2 && Math.abs(y - by) < bh / 2); if (b) { state.sel = b[4]; state.selE = null; update(); }
});
$('openAllBtn').addEventListener('click', () => { Object.keys(N).forEach((k) => state.open.add(k)); update(); });
$('closeAllBtn').addEventListener('click', () => { state.open = new Set(['bz', 'tl']); state.sel = 'bz'; state.selE = null; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('aromatic', (v, { entered }) => {
  if (entered) { state.open = new Set(['bz', 'tl']); state.sel = 'bz'; state.selE = null; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
