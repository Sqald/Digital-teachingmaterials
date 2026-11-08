'use strict';

/*
 * 0 と 1 を電気でどう送る（回線符号化）。NRZ・NRZI・マンチェスタ（IEEE 802.3：0＝高→低、1＝低→高）の波形を作り、受け手が自分の時計（ずれあり）で読み、電圧が変わった所で合わせ直す動きを本当にシミュレーションする。
 */
const { $, canvas, seg, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const EX = [['alt', '1 と 0 が交互', '1010101010101010'], ['zeros', '0 が長く続く', '1000000000000001'], ['ones', '1 が長く続く', '0111111111111110'], ['byte', '文字 A と B（ASCII）', '0100000101000010']];
const state = { bits: EX[1][2], enc: 'nrz', drift: 8, sync: true };
const lesson = { answer: 'show' };
const cv = $('cv');
// 波形：[時刻, 電圧] の変わり目の並び（電圧は 0 か 1）
function wave() {
  const B = [...state.bits].map(Number), seg = []; let lv = 0;
  B.forEach((b, i) => {
    if (state.enc === 'nrz') seg.push([i, b]);
    else if (state.enc === 'nrzi') { if (b) lv ^= 1; seg.push([i, lv]); }
    else { seg.push([i, b ? 0 : 1]); seg.push([i + 0.5, b ? 1 : 0]); }
  });
  return seg;
}
const levelAt = (W, t) => { let v = W[0][1]; for (const [s, l] of W) { if (s <= t) v = l; else break; } return v; };
function edges(W) { const e = []; for (let i = 1; i < W.length; i++) if (W[i][1] !== W[i - 1][1]) e.push(W[i][0]); return e; }
function receive() {
  const W = wave(), E = edges(W), n = state.bits.length, T = 1 + state.drift / 100, out = [], marks = [];
  if (state.enc === 'man') {
    let m = 0.5 * T; let prevLv = null;
    while (m < n + 0.3) {
      let use = m; if (state.sync) { const near = E.filter((e) => Math.abs(e - m) < 0.35 * T); if (near.length) use = near.reduce((a, b) => (Math.abs(b - m) < Math.abs(a - m) ? b : a)); }
      const before = levelAt(W, use - 0.25 * T), after = levelAt(W, use + 0.25 * T); out.push(after > before ? 1 : after < before ? 0 : after); marks.push(use); m = use + T; prevLv = after;
    }
  } else {
    let s = 0.5 * T, last = null, prevT = 0;
    while (s < n) {
      if (state.sync) { const e = E.find((x) => x > prevT && x < s); if (e !== undefined && (s - e) !== 0.5 * T) { s = e + 0.5 * T; if (s >= n) break; } }
      const lv = levelAt(W, s); marks.push(s);
      if (state.enc === 'nrz') out.push(lv); else { out.push(last === null ? (lv !== levelAt(W, -0.01) ? 1 : lv) : lv !== last ? 1 : 0); }
      last = lv; prevT = s; s += T;
    }
    if (state.enc === 'nrzi') { const first = levelAt(W, 0.5); out[0] = first === 1 ? 1 : 0; }
  }
  return { W, E, out, marks };
}
function draw() {
  const { ctx, W, H } = canvas(cv), R = receive(), n = state.bits.length, hide = lesson.answer !== 'show', L = 10, X = (t) => L + (t / n) * (W - 2 * L), y1 = H * 0.25, y0 = H * 0.62;
  ctx.font = '12px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  for (let i = 0; i <= n; i++) { ctx.strokeStyle = '#e6e9ed'; ctx.beginPath(); ctx.moveTo(X(i), y1 - 18); ctx.lineTo(X(i), y0 + 6); ctx.stroke(); if (i < n) { ctx.fillStyle = '#5b6672'; ctx.fillText(state.bits[i], X(i + 0.5), 4); } }
  ctx.strokeStyle = COLORS.main; ctx.lineWidth = 2.5; ctx.beginPath(); R.W.forEach(([t, l], i) => { const y = l ? y1 : y0; if (i) ctx.lineTo(X(t), y); else ctx.moveTo(X(t), y); const tn = i + 1 < R.W.length ? R.W[i + 1][0] : n; ctx.lineTo(X(tn), y); }); ctx.stroke(); ctx.lineWidth = 1;
  ctx.fillStyle = '#5b6672'; ctx.textAlign = 'left'; ctx.fillText('高', 0, y1 - 6); ctx.fillText('低', 0, y0 - 6);
  if (!hide) { R.marks.forEach((m, k) => { ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.moveTo(X(m), y0 + 10); ctx.lineTo(X(m) - 5, y0 + 2 + 18); ctx.lineTo(X(m) + 5, y0 + 2 + 18); ctx.fill(); ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center'; ctx.fillText(R.out[k], X(m), y0 + 24); }); ctx.fillStyle = '#5b6672'; ctx.textAlign = 'left'; ctx.fillText('▲＝受け手が読んだ時刻と、読んだビット', L, H - 16); }
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', R = receive(), tx = state.bits, rx = R.out.join(''), ok = rx === tx;
  $('dR').value = state.drift; $('dV').textContent = `${state.drift}%`; $('syncC').checked = state.sync;
  $('txOut').textContent = `送った：${tx}（${tx.length} ビット）`;
  $('rxOut').innerHTML = hide ? '受けた：？' : `受けた：${[...rx].map((c, i) => (c === tx[i] ? c : `<span class="bad">${c}</span>`)).join('')}（${rx.length} ビット）`;
  $('sOk').textContent = hide ? '？' : ok ? '正しい' : 'まちがい'; $('sOk').className = `v ${hide ? '' : ok ? 'good' : 'bad'}`;
  $('sTr').textContent = `${R.E.length} 回`;
  const W = R.W, n = tx.length; let hi = 0; W.forEach(([t, l], i) => { const tn = i + 1 < W.length ? W[i + 1][0] : n; if (l) hi += tn - t; });
  $('sDc').textContent = `${((hi / n) * 100).toFixed(0)}% 高`;
  let run = 0, mx = 0, cur = null; [...tx].forEach((c) => { if (state.enc !== 'man') { const lvRun = c; if (lvRun === cur) run++; else { cur = lvRun; run = 1; } mx = Math.max(mx, run); } });
  const lv = state.enc === 'nrzi' ? (() => { let m = 0, r = 0; [...tx].forEach((c) => { if (c === '0') { r++; m = Math.max(m, r); } else r = 0; }); return m; })() : mx;
  $('calc').innerHTML = state.enc === 'man' ? `どのビットにも真ん中に電圧の変化がある → 毎回合わせ直せる<br>変化の回数 ${R.E.length} 回（NRZ の約 2 倍の速さで電圧を変える必要がある）` : `電圧が変わらない時間が一番長いのは ${lv} ビット分<br>時計が ${Math.abs(state.drift)}% ずれると、その間に ${lv} × ${(Math.abs(state.drift) / 100).toFixed(3)} ＝ <b>${(lv * Math.abs(state.drift) / 100).toFixed(2)} ビット分</b>ずれる<br>${lv * Math.abs(state.drift) / 100 >= 0.5 ? '0.5 ビット以上ずれる → 数をまちがえる' : '0.5 ビットより小さい → まだ読める'}`;
  redraw();
}
$('exSel').innerHTML = '<option value="">例…</option>' + EX.map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
$('exSel').addEventListener('change', (e) => { const x = EX.find((r) => r[0] === e.target.value); if (x) { state.bits = x[2]; $('bitsIn').value = x[2]; render(); } });
$('bitsIn').addEventListener('input', (e) => { const v = e.target.value.replace(/[^01]/g, '').slice(0, 40); if (v.length) { state.bits = v; render(); } });
const setEnc = seg('encSeg', (v) => { state.enc = v; render(); });
$('dR').addEventListener('input', (e) => { state.drift = Number(e.target.value); render(); });
$('syncC').addEventListener('change', (e) => { state.sync = e.target.checked; render(); });
new ResizeObserver(redraw).observe(cv);
$('bitsIn').value = state.bits;
render();
window.Steps.init('line-coding', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.ex) { const x = EX.find((r) => r[0] === v.ex); if (x) { state.bits = x[2]; $('bitsIn').value = x[2]; } } if (v.enc) { state.enc = v.enc; setEnc(v.enc); } if (num(v.drift) !== null) state.drift = num(v.drift); if (v.sync) state.sync = v.sync === 'on'; }
  render();
});
