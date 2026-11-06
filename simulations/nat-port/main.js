'use strict';

/*
 * 家のルータと NAT（基本情報 ネットワーク）。送信で変換表ができ、応答が戻り、外からの通信は表がないと捨てられる。NAT と NAPT を切りかえる。
 * アドレスは説明用の範囲（192.168.1.0/24・203.0.113.0/24・198.51.100.0/24）を使う。
 */
const { $, canvas, seg, range, loop, num } = window.Kit;
const { hideable, redrawer, COLORS } = window.Plot;
const { box, arrow } = window.Net;
const GLOBAL = '203.0.113.5', WEB = '198.51.100.20', PORTMAX = 65535 - 1024 + 1;
const H = { A: { ip: '192.168.1.2', name: 'A', y: 0.16, port: 50001 }, B: { ip: '192.168.1.3', name: 'B', y: 0.5, port: 50001 }, C: { ip: '192.168.1.4', name: 'ゲーム機', y: 0.84, port: 50001 } };
const state = { mode: 'napt', fw: false, table: [], next: 40000, pk: null, msg: '', anim: null, n: 5, c: 10 };
const lesson = { answer: 'show' };
const cv = $('cv');
function draw() {
  const { ctx, W, H: HH } = canvas(cv), hx = W * 0.03, hw = Math.min(W * 0.2, 130), rx = W * 0.42, rw = W * 0.16, sx = W * 0.8, sw = W * 0.17, bh = 44, ry = HH * 0.5 - 34;
  ctx.fillStyle = '#f6f9fc'; ctx.fillRect(0, 0, W * 0.5, HH); ctx.fillStyle = '#fbf7f2'; ctx.fillRect(W * 0.5, 0, W * 0.5, HH);
  ctx.fillStyle = '#5b6672'; ctx.font = '12px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText('家の中（プライベート）', 6, 4); ctx.textAlign = 'right'; ctx.fillText('インターネット（グローバル）', W - 6, 4);
  Object.values(H).forEach((h) => { const y = h.y * HH; ctx.strokeStyle = '#9aa5b1'; ctx.beginPath(); ctx.moveTo(hx + hw, y); ctx.lineTo(rx, HH * 0.5); ctx.stroke(); box(ctx, hx, y - bh / 2, hw, bh, `${h.name}\n${h.ip}`, { size: 11 }); });
  ctx.strokeStyle = '#9aa5b1'; ctx.beginPath(); ctx.moveTo(rx + rw, HH * 0.5); ctx.lineTo(sx, HH * 0.5); ctx.stroke();
  box(ctx, rx, ry, rw, 68, `ルータ\n${GLOBAL}`, { fill: '#fbd7c3', stroke: '#e2703a', size: 11 });
  box(ctx, sx, HH * 0.5 - 26, sw, 52, `Web\n${WEB}`, { fill: '#d5efe2', stroke: '#23885b', size: 11 });
  const a = state.anim;
  if (a) { const P = (t) => { const s = t * (a.path.length - 1), i = Math.min(a.path.length - 2, Math.floor(s)), f = s - i, [x1, y1] = a.path[i], [x2, y2] = a.path[i + 1]; return [x1 + (x2 - x1) * f, y1 + (y2 - y1) * f]; }, [px, py] = P(Math.min(1, a.t)); const gx = (u, v) => [u * W, v * HH]; const [cx, cy] = gx(px, py); ctx.fillStyle = a.drop && a.t >= 1 ? COLORS.red : COLORS.warm; ctx.beginPath(); ctx.arc(cx, cy, 8, 0, 7); ctx.fill(); if (a.drop && a.t >= 1) { ctx.fillStyle = COLORS.red; ctx.font = '700 15px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText('✕ 捨てる', cx, cy - 10); } }
}
const redraw = redrawer(draw);
const anim = loop((dt) => { const a = state.anim; if (!a) return false; a.t += dt * 0.0011; redraw(); if (a.t >= (a.drop ? 1.25 : 1)) { const done = a.done; state.anim = null; redraw(); if (done) done(); return false; } return true; });
function play(path, drop, done) { state.anim = { path, t: 0, drop, done }; anim.stop(); anim.start(); }
const hostP = (k) => [0.13, H[k].y], R = [0.5, 0.5], S = [0.88, 0.5];
function send(k) {
  const h = H[k]; let row = state.table.find((r) => r.host === k);
  if (state.mode === 'nat' && !row && state.table.length >= 1) { state.pk = { title: `${h.name} → Web`, before: `${h.ip}:${h.port}`, after: '（変換できない）', dst: `${WEB}:443` }; state.msg = `<span class="pill warn">送れない</span> NAT はアドレスだけを 1 対 1 で変換する。グローバルアドレスは 1 つしかなく、もう ${H[state.table[0].host].name} が使っている。`; update(); play([hostP(k), R], true); return; }
  if (!row) { row = { host: k, inner: `${h.ip}:${h.port}`, outer: state.mode === 'napt' ? state.next++ : h.port }; state.table.push(row); }
  state.pk = { title: `${h.name} → Web`, before: `${h.ip}:${h.port}`, after: `${GLOBAL}:${row.outer}`, dst: `${WEB}:443` };
  state.msg = `ルータが送信元を書きかえ、表に「${row.inner} ⇔ ${GLOBAL}:${row.outer}」を覚えた。`; update();
  play([hostP(k), R, S], false, () => { state.pk = { title: 'Web → ルータ（返事）', before: `${WEB}:443`, after: `あて先 ${GLOBAL}:${row.outer} → ${row.inner}`, dst: `${row.inner}` }; state.msg = `返事のあて先は ${GLOBAL}:${row.outer}。表を見て ${h.name}（${row.inner}）へ戻した。`; update(); play([S, R, hostP(k)], false); });
}
function inbound(port, label) {
  if (state.fw && port === 8080) { state.pk = { title: label, before: `外の人 → ${GLOBAL}:8080`, after: `あて先 ${H.C.ip}:8080`, dst: `${H.C.ip}:8080` }; state.msg = '<span class="pill ok">届いた</span> ポート開放の設定があるので、8080 番はゲーム機へ転送される。そのぶん外から入れる入口が増える。'; update(); play([[0.98, 0.1], R, hostP('C')], false); return; }
  state.pk = { title: label, before: `外の人 → ${GLOBAL}:${port}`, after: '（表にない）', dst: `${GLOBAL}:${port}` };
  state.msg = `<span class="pill warn">届かない</span> ${GLOBAL}:${port} は表にないので、だれに渡せばよいかわからず捨てられた。`; update(); play([[0.98, 0.1], R], true);
}
function update() {
  $('msg').innerHTML = state.msg || 'ボタンを押して、パケットを送ってみよう。';
  const hide = lesson.answer !== 'show';
  $('tb').innerHTML = `<tr><th>家の中の（アドレス：ポート）</th><th>外から見える（アドレス：ポート）</th></tr>${state.table.map((r) => `<tr><td class="mono">${r.inner}</td><td class="mono">${hide ? '？' : `${GLOBAL}:${r.outer}`}</td></tr>`).join('') || '<tr><td colspan="2" class="note">変換表はまだ空っぽ</td></tr>'}${state.fw ? `<tr class="on"><td class="mono">${H.C.ip}:8080（固定）</td><td class="mono">${GLOBAL}:8080</td></tr>` : ''}`;
  const p = state.pk; $('pk').innerHTML = p ? `<tr><th colspan="2">${p.title}</th></tr><tr><td>ルータの前</td><td class="mono">${p.before}</td></tr><tr><td>ルータの後</td><td class="mono">${hide ? '？' : p.after}</td></tr><tr><td>あて先</td><td class="mono">${p.dst}</td></tr>` : '<tr><td class="note">まだ送っていない</td></tr>';
  $('modeSeg').querySelectorAll('button').forEach((b) => { b.disabled = !!lesson.modeLock && b.dataset.v !== state.mode; });
  $('nR').value = state.n; $('nV').textContent = `${state.n} 台`; $('cR').value = state.c; $('cV').textContent = `${state.c} 本`;
  const use = state.n * state.c, r = (use / PORTMAX) * 100;
  hideable($('calc'), `必要なポート ＝ ${state.n} × ${state.c} ＝ <b>${use.toLocaleString()}</b> 個<br>使えるポートは約 ${PORTMAX.toLocaleString()} 個（1024〜65535）<br>使う割合 ＝ ${use.toLocaleString()} ÷ ${PORTMAX.toLocaleString()} ＝ ${r.toFixed(1)}%${use > PORTMAX ? '<br><span class="pill warn">足りない</span>（グローバルアドレスを増やす。これが IPv6 が必要な理由の 1 つ）' : ''}`, hide);
  redraw();
}
function clearAll() { state.table = []; state.pk = null; state.msg = ''; state.next = 40000; state.anim = null; anim.stop(); }
const setMode = seg('modeSeg', (v) => { state.mode = v; clearAll(); update(); });
document.querySelectorAll('[data-send]').forEach((b) => b.addEventListener('click', () => send(b.dataset.send)));
$('attackBtn').addEventListener('click', () => inbound(50001, '外の人 → A のつもり'));
$('fwBtn').addEventListener('click', () => inbound(8080, '外の人 → 8080 番'));
$('ageBtn').addEventListener('click', () => { state.table = []; state.msg = 'しばらく通信がないと、変換表の行は消える。消えると返事も戻らなくなる。'; update(); });
$('fwChk').addEventListener('change', (e) => { state.fw = e.target.checked; update(); });
range('nR', (v) => { state.n = Math.max(1, Math.round(v)); update(); });
range('cR', (v) => { state.c = Math.max(1, Math.round(v)); update(); });
new ResizeObserver(redraw).observe(cv);
update();
window.Steps.init('nat-port', (v, { entered }) => {
  lesson.answer = v.answer; lesson.modeLock = v.modeLock;
  if (entered) { clearAll(); if (v.mode) { state.mode = v.mode; setMode(v.mode); } if (v.fw) { state.fw = v.fw === 'on'; $('fwChk').checked = state.fw; } }
  update();
});
