'use strict';

/*
 * コロイド溶液（化学 (1) 溶液の性質）
 * 4 つの現象を図でみせる。凝析：Fe(OH)₃（正のコロイド）に加える陰イオンの価数ごとに「沈殿しはじめる量」を
 * 価数の 3 乗に反比例させてかく（実際はおよそ 6 乗：シュルツェ・ハーディの規則。見やすさのため弱めた）。塩析：親水コロイドは多量の塩が必要。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 'tyndall', s: 0.5, liquid: 'col', ion: 'cl', kind: 'hydrophobic', shown: false };
const lesson = { answer: 'show', lock: false };
const IONS = { cl: ['NaCl（Cl⁻：1 価）', 1], so4: ['Na₂SO₄（SO₄²⁻：2 価）', 2], po4: ['Na₃PO₄（PO₄³⁻：3 価）', 3] };
let parts = [], trail = [], anim = 0;
function reset() { parts = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random(), vx: 0, vy: 0, set: 0 })); trail = []; }
reset();
const cv = $('plane'), ctx = cv.getContext('2d');
const isHidden = () => lesson.answer !== 'show' && !state.shown;
function threshold() { return state.kind === 'hydrophilic' ? 0.85 : 0.6 / IONS[state.ion][1] ** 3; }
function draw() {
  const hidden = isHidden();
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height; ctx.clearRect(0, 0, W, H); ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'center';
  if (state.mode === 'tyndall') {
    ctx.fillStyle = '#1f2933'; ctx.fillRect(0, 0, W, H);
    const beakers = [['水', 0], ['食塩水（溶液）', 0], ['水酸化鉄(Ⅲ) のコロイド', 1], ['デンプン水溶液（コロイド）', 0.6]];
    ctx.fillStyle = '#e2703a'; ctx.fillRect(10, H * 0.48, 30, 14); ctx.fillStyle = '#ccc'; ctx.fillText('光', 25, H * 0.48 - 6);
    beakers.forEach(([n, sc], i) => { const x = W * (0.12 + 0.22 * i), w = W * 0.17; ctx.fillStyle = i === 2 ? 'rgba(170,80,30,0.35)' : 'rgba(120,170,230,0.15)'; ctx.fillRect(x, H * 0.25, w, H * 0.55); ctx.strokeStyle = '#aab'; ctx.lineWidth = 2; ctx.strokeRect(x, H * 0.25, w, H * 0.55); if (!hidden && sc > 0) { const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, `rgba(255,230,150,${0.8 * sc})`); g.addColorStop(1, `rgba(255,230,150,${0.4 * sc})`); ctx.fillStyle = g; ctx.fillRect(x, H * 0.5, w, 10); } ctx.fillStyle = '#eee'; ctx.fillText(n, x + w / 2, H * 0.88); });
    ctx.strokeStyle = 'rgba(255,230,150,0.15)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(40, H * 0.5 + 5); ctx.lineTo(W, H * 0.5 + 5); ctx.stroke();
    if (hidden) { ctx.fillStyle = '#ffb4a0'; ctx.font = `700 15px ${Plot.FONT}`; ctx.fillText('横から見ると、光の通り道が見えるのはどれ？', W / 2, H * 0.14); }
  } else if (state.mode === 'brown') {
    ctx.fillStyle = '#f2f4f6'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(31,122,209,0.25)'; for (let k = 0; k < 220; k++) { ctx.beginPath(); ctx.arc(((k * 97.3 + anim * 300 * ((k % 7) - 3)) % W + W) % W, ((k * 53.1 + anim * 200 * ((k % 5) - 2)) % H + H) % H, 2, 0, 7); ctx.fill(); }
    const p = parts[0]; ctx.strokeStyle = COLORS.red; ctx.lineWidth = 1.5; ctx.beginPath(); trail.forEach(([x, y], i) => (i ? ctx.lineTo(x * W, y * H) : ctx.moveTo(x * W, y * H))); ctx.stroke();
    ctx.fillStyle = '#7a4a2a'; ctx.beginPath(); ctx.arc(p.x * W, p.y * H, 10 + state.s * 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#1f2933'; ctx.textAlign = 'left'; ctx.fillText('茶：コロイド粒子（赤い線は動いたあと）　青：水分子（実際はもっと小さくて多い）', 10, 16);
  } else if (state.mode === 'ep') {
    const x0 = W * 0.15, x1 = W * 0.85, yT = H * 0.15, yB = H * 0.85; ctx.fillStyle = 'rgba(230,240,250,1)'; ctx.fillRect(x0, yT, x1 - x0, yB - yT); ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 2; ctx.strokeRect(x0, yT, x1 - x0, yB - yT);
    ctx.fillStyle = '#d0402b'; ctx.fillRect(x0 - 10, yT, 10, yB - yT); ctx.fillStyle = '#1f7ad1'; ctx.fillRect(x1, yT, 10, yB - yT);
    ctx.fillStyle = '#1f2933'; ctx.fillText('陽極（＋）', x0, yT - 8); ctx.fillText('陰極（−）', x1, yT - 8);
    const pos = state.liquid === 'col'; for (const p of parts) { ctx.fillStyle = pos ? '#a0501e' : '#8a7a5a'; ctx.beginPath(); ctx.arc(x0 + 8 + p.x * (x1 - x0 - 16), yT + 8 + p.y * (yB - yT - 16), 5, 0, 7); ctx.fill(); if (!hidden) { ctx.fillStyle = '#fff'; ctx.font = `700 8px ${Plot.FONT}`; ctx.fillText(pos ? '+' : '−', x0 + 8 + p.x * (x1 - x0 - 16), yT + 11 + p.y * (yB - yT - 16)); ctx.font = `12px ${Plot.FONT}`; } }
    ctx.fillStyle = '#1f2933'; ctx.fillText(pos ? '水酸化鉄(Ⅲ) のコロイド' : '粘土のコロイド', W / 2, yB + 18);
  } else {
    const x0 = W * 0.3, x1 = W * 0.7, yT = H * 0.12, yB = H * 0.88; const set = state.s >= threshold() && !hidden;
    ctx.fillStyle = state.kind === 'hydrophobic' ? 'rgba(170,80,30,0.3)' : 'rgba(230,220,180,0.5)'; ctx.fillRect(x0, yT + 20, x1 - x0, yB - yT - 20); ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, yT); ctx.lineTo(x0, yB); ctx.lineTo(x1, yB); ctx.lineTo(x1, yT); ctx.stroke();
    for (const p of parts) { const y = set ? yB - 6 - p.set * 24 : yT + 26 + p.y * (yB - yT - 34); ctx.fillStyle = state.kind === 'hydrophobic' ? '#8a3a10' : '#b8a060'; ctx.beginPath(); ctx.arc(x0 + 6 + p.x * (x1 - x0 - 12), y, 4, 0, 7); ctx.fill(); if (state.kind === 'hydrophilic' && !set) { ctx.strokeStyle = 'rgba(31,122,209,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x0 + 6 + p.x * (x1 - x0 - 12), y, 7, 0, 7); ctx.stroke(); } }
    ctx.fillStyle = '#1f2933'; ctx.fillText(state.kind === 'hydrophobic' ? '疎水コロイド：水酸化鉄(Ⅲ)（正）' : '親水コロイド：ゼラチン・デンプン（水和している）', W / 2, yB + 18);
    if (hidden) { ctx.fillStyle = COLORS.red; ctx.font = `700 15px ${Plot.FONT}`; ctx.fillText('沈殿する？　しない？', W / 2, yT + 8); }
  }
}
const redraw = redrawer(draw);
function controls() {
  const m = state.mode, row = $('ctlRow');
  let html = '';
  if (m === 'ep') html = `<div class="seg" id="liqSeg"><button type="button" data-l="col">水酸化鉄(Ⅲ)</button><button type="button" data-l="clay">粘土</button></div>`;
  if (m === 'coag') html = `<div class="seg" id="kindSeg"><button type="button" data-k="hydrophobic">疎水コロイド</button><button type="button" data-k="hydrophilic">親水コロイド</button></div><select id="ionSel">${Object.entries(IONS).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('')}</select>`;
  html += '<button class="btn primary" type="button" id="showBtn">結果を見る</button><button class="btn" type="button" id="againBtn">はじめから</button>';
  row.innerHTML = html;
  row.querySelectorAll('#liqSeg button').forEach((b) => b.addEventListener('click', () => { state.liquid = b.dataset.l; state.shown = false; reset(); update(); }));
  row.querySelectorAll('#kindSeg button').forEach((b) => b.addEventListener('click', () => { state.kind = b.dataset.k; state.shown = false; reset(); update(); }));
  const sel = row.querySelector('#ionSel'); if (sel) sel.addEventListener('change', (e) => { state.ion = e.target.value; state.shown = false; reset(); update(); });
  row.querySelector('#showBtn').addEventListener('click', () => { state.shown = true; update(); });
  row.querySelector('#againBtn').addEventListener('click', () => { reset(); state.shown = false; update(); });
}
function update() {
  const hidden = isHidden(), m = state.mode;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === m); b.disabled = lesson.lock && b.dataset.m !== m; });
  $('ctlRow').querySelectorAll('#liqSeg button').forEach((b) => b.classList.toggle('active', b.dataset.l === state.liquid));
  $('ctlRow').querySelectorAll('#kindSeg button').forEach((b) => b.classList.toggle('active', b.dataset.k === state.kind));
  const sel = $('ctlRow').querySelector('#ionSel'); if (sel) { sel.value = state.ion; sel.hidden = state.kind === 'hydrophilic'; }
  $('ctlRow').querySelector('#showBtn').hidden = lesson.answer === 'show' || state.shown;
  $('sRow').hidden = !(m === 'ep' || m === 'coag');
  $('sName').textContent = m === 'ep' ? '電圧' : '加える塩の量'; $('sR').value = state.s; $('sV').textContent = m === 'ep' ? `${fmt(state.s * 100, 0)} V` : `${fmt(state.s * 100, 0)}`;
  const res = {
    tyndall: ['コロイド（水酸化鉄(Ⅲ)・デンプン）だけ光の通り道が見える', '粒子が大きいので光を散乱する。溶液のイオンや分子は小さすぎて散乱しない。'],
    brown: ['粒子が不規則にふるえるように動く', '水分子が四方からぶつかり、その力がつりあわないため。水分子が動いている証拠になる。'],
    ep: [state.liquid === 'col' ? '陰極（−）へ動く' : '陽極（＋）へ動く', state.liquid === 'col' ? '水酸化鉄(Ⅲ) のコロイドは正の電気を帯びている。' : '粘土のコロイドは負の電気を帯びている。'],
    coag: [state.s >= threshold() ? '沈殿する' : 'まだ沈殿しない', state.kind === 'hydrophobic' ? `反対の電荷の陰イオンの価数が大きいほど少しの量で沈殿する（この塩では量 ${fmt(threshold() * 100, 1)} から）。` : '水和している水をうばうには多量の電解質が必要（塩析：量 85 から）。'],
  }[m];
  $('calc').innerHTML = `結果：<b></b><br>わけ：<span></span>`;
  hideable($('calc').querySelector('b'), res[0], hidden); hideable($('calc').querySelector('span'), res[1], hidden);
  redraw();
}
let last = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; anim += dt; const hidden = isHidden();
  if (state.mode === 'brown') { const p = parts[0]; p.vx += (Math.random() - 0.5) * 0.08; p.vy += (Math.random() - 0.5) * 0.08; p.vx *= 0.85; p.vy *= 0.85; p.x = Math.max(0.05, Math.min(0.95, p.x + p.vx * dt * 3)); p.y = Math.max(0.1, Math.min(0.95, p.y + p.vy * dt * 3)); trail.push([p.x, p.y]); if (trail.length > 400) trail.shift(); }
  if (state.mode === 'ep' && !hidden) { const dir = state.liquid === 'col' ? 1 : -1; for (const p of parts) { p.x = Math.max(0, Math.min(1, p.x + dir * state.s * dt * 0.15 + (Math.random() - 0.5) * 0.004)); } }
  if (state.mode === 'coag') for (const p of parts) if (!p.set) p.set = Math.random();
  draw(); requestAnimationFrame(loop);
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.shown = false; reset(); controls(); update(); }));
$('sR').addEventListener('input', (e) => { state.s = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
controls(); update(); requestAnimationFrame(loop);

window.Steps.init('colloid', (v, { entered }) => {
  if (entered) { if (['tyndall', 'brown', 'ep', 'coag'].includes(v.mode)) state.mode = v.mode; if (v.colloid === 'hydrophobic' || v.colloid === 'hydrophilic') state.kind = v.colloid; if (IONS[v.ion]) state.ion = v.ion; state.shown = false; reset(); controls(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
