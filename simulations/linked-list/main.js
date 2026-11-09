'use strict';

/*
 * 連結リストと配列。同じ列を、配列（ずらす回数を数える）と、メモリの番地の表で表した単方向連結リスト（たどった回数・書きかえたポインタを数える）で本当に操作し、手間をくらべる。消した番地は空きとして再利用する。
 */
const { $, canvas, num, esc } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const INIT = ['あ', 'い', 'う', 'え', 'お'], ADDR = [100, 104, 108, 112, 116, 120, 124, 128, 132, 136, 140, 144];
const ORDER0 = [3, 0, 6, 1, 4];
const state = {};
const lesson = { answer: 'show' };
const cv = $('cv');
function reset() { state.arr = [...INIT]; state.mem = ADDR.map((a) => ({ a, v: null, nx: null })); ORDER0.forEach((m, i) => { state.mem[m].v = INIT[i]; state.mem[m].nx = i + 1 < ORDER0.length ? ADDR[ORDER0[i + 1]] : null; }); state.head = ADDR[ORDER0[0]]; state.last = null; }
const cell = (a) => state.mem.find((c) => c.a === a);
function walk() { const out = []; let p = state.head, g = 0; while (p !== null && g++ < 50) { const c = cell(p); out.push(c); p = c.nx; } return out; }
function insertAfter(after, v) {
  const L = walk(), idx = L.findIndex((c) => c.v === after); if (idx < 0) return say(`「${esc(after)}」が見つからない。`); const free = state.mem.find((c) => c.v === null); if (!free) return say('メモリに空きがない。');
  const ai = state.arr.indexOf(after), moves = state.arr.length - (ai + 1); state.arr.splice(ai + 1, 0, v);
  const prev = L[idx]; free.v = v; free.nx = prev.nx; prev.nx = free.a;
  state.last = { kind: 'ins', a: moves, walk: idx + 1, chg: [free.a, prev.a], hit: L.slice(0, idx + 1).map((c) => c.a) };
  say(`「${esc(v)}」を空いている ${free.a} 番地に置き、${prev.a} 番地（${esc(after)}）の「次」を ${free.a} に、${free.a} 番地の「次」を ${free.nx ?? 'なし'} にした`);
}
function remove(x) {
  const L = walk(), idx = L.findIndex((c) => c.v === x); if (idx < 0) return say(`「${esc(x)}」が見つからない。`);
  const ai = state.arr.indexOf(x), moves = state.arr.length - ai - 1; state.arr.splice(ai, 1);
  const c = L[idx], nx = c.nx; let chg;
  if (idx === 0) { state.head = nx; chg = []; } else { L[idx - 1].nx = nx; chg = [L[idx - 1].a]; }
  c.v = null; c.nx = null;
  state.last = { kind: 'del', a: moves, walk: idx + 1, chg, hit: L.slice(0, idx + 1).map((q) => q.a) };
  say(`「${esc(x)}」を消した：${idx === 0 ? `先頭を ${nx ?? 'なし'} に変えた` : `${L[idx - 1].a} 番地（${esc(L[idx - 1].v)}）の「次」を ${nx ?? 'なし'} に変えた`}。${c.a} 番地は空きにもどる`);
}
function get(k) { const L = walk(); if (k < 1 || k > L.length) return say(`1〜${L.length} 番目で入れよう。`); state.last = { kind: 'get', a: 1, walk: k, chg: [], hit: L.slice(0, k).map((c) => c.a) }; say(`${k} 番目は「${esc(L[k - 1].v)}」。配列は 先頭の番地 ＋ (k−1)×大きさ ですぐわかる。連結リストは先頭から ${k} 個たどった`); }
function say(t) { $('msg').innerHTML = t; }
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', L = walk(), n = state.arr.length, bw = Math.min(54, (W - 40) / Math.max(n, 6));
  ctx.fillStyle = '#5b6672'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('配列（となりどうしにならぶ）', 10, 14);
  state.arr.forEach((v, i) => { const x = 20 + i * bw, moved = state.last && !hide && state.last.kind === 'ins' && i > state.arr.length - 1 - state.last.a; ctx.fillStyle = moved ? '#ffe6d5' : '#fff'; ctx.strokeStyle = '#1f2933'; ctx.fillRect(x, 22, bw, 30); ctx.strokeRect(x, 22, bw, 30); ctx.fillStyle = '#1f2933'; ctx.font = '700 14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(v, x + bw / 2, 42); ctx.fillStyle = '#9aa5b1'; ctx.font = '9px sans-serif'; ctx.fillText(`[${i}]`, x + bw / 2, 63); });
  ctx.fillStyle = '#5b6672'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('連結リスト（矢印は「次」の番地）', 10, H * 0.48);
  const y = H * 0.72, nw = Math.min(70, (W - 60) / Math.max(L.length, 4) - 16); ctx.fillStyle = '#1f2933'; ctx.fillText('先頭', 6, y - 22);
  L.forEach((c, i) => { const x = 20 + i * (nw + 22), hit = state.last && !hide && state.last.hit.includes(c.a), chg = state.last && !hide && state.last.chg.includes(c.a); ctx.fillStyle = hit ? '#fff4ec' : '#fff'; ctx.strokeStyle = '#1f2933'; ctx.fillRect(x, y - 16, nw * 0.62, 32); ctx.strokeRect(x, y - 16, nw * 0.62, 32); ctx.fillStyle = chg ? '#ffe6d5' : '#e1eefb'; ctx.fillRect(x + nw * 0.62, y - 16, nw * 0.38, 32); ctx.strokeRect(x + nw * 0.62, y - 16, nw * 0.38, 32); ctx.fillStyle = '#1f2933'; ctx.font = '700 14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(c.v, x + nw * 0.31, y + 5); ctx.font = '9px ui-monospace, monospace'; ctx.fillStyle = '#5b6672'; ctx.fillText(`${c.a} 番地`, x + nw * 0.31, y + 28); ctx.fillText(c.nx ?? '×', x + nw * 0.81, y + 4);
    if (i + 1 < L.length) { ctx.strokeStyle = chg ? COLORS.warm : '#5b6672'; ctx.lineWidth = chg ? 2.5 : 1.5; ctx.beginPath(); ctx.moveTo(x + nw, y); ctx.lineTo(x + nw + 20, y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + nw + 20, y); ctx.lineTo(x + nw + 14, y - 4); ctx.lineTo(x + nw + 14, y + 4); ctx.fillStyle = ctx.strokeStyle; ctx.fill(); ctx.lineWidth = 1; } });
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', L = state.last, inList = new Set(walk().map((c) => c.a));
  $('mem').innerHTML = `<tr><th>番地</th><th>データ</th><th>次の番地</th></tr>${state.mem.map((c) => `<tr class="${c.v === null ? 'free' : ''} ${L && !hide && L.hit.includes(c.a) ? 'hit' : ''} ${L && !hide && L.chg.includes(c.a) ? 'chg' : ''}"><td>${c.a}</td><td>${c.v === null ? '（空き）' : esc(c.v)}</td><td class="p">${c.v === null ? '' : c.nx ?? 'なし'}</td></tr>`).join('')}`;
  $('head').textContent = `先頭 ＝ ${state.head ?? 'なし'} 番地　たどると：${walk().map((c) => c.v).join(' → ')}`;
  $('sA').textContent = !L ? '—' : hide ? '？' : L.kind === 'get' ? '1 回で計算' : `${L.a} 個ずらす`; $('sL').textContent = !L ? '—' : hide ? '？' : L.kind === 'get' ? `${L.walk} 回たどる` : `${L.walk} 回たどる ＋ ${L.chg.length || 1} か所書きかえ`;
  $('calc').innerHTML = hide ? '手間を予想してから開こう。' : `データ ${state.arr.length} 個で、とちゅうに入れる・消す：配列は最大 ${state.arr.length} 個ずらす、連結リストは書きかえ 1〜2 か所（でも場所を探してたどる）<br>k 番目を見る：配列は 1 回、連結リストは k 回`;
  redraw();
}
$('insBtn').addEventListener('click', () => { const v = $('vIn').value.trim(); if (!v) return; insertAfter($('aIn').value.trim(), v); render(); });
$('delBtn').addEventListener('click', () => { remove($('aIn').value.trim()); render(); });
$('getBtn').addEventListener('click', () => { const k = num($('kIn').value); if (k !== null) get(Math.round(k)); render(); });
$('resetBtn').addEventListener('click', () => { reset(); say(''); render(); });
$('vIn').value = 'か'; $('aIn').value = 'い'; $('kIn').value = 4;
new ResizeObserver(redraw).observe(cv);
reset(); render(); say('データを入れたり消したりして、配列と連結リストの手間をくらべよう。');
window.Steps.init('linked-list', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.reset) reset(); if (v.op === 'ins' && v.v && v.after) insertAfter(v.after, v.v); if (v.op === 'del' && v.after) remove(v.after); if (v.op === 'get' && num(v.k)) get(num(v.k)); }
  render();
});
