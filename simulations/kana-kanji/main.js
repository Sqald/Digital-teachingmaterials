'use strict';

/*
 * かな漢字変換のしくみ（身近な技術）。小さな辞書（単語のコスト）と、品詞のつながりのコスト・単語どうしのつながりのボーナスで、ラティスを作ってビタビ法で本当に最小コストの道を探す。辞書と点数は教材用に作った小さなもの。
 */
const { $, canvas, esc } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const DICT = `きしゃ,記者,N,3000 きしゃ,汽車,N,3200 きしゃ,貴社,N,3300 きしゃ,帰社,N,3400 し,し,V,1800 した,下,N,3000 た,た,A,1000 の,の,P,500 が,が,P,500 で,で,P,600 は,は,P,600 に,に,P,600 を,を,P,500 も,も,P,600 では,では,P,900 には,には,P,1000
にわ,庭,N,2500 にわ,二羽,N,3600 にわとり,鶏,N,2600 とり,鳥,N,2800 わ,羽,N,4000 に,二,N,4200 いる,いる,V,1500 いる,居る,V,2600 がい,害,N,3800 わに,鰐,N,3600
ここ,ここ,N,1500 ここ,個々,N,3600 はきもの,履物,N,3000 きもの,着物,N,2800 もの,物,N,2600 ぬぐ,脱ぐ,V,2000 はき,吐き,V,3500
すもも,李,N,3000 もも,桃,N,2800 もも,腿,N,3600 うち,内,N,2600 うち,うち,N,2200
かいしゃ,会社,N,2200 かい,会,N,3000 かい,貝,N,3200 しゃ,社,N,3600 いく,行く,V,1800 いく,幾,N,4000
はし,橋,N,2800 はし,箸,N,2900 はし,端,N,3000 わたる,渡る,V,2000 たべる,食べる,V,2000 で,出,V,3500 ごはん,ご飯,N,2400 ごはん,誤判,N,4500
がっこう,学校,N,2200 がっこう,滑降,N,4200 きょう,今日,N,2000 きょう,京,N,3500 きょう,強,N,3800 は,歯,N,3600 いい,いい,A2,1500 てんき,天気,N,2300 てんき,転機,N,3400 だ,だ,A,900 です,です,A,900
わたし,私,N,1800 たし,足し,V,3800 へ,へ,P,700 と,と,P,600 いっしょ,一緒,N,2600 いし,石,N,2800 いし,意思,N,3000 いし,医師,N,3000 いし,意志,N,3100 おいしい,おいしい,A2,1800`.split(/\s+/).map((s) => { const [r, w, p, c] = s.split(','); return { r, w, p, c: Number(c) }; });
const CONN = { BOS: { N: 0, V: 500, P: 3000, A: 3000, A2: 300, H: 800 }, N: { P: 0, N: 1500, V: 1200, A: 600, A2: 1500, EOS: 300, H: 800 }, P: { N: 0, V: 300, P: 1500, A: 3000, A2: 300, EOS: 1500, H: 800 }, V: { A: 200, N: 1500, P: 800, EOS: 0, V: 2000, A2: 1500, H: 800 }, A: { EOS: 0, N: 1500, P: 1000, A: 1000, V: 2000, A2: 1500, H: 800 }, A2: { N: 0, EOS: 300, P: 1200, A: 400, V: 1500, A2: 1500, H: 800 }, H: { N: 800, V: 800, P: 800, A: 800, A2: 800, H: 800, EOS: 800 } };
const BI = { '貴社|の': -1500, '記者|が': -1500, '汽車|で': -1500, '帰社|し': -2600, '二羽|鶏': -2200, '庭|には': -1000, '橋|を': -800, 'ご飯|を': -800, '着物|を': -300, '履物|を': -300, '李|も': -600, '桃|も': -400, '桃|の': -400, '今日|は': -800, 'いい|天気': -1200, '天気|だ': -600, '天気|です': -600, '医師|と': -300 };
const POSN = { N: '名詞', V: '動詞', P: '助詞', A: '助動詞', A2: '形容詞', H: 'ひらがなのまま', BOS: '文のはじめ', EOS: '文の終わり' };
const EX = [['きしゃのきしゃがきしゃできしゃした', '早口ことば'], ['にわにはにわにわとりがいる', 'にわにわ'], ['ここではきものをぬぐ', 'ここではきもの'], ['すもももももももものうち', 'すもももも'], ['きょうはいいてんきだ', '天気'], ['はしをわたる', 'はし'], ['かいしゃにいく', '会社']];
const state = { s: EX[0][0], forced: [], learned: {}, learn: true, sel: null };
const lesson = { answer: 'show' };
const cv = $('cv');
const nodeCost = (n) => n.c - (state.learned[`${n.r}|${n.w}`] || 0);
function lattice(s) { const out = []; for (let i = 0; i < s.length; i++) { for (const e of DICT) if (s.startsWith(e.r, i)) out.push({ i, j: i + e.r.length, ...e }); out.push({ i, j: i + 1, r: s[i], w: s[i], p: 'H', c: 6000 }); } return out; }
const key = (n) => `${n.i}-${n.j}-${n.w}`;
function viterbi(s, nodes, forced) {
  const fk = new Set(forced.map(key));
  const L = nodes.filter((n) => fk.has(key(n)) || !forced.some((f) => f.i < n.j && n.i < f.j));
  const ends = { 0: [{ j: 0, p: 'BOS', w: 'BOS', cost: 0 }] };
  for (let i = 0; i < s.length; i++) for (const n of L.filter((x) => x.i === i)) {
    let b = null;
    for (const pv of ends[i] || []) { const cc = (CONN[pv.p][n.p] ?? 2000) + (BI[`${pv.w}|${n.w}`] || 0), v = pv.cost + cc + nodeCost(n); if (!b || v < b.v) b = { v, pv, cc }; }
    if (b) (ends[n.j] = ends[n.j] || []).push({ ...n, cost: b.v, prev: b.pv, cc: b.cc });
  }
  let b = null; for (const pv of ends[s.length] || []) { const v = pv.cost + (CONN[pv.p].EOS ?? 2000); if (!b || v < b.v) b = { v, pv }; }
  if (!b) return null;
  const path = []; let x = b.pv; while (x && x.p !== 'BOS') { path.unshift(x); x = x.prev; }
  return { path, cost: b.v, eos: CONN[b.pv.p].EOS ?? 2000 };
}
let view = null;
function draw() {
  const { ctx, W, H } = canvas(cv), s = state.s, nodes = lattice(s).filter((n) => n.p !== 'H'), res = viterbi(s, lattice(s), state.forced);
  if (!s) return;
  const cw = (W - 20) / s.length, onPath = new Set(res ? res.path.map(key) : []);
  ctx.font = '13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  [...s].forEach((c, i) => { ctx.fillStyle = '#5b6672'; ctx.fillText(c, 10 + cw * (i + 0.5), 10); });
  const lanes = []; const place = [];
  nodes.sort((a, b) => a.i - b.i || b.j - a.j).forEach((n) => { let l = 0; while ((lanes[l] || []).some((m) => m.i < n.j && n.i < m.j)) l++; (lanes[l] = lanes[l] || []).push(n); place.push([n, l]); });
  const lh = Math.min(26, (H - 24) / Math.max(1, lanes.length));
  const pos = new Map();
  place.forEach(([n, l]) => { const x = 10 + cw * n.i + 2, y = 22 + l * lh, w = cw * (n.j - n.i) - 4; pos.set(key(n), [x, y, w]); });
  if (res) { ctx.strokeStyle = COLORS.warm; ctx.lineWidth = 2.5; ctx.beginPath(); res.path.forEach((n, k) => { const p = pos.get(key(n)); if (!p) return; const [x, y, w] = p; if (k === 0) ctx.moveTo(x, y + lh / 2 - 1); else ctx.lineTo(x, y + lh / 2 - 1); ctx.lineTo(x + w, y + lh / 2 - 1); }); ctx.stroke(); ctx.lineWidth = 1; }
  place.forEach(([n]) => { const [x, y, w] = pos.get(key(n)), on = onPath.has(key(n)); ctx.fillStyle = on ? '#fff4ec' : '#f4f6f8'; ctx.strokeStyle = on ? COLORS.warm : '#c4ccd4'; ctx.fillRect(x, y, w, lh - 3); ctx.strokeRect(x, y, w, lh - 3); ctx.fillStyle = COLORS.ink; ctx.font = `${on ? '700 ' : ''}${Math.min(13, lh * 0.55)}px sans-serif`; ctx.fillText(n.w, x + w / 2, y + (lh - 3) / 2); });
  view = { pos };
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', s = state.s, L = lattice(s), res = viterbi(s, L, state.forced);
  $('kIn').value !== s && ($('kIn').value = s); $('learnC').checked = state.learn;
  if (!s || !res) { $('out').textContent = ''; $('segs').innerHTML = ''; $('cands').innerHTML = ''; $('calc').textContent = 'ひらがなを入力しよう。'; redraw(); return; }
  $('out').textContent = hide ? '？' : res.path.map((n) => n.w).join('');
  const fk = new Set(state.forced.map(key));
  $('segs').innerHTML = hide ? '' : res.path.map((n, k) => `<button data-k="${k}" class="${state.sel === k ? 'on' : ''} ${fk.has(key(n)) ? 'forced' : ''}" title="${n.r}">${esc(n.w)}</button>`).join('');
  if (state.sel !== null && res.path[state.sel] && !hide) {
    const cur = res.path[state.sel], here = L.filter((n) => n.i === cur.i && n.w !== cur.w || (n.i === cur.i && n.j !== cur.j));
    const uniq = []; const seen = new Set(); here.sort((a, b) => nodeCost(a) - nodeCost(b)).forEach((n) => { const k = key(n); if (!seen.has(k)) { seen.add(k); uniq.push(n); } });
    $('cands').innerHTML = uniq.slice(0, 10).map((n, k) => `<button class="btn" data-alt="${L.indexOf(n)}">${esc(n.w)}<span class="note">（${n.r}・${nodeCost(n)}）</span></button>`).join('');
  } else $('cands').innerHTML = '';
  $('sCost').textContent = hide ? '？' : res.cost.toLocaleString(); $('sNodes').textContent = `${L.filter((n) => n.p !== 'H').length} 個`;
  $('calc').innerHTML = hide ? '予想してから開こう。' : res.path.map((n, k) => `${k === 0 ? '文のはじめ' : esc(res.path[k - 1].w)}→${esc(n.w)}：つながり ${n.cc} ＋ 単語 ${nodeCost(n)}`).join('<br>') + `<br>${esc(res.path[res.path.length - 1].w)}→文の終わり：${res.eos}<br>合計 ＝ <b>${res.cost.toLocaleString()}</b>`;
  // ほかの変換：区切りを 1 つずつ別の候補に変えたときのコスト
  if (!hide) {
    const alts = [];
    res.path.forEach((cur) => L.filter((n) => n.i === cur.i && n.p !== 'H' && key(n) !== key(cur)).forEach((n) => { const r = viterbi(s, L, [...state.forced, n]); if (r) alts.push([r.path.map((x) => x.w).join(''), r.cost]); }));
    const u = []; const seen = new Set([res.path.map((n) => n.w).join('')]); alts.sort((a, b) => a[1] - b[1]).forEach((a) => { if (!seen.has(a[0])) { seen.add(a[0]); u.push(a); } });
    $('alts').innerHTML = `1 位：${esc(res.path.map((n) => n.w).join(''))}（${res.cost.toLocaleString()}）<br>${u.slice(0, 4).map((a, i) => `${i + 2} 位：${esc(a[0])}（${a[1].toLocaleString()}）`).join('<br>')}`;
  } else $('alts').textContent = '';
  redraw();
}
$('exSel').innerHTML = EX.map(([s, n]) => `<option value="${s}">${n}：${s}</option>`).join('') + '<option value="">（自分で入力）</option>';
$('exSel').addEventListener('change', (e) => { if (!e.target.value) return; state.s = e.target.value; state.forced = []; state.sel = null; render(); });
$('kIn').addEventListener('input', (e) => { state.s = e.target.value.replace(/[^ぁ-ゖー]/g, '').slice(0, 30); state.forced = []; state.sel = null; $('exSel').value = ''; render(); });
$('segs').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (!b) return; const k = Number(b.dataset.k); state.sel = state.sel === k ? null : k; render(); });
$('cands').addEventListener('click', (e) => {
  const b = e.target.closest('[data-alt]'); if (!b) return; const n = lattice(state.s)[Number(b.dataset.alt)];
  state.forced = state.forced.filter((f) => !(f.i < n.j && n.i < f.j)); state.forced.push(n);
  if (state.learn) state.learned[`${n.r}|${n.w}`] = (state.learned[`${n.r}|${n.w}`] || 0) + 1500;
  state.sel = null; render();
});
$('freeBtn').addEventListener('click', () => { state.forced = []; state.sel = null; render(); });
$('learnC').addEventListener('change', (e) => { state.learn = e.target.checked; });
$('forgetBtn').addEventListener('click', () => { state.learned = {}; render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('kana-kanji', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { const s = v.text || v.ex; if (s) { state.s = s; $('exSel').value = v.ex && !v.text ? v.ex : ''; } state.forced = []; state.sel = null; if (v.forget) state.learned = {}; }
  render();
});
