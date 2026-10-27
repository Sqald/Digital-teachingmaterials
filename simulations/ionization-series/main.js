'use strict';

/*
 * 金属のイオン化傾向（化学基礎 (3) 酸化還元反応）
 * 水・酸との反応は教科書の表のとおり（Pb は塩酸・硫酸では表面に難溶性の塩ができて止まる。Al・Fe・Ni は濃硝酸で不動態）。
 * 金属樹：板の金属の順位 ＜ イオンの金属の順位（左にある）なら反応する。
 */

const { hideable, COLORS, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const M = ['K', 'Ca', 'Na', 'Mg', 'Al', 'Zn', 'Fe', 'Ni', 'Sn', 'Pb', 'H₂', 'Cu', 'Hg', 'Ag', 'Pt', 'Au'];
const MCOL = { K: '#c9ccd1', Ca: '#d7d9dc', Na: '#c9ccd1', Mg: '#cfd3d8', Al: '#d8dce0', Zn: '#a9b0b8', Fe: '#7d8288', Ni: '#a6a9a2', Sn: '#bfc3c6', Pb: '#7a7f8a', Cu: '#c4703a', Hg: '#c0c4c8', Ag: '#e2e4e8', Pt: '#d5d6d2', Au: '#e8c040' };
const R = {
  cold: { n: '冷たい水', up: 2, gas: 'H₂', note: '常温の水と激しく反応して水素を出す（水溶液は塩基性）。' },
  hot: { n: '熱い水', up: 3, gas: 'H₂', note: 'Mg は熱水と反応する。' },
  steam: { n: '高温の水蒸気', up: 6, gas: 'H₂', note: 'Al・Zn・Fe は高温の水蒸気と反応する。' },
  hcl: { n: 'うすい塩酸', up: 9, gas: 'H₂', note: '水素よりイオン化傾向が大きい金属は H⁺ に電子をわたして水素を出す。' },
  hno3: { n: '硝酸（酸化力のある酸）', up: 13, gas: 'NO・NO₂', note: 'Cu・Hg・Ag も硝酸にはとける（出る気体は水素ではない）。' },
  aqua: { n: '王水（濃塩酸 ＋ 濃硝酸）', up: 15, gas: 'NO など', note: 'Pt・Au も王水にはとける。' },
};
const IONS = { Mg: 'MgSO₄', Zn: 'ZnSO₄', Fe: 'FeSO₄', Sn: 'SnCl₂', Pb: 'Pb(NO₃)₂', Cu: 'CuSO₄', Ag: 'AgNO₃' };
const PLATES = ['Mg', 'Zn', 'Fe', 'Sn', 'Pb', 'Cu', 'Ag'];
const state = { mode: 'water', metal: 'Zn', reag: 'hcl', ion: 'Cu', shown: false, t: 0 };
const lesson = { answer: 'show', lock: false };
const rank = (m) => M.indexOf(m);
function waterResult() {
  const m = state.metal, i = rank(m), r = R[state.reag];
  if (m === 'Pb' && (state.reag === 'hcl')) return { ok: false, txt: 'ほとんど反応しない（表面に水にとけにくい PbCl₂ ができて止まる）' };
  if (state.reag === 'hno3' && ['Al', 'Fe', 'Ni'].includes(m)) return { ok: true, txt: 'うすい硝酸にはとける。濃硝酸では表面にうすい酸化物の膜ができて止まる（不動態）。' };
  if (i <= r.up) return { ok: true, txt: `反応して ${r.gas} を出し、${m} は陽イオンになってとける。${state.reag === 'hcl' && ['Ni', 'Sn'].includes(m) ? '（おだやかに反応する）' : ''}` };
  return { ok: false, txt: '反応しない' };
}
const treeResult = () => (rank(state.metal) < rank(state.ion) ? { ok: true, txt: `${state.metal} がとけて ${state.metal} のイオンになり、${state.ion} が板の表面に出てくる。` } : { ok: false, txt: state.metal === state.ion ? '同じ金属なので変化しない' : '反応しない（板の金属の方がイオンになりにくい）' });
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show' && !state.shown;
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, res = state.mode === 'water' ? waterResult() : treeResult(); ctx.clearRect(0, 0, W, H);
  const bx = W * 0.3, bw = W * 0.4, bt = H * 0.12, bb = H * 0.92;
  const liq = state.mode === 'water' ? ({ cold: 'rgba(80,160,230,0.18)', hot: 'rgba(230,120,80,0.18)', steam: 'rgba(200,200,200,0.3)', hcl: 'rgba(200,230,120,0.25)', hno3: 'rgba(240,220,120,0.3)', aqua: 'rgba(240,180,60,0.35)' })[state.reag] : (state.ion === 'Cu' ? `rgba(60,140,230,${0.35 - (res.ok && !hidden ? 0.2 * state.t : 0)})` : 'rgba(200,215,230,0.3)');
  ctx.fillStyle = liq; ctx.fillRect(bx, bt + 20, bw, bb - bt - 20);
  ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx, bt); ctx.lineTo(bx, bb); ctx.lineTo(bx + bw, bb); ctx.lineTo(bx + bw, bt); ctx.stroke();
  ctx.fillStyle = '#1f2933'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'center';
  ctx.fillText(state.mode === 'water' ? R[state.reag].n : `${IONS[state.ion]} 水溶液（${state.ion} のイオン）`, W / 2, bb + 16);
  if (state.mode === 'water') {
    const sz = 30 * (res.ok && !hidden ? 1 - 0.5 * state.t : 1); ctx.fillStyle = MCOL[state.metal]; ctx.fillRect(W / 2 - sz, bb - 6 - sz * 0.8, sz * 2, sz * 0.8); ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 1; ctx.strokeRect(W / 2 - sz, bb - 6 - sz * 0.8, sz * 2, sz * 0.8);
    ctx.fillStyle = '#1f2933'; ctx.font = `700 13px ${Plot.FONT}`; ctx.fillText(state.metal, W / 2, bb - 10 - sz * 0.4 + 4);
    if (res.ok && !hidden) { const n = Math.max(3, 18 - rank(state.metal) * 2); ctx.strokeStyle = 'rgba(120,140,160,0.8)'; ctx.lineWidth = 1.2; for (let k = 0; k < n; k++) { const ph = ((k * 0.37 + anim * 0.5) % 1), x = W / 2 - 25 + ((k * 53) % 50), y = bb - 30 - ph * (bb - bt - 60); ctx.beginPath(); ctx.arc(x + Math.sin(k + ph * 6) * 4, y, 3 + (k % 3), 0, 7); ctx.stroke(); } }
  } else {
    const px = W / 2 - 14; ctx.fillStyle = MCOL[state.metal]; ctx.fillRect(px, bt - 10, 28, bb - bt - 20); ctx.fillStyle = '#1f2933'; ctx.font = `700 13px ${Plot.FONT}`; ctx.fillText(state.metal, W / 2, bt - 16);
    if (res.ok && !hidden) { ctx.strokeStyle = MCOL[state.ion] === '#e2e4e8' ? '#9aa0a8' : MCOL[state.ion]; ctx.lineWidth = 2; const grow = state.t; for (let k = 0; k < 10; k++) { const y0 = bt + 40 + k * (bb - bt - 70) / 10, dir = k % 2 ? 1 : -1; const x0 = dir > 0 ? px + 28 : px; const L = 40 * grow; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + dir * L, y0 - L * 0.3); ctx.moveTo(x0 + dir * L * 0.5, y0 - L * 0.15); ctx.lineTo(x0 + dir * L * 0.7, y0 + L * 0.2); ctx.moveTo(x0 + dir * L * 0.8, y0 - L * 0.24); ctx.lineTo(x0 + dir * L, y0 - L * 0.55); ctx.stroke(); } }
  }
  if (hidden) { ctx.fillStyle = COLORS.red; ctx.font = `700 16px ${Plot.FONT}`; ctx.fillText('反応する？　しない？', W / 2, bt - 0 + 40); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show' && !state.shown, res = state.mode === 'water' ? waterResult() : treeResult();
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  const list = state.mode === 'water' ? M.filter((m) => m !== 'H₂') : PLATES;
  $('metals').innerHTML = (state.mode === 'water' ? M : PLATES).map((m) => (m === 'H₂' ? '<span style="align-self:center;color:#5b6672">(H₂)</span>' : `<button class="btn${m === state.metal ? ' primary' : ''}" type="button" data-m="${m}">${m}</button>`)).join('');
  $('metals').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { state.metal = b.dataset.m; state.shown = false; state.t = 0; update(); }));
  if (!list.includes(state.metal)) state.metal = list[5] || list[0];
  $('metalLabel').textContent = state.mode === 'water' ? '金属（左ほどイオン化傾向が大きい）' : '入れる金属の板（左ほどイオン化傾向が大きい）';
  $('reagLabel').textContent = state.mode === 'water' ? '入れるもの：' : '水溶液：';
  $('reagSel').innerHTML = state.mode === 'water' ? Object.entries(R).map(([k, v]) => `<option value="${k}">${v.n}</option>`).join('') : Object.entries(IONS).map(([k, v]) => `<option value="${k}">${v}（${k} のイオン）</option>`).join('');
  $('reagSel').value = state.mode === 'water' ? state.reag : state.ion; $('reagSel').disabled = lesson.lock;
  $('showBtn').hidden = lesson.answer === 'show' || state.shown;
  $('calc').innerHTML = `結果：<b></b><br>わけ：<span></span>`;
  hideable($('calc').querySelector('b'), res.ok ? `反応する。${res.txt}` : res.txt, hidden);
  hideable($('calc').querySelector('span'), state.mode === 'water' ? R[state.reag].note : res.ok ? `${state.metal} の方が ${state.ion} よりイオン化傾向が大きい（${state.metal} → イオン、${state.ion} のイオン → ${state.ion}）。` : `${state.metal} は ${state.ion} よりイオンになりにくい。`, hidden);
  redraw();
}
let last = 0;
let anim = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; anim += dt; state.t = Math.min(1, state.t + dt * 0.25); draw(); requestAnimationFrame(loop); }
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.shown = false; state.t = 0; update(); }));
$('reagSel').addEventListener('change', (e) => { if (state.mode === 'water') state.reag = e.target.value; else state.ion = e.target.value; state.shown = false; state.t = 0; update(); });
$('showBtn').addEventListener('click', () => { state.shown = true; state.t = 0; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('ionization-series', (v, { entered }) => {
  if (entered) { if (v.mode === 'water' || v.mode === 'tree') state.mode = v.mode; if (v.metal && M.includes(v.metal)) state.metal = v.metal; if (R[v.reagent]) state.reag = v.reagent; if (IONS[v.ion]) state.ion = v.ion; state.shown = false; state.t = 0; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
