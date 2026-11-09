'use strict';

/*
 * 正規表現とオートマトン。パターンを構文解析してトンプソン法で NFA を作り、部分集合構成法で DFA にし、ムーアの方法で状態の数を最小にする。文字列を 1 文字ずつ流して状態を追い、ブラウザの RegExp（全体一致）の結果とも照らし合わせる。
 */
const { $, canvas, num, esc } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const PRE = [['ab*c', 'ab*c'], ['(a|b)*abb', '(a|b)*abb'], ['0 が偶数個', '(1|01*0)*'], ['郵便番号', '[0-9][0-9][0-9]-[0-9][0-9][0-9][0-9]'], ['整数', '-?(0|[1-9][0-9]*)'], ['メールっぽい', '[a-z]+@[a-z]+\\.(jp|com)']];
const SAMPLES = { 'ab*c': 'ac\nabbbc\nabcc\nbc', '(a|b)*abb': 'abb\naabb\nbabb\nabab\nab', '(1|01*0)*': '\n00\n1001\n010\n0', '[0-9][0-9][0-9]-[0-9][0-9][0-9][0-9]': '123-4567\n1234567\n12-34567\n123-456a', '-?(0|[1-9][0-9]*)': '0\n-12\n007\n120\n-', '[a-z]+@[a-z]+\\.(jp|com)': 'taro@school.jp\nhana@mail.com\n@mail.jp\ntaro@school.net' };
const OTHER = '\u0000';
const state = { re: 'ab*c', s: 'abbbc', k: 5, dfa: null, err: '' };
const lesson = { answer: 'show' };
const cv = $('cv');
function parse(src) {
  let i = 0; const lits = new Set();
  const peek = () => src[i], eat = (c) => { if (src[i] !== c) throw new Error(`${i + 1} 文字目に「${c}」がほしい`); i++; };
  function alt() { const L = [cat()]; while (peek() === '|') { i++; L.push(cat()); } return L.length === 1 ? L[0] : { t: 'alt', L }; }
  function cat() { const L = []; while (i < src.length && peek() !== '|' && peek() !== ')') L.push(rep()); return { t: 'cat', L }; }
  function rep() { let a = atom(); while ('*+?'.includes(peek()) && i < src.length) { a = { t: src[i++], a }; } return a; }
  function atom() {
    const c = src[i];
    if (c === '(') { i++; const a = alt(); eat(')'); return a; }
    if (c === '[') { i++; const set = new Set(); while (i < src.length && src[i] !== ']') { let a = src[i++]; if (a === '\\') a = src[i++]; if (src[i] === '-' && src[i + 1] && src[i + 1] !== ']') { const b = src[i + 1]; i += 2; for (let x = a.charCodeAt(0); x <= b.charCodeAt(0); x++) set.add(String.fromCharCode(x)); } else set.add(a); } eat(']'); set.forEach((x) => lits.add(x)); return { t: 'set', set }; }
    if (c === '.') { i++; return { t: 'any' }; }
    if (c === '*' || c === '+' || c === '?' || c === undefined) throw new Error(`${i + 1} 文字目の「${c ?? '終わり'}」の前に、くり返すものがない`);
    if (c === ')') throw new Error('かっこの数が合わない');
    i++; let ch = c; if (c === '\\') { ch = src[i++]; if (ch === undefined) throw new Error('「\\」のあとに文字がない'); } lits.add(ch); return { t: 'set', set: new Set([ch]) };
  }
  const ast = alt(); if (i < src.length) throw new Error('かっこの数が合わない'); return { ast, lits };
}
function compile(src) {
  const { ast, lits } = parse(src), A = [...lits, OTHER]; let n = 0; const eps = [], ed = [];
  const ns = () => { eps.push([]); ed.push([]); return n++; };
  function build(x) {
    if (x.t === 'set' || x.t === 'any') { const s = ns(), e = ns(); ed[s].push([x.t === 'any' ? new Set(A) : x.set, e]); return [s, e]; }
    if (x.t === 'cat') { if (!x.L.length) { const s = ns(); return [s, s]; } const parts = x.L.map(build); for (let k = 0; k + 1 < parts.length; k++) eps[parts[k][1]].push(parts[k + 1][0]); return [parts[0][0], parts[parts.length - 1][1]]; }
    if (x.t === 'alt') { const s = ns(), e = ns(); x.L.map(build).forEach(([a, b]) => { eps[s].push(a); eps[b].push(e); }); return [s, e]; }
    const [a, b] = build(x.a), s = ns(), e = ns(); eps[s].push(a); eps[b].push(e); if (x.t !== '+') eps[s].push(e); if (x.t !== '?') eps[b].push(a); return [s, e];
  }
  const [S0, F] = build(ast);
  const close = (set) => { const st = [...set], out = new Set(set); while (st.length) { const q = st.pop(); eps[q].forEach((r) => { if (!out.has(r)) { out.add(r); st.push(r); } }); } return out; };
  const key = (s) => [...s].sort((a, b) => a - b).join(','), D = [], idx = new Map(), start = close(new Set([S0]));
  const add = (s) => { const k = key(s); if (!idx.has(k)) { idx.set(k, D.length); D.push({ set: s, acc: s.has(F), tr: {} }); } return idx.get(k); };
  add(start);
  for (let d = 0; d < D.length; d++) A.forEach((c) => { const nx = new Set(); D[d].set.forEach((q) => ed[q].forEach(([cs, r]) => { if (cs.has(c)) nx.add(r); })); if (nx.size) D[d].tr[c] = add(close(nx)); });
  // ムーアの方法で最小化（行き先なし＝合わない）
  let part = D.map((d) => (d.acc ? 1 : 0)), changed = true;
  while (changed) { const sig = D.map((d, i) => `${part[i]}|${A.map((c) => (d.tr[c] === undefined ? '-' : part[d.tr[c]])).join(',')}`), m = new Map(), np = sig.map((s) => { if (!m.has(s)) m.set(s, m.size); return m.get(s); }); changed = new Set(np).size !== new Set(part).size; part = np; }
  const order = [], seen = new Map(), Q = [part[0]]; seen.set(part[0], 0);
  while (Q.length) { const p = Q.shift(); order.push(p); const rep = D.findIndex((_, i) => part[i] === p); A.forEach((c) => { const t = D[rep].tr[c]; if (t !== undefined && !seen.has(part[t])) { seen.set(part[t], seen.size); Q.push(part[t]); } }); }
  const M = order.map((p) => { const rep = D.findIndex((_, i) => part[i] === p), tr = {}; A.forEach((c) => { const t = D[rep].tr[c]; if (t !== undefined) tr[c] = seen.get(part[t]); }); return { acc: D[rep].acc, tr }; });
  return { M, A, lits, nfa: n, raw: D.length };
}
const sym = (D, c) => (D.lits.has(c) ? c : OTHER);
function run(D, s) { const path = [0]; let q = 0; for (const c of s) { const t = D.M[q].tr[sym(D, c)]; if (t === undefined) { path.push(null); return path; } q = t; path.push(q); } return path; }
const accepts = (D, s) => { const p = run(D, s), q = p[p.length - 1]; return q !== null && D.M[q].acc; };
function label(chars) {
  const other = chars.includes(OTHER), cs = chars.filter((c) => c !== OTHER).sort(), parts = []; let i = 0;
  while (i < cs.length) { let j = i; while (j + 1 < cs.length && cs[j + 1].charCodeAt(0) === cs[j].charCodeAt(0) + 1) j++; parts.push(j - i >= 2 ? `${cs[i]}-${cs[j]}` : cs.slice(i, j + 1).join(',')); i = j + 1; }
  if (other) return state.dfa.A.length - 1 === cs.length ? 'どれでも' : parts.length ? `${parts.join(',')},他` : 'その他';
  return parts.join(',');
}
function draw() {
  const { ctx, W, H } = canvas(cv); if (state.err || !state.dfa) { ctx.fillStyle = '#c0392b'; ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(state.err || '', W / 2, H / 2); return; }
  const M = state.dfa.M, n = M.length, hide = lesson.answer !== 'show', path = run(state.dfa, [...state.s].slice(0, state.k).join('')), cur = path[path.length - 1];
  const R = 16, line = n <= 6, pos = M.map((_, i) => (line ? [50 + (i * (W - 100)) / Math.max(1, n - 1), H * 0.55] : [W / 2 + Math.cos((i / n) * 2 * Math.PI - Math.PI) * (W / 2 - 60), H / 2 + Math.sin((i / n) * 2 * Math.PI - Math.PI) * (H / 2 - 40)]));
  if (n === 1) pos[0] = [W / 2, H / 2];
  ctx.font = '700 14px ui-monospace, monospace';
  M.forEach((m, i) => { const g = {}; Object.entries(m.tr).forEach(([c, t]) => { (g[t] = g[t] || []).push(c); }); Object.entries(g).forEach(([t, cs]) => { t = Number(t); const [x1, y1] = pos[i], [x2, y2] = pos[t], lb = label(cs); ctx.strokeStyle = '#5b6672'; ctx.fillStyle = '#5b6672'; ctx.lineWidth = 1.4;
    if (t === i) { ctx.beginPath(); ctx.arc(x1, y1 - R - 9, 11, 0.75 * Math.PI, 2.25 * Math.PI); ctx.stroke(); ctx.fillStyle = '#1f2933'; ctx.textAlign = 'center'; ctx.fillText(lb, x1, y1 - R - 25); return; }
    const back = M[t].tr && Object.values(M[t].tr).includes(i), dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, bend = back || (line && Math.abs(t - i) > 1) ? (line ? 30 + 12 * Math.abs(t - i) : 26) * (t > i ? -1 : 1) : 0, mx = (x1 + x2) / 2 - uy * bend, my = (y1 + y2) / 2 + ux * bend;
    const sx = x1 + ux * R, sy = y1 + uy * R, ex = x2 - ux * R, ey = y2 - uy * R; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke(); const ax = ex - mx, ay = ey - my, al = Math.hypot(ax, ay), bx = ax / al, by = ay / al; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex - bx * 8 - by * 4, ey - by * 8 + bx * 4); ctx.lineTo(ex - bx * 8 + by * 4, ey - by * 8 - bx * 4); ctx.fill();
    ctx.fillStyle = '#fff'; const tw = ctx.measureText(lb).width; const lx = (x1 + x2) / 2 - uy * bend * 0.55, ly = (y1 + y2) / 2 + ux * bend * 0.55; ctx.fillRect(lx - tw / 2 - 3, ly - 11, tw + 6, 17); ctx.fillStyle = '#1f2933'; ctx.textAlign = 'center'; ctx.fillText(lb, lx, ly + 3); }); });
  ctx.lineWidth = 1;
  M.forEach((m, i) => { const [x, y] = pos[i], on = !hide && i === cur; ctx.fillStyle = on ? COLORS.warm : '#fff'; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill(); ctx.stroke(); if (m.acc) { ctx.beginPath(); ctx.arc(x, y, R - 4, 0, 7); ctx.stroke(); } ctx.lineWidth = 1; ctx.fillStyle = on ? '#fff' : '#1f2933'; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(`q${i}`, x, y + 4); });
  const [sx, sy] = pos[0]; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx - R - 22, sy); ctx.lineTo(sx - R - 2, sy); ctx.stroke(); ctx.beginPath(); ctx.moveTo(sx - R - 2, sy); ctx.lineTo(sx - R - 9, sy - 4); ctx.lineTo(sx - R - 9, sy + 4); ctx.fill(); ctx.lineWidth = 1; ctx.font = '10px sans-serif'; ctx.fillText('はじめ', sx - R - 14, sy + 16);
}
const redraw = redrawer(draw);
function compileNow() { try { state.dfa = compile(state.re); state.err = ''; } catch (e) { state.dfa = null; state.err = e.message; } }
function render() {
  const hide = lesson.answer !== 'show';
  if (document.activeElement !== $('reIn')) $('reIn').value = state.re; if (document.activeElement !== $('sIn')) $('sIn').value = state.s;
  const chars = [...state.s]; state.k = Math.min(state.k, chars.length); $('kR').max = Math.max(1, chars.length); $('kR').value = state.k; $('kV').textContent = `${state.k} ／ ${chars.length}`;
  if (!state.dfa) { $('sN').textContent = '—'; $('sOk').textContent = '—'; $('calc').innerHTML = `<span class="pill warn">エラー</span> ${esc(state.err)}`; $('tape').textContent = ''; $('manyOut').textContent = ''; redraw(); return; }
  const D = state.dfa, path = run(D, chars.slice(0, state.k).join('')), cur = path[path.length - 1], full = accepts(D, state.s);
  $('tape').innerHTML = chars.map((c, i) => `<span style="padding:1px 3px;${i < state.k ? 'color:#9aa5b1;' : ''}${i === state.k - 1 ? 'background:#e2703a;color:#fff;' : ''}">${esc(c)}</span>`).join('') + (hide ? '' : `<br>状態：${path.map((q) => (q === null ? '行き先なし ×' : `q${q}`)).join(' → ')}`);
  $('sN').textContent = `${D.M.length} 個`; $('sOk').textContent = hide ? '？' : full ? '合う（受理）' : '合わない'; $('sOk').className = `v ${hide ? '' : full ? 'good' : 'bad'}`;
  let js = null; try { js = new RegExp(`^(?:${state.re})$`).test(state.s); } catch (e) { js = null; }
  $('calc').innerHTML = hide ? '合うと思う？ 予想してから開こう。' : `${state.k < chars.length ? `今 ${state.k} 文字読んで ${cur === null ? '行き先がない → この時点で「合わない」が決まった' : `q${cur} にいる${D.M[cur].acc ? '（ここで終われば合う）' : ''}`}<br>` : ''}NFA ${D.nfa} 状態 → DFA ${D.raw} 状態 → 最小にして ${D.M.length} 状態<br>ブラウザの正規表現で調べても：${js === null ? '—' : js ? '合う' : '合わない'}${js !== null && js !== full ? '（ちがう！）' : ''}`;
  const lines = $('many').value.split('\n');
  $('manyOut').innerHTML = hide ? '' : lines.map((l) => `${accepts(D, l) ? '○' : '×'} ${l === '' ? '（空の文字列）' : esc(l)}`).join('<br>');
  redraw();
}
function setRe(re) { state.re = re; compileNow(); if (SAMPLES[re]) { $('many').value = SAMPLES[re]; state.s = SAMPLES[re].split('\n')[1] || SAMPLES[re].split('\n')[0]; } state.k = [...state.s].length; render(); }
$('reBtn').addEventListener('click', () => setRe($('reIn').value));
$('reIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') setRe($('reIn').value); });
$('sBtn').addEventListener('click', () => { state.s = $('sIn').value; state.k = 0; render(); });
$('sIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('sBtn').click(); });
$('kR').addEventListener('input', (e) => { state.k = Math.round(Number(e.target.value)); render(); });
$('many').addEventListener('input', render);
$('pre').innerHTML = PRE.map(([n, r], i) => `<button class="btn" data-i="${i}">${n}</button>`).join('');
$('pre').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) setRe(PRE[Number(b.dataset.i)][1]); });
new ResizeObserver(redraw).observe(cv);
setRe('ab*c');
window.Steps.init('regex-automaton', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.re) setRe(v.re); if (v.s !== undefined && v.s !== '') { state.s = v.s; state.k = num(v.k) ?? [...v.s].length; } }
  render();
});
