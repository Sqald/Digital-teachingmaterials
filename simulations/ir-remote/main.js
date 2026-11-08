'use strict';

/*
 * リモコンの赤外線信号（通信）。NEC フォーマット（リーダー 9 ms＋4.5 ms、0＝0.5625＋0.5625 ms、1＝0.5625＋1.6875 ms、LSB から 32 ビット）の信号を本当に組み立て、雑音でビットを反転させ、受け手が反転値で確かめる。あて先・命令の番号は教材用の架空の値。
 */
const { $, canvas, seg, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const TV = 0x20;
const BTN = [['電源', 0x08, 'pw'], ['消音', 0x09], ['入力', 0x0b], ['1', 0x11], ['2', 0x12], ['3', 0x13], ['音量＋', 0x02], ['', null], ['ch＋', 0x05], ['音量−', 0x03], ['', null], ['ch−', 0x06]];
const CMD = { 0x08: '電源', 0x09: '消音', 0x0b: '入力の切りかえ', 0x11: 'チャンネル 1', 0x12: 'チャンネル 2', 0x13: 'チャンネル 3', 0x02: '音量を上げる', 0x03: '音量を下げる', 0x05: 'チャンネルを上げる', 0x06: 'チャンネルを下げる' };
const state = { maker: TV, err: 0, addr: TV, cmd: 0x08, sent: null, recv: null, flips: [], tv: { on: false, ch: 1, vol: 10, mute: false, input: 'テレビ' }, n: 0 };
const lesson = { answer: 'show' };
const cv = $('cv');
const bitsOf = (b) => Array.from({ length: 8 }, (_, i) => (b >> i) & 1);
const frame = (a, c) => [a, a ^ 255, c, c ^ 255];
function send(a, c) {
  state.addr = a; state.cmd = c; state.n++;
  const bytes = frame(a, c), R = rng(100 + state.n), bits = bytes.flatMap(bitsOf), flips = [];
  const recvBits = bits.map((b, i) => { if (R() < state.err / 100) { flips.push(i); return 1 - b; } return b; });
  const recv = [0, 1, 2, 3].map((k) => recvBits.slice(k * 8, k * 8 + 8).reduce((s, b, i) => s | (b << i), 0));
  state.sent = { bytes, bits }; state.recv = { bytes: recv, bits: recvBits }; state.flips = flips;
  // テレビの判断
  const okA = (recv[0] ^ recv[1]) === 255, okC = (recv[2] ^ recv[3]) === 255;
  let res;
  if (!okA || !okC) res = { kind: 'bad', text: '反転した値と合わない → まちがいがあるので<b>無視した</b>' };
  else if (recv[0] !== TV) res = { kind: 'other', text: `あて先 ${recv[0]} は自分（${TV}）ではない → <b>無視した</b>` };
  else if (!CMD[recv[2]]) res = { kind: 'unk', text: `命令 ${recv[2]} は知らない命令 → 何もしない` };
  else { res = { kind: 'ok', text: `自分あての「${CMD[recv[2]]}」→ <b>実行した</b>` }; act(recv[2]); }
  state.res = res;
  const ir = $('rc').querySelector('.ir'); ir.classList.add('on'); setTimeout(() => ir.classList.remove('on'), 160);
  render();
}
function act(c) {
  const t = state.tv;
  if (c === 0x08) { t.on = !t.on; return; }
  if (!t.on) return;
  if (c === 0x09) t.mute = !t.mute; if (c === 0x02) { t.vol = Math.min(30, t.vol + 1); t.mute = false; } if (c === 0x03) t.vol = Math.max(0, t.vol - 1);
  if (c >= 0x11 && c <= 0x13) t.ch = c - 0x10; if (c === 0x05) t.ch = (t.ch % 12) + 1; if (c === 0x06) t.ch = ((t.ch + 10) % 12) + 1;
  if (c === 0x0b) t.input = t.input === 'テレビ' ? 'ゲーム機' : 'テレビ';
}
// 光っている時間の並び [光る?, ミリ秒]
function pulses(bits) { const p = [[1, 9], [0, 4.5]]; bits.forEach((b) => { p.push([1, 0.5625], [0, b ? 1.6875 : 0.5625]); }); p.push([1, 0.5625]); return p; }
function draw() {
  const { ctx, W, H } = canvas(cv); if (!state.sent) { ctx.fillStyle = COLORS.ink; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('リモコンのボタンを押すと、光の点滅がここに出る', W / 2, H / 2); return; }
  const P = pulses(state.sent.bits), tot = P.reduce((a, p) => a + p[1], 0), x0 = 8, x1 = W - 8, X = (t) => x0 + (t / tot) * (x1 - x0), y = H * 0.18, h = H * 0.3;
  let t = 0, bi = -1;
  ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  P.forEach(([on, d], k) => { if (on) { ctx.fillStyle = k === 0 ? '#8e44ad' : '#c0392b'; ctx.fillRect(X(t), y, Math.max(1, X(t + d) - X(t)), h); } else if (k > 1 && k < P.length - 1) { bi++; const flip = state.flips.includes(bi); ctx.fillStyle = flip ? '#c0392b' : COLORS.ink; if (W > 500 || bi % 2 === 0) ctx.fillText(String(state.recv.bits[bi]), X(t + d / 2), y + h + 3); } t += d; });
  ctx.strokeStyle = '#c4ccd4'; ctx.beginPath(); ctx.moveTo(x0, y + h); ctx.lineTo(x1, y + h); ctx.stroke();
  ctx.fillStyle = COLORS.ink; ctx.textAlign = 'left'; ctx.font = '11px sans-serif'; ctx.fillText(`全部で ${tot.toFixed(2)} ミリ秒`, x0, 2);
  [[0, 'あて先'], [8, 'あて先の反転'], [16, '命令'], [24, '命令の反転']].forEach(([b, n]) => { const tt = 13.5 + state.sent.bits.slice(0, b).reduce((a, x) => a + (x ? 2.25 : 1.125), 0); ctx.fillStyle = '#5b6672'; ctx.fillText(n, X(tt), y + h + 18); ctx.strokeStyle = '#9aa5b1'; ctx.beginPath(); ctx.moveTo(X(tt), y - 4); ctx.lineTo(X(tt), y + h + 16); ctx.stroke(); });
  // 拡大：光っている間も 38 kHz で点滅している
  const zy = H * 0.82, zh = H * 0.12, zx0 = x0, zw = Math.min(260, W * 0.45);
  ctx.fillStyle = '#5b6672'; ctx.fillText('拡大（はじめの 0.5 ミリ秒）：光っている間も 1 秒に 3 万 8 千回点滅', zx0, zy - 16);
  ctx.fillStyle = '#8e44ad'; const per = 1 / 38; for (let k = 0; k * per < 0.5; k++) ctx.fillRect(zx0 + (k * per / 0.5) * zw, zy, (per / 3 / 0.5) * zw, zh);
}
const redraw = redrawer(draw);
const hx = (b) => b.toString(16).toUpperCase().padStart(2, '0');
function render() {
  const hide = lesson.answer !== 'show', t = state.tv;
  $('tv').className = `tv ${t.on ? '' : 'off'}`;
  $('tv').innerHTML = t.on ? `<div class="note" style="color:#9aa5b1">${t.input}</div><div class="ch">${t.input === 'テレビ' ? `${t.ch} ch` : '🎮'}</div><div>${t.mute ? '🔇 消音' : `🔊 ${t.vol}`}</div><div class="vol"><span style="width:${t.mute ? 0 : (t.vol / 30) * 100}%"></span></div>` : '（電源が切れている）';
  $('errR').value = state.err; $('errV').textContent = `${state.err}%`;
  $('aR').value = state.addr; $('aV').textContent = state.addr; $('cR').value = state.cmd; $('cV').textContent = state.cmd;
  if (!state.sent) { $('bits').innerHTML = ''; $('judge').textContent = 'リモコンのボタンを押そう。'; $('calc').textContent = ''; redraw(); return; }
  const names = ['あて先', 'あて先の反転', '命令', '命令の反転'];
  $('bits').innerHTML = state.recv.bytes.map((b, k) => `<div class="byte"><div class="note">${names[k]}</div><div class="b">${state.recv.bits.slice(k * 8, k * 8 + 8).map((x, i) => (state.flips.includes(k * 8 + i) ? `<span class="flip">${x}</span>` : x)).join('')}</div><div class="h">${hide ? '？' : `${b}（${hx(b)}）`}</div></div>`).join('');
  $('judge').innerHTML = hide ? 'テレビはどうする？ 予想してから開こう。' : `${state.flips.length ? `<span class="pill warn">${state.flips.length} ビットまちがえた</span> ` : ''}${state.res.text}`;
  const ones = state.sent.bits.filter((b) => b).length, zeros = 32 - ones, total = 9 + 4.5 + ones * 2.25 + zeros * 1.125 + 0.5625;
  $('calc').innerHTML = hide ? '' : `確かめ：${state.recv.bytes[0]} と ${state.recv.bytes[1]} → 足すと ${state.recv.bytes[0] + state.recv.bytes[1]}（255 なら正しい）<br>　　　　${state.recv.bytes[2]} と ${state.recv.bytes[3]} → 足すと ${state.recv.bytes[2] + state.recv.bytes[3]}<br>時間 ＝ 9 ＋ 4.5 ＋ 1 の数 ${ones} × 2.25 ＋ 0 の数 ${zeros} × 1.125 ＋ 0.5625<br>　　 ＝ <b>${total.toFixed(4)} ミリ秒</b>`;
  redraw();
}
$('rc').innerHTML = '<div class="ir"></div>' + BTN.map(([n, c, k], i) => (c === null ? '<span></span>' : `<button data-c="${c}" class="${k || ''}" aria-label="${n}">${n}</button>`)).join('');
$('rc').addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b) send(state.maker, Number(b.dataset.c)); });
const setMaker = seg('makerSeg', (v) => { state.maker = Number(v); });
$('errR').addEventListener('input', (e) => { state.err = Number(e.target.value); render(); });
$('aR').addEventListener('input', (e) => { state.addr = Math.round(Number(e.target.value)); render(); });
$('cR').addEventListener('input', (e) => { state.cmd = Math.round(Number(e.target.value)); render(); });
$('sendBtn').addEventListener('click', () => send(state.addr, state.cmd));
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('ir-remote', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (num(v.err) !== null) state.err = num(v.err);
    if (v.maker) { state.maker = Number(v.maker); setMaker(v.maker); }
    if (v.tvOn === 'on') state.tv.on = true; if (v.tvOn === 'off') state.tv.on = false;
  }
  render();
});
