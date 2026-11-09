'use strict';

/*
 * スマートホームのルールを作る。夏の 1 日（10 分ごと 144 回）の外の気温・人がいるか・外の明るさを作り、ルールを上から順に評価して（あとの行が優先）家電の状態を決め、部屋の温度を簡単なモデル（エアコン ON で 26 ℃ へ近づく）で計算する。電気の量はエアコン 0.6 kW・照明 0.05 kW の目安。
 */
const { $, canvas, esc } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const SENS = { temp: ['部屋の温度（℃）', 'num'], away: ['だれもいない', 'bool'], hour: ['時刻（時）', 'num'], dark: ['外が暗い', 'bool'] };
const DEV = { ac: 'エアコン', light: '照明', curtain: 'カーテン' };
const PRE = { basic: ['お手本：暑いとエアコン', [['temp', '>', 28, 'ac', 1]]], save: ['お手本：省エネ', [['temp', '>', 28, 'ac', 1], ['away', '=', 1, 'ac', 0], ['dark', '=', 1, 'light', 1], ['away', '=', 1, 'light', 0]]], clash: ['お手本：ぶつかる', [['temp', '>', 27, 'ac', 1], ['hour', '>', 22, 'ac', 0], ['dark', '=', 1, 'curtain', 0], ['hour', '<', 7, 'curtain', 1]]] };
const state = { rules: PRE.save[1].map((r) => r.slice()), res: null };
const lesson = { answer: 'show' };
const cv = $('cv');
const N = 144;
const world = Array.from({ length: N }, (_, i) => { const h = i / 6, out = 27 + 6 * Math.sin(((h - 9) / 24) * 2 * Math.PI), away = h >= 8.5 && h < 16, dark = h < 5 || h >= 19; return { h, out, away, dark }; });
function sim() {
  let room = 29; const out = [], clashes = [];
  world.forEach((w, i) => {
    const s = { temp: room, away: w.away ? 1 : 0, hour: w.h, dark: w.dark ? 1 : 0 }, dev = { ac: 0, light: 0, curtain: 1 }, set = {};
    state.rules.forEach(([sen, op, val, d, act], k) => { const x = s[sen], ok = op === '>' ? x > val : op === '<' ? x < val : x === val; if (!ok) return; if (set[d] !== undefined && set[d] !== act) clashes.push([i, d]); set[d] = act; dev[d] = act; });
    room += dev.ac ? (26 - room) * 0.25 : (w.out - room) * 0.08 + (dev.curtain ? 0 : 0.05);
    out.push({ ...s, ...dev, room });
  });
  const kwh = out.reduce((a, o) => a + (o.ac ? 0.6 : 0) / 6 + (o.light ? 0.05 : 0) / 6, 0), hot = out.filter((o, i) => !world[i].away && o.room > 29).length / 6;
  return { out, kwh, hot, clashes };
}
function draw() {
  const { ctx, W, H } = canvas(cv), R = state.res, hide = lesson.answer !== 'show', L = 70, Rr = W - 8, X = (i) => L + (i / N) * (Rr - L), lanes = [['部屋の温度', 0.3], ['人', 0.08], ['外が暗い', 0.08], ['エアコン', 0.1], ['照明', 0.1], ['カーテン', 0.1]];
  let y = 6; const pos = {};
  lanes.forEach(([n, f]) => { const h = (H - 26) * f; pos[n] = [y, h]; ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.fillText(n, L - 4, y + h / 2 + 3); y += h + 6; });
  const [ty, th] = pos['部屋の温度'], TY = (t) => ty + th - ((t - 22) / 14) * th;
  ctx.strokeStyle = '#eef0f2'; [26, 29, 32].forEach((t) => { ctx.beginPath(); ctx.moveTo(L, TY(t)); ctx.lineTo(Rr, TY(t)); ctx.stroke(); ctx.fillStyle = '#9aa5b1'; ctx.textAlign = 'left'; ctx.fillText(`${t}℃`, Rr - 24, TY(t) - 2); });
  ctx.strokeStyle = '#9aa5b1'; ctx.beginPath(); world.forEach((w, i) => (i ? ctx.lineTo(X(i), TY(w.out)) : ctx.moveTo(X(i), TY(w.out)))); ctx.stroke();
  if (!hide) { ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 2; ctx.beginPath(); R.out.forEach((o, i) => (i ? ctx.lineTo(X(i), TY(o.room)) : ctx.moveTo(X(i), TY(o.room)))); ctx.stroke(); ctx.lineWidth = 1; }
  const bar = (n, f, c) => { const [yy, hh] = pos[n]; world.forEach((w, i) => { const v = f(w, R.out[i]); if (v) { ctx.fillStyle = c; ctx.fillRect(X(i), yy, X(1) - X(0) + 0.5, hh); } }); };
  bar('人', (w) => !w.away, '#23885b'); bar('外が暗い', (w) => w.dark, '#3b4652');
  if (!hide) { bar('エアコン', (w, o) => o.ac, COLORS.main); bar('照明', (w, o) => o.light, '#ffd34d'); bar('カーテン', (w, o) => o.curtain, '#b08d62'); R.clashes.forEach(([i]) => { ctx.fillStyle = '#c0392b'; ctx.fillRect(X(i), H - 18, 2, 6); }); }
  ctx.fillStyle = '#5b6672'; for (let h = 0; h <= 24; h += 6) { ctx.textAlign = h === 24 ? 'right' : 'center'; ctx.fillText(`${h} 時`, X(h * 6), H - 2); }
}
const redraw = redrawer(draw);
function render() {
  state.res = sim(); const hide = lesson.answer !== 'show', R = state.res;
  $('rules').innerHTML = `<tr><th>#</th><th>もし</th><th></th><th>なら</th><th></th></tr>${state.rules.map(([s, op, v, d, a], k) => `<tr><td>${k + 1}</td><td><select data-k="${k}" data-f="0">${Object.entries(SENS).map(([key, x]) => `<option value="${key}" ${key === s ? 'selected' : ''}>${x[0]}</option>`).join('')}</select> ${SENS[s][1] === 'num' ? `<select data-k="${k}" data-f="1"><option ${op === '>' ? 'selected' : ''}>&gt;</option><option ${op === '<' ? 'selected' : ''}>&lt;</option></select> <input type="number" data-k="${k}" data-f="2" value="${v}" style="width:4em">` : `<select data-k="${k}" data-f="2b"><option value="1" ${v === 1 ? 'selected' : ''}>のとき</option><option value="0" ${v === 0 ? 'selected' : ''}>でないとき</option></select>`}</td><td>→</td><td><select data-k="${k}" data-f="3">${Object.entries(DEV).map(([key, n]) => `<option value="${key}" ${key === d ? 'selected' : ''}>${n}</option>`).join('')}</select> を <select data-k="${k}" data-f="4"><option value="1" ${a === 1 ? 'selected' : ''}>${d === 'curtain' ? '閉める' : 'つける'}</option><option value="0" ${a === 0 ? 'selected' : ''}>${d === 'curtain' ? '開ける' : '消す'}</option></select></td><td><button class="btn" data-del="${k}" aria-label="${k + 1} 行目を消す">✕</button></td></tr>`).join('')}`;
  $('sE').textContent = hide ? '？' : `${R.kwh.toFixed(1)} kWh`; $('sHot').textContent = hide ? '？' : `${R.hot.toFixed(1)} 時間`; $('sC').textContent = hide ? '？' : `${R.clashes.length} 回`; $('sC').className = `v ${hide ? '' : R.clashes.length ? 'bad' : 'good'}`;
  $('calc').innerHTML = hide ? '予想してから開こう。' : `10 分ごとに、ルールを上から順に調べる（同じ家電はあとの行が勝つ）<br>電気 ＝ エアコンをつけた時間 × 0.6 kW ＋ 照明 × 0.05 kW ＝ ${R.kwh.toFixed(2)} kWh<br>暑すぎた ＝ 人がいるのに部屋が 29 ℃ をこえた時間${R.clashes.length ? `<br>ぶつかり：${[...new Set(R.clashes.map(([i, d]) => `${Math.floor(i / 6)}時台の${DEV[d]}`))].slice(0, 4).join('、')}…` : ''}`;
  redraw();
}
$('rules').addEventListener('change', (e) => { const el = e.target, k = Number(el.dataset.k), f = el.dataset.f; if (Number.isNaN(k)) return; const r = state.rules[k]; if (f === '0') { r[0] = el.value; r[1] = SENS[el.value][1] === 'num' ? '>' : '='; r[2] = SENS[el.value][1] === 'num' ? (el.value === 'hour' ? 12 : 28) : 1; } if (f === '1') r[1] = el.value === '<' ? '<' : '>'; if (f === '2') r[2] = Number(el.value); if (f === '2b') r[2] = Number(el.value); if (f === '3') r[3] = el.value; if (f === '4') r[4] = Number(el.value); render(); });
$('rules').addEventListener('click', (e) => { const b = e.target.closest('[data-del]'); if (b) { state.rules.splice(Number(b.dataset.del), 1); render(); } });
$('addBtn').addEventListener('click', () => { state.rules.push(['temp', '>', 28, 'ac', 1]); render(); });
$('preSel').innerHTML = '<option value="">お手本を入れる…</option>' + Object.entries(PRE).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('preSel').addEventListener('change', (e) => { const p = PRE[e.target.value]; if (p) { state.rules = p[1].map((r) => r.slice()); render(); } });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('home-automation', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered && v.pre && PRE[v.pre]) { state.rules = PRE[v.pre][1].map((r) => r.slice()); $('preSel').value = v.pre; }
  render();
});
