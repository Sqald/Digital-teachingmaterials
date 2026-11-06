'use strict';

/*
 * パスワードの保存とソルト（基本情報 セキュリティ）。assets/cryptokit.js の SHA-256 で本当に計算し、候補リストの攻撃を実際に実行して回数と時間を測る。全部画面の中だけ。
 */
const { $, seg, range, rng, esc } = window.Kit;
const { sha256, hex } = window.Crypt;
const DICT = ['123456', 'password', '12345678', 'qwerty', '123456789', '12345', '1234', '111111', '1234567', 'dragon', '123123', 'baseball', 'abc123', 'football', 'monkey', 'letmein', '696969', 'shadow', 'master', '666666', 'qwertyuiop', '123321', 'mustang', '1234567890', 'michael', '654321', 'superman', '1qaz2wsx', '7777777', '121212', '000000', 'qazwsx', '123qwe', 'killer', 'trustno1', 'jordan', 'jennifer', 'zxcvbnm', 'asdfgh', 'hunter', 'buster', 'soccer', 'harley', 'batman', 'andrew', 'tigger', 'sunshine', 'iloveyou', 'charlie', 'robert', 'thomas', 'hockey', 'ranger', 'daniel', 'starwars', 'klaster', '112233', 'george', 'sakura', 'tokyo2020'];
const START = [['taro', 'password'], ['hanako', '123456'], ['jiro', 'password'], ['yuki', 'sakura'], ['mei', 'R7!kQz#2vLp'], ['ken', 'qwerty']];
const state = { mode: 'hash', users: [], it: 1, dn: 30, res: null };
const lesson = { answer: 'show' };
const R0 = () => rng(101);
const stretch = (salt, pw, it) => { let h = sha256(salt + pw); for (let i = 1; i < it; i++) h = sha256(h); return hex(h); };
function rebuild() { const r = R0(); state.users.forEach((u) => { u.salt = state.mode === 'salt' ? [...Array(8)].map(() => r.int(16).toString(16)).join('') : ''; u.stored = state.mode === 'plain' ? u.pw : stretch(u.salt, u.pw, state.it); }); }
function load() { state.users = START.map(([n, pw]) => ({ n, pw })); rebuild(); state.res = null; }
function attack() {
  const t0 = performance.now(), dict = DICT.slice(0, state.dn), cracked = {}; let ops = 0;
  if (state.mode === 'plain') { state.users.forEach((u) => { cracked[u.n] = u.pw; }); }
  else if (state.mode === 'hash') { const table = new Map(); dict.forEach((w) => { table.set(stretch('', w, state.it), w); ops += state.it; }); state.users.forEach((u) => { if (table.has(u.stored)) cracked[u.n] = table.get(u.stored); }); }
  else { state.users.forEach((u) => { for (const w of dict) { ops += state.it; if (stretch(u.salt, w, state.it) === u.stored) { cracked[u.n] = w; break; } } }); }
  state.res = { cracked, ops, ms: performance.now() - t0, total: state.users.length };
}
function render() {
  const hide = lesson.answer !== 'show', res = state.res, count = {};
  state.users.forEach((u) => { count[u.stored] = (count[u.stored] || 0) + 1; });
  $('db').innerHTML = `<tr><th>名前</th>${state.mode === 'salt' ? '<th>ソルト</th>' : ''}<th>保存している値</th><th>見破られた？</th></tr>${state.users.map((u) => { const c = res && res.cracked[u.n], dup = count[u.stored] > 1 && state.mode !== 'plain'; return `<tr><td>${esc(u.n)}</td>${state.mode === 'salt' ? `<td class="mono">${u.salt}</td>` : ''}<td class="mono ${dup ? 'bad' : ''}">${esc(state.mode === 'plain' ? u.stored : `${u.stored.slice(0, 16)}…`)}</td><td class="${c ? 'bad' : res ? 'good' : ''}">${!res ? '—' : hide ? '？' : c ? `見破られた：${esc(c)}` : '守られた'}</td></tr>`; }).join('')}`;
  $('itR').value = state.it; $('itV').textContent = `${state.it.toLocaleString()} 回`; $('dR').value = state.dn; $('dV').textContent = `${state.dn} 語`;
  $('dict').textContent = DICT.slice(0, state.dn).join(' ');
  const nU = state.users.length, ops = state.mode === 'hash' ? state.dn * state.it : state.mode === 'salt' ? state.dn * state.it * nU : 0;
  $('calc').innerHTML = state.mode === 'plain' ? '計算いらず：盗まれたら全員すぐわかる。' : state.mode === 'hash' ? `表を 1 回作ればよい<br>${state.dn} 語 × ${state.it.toLocaleString()} 回 ＝ <b>${ops.toLocaleString()}</b> 回のハッシュ<br>何人いても同じ。<br>同じ値の行（赤）は同じパスワード。` : `人ごとにやりなおし<br>${state.dn} 語 × ${state.it.toLocaleString()} 回 × ${nU} 人 ＝ <b>最大 ${ops.toLocaleString()}</b> 回のハッシュ`;
  $('sTime').textContent = res ? `${res.ms.toFixed(1)} ms` : '—';
  const n = res ? Object.keys(res.cracked).length : 0;
  $('res').innerHTML = !res ? '「見破る」前に予想しよう：何人の分がわかる？' : hide ? '結果を予想してから開こう。' : `${res.total} 人中 <b>${n}</b> 人を見破った（実際に計算したハッシュ ${res.ops.toLocaleString()} 回）。${n && state.mode === 'salt' ? 'ソルトがあっても、候補の中にある弱いパスワードは見破られる！' : ''}`;
}
function speed() { const t0 = performance.now(); let n = 0; while (performance.now() - t0 < 25) { sha256(`a${n}`); n++; } $('sSpeed').textContent = `${Math.round((n / 25) * 1000).toLocaleString()} 回/秒`; }
const setMode = seg('modeSeg', (v) => { state.mode = v; rebuild(); state.res = null; render(); });
range('itR', (v) => { state.it = Math.max(1, Math.round(v)); rebuild(); state.res = null; render(); });
range('dR', (v) => { state.dn = Math.max(1, Math.round(v)); state.res = null; render(); });
$('addBtn').addEventListener('click', () => { const n = $('nameIn').value.trim(), p = $('pwIn').value; if (!n || !p || state.users.length >= 12) return; state.users.push({ n, pw: p }); $('nameIn').value = ''; $('pwIn').value = ''; rebuild(); state.res = null; render(); });
$('attackBtn').addEventListener('click', () => { attack(); render(); });
$('resetBtn').addEventListener('click', () => { load(); render(); });
load(); speed(); render();
window.Steps.init('salted-hash', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.mode) { state.mode = v.mode; setMode(v.mode); } if (v.it) state.it = Math.max(1, Math.round(Number(v.it))); load(); }
  render();
});
