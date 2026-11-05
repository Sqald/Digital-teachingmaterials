'use strict';

/*
 * 状態遷移図（情報Ⅱ (4)）。表で定義した機械を動かす。表のマスが空のときは「考えもれ」として知らせる。
 */
const { $, canvas, esc } = window.Kit;
const { redrawer, COLORS, FONT } = window.Plot;
const M = {
  vend: { start: '0 円', states: ['0 円', '50 円', '100 円'], inputs: ['50 円を入れる', '100 円を入れる', 'ジュースのボタン', '返却'], t: { '0 円': ['50 円', '100 円', '0 円', '0 円'], '50 円': ['100 円', '100 円', '50 円', '0 円'], '100 円': ['100 円', '100 円', '0 円', '0 円'] }, act: { '50 円|1': '50 円 おつりが出る', '100 円|0': '50 円 返す（入らない）', '100 円|1': '100 円 返す（入らない）', '100 円|2': 'ジュースが出た！', '50 円|3': '50 円 もどった', '100 円|3': '100 円 もどった', '0 円|2': '（お金が足りない）', '50 円|2': '（お金が足りない）' } },
  light: { start: '車：青', states: ['車：青', '車：黄', '車：赤（人：青）', '人：点滅'], inputs: ['ボタン', '時間がたつ'], t: { '車：青': ['車：黄', '車：青'], '車：黄': ['車：黄', '車：赤（人：青）'], '車：赤（人：青）': ['車：赤（人：青）', '人：点滅'], '人：点滅': ['人：点滅', '車：青'] }, act: { '車：青|0': 'ボタンが押された → 黄色へ' } },
  door: { start: '閉', states: ['閉', '開く途中', '開', '閉じる途中'], inputs: ['人が来た', '動きが終わった', '人がいなくなった'], t: { '閉': ['開く途中', '閉', '閉'], '開く途中': ['開く途中', '開', '開く途中'], '開': ['開', '開', '閉じる途中'], '閉じる途中': ['開く途中', '閉', '閉じる途中'] }, act: { '閉じる途中|0': '人をはさまないように開き直す！' } },
  bad: { start: '0 円', states: ['0 円', '50 円', '100 円'], inputs: ['50 円を入れる', '100 円を入れる', 'ジュースのボタン', '返却'], t: { '0 円': ['50 円', '100 円', '100 円', ''], '50 円': ['100 円', '', '50 円', '0 円'], '100 円': ['100 円', '100 円', '0 円', '0 円'] }, act: { '0 円|2': 'お金を入れていないのにジュースが出た！', '100 円|2': 'ジュースが出た！' } },
  own: { start: 'はじめ', states: ['はじめ', 'つぎ'], inputs: ['A', 'B'], t: { 'はじめ': ['つぎ', ''], 'つぎ': ['', 'はじめ'] }, act: {} },
};
const state = { id: 'vend', m: null, cur: '', log: [], hits: [], last: null };
const cv = $('cv');
const clone = (o) => JSON.parse(JSON.stringify(o));
function setM(id) { state.id = id; state.m = clone(M[id]); state.cur = state.m.start; state.log = []; state.last = null; $('mSel').value = id; $('ownTools').hidden = id !== 'own'; }
const posOf = (W, H) => { const n = state.m.states.length, r = Math.min(W, H) * 0.34, cx = W / 2, cy = H / 2; return state.m.states.map((_, i) => { const t = (i / n) * 6.283 - 1.57; return [cx + Math.cos(t) * r * (W > H ? 1.3 : 1), cy + Math.sin(t) * r]; }); };
function draw() {
  const { ctx, W, H } = canvas(cv), P = posOf(W, H), m = state.m, R = 38; state.hits = [];
  const pairs = new Map();
  m.states.forEach((s, i) => m.inputs.forEach((inp, j) => { const to = m.t[s][j]; if (!to) return; const k = m.states.indexOf(to); if (k < 0) return; const key = `${i}-${k}`; if (!pairs.has(key)) pairs.set(key, []); pairs.get(key).push(inp); }));
  pairs.forEach((labels, key) => {
    const [i, k] = key.split('-').map(Number), a = P[i], b = P[k], on = state.last && state.last.from === m.states[i] && state.last.to === m.states[k];
    ctx.strokeStyle = on ? COLORS.warm : '#9aa5b1'; ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = on ? 3 : 1.5;
    if (i === k) { const ang = Math.atan2(a[1] - H / 2, a[0] - W / 2), lx = a[0] + Math.cos(ang) * (R + 15), ly = a[1] + Math.sin(ang) * (R + 15); ctx.beginPath(); ctx.arc(lx, ly, 15, 0, 7); ctx.stroke(); ctx.fillStyle = COLORS.soft; ctx.font = `10px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(labels.length > 1 ? `他 ${labels.length} つ` : labels[0], lx + Math.cos(ang) * 30, ly + Math.sin(ang) * 22); ctx.lineWidth = 1; return; }
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy * 9, ny = ux * 9, x1 = a[0] + ux * R + nx, y1 = a[1] + uy * R + ny, x2 = b[0] - ux * R + nx, y2 = b[1] - uy * R + ny;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - ux * 9 - uy * 4, y2 - uy * 9 + ux * 4); ctx.lineTo(x2 - ux * 9 + uy * 4, y2 - uy * 9 - ux * 4); ctx.fill(); ctx.lineWidth = 1;
    ctx.fillStyle = on ? COLORS.warm : COLORS.soft; ctx.font = `10px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const text = labels.join('・'); ctx.fillText(text.length > 16 ? `${text.slice(0, 15)}…` : text, (x1 + x2) / 2 + nx * 1.1, (y1 + y2) / 2 + ny * 1.1);
  });
  m.states.forEach((s, i) => { const [x, y] = P[i], on = s === state.cur; ctx.fillStyle = on ? '#fbd7c3' : '#fff'; ctx.strokeStyle = on ? COLORS.warm : COLORS.ink; ctx.lineWidth = on ? 3 : 1.5; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill(); ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = COLORS.ink; ctx.font = `700 12px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const t = s.length > 6 ? [s.slice(0, 5), s.slice(5)] : [s]; t.forEach((q, k) => ctx.fillText(q, x, y + (k - (t.length - 1) / 2) * 14)); if (s === state.m.start) { ctx.fillStyle = COLORS.soft; ctx.font = `10px ${FONT}`; ctx.fillText('はじめ', x, y - R - 7); } });
}
const redraw = redrawer(draw);
function press(j) {
  const m = state.m, s = state.cur, to = m.t[s][j], inp = m.inputs[j];
  if (!to) { $('action').innerHTML = `<span class="pill warn">考えもれ！</span>「${esc(s)}」のとき「${esc(inp)}」でどうするかが決まっていない。機械が固まるバグ。`; state.log.push(`${esc(s)} ＋ ${esc(inp)} → ？？？`); render(); return; }
  const act = m.act[`${s}|${j}`];
  $('action').innerHTML = act ? `<b>${esc(act)}</b>` : `「${esc(s)}」→「${esc(to)}」`;
  state.log.push(`${esc(s)} ＋ ${esc(inp)} → ${esc(to)}${act ? `（${esc(act)}）` : ''}`);
  state.last = { from: s, to }; state.cur = to; render();
}
function render() {
  const m = state.m; $('now').textContent = `今：${state.cur}`;
  const ib = $('inputs'); ib.innerHTML = ''; m.inputs.forEach((inp, j) => { const b = document.createElement('button'); b.className = 'btn primary'; b.textContent = inp; b.addEventListener('click', () => press(j)); ib.append(b); });
  $('log').innerHTML = state.log.slice(-8).map((l) => `<div>${l}</div>`).join('') || '操作の記録';
  $('tbl').innerHTML = `<tr><th>今の状態＼入力</th>${m.inputs.map((x) => `<th>${esc(x)}</th>`).join('')}</tr>` + m.states.map((s) => `<tr class="${s === state.cur ? 'on' : ''}"><th>${esc(s)}</th>${m.inputs.map((_, j) => { const v = m.t[s][j]; return `<td class="${v ? '' : 'bad'}"><select data-s="${esc(s)}" data-j="${j}" aria-label="${esc(s)} で ${esc(m.inputs[j])}" style="font-size:.8rem;padding:2px"><option value="">？</option>${m.states.map((o) => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></td>`; }).join('')}</tr>`).join('');
  $('tbl').querySelectorAll('select').forEach((sel) => sel.addEventListener('change', (e) => { m.t[e.target.dataset.s][Number(e.target.dataset.j)] = e.target.value; render(); }));
  const empty = m.states.reduce((a, s) => a + m.t[s].filter((x) => !x).length, 0), reach = new Set([m.start]); let ch = true; while (ch) { ch = false; for (const s of [...reach]) for (const t of m.t[s]) if (t && !reach.has(t)) { reach.add(t); ch = true; } } const dead = m.states.filter((s) => !reach.has(s));
  $('check').innerHTML = `${empty ? `<span class="pill warn">考えもれ ${empty} か所</span>` : '<span class="pill ok">全部のマスが決まっている</span>'} ${dead.length ? `<span class="pill warn">たどり着けない状態：${dead.map(esc).join('・')}</span>` : ''}`;
  $('prog').innerHTML = m.states.map((s, i) => [`<span class="ln">${i ? 'そうでなくもし' : 'もし'} 状態 == "${esc(s)}" ならば:</span>`, ...m.inputs.map((inp, j) => (m.t[s][j] && m.t[s][j] !== s ? `<span class="ln">  もし 入力 == "${esc(inp)}" ならば: 状態 = "${esc(m.t[s][j])}"</span>` : '')).filter(Boolean)].join('')).join('');
  redraw();
}
$('mSel').addEventListener('change', (e) => { setM(e.target.value); $('action').textContent = ''; render(); });
$('resetBtn').addEventListener('click', () => { state.cur = state.m.start; state.last = null; state.log = []; $('action').textContent = ''; render(); });
$('addS').addEventListener('click', () => { const n = $('newS').value.trim(), m = state.m; if (n && !m.states.includes(n) && m.states.length < 8) { m.states.push(n); m.t[n] = new Array(m.inputs.length).fill(''); $('newS').value = ''; render(); } });
$('addI').addEventListener('click', () => { const n = $('newI').value.trim(), m = state.m; if (n && !m.inputs.includes(n) && m.inputs.length < 6) { m.inputs.push(n); m.states.forEach((s) => m.t[s].push('')); $('newI').value = ''; render(); } });
new ResizeObserver(redraw).observe(cv);
setM('vend'); render();
window.Steps.init('state-machine', (v, { entered }) => {
  if (entered && v.m) { setM(v.m); $('action').textContent = ''; render(); }
});
