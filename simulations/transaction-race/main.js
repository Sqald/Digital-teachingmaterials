'use strict';

/*
 * 同時に更新するとデータが消える（情報Ⅱ (4)）。2 人の手順を生徒が 1 手ずつ進める。ロックの有無で結果を比べ、乱数の順番で何度も試して割合を出す。
 */
const { $, seg, range, rng, esc, num } = window.Kit;
const SC = {
  bank: { name: '入金', init: { 残高: 5000 }, want: (d) => d.残高 === 7000, wantT: '正しい答え：5000 ＋ 1000 ＋ 1000 ＝ 7000 円', steps: (me) => [{ t: '残高を読む', f: (d, v) => { v.x = d.残高; } }, { t: '1000 円足す', f: (d, v) => { v.x += 1000; } }, { t: '残高に書く', f: (d, v) => { d.残高 = v.x; } }], res: ['残高'] },
  seat: { name: '座席', init: { のこり: 1, 予約した人: '' }, want: (d) => d.のこり >= 0 && !d.重複, wantT: '正しい答え：どちらか 1 人だけが予約できる', steps: (me) => [{ t: 'のこり席を読む', f: (d, v) => { v.x = d.のこり; } }, { t: '1 席以上か確かめる', f: (d, v) => { v.ok = v.x >= 1; } }, { t: 'のこりを減らして名前を書く', f: (d, v) => { if (v.ok) { if (d.予約した人) d.重複 = true; d.のこり = v.x - 1; d.予約した人 = `${d.予約した人}${me}`; } } }], res: ['のこり'] },
  dead: { name: '送金', init: { X: 1000, Y: 1000 }, want: (d) => d.X + d.Y === 2000, wantT: '正しい答え：2 つの口座の合計は 2000 円のまま', steps: (me) => (me === 'A' ? [{ t: 'X を読む', res: 'X', f: (d, v) => { v.x = d.X; } }, { t: 'X に書く（−100）', res: 'X', f: (d, v) => { d.X = v.x - 100; } }, { t: 'Y を読む', res: 'Y', f: (d, v) => { v.y = d.Y; } }, { t: 'Y に書く（＋100）', res: 'Y', f: (d, v) => { d.Y = v.y + 100; } }] : [{ t: 'Y を読む', res: 'Y', f: (d, v) => { v.y = d.Y; } }, { t: 'Y に書く（−100）', res: 'Y', f: (d, v) => { d.Y = v.y - 100; } }, { t: 'X を読む', res: 'X', f: (d, v) => { v.x = d.X; } }, { t: 'X に書く（＋100）', res: 'X', f: (d, v) => { d.X = v.x + 100; } }]), res: ['X', 'Y'], perRes: true },
};
const state = { sc: 'bank', lock: 'none', d: {}, who: { A: null, B: null }, locks: {}, log: [], n: 1000, stats: null };
function fresh(sc, lock) { const S = SC[sc], mk = (me) => ({ me, pc: 0, v: {}, steps: S.steps(me), held: new Set() }); return { d: { ...S.init }, A: mk('A'), B: mk('B'), locks: {}, lock, sc }; }
// 1 手進める。待たされたら false
function stepOne(w, me) {
  const P = w[me], S = SC[w.sc]; if (P.pc >= P.steps.length) return 'done';
  const st = P.steps[P.pc];
  if (w.lock === 'lock') { const need = S.perRes ? [st.res] : S.res; for (const r of need) { if (w.locks[r] && w.locks[r] !== me) return 'wait'; } need.forEach((r) => { w.locks[r] = me; P.held.add(r); }); }
  st.f(w.d, P.v); P.pc++;
  if (P.pc >= P.steps.length) { P.held.forEach((r) => { delete w.locks[r]; }); P.held.clear(); }
  return 'ok';
}
function result(w) { const S = SC[w.sc], fin = w.A.pc >= w.A.steps.length && w.B.pc >= w.B.steps.length; if (!fin) return { fin: false }; return { fin: true, ok: S.want(w.d) }; }
const W = () => state.w;
function render() {
  const w = W(), S = SC[state.sc], db = Object.entries(w.d).filter(([k]) => k !== '重複');
  const col = (me) => { const P = w[me], wait = P.pc < P.steps.length && w.lock === 'lock' && (S.perRes ? [P.steps[P.pc].res] : S.res).some((r) => w.locks[r] && w.locks[r] !== me); return `<div class="panel" style="flex:1;min-width:190px;box-shadow:none"><b>${me} さん</b><div style="display:flex;flex-direction:column;gap:3px">${P.steps.map((s, i) => `<div class="note" style="padding:3px 6px;border-radius:6px;background:${i < P.pc ? '#e7f5ee' : i === P.pc ? '#fff3b8' : '#f4f5f7'}">${i < P.pc ? '✓ ' : ''}${esc(s.t)}</div>`).join('')}</div><div class="note mono">手元：${esc(JSON.stringify(P.v))}</div><button class="btn primary" data-me="${me}" ${P.pc >= P.steps.length ? 'disabled' : ''}>${wait ? '待っている…' : '次の手'}</button>${P.held.size ? `<span class="pill warn">🔒 ${[...P.held].join('・')}</span>` : ''}</div>`; };
  const dbBox = `<div class="panel" style="flex:1;min-width:150px;box-shadow:none;background:#fff8ef"><b>データベース</b>${db.map(([k, v]) => `<div class="mono" style="font-size:1.25rem"><span class="note">${esc(k)}</span><br><b>${esc(v === '' ? '（なし）' : v)}</b></div>`).join('')}<div class="note">${S.res.filter((r) => w.locks[r]).map((r) => `${r}：${w.locks[r]} が使用中`).join('、') || 'ロックなし'}</div></div>`;
  $('board').innerHTML = col('A') + dbBox + col('B');
  $('board').querySelectorAll('[data-me]').forEach((b) => b.addEventListener('click', () => { const me = b.dataset.me, r = stepOne(w, me); state.log.unshift(r === 'wait' ? `${me}：ほかの人のロックが外れるのを待っている` : `${me}：${w[me].steps[w[me].pc - 1]?.t ?? ''}`); render(); }));
  const res = result(w), aBlocked = w.lock === 'lock' && w.A.pc < w.A.steps.length && (S.perRes ? [w.A.steps[w.A.pc].res] : S.res).some((r) => w.locks[r] === 'B'), bBlocked = w.lock === 'lock' && w.B.pc < w.B.steps.length && (S.perRes ? [w.B.steps[w.B.pc].res] : S.res).some((r) => w.locks[r] === 'A');
  $('verdict').innerHTML = res.fin ? (res.ok ? `<span class="pill ok">正しい結果</span> ${esc(S.wantT)}` : `<span class="pill warn">まちがった結果！</span> ${esc(S.wantT)}`) : aBlocked && bBlocked ? '<span class="pill warn">デッドロック！</span> A は B を、B は A を待っている。どちらも永久に進めない。' : `2 人のボタンを好きな順に押そう。${esc(S.wantT)}`;
  $('log').innerHTML = state.log.slice(0, 20).map((l) => `<div>${esc(l)}</div>`).join('') || '操作の記録';
  $('nR').value = state.n; $('nV').textContent = `${state.n} 回`;
  const st = state.stats; $('ok').textContent = st ? `${st.ok} 回` : '—'; $('bad').textContent = st ? `${st.bad} 回` : '—'; $('stuck').textContent = st ? `${st.stuck} 回` : '—';
}
function reset() { state.w = fresh(state.sc, state.lock); state.log = []; render(); }
function sim() { const R = rng(11), s = { ok: 0, bad: 0, stuck: 0 }; for (let k = 0; k < state.n; k++) { const w = fresh(state.sc, state.lock); let g = 0, stuck = false; for (;;) { const a = w.A.pc < w.A.steps.length, b = w.B.pc < w.B.steps.length; if (!a && !b) break; const me = a && b ? (R() < 0.5 ? 'A' : 'B') : a ? 'A' : 'B'; const r = stepOne(w, me); if (r === 'wait') { const other = me === 'A' ? 'B' : 'A'; const r2 = w[other].pc < w[other].steps.length ? stepOne(w, other) : 'wait'; if (r2 === 'wait') { stuck = true; break; } } if (++g > 100) { stuck = true; break; } } if (stuck) s.stuck++; else if (SC[state.sc].want(w.d)) s.ok++; else s.bad++; } state.stats = s; render(); }
$('scSel').addEventListener('change', (e) => { state.sc = e.target.value; state.stats = null; reset(); });
const setLock = seg('lockSeg', (v) => { state.lock = v; state.stats = null; reset(); });
$('resetBtn').addEventListener('click', reset);
$('runBtn').addEventListener('click', sim);
range('nR', (v) => { state.n = Math.round(v); render(); });
reset();
window.Steps.init('transaction-race', (v, { entered }) => {
  if (entered) { if (v.sc) { state.sc = v.sc; $('scSel').value = v.sc; } if (v.lock) { state.lock = v.lock; setLock(v.lock); } state.stats = null; reset(); }
});
