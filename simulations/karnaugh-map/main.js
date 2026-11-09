'use strict';

/*
 * カルノー図で論理式を簡単に。3・4 入力の関数（0・1・どちらでもよい）を、グレイコード順の表に並べる。選んだマスが正しいグループ（ある積項がちょうどおおうマスの集まり）かを 3^n 通りの積項と照らして確かめ、全部の主項から一番短い和積形（項の数→文字の数が最少）を総当たりで本当に求める。
 */
const { $, seg, num } = window.Kit;
const GRAY = [0, 1, 3, 2];
const VARS = 'ABCD';
const COLS = ['#e2703a', '#23885b', '#8e44ad', '#c0392b', '#1f7ad1', '#b08d62', '#2c3e50', '#d4a017'];
const PRE = { maj: ['多数決（3 入力：2 つ以上が 1）', 3, [3, 5, 6, 7], []], corner: ['4 すみ（はしがつながる）', 4, [0, 2, 8, 10, 5, 13], []], seg: ['7 セグメントの e（0〜9、10〜15 はどちらでもよい）', 4, [0, 2, 6, 8], [10, 11, 12, 13, 14, 15]], xor: ['XOR（ななめもよう）', 4, [1, 2, 4, 7, 8, 11, 13, 14], []] };
const state = { n: 4, f: [], mode: 'val', sel: new Set(), groups: [] };
const lesson = { answer: 'show' };
function load(k) { const [, n, ones, dcs] = PRE[k]; state.n = n; state.f = Array(1 << n).fill(0); ones.forEach((m) => { state.f[m] = 1; }); dcs.forEach((m) => { state.f[m] = 2; }); state.sel.clear(); state.groups = []; }
const mt = (r, c) => (state.n === 4 ? (GRAY[r] << 2) | GRAY[c] : (r << 2) | GRAY[c]);
function terms() { const T = []; const rec = (s) => { if (s.length === state.n) { T.push(s); return; } ['0', '1', '-'].forEach((ch) => rec(s + ch)); }; rec(''); return T; }
const covers = (t) => { const out = []; for (let m = 0; m < 1 << state.n; m++) { let ok = true; for (let i = 0; i < state.n; i++) { const b = (m >> (state.n - 1 - i)) & 1; if (t[i] !== '-' && Number(t[i]) !== b) { ok = false; break; } } if (ok) out.push(m); } return out; };
const lits = (t) => [...t].filter((c) => c !== '-').length;
const show = (t) => (lits(t) === 0 ? '1' : [...t].map((c, i) => (c === '1' ? VARS[i] : c === '0' ? `${VARS[i]}̅` : '')).join(''));
const expr = (ts) => (ts.length ? ts.map(show).join(' ＋ ') : '0');
function minimal() {
  const T = terms().filter((t) => covers(t).every((m) => state.f[m] !== 0) && covers(t).some((m) => state.f[m] === 1));
  const prime = T.filter((t) => !T.some((u) => u !== t && covers(t).every((m) => covers(u).includes(m)) && covers(u).length > covers(t).length));
  const ones = state.f.map((v, m) => (v === 1 ? m : -1)).filter((m) => m >= 0); if (!ones.length) return { best: [], prime };
  let best = null;
  for (let mask = 1; mask < 1 << prime.length; mask++) { const pick = prime.filter((_, i) => (mask >> i) & 1); if (best && pick.length > best.length) continue; const cov = new Set(pick.flatMap(covers)); if (!ones.every((m) => cov.has(m))) continue; const cost = pick.reduce((a, t) => a + lits(t), 0); if (!best || pick.length < best.length || cost < best.reduce((a, t) => a + lits(t), 0)) best = pick; }
  return { best, prime };
}
function groupTerm(set) { return terms().find((t) => { const c = covers(t); return c.length === set.size && c.every((m) => set.has(m)); }) || null; }
function render(msg) {
  const hide = lesson.answer !== 'show', R = state.n === 4 ? 4 : 2, rv = state.n === 4 ? 'AB' : 'A', cvv = state.n === 4 ? 'CD' : 'BC';
  const rl = (r) => (state.n === 4 ? GRAY[r].toString(2).padStart(2, '0') : String(r)), cl = (c) => GRAY[c].toString(2).padStart(2, '0');
  let h = `<tr><th class="corner">${rv}＼${cvv}</th>${[0, 1, 2, 3].map((c) => `<th>${cl(c)}</th>`).join('')}</tr>`;
  for (let r = 0; r < R; r++) { h += `<tr><th>${rl(r)}</th>`; for (let c = 0; c < 4; c++) { const m = mt(r, c), v = state.f[m], gs = state.groups.map((g, i) => [g, i]).filter(([g]) => covers(g).includes(m)); h += `<td data-m="${m}" class="${v === 1 ? 'one' : v === 2 ? 'dc' : ''} ${state.sel.has(m) ? 'sel' : ''}" aria-label="${m} 番、値 ${['0', '1', 'どちらでもよい'][v]}">${['0', '1', '−'][v]}<span class="dots">${gs.map(([, i]) => `<i style="background:${COLS[i % COLS.length]}"></i>`).join('')}</span></td>`; } h += '</tr>'; }
  $('km').innerHTML = h;
  const cov = new Set(state.groups.flatMap(covers)), ones = state.f.map((v, m) => (v === 1 ? m : -1)).filter((m) => m >= 0), miss = ones.filter((m) => !cov.has(m)), ok = !miss.length;
  $('mine').innerHTML = state.groups.length ? state.groups.map((g, i) => `<span style="color:${COLS[i % COLS.length]};font-weight:700">${show(g)}</span>`).join(' ＋ ') : '（まだ囲んでいない）';
  const M = minimal(), bc = M.best.reduce((a, t) => a + lits(t), 0), mc = state.groups.reduce((a, t) => a + lits(t), 0);
  $('sOk').textContent = !state.groups.length ? '—' : ok ? '同じ' : `1 が ${miss.length} 個残る`; $('sOk').className = `v ${!state.groups.length ? '' : ok ? 'good' : 'bad'}`;
  $('sCost').textContent = `${state.groups.length} 項・${mc} 文字`;
  $('best').innerHTML = hide ? '？（自分で囲んでから開こう）' : expr(M.best);
  $('calc').innerHTML = hide ? '' : `一番短い式：${M.best.length} 項・${bc} 文字${state.groups.length && ok ? (state.groups.length === M.best.length && mc === bc ? '　→ 自分の式も一番短い！' : '　→ 自分の式はもっと短くできる') : ''}<br>そのまま書いた式（1 のマスごと）：${ones.length} 項・${ones.length * state.n} 文字<br>使える大きな囲み（主項）：${M.prime.map(show).join('、') || 'なし'}`;
  $('msg').innerHTML = msg || (state.mode === 'sel' ? 'マスを押して選び、「グループにする」。はしとはしもつながる。' : 'マスを押すと 0 → 1 → −（どちらでもよい）と変わる。');
}
$('km').addEventListener('click', (e) => { const td = e.target.closest('[data-m]'); if (!td) return; const m = Number(td.dataset.m); if (state.mode === 'val') { state.f[m] = (state.f[m] + 1) % 3; state.groups = state.groups.filter((g) => covers(g).every((x) => state.f[x] !== 0)); } else { if (state.sel.has(m)) state.sel.delete(m); else state.sel.add(m); } render(); });
$('grpBtn').addEventListener('click', () => { if (!state.sel.size) return render('マスを選んでから押そう。'); const t = groupTerm(state.sel); if (!t) return render(`<span class="pill warn">囲めない</span> ${state.sel.size} 個のマスは、1・2・4・8 個の長方形（はしはつながる）になっていない。`); if (covers(t).some((m) => state.f[m] === 0)) return render('<span class="pill warn">囲めない</span> 0 のマスが入っている。'); state.groups.push(t); state.sel.clear(); render(`<span class="pill ok">OK</span> このグループは ${show(t)}（${covers(t).length} マス、変わらない入力だけが残った）`); });
$('clrSelBtn').addEventListener('click', () => { state.sel.clear(); render(); });
$('clrGrpBtn').addEventListener('click', () => { state.groups = []; render(); });
const setN = seg('nSeg', (v) => { state.n = Number(v); state.f = Array(1 << state.n).fill(0); state.sel.clear(); state.groups = []; render(); });
const setMode = seg('modeSeg', (v) => { state.mode = v; state.sel.clear(); render(); });
$('preSel').innerHTML = '<option value="">お手本を入れる…</option>' + Object.entries(PRE).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('preSel').addEventListener('change', (e) => { if (PRE[e.target.value]) { load(e.target.value); setN(String(state.n)); load(e.target.value); render(); } });
load('corner'); render();
window.Steps.init('karnaugh-map', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.pre && PRE[v.pre]) { load(v.pre); setN(String(state.n)); load(v.pre); $('preSel').value = v.pre; } if (v.mode) { state.mode = v.mode; setMode(v.mode); } }
  render();
});
