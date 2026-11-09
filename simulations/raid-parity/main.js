'use strict';

/*
 * RAID とパリティ。入れた文字を UTF-8 のバイトにして、RAID 0（ストライピング）・RAID 1（ミラーリング）・RAID 5（パリティを行ごとにずらして分散）でディスクに本当に配置する。こわしたディスクのバイトは、RAID 1 は鏡から、RAID 5 は同じ行ののこりのバイトの XOR から本当に計算して復元し、文字に戻す。
 */
const { $, seg, num, esc } = window.Kit;
const state = { lv: 5, n: 4, data: '情報Ⅰ RAID', dead: new Set(), sel: 0 };
const lesson = { answer: 'show' };
const H2 = (v) => v.toString(16).toUpperCase().padStart(2, '0');
function layout() {
  const B = [...new TextEncoder().encode(state.data)], n = state.lv === 1 ? 2 : state.n, rows = [];
  if (state.lv === 0) for (let i = 0; i < B.length; i += n) rows.push(Array.from({ length: n }, (_, d) => ({ v: B[i + d] ?? 0, k: 'd', idx: i + d < B.length ? i + d : -1 })));
  if (state.lv === 1) B.forEach((b, i) => rows.push([{ v: b, k: 'd', idx: i }, { v: b, k: 'm', idx: i }]));
  if (state.lv === 5) { const w = n - 1; for (let i = 0, r = 0; i < B.length; i += w, r++) { const pd = n - 1 - (r % n), row = []; let p = 0, k = 0; for (let d = 0; d < n; d++) { if (d === pd) { row.push(null); continue; } const v = B[i + k] ?? 0; row.push({ v, k: 'd', idx: i + k < B.length ? i + k : -1 }); p ^= v; k++; } row[pd] = { v: p, k: 'p', idx: -1 }; rows.push(row); } }
  return { rows, n, B };
}
function recover(L) {
  const out = new Map(); let lost = false;
  L.rows.forEach((row, r) => row.forEach((c, d) => { if (!state.dead.has(d)) { if (c.idx >= 0 && c.k === 'd') out.set(c.idx, c.v); if (c.idx >= 0 && c.k === 'm' && !out.has(c.idx)) out.set(c.idx, c.v); return; }
    if (state.lv === 1) { const o = row[1 - d]; if (!state.dead.has(1 - d)) { if (c.idx >= 0) out.set(c.idx, o.v); c.rec = o.v; } else lost = true; return; }
    if (state.lv === 5) { if (state.dead.size === 1) { const v = row.reduce((a, q, j) => (j === d ? a : a ^ q.v), 0); c.rec = v; if (c.idx >= 0) out.set(c.idx, v); } else lost = true; return; }
    lost = true; }));
  return { out, lost: lost && L.B.some((_, i) => !out.has(i)) };
}
function render() {
  const hide = lesson.answer !== 'show', L = layout(), Rv = recover(L), n = L.n;
  [...state.dead].forEach((d) => { if (d >= n) state.dead.delete(d); });
  if (document.activeElement !== $('dIn')) $('dIn').value = state.data;
  $('nR').value = state.n; $('nV').textContent = state.lv === 1 ? '2（RAID 1）' : state.n; $('nR').disabled = state.lv === 1;
  $('rd').innerHTML = `<tr><th>行</th>${Array.from({ length: n }, (_, d) => `<th class="${state.dead.has(d) ? 'deadh' : ''}"><button class="btn" data-d="${d}" aria-label="ディスク ${d + 1} をこわす・直す">ディスク ${d + 1}${state.dead.has(d) ? ' ✕' : ''}</button></th>`).join('')}</tr>${L.rows.map((row, r) => `<tr data-r="${r}" class="${r === state.sel ? 'sel' : ''}"><td>${r + 1}</td>${row.map((c, d) => state.dead.has(d) ? `<td class="${c.rec !== undefined && !hide ? 'rec' : 'dead'}">${c.rec !== undefined && !hide ? H2(c.rec) : '✕'}</td>` : `<td class="${c.k === 'p' ? 'p' : c.k === 'm' ? 'm' : ''}">${c.k === 'p' ? 'P ' : ''}${H2(c.v)}</td>`).join('')}</tr>`).join('')}`;
  const row = L.rows[Math.min(state.sel, L.rows.length - 1)];
  if (state.lv === 5 && row) { const bin = (v) => v.toString(2).padStart(8, '0'), dd = [...state.dead][0]; $('xor').innerHTML = `行 ${state.sel + 1} の計算：<br>${row.map((c, d) => `${c.k === 'p' ? 'パリティ' : `データ　`} ディスク ${d + 1}：${state.dead.has(d) && hide ? '????????' : bin(c.v)}`).join('<br>')}${state.dead.size === 1 && !hide ? `<br>こわれたディスク ${dd + 1} ＝ ほかの XOR ＝ ${row.filter((_, d) => d !== dd).map((c) => bin(c.v)).join(' ⊕ ')} ＝ <b>${bin(row[dd].rec)}</b>（${H2(row[dd].rec)}）` : '<br>パリティ ＝ 同じ行のデータを全部 XOR したもの'}`; } else $('xor').textContent = state.lv === 1 ? 'RAID 1：ディスク 2 はディスク 1 と同じ中身（鏡）。' : 'RAID 0：パリティも鏡もない。';
  const bytes = L.B.map((_, i) => Rv.out.get(i)), ok = bytes.every((b) => b !== undefined), text = ok ? new TextDecoder().decode(new Uint8Array(bytes)) : null;
  $('sR').textContent = hide ? '？' : ok ? text : '読めない'; $('sR').className = `v mono ${hide ? '' : ok ? 'good' : 'bad'}`;
  const cap = state.lv === 0 ? n : state.lv === 1 ? 1 : n - 1; $('sC').textContent = `${cap} ／ ${n} 台分`; $('sK').textContent = state.lv === 0 ? '0 台' : '1 台';
  $('calc').innerHTML = hide ? '読み出せる？ 予想してから開こう。' : `${state.dead.size ? `こわれたディスク：${[...state.dead].map((d) => d + 1).join('・')}　→ ${ok ? (state.lv === 5 ? 'のこりの XOR で全部復元できた' : '鏡から読めた') : 'データが失われた'}` : 'こわれたディスクなし'}<br>使える容量の割合 ＝ ${cap} ÷ ${n} ＝ ${(cap / n * 100).toFixed(0)}%`;
}
$('rd').addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b) { const d = Number(b.dataset.d); if (state.dead.has(d)) state.dead.delete(d); else state.dead.add(d); render(); return; } const tr = e.target.closest('[data-r]'); if (tr) { state.sel = Number(tr.dataset.r); render(); } });
$('dIn').addEventListener('input', (e) => { state.data = e.target.value; state.sel = 0; render(); });
const setLv = seg('lvSeg', (v) => { state.lv = Number(v); state.dead.clear(); state.sel = 0; render(); });
$('nR').addEventListener('input', (e) => { state.n = Math.round(Number(e.target.value)); if (state.lv === 5) state.n = Math.max(3, state.n); state.dead.clear(); render(); });
render();
window.Steps.init('raid-parity', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.lv) { state.lv = Number(v.lv); setLv(v.lv); } if (num(v.n)) state.n = Math.max(state.lv === 5 ? 3 : 2, num(v.n)); if (v.data) state.data = v.data; if (v.dead !== undefined && v.dead !== '') state.dead = new Set(String(v.dead).split(/[\s,、]+/).map(Number).filter((d) => d >= 1).map((d) => d - 1)); else state.dead = new Set(); }
  render();
});
