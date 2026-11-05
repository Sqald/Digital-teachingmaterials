'use strict';

/*
 * データベースの正規化（情報Ⅰ (4)）
 * 同じデータを 1 枚・2 枚・3 枚の表で持ち、セルの編集や追加・削除で何がおきるかを確かめる。人はすべて架空。
 */
const { $, seg, esc } = window.Kit;
const base = () => ({
  students: [{ id: 1, name: 'あおい', cid: 10 }, { id: 2, name: 'けんた', cid: 20 }, { id: 3, name: 'さくら', cid: 10 }, { id: 4, name: 'だいち', cid: 30 }, { id: 5, name: 'はる', cid: 20 }, { id: 6, name: 'みく', cid: 10 }],
  clubs: { 10: { name: '吹奏楽部', tid: 1 }, 20: { name: 'サッカー部', tid: 2 }, 30: { name: '情報部', tid: 3 } },
  teachers: { 1: { name: '山田先生', room: '音楽室' }, 2: { name: '佐藤先生', room: '体育教官室' }, 3: { name: '鈴木先生', room: 'PC 室' } },
});
const state = { mode: 'flat', d: base(), flat: [], log: [] };
const lesson = {};
function toFlat(d) { return d.students.map((s) => { const c = d.clubs[s.cid], t = c ? d.teachers[c.tid] : null; return { id: s.id, name: s.name, cid: s.cid, club: c ? c.name : '', teacher: t ? t.name : '', room: t ? t.room : '' }; }); }
function resetAll() { state.d = base(); state.flat = toFlat(state.d); state.log = []; }
const say = (t) => { state.log.unshift(t); };
const COL = { id: '生徒番号', name: '名前', cid: '部活番号', club: '部活名', teacher: '顧問', room: '職員室' };
function tableHTML(title, cols, rows, id, opt = {}) {
  return `<div><div class="label">${title}</div><div class="dt-wrap"><table class="dt"><tr>${cols.map((c) => `<th>${COL[c] || c}</th>`).join('')}</tr>${rows.map((r, i) => `<tr>${cols.map((c) => { const bad = opt.bad && opt.bad(c, r); return `<td class="${bad ? 'bad' : ''}" contenteditable="${c === 'id' || c === 'cid' || c === 'tid' ? 'false' : 'true'}" spellcheck="false" data-t="${id}" data-i="${i}" data-c="${c}">${esc(r[c] ?? '')}</td>`; }).join('')}</tr>`).join('')}</table></div></div>`;
}
function conflicts() {
  if (state.mode !== 'flat') return { groups: new Map(), n: 0 };
  const m = new Map(); for (const r of state.flat) { if (!m.has(r.cid)) m.set(r.cid, new Set()); m.get(r.cid).add(`${r.club}|${r.teacher}|${r.room}`); }
  const bad = new Map(); let n = 0; m.forEach((s, k) => { if (s.size > 1) { bad.set(k, true); n++; } });
  return { groups: bad, n };
}
function clubRows() { return Object.entries(state.d.clubs).map(([k, c]) => ({ cid: k, club: c.name, tid: c.tid })); }
function render() {
  let html = '', cells = 0, dup = 0;
  if (state.mode === 'flat') {
    const cf = conflicts();
    html = tableHTML('生徒・部活・顧問を 1 枚に', ['id', 'name', 'cid', 'club', 'teacher', 'room'], state.flat, 'flat', { bad: (c, r) => cf.groups.has(r.cid) && ['club', 'teacher', 'room'].includes(c) });
    cells = state.flat.length * 6;
    const m = new Map(); state.flat.forEach((r) => m.set(r.cid, (m.get(r.cid) || 0) + 1)); m.forEach((v) => { dup += (v - 1) * 3; });
    $('conflict').textContent = `${cf.n} か所`; $('conflict').className = `v ${cf.n ? 'bad' : 'good'}`;
  } else if (state.mode === 'two') {
    const cr = Object.entries(state.d.clubs).map(([k, c]) => ({ cid: k, club: c.name, teacher: state.d.teachers[c.tid].name, room: state.d.teachers[c.tid].room }));
    html = tableHTML('生徒の表', ['id', 'name', 'cid'], state.d.students, 'students') + tableHTML('部活の表', ['cid', 'club', 'teacher', 'room'], cr, 'clubs2');
    cells = state.d.students.length * 3 + cr.length * 4; $('conflict').textContent = '0 か所'; $('conflict').className = 'v good';
  } else {
    html = tableHTML('生徒の表', ['id', 'name', 'cid'], state.d.students, 'students') + tableHTML('部活の表', ['cid', 'club', 'tid'], clubRows(), 'clubs3') + tableHTML('先生の表', ['tid', 'teacher', 'room'], Object.entries(state.d.teachers).map(([k, t]) => ({ tid: k, teacher: t.name, room: t.room })), 'teachers');
    cells = state.d.students.length * 3 + Object.keys(state.d.clubs).length * 3 + Object.keys(state.d.teachers).length * 3; $('conflict').textContent = '0 か所'; $('conflict').className = 'v good';
  }
  $('tables').innerHTML = html;
  $('cells').textContent = `${cells} マス`; $('dup').textContent = `${dup} マス`;
  $('status').innerHTML = state.mode === 'flat' ? '吹奏楽部の顧問の名前は、何か所に書かれている？ マスを押して 1 か所だけ直してみよう。' : `<span class="pill ok">1 つの事実は 1 か所</span> 顧問を変えるときは 1 マス直すだけ。すべての生徒に反映される。`;
  $('log').innerHTML = state.log.map((l) => `<div>${l}</div>`).join('') || '上のボタンを押そう。';
  $('task').textContent = { flat: '1 枚の表で 3 つの操作を試そう。', two: '2 枚に分けて、同じ操作を試そう。', three: '3 枚に分けて、同じ操作を試そう。' }[state.mode];
}
$('tables').addEventListener('focusout', (e) => {
  const td = e.target.closest('td[contenteditable="true"]'); if (!td) return;
  const v = td.textContent.trim(), t = td.dataset.t, i = Number(td.dataset.i), c = td.dataset.c;
  if (t === 'flat') state.flat[i][c] = v;
  else if (t === 'students') state.d.students[i][c] = v;
  else if (t === 'clubs2') { const k = Object.keys(state.d.clubs)[i], cl = state.d.clubs[k]; if (c === 'club') cl.name = v; else state.d.teachers[cl.tid][c === 'teacher' ? 'name' : 'room'] = v; state.flat = toFlat(state.d); }
  else if (t === 'clubs3') { const k = Object.keys(state.d.clubs)[i]; state.d.clubs[k].name = v; state.flat = toFlat(state.d); }
  else if (t === 'teachers') { const k = Object.keys(state.d.teachers)[i]; state.d.teachers[k][c === 'teacher' ? 'name' : 'room'] = v; state.flat = toFlat(state.d); }
  render();
});
$('tUpdate').addEventListener('click', () => {
  if (state.mode === 'flat') { let n = 0; state.flat.forEach((r) => { if (r.cid === 10 && r.teacher === '山田先生') n++; }); const first = state.flat.find((r) => r.cid === 10); if (first) first.teacher = '田中先生'; say(`吹奏楽部の顧問を田中先生に。<b>${n} か所</b>直す必要があるのに、1 か所だけ直すと<span style="color:#b4471a">食いちがい</span>がおきた！`); }
  else { state.d.teachers[1].name = '田中先生'; state.flat = toFlat(state.d); say('先生の情報を <b>1 か所</b>直すだけで、吹奏楽部の全員に反映された。'); }
  render();
});
$('tDelete').addEventListener('click', () => {
  if (state.mode === 'flat') { state.flat = state.flat.filter((r) => r.name !== 'だいち'); say('情報部は だいち さん 1 人だけ。行を消すと<span style="color:#b4471a">情報部と鈴木先生の情報まで消えた</span>！（削除時異常）'); }
  else { state.d.students = state.d.students.filter((s) => s.name !== 'だいち'); state.flat = toFlat(state.d); say('生徒の表から消しただけ。部活の表に情報部は残っている。'); }
  render();
});
$('tInsert').addEventListener('click', () => {
  if (state.mode === 'flat') say('新しい「美術部」を作りたい。でも生徒番号も名前もまだない行は<span style="color:#b4471a">入れられない</span>！（挿入時異常）');
  else { if (!state.d.clubs[40]) { state.d.teachers[4] = { name: '高橋先生', room: '美術室' }; state.d.clubs[40] = { name: '美術部', tid: 4 }; } say('部活の表（と先生の表）に行を足すだけ。生徒がまだいなくても追加できる。'); }
  render();
});
$('resetBtn').addEventListener('click', () => { resetAll(); render(); });
const setMode = seg('modeSeg', (v) => { state.mode = v; if (v !== 'flat') { const base2 = base(); if (!state.d) state.d = base2; } render(); });
resetAll(); render();
window.Steps.init('db-normalization', (v, { entered }) => {
  if (entered) { if (v.reset) resetAll(); if (v.mode) { state.mode = v.mode; setMode(v.mode); } render(); }
});
