'use strict';

/*
 * システムの稼働率（情報Ⅱ (4)）。直列の段ごとに並列の台数と稼働率を決める。全体の稼働率を式で計算し、1 年分（8760 時間）の故障をモンテカルロで確かめる。
 */
const { $, canvas, rng, num, duration } = window.Kit;
const { hideable, redrawer, COLORS, FONT } = window.Plot;
const state = { st: [{ name: '回線', n: 1, a: 99.5 }, { name: 'Web サーバ', n: 1, a: 99 }, { name: 'データベース', n: 1, a: 98 }], broken: new Set(), sim: null, seed: 1 };
const lesson = { answer: 'show' };
const cv = $('cv');
const stageA = (s) => 1 - (1 - s.a / 100) ** s.n;
const totalA = () => state.st.reduce((p, s) => p * stageA(s), 1);
let hits = [];
function draw() {
  const { ctx, W, H } = canvas(cv); hits = [];
  const L = 60, R = W - 60, gap = (R - L) / state.st.length, cy = H / 2;
  const alive = (i) => { for (let k = 0; k < state.st[i].n; k++) if (!state.broken.has(`${i}:${k}`)) return true; return false; };
  const up = state.st.every((_, i) => alive(i));
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = up ? COLORS.second : COLORS.red; ctx.beginPath(); ctx.moveTo(44, cy); ctx.lineTo(L, cy); ctx.moveTo(R, cy); ctx.lineTo(W - 44, cy); ctx.stroke();
  ctx.fillStyle = COLORS.ink; ctx.font = `700 12px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('利用者', 22, cy); ctx.fillText(up ? '動く' : '止まる', W - 22, cy);
  state.st.forEach((s, i) => {
    const x0 = L + i * gap, x1 = x0 + gap, mx = (x0 + x1) / 2, bw = Math.min(gap * 0.56, 110), bh = Math.min(34, (H - 50) / Math.max(1, s.n) - 6), tot = s.n * (bh + 6);
    ctx.fillStyle = COLORS.soft; ctx.font = `11px ${FONT}`; ctx.fillText(`${s.name}（${(stageA(s) * 100).toFixed(4).replace(/0+$/, '').replace(/\.$/, '')}%）`, mx, 12);
    const ok = alive(i);
    for (let k = 0; k < s.n; k++) {
      const y = cy - tot / 2 + k * (bh + 6) + 3, bad = state.broken.has(`${i}:${k}`), mid = y + bh / 2;
      ctx.strokeStyle = bad ? '#e5b3a8' : ok ? COLORS.second : '#c9ced4'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0, cy); ctx.lineTo(mx - bw / 2 - 10, cy); ctx.lineTo(mx - bw / 2 - 10, mid); ctx.lineTo(mx - bw / 2, mid); ctx.moveTo(mx + bw / 2, mid); ctx.lineTo(mx + bw / 2 + 10, mid); ctx.lineTo(mx + bw / 2 + 10, cy); ctx.lineTo(x1, cy); ctx.stroke(); ctx.lineWidth = 1;
      ctx.fillStyle = bad ? '#fdeee6' : '#fff'; ctx.strokeStyle = bad ? COLORS.red : COLORS.ink; ctx.beginPath(); ctx.roundRect(mx - bw / 2, y, bw, bh, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = bad ? COLORS.red : COLORS.ink; ctx.font = `11px ${FONT}`; ctx.fillText(bad ? '故障' : `${s.name.slice(0, 5)} ${k + 1}`, mx, mid);
      hits.push({ key: `${i}:${k}`, x: mx - bw / 2, y, w: bw, h: bh });
    }
  });
}
const redraw = redrawer(draw);
function renderStages() {
  $('stages').innerHTML = '<div class="label">各部分の台数と、1 台の稼働率</div>' + state.st.map((s, i) => `<div><b>${s.name}</b></div><div class="slider"><span class="name">台数</span><input type="range" id="n${i}" min="1" max="4" step="1" data-int aria-label="${s.name}の台数"><span class="val" id="nv${i}"></span></div><div class="slider"><span class="name">稼働率</span><input type="range" id="a${i}" min="90" max="99.99" step="0.01" data-snap="95,99,99.5,99.9" aria-label="${s.name}の稼働率"><span class="val" id="av${i}"></span></div>`).join('');
  state.st.forEach((s, i) => { $(`n${i}`).addEventListener('input', (e) => { s.n = Math.round(Number(e.target.value)); state.broken.clear(); state.sim = null; update(); }); $(`a${i}`).addEventListener('input', (e) => { s.a = Number(e.target.value); state.sim = null; update(); }); });
}
function simulate() { const R = rng(state.seed++), parts = []; state.st.forEach((s) => { for (let k = 0; k < s.n; k++) parts.push({ stage: s, a: s.a / 100 }); }); let down = 0; const hours = 8760; for (let t = 0; t < hours; t++) { const up = state.st.every((s) => { for (let k = 0; k < s.n; k++) if (R() < s.a / 100) return true; return false; }); if (!up) down++; } state.sim = down; update(); }
function update() {
  state.st.forEach((s, i) => { $(`n${i}`).value = s.n; $(`nv${i}`).textContent = `${s.n} 台`; $(`a${i}`).value = s.a; $(`av${i}`).textContent = `${s.a}%`; });
  const A = totalA(), hidden = lesson.answer !== 'show', count = state.st.reduce((a, s) => a + s.n, 0), up = state.st.every((s, i) => { for (let k = 0; k < s.n; k++) if (!state.broken.has(`${i}:${k}`)) return true; return false; });
  hideable($('total'), `${(A * 100).toFixed(4)}%`, hidden); hideable($('down'), duration((1 - A) * 8760 * 3600), hidden);
  $('simR').textContent = state.sim === null ? '—' : `${state.sim} 時間 止まった`; $('cost').textContent = `${count} 台`;
  $('service').textContent = up ? 'サービスは動いている' : 'サービスは止まっている'; $('service').className = `pill ${up ? 'ok' : 'warn'}`;
  $('calc').innerHTML = state.st.map((s) => `${s.name}：1 − (1 − ${(s.a / 100).toFixed(4)})<sup>${s.n}</sup> ＝ ${stageA(s).toFixed(6)}`).join('<br>') + `<br>全体：${state.st.map((s) => stageA(s).toFixed(4)).join(' × ')} ＝ <b>${A.toFixed(6)}</b>`;
  $('goal').innerHTML = A >= 0.9999 ? `<span class="pill ok">達成！</span> ${count} 台で ${(A * 100).toFixed(4)}%` : `今は ${(A * 100).toFixed(2)}%。あと少しの部分に台数を足そう。`;
  redraw();
}
$('simBtn').addEventListener('click', simulate);
$('repairBtn').addEventListener('click', () => { state.broken.clear(); update(); });
cv.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, h = hits.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h); if (h) { if (state.broken.has(h.key)) state.broken.delete(h.key); else state.broken.add(h.key); update(); } });
new ResizeObserver(redraw).observe(cv);
renderStages(); update();
window.Steps.init('system-availability', (v, { entered }) => {
  if (entered) { state.st.forEach((s, i) => { const n = num(v[`n${i}`]), a = num(v[`a${i}`]); if (n) s.n = n; if (a) s.a = a; }); state.broken.clear(); state.sim = null; }
  lesson.answer = v.answer;
  update();
});
