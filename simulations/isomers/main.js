'use strict';

/*
 * 有機化合物の構造と異性体（化学 (4) 有機化合物）
 * 分子式が同じでも、原子のつながり方（構造）がちがう化合物を構造異性体という。
 * 板の上に炭素・酸素・塩素を置いて結合をつなぐと、水素は原子価（C は 4、O は 2、Cl は 1）に合わせて自動でつく。
 * できた分子が同じかどうかは、原子の並べ方をすべてためして、つながり方の表がいちばん小さくなる形（標準形）でくらべる。
 * 曲げ方や向きがちがうだけの分子は、同じ分子として判定される。
 */

const { Plane, hideable, COLORS } = window.Plot;
const $ = (id) => document.getElementById(id);
const VAL = { C: 4, O: 2, Cl: 1 };
const ELCOL = { C: COLORS.ink, O: COLORS.red, Cl: COLORS.second };

const FORMULAS = {
  C4H10: { label: 'C₄H₁₀（ブタンのなかま）', count: { C: 4, O: 0, Cl: 0, H: 10 }, list: [['ブタン', 'CCCC'], ['2-メチルプロパン', 'CC(C)C']],
    hint: 'まっすぐな鎖と、枝分かれした鎖がある。鎖を曲げてかいても同じ分子。' },
  C5H12: { label: 'C₅H₁₂（ペンタンのなかま）', count: { C: 5, O: 0, Cl: 0, H: 12 }, list: [['ペンタン', 'CCCCC'], ['2-メチルブタン', 'CC(C)CC'], ['2,2-ジメチルプロパン', 'CC(C)(C)C']],
    hint: 'いちばん長い鎖の炭素の数を 5 → 4 → 3 と減らして、残りを枝にして考える。' },
  C6H14: { label: 'C₆H₁₄（ヘキサンのなかま）', count: { C: 6, O: 0, Cl: 0, H: 14 }, list: [['ヘキサン', 'CCCCCC'], ['2-メチルペンタン', 'CC(C)CCC'], ['3-メチルペンタン', 'CCC(C)CC'], ['2,2-ジメチルブタン', 'CC(C)(C)CC'], ['2,3-ジメチルブタン', 'CC(C)C(C)C']],
    hint: 'いちばん長い鎖が 6・5・4 個の場合に分けて数える。はしに枝をつけると、鎖がのびるだけのことがある。' },
  C2H6O: { label: 'C₂H₆O', count: { C: 2, O: 1, Cl: 0, H: 6 }, list: [['エタノール', 'CCO'], ['ジメチルエーテル', 'COC']],
    hint: 'O が鎖のはし（−OH、アルコール）か、炭素と炭素の間（−O−、エーテル）か。' },
  C3H8O: { label: 'C₃H₈O', count: { C: 3, O: 1, Cl: 0, H: 8 }, list: [['1-プロパノール', 'CCCO'], ['2-プロパノール', 'CC(O)C'], ['エチルメチルエーテル', 'CCOC']],
    hint: 'アルコールは −OH がつく炭素の場所、エーテルは O の両側の炭素の数で分ける。' },
  C4H10O: { label: 'C₄H₁₀O', count: { C: 4, O: 1, Cl: 0, H: 10 }, list: [['1-ブタノール', 'CCCCO'], ['2-ブタノール', 'CCC(O)C'], ['2-メチル-1-プロパノール', 'CC(C)CO'], ['2-メチル-2-プロパノール', 'CC(C)(C)O'], ['ジエチルエーテル', 'CCOCC'], ['メチルプロピルエーテル', 'CCCOC'], ['イソプロピルメチルエーテル', 'CC(C)OC']],
    hint: 'アルコールが 4 種類、エーテルが 3 種類。炭素の骨格（まっすぐ・枝分かれ）ごとに −OH の場所を考える。' },
  C4H8: { label: 'C₄H₈（二重結合・環）', count: { C: 4, O: 0, Cl: 0, H: 8 }, list: [['1-ブテン', 'C=CCC'], ['2-ブテン（シス・トランスの 2 種類がある）', 'CC=CC'], ['2-メチルプロペン', 'C=C(C)C'], ['シクロブタン', 'C1CCC1'], ['メチルシクロプロパン', 'CC1CC1']],
    hint: 'H が 2 個少ないので、二重結合が 1 つあるか、環が 1 つある。2-ブテンには、シス形・トランス形の幾何異性体がある。' },
  C3H6Cl2: { label: 'C₃H₆Cl₂', count: { C: 3, O: 0, Cl: 2, H: 6 }, list: [['1,1-ジクロロプロパン', 'ClC(Cl)CC'], ['1,2-ジクロロプロパン', 'ClCC(Cl)C'], ['1,3-ジクロロプロパン', 'ClCCCCl'], ['2,2-ジクロロプロパン', 'CC(Cl)(Cl)C']],
    hint: '2 つの Cl を、同じ炭素につけるか、ちがう炭素につけるかで分けて考える。' },
};

// ---------- 分子のグラフと標準形 ----------
// かんたんな SMILES（C・O・Cl、枝 ( )、二重結合 =、環の番号）を読む
function parse(sm) {
  const els = [], bonds = [], stack = [], rings = {};
  let prev = -1, order = 1;
  for (let i = 0; i < sm.length; i++) {
    const c = sm[i];
    if (c === '(') stack.push(prev);
    else if (c === ')') prev = stack.pop();
    else if (c === '=') order = 2;
    else if (/[0-9]/.test(c)) {
      if (rings[c] !== undefined) { bonds.push([rings[c], prev, order]); delete rings[c]; } else rings[c] = prev;
      order = 1;
    } else {
      const el = sm.startsWith('Cl', i) ? 'Cl' : c;
      i += el.length - 1;
      const idx = els.push(el) - 1;
      if (prev >= 0) bonds.push([prev, idx, order]);
      order = 1; prev = idx;
    }
  }
  return { els, bonds };
}
function permutations(arr) {
  if (arr.length <= 1) return [arr.slice()];
  const out = [];
  arr.forEach((x, i) => { for (const p of permutations([...arr.slice(0, i), ...arr.slice(i + 1)])) out.push([x, ...p]); });
  return out;
}
// 元素ごとに並べ、その中での並べ方をすべてためして、つながり方の文字列がいちばん小さいものを標準形にする
function canon({ els, bonds }) {
  const n = els.length, A = Array.from({ length: n }, () => new Array(n).fill(0));
  for (const [a, b, o] of bonds) { A[a][b] = o; A[b][a] = o; }
  const groups = ['C', 'O', 'Cl'].map((e) => els.map((x, i) => (x === e ? i : -1)).filter((i) => i >= 0));
  let orders = [[]];
  for (const g of groups) { const ps = permutations(g); orders = orders.flatMap((o) => ps.map((p) => [...o, ...p])); }
  let best = null;
  for (const p of orders) {
    let s = '';
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) s += A[p[i]][p[j]];
    if (best === null || s < best) best = s;
  }
  return groups.map((g) => g.length).join(',') + ':' + best;
}
for (const f of Object.values(FORMULAS)) f.map = new Map(f.list.map(([name, sm]) => [canon(parse(sm)), name]));

// ---------- 状態 ----------
const state = { f: 'C4H10', tool: 'C', atoms: [], bonds: new Map(), sel: null, found: {}, nextId: 1 };
const lesson = { answer: 'show' };
const COLS = 9, ROWS = 5;
const key = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
const atomAt = (gx, gy) => state.atoms.find((a) => a.gx === gx && a.gy === gy);
const byId = (id) => state.atoms.find((a) => a.id === id);
const adjacent = (a, b) => Math.max(Math.abs(a.gx - b.gx), Math.abs(a.gy - b.gy)) === 1;
function hCount(a, atoms = state.atoms, bonds = state.bonds) {
  let s = 0;
  for (const [k, o] of bonds) { const [x, y] = k.split('-').map(Number); if (x === a.id || y === a.id) s += o; }
  return VAL[a.el] - s;
}
function label(el, h) {
  const sub = ['', '', '₂', '₃', '₄'];
  if (el === 'C') return h > 0 ? `CH${sub[h]}` : 'C';
  if (el === 'O') return h > 0 ? 'OH' : 'O';
  return el;
}

// ---------- かく ----------
const board = new Plane($('board'), { xmin: 0.3, xmax: COLS + 0.7, ymin: 0.3, ymax: ROWS + 0.7, pad: { l: 0, r: 0, t: 0, b: 0 } });
function drawMol(ctx, atoms, bonds, X, Y, scale, opts = {}) {
  ctx.save();
  ctx.lineCap = 'round';
  for (const [k, o] of bonds) {
    const [a, b] = k.split('-').map(Number).map((id) => atoms.find((t) => t.id === id));
    const x1 = X(a.gx), y1 = Y(a.gy), x2 = X(b.gx), y2 = Y(b.gy);
    const L = Math.hypot(x2 - x1, y2 - y1) || 1, nx = (-(y2 - y1) / L) * scale * 0.09, ny = ((x2 - x1) / L) * scale * 0.09;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = Math.max(1.5, scale * 0.05);
    const offs = o === 2 ? [-1, 1] : o === 3 ? [-1.6, 0, 1.6] : [0];
    for (const s of offs) { ctx.beginPath(); ctx.moveTo(x1 + nx * s, y1 + ny * s); ctx.lineTo(x2 + nx * s, y2 + ny * s); ctx.stroke(); }
  }
  for (const a of atoms) {
    const h = hCount(a, atoms, bonds), x = X(a.gx), y = Y(a.gy), r = scale * 0.3;
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = opts.sel === a.id ? COLORS.warm : h < 0 ? COLORS.red : 'rgba(31,41,51,0.25)';
    ctx.lineWidth = opts.sel === a.id ? 4 : 1.5;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = h < 0 ? COLORS.red : ELCOL[a.el];
    ctx.font = `700 ${Math.max(9, scale * 0.24)}px ${window.Plot.FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label(a.el, Math.max(0, h)), x, y);
  }
  ctx.restore();
}
function drawBoard() {
  board.begin();
  const { ctx } = board;
  for (let gx = 1; gx <= COLS; gx++) for (let gy = 1; gy <= ROWS; gy++) board.circle(gx, gy, 2.5, { px: true, fill: '#c3cad1' });
  drawMol(ctx, state.atoms, state.bonds, (g) => board.X(g), (g) => board.Y(g), board.sx, { sel: state.sel });
}
function drawFound() {
  const f = FORMULAS[state.f], found = state.found[state.f] || [], show = lesson.answer === 'show';
  const box = $('found');
  box.innerHTML = '';
  const items = f.list.map(([name]) => ({ name, hit: found.find((x) => x.name === name) }));
  for (const it of items) {
    if (!it.hit && !show) continue;
    const fig = document.createElement('figure');
    if (!it.hit) fig.className = 'miss';
    const cv = document.createElement('canvas');
    fig.append(cv);
    const cap = document.createElement('figcaption');
    cap.textContent = it.hit ? it.name : `${it.name}（まだ）`;
    fig.append(cap);
    box.append(fig);
    if (it.hit) requestAnimationFrame(() => {
      const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      cv.width = r.width * dpr; cv.height = r.height * dpr;
      const ctx = cv.getContext('2d');
      ctx.scale(dpr, dpr);
      const { atoms, bonds } = it.hit.snap;
      const xs = atoms.map((a) => a.gx), ys = atoms.map((a) => a.gy);
      const minx = Math.min(...xs), maxx = Math.max(...xs), miny = Math.min(...ys), maxy = Math.max(...ys);
      const sc = Math.min(r.width / (maxx - minx + 1.2), r.height / (maxy - miny + 1.2));
      const X = (g) => r.width / 2 + (g - (minx + maxx) / 2) * sc, Y = (g) => r.height / 2 - (g - (miny + maxy) / 2) * sc;
      drawMol(ctx, atoms, bonds, X, Y, sc);
    });
  }
  if (!box.children.length) box.innerHTML = '<p class="note">まだありません。</p>';
}

// ---------- 判定 ----------
function evaluate() {
  const f = FORMULAS[state.f], A = state.atoms;
  if (!A.length) return { text: '', color: COLORS.soft };
  const hs = A.map((a) => hCount(a));
  if (hs.some((h) => h < 0)) return { text: '赤い原子は、結合が多すぎます（C は 4 本、O は 2 本、Cl は 1 本まで）。', color: COLORS.red };
  // つながっているか
  const seen = new Set([A[0].id]), q = [A[0].id];
  while (q.length) {
    const id = q.shift();
    for (const k of state.bonds.keys()) { const [x, y] = k.split('-').map(Number); const o = x === id ? y : y === id ? x : null; if (o !== null && !seen.has(o)) { seen.add(o); q.push(o); } }
  }
  const cnt = { C: 0, O: 0, Cl: 0, H: hs.reduce((s, h) => s + h, 0) };
  for (const a of A) cnt[a.el]++;
  const sub = (n) => String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[d]);
  const now = `C${sub(cnt.C)}H${sub(cnt.H)}${cnt.O ? 'O' + (cnt.O > 1 ? sub(cnt.O) : '') : ''}${cnt.Cl ? 'Cl' + (cnt.Cl > 1 ? sub(cnt.Cl) : '') : ''}`;
  if (seen.size < A.length) return { text: `つながっていない原子があります（いまは ${now}）。`, color: COLORS.warm };
  if (['C', 'O', 'Cl', 'H'].some((e) => cnt[e] !== f.count[e])) return { text: `いまは ${now}。目標の分子式とちがいます。`, color: COLORS.soft };
  const els = A.map((a) => a.el), idx = new Map(A.map((a, i) => [a.id, i]));
  const bonds = [...state.bonds].map(([k, o]) => { const [x, y] = k.split('-').map(Number); return [idx.get(x), idx.get(y), o]; });
  const name = f.map.get(canon({ els, bonds }));
  if (!name) return { text: '分子式は合っていますが、この一覧にない構造です。', color: COLORS.warm };
  const found = (state.found[state.f] ||= []);
  if (found.some((x) => x.name === name)) return { text: `これは「${name}」と同じです（見つけ済み）。曲げ方や向きがちがっても同じ分子です。`, color: COLORS.main };
  found.push({ name, snap: { atoms: A.map((a) => ({ ...a })), bonds: new Map(state.bonds) } });
  return { text: `見つけた！「${name}」`, color: COLORS.second, fresh: true };
}

function update(changed) {
  const f = FORMULAS[state.f], hidden = lesson.answer !== 'show';
  $('fSel').value = state.f;
  $('fSel').disabled = !!lesson.fLock;
  // 道具：分子式にある元素と消しゴム
  const tools = ['C', ...(f.count.O ? ['O'] : []), ...(f.count.Cl ? ['Cl'] : []), 'erase'];
  if (!tools.includes(state.tool)) state.tool = 'C';
  $('toolSeg').innerHTML = tools.map((t) => `<button type="button" data-t="${t}" class="${t === state.tool ? 'active' : ''}">${t === 'erase' ? '消しゴム' : t === 'C' ? '炭素 C' : t === 'O' ? '酸素 O' : '塩素 Cl'}</button>`).join('');
  $('toolSeg').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { state.tool = b.dataset.t; state.sel = null; update(); }));
  if (changed) {
    const r = evaluate();
    $('msg').textContent = r.text;
    $('msg').style.color = r.color;
  }
  const found = state.found[state.f] || [];
  $('readout').innerHTML = `目標：${f.label}<br>見つけた数：${found.length} 種類<br>構造異性体は全部で <b></b>`;
  hideable($('readout').querySelector('b'), `${f.list.length} 種類`, hidden);
  $('hint').textContent = f.hint;
  drawFound();
  drawBoard();
}

// ---------- 操作 ----------
function onPoint(gx, gy) {
  const at = atomAt(gx, gy), sel = state.sel ? byId(state.sel) : null;
  if (state.tool === 'erase') {
    if (at) {
      state.atoms = state.atoms.filter((a) => a !== at);
      for (const k of [...state.bonds.keys()]) if (k.split('-').map(Number).includes(at.id)) state.bonds.delete(k);
      if (state.sel === at.id) state.sel = null;
    }
    return;
  }
  if (!at) {
    if (sel && !adjacent(sel, { gx, gy })) { state.sel = null; }
    const a = { id: state.nextId++, gx, gy, el: state.tool };
    state.atoms.push(a);
    if (sel && adjacent(sel, a)) state.bonds.set(key(sel.id, a.id), 1);
    state.sel = a.id;
    return;
  }
  // となりの原子をクリック：まだつながっていなければ単結合でつなぐ（環をつくるとき）
  if (sel && sel !== at && adjacent(sel, at) && !state.bonds.has(key(sel.id, at.id))) state.bonds.set(key(sel.id, at.id), 1);
  if (sel === at) { if (at.el !== state.tool) at.el = state.tool; else state.sel = null; return; }
  state.sel = at.id;
}
// 結合のまん中をクリック：単結合 ⇄ 二重結合（消しゴムなら結合を消す）
function onBond(p) {
  for (const [k, o] of state.bonds) {
    const [a, b] = k.split('-').map(Number).map(byId);
    if (Math.hypot(board.X((a.gx + b.gx) / 2) - p.px, board.Y((a.gy + b.gy) / 2) - p.py) < Math.max(14, board.sx * 0.25)) {
      if (state.tool === 'erase') state.bonds.delete(k); else state.bonds.set(k, o === 1 ? 2 : 1);
      return true;
    }
  }
  return false;
}
$('board').addEventListener('pointerdown', (e) => {
  const p = board.eventPos(e), gx = Math.round(p.x), gy = Math.round(p.y);
  const near = gx >= 1 && gx <= COLS && gy >= 1 && gy <= ROWS && Math.hypot(board.X(gx) - p.px, board.Y(gy) - p.py) < board.sx * 0.4;
  if (!near && onBond(p)) { update(true); return; }
  if (!near) { state.sel = null; update(); return; }
  onPoint(gx, gy);
  update(true);
});
$('clearBtn').addEventListener('click', () => { state.atoms = []; state.bonds = new Map(); state.sel = null; update(true); });
$('fSel').innerHTML = Object.entries(FORMULAS).map(([k, f]) => `<option value="${k}">${f.label}</option>`).join('');
$('fSel').addEventListener('change', (e) => { state.f = e.target.value; state.atoms = []; state.bonds = new Map(); state.sel = null; update(true); });
new ResizeObserver(() => drawBoard()).observe(document.querySelector('.sim'));
window.addEventListener('resize', () => drawFound());
update(true);

// ---------- 授業の流れ ----------
window.Steps.init('isomers', (v, { entered }) => {
  if (entered) {
    if (v.f && FORMULAS[v.f]) state.f = v.f;
    if (v.reset) state.found[state.f] = [];
    state.atoms = []; state.bonds = new Map(); state.sel = null;
  }
  lesson.fLock = !!v.fLock;
  lesson.answer = v.answer;
  update(entered);
});
