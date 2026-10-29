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
 * 論理回路（AND・OR・NOT）（情報Ⅰ (3)）
 * basic：1 つのゲート。puzzle：ゲート①(A,B)・ゲート②(A,B) → ゲート③(①,②) の形で、お題の真理値表になるようにゲートを選ぶ。
 * adder：半加算器（S ＝ A XOR B、C ＝ A AND B）。
 */

const G = { AND: (a, b) => a & b, OR: (a, b) => a | b, NOT: (a) => 1 - a, NAND: (a, b) => 1 - (a & b), NOR: (a, b) => 1 - (a | b), XOR: (a, b) => a ^ b };
const Q = { XOR: { f: (a, b) => a ^ b, name: 'XOR（ちがうときだけ 1）' }, XNOR: { f: (a, b) => 1 - (a ^ b), name: '同じときだけ 1' }, NOR: { f: (a, b) => 1 - (a | b), name: 'どちらも 0 のときだけ 1' } };
const state = { mode: 'puzzle', g: 'AND', q: 'XOR', g1: 'AND', g2: 'OR', g3: 'AND', a: 1, b: 0 };
const lesson = { answer: 'show', lock: false };
const PZ_OPTS = ['AND', 'OR', 'NAND', 'NOR', 'NOT'];
const out3 = (a, b) => { const x = G[state.g1](a, b), y = G[state.g2](a, b); return { x, y, z: state.g3 === 'NOT' ? G.NOT(x) : G[state.g3](x, y) }; };
const solve = (q) => { const rows = [[0, 0], [0, 1], [1, 0], [1, 1]], two = PZ_OPTS.filter((x) => x !== 'NOT'); for (const g3 of PZ_OPTS) for (const g1 of two) for (const g2 of g3 === 'NOT' ? [two[0]] : two) if (rows.every(([a, b]) => { const x = G[g1](a, b), y = G[g2](a, b); return (g3 === 'NOT' ? G.NOT(x) : G[g3](x, y)) === Q[q].f(a, b); })) return `① ${g1}、② ${g3 === 'NOT' ? '（使わない）' : g2}、③ ${g3}`; return '（この形ではつくれない）'; };
let geo = null;
function gate(type, x, y, w, h, val) {
  ctx.lineWidth = 2.5; ctx.strokeStyle = '#1f2933'; ctx.fillStyle = val ? '#fff3c4' : '#fff';
  const base = type.replace(/^N(?=AND|OR)/, ''), bub = /^N(AND|OR)|NOT/.test(type); ctx.beginPath();
  if (base === 'AND') { ctx.moveTo(x, y); ctx.lineTo(x + w * 0.5, y); ctx.arc(x + w * 0.5, y + h / 2, h / 2, -Math.PI / 2, Math.PI / 2); ctx.lineTo(x, y + h); ctx.closePath(); }
  else if (base === 'OR' || base === 'XOR') { ctx.moveTo(x, y); ctx.quadraticCurveTo(x + w * 0.7, y, x + w, y + h / 2); ctx.quadraticCurveTo(x + w * 0.7, y + h, x, y + h); ctx.quadraticCurveTo(x + w * 0.3, y + h / 2, x, y); }
  else { ctx.moveTo(x, y); ctx.lineTo(x + w * 0.85, y + h / 2); ctx.lineTo(x, y + h); ctx.closePath(); }
  ctx.fill(); ctx.stroke();
  if (base === 'XOR') { ctx.beginPath(); ctx.moveTo(x - 8, y); ctx.quadraticCurveTo(x - 8 + w * 0.3, y + h / 2, x - 8, y + h); ctx.stroke(); }
  if (bub) { ctx.beginPath(); ctx.arc(x + (type === 'NOT' ? w * 0.85 : w) + 6, y + h / 2, 6, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = '#1f2933'; ctx.font = `700 12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(type, x + w * 0.4, y + h / 2 + 4);
  return [x + w + (bub ? 12 : 0), y + h / 2];
}
function wire(pts, v) { ctx.strokeStyle = v ? COLORS.red : '#9aa5b1'; ctx.lineWidth = v ? 3.5 : 2.5; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.stroke(); }
function sw(x, y, name, v) { ctx.fillStyle = v ? COLORS.red : '#fff'; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x - 22, y - 16, 44, 32, 8); ctx.fill(); ctx.stroke(); ctx.fillStyle = v ? '#fff' : '#1f2933'; ctx.font = `700 15px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(`${name}=${v}`, x, y + 5); }
function lamp(x, y, name, v, hid) { ctx.fillStyle = hid ? '#d9dee3' : v ? '#f7c948' : '#3b4a5a'; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 16, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#1f2933'; ctx.font = `700 14px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(hid ? `${name}=?` : `${name}=${v}`, x + 22, y + 5); }
function draw() {
  const [W, H] = setup(), { a, b } = state, xa = 50, ya = H * 0.3, yb = H * 0.7; geo = { xa, ya, yb };
  sw(xa, ya, 'A', a); sw(xa, yb, 'B', b);
  if (state.mode === 'basic') { const t = state.g, gx = W * 0.42, gy = H / 2 - 30, o = G[t](a, b); wire([[xa + 22, ya], [gx - 30, ya], [gx - 30, gy + 15], [gx, gy + 15]], a); if (t !== 'NOT') wire([[xa + 22, yb], [gx - 30, yb], [gx - 30, gy + 45], [gx, gy + 45]], b); const p = gate(t, gx, gy, 80, 60, o); wire([p, [W - 120, p[1]]], o); lamp(W - 100, p[1], '出力', o, false); return; }
  if (state.mode === 'adder') { const gx = W * 0.45, s = a ^ b, c = a & b; const branch = (y, to1, to2, v) => { wire([[xa + 22, y], [gx - 50, y], [gx - 50, to1], [gx, to1]], v); wire([[gx - 50, y], [gx - 50, to2], [gx, to2]], v); }; branch(ya, H * 0.2 + 12, H * 0.62 + 12, a); branch(yb, H * 0.2 + 36, H * 0.62 + 36, b); const p1 = gate('XOR', gx, H * 0.2, 80, 48, s), p2 = gate('AND', gx, H * 0.62, 80, 48, c); wire([p1, [W - 150, p1[1]]], s); wire([p2, [W - 150, p2[1]]], c); lamp(W - 130, p1[1], 'S（その位）', s, false); lamp(W - 130, p2[1], 'C（けた上がり）', c, false); ctx.fillStyle = '#1f2933'; ctx.font = `700 15px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(`${a} ＋ ${b} ＝ ${c}${s}（2 進数）`, W / 2, H - 12); return; }
  const { x, y, z } = out3(a, b), g1x = W * 0.32, g3x = W * 0.6, y1 = H * 0.2, y2 = H * 0.6;
  const branch = (yy, t1, t2, v) => { wire([[xa + 22, yy], [g1x - 40, yy], [g1x - 40, t1], [g1x, t1]], v); wire([[g1x - 40, yy], [g1x - 40, t2], [g1x, t2]], v); };
  branch(ya, y1 + 12, y2 + 12, a); branch(yb, y1 + 36, y2 + 36, b);
  const p1 = gate(state.g1, g1x, y1, 76, 48, x), p2 = gate(state.g2, g1x, y2, 76, 48, y), m = H * 0.4;
  wire([p1, [g3x - 30, p1[1]], [g3x - 30, m + 12], [g3x, m + 12]], x); if (state.g3 !== 'NOT') wire([p2, [g3x - 50, p2[1]], [g3x - 50, m + 36], [g3x, m + 36]], y); else wire([p2, [g3x - 50, p2[1]]], y);
  const p3 = gate(state.g3, g3x, m, 76, 48, z); wire([p3, [W - 100, p3[1]]], z); lamp(W - 80, p3[1], '出力', z, false);
}
const redraw = redrawer(draw);
function fill(sel, opts) { const v = sel.value; sel.innerHTML = opts.map(([k, n]) => `<option value="${k}">${n}</option>`).join(''); if (opts.some(([k]) => k === v)) sel.value = v; }
function update() {
  const hidden = lesson.answer !== 'show', m = state.mode, rows = [[0, 0], [0, 1], [1, 0], [1, 1]];
  $('modeSel').value = m; $('gSel').hidden = m !== 'basic'; $('qSel').hidden = m !== 'puzzle'; $('pzRow').hidden = m !== 'puzzle'; $('modeSel').disabled = $('qSel').disabled = lesson.lock;
  $('gSel').value = state.g; $('qSel').value = state.q; $('g1Sel').value = state.g1; $('g2Sel').value = state.g2; $('g3Sel').value = state.g3;
  let ok = false;
  if (m === 'basic') { $('tbl').innerHTML = `<tr><th>A</th><th>B</th><th>${state.g}</th></tr>${rows.map(([a, b], i) => `<tr${a === state.a && b === state.b ? ' style="background:#fff3c4"' : ''}><td>${a}</td><td>${b}</td><td data-r="${i}"></td></tr>`).join('')}`; rows.forEach(([a, b], i) => hideable($('tbl').querySelector(`[data-r="${i}"]`), String(G[state.g](a, b)), hidden && !(a === state.a && b === state.b))); $('judge').hidden = true; }
  else if (m === 'adder') { $('tbl').innerHTML = `<tr><th>A</th><th>B</th><th>C</th><th>S</th></tr>${rows.map(([a, b], i) => `<tr${a === state.a && b === state.b ? ' style="background:#fff3c4"' : ''}><td>${a}</td><td>${b}</td><td data-c="${i}"></td><td data-s="${i}"></td></tr>`).join('')}`; rows.forEach(([a, b], i) => { const cur = a === state.a && b === state.b; hideable($('tbl').querySelector(`[data-c="${i}"]`), String(a & b), hidden && !cur); hideable($('tbl').querySelector(`[data-s="${i}"]`), String(a ^ b), hidden && !cur); }); $('judge').hidden = true; }
  else { const f = Q[state.q].f; ok = rows.every(([a, b]) => out3(a, b).z === f(a, b)); $('tbl').innerHTML = `<tr><th>A</th><th>B</th><th>お題</th><th>いまの回路</th></tr>${rows.map(([a, b]) => { const z = out3(a, b).z, t = f(a, b); return `<tr${a === state.a && b === state.b ? ' style="background:#fff3c4"' : ''}><td>${a}</td><td>${b}</td><td><b>${t}</b></td><td style="color:${z === t ? '#2e9e5b' : '#d0402b'}">${z}</td></tr>`; }).join('')}`; $('judge').hidden = false; $('judge').innerHTML = ok ? '<b style="color:#2e9e5b">お題の真理値表になった！</b>' : `お題：${Q[state.q].name}`; }
  $('calc').innerHTML = m === 'puzzle' ? `答えの例：<b></b>` : m === 'adder' ? `${state.a} ＋ ${state.b} ＝ <b></b>（2 進数）` : `${state.g}(${state.a}, ${state.b}) ＝ <b></b>`;
  const ans = solve(state.q);
  hideable($('calc').querySelector('b'), m === 'puzzle' ? (ok ? 'できた！（ほかの組み合わせもある）' : ans) : m === 'adder' ? `${state.a & state.b}${state.a ^ state.b}` : String(G[state.g](state.a, state.b)), m === 'puzzle' ? hidden && !ok : false);
  redraw();
}
fill($('gSel'), Object.keys(G).map((k) => [k, k])); fill($('qSel'), Object.entries(Q).map(([k, v]) => [k, v.name])); for (const id of ['g1Sel', 'g2Sel', 'g3Sel']) fill($(id), (id === 'g3Sel' ? PZ_OPTS : PZ_OPTS.filter((x) => x !== 'NOT')).map((k) => [k, k]));
cv.addEventListener('click', (e) => { if (!geo) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (Math.abs(x - geo.xa) > 30) return; if (Math.abs(y - geo.ya) < 22) state.a ^= 1; else if (Math.abs(y - geo.yb) < 22) state.b ^= 1; else return; update(); });
$('modeSel').addEventListener('change', (e) => { state.mode = e.target.value; update(); });
$('gSel').addEventListener('change', (e) => { state.g = e.target.value; update(); });
$('qSel').addEventListener('change', (e) => { state.q = e.target.value; update(); });
for (const k of ['g1', 'g2', 'g3']) $(`${k}Sel`).addEventListener('change', (e) => { state[k] = e.target.value; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('logic-gates', (v, { entered }) => {
  if (entered) { if (['basic', 'puzzle', 'adder'].includes(v.mode)) state.mode = v.mode; if (G[v.gate]) state.g = v.gate; if (Q[v.quest]) { state.q = v.quest; state.g1 = 'AND'; state.g2 = 'AND'; state.g3 = 'AND'; } }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
