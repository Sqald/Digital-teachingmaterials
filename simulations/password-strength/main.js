'use strict';

/*
 * パスワードの強さと総当たり（情報Ⅰ (1)）
 * 上：入れた文字列を、ブラウザで本当に 1 つずつ試す（総当たり・辞書攻撃）。実測の速さを出す。
 * 下：文字の種類ごとに「長さ → 全部試す時間」を対数目もりのグラフにする。
 */
const { $, canvas, chart, big, duration, num, range } = window.Kit;
const { hideable, redrawer, COLORS } = window.Plot;
const SETS = [
  { n: 10, name: '数字のみ', chars: '0123456789', color: '#9aa5b1' },
  { n: 26, name: '英小文字', chars: 'abcdefghijklmnopqrstuvwxyz', color: COLORS.second },
  { n: 62, name: '英大小＋数字', chars: 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', color: COLORS.main },
  { n: 94, name: '記号も', chars: 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~', color: COLORS.red },
];
// よく使われるパスワードの一覧（公開されている流出リストの上位の傾向）に、言葉と数字の組み合わせを足す
const WORDS = ['123456', 'password', '12345678', 'qwerty', '123456789', '12345', '1234', '111111', '1234567', 'dragon', '123123', 'baseball', 'abc123', 'football', 'monkey', 'letmein', 'shadow', 'master', '666666', 'qwertyuiop', '123321', 'mustang', '1234567890', 'michael', '654321', 'superman', '1qaz2wsx', '7777777', '121212', '000000', 'qazwsx', '123qwe', 'killer', 'trustno1', 'jordan', 'jennifer', 'zxcvbnm', 'asdfgh', 'hunter', 'buster', 'soccer', 'harley', 'batman', 'andrew', 'tigger', 'sunshine', 'iloveyou', 'sakura', 'pokemon', 'naruto', 'tokyo', 'nihon', 'admin', 'welcome', 'login', 'hello', 'test', 'guest', 'school', 'student', 'doraemon', 'tanaka', 'suzuki', 'sato', 'ichiro', 'hanako', 'taro'];
const state = { set: 26, len: 8, sp: 10, pw: 'cat7', running: false };
const lesson = { answer: 'show', lock: false };
const cv = $('cv');

const combos = () => state.set ** state.len;
function draw() {
  const { ctx, W, H } = canvas(cv), sp = 10 ** state.sp, hidden = lesson.answer !== 'show';
  const YEAR = 31557600;
  const series = SETS.map((s) => ({ color: s.color, width: s.n === state.set ? 3.2 : 1.6, data: Array.from({ length: 20 }, (_, i) => [i + 1, Math.max(1e-6, s.n ** (i + 1) / sp)]) }));
  const yFmt = (v) => { if (v >= YEAR) return `${big(Number((v / YEAR).toPrecision(2)))}年`; if (v >= 86400) return `${Math.round(v / 86400)}日`; if (v >= 3600) return `${Math.round(v / 3600)}時間`; if (v >= 60) return `${Math.round(v / 60)}分`; if (v >= 1) return `${v}秒`; return `${v * 1000}ms`; };
  const c = chart(ctx, { x: 0, y: 0, w: W, h: H }, { x: [1, 20], xTicks: 1, y: [1e-3, 1e18], log: true, logStep: 3, xLabel: '長さ（文字）', yLabel: '全部試す時間', yFmt, padL: 78, series: hidden ? [] : series });
  const y = Math.min(1e18, Math.max(1e-3, combos() / sp)), x = c.X(state.len);
  ctx.strokeStyle = COLORS.warm; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(x, c.y0); ctx.lineTo(x, c.y1); ctx.stroke(); ctx.setLineDash([]);
  if (!hidden) { ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(x, c.Y(y), 6, 0, 7); ctx.fill(); }
  // 人間の時間の目安
  ctx.fillStyle = '#5b6672'; ctx.font = `11px ${window.Kit.FONT}`; ctx.textAlign = 'right';
  ctx.fillText('↑ 宇宙の年齢 約 138 億年', c.x1 - 4, c.Y(4.35e17) - 4);
  ctx.strokeStyle = '#c9ced4'; ctx.beginPath(); ctx.moveTo(c.x0, c.Y(4.35e17)); ctx.lineTo(c.x1, c.Y(4.35e17)); ctx.stroke();
}
const redraw = redrawer(draw);
function update() {
  $('setSel').value = String(state.set); $('setSel').disabled = lesson.lock;
  $('lenR').value = state.len; $('lenV').textContent = `${state.len} 文字`; $('lenR').disabled = lesson.lock;
  $('spR').value = state.sp; $('spV').textContent = `10^${Number(state.sp.toFixed(1))}`;
  if (document.activeElement !== $('pw')) $('pw').value = state.pw;
  const N = combos(), sp = 10 ** state.sp, t = N / sp;
  $('calc').innerHTML = `組み合わせの数 ＝ ${state.set}<sup>${state.len}</sup> ＝ <b id="cN"></b><br>全部試す時間 ＝ 組み合わせ ÷ 速さ ＝ <b id="cT"></b><br><span class="note">平均ではその半分で当たる。</span>`;
  hideable($('cN'), `${big(N)} 通り`, lesson.answer !== 'show');
  hideable($('cT'), duration(t), lesson.answer !== 'show');
  $('legend').innerHTML = SETS.map((s) => `<span><i style="border-color:${s.color}"></i>${s.name}（${s.n}種類）</span>`).join('') ;
  redraw();
}
// 入れた文字列にふくまれる文字から、いちばん小さい文字集合を選ぶ
const setFor = (pw) => SETS.find((s) => [...pw].every((c) => s.chars.includes(c))) || null;
let attack = null;
function stop(msg) { if (attack) { cancelAnimationFrame(attack.raf); attack = null; } $('bruteBtn').disabled = false; $('dictBtn').disabled = false; $('stopBtn').disabled = true; if (msg) $('attackResult').innerHTML = msg; }
function showProgress(guess, tries, ms) { $('guess').textContent = guess; $('tries').textContent = big(tries); $('spent').textContent = duration(ms / 1000); $('rate').textContent = ms > 50 ? `${big(tries / (ms / 1000))} 回/秒` : '—'; }
function brute() {
  const pw = state.pw;
  if (!pw) { stop('まず文字を入れてね。'); return; }
  const s = setFor(pw);
  if (!s) { stop('半角の英数字と記号で入れてね（日本語は対象外）。'); return; }
  stop(); $('bruteBtn').disabled = true; $('dictBtn').disabled = true; $('stopBtn').disabled = false;
  const n = s.n, L = pw.length, chars = s.chars, idx = new Array(L).fill(0), t0 = performance.now();
  let tries = 0, len = 1;
  $('attackResult').innerHTML = `「${s.name}」の ${n} 種類を使って、1 文字から順に試します。`;
  const step = () => {
    const end = performance.now() + 14;
    let cur = '';
    while (performance.now() < end) {
      for (let k = 0; k < 4000; k++) {
        cur = ''; for (let i = 0; i < len; i++) cur += chars[idx[i]];
        tries++;
        if (cur === pw) { const ms = performance.now() - t0; showProgress(cur, tries, ms); stop(`<b style="color:#d0402b">破れました！</b> ${big(tries)} 回目、${duration(ms / 1000)}。長さを 1 文字ふやしてもう一度試してみよう（約 ${n} 倍かかるはず）。`); return; }
        let i = len - 1; while (i >= 0 && ++idx[i] === n) { idx[i] = 0; i--; }
        if (i < 0) { len++; idx.fill(0); }
      }
    }
    showProgress(cur, tries, performance.now() - t0);
    attack.raf = requestAnimationFrame(step);
  };
  attack = { raf: requestAnimationFrame(step) };
}
function dictionary() {
  stop(); const pw = state.pw, list = [];
  for (const w of WORDS) { list.push(w, w[0].toUpperCase() + w.slice(1)); for (const suf of ['1', '12', '123', '1234', '!', '2024', '2025', '2026', '01']) list.push(w + suf); }
  const t0 = performance.now(); let i = 0;
  $('bruteBtn').disabled = true; $('dictBtn').disabled = true; $('stopBtn').disabled = false;
  const step = () => {
    for (let k = 0; k < 6 && i < list.length; k++, i++) {
      if (list[i] === pw) { showProgress(list[i], i + 1, performance.now() - t0); stop(`<b style="color:#d0402b">辞書で見つかりました！</b> ${i + 1} 回目。長くても、よくある言葉や「言葉＋数字」はすぐ破られます。`); return; }
    }
    showProgress(list[Math.min(i, list.length - 1)], i, performance.now() - t0);
    if (i >= list.length) { stop(`辞書（${list.length} 語）にはありませんでした。本物の攻撃の辞書は数十億語あります。`); return; }
    attack.raf = requestAnimationFrame(step);
  };
  attack = { raf: requestAnimationFrame(step) };
}
$('pw').addEventListener('input', (e) => { state.pw = e.target.value; const s = setFor(state.pw); if (s && state.pw) { state.set = s.n; state.len = Math.min(20, Math.max(1, state.pw.length)); } update(); });
$('bruteBtn').addEventListener('click', brute);
$('dictBtn').addEventListener('click', dictionary);
$('stopBtn').addEventListener('click', () => stop('止めました。'));
$('setSel').addEventListener('change', (e) => { state.set = Number(e.target.value); update(); });
range('lenR', (v) => { state.len = v; update(); });
range('spR', (v) => { state.sp = v; update(); });
new ResizeObserver(redraw).observe(cv);
update();
window.Steps.init('password-strength', (v, { entered }) => {
  if (entered) {
    if (num(v.set)) state.set = num(v.set);
    if (num(v.len)) state.len = num(v.len);
    if (num(v.sp)) state.sp = num(v.sp);
    if (v.pw) state.pw = String(v.pw);
    stop();
  }
  lesson.answer = v.answer; lesson.lock = !!v.lock;
  update();
});
