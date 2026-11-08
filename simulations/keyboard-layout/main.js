'use strict';

/*
 * キーボードの配列をくらべる（身近な技術）。キーの位置（段ごとのずれを含む）と担当の指を決め、入力した文の 1 文字ごとにホームポジションからの距離を本当に足し合わせる。3 つの配列で同じ文をくらべる。
 */
const { $, canvas, seg, esc } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const LAY = { qwerty: ['qwertyuiop', 'asdfghjkl;', 'zxcvbnm,./'], dvorak: ["',.pyfgcrl", 'aoeuidhtns', ';qjkxbmwvz'], colemak: ['qwfpgjluy;', 'arstdhneio', 'zxcvbkm,./'] };
const OFF = [0, 0.25, 0.75], KEY = 19, FIN = [0, 1, 2, 3, 3, 4, 4, 5, 6, 7], FN = ['左小指', '左薬指', '左中指', '左人差し指', '右人差し指', '右中指', '右薬指', '右小指'], HOMECOL = [0, 1, 2, 3, 6, 7, 8, 9];
const EX = [['romaji', 'ローマ字：今日はいい天気ですね', 'kyouhaiitenkidesune. ashitahaensokunanode tanoshimidesu.'], ['en', '英語の文', 'the quick brown fox jumps over the lazy dog. this is a test of typing speed and comfort.'], ['home', 'ホームの段だけ（QWERTY）', 'asdf jkl; asdf jkl; a sad lad asks dad'], ['school', 'ローマ字：学校の名前と自分の名前', 'watashinogakkouha minamikoukoudesu. namaehayamadataroudesu.']];
const state = { lay: 'qwerty', text: EX[0][2] };
const lesson = { answer: 'show' };
const cv = $('cv');
function posMap(lay) { const m = {}; LAY[lay].forEach((row, r) => [...row].forEach((ch, c) => { m[ch] = { r, c, x: c + OFF[r], y: r, f: FIN[c] }; })); return m; }
function stats(lay, text) {
  const m = posMap(lay), home = HOMECOL.map((c) => ({ x: c + OFF[1], y: 1 })), cnt = {}, fc = Array(8).fill(0);
  let dist = 0, n = 0, homeN = 0, alt = 0, same = 0, prevHand = null, prevF = null, pairs = 0;
  for (const ch of text.toLowerCase()) {
    const k = m[ch]; if (!k) { prevF = null; continue; }
    n++; cnt[ch] = (cnt[ch] || 0) + 1; fc[k.f]++;
    const h = home[k.f]; dist += Math.hypot(k.x - h.x, k.y - h.y) * KEY * 2; if (k.y === 1 && HOMECOL.includes(k.c)) homeN++;
    const hand = k.f < 4 ? 'L' : 'R';
    if (prevHand !== null) { pairs++; if (hand !== prevHand) alt++; if (prevF === k.f && ch !== prevCh) same++; }
    prevHand = hand; prevF = k.f; prevCh = ch;
  }
  return { dist, n, homeN, alt, same, pairs, cnt, fc };
}
let prevCh = null;
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', R = ['qwerty', 'dvorak', 'colemak'].map((l) => [l, stats(l, state.text)]), mx = Math.max(1, ...R.map(([, s]) => s.dist));
  const L = 80, bh = (H - 20) / 3 - 8;
  ctx.font = '12px sans-serif'; ctx.textBaseline = 'middle';
  R.forEach(([l, s], i) => { const y = 10 + i * (bh + 8); ctx.fillStyle = COLORS.ink; ctx.textAlign = 'right'; ctx.fillText(l === 'qwerty' ? 'QWERTY' : l === 'dvorak' ? 'Dvorak' : 'Colemak', L - 8, y + bh / 2); if (hide) return; const w = (s.dist / mx) * (W - L - 90); ctx.fillStyle = l === state.lay ? COLORS.warm : '#9aa5b1'; ctx.fillRect(L, y, w, bh); ctx.fillStyle = COLORS.ink; ctx.textAlign = 'left'; ctx.fillText(`${(s.dist / 1000).toFixed(2)} m`, L + w + 6, y + bh / 2); });
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', S = stats(state.lay, state.text), mxc = Math.max(1, ...Object.values(S.cnt));
  $('kb').innerHTML = LAY[state.lay].map((row, r) => `<div class="krow" style="padding-left:${OFF[r] * 8.8}%">${[...row].map((ch, c) => { const v = S.cnt[ch] || 0, a = hide ? 0 : v / mxc; return `<div class="key ${r === 1 && HOMECOL.includes(c) ? 'home' : ''}" style="background:rgba(226,112,58,${(a * 0.85).toFixed(2)})">${esc(ch)}<small>${hide ? '' : v || ''}</small></div>`; }).join('')}</div>`).join('');
  $('sDist').textContent = hide ? '？' : `${(S.dist / 1000).toFixed(2)} m`;
  $('sHome').textContent = hide ? '？' : S.n ? `${Math.round((S.homeN / S.n) * 100)}%` : '—';
  $('sAlt').textContent = hide ? '？' : S.pairs ? `${Math.round((S.alt / S.pairs) * 100)}%` : '—';
  $('sSame').textContent = hide ? '？' : `${S.same} 回`;
  $('calc').innerHTML = hide ? '予想してから開こう。' : `打った文字 ${S.n} 個（記号や空白は数えない）<br>1 文字ごとに：ホームのキーから打つキーまでの距離 × 19 mm × 2（行って帰る）<br>合計 ＝ <b>${(S.dist / 1000).toFixed(2)} m</b>　1 文字あたり ${S.n ? (S.dist / S.n).toFixed(1) : 0} mm<br>1 日 1 万文字打つと、約 ${S.n ? ((S.dist / S.n) * 10000 / 1000).toFixed(0) : 0} m`;
  $('fing').innerHTML = `<tr>${FN.map((f) => `<th>${f.replace('人差し指', '人差')}</th>`).join('')}</tr><tr>${S.fc.map((v) => `<td class="num">${hide ? '？' : v}</td>`).join('')}</tr>`;
  redraw();
}
$('exSel').innerHTML = EX.map(([k, n]) => `<option value="${k}">${n}</option>`).join('') + '<option value="">（自分で打つ）</option>';
$('exSel').addEventListener('change', (e) => { const x = EX.find((r) => r[0] === e.target.value); if (x) { state.text = x[2]; $('txt').value = x[2]; render(); } });
$('txt').addEventListener('input', (e) => { state.text = e.target.value; $('exSel').value = ''; render(); });
$('clrBtn').addEventListener('click', () => { state.text = ''; $('txt').value = ''; $('exSel').value = ''; render(); $('txt').focus(); });
const setLay = seg('laySeg', (v) => { state.lay = v; render(); });
new ResizeObserver(redraw).observe(cv);
$('txt').value = state.text;
render();
window.Steps.init('keyboard-layout', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.ex) { const x = EX.find((r) => r[0] === v.ex); if (x) { state.text = x[2]; $('txt').value = x[2]; $('exSel').value = v.ex; } } if (v.text) { state.text = v.text; $('txt').value = v.text; } if (v.lay) { state.lay = v.lay; setLay(v.lay); } }
  render();
});
