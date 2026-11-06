'use strict';

/*
 * SQL インジェクションと防ぎ方（基本情報 セキュリティ）。画面の中だけの小さな SQL の WHERE 句の処理系で、本当に命令を解釈する。データは架空。外には通信しない。
 */
const { $, seg, esc } = window.Kit;
const USERS = [{ id: 1, name: 'admin', password: 'S3cret!x', role: '管理者' }, { id: 2, name: 'hanako', password: 'hana2026', role: '生徒' }, { id: 3, name: 'taro', password: 'taro1234', role: '生徒' }, { id: 4, name: "o'neil", password: 'neil7777', role: '生徒' }];
const EX = { ok: ['hanako', 'hana2026'], ng: ['hanako', 'aaaa'], or: ["' OR '1'='1", "' OR '1'='1"], cm: ["admin' --", ''], q: ["o'neil", 'neil7777'] };
const state = { mode: 'concat', u: '', p: '', result: null };
const lesson = { answer: 'show' };
function tokenize(s) {
  const out = []; let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    if (s.startsWith('--', i)) { out.push({ t: 'comment', v: s.slice(i) }); break; }
    if (c === "'") { let j = i + 1, v = ''; for (;;) { if (j >= s.length) throw new Error('文字列が閉じていない'); if (s[j] === "'") { if (s[j + 1] === "'") { v += "'"; j += 2; continue; } break; } v += s[j++]; } out.push({ t: 'str', v, raw: s.slice(i, j + 1) }); i = j + 1; continue; }
    if (/[=()*,<>]/.test(c)) { out.push({ t: 'op', v: c }); i++; continue; }
    const m = s.slice(i).match(/^[A-Za-z_0-9]+/); if (!m) throw new Error(`「${c}」が読めない`); out.push({ t: 'word', v: m[0] }); i += m[0].length;
  }
  return out;
}
function runWhere(tok, row) {
  let p = 0; const peek = () => tok[p], word = (w) => peek() && peek().t === 'word' && peek().v.toUpperCase() === w;
  const term = () => { const a = peek(); if (!a) throw new Error('式が途中で終わっている'); p++; if (a.t === 'str') return a.v; if (a.t === 'word') { if (/^\d+$/.test(a.v)) return a.v; if (a.v in row) return String(row[a.v]); throw new Error(`列 ${a.v} はない`); } throw new Error('式が読めない'); };
  const cmp = () => { if (peek() && peek().t === 'op' && peek().v === '(') { p++; const v = or(); if (!peek() || peek().v !== ')') throw new Error(') がない'); p++; return v; } const a = term(); if (!peek() || peek().v !== '=') throw new Error('= がない'); p++; return a === term(); };
  const and = () => { let v = cmp(); while (word('AND')) { p++; const b = cmp(); v = v && b; } return v; };
  function or() { let v = and(); while (word('OR')) { p++; const b = and(); v = v || b; } return v; }
  const v = or(); if (p < tok.length) throw new Error(`「${tok[p].v}」の前で命令が終わるはず`); return v;
}
function build() {
  if (state.mode === 'bind') return { parts: [['SELECT * FROM users WHERE name = ? AND password = ?', 0], ['\n値 1 ＝ ', 0], [state.u, 1], ['\n値 2 ＝ ', 0], [state.p, 1]], bind: true };
  const f = (v) => (state.mode === 'escape' ? v.replace(/'/g, "''") : v), u = f(state.u), p = f(state.p);
  return { parts: [["SELECT * FROM users WHERE name = '", 0], [u, 1], ["' AND password = '", 0], [p, 1], ["'", 0]], text: `SELECT * FROM users WHERE name = '${u}' AND password = '${p}'` };
}
function execute() {
  const B = build();
  if (B.bind) { state.tok = null; state.result = { rows: USERS.filter((r) => r.name === state.u && r.password === state.p) }; return; }
  try {
    const where = B.text.slice(B.text.indexOf('WHERE') + 5); let tok = tokenize(where); state.tok = tok; tok = tok.filter((t) => t.t !== 'comment');
    state.result = { rows: USERS.filter((r) => runWhere(tok, r)) };
  } catch (e) { state.result = { error: e.message }; state.tok = state.tok || []; }
}
function render() {
  const B = build(), hide = lesson.answer !== 'show';
  $('sql').innerHTML = B.parts.map(([t, inp]) => (inp ? `<span style="color:#ffb59d;font-weight:700">${esc(t)}</span>` : esc(t))).join('');
  const r = state.result;
  $('res').innerHTML = !r ? '入力して「ログイン」を押そう。' : hide ? '結果はどうなる？ 予想してから、先生の合図で開こう。' : r.error ? `<span class="pill warn">命令のエラー</span> ${esc(r.error)}。エラーの中身をそのまま見せると、攻撃の手がかりになる。` : r.rows.length === 0 ? '<span class="pill ok">ログインできない</span> 名前とパスワードが合う人はいない。' : r.rows.length === 1 && r.rows[0].name === state.u && r.rows[0].password === state.p ? `<span class="pill ok">正しくログイン</span> ${esc(r.rows[0].name)} さん（${r.rows[0].role}）` : `<span class="pill warn">パスワードなしで入れた！</span> ${r.rows.length} 人分の行が返り、先頭の ${esc(r.rows[0].name)}（${r.rows[0].role}）としてログインしてしまう。`;
  const hits = new Set(r && r.rows && !hide ? r.rows.map((x) => x.id) : []);
  $('tb').innerHTML = `<tr><th>id</th><th>name</th><th>password</th><th>role</th></tr>${USERS.map((u) => `<tr class="${hits.has(u.id) ? 'on' : ''}"><td>${u.id}</td><td class="mono">${esc(u.name)}</td><td class="mono">${esc(u.password)}</td><td>${u.role}</td></tr>`).join('')}`;
  const toks = state.tok; const col = { str: '#e7f5ee', word: '#e3effb', op: '#f4f5f7', comment: '#f4f5f7' };
  if (state.mode === 'bind') { $('toks').innerHTML = ''; $('tokNote').innerHTML = '命令の形は入力より先に決まっている。入力はどんな文字でも「値」のまま。'; }
  else if (toks && r) { $('toks').innerHTML = toks.map((t) => `<span class="mono" style="padding:2px 6px;border-radius:6px;background:${/^(or|and)$/i.test(t.v) && t.t === 'word' ? '#fdeee6' : col[t.t]};font-size:0.82rem">${esc(t.raw || t.v)}</span>`).join(''); $('tokNote').innerHTML = 'WHERE の後ろを、データベースはこう区切って読む。緑が文字列、赤が命令の言葉。灰色の -- 以降は無視される。'; }
  else { $('toks').innerHTML = ''; $('tokNote').textContent = 'ログインを押すと、命令の読まれ方が出る。'; }
}
function setInput(k) { const e = EX[k]; if (!e) return; state.u = e[0]; state.p = e[1]; $('u').value = e[0]; $('p').value = e[1]; $('exSel').value = k; state.result = null; state.tok = null; }
const setMode = seg('modeSeg', (v) => { state.mode = v; if (state.result) execute(); render(); });
$('u').addEventListener('input', (e) => { state.u = e.target.value; state.result = null; state.tok = null; render(); });
$('p').addEventListener('input', (e) => { state.p = e.target.value; state.result = null; state.tok = null; render(); });
$('exSel').addEventListener('change', (e) => { setInput(e.target.value); render(); });
$('goBtn').addEventListener('click', () => { execute(); render(); });
setInput('ok'); render();
window.Steps.init('sql-injection', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.mode) { state.mode = v.mode; setMode(v.mode); } if (v.ex) setInput(v.ex); }
  $('modeSeg').querySelectorAll('button').forEach((b) => { b.disabled = !!v.modeLock && b.dataset.v !== state.mode; });
  render();
});
