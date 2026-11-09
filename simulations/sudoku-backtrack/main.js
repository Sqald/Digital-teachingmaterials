'use strict';

/*
 * 数独を解くプログラム（バックトラック）。再帰で、置ける数を小さい順に入れ、だめならもどる。マスの選び方は「左上から順」と「候補が最も少ないマス（MRV）」の 2 つ。数を入れた回数ともどった回数を本当に数える。問題は例として広く知られているもの。
 */
const { $, seg, num } = window.Kit;
const PZ = { easy: ['やさしい', '530070000600195000098000060800060003400803001700020006060000280000419005000080079'], mid: ['ふつう', '000260701680070090190004500820100040004602900050003028009300074040050036703018000'], hard: ['むずかしい', '800000000003600000070090200050007000000045700000100030001000068008500010090000400'] };
const state = { pz: 'easy', ord: 'naive', given: [], g: [], cand: false, stat: null, anim: null };
const lesson = { answer: 'show' };
const ok = (g, i, v) => { const r = Math.floor(i / 9), c = i % 9, br = r - (r % 3), bc = c - (c % 3); for (let k = 0; k < 9; k++) { if (g[r * 9 + k] === v || g[k * 9 + c] === v || g[(br + Math.floor(k / 3)) * 9 + bc + (k % 3)] === v) return false; } return true; };
const cands = (g, i) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((v) => ok(g, i, v));
function solve(g0, rec) {
  const g = g0.slice(); let put = 0, back = 0;
  const pick = () => { if (state.ord === 'naive') { const i = g.indexOf(0); return i < 0 ? null : [i, cands(g, i)]; } let best = null; for (let i = 0; i < 81; i++) if (!g[i]) { const c = cands(g, i); if (!best || c.length < best[1].length) { best = [i, c]; if (!c.length) break; } } return best; };
  const go = () => { const p = pick(); if (!p) return true; const [i, cs] = p; for (const v of cs) { g[i] = v; put++; if (rec && rec.length < 4000) rec.push([i, v]); if (go()) return true; g[i] = 0; back++; if (rec && rec.length < 4000) rec.push([i, 0]); if (put > 3e6) return false; } return false; };
  const done = go(); return { g, put, back, done };
}
function load() { state.given = [...PZ[state.pz][1]].map(Number); state.g = state.given.slice(); state.stat = null; }
function conflicts() { const bad = new Set(); state.g.forEach((v, i) => { if (!v) return; const t = state.g.slice(); t[i] = 0; if (!ok(t, i, v)) bad.add(i); }); return bad; }
function render(now) {
  const hide = lesson.answer !== 'show', bad = conflicts();
  $('grid').innerHTML = state.g.map((v, i) => `<button data-i="${i}" class="${state.given[i] ? 'given' : ''} ${bad.has(i) ? 'bad' : ''} ${now === i ? 'now' : ''} ${Math.floor(i / 9) % 3 === 2 ? 'r3' : ''}" aria-label="${Math.floor(i / 9) + 1} 行 ${i % 9 + 1} 列">${v || (state.cand ? `<span class="cand">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<span>${ok(state.g, i, d) ? d : ''}</span>`).join('')}</span>` : '')}</button>`).join('');
  const S = state.stat, empty = state.g.filter((v) => !v).length;
  $('sPut').textContent = S && !hide ? S.put.toLocaleString() : '—'; $('sBack').textContent = S && !hide ? S.back.toLocaleString() : '—'; $('sEmpty').textContent = `${empty} マス`;
  $('candC').checked = state.cand;
  $('msg').innerHTML = bad.size ? '<span class="pill warn">ルール違反</span> 同じ行・列・3×3 に同じ数がある。' : !empty ? '<span class="pill ok">完成！</span>' : 'マスを押すと数が変わる（自分で解いてもよい）。';
  $('calc').innerHTML = S ? (hide ? '何回入れなおすと思う？ 予想してから開こう。' : `${state.ord === 'naive' ? '左上から順に' : '候補が少ないマスから'}入れた<br>数を入れた ${S.put.toLocaleString()} 回、もどった ${S.back.toLocaleString()} 回<br>全部の入れ方（9 の ${state.given.filter((v) => !v).length} 乗 ≒ 10 の ${Math.floor(state.given.filter((v) => !v).length * Math.log10(9))} 乗）とくらべて、ずっと少ない`) : '「解く」を押すと、回数を数える。';
}
let timer = null;
$('grid').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (!b) return; const i = Number(b.dataset.i); if (state.given[i]) return; state.g[i] = (state.g[i] + 1) % 10; render(); });
$('solveBtn').addEventListener('click', () => { clearInterval(timer); const R = solve(state.given); state.stat = R; state.g = R.g; render(); });
$('animBtn').addEventListener('click', () => { clearInterval(timer); const rec = []; const R = solve(state.given, rec); state.stat = null; state.g = state.given.slice(); let k = 0; timer = setInterval(() => { for (let s = 0; s < 3 && k < rec.length; s++, k++) { const [i, v] = rec[k]; state.g[i] = v; } render(rec[Math.min(k, rec.length) - 1]?.[0]); if (k >= rec.length) { clearInterval(timer); state.g = R.g; state.stat = R; render(); } }, 30); });
$('clrBtn').addEventListener('click', () => { clearInterval(timer); state.g = state.given.slice(); state.stat = null; render(); });
$('candC').addEventListener('change', (e) => { state.cand = e.target.checked; render(); });
$('pzSel').innerHTML = Object.entries(PZ).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('pzSel').addEventListener('change', (e) => { clearInterval(timer); state.pz = e.target.value; load(); render(); });
const setOrd = seg('ordSeg', (v) => { state.ord = v; if (state.stat) { const R = solve(state.given); state.stat = R; state.g = R.g; } render(); });
load(); render();
window.Steps.init('sudoku-backtrack', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { clearInterval(timer); if (v.pz) { state.pz = v.pz; $('pzSel').value = v.pz; } load(); if (v.ord) { state.ord = v.ord; setOrd(v.ord); } if (v.cand) state.cand = v.cand === 'on'; if (v.solve) { const R = solve(state.given); state.stat = R; state.g = R.g; } }
  render();
});
