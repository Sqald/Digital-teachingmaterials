'use strict';

/*
 * 金属結合と合金（化学基礎 (2) 化学結合）
 * 5 層 × 10 個の粒子。力 s で上半分の層を横にずらす。純金属は s ＞ 0.2 でずれ、合金は s ＞ 0.6 まで動かない。
 * イオン結晶は s ＞ 0.35 で割れる（上半分が飛びはなれる）。電子の速さは電圧に比例（めやす）。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { kind: 'metal', test: 'hit', s: 0, shown: false };
const lesson = { answer: 'show', lock: false };
const ROWS = 5, COLS = 10;
let elec = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random(), vx: Math.random() - 0.5, vy: Math.random() - 0.5 })), anim = 0;
const isHidden = () => lesson.answer !== 'show' && !state.shown;
function shift() { if (state.test !== 'hit') return 0; const s = state.s; if (state.kind === 'metal') return Math.max(0, (s - 0.2) / 0.8); if (state.kind === 'alloy') return Math.max(0, (s - 0.6) / 0.4) * 0.6; return Math.max(0, (s - 0.35) / 0.65); }
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const hidden = isHidden();
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height; ctx.clearRect(0, 0, W, H);
  const g = Math.min((W - 80) / (COLS + 1.5), (H - 60) / (ROWS + 1)), x0 = (W - g * COLS) / 2 + g / 2, y0 = (H - g * ROWS) / 2 + g / 2, sh = hidden ? 0 : shift();
  const broken = state.kind === 'ionic' && sh > 0;
  if (state.kind !== 'ionic') { ctx.fillStyle = 'rgba(31,122,209,0.07)'; ctx.fillRect(x0 - g, y0 - g, g * (COLS + 1) + sh * g * 2, g * (ROWS + 1)); }
  for (let rI = 0; rI < ROWS; rI++) for (let c = 0; c < COLS; c++) {
    const top = rI < 2, dx = top ? sh * g * 2 : 0, dy = top && broken ? -sh * g * 1.5 : 0, x = x0 + c * g + dx, y = y0 + rI * g + dy;
    let fill = '#c9a24a', label = '＋', rad = g * 0.36;
    if (state.kind === 'alloy' && (rI * 7 + c * 3) % 5 === 0) { fill = '#9a4ab0'; rad = g * 0.46; }
    if (state.kind === 'ionic') { const pos = (rI + c) % 2 === 0; fill = pos ? '#d0402b' : '#1f7ad1'; label = pos ? '＋' : '−'; rad = pos ? g * 0.3 : g * 0.42; }
    ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `700 ${Math.round(g * 0.32)}px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, x, y + 1); ctx.textBaseline = 'alphabetic';
  }
  if (broken) { ctx.strokeStyle = COLORS.red; ctx.lineWidth = 3; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(x0 - g, y0 + 1.5 * g - sh * g * 0.75); ctx.lineTo(x0 + COLS * g, y0 + 1.5 * g - sh * g * 0.75); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = COLORS.red; ctx.font = `700 14px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('同じ符号のイオンが向き合って反発 → 割れる', W / 2, 20); }
  if (state.kind !== 'ionic') { ctx.fillStyle = '#1f7ad1'; for (const e of elec) { ctx.beginPath(); ctx.arc(x0 - g + e.x * (g * (COLS + 1)), y0 - g + e.y * g * (ROWS + 1), 2.6, 0, 7); ctx.fill(); } }
  if (state.test === 'hit' && state.s > 0) { ctx.fillStyle = '#7a8a9a'; ctx.fillRect(10, y0 - g * 0.6, 26, g * 2.2); ctx.fillStyle = '#1f2933'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText('→ 力', 10, y0 - g * 0.8); }
  if (state.test === 'volt') { ctx.fillStyle = '#d0402b'; ctx.fillRect(W - 16, 20, 10, H - 40); ctx.fillStyle = '#1f7ad1'; ctx.fillRect(6, 20, 10, H - 40); ctx.fillStyle = '#1f2933'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('−', 11, 14); ctx.fillText('＋', W - 11, 14); }
  if (hidden) { ctx.fillStyle = COLORS.red; ctx.font = `700 15px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('どうなる？　予想してから「結果を見る」', W / 2, H - 10); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = isHidden(), sh = shift();
  document.querySelectorAll('#kindSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.k === state.kind); b.disabled = lesson.lock && b.dataset.k !== state.kind; });
  document.querySelectorAll('#testSeg button').forEach((b) => b.classList.toggle('active', b.dataset.t === state.test));
  $('sName').textContent = state.test === 'hit' ? '力の大きさ' : '電圧'; $('sR').value = state.s; $('sV').textContent = fmt(state.s * 100, 0);
  const res = state.test === 'hit' ? (state.kind === 'metal' ? (sh > 0 ? '層がずれるが、自由電子がつなぎとめるので割れない（のびる・広がる）' : 'まだ変形しない') : state.kind === 'alloy' ? (sh > 0 ? '大きな力でやっとずれる（純金属よりかたい）' : '大きさのちがう原子が引っかかって、ずれにくい') : sh > 0 ? '割れる（イオン結晶はもろい）' : 'まだ割れない') : state.kind === 'ionic' ? '固体では電気を通さない（イオンが動けない）' : state.s > 0 ? '自由電子が ＋ 極の方へ流れる → 電気を通す' : '電圧 0（電子はばらばらに動いている）';
  $('calc').innerHTML = `結果：<b></b>${lesson.answer !== 'show' && !state.shown ? '<br><button class="btn primary" type="button" id="showBtn">結果を見る</button>' : ''}`;
  hideable($('calc').querySelector('b'), res, hidden);
  const sb = $('calc').querySelector('#showBtn'); if (sb) sb.addEventListener('click', () => { state.shown = true; update(); });
  redraw();
}
let last = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; anim += dt;
  const drift = state.test === 'volt' && !isHidden() ? state.s * 0.5 : 0;
  for (const e of elec) { e.vx += (Math.random() - 0.5) * 0.4; e.vy += (Math.random() - 0.5) * 0.4; const sp = Math.hypot(e.vx, e.vy) || 1; e.vx = (e.vx / sp) * 0.3; e.vy = (e.vy / sp) * 0.3; e.x += (e.vx + drift) * dt; e.y += e.vy * dt; if (e.x > 1) e.x -= 1; if (e.x < 0) e.x += 1; if (e.y < 0 || e.y > 1) { e.vy = -e.vy; e.y = Math.max(0, Math.min(1, e.y)); } }
  draw(); requestAnimationFrame(loop);
}
document.querySelectorAll('#kindSeg button').forEach((b) => b.addEventListener('click', () => { state.kind = b.dataset.k; state.shown = false; update(); }));
document.querySelectorAll('#testSeg button').forEach((b) => b.addEventListener('click', () => { state.test = b.dataset.t; state.s = 0; state.shown = false; update(); }));
$('sR').addEventListener('input', (e) => { state.s = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('metallic-crystal', (v, { entered }) => {
  if (entered) { if (['metal', 'alloy', 'ionic'].includes(v.kind)) state.kind = v.kind; if (v.test === 'hit' || v.test === 'volt') state.test = v.test; state.s = 0; state.shown = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
