'use strict';

/*
 * バックアップの方法（基本情報 セキュリティ・システム）。夜ごとにバックアップする 14 日間を計算し、故障の時刻から復旧に必要なものと大きさ・時間を求める。1 日目（の夜）と 8 日目にフルをとる。
 */
const { $, canvas, seg, range, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const DAYS = 14;
const state = { mode: 'incr', fail: 4.5, S: 500, D: 50, V: 200, virus: false, broken: false };
const lesson = { answer: 'show' };
const cv = $('cv');
const isFull = (m, d) => m === 'full' || d === 1 || d === 8;
function sizeOf(m, d, S = state.S, D = state.D) { if (isFull(m, d)) return S; if (m === 'incr') return D; const base = d > 8 ? 8 : 1; return Math.min(S, D * (d - base)); }
const total = (m) => { let s = 0; for (let d = 1; d <= DAYS; d++) s += sizeOf(m, d); return s; };
// その時刻の前で一番新しいバックアップの日
const lastAt = (t) => Math.min(DAYS, Math.floor(t));
function chain(m, last) {
  if (last < 1) return [];
  if (m === 'full') return [last];
  if (isFull(m, last)) return [last];
  const base = last > 8 ? 8 : 1;
  if (m === 'diff') return [base, last];
  const out = []; for (let d = base; d <= last; d++) out.push(d); return out;
}
const brokenDay = () => { const c = chain(state.mode, lastAt(state.fail)); return c.length > 2 ? c[1] : c.length === 2 && state.mode === 'incr' ? c[1] : null; };
function result() {
  let last = lastAt(state.fail); if (state.virus) last = Math.floor(state.fail - 3);
  let lostFrom = last, c = chain(state.mode, last), note = '';
  if (state.broken) { const bad = brokenDay(); if (bad !== null) { const i = c.indexOf(bad); if (i >= 0) { c = c.slice(0, i); lostFrom = c.length ? c[c.length - 1] : 0; note = `${bad} 日目がこわれていたので、その先は使えない。`; } } }
  const size = c.reduce((s, d) => s + sizeOf(state.mode, d), 0), lostH = (state.fail - Math.max(lostFrom, 0)) * 24, sec = (size * 1000) / state.V;
  return { last, c, size, lostH, sec, note, ok: c.length > 0 };
}
function draw() {
  const { ctx, W, H } = canvas(cv), L = 40, B = H - 32, cw = (W - L - 10) / DAYS, R = result(), max = Math.max(state.S, 1) * 1.08, Y = (v) => B - (v / max) * (B - 16);
  ctx.strokeStyle = '#e6e9ed'; ctx.fillStyle = '#5b6672'; ctx.font = '10.5px sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; [0.25, 0.5, 0.75, 1].forEach((f) => { const v = state.S * f; ctx.beginPath(); ctx.moveTo(L, Y(v)); ctx.lineTo(W - 10, Y(v)); ctx.stroke(); ctx.fillText(Math.round(v), L - 4, Y(v)); });
  for (let d = 1; d <= DAYS; d++) { const v = sizeOf(state.mode, d), x = L + (d - 1) * cw, full = isFull(state.mode, d), need = R.c.includes(d) && lesson.answer === 'show', after = d > state.fail; ctx.fillStyle = after ? '#eceff3' : need ? (full ? COLORS.main : COLORS.warm) : full ? '#b7d3ee' : '#f6d5c2'; ctx.fillRect(x + 3, Y(v), cw - 6, B - Y(v)); if (need) { ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.strokeRect(x + 3, Y(v), cw - 6, B - Y(v)); ctx.lineWidth = 1; } ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(d, x + cw / 2, B + 3); }
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L, B); ctx.lineTo(W - 10, B); ctx.stroke();
  const px = L + (Math.min(state.fail, DAYS) - 1) * cw + cw; ctx.strokeStyle = COLORS.red; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(px, 12); ctx.lineTo(px, B); ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = COLORS.red; ctx.font = '700 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText('故障', Math.max(L + 14, Math.min(W - 24, px)), 0);
  ctx.fillStyle = '#5b6672'; ctx.font = '11px sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillText('何日目の夜のバックアップ（大きさは GB）', W - 10, H);
}
const redraw = redrawer(draw);
function update() {
  const R = result(), hide = lesson.answer !== 'show', hours = (s) => (s < 3600 ? `${(s / 60).toFixed(0)} 分` : `${(s / 3600).toFixed(1)} 時間`);
  $('failR').value = state.fail; $('failV').textContent = `${state.fail.toFixed(1)} 日目`; $('sR').value = state.S; $('sV').textContent = `${state.S} GB`; $('dR').value = state.D; $('dV').textContent = `${state.D} GB`; $('vR').value = state.V; $('vV').textContent = `${state.V} MB/s`;
  $('virusChk').checked = state.virus; $('brokenChk').checked = state.broken;
  $('msg').innerHTML = hide ? '復旧に使うのは、どのバックアップ？ 予想しよう。' : !R.ok ? '<span class="pill warn">戻せない</span> 使えるバックアップがない。' : `復旧に使う：<b>${R.c.map((d) => `${d} 日目`).join(' ＋ ')}</b>（${R.c.length} 個）。失うデータ：<b>${R.lostH.toFixed(0)} 時間分</b>。${R.note}${state.virus ? 'ウイルスが入る前の世代まで戻る必要がある。' : ''}`;
  const name = { full: '毎回フル', diff: '週 1 フル＋差分', incr: '週 1 フル＋増分' };
  $('cmp').innerHTML = `<tr><th>方法</th><th class="num">合計の容量</th><th class="num">毎日の時間（平均）</th><th class="num">復旧に使う個数</th></tr>${['full', 'diff', 'incr'].map((m) => { const c = chain(m, R.last).length, t = total(m); return `<tr class="${m === state.mode ? 'on' : ''}"><td>${name[m]}</td><td class="num">${t.toLocaleString()} GB</td><td class="num">${hours(((t / DAYS) * 1000) / state.V)}</td><td class="num">${hide ? '？' : c}</td></tr>`; }).join('')}`;
  $('calc').innerHTML = hide ? '計算は隠している' : !R.ok ? '—' : `読み出す量 ＝ ${R.c.map((d) => sizeOf(state.mode, d)).join(' ＋ ')} ＝ ${R.size.toLocaleString()} GB<br>復旧時間 ＝ ${R.size.toLocaleString()} × 1000 ÷ ${state.V} ＝ ${Math.round(R.sec).toLocaleString()} 秒 ＝ <b>${hours(R.sec)}</b>`;
  redraw();
}
const setMode = seg('modeSeg', (v) => { state.mode = v; update(); });
range('failR', (v) => { state.fail = v; update(); });
range('sR', (v) => { state.S = v; update(); });
range('dR', (v) => { state.D = v; update(); });
range('vR', (v) => { state.V = v; update(); });
$('virusChk').addEventListener('change', (e) => { state.virus = e.target.checked; update(); });
$('brokenChk').addEventListener('change', (e) => { state.broken = e.target.checked; update(); });
new ResizeObserver(redraw).observe(cv);
update();
window.Steps.init('backup-strategy', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.mode) { state.mode = v.mode; setMode(v.mode); } if (num(v.fail) !== null) state.fail = num(v.fail); if (num(v.S) !== null) state.S = num(v.S); if (num(v.D) !== null) state.D = num(v.D); if (v.virus) state.virus = v.virus === 'on'; if (v.broken) state.broken = v.broken === 'on'; }
  update();
});
