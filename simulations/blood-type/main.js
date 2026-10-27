'use strict';

/*
 * 血液型の遺伝（生物 (2) 遺伝）
 * 父・母の遺伝子型から、2 × 2 のかけ合わせの表で子の遺伝子型を求める。「子を 1 人」は表のマスから 1 つを等しい確率で選ぶ。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const GT = ['AA', 'AO', 'BB', 'BO', 'AB', 'OO'];
const PH = { A: '#d0402b', B: '#1f7ad1', AB: '#9a4ab0', O: '#2f9a4a' };
const pheno = (g) => { const s = g.split('').sort().join(''); if (s === 'AB') return 'AB'; if (s.includes('A')) return 'A'; if (s.includes('B')) return 'B'; return 'O'; };
const label = (g) => `${g}（${pheno(g)} 型）`;
const state = { f: 'AO', m: 'BO', kids: { A: 0, B: 0, AB: 0, O: 0 }, n: 0 };
const lesson = { answer: 'show', lock: false };
$('fSel').innerHTML = $('mSel').innerHTML = GT.map((g) => `<option value="${g}">${label(g)}</option>`).join('');
const cells = () => { const out = []; for (const a of state.f) for (const b of state.m) out.push([a, b, [a, b].sort().join('').replace('OA', 'AO').replace('OB', 'BO')]); return out; };
const theory = () => { const t = { A: 0, B: 0, AB: 0, O: 0 }; cells().forEach(([, , g]) => { t[pheno(g)] += 0.25; }); return t; };
const gc = $('grid'), gctx = gc.getContext('2d'), bc = $('bars'), bctx = bc.getContext('2d');
const fit = (cv, ctx) => { const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); return [r.width, r.height]; };
function draw() {
  const hidden = lesson.answer !== 'show';
  let [W, H] = fit(gc, gctx); gctx.clearRect(0, 0, W, H);
  const s = Math.min(W, H) / 3.2, x0 = (W - 3 * s) / 2, y0 = (H - 3 * s) / 2;
  gctx.font = `700 16px ${Plot.FONT}`; gctx.textAlign = 'center'; gctx.textBaseline = 'middle';
  gctx.fillStyle = '#5b6672'; gctx.fillText('父＼母', x0 + s / 2, y0 + s / 2);
  for (let i = 0; i < 2; i++) { gctx.fillStyle = '#e9eef5'; gctx.fillRect(x0 + (i + 1) * s, y0, s, s); gctx.fillRect(x0, y0 + (i + 1) * s, s, s); gctx.fillStyle = '#1f2933'; gctx.fillText(state.m[i], x0 + (i + 1.5) * s, y0 + s / 2); gctx.fillText(state.f[i], x0 + s / 2, y0 + (i + 1.5) * s); }
  cells().forEach(([a, b, g], k) => { const i = Math.floor(k / 2), j = k % 2, x = x0 + (j + 1) * s, y = y0 + (i + 1) * s; gctx.fillStyle = hidden ? '#fff' : PH[pheno(g)] + '22'; gctx.fillRect(x, y, s, s); gctx.fillStyle = '#1f2933'; gctx.fillText(hidden ? '？' : g, x + s / 2, y + s / 2 - 8); if (!hidden) { gctx.font = `12px ${Plot.FONT}`; gctx.fillStyle = PH[pheno(g)]; gctx.fillText(`${pheno(g)} 型`, x + s / 2, y + s / 2 + 14); gctx.font = `700 16px ${Plot.FONT}`; } });
  gctx.strokeStyle = '#9aa5b1'; gctx.lineWidth = 1.5; for (let i = 0; i <= 3; i++) { gctx.beginPath(); gctx.moveTo(x0, y0 + i * s); gctx.lineTo(x0 + 3 * s, y0 + i * s); gctx.stroke(); gctx.beginPath(); gctx.moveTo(x0 + i * s, y0); gctx.lineTo(x0 + i * s, y0 + 3 * s); gctx.stroke(); }
  gctx.textBaseline = 'alphabetic';
  [W, H] = fit(bc, bctx); bctx.clearRect(0, 0, W, H);
  const T = theory(), keys = ['A', 'B', 'AB', 'O'], base = H - 30, top = 20, bw = W / 4 * 0.5;
  bctx.strokeStyle = '#e1e5ea'; bctx.fillStyle = '#5b6672'; bctx.font = `10px ${Plot.FONT}`; bctx.textAlign = 'right'; for (let p = 0; p <= 1; p += 0.25) { const y = base - (base - top) * p; bctx.beginPath(); bctx.moveTo(30, y); bctx.lineTo(W, y); bctx.stroke(); bctx.fillText(`${p * 100}%`, 28, y + 3); }
  keys.forEach((k, i) => { const x = 30 + ((W - 30) / 4) * (i + 0.5); if (!hidden) { bctx.fillStyle = PH[k]; bctx.globalAlpha = 0.75; bctx.fillRect(x - bw / 2, base - (base - top) * T[k], bw, (base - top) * T[k]); bctx.globalAlpha = 1; } if (state.n) { const p = state.kids[k] / state.n; bctx.fillStyle = '#1f2933'; bctx.beginPath(); bctx.arc(x, base - (base - top) * p, 5, 0, 7); bctx.fill(); } bctx.fillStyle = '#1f2933'; bctx.font = `700 13px ${Plot.FONT}`; bctx.textAlign = 'center'; bctx.fillText(`${k} 型`, x, base + 18); });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', T = theory();
  $('fSel').value = state.f; $('mSel').value = state.m; $('fSel').disabled = $('mSel').disabled = lesson.lock;
  const ratio = ['A', 'B', 'AB', 'O'].filter((k) => T[k] > 0).map((k) => `${k} 型 ${T[k] * 4}`).join(' : ');
  $('calc').innerHTML = `父 ${label(state.f)} × 母 ${label(state.m)}<br>子の血液型の比：<b></b><br>生まれた子 ${state.n} 人：${['A', 'B', 'AB', 'O'].map((k) => `${k} ${state.kids[k]}`).join('、')}`;
  hideable($('calc').querySelector('b'), ratio, hidden);
  redraw();
}
function birth(k) { const cs = cells(); for (let i = 0; i < k; i++) { const c = cs[Math.floor(Math.random() * 4)]; state.kids[pheno(c[2])]++; state.n++; } update(); }
$('fSel').addEventListener('change', (e) => { state.f = e.target.value; state.kids = { A: 0, B: 0, AB: 0, O: 0 }; state.n = 0; update(); });
$('mSel').addEventListener('change', (e) => { state.m = e.target.value; state.kids = { A: 0, B: 0, AB: 0, O: 0 }; state.n = 0; update(); });
$('birthBtn').addEventListener('click', () => birth(1)); $('birth100Btn').addEventListener('click', () => birth(100));
$('clearBtn').addEventListener('click', () => { state.kids = { A: 0, B: 0, AB: 0, O: 0 }; state.n = 0; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('blood-type', (v, { entered }) => {
  if (entered) { if (GT.includes(v.father)) state.f = v.father; if (GT.includes(v.mother)) state.m = v.mother; state.kids = { A: 0, B: 0, AB: 0, O: 0 }; state.n = 0; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
