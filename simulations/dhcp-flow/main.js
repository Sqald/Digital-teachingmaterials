'use strict';

/*
 * DHCP でアドレスをもらう（基本情報 ネットワーク）。DORA の 4 回を 1 つずつ進め、リースと枯渇を時間で計算する。必要な数は「来る数 × 貸す時間」で見積もる。
 */
const { $, canvas, range, esc, num } = window.Kit;
const { hideable, redrawer, COLORS } = window.Plot;
const { box, arrow, toIp } = window.Net;
const BASE = (192 * 16777216) + (168 << 16) + (1 << 8) + 100;
const DORA = [
  { n: 'DISCOVER', src: '0.0.0.0', dst: '255.255.255.255', who: 'C', t: '「アドレスを貸してくれるサーバはいますか？」（全員あて）' },
  { n: 'OFFER', src: '192.168.1.1', dst: '255.255.255.255', who: 'S', t: (ip) => `「${ip} はどうですか？」` },
  { n: 'REQUEST', src: '0.0.0.0', dst: '255.255.255.255', who: 'C', t: (ip) => `「${ip} をお願いします」（全員あて：他のサーバにも断りになる）` },
  { n: 'ACK', src: '192.168.1.1', dst: '255.255.255.255', who: 'S', t: (ip) => `「${ip} を貸します。ルータと DNS はこれです」` },
];
const state = { pool: 5, lease: 8, arr: 50, now: 0, list: [], next: 1, doing: null, msg: '' };
const lesson = { answer: 'show' };
const cv = $('cv');
const reset = () => { Object.assign(state, { now: 0, list: [], next: 1, doing: null, lastDone: null, msg: '' }); };
const freeIp = () => { const used = new Set(state.list.map((c) => c.ip)); for (let i = 0; i < state.pool; i++) { const ip = toIp(BASE + i); if (!used.has(ip)) return ip; } return null; };
function stepOne() {
  if (!state.doing) {
    const ip = freeIp();
    state.lastDone = null;
    state.doing = { name: `端末 ${state.next}`, i: 0, ip };
    state.next++;
    state.msg = `${state.doing.name}：${DORA[0].t}`;
    if (!ip) { state.msg = `<span class="pill warn">配れるアドレスがない</span> ${state.doing.name} は DISCOVER を送ったが、OFFER が返らない。つながらない。`; state.doing = null; }
    return;
  }
  const d = state.doing; d.i++;
  const m = DORA[d.i], text = typeof m.t === 'function' ? m.t(d.ip) : m.t;
  state.msg = `${d.name}：${esc(text)}`;
  if (d.i === 3) { state.list.push({ name: d.name, ip: d.ip, until: state.now + state.lease, renew: state.lease / 2, stay: true }); state.lastDone = { ...d }; state.doing = null; }
}
function draw() {
  const { ctx, W, H } = canvas(cv), sx = W * 0.4, sw = W * 0.2; box(ctx, sx, 6, sw, 42, `DHCP サーバ\n192.168.1.1`, { fill: '#fbd7c3', stroke: '#e2703a', size: 11 });
  const cap = Math.max(state.pool, 5), cell = Math.min(46, (W - 16) / cap), x0 = (W - cell * cap) / 2, y = H - 48;
  for (let i = 0; i < cap; i++) { const on = i < state.pool, ip = toIp(BASE + i), c = state.list.find((u) => u.ip === ip); box(ctx, x0 + i * cell + 2, y, cell - 4, 40, c ? `${c.name.replace('端末 ', '#')}\n.${100 + i}` : on ? `\n.${100 + i}` : '', { fill: c ? '#d5efe2' : on ? '#fff' : '#f4f5f7', stroke: on ? '#23885b' : '#d3dae1', size: 10, r: 4 }); }
  const d = state.doing || state.lastDone; ctx.font = '11px sans-serif'; ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(`配れるアドレス（残り ${state.pool - state.list.length} 個）`, W / 2, y - 3);
  if (d) { const m = DORA[d.i]; const nx = W / 2, ny = y - 18; if (m.who === 'C') arrow(ctx, nx - 40, ny, W / 2 - 10, 50, { color: COLORS.main, width: 2.4, label: m.n }); else arrow(ctx, W / 2 + 10, 50, nx + 40, ny, { color: COLORS.warm, width: 2.4, label: m.n }); }
}
const redraw = redrawer(draw);
function update() {
  const hide = lesson.answer !== 'show';
  $('msg').innerHTML = state.msg || '「やりとりを 1 つ進める」を押そう。つないだばかりの端末は、だれに何を送る？';
  $('tb').innerHTML = `<tr><th>端末</th><th>アドレス</th><th class="num">残り時間</th></tr>${state.list.map((c) => `<tr><td>${c.name}</td><td class="mono">${c.ip}</td><td class="num">${(c.until - state.now).toFixed(0)} 時間</td></tr>`).join('') || '<tr><td colspan="3" class="note">まだだれも借りていない</td></tr>'}`;
  const d = state.doing || state.lastDone; const m = d ? DORA[d.i] : null;
  $('pk').innerHTML = m ? `<tr><th colspan="2">${m.n}</th></tr><tr><td>送信元</td><td class="mono">${m.src}</td></tr><tr><td>あて先</td><td class="mono">${m.dst}</td></tr><tr><td>提案のアドレス</td><td class="mono">${d.i === 0 ? '—' : d.ip}</td></tr>` : '<tr><td class="note">まだ送っていない</td></tr>';
  $('poolR').value = state.pool; $('poolV').textContent = `${state.pool} 個`; $('leaseR').value = state.lease; $('leaseV').textContent = `${state.lease} 時間`; $('arrR').value = state.arr; $('arrV').textContent = `${state.arr} 台`;
  const need = state.arr * state.lease; hideable($('calc'), `必要な数 ≒ 来る数 × 貸す時間<br>＝ ${state.arr} × ${state.lease} ＝ <b>${need.toLocaleString()} 個</b><br>/24 のネットワーク（254 個）なら ${need > 254 ? `<span class="pill warn">足りない</span>。貸す時間は ${(254 / state.arr).toFixed(1)} 時間以下に。` : '足りる。'}`, hide);
  $('leaveBtn').disabled = !state.list.length;
  redraw();
}
$('stepBtn').addEventListener('click', () => { stepOne(); update(); });
$('joinBtn').addEventListener('click', () => { if (state.doing) { while (state.doing) stepOne(); } else { stepOne(); while (state.doing) stepOne(); } update(); });
$('leaveBtn').addEventListener('click', () => { const c = state.list.find((u) => u.stay); if (!c) return; c.stay = false; state.msg = `${c.name} が帰った。でもサーバは知らないので、貸す時間が切れるまでアドレスは戻らない（残り ${(c.until - state.now).toFixed(0)} 時間）。`; update(); });
$('timeBtn').addEventListener('click', () => { state.now++; const before = state.list.length, ren = []; state.list.forEach((c) => { if (c.stay && c.until - state.now <= state.lease / 2) { c.until = state.now + state.lease; ren.push(c.name); } }); state.list = state.list.filter((c) => c.until > state.now); const back = before - state.list.length; state.msg = `${state.now} 時間後。${ren.length ? `${ren.join('・')} は半分の時間がたったので延長した。` : ''}${back ? `${back} 個のアドレスが戻った。` : ''}`; update(); });
$('resetBtn').addEventListener('click', () => { reset(); update(); });
range('poolR', (v) => { state.pool = Math.round(v); reset(); update(); });
range('leaseR', (v) => { state.lease = Math.round(v); update(); });
range('arrR', (v) => { state.arr = Math.round(v); update(); });
new ResizeObserver(redraw).observe(cv);
update();
window.Steps.init('dhcp-flow', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { reset(); if (num(v.pool) !== null) state.pool = Math.max(1, Math.round(num(v.pool))); if (num(v.lease) !== null) state.lease = Math.max(1, Math.round(num(v.lease))); if (num(v.arr) !== null) state.arr = Math.max(1, Math.round(num(v.arr))); const k = num(v.join); if (k) for (let i = 0; i < k; i++) { stepOne(); while (state.doing) stepOne(); } }
  update();
});
