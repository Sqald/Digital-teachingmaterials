'use strict';

/*
 * 作用・反作用と力のつり合い（物理基礎 (1) 力）
 * 場面ごとに、注目する物体にはたらく力をえらばせる。答え合わせで正誤を示し、作用・反作用の組（同じ色）とつり合いの組を見せる。
 * 矢印の長さは力の大きさに比例（g ＝ 9.8 m/s²）。地球にはたらく力は図の下のほうにかく。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const g = 9.8;
// 力：on（はたらく物体）、by、pair（作用・反作用の相手）、at（図の位置 0〜1）、dir（向き）、mag（大きさの式）
const SC = {
  table: {
    focus: '本', q: '本にはたらく力をすべてえらぼう',
    forces: [
      { id: 'W', name: '地球が本を引く力（重力）', on: '本', pair: 'W2', at: [0.5, 0.42], dir: [0, 1], mag: (s) => s.m * g },
      { id: 'N', name: '机が本を押す力（垂直抗力）', on: '本', pair: 'N2', at: [0.5, 0.48], dir: [0, -1], mag: (s) => s.m * g },
      { id: 'N2', name: '本が机を押す力', on: '机', pair: 'N', at: [0.62, 0.5], dir: [0, 1], mag: (s) => s.m * g },
      { id: 'W2', name: '本が地球を引く力', on: '地球', pair: 'W', at: [0.5, 0.92], dir: [0, -1], mag: (s) => s.m * g },
    ],
    balance: [['W', 'N']],
  },
  hang: {
    focus: 'おもり', q: 'おもりにはたらく力をすべてえらぼう',
    forces: [
      { id: 'W', name: '地球がおもりを引く力（重力）', on: 'おもり', pair: 'W2', at: [0.5, 0.6], dir: [0, 1], mag: (s) => s.m * g },
      { id: 'T', name: '糸がおもりを引く力（張力）', on: 'おもり', pair: 'T2', at: [0.5, 0.5], dir: [0, -1], mag: (s) => s.m * g },
      { id: 'T2', name: 'おもりが糸を引く力', on: '糸', pair: 'T', at: [0.58, 0.42], dir: [0, 1], mag: (s) => s.m * g },
      { id: 'W2', name: 'おもりが地球を引く力', on: '地球', pair: 'W', at: [0.5, 0.92], dir: [0, -1], mag: (s) => s.m * g },
    ],
    balance: [['W', 'T']],
  },
  push: {
    focus: '人', q: '人にはたらく横向きの力をえらぼう（人はスケートボードに乗っている）',
    forces: [
      { id: 'F', name: '人がかべを押す力', on: 'かべ', pair: 'F2', at: [0.7, 0.45], dir: [1, 0], mag: (s) => s.F },
      { id: 'F2', name: 'かべが人を押す力', on: '人', pair: 'F', at: [0.66, 0.5], dir: [-1, 0], mag: (s) => s.F },
      { id: 'X', name: '人が前に進もうとする力', on: '人', pair: null, at: [0.4, 0.5], dir: [1, 0], mag: () => 0, fake: true },
    ],
    balance: [],
  },
};
const PAIRC = ['#1f7ad1', '#e2703a'];
const state = { s: 'table', m: 1, F: 50, picked: new Set(), checked: false, pair: false, bal: false };
const lesson = { answer: 'show', lock: false };
const cv = $('plane'), ctx = cv.getContext('2d');
function arrow(x, y, dx, dy, col, w = 4) {
  const L = Math.hypot(dx, dy); if (L < 2) return;
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy); ctx.stroke();
  const ux = dx / L, uy = dy / L; ctx.beginPath(); ctx.moveTo(x + dx + ux * 4, y + dy + uy * 4); ctx.lineTo(x + dx - ux * 10 - uy * 7, y + dy - uy * 10 + ux * 7); ctx.lineTo(x + dx - ux * 10 + uy * 7, y + dy - uy * 10 - ux * 7); ctx.closePath(); ctx.fill();
}
function drawScene(W, H) {
  ctx.fillStyle = '#5b6672'; ctx.font = `13px ${Plot.FONT}`; ctx.textAlign = 'center';
  if (state.s === 'table') {
    ctx.fillStyle = '#c9a16b'; ctx.fillRect(W * 0.25, H * 0.5, W * 0.5, 12); ctx.fillRect(W * 0.28, H * 0.5, 10, H * 0.25); ctx.fillRect(W * 0.72 - 10, H * 0.5, 10, H * 0.25);
    ctx.fillStyle = '#d0402b'; ctx.fillRect(W * 0.42, H * 0.38, W * 0.16, H * 0.12); ctx.fillStyle = '#fff'; ctx.fillText('本', W * 0.5, H * 0.45);
    ctx.fillStyle = '#5b6672'; ctx.fillText('机', W * 0.33, H * 0.6);
  } else if (state.s === 'hang') {
    ctx.fillStyle = '#9aa5b1'; ctx.fillRect(W * 0.2, H * 0.08, W * 0.6, 10);
    ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(W * 0.5, H * 0.08 + 10); ctx.lineTo(W * 0.5, H * 0.5); ctx.stroke();
    ctx.fillStyle = '#6b7684'; ctx.beginPath(); ctx.arc(W * 0.5, H * 0.56, H * 0.06, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText('おもり', W * 0.5, H * 0.565);
    ctx.fillStyle = '#5b6672'; ctx.fillText('糸', W * 0.47, H * 0.3);
  } else {
    ctx.fillStyle = '#9aa5b1'; ctx.fillRect(W * 0.7, H * 0.15, 16, H * 0.6);
    ctx.fillStyle = '#5b6672'; ctx.fillText('かべ', W * 0.74 + 16, H * 0.2);
    const px = W * 0.58; ctx.fillStyle = '#1f7ad1'; ctx.beginPath(); ctx.arc(px, H * 0.3, 12, 0, 7); ctx.fill(); ctx.fillRect(px - 8, H * 0.34, 16, H * 0.22);
    ctx.strokeStyle = '#1f7ad1'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(px, H * 0.4); ctx.lineTo(W * 0.7, H * 0.42); ctx.stroke();
    ctx.fillStyle = '#e2703a'; ctx.fillRect(px - 30, H * 0.62, 60, 6); ctx.fillStyle = '#1f2933'; ctx.beginPath(); ctx.arc(px - 20, H * 0.7, 5, 0, 7); ctx.arc(px + 20, H * 0.7, 5, 0, 7); ctx.fill();
    ctx.fillStyle = '#5b6672'; ctx.fillText('人', px - 22, H * 0.3);
  }
  ctx.fillStyle = '#7a9a5a'; ctx.fillRect(0, H * 0.75, W, H * 0.06);
  if (state.s !== 'push') { ctx.fillStyle = 'rgba(31,122,209,0.12)'; ctx.beginPath(); ctx.ellipse(W * 0.5, H * 1.25, W * 0.7, H * 0.4, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#5b6672'; ctx.fillText('地球', W * 0.1, H * 0.95); }
}
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, S = SC[state.s], show = lesson.answer === 'show' || state.checked;
  ctx.clearRect(0, 0, W, H); drawScene(W, H);
  const maxF = Math.max(...S.forces.map((f) => f.mag(state)), 1), unit = (H * 0.22) / maxF;
  const visible = S.forces.filter((f) => !f.fake && (show || state.picked.has(f.id)));
  const pairIdx = {}; let pi = 0; for (const f of S.forces) if (f.pair && pairIdx[f.id] === undefined) { pairIdx[f.id] = pairIdx[f.pair] = pi++; }
  visible.forEach((f) => {
    const col = state.pair && show ? PAIRC[pairIdx[f.id] % 2] : f.on === S.focus ? COLORS.red : '#8a97a8';
    const L = f.mag(state) * unit, x = f.at[0] * W, y = f.at[1] * H;
    arrow(x, y, f.dir[0] * L, f.dir[1] * L, col);
    ctx.fillStyle = col; ctx.font = `700 12px ${Plot.FONT}`; ctx.textAlign = f.dir[0] < 0 ? 'right' : 'left';
    ctx.fillText(`${f.id.replace('2', '′')} ${fmt(f.mag(state), 1)} N`, x + f.dir[0] * L + (f.dir[0] ? f.dir[0] * 8 : 8), y + f.dir[1] * L + (f.dir[1] > 0 ? 12 : f.dir[1] < 0 ? -2 : -8));
  });
  if (state.bal && show) S.balance.forEach(([a, b]) => { const fa = S.forces.find((f) => f.id === a); ctx.strokeStyle = COLORS.second; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(fa.at[0] * W, fa.at[1] * H, 30, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = COLORS.second; ctx.font = `700 12px ${Plot.FONT}`; ctx.textAlign = 'right'; ctx.fillText('つり合い', fa.at[0] * W - 34, fa.at[1] * H); });
}
const redraw = redrawer(draw);
function update() {
  const S = SC[state.s], show = lesson.answer === 'show' || state.checked;
  document.querySelectorAll('#sceneSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.s === state.s); b.disabled = lesson.lock && b.dataset.s !== state.s; });
  $('qLabel').textContent = S.q;
  $('flist').innerHTML = S.forces.map((f) => { const right = f.on === S.focus, pk = state.picked.has(f.id), cls = show ? (right === pk ? 'ok' : 'ng') : ''; return `<label class="${state.checked ? cls : ''}"><input type="checkbox" data-id="${f.id}" ${pk ? 'checked' : ''}> ${f.name}${state.checked ? (right ? '　○ はたらく' : f.fake ? '　× そんな力はない' : `　× ${f.on}にはたらく`) : ''}</label>`; }).join('');
  $('flist').querySelectorAll('input').forEach((i) => i.addEventListener('change', (e) => { const id = e.target.dataset.id; if (e.target.checked) state.picked.add(id); else state.picked.delete(id); state.checked = false; update(); }));
  $('fRow').hidden = state.s !== 'push'; $('mR').parentElement.hidden = state.s === 'push';
  $('mR').value = state.m; $('mV').textContent = `${fmt(state.m, 1)} kg`; $('fR').value = state.F; $('fV').textContent = `${fmt(state.F, 0)} N`;
  $('pairChk').checked = state.pair; $('balChk').checked = state.bal;
  const notes = { table: `重力 W ＝ mg ＝ ${fmt(state.m, 1)} × 9.8 ＝ ${fmt(state.m * g, 2)} N<br>W と N：<b></b><br>N と N′：<span></span>`, hang: `重力 W ＝ ${fmt(state.m * g, 2)} N<br>W と T：<b></b><br>T と T′：<span></span>`, push: `人がかべを ${fmt(state.F, 0)} N で押すと…<br>人にはたらく力：<b></b><br>F と F′：<span></span>` };
  $('calc').innerHTML = notes[state.s];
  const hid = !show;
  hideable($('calc').querySelector('b'), state.s === 'push' ? `かべが人を押す力 F′（${fmt(state.F, 0)} N、左向き）だけ → 人は左へ動き出す` : 'つり合い（どちらも同じ物体にはたらく）', hid);
  hideable($('calc').querySelector('span'), '作用・反作用（はたらく物体がちがう。同じ大きさ・逆向き）', hid);
  redraw();
}
$('checkBtn').addEventListener('click', () => { state.checked = true; update(); });
document.querySelectorAll('#sceneSeg button').forEach((b) => b.addEventListener('click', () => { state.s = b.dataset.s; state.picked.clear(); state.checked = false; update(); }));
$('mR').addEventListener('input', (e) => { state.m = Number(e.target.value); update(); });
$('fR').addEventListener('input', (e) => { state.F = Number(e.target.value); update(); });
$('pairChk').addEventListener('change', (e) => { state.pair = e.target.checked; update(); });
$('balChk').addEventListener('change', (e) => { state.bal = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('action-reaction', (v, { entered }) => {
  if (entered) { if (SC[v.scene]) state.s = v.scene; state.picked.clear(); state.checked = false; if (v.pairs !== undefined) state.pair = !!v.pairs; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
