'use strict';

/*
 * おすすめはどう決まる（協調フィルタリング）。ユーザーどうしの類似度を、共通して評価した作品の「平均からの差」のコサイン（ピアソン相関）で本当に計算し、似ている上位 k 人の差の重み付き平均で点数を予想する。作品とデータは架空。
 */
const { $, esc, num } = window.Kit;
const ITEMS = ['宇宙戦士ギャラクシー', 'サッカー王子', '忍者ラン', 'ロボット大戦', '料理の星', '恋する図書館', 'おばけ屋敷の謎', '名探偵ねこ', '島でのんびり', '音楽部の夏'];
const USERS = [['アオイ', [4, 0, 5, 4, 0, 1, 5, 5, 0, 2]], ['ハルト', [5, 4, 5, 5, 1, 0, 3, 0, 1, 2]], ['ユイ', [1, 2, 0, 1, 5, 5, 2, 3, 5, 4]], ['ソウタ', [5, 5, 4, 0, 2, 1, 0, 2, 1, 3]], ['メイ', [0, 1, 1, 2, 4, 5, 3, 4, 5, 5]], ['リク', [4, 5, 5, 4, 0, 2, 4, 3, 0, 1]], ['サクラ', [2, 0, 1, 1, 5, 4, 1, 0, 4, 5]], ['レン', [3, 2, 4, 3, 1, 1, 5, 5, 2, 0]]];
const PRE = { action: ['アクションが好き', [5, 0, 4, 0, 1, 0, 0, 0, 1, 0]], calm: ['のんびり・恋愛が好き', [0, 0, 1, 0, 5, 4, 0, 0, 0, 0]], mystery: ['なぞときが好き', [0, 0, 0, 3, 0, 0, 5, 0, 0, 1]], aoi: ['アオイと同じ', [4, 0, 5, 4, 0, 1, 5, 5, 0, 2]] };
const state = { me: Array(10).fill(0), k: 3, sel: null };
const lesson = { answer: 'show' };
const mean = (r) => { const v = r.filter((x) => x); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };
function sim(a, b) {
  const ma = mean(a), mb = mean(b); let n = 0, xy = 0, xx = 0, yy = 0;
  for (let i = 0; i < a.length; i++) if (a[i] && b[i]) { n++; const x = a[i] - ma, y = b[i] - mb; xy += x * y; xx += x * x; yy += y * y; }
  return n >= 2 && xx > 0 && yy > 0 ? { s: xy / Math.sqrt(xx * yy), c: n } : { s: 0, c: n };
}
function predict(i) {
  const me = state.me, mm = mean(me);
  const nb = USERS.map(([n, r]) => ({ n, r, ...sim(me, r) })).filter((u) => u.r[i] && u.s > 0).sort((a, b) => b.s - a.s).slice(0, state.k);
  if (!nb.length) return null;
  const num_ = nb.reduce((a, u) => a + u.s * (u.r[i] - mean(u.r)), 0), den = nb.reduce((a, u) => a + u.s, 0);
  return { p: Math.max(1, Math.min(5, mm + num_ / den)), nb, mm, num_, den };
}
const popular = () => ITEMS.map((t, i) => { const v = USERS.map((u) => u[1][i]).filter((x) => x); return [i, v.reduce((a, b) => a + b, 0) / v.length]; }).sort((a, b) => b[1] - a[1]);
function render() {
  const hide = lesson.answer !== 'show', me = state.me, rated = me.filter((x) => x).length;
  $('mine').innerHTML = ITEMS.map((t, i) => `<tr><td><button class="btn" data-sel="${i}" style="padding:2px 8px">${esc(t)}</button></td><td class="stars">${[1, 2, 3, 4, 5].map((s) => `<button data-i="${i}" data-s="${s}" class="${me[i] >= s ? 'on' : ''}" aria-label="${esc(t)} に ${s} 点">★</button>`).join('')}</td></tr>`).join('');
  $('mx').innerHTML = `<tr><th></th>${ITEMS.map((t, i) => `<th class="${state.sel === i ? 'sel' : ''}" title="${esc(t)}">${i + 1}</th>`).join('')}<th>平均</th></tr>${USERS.map(([n, r]) => `<tr><th>${n}</th>${r.map((x) => `<td class="${x ? '' : 'r0'}">${x}</td>`).join('')}<td>${mean(r).toFixed(1)}</td></tr>`).join('')}<tr class="me"><th>あなた</th>${me.map((x) => `<td class="${x ? '' : 'r0'}">${x}</td>`).join('')}<td>${rated ? mean(me).toFixed(1) : '—'}</td></tr>`;
  const sims = USERS.map(([n, r]) => ({ n, ...sim(me, r) }));
  $('sims').innerHTML = hide ? '<div class="note">似ているのはだれ？ 予想してから開こう。</div>' : sims.map((u) => `<div style="display:grid;grid-template-columns:3.5em 1fr 4.2em;gap:6px;align-items:center"><span>${u.n}</span><span><span class="bar ${u.s < 0 ? 'neg' : ''}" style="width:${Math.abs(u.s) * 100}%"></span></span><span class="mono">${u.s.toFixed(2)}</span></div>`).join('') + '<div class="note">1 に近いほど似ている、−1 に近いほど反対の好み（共通の作品が 2 つ以上のとき）</div>';
  $('kR').value = state.k; $('kV').textContent = `${state.k} 人`;
  const cands = ITEMS.map((t, i) => [i, me[i] ? null : predict(i)]).filter((x) => x[1]).sort((a, b) => b[1].p - a[1].p);
  $('recs').innerHTML = rated < 2 ? `評価が少なくて、好みがわからない（コールドスタート）。<br>とりあえず人気順：${popular().slice(0, 3).map(([i, v]) => `${esc(ITEMS[i])}（平均 ${v.toFixed(1)}）`).join('、')}` : hide ? '？' : cands.length ? cands.slice(0, 3).map(([i, r], k) => `${k + 1}. <b>${esc(ITEMS[i])}</b>　予想 ${r.p.toFixed(2)} 点`).join('<br>') : '似ている人がまだ見つからない。もう少し評価しよう。';
  const i = state.sel;
  if (i === null) $('calc').textContent = '左の作品名を押すと、その作品の予想の計算が出る。';
  else if (me[i]) $('calc').innerHTML = `「${esc(ITEMS[i])}」はもう ${me[i]} 点をつけている。`;
  else { const r = predict(i); $('calc').innerHTML = !r ? `「${esc(ITEMS[i])}」を見た人の中に、好みの似た人がいない。` : hide ? '？' : `「${esc(ITEMS[i])}」の予想<br>＝ あなたの平均 ${r.mm.toFixed(2)} ＋ (${r.nb.map((u) => `${u.s.toFixed(2)}×(${u.r[i]}−${mean(u.r).toFixed(2)})`).join(' ＋ ')}) ÷ (${r.nb.map((u) => u.s.toFixed(2)).join(' ＋ ')})<br>＝ ${r.mm.toFixed(2)} ＋ ${r.num_.toFixed(2)} ÷ ${r.den.toFixed(2)} ＝ <b>${r.p.toFixed(2)} 点</b><br><span class="note">参考にした人：${r.nb.map((u) => u.n).join('・')}</span>`; }
}
$('mine').addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (b) { const i = Number(b.dataset.i), s = Number(b.dataset.s); state.me[i] = state.me[i] === s ? 0 : s; render(); return; } const t = e.target.closest('[data-sel]'); if (t) { state.sel = Number(t.dataset.sel); render(); } });
$('preSel').innerHTML = '<option value="">例の好みを入れる…</option>' + Object.entries(PRE).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('preSel').addEventListener('change', (e) => { const p = PRE[e.target.value]; if (p) { state.me = p[1].slice(); render(); } });
$('clrBtn').addEventListener('click', () => { state.me = Array(10).fill(0); $('preSel').value = ''; render(); });
$('kR').addEventListener('input', (e) => { state.k = Math.round(Number(e.target.value)); render(); });
render();
window.Steps.init('recommend-cf', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.pre === 'none') state.me = Array(10).fill(0); else if (v.pre && PRE[v.pre]) { state.me = PRE[v.pre][1].slice(); $('preSel').value = v.pre; } if (num(v.k)) state.k = Math.max(1, Math.min(8, Math.round(num(v.k)))); if (num(v.sel) !== null) state.sel = Math.max(0, Math.min(9, Math.round(num(v.sel)) - 1)); }
  render();
});
