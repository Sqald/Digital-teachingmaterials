'use strict';

/*
 * 仮想記憶とページ置き換え。参照の並びを FIFO・LRU・最適（OPT）で本当に処理し、各時点のページ枠の中身・ページフォールト・追い出したページを記録する。ページ枠の数 1〜7 でのフォールト回数もすべて計算してグラフにする（ベラディの異常が見える）。
 */
const { $, canvas, seg, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const REF = { exam: ['試験によく出る形', '1 2 3 4 1 2 5 1 2 3 4 5'], loc: ['同じページをよく使う', '7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1'], scan: ['順番に読むくり返し', '1 2 3 4 5 1 2 3 4 5 1 2 3 4 5']};
const state = { alg: 'fifo', ref: REF.exam[1], F: 3, k: 999 };
const lesson = { answer: 'show' };
const cv = $('cv');
const refs = () => state.ref.split(/[\s,、]+/).map(Number).filter((x) => Number.isInteger(x) && x >= 0);
function sim(alg, F, R) {
  let frames = [], loaded = [], used = []; const log = []; let faults = 0;
  R.forEach((p, t) => { const i = frames.indexOf(p); let out = null, slot = i; if (i >= 0) { used[i] = t; log.push({ p, hit: true, frames: [...frames], slot, out }); return; } faults++;
    if (frames.length < F) { slot = frames.length; frames.push(p); loaded.push(t); used.push(t); } else { if (alg === 'fifo') slot = loaded.indexOf(Math.min(...loaded)); if (alg === 'lru') slot = used.indexOf(Math.min(...used)); if (alg === 'opt') { let far = -1; frames.forEach((q, j) => { const nx = R.indexOf(q, t + 1), d = nx < 0 ? Infinity : nx; if (d > far) { far = d; slot = j; } }); } out = frames[slot]; frames[slot] = p; loaded[slot] = t; used[slot] = t; }
    log.push({ p, hit: false, frames: [...frames], slot, out }); });
  return { log, faults };
}
let ALL = null;
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', L = 34, R = W - 10, T = 10, B = H - 22, mx = Math.max(...Object.values(ALL).flat(), 1), X = (f) => L + ((f - 0.5) / 7) * (R - L), Y = (v) => B - (v / mx) * (B - T), bw = (R - L) / 7 / 4;
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, B); ctx.lineTo(R, B); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.fillText(mx, L - 3, T + 6); ctx.fillText('0', L - 3, B); ctx.textAlign = 'center'; for (let f = 1; f <= 7; f++) ctx.fillText(`${f} 枠`, X(f), H - 8);
  if (hide) return; [['fifo', COLORS.main], ['lru', '#23885b'], ['opt', COLORS.warm]].forEach(([a, col], j) => { ALL[a].forEach((v, i) => { const f = i + 1, x = X(f) + (j - 1) * bw * 1.1 - bw / 2; ctx.fillStyle = col; ctx.globalAlpha = f === state.F ? 1 : 0.45; ctx.fillRect(x, Y(v), bw, B - Y(v)); }); }); ctx.globalAlpha = 1;
  ctx.textAlign = 'left'; [['FIFO', COLORS.main], ['LRU', '#23885b'], ['最適', COLORS.warm]].forEach(([n, c], i) => { ctx.fillStyle = c; ctx.fillRect(R - 150 + i * 50, T, 10, 10); ctx.fillStyle = '#1f2933'; ctx.fillText(n, R - 137 + i * 50, T + 9); });
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', R = refs(), S = sim(state.alg, state.F, R), k = Math.min(state.k, R.length);
  ALL = Object.fromEntries(['fifo', 'lru', 'opt'].map((a) => [a, Array.from({ length: 7 }, (_, i) => sim(a, i + 1, R).faults)]));
  if (document.activeElement !== $('refIn')) $('refIn').value = state.ref;
  let h = `<tr><th>参照</th>${R.map((p, t) => `<th class="${t === k - 1 ? 'cur' : ''}">${p}</th>`).join('')}</tr>`;
  for (let f = 0; f < state.F; f++) h += `<tr><th>枠 ${f + 1}</th>${R.map((_, t) => { if (t >= k) return '<td></td>'; const L = S.log[t], v = L.frames[f]; return `<td class="${!hide && !L.hit && L.slot === f ? 'in' : ''}">${v ?? ''}</td>`; }).join('')}</tr>`;
  h += `<tr><th></th>${R.map((_, t) => (t >= k ? '<td></td>' : `<td class="${hide ? '' : S.log[t].hit ? 'hit' : 'fault'}">${hide ? '' : S.log[t].hit ? '○' : '×'}</td>`)).join('')}</tr>`;
  $('pg').innerHTML = h; $('kR').max = R.length; $('kR').value = k; $('kV').textContent = `${k} ／ ${R.length}`; $('fR').value = state.F; $('fV').textContent = state.F;
  const cur = S.log[k - 1]; $('msg').innerHTML = !cur ? '' : hide ? `ページ ${cur.p} を使う。どうなる？` : cur.hit ? `ページ ${cur.p} は主記憶にある（ヒット）` : `ページ ${cur.p} がない → <b>ページフォールト</b>${cur.out !== null ? `。${{ fifo: '一番先に入った', lru: '一番長く使っていない', opt: 'これから一番長く使わない' }[state.alg]} ${cur.out} を追い出した` : '。空いている枠に入れた'}`;
  const fa = ALL.fifo[state.F - 1], la = ALL.lru[state.F - 1], oa = ALL.opt[state.F - 1];
  $('sF').textContent = hide ? '？' : `${fa} 回`; $('sL').textContent = hide ? '？' : `${la} 回`; $('sO').textContent = hide ? '？' : `${oa} 回`;
  const bel = ALL.fifo.findIndex((v, i) => i > 0 && v > ALL.fifo[i - 1]);
  $('calc').innerHTML = hide ? '予想してから開こう。' : `参照 ${R.length} 回のうち、${{ fifo: 'FIFO', lru: 'LRU', opt: '最適' }[state.alg]} は ${S.faults} 回フォールト（フォールト率 ${(S.faults / R.length * 100).toFixed(0)}%）${bel > 0 ? `<br><span style="color:#c0392b">FIFO で枠を ${bel} → ${bel + 1} にふやすと、フォールトが ${ALL.fifo[bel - 1]} → ${ALL.fifo[bel]} 回にふえる（ベラディの異常）</span>` : ''}`;
  redraw();
}
const setAlg = seg('algSeg', (v) => { state.alg = v; render(); });
$('refSel').innerHTML = Object.entries(REF).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('refSel').addEventListener('change', (e) => { state.ref = REF[e.target.value][1]; state.k = 999; render(); });
$('refIn').addEventListener('change', (e) => { state.ref = e.target.value; state.k = 999; render(); });
$('kR').addEventListener('input', (e) => { state.k = Math.round(Number(e.target.value)); render(); });
$('fR').addEventListener('input', (e) => { state.F = Math.round(Number(e.target.value)); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('page-replacement', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.alg) { state.alg = v.alg; setAlg(v.alg); } if (v.ref && REF[v.ref]) { state.ref = REF[v.ref][1]; $('refSel').value = v.ref; } if (num(v.F)) state.F = num(v.F); state.k = v.at === 'start' ? 0 : 999; }
  render();
});
