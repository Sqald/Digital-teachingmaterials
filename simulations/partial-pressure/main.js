'use strict';

/*
 * 分圧の法則と混合気体（化学 (1) 気体の性質）
 * p ＝ nRT/V（R ＝ 8.31 × 10³ Pa·L/(K·mol)）。分子は 1 mol ＝ 20 個のめやすでかき、速さは √T に比例させる。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const RG = 8.31e3;
const G = [['N₂', '#1f7ad1', 'a'], ['O₂', '#d0402b', 'b'], ['Ar', '#2f9a4a', 'c']];
const state = { a: 1, b: 0.5, c: 0, V: 22.4, T: 300 };
const lesson = { answer: 'show', lock: false };
let parts = [];
function sync() { G.forEach(([, col, k], gi) => { const want = Math.round(state[k] * 20); const have = parts.filter((p) => p.g === gi); if (have.length < want) for (let i = have.length; i < want; i++) parts.push({ g: gi, x: Math.random(), y: Math.random(), a: Math.random() * 7 }); else if (have.length > want) { let drop = have.length - want; parts = parts.filter((p) => !(p.g === gi && drop-- > 0)); } }); }
const P = (n) => (n * RG * state.T) / state.V;
const kfmt = (pa) => `${fmt(pa / 1e5, 3)} × 10⁵ Pa`;
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height; ctx.clearRect(0, 0, W, H);
  const bw = W * 0.5 * Math.sqrt(state.V / 50) + 40, bh = H * 0.8 * Math.sqrt(state.V / 50) + 30, bx = 20, by = H - 20 - bh;
  ctx.fillStyle = `rgba(255,${Math.round(250 - (state.T - 200) * 0.2)},${Math.round(240 - (state.T - 200) * 0.3)},0.6)`; ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 3; ctx.strokeRect(bx, by, bw, bh);
  for (const p of parts) { ctx.fillStyle = G[p.g][1]; ctx.beginPath(); ctx.arc(bx + 5 + p.x * (bw - 10), by + 5 + p.y * (bh - 10), 4, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#1f2933'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(`${fmt(state.V, 1)} L、${state.T} K`, bx + bw / 2, by - 6);
  // 圧力の棒
  const ns = G.map(([, , k]) => state[k]), tot = ns.reduce((a, b) => a + b, 0), Pt = P(tot), maxP = (2 * 3 * RG * 600) / 10, x0 = W * 0.66, sc = (H * 0.78) / Math.max(Pt * 1.1, 2.5e5), base = H - 30;
  void maxP;
  G.forEach(([n, col], i) => { const x = x0 + i * W * 0.075, h = P(ns[i]) * sc; ctx.fillStyle = col; ctx.fillRect(x, base - h, W * 0.05, h); ctx.fillStyle = '#1f2933'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(n, x + W * 0.025, base + 14); if (!hidden && ns[i] > 0) ctx.fillText(fmt(P(ns[i]) / 1e5, 2), x + W * 0.025, base - h - 4); });
  const xt = x0 + 3 * W * 0.075 + 6; let y = base; G.forEach(([, col], i) => { const h = P(ns[i]) * sc; ctx.fillStyle = col; ctx.fillRect(xt, y - h, W * 0.06, h); y -= h; });
  ctx.fillStyle = '#1f2933'; ctx.fillText('全圧', xt + W * 0.03, base + 14); ctx.font = `700 12px ${Plot.FONT}`; ctx.fillText(`${fmt(Pt / 1e5, 2)}`, xt + W * 0.03, y - 4);
  ctx.font = `11px ${Plot.FONT}`; ctx.fillStyle = '#5b6672'; ctx.textAlign = 'left'; ctx.fillText('圧力〔× 10⁵ Pa〕', x0, 16);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', ns = G.map(([, , k]) => state[k]), tot = ns.reduce((a, b) => a + b, 0), Pt = P(tot);
  for (const [id, k, u, d] of [['aR', 'a', 'mol', 2], ['bR', 'b', 'mol', 2], ['cR', 'c', 'mol', 2], ['vR', 'V', 'L', 1], ['tR', 'T', 'K', 0]]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = `${fmt(state[k], d)} ${u}`; $(id).disabled = lesson.lock && ['aR', 'bR', 'cR'].includes(id); }
  sync();
  $('calc').innerHTML = `全体の物質量 ${fmt(tot, 2)} mol<br>全圧 ＝ nRT/V ＝ ${fmt(tot, 2)} × 8.31×10³ × ${state.T} ÷ ${fmt(state.V, 1)}<br>　＝ <b></b><br>${G.map(([n], i) => `${n}：モル分率 ${tot ? fmt(ns[i] / tot, 3) : '－'}、分圧 <span data-i="${i}"></span>`).join('<br>')}`;
  hideable($('calc').querySelector('b'), kfmt(Pt), hidden);
  $('calc').querySelectorAll('span[data-i]').forEach((s) => { const i = Number(s.dataset.i); hideable(s, kfmt(P(ns[i])), hidden); });
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; const sp = 0.25 * Math.sqrt(state.T / 300) / Math.sqrt(state.V / 22.4); for (const p of parts) { p.x += Math.cos(p.a) * sp * dt; p.y += Math.sin(p.a) * sp * dt; if (p.x < 0 || p.x > 1) { p.a = Math.PI - p.a; p.x = Math.max(0, Math.min(1, p.x)); } if (p.y < 0 || p.y > 1) { p.a = -p.a; p.y = Math.max(0, Math.min(1, p.y)); } } draw(); requestAnimationFrame(loop); }
for (const [id, k] of [['aR', 'a'], ['bR', 'b'], ['cR', 'c'], ['vR', 'V'], ['tR', 'T']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('airBtn').addEventListener('click', () => { state.a = 0.78; state.b = 0.21; state.c = 0.01; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('partial-pressure', (v, { entered }) => {
  if (entered) for (const k of ['a', 'b', 'c', 'V', 'T']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
