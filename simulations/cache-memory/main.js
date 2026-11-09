'use strict';

/*
 * キャッシュメモリ。ブロック番号の並びを、ダイレクトマップ・2 ウェイセットアソシアティブ・フルアソシアティブ（どれも LRU で追い出し）のキャッシュに本当に通して、1 回ごとのヒット・ミスとキャッシュの中身を記録する。ヒット率から実効アクセス時間を計算する。
 */
const { $, canvas, seg, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const PAT = { loop: ['小さいくり返し（0〜3 を何度も）', '0 1 2 3 0 1 2 3 0 1 2 3 0 1 2 3'], seq: ['順番に読む（くり返しなし）', '0 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15'], conflict: ['ぶつかる並び（0 と 4 と 8）', '0 4 0 4 8 0 4 8 0 4 8 0 4'], big: ['大きなくり返し（0〜5）', '0 1 2 3 4 5 0 1 2 3 4 5 0 1 2 3 4 5'], mix: ['ふつうのプログラム風', '0 1 0 2 0 3 8 0 1 9 0 2 10 0 3 11 0 1']};
const state = { map: 'set2', L: 4, seq: PAT.loop[1], k: 999, tc: 10, tm: 100 };
const lesson = { answer: 'show' };
const cv = $('cv');
function sim() {
  const S = state.seq.split(/[\s,、]+/).map(Number).filter((x) => Number.isInteger(x) && x >= 0 && x < 1000), L = state.L, ways = state.map === 'direct' ? 1 : state.map === 'set2' ? 2 : L, sets = L / ways, lines = Array.from({ length: L }, () => ({ b: null, t: -1 })), log = [];
  S.forEach((b, t) => { const s = b % sets, idx = Array.from({ length: ways }, (_, w) => s * ways + w), hitI = idx.find((i) => lines[i].b === b); let line, hit = hitI !== undefined, out = null; if (hit) line = hitI; else { const empty = idx.find((i) => lines[i].b === null); line = empty !== undefined ? empty : idx.reduce((a, i) => (lines[i].t < lines[a].t ? i : a), idx[0]); out = lines[line].b; lines[line].b = b; } lines[line].t = t; log.push({ b, hit, line, out, set: s, snap: lines.map((l) => ({ ...l })) }); });
  return { S, log, ways, sets };
}
let R = null;
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', n = R.log.length, k = Math.min(state.k, n), L = 36, Rr = W - 8, T = 8, B = H - 18, X = (i) => L + (i / Math.max(1, n)) * (Rr - L), Y = (v) => B - v * (B - T);
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, B); ctx.lineTo(Rr, B); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.fillText('100%', L - 3, T + 6); ctx.fillText('0', L - 3, B); ctx.textAlign = 'center'; ctx.fillText('アクセスの回数 →', (L + Rr) / 2, H - 4);
  if (hide) return; let h = 0; ctx.strokeStyle = COLORS.main; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < k; i++) { if (R.log[i].hit) h++; const y = Y(h / (i + 1)); if (i) ctx.lineTo(X(i + 1), y); else ctx.moveTo(X(1), y); } ctx.stroke(); ctx.lineWidth = 1;
}
const redraw = redrawer(draw);
function render() {
  R = sim(); const hide = lesson.answer !== 'show', n = R.log.length, k = Math.min(state.k, n), cur = R.log[k - 1], hits = R.log.slice(0, k).filter((x) => x.hit).length, h = k ? hits / k : 0, eff = h * state.tc + (1 - h) * state.tm;
  if (document.activeElement !== $('seqIn')) $('seqIn').value = state.seq;
  $('seq').innerHTML = R.S.map((b, i) => `<span class="${i < k && !hide ? (R.log[i].hit ? 'h' : 'm') : ''} ${i === k - 1 ? 'now' : ''}">${b}</span>`).join('');
  $('kR').max = n; $('kR').value = k; $('kV').textContent = `${k} ／ ${n}`;
  const snap = cur ? cur.snap : Array.from({ length: state.L }, () => ({ b: null }));
  $('cl').innerHTML = `<tr><th>行</th>${R.ways < state.L ? '<th>セット</th>' : ''}<th>入っているブロック</th></tr>${snap.map((l, i) => `<tr class="${cur && cur.line === i && !hide ? (cur.hit ? 'hit' : 'new') : ''}"><td>${i}</td>${R.ways < state.L ? `<td>${Math.floor(i / R.ways)}</td>` : ''}<td>${l.b === null ? '（空）' : hide ? '？' : l.b}</td></tr>`).join('')}`;
  $('msg').innerHTML = !cur ? '' : hide ? `ブロック ${cur.b} はヒット？ ミス？` : `ブロック ${cur.b}${R.ways < state.L ? ` → セット ${cur.b} mod ${R.sets} ＝ ${cur.set}` : ' → どの行でもよい'}　${cur.hit ? '<b>ヒット</b>' : `<b>ミス</b>。主記憶から ${cur.line} 行目へ${cur.out !== null ? `（一番長く使っていない ${cur.out} を追い出した）` : ''}`}`;
  $('tcR').value = state.tc; $('tcV').textContent = `${state.tc} ns`; $('tmR').value = state.tm; $('tmV').textContent = `${state.tm} ns`;
  $('sH').textContent = hide ? '？' : `${(h * 100).toFixed(1)}%`; $('sT').textContent = hide ? '？' : `${eff.toFixed(1)} ns`;
  $('calc').innerHTML = hide ? '予想してから開こう。' : `ヒット率 ＝ ${hits} ÷ ${k} ＝ ${h.toFixed(3)}<br>実効アクセス時間 ＝ ${h.toFixed(3)} × ${state.tc} ＋ (1 − ${h.toFixed(3)}) × ${state.tm} ＝ <b>${eff.toFixed(1)} ns</b><br>キャッシュなしなら ${state.tm} ns → ${(state.tm / eff).toFixed(2)} 倍速い`;
  redraw();
}
const setMap = seg('mapSeg', (v) => { state.map = v; render(); });
const setL = seg('lnSeg', (v) => { state.L = Number(v); render(); });
$('patSel').innerHTML = Object.entries(PAT).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('patSel').addEventListener('change', (e) => { state.seq = PAT[e.target.value][1]; state.k = 999; render(); });
$('seqIn').addEventListener('change', (e) => { state.seq = e.target.value; state.k = 999; render(); });
$('kR').addEventListener('input', (e) => { state.k = Math.round(Number(e.target.value)); render(); });
$('tcR').addEventListener('input', (e) => { state.tc = Math.round(Number(e.target.value)); render(); });
$('tmR').addEventListener('input', (e) => { state.tm = Number(e.target.value); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('cache-memory', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.map) { state.map = v.map; setMap(v.map); } if (v.L) { state.L = Number(v.L); setL(v.L); } if (v.pat && PAT[v.pat]) { state.seq = PAT[v.pat][1]; $('patSel').value = v.pat; } if (num(v.tc)) state.tc = num(v.tc); if (num(v.tm)) state.tm = num(v.tm); state.k = v.at === 'start' ? 0 : 999; }
  render();
});
