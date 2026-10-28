'use strict';

/*
 * 太陽のスペクトルと元素（地学 (4) 恒星）
 * 主なフラウンホーファー線（nm）：Ca K 393.4、Ca H 396.8、H 410.2・434.0・486.1・656.3、Fe 430.8・527.0、Mg 516.7・517.3・518.4、Na 589.0・589.6、O₂（地球の大気）686.7・759.4。
 * Li（670.8）・Ne（640.2 など）・Hg（435.8・546.1）は太陽のスペクトルでは目立たない（くらべる用）。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const EL = {
  H: ['水素', [410.2, 434.0, 486.1, 656.3], true], Na: ['ナトリウム', [589.0, 589.6], true], Ca: ['カルシウム', [393.4, 396.8, 422.7], true], Mg: ['マグネシウム', [516.7, 517.3, 518.4], true],
  Fe: ['鉄', [430.8, 438.4, 527.0, 532.8], true], Hg: ['水銀', [404.7, 435.8, 546.1, 577.0], false], Ne: ['ネオン', [585.2, 614.3, 640.2, 703.2], false], Li: ['リチウム', [610.4, 670.8], false],
};
const O2 = [686.7, 759.4];
const SUN = [...Object.values(EL).filter((e) => e[2]).flatMap((e) => e[1]), ...O2];
const state = { on: ['H'], sel: null };
const lesson = { answer: 'show', lock: false };
$('els').innerHTML = Object.entries(EL).map(([k, e]) => `<label class="check"><input type="checkbox" data-e="${k}"> ${e[0]}</label>`).join('');
const cv = $('plane'), ctx = cv.getContext('2d');
let geo = null;
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, x0 = 20, x1 = W - 20, X = (nm) => x0 + ((nm - 380) / 400) * (x1 - x0); geo = { X, x0, x1 }; ctx.clearRect(0, 0, W, H);
  const band = (y, h, label) => { ctx.fillStyle = '#1f2933'; ctx.font = `700 12px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText(label, x0, y - 6); };
  // 太陽
  const ys = 28, hs = H * 0.26; band(ys, hs, '太陽のスペクトル');
  for (let nm = 380; nm < 780; nm += 1) { ctx.fillStyle = Color.css(nm, 1); ctx.fillRect(X(nm), ys, X(nm + 1) - X(nm) + 0.5, hs); }
  SUN.forEach((nm) => { ctx.fillStyle = 'rgba(0,0,0,0.85)'; ctx.fillRect(X(nm) - 1, ys, 2.2, hs); });
  if (state.sel) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(X(state.sel) - 4, ys - 2, 8, hs + 4); }
  // 元素
  const per = Math.min(46, (H - ys - hs - 50) / Math.max(1, state.on.length)); let y = ys + hs + 36;
  state.on.forEach((k) => { const [n, lines] = EL[k]; band(y, per, n); ctx.fillStyle = '#111'; ctx.fillRect(x0, y, x1 - x0, per - 16); lines.forEach((nm) => { ctx.fillStyle = Color.css(nm, 1); ctx.fillRect(X(nm) - 1.3, y, 2.8, per - 16); if (!hidden) { const hit = SUN.some((s) => Math.abs(s - nm) < 0.6); if (hit) { ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.setLineDash([3, 3]); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(nm), ys + hs); ctx.lineTo(X(nm), y); ctx.stroke(); ctx.setLineDash([]); } } }); y += per + 14; });
  ctx.fillStyle = '#5b6672'; ctx.font = `10px ${Plot.FONT}`; ctx.textAlign = 'center'; for (let nm = 400; nm <= 750; nm += 50) ctx.fillText(`${nm}`, X(nm), H - 4);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show';
  document.querySelectorAll('#els input').forEach((c) => { c.checked = state.on.includes(c.dataset.e); });
  const res = state.on.map((k) => { const [n, lines] = EL[k], m = lines.filter((nm) => SUN.some((s) => Math.abs(s - nm) < 0.6)).length; return `${n}：<span data-k="${k}">${m === lines.length ? 'すべての輝線が太陽の吸収線と一致 → 太陽にある' : m > 0 ? `一部が一致（${m}/${lines.length} 本）→ 太陽にある` : '一致しない → この方法では見つからない'}</span>`; });
  const selInfo = state.sel ? (() => { const k = Object.keys(EL).find((key) => EL[key][1].some((nm) => Math.abs(nm - state.sel) < 0.6)); return `えらんだ吸収線：${fmt(state.sel, 1)} nm（<b>${k ? EL[k][0] : O2.includes(state.sel) ? '酸素（地球の大気による）' : '？'}</b>）`; })() : '太陽のスペクトルの暗い線を押してみよう';
  $('calc').innerHTML = `${selInfo}<br>${res.join('<br>')}`;
  if (state.sel) hideable($('calc').querySelector('b'), $('calc').querySelector('b').textContent, hidden);
  $('calc').querySelectorAll('span[data-k]').forEach((s) => hideable(s, s.textContent, hidden));
  redraw();
}
document.querySelectorAll('#els input').forEach((c) => c.addEventListener('change', () => { const k = c.dataset.e; state.on = c.checked ? [...state.on.filter((x) => x !== k), k] : state.on.filter((x) => x !== k); update(); }));
cv.addEventListener('click', (e) => { if (!geo) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left; let best = null, bd = 8; SUN.forEach((nm) => { const d = Math.abs(geo.X(nm) - x); if (d < bd) { bd = d; best = nm; } }); state.sel = best; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('solar-spectrum', (v, { entered }) => {
  if (entered) { if (v.elements) state.on = String(v.elements).split(',').map((s) => s.trim()).filter((s) => EL[s]); state.sel = null; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
