'use strict';

/*
 * 何曜日？を計算する（グレゴリオ暦）。ツェラーの公式：
 *   1・2 月は前の年の 13・14 月とする。q ＝ 日、m ＝ 月、K ＝ 年の下 2 けた、J ＝ 年の上 2 けた
 *   h ＝ (q ＋ ⌊13(m＋1)/5⌋ ＋ K ＋ ⌊K/4⌋ ＋ ⌊J/4⌋ ＋ 5J) mod 7（0 ＝ 土、1 ＝ 日、… 6 ＝ 金）
 * 答えは JavaScript の Date（UTC）でも確かめ、ちがえば知らせる。クイズは 1900〜2099 年の日付を出す。
 */
const { $, num, esc } = window.Kit;
const W7 = ['日', '月', '火', '水', '木', '金', '土'], ZW = ['土', '日', '月', '火', '水', '木', '金'];
const state = { y: 2024, m: 4, d: 1, quiz: null, score: [0, 0] };
const lesson = { answer: 'show' };
const leap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const dim = (y, m) => [31, leap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
function zeller(y, m, d) {
  let Y = y, M = m; if (M < 3) { M += 12; Y -= 1; }
  const K = Y % 100, J = Math.floor(Y / 100), a = Math.floor((13 * (M + 1)) / 5), b = Math.floor(K / 4), c = Math.floor(J / 4), s = d + a + K + b + c + 5 * J;
  return { Y, M, K, J, a, b, c, s, h: s % 7 };
}
const jsDay = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).getUTCDay();
function render() {
  const hide = lesson.answer !== 'show';
  state.d = Math.min(state.d, dim(state.y, state.m));
  $('yR').value = state.y; $('yV').textContent = `${state.y} 年`; $('mR').value = state.m; $('mV').textContent = `${state.m} 月`; $('dR').max = dim(state.y, state.m); $('dR').value = state.d; $('dV').textContent = `${state.d} 日`;
  const z = zeller(state.y, state.m, state.d), wd = ZW[z.h], js = W7[jsDay(state.y, state.m, state.d)];
  const start = new Date(Date.UTC(state.y, 0, 1)), now = new Date(Date.UTC(state.y, state.m - 1, state.d)), doy = Math.round((now - start) / 864e5) + 1;
  $('stats').innerHTML = [['曜日', hide ? '？' : `${wd} 曜日`], ['うるう年', leap(state.y) ? 'うるう年' : 'ちがう'], ['その年の何日目', `${doy} 日目`], ['同じカレンダーの年', hide ? '？' : sameYears().join('・')]].map(([k, v]) => `<div class="stat"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
  $('calc').innerHTML = hide ? `${state.y} 年 ${state.m} 月 ${state.d} 日は何曜日？ 計算してから開こう。` : `${state.m < 3 ? `${state.m} 月なので、前の年（${z.Y} 年）の ${z.M} 月と考える<br>` : ''}q ＝ ${state.d}、m ＝ ${z.M}、K ＝ ${z.K}（年の下 2 けた）、J ＝ ${z.J}（上 2 けた）<br>⌊13 × (${z.M} ＋ 1) ÷ 5⌋ ＝ ${z.a}、⌊${z.K} ÷ 4⌋ ＝ ${z.b}、⌊${z.J} ÷ 4⌋ ＝ ${z.c}、5 × ${z.J} ＝ ${5 * z.J}<br>${state.d} ＋ ${z.a} ＋ ${z.K} ＋ ${z.b} ＋ ${z.c} ＋ ${5 * z.J} ＝ ${z.s}<br>${z.s} ÷ 7 ＝ ${Math.floor(z.s / 7)} あまり <b>${z.h}</b> → ${z.h}（0 ＝ 土、1 ＝ 日、2 ＝ 月…）＝ <b>${wd} 曜日</b>${wd !== js ? `<br><b>コンピュータの暦では ${js} 曜日（ちがう！）</b>` : ''}`;
  // カレンダー
  $('calTitle').textContent = `${state.y} 年 ${state.m} 月`;
  const first = hide ? -1 : jsDay(state.y, state.m, 1), cells = W7.map((w, i) => `<div class="h ${i === 0 ? 'sun' : i === 6 ? 'sat' : ''}">${w}</div>`);
  if (first < 0) cells.push(`<div class="no" style="grid-column: 1 / -1">曜日を予想してから開こう</div>`);
  else { for (let i = 0; i < first; i++) cells.push('<div class="no"></div>'); for (let d = 1; d <= dim(state.y, state.m); d++) { const w = (first + d - 1) % 7; cells.push(`<div class="${d === state.d ? 'on' : ''} ${w === 0 ? 'sun' : w === 6 ? 'sat' : ''}">${d}</div>`); } }
  $('cal').innerHTML = cells.join('');
  $('dateIn').value = `${state.y}-${state.m}-${state.d}`;
}
function sameYears() { const out = [], f = jsDay(state.y, 1, 1), L = leap(state.y); for (let y = state.y + 1; y <= state.y + 40 && out.length < 3; y++) if (leap(y) === L && jsDay(y, 1, 1) === f) out.push(y); return out.length ? out : ['—']; }
function setDate(s) { const m = String(s).match(/(\d{3,4})\D+(\d{1,2})\D+(\d{1,2})/); if (!m) return false; state.y = Math.max(1583, Math.min(2400, Number(m[1]))); state.m = Math.max(1, Math.min(12, Number(m[2]))); state.d = Math.max(1, Number(m[3])); return true; }
$('dateIn').addEventListener('change', (e) => { if (setDate(e.target.value)) render(); });
$('todayBtn').addEventListener('click', () => { const t = new Date(); state.y = t.getFullYear(); state.m = t.getMonth() + 1; state.d = t.getDate(); render(); });
[['y', 'yR'], ['m', 'mR'], ['d', 'dR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); render(); }));
// クイズ
$('quizA').innerHTML = W7.map((w, i) => `<button class="btn" data-w="${i}">${w}</button>`).join('');
$('quizBtn').addEventListener('click', () => { const y = 1900 + Math.floor(Math.random() * 200), m = 1 + Math.floor(Math.random() * 12), d = 1 + Math.floor(Math.random() * dim(y, m)); state.quiz = [y, m, d]; $('quizQ').textContent = `${y} 年 ${m} 月 ${d} 日は？`; $('quizR').textContent = '紙で計算してから、曜日を押そう。'; });
$('quizA').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || !state.quiz) return; const [y, m, d] = state.quiz, ans = jsDay(y, m, d), ok = Number(b.dataset.w) === ans; state.score[1]++; if (ok) state.score[0]++; $('quizR').innerHTML = `${ok ? '正解！' : `ざんねん、${W7[ans]} 曜日`}（${state.score[0]}/${state.score[1]}）　<button class="btn" id="seeBtn">計算を見る</button>`; $('seeBtn').addEventListener('click', () => { [state.y, state.m, state.d] = [y, m, d]; render(); }); state.quiz = null; });
render();
window.Steps.init('calendar-weekday', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered && v.date) setDate(v.date);
  render();
});
