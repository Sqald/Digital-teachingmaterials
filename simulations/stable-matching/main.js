'use strict';

/*
 * マッチングのしくみ（ゲール・シャプレーの受け入れ保留方式）。生徒側から申しこむ DA と、第 1 希望から順に確定する方式（ボストン方式）を本当に実行し、ブロッキングペアを数える。名前と順位は架空。
 */
const { $, canvas, seg, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const START = { S: { A: ['野球', '美術', '吹奏楽'], B: ['野球', '吹奏楽', '美術'], C: ['吹奏楽', '野球', '美術'], D: ['吹奏楽', '野球', '美術'], E: ['吹奏楽', '美術', '野球'], F: ['美術', '野球', '吹奏楽'] }, C: { 野球: ['C', 'A', 'B', 'D', 'F', 'E'], 吹奏楽: ['D', 'E', 'C', 'A', 'B', 'F'], 美術: ['A', 'B', 'C', 'D', 'E', 'F'] } };
const CAP = 2, CLUBS = ['野球', '吹奏楽', '美術'], STU = ['A', 'B', 'C', 'D', 'E', 'F'];
const state = { alg: 'da', S: null, C: null, hist: [], i: 0 };
const lesson = { answer: 'show' };
const cv = $('cv');
const clone = (o) => JSON.parse(JSON.stringify(o));
// 1 回ごとの記録を全部作る
function runDA() {
  const next = Object.fromEntries(STU.map((s) => [s, 0])), held = Object.fromEntries(CLUBS.map((c) => [c, []])), H = []; let free = STU.slice(), r = 0;
  while (free.length && r < 30) {
    r++; const props = {}; free.forEach((s) => { const c = state.S[s][next[s]++]; if (c) (props[c] = props[c] || []).push(s); });
    const rej = [];
    CLUBS.forEach((c) => { const pool = [...held[c], ...(props[c] || [])].sort((a, b) => state.C[c].indexOf(a) - state.C[c].indexOf(b)); held[c] = pool.slice(0, CAP); rej.push(...pool.slice(CAP)); });
    H.push({ props: clone(props), held: clone(held), rej: rej.slice(), text: `${r} 回目：${Object.entries(props).map(([c, ss]) => `${ss.join('・')} → ${c}`).join('、')}。仮に受け入れ：${CLUBS.map((c) => `${c} ${held[c].join('・') || 'なし'}`).join('／')}。${rej.length ? `${rej.join('・')} は断られて、次の希望へ` : 'だれも断られない → 終わり'}` });
    free = rej.filter((s) => next[s] < 3);
  }
  return H;
}
function runBoston() {
  const held = Object.fromEntries(CLUBS.map((c) => [c, []])), H = []; let left = STU.slice();
  for (let r = 0; r < 3 && left.length; r++) {
    const props = {}; left.forEach((s) => { const c = state.S[s][r]; (props[c] = props[c] || []).push(s); });
    const nl = [];
    CLUBS.forEach((c) => { if (!props[c]) return; const room = CAP - held[c].length, pool = props[c].sort((a, b) => state.C[c].indexOf(a) - state.C[c].indexOf(b)); held[c].push(...pool.slice(0, Math.max(0, room))); nl.push(...pool.slice(Math.max(0, room))); });
    H.push({ props: clone(props), held: clone(held), rej: nl.slice(), text: `${r + 1} 回目（第 ${r + 1} 希望）：${Object.entries(props).map(([c, ss]) => `${ss.join('・')} → ${c}`).join('、')}。決まった人は<b>確定</b>。${nl.length ? `${nl.join('・')} は席がない` : ''}` });
    left = nl;
  }
  return H;
}
function blocking(held) {
  const of = {}; CLUBS.forEach((c) => held[c].forEach((s) => { of[s] = c; })); const out = [];
  STU.forEach((s) => { for (const c of state.S[s]) { if (c === of[s]) break; const worst = held[c].length < CAP ? null : held[c].slice().sort((a, b) => state.C[c].indexOf(b) - state.C[c].indexOf(a))[0]; if (worst === null || state.C[c].indexOf(s) < state.C[c].indexOf(worst)) out.push([s, c, worst]); } });
  return out;
}
function rebuild() { state.hist = state.alg === 'da' ? runDA() : runBoston(); state.i = 0; }
function draw() {
  const { ctx, W, H } = canvas(cv), cur = state.hist[state.i - 1], held = cur ? cur.held : Object.fromEntries(CLUBS.map((c) => [c, []])), hide = lesson.answer !== 'show';
  const sx = W * 0.18, cx = W * 0.78, sy = (i) => 22 + i * ((H - 56) / 5), cy = (j) => H * 0.2 + j * (H * 0.3);
  if (cur) Object.entries(cur.props).forEach(([c, ss]) => ss.forEach((s) => { ctx.strokeStyle = 'rgba(226,112,58,0.5)'; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(sx + 14, sy(STU.indexOf(s))); ctx.lineTo(cx - 40, cy(CLUBS.indexOf(c))); ctx.stroke(); ctx.setLineDash([]); }));
  CLUBS.forEach((c, j) => held[c].forEach((s) => { ctx.strokeStyle = state.i === state.hist.length ? '#23885b' : '#1f7ad1'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sx + 14, sy(STU.indexOf(s))); ctx.lineTo(cx - 40, cy(j)); ctx.stroke(); ctx.lineWidth = 1; }));
  if (state.i === state.hist.length && !hide) blocking(held).forEach(([s, c]) => { ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 2; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(sx + 14, sy(STU.indexOf(s))); ctx.lineTo(cx - 40, cy(CLUBS.indexOf(c))); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1; });
  ctx.font = '700 13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  STU.forEach((s, i) => { ctx.fillStyle = '#eef5fc'; ctx.strokeStyle = '#1f7ad1'; ctx.beginPath(); ctx.arc(sx, sy(i), 14, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = COLORS.ink; ctx.fillText(s, sx, sy(i)); });
  CLUBS.forEach((c, j) => { ctx.fillStyle = '#fff4ec'; ctx.strokeStyle = '#e2703a'; ctx.fillRect(cx - 40, cy(j) - 16, 80, 32); ctx.strokeRect(cx - 40, cy(j) - 16, 80, 32); ctx.fillStyle = COLORS.ink; ctx.fillText(`${c}（${held[c].length}/${CAP}）`, cx, cy(j)); });
  ctx.font = '11px sans-serif'; ctx.fillStyle = '#5b6672'; ctx.textAlign = 'left'; ctx.fillText('点線＝申しこみ　青＝仮に決まり　緑＝最終　赤の点線＝入れかわりたい組', 6, H - 8);
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', done = state.i === state.hist.length, cur = state.hist[state.i - 1], held = cur ? cur.held : null;
  const of = {}; if (held) CLUBS.forEach((c) => held[c].forEach((s) => { of[s] = c; }));
  $('sp').innerHTML = STU.map((s) => `<div class="pcard"><div class="who">生徒 ${s}</div><ol>${state.S[s].map((c, k) => `<li class="${done && of[s] === c ? 'got' : ''}"><span>${c}</span>${k ? `<button class="btn" data-s="${s}" data-k="${k}" aria-label="${s} の ${c} を上げる">↑</button>` : ''}</li>`).join('')}</ol></div>`).join('');
  $('cp').innerHTML = CLUBS.map((c) => `<div class="pcard"><div class="who">${c}</div><ol>${state.C[c].map((s, k) => `<li class="${done && of[s] === c ? 'got' : ''}"><span>${s}</span>${k ? `<button class="btn" data-c="${c}" data-k="${k}" aria-label="${c} の ${s} を上げる">↑</button>` : ''}</li>`).join('')}</ol></div>`).join('');
  $('log').innerHTML = state.hist.slice(0, state.i).map((h) => h.text).join('<br>') || '「1 回ずつ進める」で、申しこみの様子を見よう。';
  const B = done ? blocking(held) : null;
  $('sBlock').textContent = !done || hide ? '？' : `${B.length} 組`; $('sBlock').className = `v ${!done || hide ? '' : B.length ? 'bad' : 'good'}`;
  $('sFirst').textContent = !done || hide ? '？' : `${STU.filter((s) => of[s] === state.S[s][0]).length} 人`;
  $('sRound').textContent = `${state.i} ／ ${state.hist.length} 回`;
  $('block').innerHTML = !done ? '最後まで進めると、結果を調べる。' : hide ? '入れかわりたい組はできた？ 予想してから開こう。' : B.length ? B.map(([s, c, w]) => `<span class="pill warn">${s} と ${c}</span> ${s} は今より ${c} に入りたい。${c} も ${w ? `${w} より ${s} がほしい` : '席があいている'}。`).join('<br>') : '<span class="pill ok">安定</span> だれも、こっそり入れかわって得をする相手がいない。';
  redraw();
}
const setAlg = seg('algSeg', (v) => { state.alg = v; rebuild(); render(); });
$('stepBtn').addEventListener('click', () => { if (state.i < state.hist.length) state.i++; render(); });
$('runBtn').addEventListener('click', () => { state.i = state.hist.length; render(); });
$('resetBtn').addEventListener('click', () => { state.S = clone(START.S); state.C = clone(START.C); rebuild(); render(); });
$('sp').addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (!b) return; const L = state.S[b.dataset.s], k = Number(b.dataset.k); [L[k - 1], L[k]] = [L[k], L[k - 1]]; rebuild(); render(); });
$('cp').addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (!b) return; const L = state.C[b.dataset.c], k = Number(b.dataset.k); [L[k - 1], L[k]] = [L[k], L[k - 1]]; rebuild(); render(); });
new ResizeObserver(redraw).observe(cv);
state.S = clone(START.S); state.C = clone(START.C); rebuild(); render();
window.Steps.init('stable-matching', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.reset) { state.S = clone(START.S); state.C = clone(START.C); } if (v.alg) { state.alg = v.alg; setAlg(v.alg); } if (v.lie === 'C') { state.S = clone(START.S); state.C = clone(START.C); state.S.C = ['野球', '吹奏楽', '美術']; } rebuild(); if (v.run) state.i = state.hist.length; }
  render();
});
