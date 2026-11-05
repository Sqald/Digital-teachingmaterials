'use strict';

/*
 * 電子メールが届くしくみ（情報Ⅰ (4)）
 * 宛先・CC・BCC を選んで送ると、SMTP → DNS（MX）→ 相手のサーバ → 受信箱 の流れを 1 段ずつ動かす。
 * 人ごとの受信箱の見え方を作り、BCC の見え方のちがいを確かめる。名前とドメインは架空のもの。
 */
const { $, canvas, seg, esc } = window.Kit;
const { redrawer, COLORS, FONT } = window.Plot;
const PEOPLE = [
  { id: 'aki', name: 'あき', mail: 'aki@sakura-koukou.example', host: 'sakura' },
  { id: 'ken', name: 'けん', mail: 'ken@sakura-koukou.example', host: 'sakura' },
  { id: 'mio', name: 'みお', mail: 'mio@kaede-mail.example', host: 'kaede' },
  { id: 'tom', name: 'トム', mail: 'tom@kaede-mail.example', host: 'kaede' },
  { id: 'pta', name: '保護者会', mail: 'pta@kaede-mail.example', host: 'kaede' },
];
const KNOWN = { 'sakura-koukou.example': 'sakura', 'kaede-mail.example': 'kaede' };
const state = { sel: { aki: 'to', ken: '', mio: 'cc', tom: 'bcc', pta: 'bcc' }, subject: '遠足の連絡', body: '明日は 8 時に集合です。', inbox: {}, view: 'aki', msgs: [], stage: -1, pending: null, proto: 'imap', server: [], device: { phone: [], pc: [] } };
const lesson = { answer: 'show' };
const cv = $('cv');
const POS = () => [['送る人の|パソコン', 0.08], ['送信サーバ|（SMTP）', 0.3], ['DNS', 0.5], ['相手の|受信サーバ', 0.7], ['受け取る人', 0.92]];
const STAGES = ['メールソフトが送信サーバへ渡す（SMTP）。', '送信サーバが @ の右のドメインの配達先を DNS でたずねる。', '相手の受信サーバへ運ぶ（SMTP）。', '受信サーバの中の受信箱に入る。ここで止まって待っている。', '受け取る人がソフトを開くと、サーバから取り出して読める（POP・IMAP）。'];
function draw() {
  const { ctx, W, H } = canvas(cv), ps = POS(), y = H * 0.48;
  ps.forEach(([t, f], i) => { const x = f * W, active = state.stage === i || (state.stage === 1 && i === 2); ctx.fillStyle = active ? '#fbd7c3' : i === 2 ? '#e7f5ee' : '#fff'; ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.roundRect(x - 44, y - 22, 88, 44, 8); ctx.fill(); ctx.stroke(); ctx.fillStyle = COLORS.ink; ctx.font = `11px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const parts = t.split('|'); ctx.fillText(parts[0], x, parts[1] ? y - 7 : y); if (parts[1]) ctx.fillText(parts[1], x, y + 8); });
  const arrow = (a, b, on, label, up) => { const x1 = a * W + 44, x2 = b * W - 44; ctx.strokeStyle = on ? COLORS.warm : '#c9ced4'; ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = on ? 3 : 2; ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x2, y); ctx.lineTo(x2 - 7, y - 4); ctx.lineTo(x2 - 7, y + 4); ctx.fill(); ctx.fillStyle = on ? COLORS.warm : COLORS.soft; ctx.font = `700 11px ${FONT}`; ctx.fillText(label, (x1 + x2) / 2, y - 13); };
  arrow(0.08, 0.3, state.stage === 0, 'SMTP'); arrow(0.7, 0.92, state.stage === 4, 'POP/IMAP');
  // サーバからサーバへは DNS の下を通す
  const on2 = state.stage === 2, xa = 0.3 * W, xb = 0.7 * W, ya = y + 22, yb = H - 14;
  ctx.strokeStyle = on2 ? COLORS.warm : '#c9ced4'; ctx.lineWidth = on2 ? 3 : 2; ctx.beginPath(); ctx.moveTo(xa, ya); ctx.lineTo(xa, yb); ctx.lineTo(xb, yb); ctx.lineTo(xb, ya); ctx.stroke(); ctx.fillStyle = on2 ? COLORS.warm : COLORS.soft; ctx.font = `700 11px ${FONT}`; ctx.fillText('SMTP', W / 2, yb - 10);
  const on1 = state.stage === 1; ctx.strokeStyle = on1 ? COLORS.warm : '#c9ced4'; ctx.lineWidth = on1 ? 3 : 2; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(xa + 44, y - 8); ctx.lineTo(W / 2 - 44, y - 8); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = on1 ? COLORS.warm : COLORS.soft; ctx.fillText('MX を質問', (xa + 44 + W / 2 - 44) / 2, y - 20);
  if (state.stage >= 0) { const f = ps[Math.min(state.stage, 4)][1] * W; ctx.fillStyle = COLORS.warm; ctx.fillRect(f - 11, y - 44, 22, 15); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(f - 11, y - 44); ctx.lineTo(f, y - 36); ctx.lineTo(f + 11, y - 44); ctx.stroke(); }
}
const redraw = redrawer(draw);
const renderAddr = () => { $('addr').innerHTML = `<tr><th>相手</th><th>宛先</th><th>CC</th><th>BCC</th><th>なし</th></tr>` + PEOPLE.map((p) => `<tr><td>${p.name}<div class="note mono" style="font-size:.7rem">${p.mail}</div></td>${['to', 'cc', 'bcc', ''].map((v) => `<td><input type="radio" name="r-${p.id}" value="${v}" ${state.sel[p.id] === v ? 'checked' : ''} aria-label="${p.name}を${v || 'なし'}"></td>`).join('')}</tr>`).join(''); $('addr').querySelectorAll('input').forEach((i) => i.addEventListener('change', (e) => { state.sel[e.target.name.slice(2)] = e.target.value; })); };
function send() {
  const to = PEOPLE.filter((p) => state.sel[p.id] === 'to'), cc = PEOPLE.filter((p) => state.sel[p.id] === 'cc'), bcc = PEOPLE.filter((p) => state.sel[p.id] === 'bcc');
  if (!to.length && !cc.length && !bcc.length) { $('log').textContent = '宛先を 1 人以上選ぼう。'; return; }
  const typo = $('typo').value.trim();
  state.pending = { to, cc, bcc, subject: state.subject, body: state.body, typo, id: Date.now() };
  state.stage = 0; state.log = [`<div class="now">① ${STAGES[0]}</div>`];
  $('sendBtn').disabled = true; $('stepBtn').disabled = false; $('log').innerHTML = state.log.join(''); redraw();
}
function nextStage() {
  const m = state.pending; if (!m) return;
  state.stage++;
  const line = STAGES[state.stage];
  if (state.stage === 1) { const dom = new Set([...m.to, ...m.cc, ...m.bcc].map((p) => p.mail.split('@')[1])); state.log.push(`<div>② ${line} → ${[...dom].join('、')} の配達先がわかった</div>`); if (m.typo) { const d = m.typo.split('@')[1]; if (!KNOWN[d]) state.log.push(`<div style="color:#b4471a">× ${esc(m.typo)} のドメインは DNS で見つからない。差出人に「届きませんでした」のメール（エラー）がもどる。</div>`); else state.log.push(`<div>${esc(m.typo)} も同じ流れで運ばれる（相手のサーバで、いない人なら差しもどされる）</div>`); } }
  else if (state.stage === 2) state.log.push(`<div>③ ${line}</div>`);
  else if (state.stage === 3) { state.log.push(`<div>④ ${line}</div>`); [...m.to, ...m.cc, ...m.bcc].forEach((p) => { (state.inbox[p.id] = state.inbox[p.id] || []).push(m); }); state.msgs.push(m); state.server.push(m); }
  else if (state.stage === 4) { state.log.push(`<div class="now">⑤ ${line}</div>`); $('stepBtn').disabled = true; $('sendBtn').disabled = false; state.pending = null; }
  $('log').innerHTML = state.log.join(''); $('log').scrollTop = 1e6;
  update();
}
function renderBox() {
  const p = PEOPLE.find((x) => x.id === state.view), box = state.inbox[p.id] || [], hidden = lesson.answer !== 'show';
  $('tabs').innerHTML = ''; PEOPLE.forEach((q) => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = `${q.name}（${(state.inbox[q.id] || []).length}）`; if (q.id === state.view) b.setAttribute('aria-pressed', 'true'); b.addEventListener('click', () => { state.view = q.id; update(); }); $('tabs').append(b); });
  if (!box.length) { $('mailbox').innerHTML = `<span class="note">${p.name}の受信箱はまだ空です。</span>`; return; }
  const list = (a) => a.map((x) => esc(x.name)).join('、') || '—';
  const m = box[box.length - 1], isBcc = m.bcc.includes(p);
  $('mailbox').innerHTML = `<div class="mono" style="line-height:1.7">差出人：先生<br>宛先：${list(m.to)}<br>CC：${list(m.cc)}${isBcc ? '<br><span style="color:#b4471a">BCC：あなた（本人にだけわかる）</span>' : ''}<br>件名：${esc(m.subject)}</div><hr style="border:0;border-top:1px solid var(--line)"><div>${esc(m.body)}</div><div class="note">${hidden ? '' : `この画面に名前が出ない BCC の人：${isBcc ? `${m.bcc.length - 1} 人` : `${m.bcc.length} 人`}`}</div>`;
}
function update() {
  $('subject').value = state.subject; $('body').value = state.body;
  renderBox();
  const d = state.device;
  $('devices').innerHTML = `サーバ：${state.server.length} 通／スマホ：${d.phone.length} 通／パソコン：${d.pc.length} 通<br><span class="note">${state.proto === 'imap' ? 'IMAP はサーバに残すので、どの機械でも同じものが読める。' : 'POP は取り出すとサーバからなくなる（多くの設定）。別の機械には届かない。'}</span>`;
  redraw();
}
function fetchTo(dev) { const list = state.server.slice(); list.forEach((m) => { if (!state.device[dev].includes(m)) state.device[dev].push(m); }); if (state.proto === 'pop') state.server = []; update(); }
$('sendBtn').addEventListener('click', send); $('stepBtn').addEventListener('click', nextStage);
$('resetBtn').addEventListener('click', () => { state.inbox = {}; state.server = []; state.device = { phone: [], pc: [] }; state.stage = -1; state.pending = null; $('sendBtn').disabled = false; $('stepBtn').disabled = true; $('log').textContent = '送りたい人を選んで「送信する」を押そう。'; update(); });
$('subject').addEventListener('input', (e) => { state.subject = e.target.value; }); $('body').addEventListener('input', (e) => { state.body = e.target.value; });
const setProto = seg('protoSeg', (v) => { state.proto = v; update(); });
$('phoneBtn').addEventListener('click', () => fetchTo('phone')); $('pcBtn').addEventListener('click', () => fetchTo('pc'));
new ResizeObserver(redraw).observe(cv);
renderAddr(); update();
window.Steps.init('email-flow', (v, { entered }) => {
  if (entered) { if (v.proto) { state.proto = v.proto; setProto(v.proto); } if (v.view && PEOPLE.some((p) => p.id === v.view)) state.view = v.view; if (v.typo !== undefined && v.typo !== null) $('typo').value = v.typo; }
  lesson.answer = v.answer;
  update();
});
