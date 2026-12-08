'use strict';

/*
 * 鍵は何本いる？ n 人が 1 対 1 で秘密の通信をするとき、共通鍵暗号では 2 人の組ごとに 1 本（n(n−1)÷2 本）、公開鍵暗号では 1 人 1 組（2n 本）の鍵がいる。
 * 人を円にならべ、共通鍵は 2 人を結ぶ線、公開鍵は 1 人ずつの錠（公開鍵）と鍵（秘密鍵）で表す。人をおすとその人の持つ鍵、「もれたら」でその人の鍵がもれたときに読まれる通信を見せる。
 */
const { $, canvas, seg } = window.Kit;
const { redrawer } = window.Plot;
const state = { mode: 'common', n: 4, sel: 0, leak: false, added: false };
const lesson = { answer: 'show' };
const cv = $('cv'), gcv = $('gcv');
const RED = '#d0402b', GREEN = '#23885b', BLUE = '#1f6fd1', GOLD = '#c99a1c', GRAY = '#5b6672';
const pairs = (n) => (n * (n - 1)) / 2;
const nf = (v) => v.toLocaleString();
let pts = [];

function lockIcon(ctx, x, y, s, color) {
  ctx.strokeStyle = color; ctx.lineWidth = Math.max(1, s * 0.18); ctx.beginPath(); ctx.arc(x, y - s * 0.25, s * 0.32, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = color; ctx.fillRect(x - s * 0.48, y - s * 0.25, s * 0.96, s * 0.72);
}
function keyIcon(ctx, x, y, s, color) {
  ctx.strokeStyle = color; ctx.lineWidth = Math.max(1, s * 0.2); ctx.beginPath(); ctx.arc(x - s * 0.3, y, s * 0.26, 0, 7); ctx.moveTo(x - s * 0.04, y); ctx.lineTo(x + s * 0.55, y); ctx.moveTo(x + s * 0.4, y); ctx.lineTo(x + s * 0.4, y + s * 0.25); ctx.stroke();
}

function draw() {
  const { ctx, W, H } = canvas(cv), n = state.n, cx = W / 2, cy = H / 2, R = Math.min(W, H) * (state.mode === 'public' ? 0.36 : 0.4), dot = Math.max(4, Math.min(14, 170 / n));
  pts = Array.from({ length: n }, (_, i) => { const t = -Math.PI / 2 + (i / n) * Math.PI * 2; return [cx + R * Math.cos(t), cy + R * Math.sin(t)]; });
  const sel = state.sel < n ? state.sel : -1, newest = state.added ? n - 1 : -1;
  if (state.mode === 'common') {
    const thin = n > 30 ? 0.5 : n > 12 ? 0.8 : 1.4;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const mine = sel === i || sel === j, isNew = i === newest || j === newest;
      ctx.strokeStyle = mine ? (state.leak ? RED : GOLD) : isNew ? BLUE : 'rgba(91,102,114,0.35)';
      ctx.lineWidth = mine || isNew ? thin + 1.4 : thin;
      ctx.beginPath(); ctx.moveTo(...pts[i]); ctx.lineTo(...pts[j]); ctx.stroke();
    }
  } else {
    // 真ん中の「公開の掲示板」に全員の公開鍵（錠）をならべる
    const bw = R * 0.95, bh = R * 0.6;
    ctx.fillStyle = '#f3f6f9'; ctx.strokeStyle = '#c3ccd5'; ctx.lineWidth = 1; ctx.beginPath(); ctx.roundRect(cx - bw / 2, cy - bh / 2, bw, bh, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = GRAY; ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText('公開の掲示板（だれが見てもよい）', cx, cy - bh / 2 + 4);
    const cols = Math.ceil(Math.sqrt(n * 2)), rows = Math.ceil(n / cols), cw = (bw - 16) / cols, ch = (bh - 24) / Math.max(rows, 1), s = Math.min(cw, ch) * 0.55;
    for (let i = 0; i < n; i++) { const x = cx - bw / 2 + 8 + cw * ((i % cols) + 0.5), y = cy - bh / 2 + 20 + ch * (Math.floor(i / cols) + 0.5); lockIcon(ctx, x, y, s, i === sel ? BLUE : GREEN); }
    if (sel >= 0) { ctx.strokeStyle = BLUE; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.2; for (let i = 0; i < n; i++) if (i !== sel) { ctx.beginPath(); ctx.moveTo(...pts[i]); ctx.lineTo(...pts[sel]); ctx.stroke(); } ctx.setLineDash([]); }
  }
  pts.forEach(([x, y], i) => {
    const on = i === sel;
    ctx.fillStyle = on ? (state.leak ? RED : '#1f2933') : i === newest ? BLUE : '#9aa5b1';
    ctx.beginPath(); ctx.arc(x, y, on ? dot + 2 : dot, 0, 7); ctx.fill();
    if (state.mode === 'public') { const ox = (x - cx) / R, oy = (y - cy) / R, s = Math.max(7, dot * 0.9); keyIcon(ctx, x + ox * (dot + s), y + oy * (dot + s), s, on && state.leak ? RED : GOLD); }
    if (n <= 16) { ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.round(dot * 1.05)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(i + 1), x, y + 1); }
  });
}

function drawGraph() {
  const { ctx, W, H } = canvas(gcv), hide = lesson.answer !== 'show', L = 44, Rr = W - 10, T = 12, B = H - 26, xmax = 60, ymax = pairs(xmax);
  const X = (v) => L + ((v - 0) / xmax) * (Rr - L), Y = (v) => B - (v / ymax) * (B - T);
  ctx.strokeStyle = '#e6e9ed'; ctx.fillStyle = GRAY; ctx.font = '10px sans-serif'; ctx.lineWidth = 1;
  for (let v = 0; v <= ymax; v += 500) { ctx.beginPath(); ctx.moveTo(L, Y(v)); ctx.lineTo(Rr, Y(v)); ctx.stroke(); ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(String(v), L - 4, Y(v)); }
  ctx.textAlign = 'center'; ctx.textBaseline = 'top'; for (let v = 0; v <= xmax; v += 10) ctx.fillText(String(v), X(v), B + 3); ctx.fillText('人数 n', (L + Rr) / 2, B + 13);
  ctx.textAlign = 'left'; ctx.fillText('本', 4, 0);
  ctx.strokeStyle = '#9aa5b1'; ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, B); ctx.lineTo(Rr, B); ctx.stroke();
  const line = (f, c) => { ctx.strokeStyle = c; ctx.lineWidth = 2.2; ctx.beginPath(); for (let v = 2; v <= xmax; v++) { if (v === 2) ctx.moveTo(X(v), Y(f(v))); else ctx.lineTo(X(v), Y(f(v))); } ctx.stroke(); ctx.lineWidth = 1; };
  if (!hide) { line(pairs, RED); line((v) => 2 * v, GREEN); }
  const n = state.n;
  ctx.strokeStyle = BLUE; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(X(n), T); ctx.lineTo(X(n), B); ctx.stroke(); ctx.setLineDash([]);
  if (!hide) { [[pairs(n), RED], [2 * n, GREEN]].forEach(([v, c]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(X(n), Y(v), 4.5, 0, 7); ctx.fill(); }); }
}
const redraw = redrawer(() => { draw(); drawGraph(); });

function render() {
  const n = state.n, hide = lesson.answer !== 'show', c = pairs(n), p = 2 * n, sel = state.sel < n ? state.sel + 1 : null;
  $('nR').value = n; $('nV').textContent = `${n} 人`;
  window.Plot.hideable($('cBig'), `${nf(c)} 本`, hide);
  window.Plot.hideable($('pBig'), `${nf(p)} 本`, hide);
  window.Plot.hideable($('cCalc'), `${n} × ${n - 1} ÷ 2 ＝ ${nf(c)}<br><span class="note">1 人が持つのは ${n - 1} 本</span>`, hide);
  window.Plot.hideable($('pCalc'), `${n} 人 × 2 本 ＝ ${nf(p)}<br><span class="note">1 人が持つ秘密は自分の秘密鍵 1 本だけ</span>`, hide);
  let m = '';
  if (hide) m = `${n} 人なら、それぞれ何本？ 予想してから数字をおして開こう。`;
  else if (state.leak && sel) m = state.mode === 'common'
    ? `<span class="pill warn">${sel} さんの鍵がもれた</span> ${sel} さんが持つ ${n - 1} 本の鍵がすべてもれる。${sel} さんと話す <b>${n - 1} 人全員</b>が鍵を作り直す必要がある。`
    : `<span class="pill warn">${sel} さんの秘密鍵がもれた</span> 読まれるのは ${sel} さんあての通信だけ。作り直すのは ${sel} さんの <b>1 組だけ</b>で、ほかの ${n - 1} 人は何もしなくてよい。`;
  else if (state.added) m = `1 人ふえて ${n} 人になった。共通鍵は <b>${n - 1} 本</b>（青い線）ふえ、公開鍵は <b>2 本</b>ふえるだけ。`;
  else if (c > p) m = `共通鍵は公開鍵の <b>${(c / p).toFixed(1)} 倍</b>。人数が 2 倍になると、共通鍵はおよそ 4 倍、公開鍵は 2 倍になる。`;
  else m = `${n} 人なら共通鍵のほうが少ない（${nf(c)} 本と ${nf(p)} 本）。人数が多いとどうなる？`;
  $('msg').innerHTML = m;
  $('hint').textContent = state.mode === 'common' ? `線 1 本が共通鍵 1 本。${sel ? `${sel} さんの鍵は金色（${n - 1} 本）。` : ''}人をおすと、その人が持つ鍵が色でわかる。` : `緑の錠が公開鍵（掲示板に出してよい）、金の鍵が秘密鍵（本人だけ）。${sel ? `青い点線は、みんなが ${sel} さんの公開鍵で閉めて ${sel} さんに送るようす。` : ''}`;
  redraw();
}

const setMode = seg('modeSeg', (v) => { state.mode = v; state.added = false; render(); });
$('nR').addEventListener('input', (e) => { state.n = Math.round(Number(e.target.value)); state.added = false; render(); });
$('addBtn').addEventListener('click', () => { if (state.n >= 60) return; state.n++; state.added = true; render(); });
$('leakChk').addEventListener('change', (e) => { state.leak = e.target.checked; render(); });
cv.addEventListener('click', (e) => {
  const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  let best = -1, bd = 1e9; pts.forEach(([px, py], i) => { const d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; best = i; } });
  if (best >= 0 && bd < 30) { state.sel = best; render(); }
});
new ResizeObserver(redraw).observe(cv); new ResizeObserver(redraw).observe(gcv);
render();
window.Steps.init('key-count', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (v.mode) { state.mode = v.mode; setMode(v.mode); }
    if (v.n !== '' && v.n != null && Number.isFinite(Number(v.n))) state.n = Math.max(2, Math.min(60, Math.round(Number(v.n))));
    if (v.leak) { state.leak = v.leak === 'on'; $('leakChk').checked = state.leak; }
    state.added = false;
  }
  render();
});
