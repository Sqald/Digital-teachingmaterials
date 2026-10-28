'use strict';

const { hideable, COLORS, FONT, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const cv = $('plane'), ctx = cv.getContext('2d');
const setup = () => { const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, r.width, r.height); return [r.width, r.height]; };
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const slider = (id, key, state, upd, f = Number) => $(id).addEventListener('input', (e) => { state[key] = f(Number(e.target.value)); upd(); });
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const lcm = (a, b) => (a / gcd(a, b)) * b;
const fr = (n, d) => { if (d < 0) { n = -n; d = -d; } return d === 1 ? String(n) : `${n}/${d}`; };
const red = (n, d) => { const g = gcd(n, d); return [n / g, d / g]; };

/*
 * 並べ方と組み合わせ方（算数 小6）
 * 並べ方：n こから k こを順に並べる（樹形図。葉が 30 こをこえるときは 1 番目が A のえだだけかいて「× n」）。
 * 組み合わせ方：k＝2 なら対戦表、それ以外は並べ方の一覧の中で同じ組をうすくして重なりを見せる。
 */

const ITEMS = { card: ['1', '2', '3', '4', '5'], team: ['A', 'B', 'C', 'D', 'E'], fruit: ['りんご', 'みかん', 'もも', 'ぶどう', 'なし'] };
const COL = ['#d0402b', '#1f7ad1', '#2e9e5b', '#e8b830', '#7c4db8'];
const state = { mode: 'perm', n: 4, k: 2, item: 'card' };
const lesson = { answer: 'show', lock: false };
const perms = (n, k) => { const out = []; const rec = (cur) => { if (cur.length === k) { out.push(cur); return; } for (let i = 0; i < n; i++) if (!cur.includes(i)) rec([...cur, i]); }; rec([]); return out; };
const fact = (n, k) => { let p = 1; for (let i = 0; i < k; i++) p *= n - i; return p; };
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), { n, k, mode } = state, it = ITEMS[state.item], name = (i) => it[i];
  const chip = (x, y, i, dim) => { ctx.globalAlpha = dim ? 0.25 : 1; ctx.fillStyle = COL[i]; ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `700 ${it[i].length > 1 ? 9 : 12}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(it[i].length > 2 ? it[i].slice(0, 2) : it[i], x, y + 0.5); ctx.textBaseline = 'alphabetic'; ctx.globalAlpha = 1; };
  if (mode === 'perm' || (mode === 'comb' && k !== 2)) {
    const all = perms(n, k), part = all.length > 30, P = part ? all.filter((p) => p[0] === 0) : all, rowH = Math.min(26, (H - 40) / P.length), colW = Math.min(110, (W - 140) / k), seen = new Set();
    ctx.fillStyle = '#5b6672'; ctx.font = `12px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(part ? `1 番目が ${name(0)} のえだだけ（ほかも同じ形で × ${n}）` : mode === 'perm' ? '樹形図' : '並べ方の一覧（同じ組み合わせはうすく）', 10, 16);
    // 樹形図：各段の同じ先頭部分は 1 回だけかく
    const ypos = (r) => 30 + (r + 0.5) * rowH;
    const dup = P.map((p) => { const key = [...p].sort().join(), d = seen.has(key); seen.add(key); return d; }); seen.clear();
    for (let lev = 0; lev < k; lev++) {
      let r = 0; while (r < P.length) { let r2 = r; while (r2 + 1 < P.length && P[r2 + 1].slice(0, lev + 1).join() === P[r].slice(0, lev + 1).join()) r2++; const y = (ypos(r) + ypos(r2)) / 2, x = 30 + lev * colW;
        if (lev > 0) { let p0 = r; while (p0 > 0 && P[p0 - 1].slice(0, lev).join() === P[r].slice(0, lev).join()) p0--; let p1 = r; while (p1 + 1 < P.length && P[p1 + 1].slice(0, lev).join() === P[r].slice(0, lev).join()) p1++; ctx.strokeStyle = '#9aa5b1'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(30 + (lev - 1) * colW + 12, (ypos(p0) + ypos(p1)) / 2); ctx.lineTo(x - 12, y); ctx.stroke(); }
        chip(x, y, P[r][lev], mode === 'comb' && lev === k - 1 && dup[r]); r = r2 + 1; }
    }
    if (mode === 'comb') { let c = 0; P.forEach((p, r) => { if (!dup[r]) c++; ctx.fillStyle = dup[r] ? '#9aa5b1' : '#1f2933'; ctx.font = `12px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(dup[r] ? '（重なり）' : hidden ? '' : `${c} 通りめ`, 30 + k * colW - 10, ypos(r) + 4); }); }
    else if (!hidden) P.forEach((p, r) => { ctx.fillStyle = '#5b6672'; ctx.font = `12px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(p.map(name).join(' → '), 30 + k * colW - 10, ypos(r) + 4); });
  } else {
    const cs = Math.min(56, (H - 60) / (n + 1), (W - 60) / (n + 1)), x0 = (W - cs * (n + 1)) / 2, y0 = 30; let cnt = 0;
    ctx.fillStyle = '#5b6672'; ctx.font = `12px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText('対戦表：○ は 1 通り、ななめと左下は同じ組なので数えない', 10, 16);
    for (let i = 0; i < n; i++) { chip(x0 + cs * (i + 1.5), y0 + cs / 2, i); chip(x0 + cs / 2, y0 + cs * (i + 1.5), i); }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = x0 + cs * (j + 1), y = y0 + cs * (i + 1); ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1; ctx.strokeRect(x, y, cs, cs); if (i === j) { ctx.fillStyle = '#d9dee3'; ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2); } else if (j > i) { cnt++; ctx.fillStyle = COLORS.red; ctx.font = `700 ${cs * 0.4}px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(hidden ? '○' : String(cnt), x + cs / 2, y + cs * 0.62); } else { ctx.fillStyle = '#c5ccd3'; ctx.font = `${cs * 0.3}px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('×', x + cs / 2, y + cs * 0.6); } }
  }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { n, k, mode } = state, P = fact(n, k), f = fact(k, k), C = P / f, steps = Array.from({ length: k }, (_, i) => n - i).join(' × ');
  $('modeSel').value = mode; $('itemSel').value = state.item; $('nR').value = n; $('nV').textContent = n; $('kR').max = n; $('kR').value = k; $('kV').textContent = k; $('modeSel').disabled = $('nR').disabled = lesson.lock;
  $('calc').innerHTML = `${n} こから ${k} こ${mode === 'perm' ? 'を並べる' : 'をえらぶ'}<br>数：<b></b>`;
  hideable($('calc').querySelector('b'), mode === 'perm' ? `${steps} ＝ ${P} 通り` : `並べ方 ${P} 通りのうち、同じ組み合わせが ${f} 通りずつ重なる → ${P} ÷ ${f} ＝ ${C} 通り`, hidden);
  redraw();
}
slider('nR', 'n', state, () => { state.k = Math.min(state.k, state.n); update(); }, Math.round); slider('kR', 'k', state, update, Math.round);
$('modeSel').addEventListener('change', (e) => { state.mode = e.target.value; update(); });
$('itemSel').addEventListener('change', (e) => { state.item = e.target.value; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('arrangements', (v, { entered }) => {
  if (entered) { if (v.mode === 'perm' || v.mode === 'comb') state.mode = v.mode; if (ITEMS[v.item]) state.item = v.item; if (num(v.n) !== null) state.n = Math.max(2, Math.min(5, Math.round(num(v.n)))); if (num(v.k) !== null) state.k = Math.max(1, Math.min(state.n, Math.round(num(v.k)))); state.k = Math.min(state.k, state.n); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
