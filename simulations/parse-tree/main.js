'use strict';

/*
 * 構文解析と BNF。3 つの文法（正しい文法・右から結合する文法・優先順位のない文法）で、式を再帰下降法で本当に解析して構文木を作り、下から計算する。構文木（文法の記号をふくむ）と、演算子と数だけの簡単にした木（抽象構文木）を切りかえて描く。
 */
const { $, canvas, seg, esc } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const PRE = ['2 + 3 * 4', '(2 + 3) * 4', '10 - 4 - 3', '2 * 3 + 4 * 5', '8 / 4 / 2', '1 + (2 +'];
const BNF = {
  ok: `<式>   ::= <項> | <式> ＋ <項> | <式> − <項>\n<項>   ::= <因子> | <項> × <因子> | <項> ÷ <因子>\n<因子> ::= <数> | ( <式> )`,
  right: `<式>   ::= <項> | <項> ＋ <式> | <項> − <式>\n<項>   ::= <因子> | <因子> × <項> | <因子> ÷ <項>\n<因子> ::= <数> | ( <式> )`,
  flat: `<式>   ::= <因子> | <式> <演算子> <因子>\n<演算子> ::= ＋ | − | × | ÷\n<因子> ::= <数> | ( <式> )`,
};
const SH = { '+': '＋', '-': '−', '*': '×', '/': '÷' };
const state = { x: '2 + 3 * 4', g: 'ok', view: 'parse', tree: null, err: '' };
const lesson = { answer: 'show' };
const cv = $('cv');
function lex(s) { const T = []; const re = /\s*(\d+(?:\.\d+)?|[-+*/()×÷−＋])/y; s = s.replace(/×/g, '*').replace(/÷/g, '/').replace(/[−]/g, '-').replace(/＋/g, '+'); let i = 0; while (i < s.length) { if (/^\s+$/.test(s.slice(i))) break; re.lastIndex = i; const m = re.exec(s); if (!m) throw new Error(`${i + 1} 文字目の「${s.slice(i).trim()[0]}」は使えない`); T.push(m[1]); i = re.lastIndex; } return T; }
const N = (label, kids) => ({ label, kids }), L = (t) => ({ leaf: t });
function parse(s) {
  const T = lex(s); let p = 0; const peek = () => T[p], take = () => T[p++];
  const need = (t) => { if (peek() !== t) throw new Error(`${p + 1} 個目の記号に「${t}」がほしい（${peek() === undefined ? '式が終わった' : `「${SH[peek()] || peek()}」がある`}）`); take(); };
  const factor = () => { const t = peek(); if (t === '(') { take(); const e = expr(); need(')'); return N('因子', [L('('), e, L(')')]); } if (t !== undefined && /^\d/.test(t)) { take(); return N('因子', [N('数', [L(t)])]); } throw new Error(`${p + 1} 個目の記号に数か「(」がほしい${t === undefined ? '（式が終わった）' : `（「${SH[t] || t}」がある）`}`); };
  let expr;
  if (state.g === 'ok') { const term = () => { let a = N('項', [factor()]); while (peek() === '*' || peek() === '/') { const op = take(); a = N('項', [a, L(op), factor()]); } return a; }; expr = () => { let a = N('式', [term()]); while (peek() === '+' || peek() === '-') { const op = take(); a = N('式', [a, L(op), term()]); } return a; }; }
  if (state.g === 'right') { const term = () => { const f = factor(); if (peek() === '*' || peek() === '/') { const op = take(); return N('項', [f, L(op), term()]); } return N('項', [f]); }; expr = () => { const t = term(); if (peek() === '+' || peek() === '-') { const op = take(); return N('式', [t, L(op), expr()]); } return N('式', [t]); }; }
  if (state.g === 'flat') { expr = () => { let a = N('式', [factor()]); while (['+', '-', '*', '/'].includes(peek())) { const op = take(); a = N('式', [a, N('演算子', [L(op)]), factor()]); } return a; }; }
  const e = expr(); if (p < T.length) throw new Error(`${p + 1} 個目の「${SH[T[p]] || T[p]}」が文法に合わない`); return e;
}
function val(n) { if (n.leaf) return null; if (n.label === '数') return Number(n.kids[0].leaf); if (n.kids.length === 1) return (n.v = val(n.kids[0])); if (n.kids[0].leaf === '(') return (n.v = val(n.kids[1])); const a = val(n.kids[0]), opn = n.kids[1], op = opn.leaf || opn.kids[0].leaf, b = val(n.kids[2]); return (n.v = op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : a / b); }
function ast(n) { if (n.label === '数') return { leaf: n.kids[0].leaf, v: Number(n.kids[0].leaf) }; if (n.kids.length === 1) return ast(n.kids[0]); if (n.kids[0].leaf === '(') return ast(n.kids[1]); const opn = n.kids[1], op = opn.leaf || opn.kids[0].leaf; return { label: SH[op], op: true, kids: [ast(n.kids[0]), ast(n.kids[2])], v: n.v }; }
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show';
  if (state.err) { ctx.fillStyle = '#c0392b'; ctx.font = '13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(state.err, W / 2, H / 2); return; }
  const root = state.view === 'ast' ? ast(state.tree) : state.tree; let leaves = 0; const depth = (n) => (n.kids ? 1 + Math.max(...n.kids.map(depth)) : 1), D = depth(root);
  const place = (n, d) => { n.d = d; if (!n.kids) { n.x = leaves++; return; } n.kids.forEach((k) => place(k, d + 1)); n.x = (n.kids[0].x + n.kids[n.kids.length - 1].x) / 2; }; place(root, 0);
  const X = (x) => 20 + ((x + 0.5) / leaves) * (W - 40), Y = (d) => 18 + (d * (H - 40)) / Math.max(1, D - 1), bw = Math.min(54, (W - 40) / leaves - 4);
  const edges = (n) => { if (!n.kids) return; n.kids.forEach((k) => { ctx.strokeStyle = '#9aa5b1'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(X(n.x), Y(n.d) + 8); ctx.lineTo(X(k.x), Y(k.d) - 8); ctx.stroke(); edges(k); }); }; edges(root);
  const nodes = (n) => { const x = X(n.x), y = Y(n.d); if (n.kids && !n.op) { ctx.fillStyle = '#e1eefb'; ctx.strokeStyle = COLORS.main; ctx.beginPath(); ctx.roundRect(x - bw / 2, y - 9, bw, 18, 5); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#1f2933'; ctx.font = `${Math.min(11, bw / 3.2)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`<${n.label}>`, x, y + 4); } else { const t = n.op ? n.label : SH[n.leaf] || n.leaf; ctx.fillStyle = n.op || SH[n.leaf] ? '#ffe6d5' : '#fff'; ctx.strokeStyle = '#1f2933'; ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#1f2933'; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(t, x, y + 4); }
    if (!hide && n.v !== undefined && (n.kids ? n.kids.length > 1 || n.op : false)) { ctx.fillStyle = '#23885b'; ctx.font = '700 11px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(`＝${+n.v.toFixed(6)}`, x + (n.op ? 13 : bw / 2 + 2), y - 6); }
    if (n.kids) n.kids.forEach(nodes); };
  nodes(root);
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show'; state.err = ''; state.tree = null; let v = null;
  try { state.tree = parse(state.x); v = val(state.tree); } catch (e) { state.err = e.message; }
  let normal = null; try { normal = Function(`return (${state.x.replace(/×/g, '*').replace(/÷/g, '/').replace(/[−]/g, '-').replace(/＋/g, '+')})`)(); } catch (e) { normal = null; }
  if (document.activeElement !== $('xIn')) $('xIn').value = state.x;
  $('bnf').textContent = BNF[state.g];
  $('sV').textContent = state.err ? '文法に合わない' : hide ? '？' : +v.toFixed(6); $('sOk').textContent = normal === null || !Number.isFinite(normal) ? '—' : +normal.toFixed(6);
  $('sV').className = `v ${state.err || hide ? '' : Math.abs(v - normal) < 1e-9 ? 'good' : 'bad'}`;
  $('calc').innerHTML = state.err ? `<span class="pill warn">エラー</span> ${esc(state.err)}` : hide ? '木の形と答えを予想してから開こう。' : `${Math.abs(v - normal) < 1e-9 ? 'ふつうの計算と同じ答え' : 'ふつうの計算とちがう！ 木の形を見て、どこから計算したか確かめよう'}<br>木の下から計算する（緑の数）`;
  redraw();
}
$('goBtn').addEventListener('click', () => { state.x = $('xIn').value; render(); });
$('xIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('goBtn').click(); });
$('pre').innerHTML = PRE.map((p) => `<button class="btn mono" data-x="${p}">${p.replace(/\*/g, '×').replace(/\//g, '÷').replace(/-/g, '−').replace(/\+/g, '＋')}</button>`).join('');
$('pre').addEventListener('click', (e) => { const b = e.target.closest('[data-x]'); if (b) { state.x = b.dataset.x; render(); } });
const setG = seg('gSeg', (v) => { state.g = v; render(); });
const setV = seg('vSeg', (v) => { state.view = v; render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('parse-tree', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.x) state.x = v.x; if (v.g) { state.g = v.g; setG(v.g); } if (v.view) { state.view = v.view; setV(v.view); } }
  render();
});
