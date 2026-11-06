'use strict';

/*
 * ARP（基本情報 ネットワーク）。マスクとの AND で同じネットワークか判定し、ARP の問い合わせと応答を 1 手ずつ進める。MAC は説明用の番号。
 */
const { $, canvas, range, esc, num } = window.Kit;
const { hideable, redrawer, COLORS } = window.Plot;
const { toInt, toIp, mask, net, bits, box, arrow } = window.Net;
const HOSTS = { A: { n: 'PC-A', ip: '192.168.1.10', mac: 'AA:AA:00:00:00:0A', x: 0.14, y: 0.74 }, B: { n: 'PC-B', ip: '192.168.1.20', mac: 'BB:BB:00:00:00:0B', x: 0.38, y: 0.74 }, C: { n: 'PC-C', ip: '192.168.1.30', mac: 'CC:CC:00:00:00:0C', x: 0.62, y: 0.74 }, R: { n: 'ルータ', ip: '192.168.1.1', mac: 'DD:DD:00:00:00:01', x: 0.86, y: 0.74 } };
const GW = HOSTS.R.ip;
const state = { src: 'A', dst: '192.168.1.20', p: 24, arp: { A: {}, B: {}, C: {} }, stage: 0, log: [], plan: null, frame: null, bc: 0, show: null };
const lesson = { answer: 'show' };
const cv = $('cv');
function plan() {
  const s = HOSTS[state.src], d = toInt(state.dst), src = toInt(s.ip);
  if (d === null) return null;
  const same = net(src, state.p) === net(d, state.p), target = same ? state.dst : GW, owner = Object.values(HOSTS).find((h) => h.ip === target) || null;
  return { same, target, owner, cached: state.arp[state.src][target] };
}
const say = (t) => state.log.unshift(t);
function next() {
  const P = plan(), s = HOSTS[state.src];
  if (!P) { say('あて先の IP アドレスの書き方がちがいます。'); update(); return; }
  if (state.stage === 0) { state.plan = P; say(P.same ? `① マスクで比べる → 同じネットワーク。${state.dst} に直接送る。` : `① マスクで比べる → ちがうネットワーク。ルータ（${GW}）に送ってもらう。`); state.stage = 1; }
  else if (state.stage === 1) {
    if (state.arp[state.src][P.target]) { say(`② ARP の表に ${P.target} がある → もう聞かなくてよい。`); state.stage = 3; }
    else { state.bc++; state.show = { type: 'bc' }; say(`② 表にないので、全員に聞く：「${P.target} の人、MAC アドレスを教えて！」（あて先 FF:FF:FF:FF:FF:FF）`); state.stage = 2; }
  } else if (state.stage === 2) {
    if (P.owner && P.owner !== s) { state.arp[state.src][P.target] = P.owner.mac; state.show = { type: 'reply', from: P.owner }; say(`③ ${P.owner.n} だけが答える：「${P.owner.mac} です」。表に書いておく。`); state.stage = 3; }
    else { state.show = null; say('③ だれも答えない。相手がいないので送れない（しばらく待ってあきらめる）。'); state.stage = 9; state.frame = null; }
  } else if (state.stage === 3) {
    const mac = state.arp[state.src][P.target];
    state.frame = { dmac: mac, smac: s.mac, sip: s.ip, dip: state.dst }; state.show = { type: 'frame', to: Object.values(HOSTS).find((h) => h.mac === mac) };
    say(P.same ? `④ あて先 MAC を ${mac} にして送る。` : `④ あて先 IP は ${state.dst} のまま、あて先 MAC はルータの ${mac} にして送る。`); state.stage = 9;
  }
  update();
}
function restart() { state.stage = 0; state.log = []; state.frame = null; state.show = null; update(); }
function draw() {
  const { ctx, W, H } = canvas(cv), s = HOSTS[state.src], busY = H * 0.46, bw = Math.min(W * 0.17, 118), bh = 54, X = (h) => h.x * W, Y = (h) => h.y * H;
  ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(W * 0.04, busY); ctx.lineTo(W * 0.96, busY); ctx.stroke(); ctx.lineWidth = 1;
  ctx.fillStyle = '#5b6672'; ctx.font = '12px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillText(`スイッチでつながった LAN（${toIp(net(toInt(s.ip), state.p))}/${state.p}）`, W * 0.04, busY - 6);
  Object.values(HOSTS).forEach((h) => { ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(X(h), busY); ctx.lineTo(X(h), Y(h) - bh / 2); ctx.stroke(); const me = h === s, tgt = state.plan && state.plan.owner === h && state.stage > 0; box(ctx, X(h) - bw / 2, Y(h) - bh / 2, bw, bh, `${h.n}\n${h.ip}\n${h.mac.slice(0, 5)}…`, { size: 10.5, fill: me ? '#fff0b3' : tgt && lesson.answer === 'show' ? '#fbd7c3' : '#e3effb', stroke: me ? '#b58900' : '#1f7ad1' }); });
  ctx.strokeStyle = '#5b6672'; const R = HOSTS.R; ctx.beginPath(); ctx.moveTo(X(R), Y(R) - bh / 2); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.font = '11px sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'top'; ctx.fillText('ルータの向こう → インターネット', W - 4, 4);
  const sh = state.show;
  if (sh && sh.type === 'bc') Object.values(HOSTS).forEach((h) => { if (h !== s) arrow(ctx, X(s), busY - 4, X(h), Y(h) - bh / 2 - 2, { color: COLORS.warm, dash: [5, 4] }); });
  if (sh && sh.type === 'reply') arrow(ctx, X(sh.from), Y(sh.from) - bh / 2 - 2, X(s) + 8, Y(s) - bh / 2 - 2, { color: '#23885b', width: 2.4 });
  if (sh && sh.type === 'frame' && sh.to) arrow(ctx, X(s), Y(s) - bh / 2 - 2, X(sh.to), Y(sh.to) - bh / 2 - 2, { color: COLORS.main, width: 3 });
}
const redraw = redrawer(draw);
function update() {
  const s = HOSTS[state.src], src = toInt(s.ip), d = toInt(state.dst), m = mask(state.p), hide = lesson.answer !== 'show' && state.stage === 0;
  $('srcSel').value = state.src; $('pR').value = state.p; $('pV').textContent = `/${state.p}`;
  $('log').innerHTML = state.log.map((l, i) => `<div class="${i === 0 ? 'now' : ''}">${esc(l)}</div>`).join('') || '「次の手順へ」を押そう。送る人は、まず何を調べる？';
  $('nextBtn').disabled = state.stage === 9; $('allBtn').disabled = state.stage === 9;
  if (d === null) $('calc').textContent = 'あて先の IP アドレスが読めません';
  else { const same = net(src, state.p) === net(d, state.p); hideable($('calc'), `マスク ${bits(m)}<br>送る人 ${bits(src)}<br>あて先 ${bits(d)}<br>AND 後<br> 送る人 ${toIp(net(src, state.p))}<br> あて先 ${toIp(net(d, state.p))}<br>→ <b>${same ? '同じネットワーク' : 'ちがうネットワーク'}</b>`, hide); }
  const tb = state.arp[state.src], rows = Object.entries(tb);
  $('tb').innerHTML = `<tr><th>IP アドレス</th><th>MAC アドレス</th></tr>${rows.map(([k, v]) => `<tr><td class="mono">${k}</td><td class="mono">${v}</td></tr>`).join('') || '<tr><td colspan="2" class="note">まだ空っぽ</td></tr>'}`;
  const f = state.frame; $('fr').innerHTML = f ? `<tr><th></th><th>送信元</th><th>あて先</th></tr><tr><td>MAC</td><td class="mono">${f.smac}</td><td class="mono">${f.dmac}</td></tr><tr><td>IP</td><td class="mono">${f.sip}</td><td class="mono">${f.dip}</td></tr>` : '<tr><td class="note">まだ送っていない</td></tr>';
  $('sBc').textContent = `${state.bc} 回`;
  redraw();
}
$('srcSel').addEventListener('change', (e) => { state.src = e.target.value; restart(); });
$('dstIn').addEventListener('input', (e) => { state.dst = e.target.value; restart(); });
$('dstSel').addEventListener('change', (e) => { state.dst = e.target.value; $('dstIn').value = state.dst; restart(); });
$('nextBtn').addEventListener('click', next);
$('allBtn').addEventListener('click', () => { for (let i = 0; i < 6 && state.stage !== 9; i++) next(); });
$('restartBtn').addEventListener('click', restart);
$('flushBtn').addEventListener('click', () => { state.arp = { A: {}, B: {}, C: {} }; restart(); });
range('pR', (v) => { state.p = Math.round(v); restart(); });
new ResizeObserver(redraw).observe(cv);
$('dstIn').value = state.dst;
restart();
window.Steps.init('arp-table', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.dst) { state.dst = v.dst; $('dstIn').value = v.dst; $('dstSel').value = v.dst; } if (num(v.p) !== null) state.p = Math.round(num(v.p)); if (v.flush) state.arp = { A: {}, B: {}, C: {} }; restart(); }
  update();
});
