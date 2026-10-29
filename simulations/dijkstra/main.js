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
 * 最短経路（ダイクストラ法）（情報Ⅰ (3)）
 * 8 地点の地図（辺の長さは 1〜9）。パズル：S から G まで、となりの地点をクリックしてつなぐ。
 * dijk：1 手ごとに「未確定でいちばん近い地点を確定 → となりを更新」を見せる。
 */

const NODES = [['S', 0.06, 0.5], ['A', 0.28, 0.18], ['B', 0.3, 0.55], ['C', 0.25, 0.88], ['D', 0.55, 0.3], ['E', 0.56, 0.75], ['F', 0.78, 0.15], ['G', 0.93, 0.55]];
const EDGES = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 4], [2, 4], [2, 5], [3, 5], [4, 5], [4, 6], [4, 7], [5, 7], [6, 7], [1, 6]];
const state = { mode: 'puzzle', w: [4, 2, 5, 1, 7, 8, 6, 2, 3, 2, 6, 7, 2, 9], path: [0], k: 0 };
const lesson = { answer: 'show', lock: false };
const adj = (i) => EDGES.map((e, k) => (e[0] === i ? [e[1], state.w[k]] : e[1] === i ? [e[0], state.w[k]] : null)).filter(Boolean);
const wOf = (a, b) => { const k = EDGES.findIndex((e) => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a)); return k < 0 ? null : state.w[k]; };
function dijkstra() { const n = NODES.length, d = Array(n).fill(Infinity), prev = Array(n).fill(-1), done = Array(n).fill(false), ev = []; d[0] = 0; ev.push({ d: [...d], done: [...done], cur: -1, upd: [] }); for (let t = 0; t < n; t++) { let u = -1; for (let i = 0; i < n; i++) if (!done[i] && (u < 0 || d[i] < d[u])) u = i; if (u < 0 || d[u] === Infinity) break; done[u] = true; const upd = []; for (const [v, w] of adj(u)) if (!done[v] && d[u] + w < d[v]) { d[v] = d[u] + w; prev[v] = u; upd.push(v); } ev.push({ d: [...d], done: [...done], cur: u, upd, prev: [...prev] }); } return ev; }
let EV = dijkstra(), geo = null;
const best = () => { const e = EV.at(-1), p = [7]; while (p[0] !== 0 && e.prev[p[0]] >= 0) p.unshift(e.prev[p[0]]); return { d: e.d[7], p }; };
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), P = NODES.map(([, x, y]) => [30 + x * (W - 60), 24 + y * (H - 48)]), e = state.mode === 'dijk' ? EV[Math.min(state.k, EV.length - 1)] : null, B = best(), onBest = new Set(B.p.slice(1).map((v, i) => `${B.p[i]}-${v}`)), onPath = new Set(state.path.slice(1).map((v, i) => `${state.path[i]}-${v}`)), finished = state.mode === 'puzzle' && state.path.at(-1) === 7;
  geo = { P };
  EDGES.forEach(([a, b], k) => { const key1 = `${a}-${b}`, key2 = `${b}-${a}`, inP = onPath.has(key1) || onPath.has(key2), inB = (onBest.has(key1) || onBest.has(key2)) && ((state.mode === 'dijk' && state.k >= EV.length - 1 && !hidden) || (finished && !hidden)); ctx.strokeStyle = inP ? COLORS.red : inB ? '#2e9e5b' : '#9aa5b1'; ctx.lineWidth = inP ? 6 : inB ? 6 : 3; ctx.beginPath(); ctx.moveTo(...P[a]); ctx.lineTo(...P[b]); ctx.stroke(); const mx = (P[a][0] + P[b][0]) / 2, my = (P[a][1] + P[b][1]) / 2; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(mx, my, 11, 0, 7); ctx.fill(); ctx.fillStyle = '#1f2933'; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(String(state.w[k]), mx, my + 5); });
  NODES.forEach(([n], i) => { const [x, y] = P[i], dn = e && e.done[i], cur = e && e.cur === i, up = e && e.upd.includes(i), last = state.mode === 'puzzle' && state.path.at(-1) === i; ctx.fillStyle = cur ? COLORS.red : dn ? 'rgba(46,158,91,0.8)' : up ? '#e8b830' : last ? '#fff3c4' : '#fff'; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 20, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = cur || dn ? '#fff' : '#1f2933'; ctx.font = `700 15px ${FONT}`; ctx.fillText(n, x, y + 5);
    if (e) { const v = e.d[i]; ctx.fillStyle = '#1f2933'; ctx.font = `700 12px ${FONT}`; ctx.fillText(v === Infinity ? '∞' : String(v), x, y - 26); } });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', dijk = state.mode === 'dijk', len = state.path.slice(1).reduce((s, v, i) => s + wOf(state.path[i], v), 0), B = best(), finished = state.path.at(-1) === 7, e = EV[Math.min(state.k, EV.length - 1)];
  $('modeSel').value = state.mode; $('modeSel').disabled = lesson.lock; $('stepBtn').hidden = !dijk; $('undoBtn').hidden = dijk; $('stepBtn').disabled = state.k >= EV.length - 1;
  if (dijk) { $('tbl').innerHTML = `<tr><th>地点</th>${NODES.map(([n]) => `<th>${n}</th>`).join('')}</tr><tr><td>道のり</td>${e.d.map((v, i) => `<td style="${e.done[i] ? 'color:#2e9e5b;font-weight:700' : e.upd.includes(i) ? 'color:#c58a00;font-weight:700' : ''}">${v === Infinity ? '∞' : v}</td>`).join('')}</tr>`; $('calc').innerHTML = `${state.k === 0 ? 'S の道のりを 0、ほかを ∞（まだわからない）にする' : `${NODES[e.cur][0]} を確定（道のり ${e.d[e.cur]}）${e.upd.length ? `。${e.upd.map((v) => NODES[v][0]).join('・')} の記録を短く書きかえ` : ''}`}<br>S → G の最短：<b></b>`; hideable($('calc').querySelector('b'), `${B.d}（${B.p.map((i) => NODES[i][0]).join(' → ')}）`, hidden && state.k < EV.length - 1); }
  else { $('tbl').innerHTML = `<tr><th>いまの道</th></tr><tr><td>${state.path.map((i) => NODES[i][0]).join(' → ')}</td></tr>`; $('calc').innerHTML = `いまの道のり：${len}${finished ? (len === B.d ? '<br><b style="color:#2e9e5b">いちばん短い道！</b>' : '<br><span style="color:#d0402b">G に着いた。もっと短い道はある？</span>') : ''}<br>最短の道のり：<b></b>`; hideable($('calc').querySelectorAll('b')[finished && len === B.d ? 1 : 0], `${B.d}（${B.p.map((i) => NODES[i][0]).join(' → ')}）`, hidden && !(finished && len === B.d)); }
  redraw();
}
cv.addEventListener('click', (ev) => { if (state.mode !== 'puzzle' || !geo) return; const r = cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, i = geo.P.findIndex(([px, py]) => Math.hypot(px - x, py - y) < 24); if (i < 0) return; const last = state.path.at(-1); if (last === 7) return; if (wOf(last, i) !== null && !state.path.includes(i)) { state.path.push(i); update(); } });
$('undoBtn').addEventListener('click', () => { if (state.path.length > 1) state.path.pop(); update(); });
$('stepBtn').addEventListener('click', () => { state.k = Math.min(EV.length - 1, state.k + 1); update(); });
$('newBtn').addEventListener('click', () => { state.w = EDGES.map(() => 1 + Math.floor(Math.random() * 9)); EV = dijkstra(); state.path = [0]; state.k = 0; update(); });
$('modeSel').addEventListener('change', (e) => { state.mode = e.target.value; state.path = [0]; state.k = 0; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('dijkstra', (v, { entered }) => {
  if (entered) { if (v.mode === 'puzzle' || v.mode === 'dijk') state.mode = v.mode; state.path = [0]; state.k = 0; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
