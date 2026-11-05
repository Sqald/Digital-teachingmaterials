'use strict';

/*
 * IP アドレスとサブネット（情報Ⅰ (4)）
 */
const { $, range, rng, num, esc } = window.Kit;
const { hideable } = window.Plot;
const state = { a: '192.168.1.25', b: '192.168.1.200', p: 24, q: null, score: [0, 0] };
const lesson = { answer: 'show' };
let R = rng(5);
const parse = (s) => { const m = String(s).trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/); if (!m) return null; const o = m.slice(1).map(Number); if (o.some((v) => v > 255)) return null; return ((o[0] * 2 ** 24) + (o[1] << 16) + (o[2] << 8) + o[3]) >>> 0; };
const fmt = (n) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
const maskOf = (p) => (p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0);
const bitRow = (n, p, cls) => { const s = n.toString(2).padStart(32, '0'); let h = ''; for (let i = 0; i < 32; i++) { h += `<span style="background:${i < p ? '#bcd6ef' : '#fbd7c3'};padding:0 1px">${s[i]}</span>`; if (i % 8 === 7 && i < 31) h += '<span style="color:#9aa5b1">.</span>'; } return h; };
function update() {
  $('pR').value = state.p; $('pV').textContent = `/${state.p}`;
  if (document.activeElement !== $('ipA')) $('ipA').value = state.a; if (document.activeElement !== $('ipB')) $('ipB').value = state.b;
  const A = parse(state.a), B = parse(state.b), p = state.p, hidden = lesson.answer !== 'show';
  if (A === null || B === null) { $('judge').innerHTML = '<span class="pill warn">0〜255 の数を 4 つ、点で区切って書こう</span>'; return; }
  const M = maskOf(p), na = (A & M) >>> 0, nb = (B & M) >>> 0, same = na === nb;
  $('bits').innerHTML = `<tr><th>パソコン A ${esc(state.a)}</th><td>${bitRow(A, p)}</td></tr><tr><th>マスク /${p}</th><td>${bitRow(M, p)}</td></tr><tr><th>A AND マスク</th><td>${bitRow(na, p)}</td></tr><tr><th>パソコン B ${esc(state.b)}</th><td>${bitRow(B, p)}</td></tr><tr><th>B AND マスク</th><td>${bitRow(nb, p)}</td></tr>`;
  const html = same ? '<span class="pill ok">同じネットワーク</span> ネットワーク部が同じなので、直接届く' : '<span class="pill warn">ちがうネットワーク</span> ルータ（デフォルトゲートウェイ）を通って届く';
  if (hidden) hideable($('judge'), html, true); else { $('judge').classList.remove('reveal'); $('judge').onclick = null; $('judge').innerHTML = html; }
  $('net').textContent = fmt(na); $('mask').textContent = fmt(M); $('bc').textContent = fmt((na | (~M >>> 0)) >>> 0);
  const hb = 32 - p, hosts = hb >= 2 ? 2 ** hb - 2 : hb === 1 ? 2 : 1;
  hideable($('hosts'), `${hosts.toLocaleString('ja-JP')} 台`, hidden);
  $('calc').innerHTML = `ホスト部 ＝ 32 − ${p} ＝ ${hb} ビット → 2<sup>${hb}</sup> − 2 ＝ <b>${hb >= 2 ? hosts.toLocaleString('ja-JP') : '（特別な場合）'}</b> 台`;
}
function question() {
  const p = R.pick([16, 20, 24, 24, 24, 25, 26]), base = ((R.int(223) + 1) * 2 ** 24 + (R.int(256) << 16) + (R.int(256) << 8) + R.int(256)) >>> 0, M = maskOf(p), same = R() < 0.5;
  let other = ((base & M) | (R.int(2 ** (32 - p)) & ~M)) >>> 0;
  if (!same) other = (other ^ (2 ** (32 - p - 1 + R.int(3)))) >>> 0;
  state.q = { a: fmt(base), b: fmt(other), p, same: ((base & M) >>> 0) === ((other & M) >>> 0) };
  $('qText').textContent = `${state.q.a}/${p}  と  ${state.q.b}/${p}`; $('qRes').textContent = '';
}
function answer(yes) { const q = state.q; if (!q) return; const ok = yes === q.same; state.score[ok ? 0 : 1]++; $('qRes').textContent = ok ? '○ 正解' : `× ${q.same ? '同じ' : 'ちがう'}`; $('qRes').className = `result ${ok ? 'ok' : 'ng'}`; $('qScore').textContent = `正解 ${state.score[0]} ／ まちがい ${state.score[1]}`; state.a = q.a; state.b = q.b; state.p = q.p; update(); }
$('ipA').addEventListener('input', (e) => { state.a = e.target.value; update(); });
$('ipB').addEventListener('input', (e) => { state.b = e.target.value; update(); });
range('pR', (v) => { state.p = Math.round(v); update(); });
$('qYes').addEventListener('click', () => answer(true)); $('qNo').addEventListener('click', () => answer(false)); $('qNew').addEventListener('click', question);
question(); update();
window.Steps.init('ip-address', (v, { entered }) => {
  if (entered) { if (v.a) state.a = String(v.a); if (v.b) state.b = String(v.b); if (num(v.p) !== null) state.p = num(v.p); }
  lesson.answer = v.answer;
  update();
});
