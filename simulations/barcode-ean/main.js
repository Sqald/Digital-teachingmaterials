'use strict';

/*
 * バーコードを描いて読む（身近な技術）。EAN-13 の符号表で本当にしまを作り、レーザーの線の高さの光の強さ（汚れを含む）を 1 列に取り出して、しきい値・ランレングス・符号表で読み直す。
 */
const { $, canvas, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
const Rc = L.map((s) => [...s].map((b) => (b === '1' ? '0' : '1')).join(''));
const PAR = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLG', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
const state = { num: '490123456789', y: 0.5, rev: false, stains: [] };
const lesson = { answer: 'show' };
const cv = $('cv');
const check = (d12) => { let s = 0; [...d12].forEach((c, i) => { s += Number(c) * (i % 2 ? 3 : 1); }); return { s, c: (10 - (s % 10)) % 10 }; };
function encode(d13) {
  const f = Number(d13[0]), par = PAR[f];
  let m = '101'; for (let i = 0; i < 6; i++) m += (par[i] === 'L' ? L : G)[Number(d13[1 + i])];
  m += '01010'; for (let i = 0; i < 6; i++) m += Rc[Number(d13[7 + i])]; m += '101';
  return m;
}
// 95 モジュールのビット列を読む（読めなければ null）
function decodeBits(m) {
  if (m.length !== 95 || m.slice(0, 3) !== '101' || m.slice(45, 50) !== '01010' || m.slice(92) !== '101') return null;
  let par = '', d = '';
  for (let i = 0; i < 6; i++) { const s = m.slice(3 + 7 * i, 10 + 7 * i), a = L.indexOf(s), b = G.indexOf(s); if (a >= 0) { par += 'L'; d += a; } else if (b >= 0) { par += 'G'; d += b; } else return null; }
  for (let i = 0; i < 6; i++) { const s = m.slice(50 + 7 * i, 57 + 7 * i), a = Rc.indexOf(s); if (a < 0) return null; d += a; }
  const f = PAR.indexOf(par); if (f < 0) return null;
  return String(f) + d;
}
const MOD = 4, QUIET = 11, PX = (95 + 2 * QUIET) * MOD;
// レーザーの高さ y（0〜1）での明るさ（1＝白、0＝黒）
function scanRow(mods, y) {
  const row = new Float32Array(PX);
  for (let x = 0; x < PX; x++) { const k = Math.floor(x / MOD) - QUIET; row[x] = k >= 0 && k < 95 && mods[k] === '1' ? 0 : 1; }
  for (const s of state.stains) for (let x = 0; x < PX; x++) { const dx = (x / PX - s.x) * (PX / 300), dy = (y - s.y) * 0.9; if (dx * dx + dy * dy < s.r * s.r) row[x] = s.dark ? 0.1 : 0.9; }
  return row;
}
function readRow(row, rev) {
  const r = rev ? Array.from(row).reverse() : Array.from(row), bit = r.map((v) => (v < 0.5 ? 1 : 0));
  const first = bit.indexOf(1), last = bit.lastIndexOf(1);
  if (first < 0) return { err: 'しまが見つからない' };
  const unit = (last - first + 1) / 95; let m = '', i = first;
  while (i <= last) { let j = i; while (j <= last && bit[j] === bit[i]) j++; const n = Math.max(1, Math.round((j - i) / unit)); m += String(bit[i]).repeat(n); i = j; }
  let d = decodeBits(m), turned = false;
  if (!d) { const rm = [...m].reverse().join(''); d = decodeBits(rm); turned = !!d; }
  return d ? { d, turned, m } : { err: m.length === 95 ? '符号表にないしまがある' : `しまの数が合わない（${m.length} モジュール分）`, m };
}
let view = null, drag = false;
function draw() {
  const { ctx, W, H } = canvas(cv), full = state.num + check(state.num).c, mods = encode(full);
  const top = 10, bh = H * 0.56, s = Math.min((W - 20) / PX, 3), x0 = (W - PX * s) / 2; view = { top, bh };
  ctx.fillStyle = '#fff'; ctx.fillRect(x0, top - 4, PX * s, bh + 22);
  for (let k = 0; k < 95; k++) if (mods[k] === '1') { const guard = k < 3 || (k >= 45 && k < 50) || k >= 92; ctx.fillStyle = '#1f2933'; ctx.fillRect(x0 + (QUIET + k) * MOD * s, top, MOD * s + 0.3, bh + (guard ? 10 : 0)); }
  ctx.fillStyle = COLORS.ink; ctx.font = `${Math.max(10, 7 * MOD * s * 0.55)}px ui-monospace, monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.fillText(full[0], x0 + (QUIET - 4) * MOD * s, top + bh + 2);
  for (let i = 0; i < 6; i++) ctx.fillText(full[1 + i], x0 + (QUIET + 3 + 7 * i + 3.5) * MOD * s, top + bh + 2);
  for (let i = 0; i < 6; i++) ctx.fillText(full[7 + i], x0 + (QUIET + 50 + 7 * i + 3.5) * MOD * s, top + bh + 2);
  state.stains.forEach((st) => { ctx.fillStyle = st.dark ? 'rgba(80,60,40,0.85)' : 'rgba(250,250,250,0.95)'; ctx.beginPath(); ctx.ellipse(x0 + st.x * PX * s, top + st.y * bh, (st.r * 300 / PX) * PX * s, (st.r / 0.9) * bh, 0, 0, 7); ctx.fill(); });
  const ly = top + state.y * bh; ctx.strokeStyle = '#e8302a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0 - 6, ly); ctx.lineTo(x0 + PX * s + 6, ly); ctx.stroke(); ctx.lineWidth = 1;
  // 光の強さ
  const row = scanRow(mods, state.y), gy = top + bh + 48, gh = H - gy - 6;
  ctx.fillStyle = '#5b6672'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('レーザーがはね返ってきた光の強さ（黒いしまは光を吸う）', x0, gy - 14);
  ctx.strokeStyle = COLORS.main; ctx.beginPath(); for (let x = 0; x < PX; x++) { const px = x0 + x * s, py = gy + (1 - row[x]) * gh; if (x) ctx.lineTo(px, py); else ctx.moveTo(px, py); } ctx.stroke();
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', ck = check(state.num), full = state.num + ck.c, mods = encode(full);
  $('full').textContent = `→ ${full.slice(0, 1)} ${full.slice(1, 7)} ${full.slice(7)}`;
  $('yR').value = state.y; $('yV').textContent = state.y.toFixed(2); $('revC').checked = state.rev;
  const r = readRow(scanRow(mods, state.y), state.rev);
  let okChk = false;
  if (r.d) okChk = check(r.d.slice(0, 12)).c === Number(r.d[12]);
  $('sRead').textContent = hide ? '？' : r.d || '読めない';
  $('sChk').textContent = hide ? '？' : r.d ? (okChk ? '合う' : '合わない') : '—';
  $('sChk').className = `v ${hide ? '' : r.d && okChk ? 'good' : 'bad'}`;
  $('msg').innerHTML = hide ? '読めるかどうか予想してから開こう。' : r.d ? `${okChk ? '<span class="pill ok">ピッ</span> ' : '<span class="pill warn">ブブー</span> チェックディジットが合わないので、もう一度読む。'}${r.turned ? '逆向きに読んだが、左右のしまの表し方のちがいで向きがわかったので直して読んだ。' : ''}${r.d !== full && okChk ? '（ちがう数字なのにチェックが合ってしまった！）' : ''}` : `<span class="pill warn">読めない</span> ${r.err}。レーザーの高さを変えてみよう。`;
  const d = state.num;
  $('calc').innerHTML = `奇数番目のけた：${[...d].filter((_, i) => i % 2 === 0).join(' ＋ ')} ＝ ${[...d].filter((_, i) => i % 2 === 0).reduce((a, c) => a + Number(c), 0)}<br>偶数番目のけた × 3：(${[...d].filter((_, i) => i % 2 === 1).join(' ＋ ')}) × 3 ＝ ${[...d].filter((_, i) => i % 2 === 1).reduce((a, c) => a + Number(c), 0) * 3}<br>合計 ${ck.s} → 10 の倍数になるように足す数 ＝ <b>${ck.c}</b>`;
  const par = PAR[Number(full[0])];
  $('tb').innerHTML = `<tr><th>けた</th><th>数字</th><th>表し方</th><th>しま（1＝黒）</th></tr>${[...full].slice(1).map((c, i) => { const kind = i < 6 ? par[i] : 'R', bits = (kind === 'L' ? L : kind === 'G' ? G : Rc)[Number(c)]; return `<tr><td>${i + 2}</td><td>${c}</td><td>${kind === 'L' ? '左・奇数' : kind === 'G' ? '左・偶数' : '右'}</td><td class="mono">${bits}</td></tr>`; }).join('')}<tr><td>1</td><td>${full[0]}</td><td colspan="2">左 6 けたの「奇数・偶数」の並び ${par.replace(/L/g, '奇').replace(/G/g, '偶')} で表す</td></tr>`;
  redraw();
}
$('numIn').addEventListener('input', (e) => { const v = e.target.value.replace(/\D/g, '').slice(0, 12); if (v.length === 12) { state.num = v; render(); } else $('full').textContent = `あと ${12 - v.length} けた`; });
let R = rng(5);
$('stainBtn').addEventListener('click', () => { state.stains.push({ x: 0.2 + R() * 0.6, y: state.y + (R() - 0.5) * 0.1, r: 0.05 + R() * 0.05, dark: R() < 0.6 }); render(); });
$('cleanBtn').addEventListener('click', () => { state.stains = []; render(); });
$('revC').addEventListener('change', (e) => { state.rev = e.target.checked; render(); });
$('yR').addEventListener('input', (e) => { state.y = Number(e.target.value); render(); });
const toY = (e) => { const r = cv.getBoundingClientRect(); return Math.max(0.05, Math.min(0.95, (e.clientY - r.top - view.top) / view.bh)); };
cv.addEventListener('pointerdown', (e) => { if (!view) return; drag = true; cv.setPointerCapture?.(e.pointerId); state.y = toY(e); render(); });
cv.addEventListener('pointermove', (e) => { if (drag) { state.y = toY(e); render(); } });
['pointerup', 'pointercancel'].forEach((t) => cv.addEventListener(t, () => { drag = false; }));
cv.style.touchAction = 'none';
new ResizeObserver(redraw).observe(cv);
$('numIn').value = state.num;
render();
window.Steps.init('barcode-ean', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (v.num && /^\d{12}$/.test(v.num)) { state.num = v.num; $('numIn').value = v.num; }
    if (v.stain === 'center') state.stains = [{ x: 0.5, y: 0.5, r: 0.07, dark: true }];
    if (v.stain === 'none') state.stains = [];
    if (num(v.y) !== null) state.y = Math.max(0.05, Math.min(0.95, num(v.y)));
    if (v.rev) state.rev = v.rev === 'on';
  }
  render();
});
