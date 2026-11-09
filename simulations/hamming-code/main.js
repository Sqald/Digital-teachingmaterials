'use strict';

/*
 * ハミング符号（7,4）と、全体のパリティを足した拡大ハミング符号（8,4）。符号化・シンドローム計算・訂正を本当に行い、3 つの円（ベン図）でパリティ検査を示す。ノイズのある通信路で 1 万回送って、符号なし・ハミング符号の正しく届いた割合をくらべる。
 */
const { $, canvas, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const DPOS = [3, 5, 6, 7], PPOS = [1, 2, 4];
const state = { d: [1, 0, 1, 1], flips: new Set(), ext: false, p: 0.02 };
const lesson = { answer: 'show' };
const cv = $('cv');
function encode(d, ext) { const c = Array(8).fill(0); DPOS.forEach((pos, i) => { c[pos] = d[i]; }); PPOS.forEach((p) => { let x = 0; for (let k = 1; k <= 7; k++) if (k & p && k !== p) x ^= c[k]; c[p] = x; }); if (ext) c[0] = c.slice(1).reduce((a, b) => a ^ b, 0); return c; }
function decode(r, ext) {
  const s = PPOS.reduce((a, p) => { let x = 0; for (let k = 1; k <= 7; k++) if (k & p) x ^= r[k]; return a + (x ? p : 0); }, 0), all = r.slice(ext ? 0 : 1).reduce((a, b) => a ^ b, 0), c = r.slice();
  let kind; if (!ext) { kind = s ? 'fix' : 'ok'; if (s) c[s] ^= 1; } else if (!s && !all) kind = 'ok'; else if (all) { kind = 'fix'; if (s) c[s] ^= 1; else c[0] ^= 1; } else kind = 'double';
  return { s, all, kind, d: DPOS.map((p) => c[p]) };
}
function recv() { const c = encode(state.d, state.ext); state.flips.forEach((k) => { c[k] ^= 1; }); return c; }
const posList = () => (state.ext ? [0, 1, 2, 3, 4, 5, 6, 7] : [1, 2, 3, 4, 5, 6, 7]);
function bitRow(id, arr, click, bad) { $(id).innerHTML = arr.map((v, i) => { const pos = id === 'data' ? null : posList()[i], isP = pos !== null && (PPOS.includes(pos) || pos === 0); return `<span class="b"><button ${click ? `data-${click}="${pos ?? i}"` : 'tabindex="-1"'} class="${isP ? 'p' : ''} ${v ? 'on' : ''} ${bad && bad.has(pos) ? 'bad' : ''}" aria-label="${pos === null ? `データ ${i + 1}` : `${pos} 番目`} ${v}">${v}</button><span>${pos === null ? `d${i + 1}` : pos === 0 ? '全体' : isP ? `p${pos}` : `${pos}`}</span></span>`; }).join(''); }
function draw() {
  const { ctx, W, H } = canvas(cv), r = recv(), hide = lesson.answer !== 'show', R = Math.min(W * 0.17, H * 0.3), cx = W * 0.38, cy = H * 0.5, C = [[cx - R * 0.55, cy - R * 0.35, 1, '#1f7ad1'], [cx + R * 0.55, cy - R * 0.35, 2, '#e2703a'], [cx, cy + R * 0.55, 4, '#23885b']];
  C.forEach(([x, y, p, col]) => { let par = 0; for (let k = 1; k <= 7; k++) if (k & p) par ^= r[k]; ctx.fillStyle = hide ? 'rgba(0,0,0,0)' : par ? 'rgba(192,57,43,0.12)' : 'rgba(35,136,91,0.06)'; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke(); ctx.lineWidth = 1; const lx = x + (p === 1 ? -R * 0.95 : p === 2 ? R * 0.95 : -R - 6), ly = y + (p === 4 ? R * 0.8 : -R * 0.9); ctx.fillStyle = col; ctx.font = '700 12px sans-serif'; ctx.textAlign = p === 4 ? 'right' : 'center'; ctx.fillText(`p${p} の円 ${hide ? '' : par ? '× 奇数' : '○ 偶数'}`, lx, ly); });
  const spot = { 1: [cx - R * 0.95, cy - R * 0.5], 2: [cx + R * 0.95, cy - R * 0.5], 4: [cx, cy + R * 1.0], 3: [cx, cy - R * 0.75], 5: [cx - R * 0.55, cy + R * 0.35], 6: [cx + R * 0.55, cy + R * 0.35], 7: [cx, cy] };
  Object.entries(spot).forEach(([k, [x, y]]) => { k = Number(k); const bad = state.flips.has(k); ctx.fillStyle = bad ? '#c0392b' : '#1f2933'; ctx.font = '700 18px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.fillText(r[k], x, y + 6); ctx.font = '9px sans-serif'; ctx.fillStyle = '#5b6672'; ctx.fillText(PPOS.includes(k) ? `p${k}` : `${k}`, x, y + 18); });
  ctx.fillStyle = '#5b6672'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left'; const tx = W * 0.66; ['円の中の 1 の数を数える', '偶数 → ○、奇数 → ×', '× の円にだけ入っていて、', '○ の円には入っていない場所が', 'まちがえた所'].forEach((t, i) => ctx.fillText(t, tx, H * 0.25 + i * 18));
}
const redraw = redrawer(draw);
function simulate() { const R = rng(7), N = 10000; let raw = 0, ham = 0, wrong = 0, det = 0; for (let t = 0; t < N; t++) { const d = [0, 1, 2, 3].map(() => (R() < 0.5 ? 1 : 0)); if (d.every((b) => R() >= state.p)) raw++; const c = encode(d, state.ext); for (let k = state.ext ? 0 : 1; k < 8; k++) if (R() < state.p) c[k] ^= 1; const D = decode(c, state.ext); if (D.kind === 'double') det++; else if (D.d.every((b, i) => b === d[i])) ham++; else wrong++; } return { N, raw, ham, wrong, det }; }
function render() {
  const hide = lesson.answer !== 'show', c = encode(state.d, state.ext), r = recv(), D = decode(r, state.ext);
  bitRow('data', state.d, 'd'); bitRow('sent', posList().map((k) => c[k])); bitRow('recv', posList().map((k) => r[k]), 'r', state.flips);
  $('sS').textContent = hide ? '？' : `${D.s.toString(2).padStart(3, '0')}（${D.s}）`;
  $('sJ').textContent = hide ? '？' : D.kind === 'ok' ? 'まちがいなし' : D.kind === 'double' ? '2 ビットの誤り（直せない）' : `${D.s || (state.ext ? '全体' : '')} 番目を直す`;
  const okD = D.d.every((b, i) => b === state.d[i]); $('sD').textContent = hide ? '？' : `${D.d.join('')}${D.kind === 'double' ? '（あやしい）' : okD ? ' ○' : ' × ちがう！'}`; $('sD').className = `v mono ${hide ? '' : D.kind === 'double' ? '' : okD ? 'good' : 'bad'}`;
  const chk = PPOS.map((p) => { const ks = [1, 2, 3, 4, 5, 6, 7].filter((k) => k & p); const x = ks.reduce((a, k) => a ^ r[k], 0); return `p${p} の検査：${ks.map((k) => `r${k}`).join('⊕')} ＝ ${ks.map((k) => r[k]).join('⊕')} ＝ ${x}${x ? ` → ${p} を足す` : ''}`; });
  $('calc').innerHTML = hide ? 'どこがこわれたか、円を数えて予想しよう。' : `${chk.join('<br>')}<br>シンドローム ＝ ${D.s}${state.ext ? `<br>全体の検査：${D.all ? '奇数（誤りは奇数個）' : '偶数'}` : ''}${state.flips.size >= 2 && !state.ext ? '<br><span style="color:#c0392b">2 ビットこわれると、ちがう場所を直してしまう</span>' : ''}`;
  const S = simulate(); $('pR').value = state.p; $('pV').textContent = `${(state.p * 100).toFixed(1)}%`;
  $('sim').innerHTML = hide ? '' : `符号なし（4 ビットそのまま）：正しく届いた ${(S.raw / 100).toFixed(1)}%<br>ハミング符号${state.ext ? '（8 ビット）' : '（7 ビット）'}：正しく届いた ${(S.ham / 100).toFixed(1)}%、まちがったデータ ${(S.wrong / 100).toFixed(1)}%${state.ext ? `、こわれたとわかった ${(S.det / 100).toFixed(1)}%` : ''}<br><span class="note">送るビットは ${state.ext ? 8 : 7} ÷ 4 ＝ ${(state.ext ? 2 : 1.75)} 倍にふえる</span>`;
  redraw();
}
$('data').addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b) { state.d[Number(b.dataset.d)] ^= 1; state.flips.clear(); render(); } });
$('recv').addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (!b) return; const k = Number(b.dataset.r); if (state.flips.has(k)) state.flips.delete(k); else state.flips.add(k); render(); });
$('extC').addEventListener('change', (e) => { state.ext = e.target.checked; state.flips.delete(0); render(); });
$('fixBtn').addEventListener('click', () => { state.flips.clear(); render(); });
$('pR').addEventListener('input', (e) => { state.p = Number(e.target.value); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('hamming-code', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.d && /^[01]{4}$/.test(v.d)) state.d = [...v.d].map(Number); if (v.ext) { state.ext = v.ext === 'on'; $('extC').checked = state.ext; } if (v.flip !== undefined && v.flip !== '') { state.flips = new Set(String(v.flip).split(/[ ,]+/).map(Number).filter((k) => k >= (state.ext ? 0 : 1) && k <= 7)); } }
  render();
});
