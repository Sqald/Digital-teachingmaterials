'use strict';

/*
 * ルーティングテーブルを引く（基本情報 ネットワーク）。表の全行を本物のビット計算で比べ、一番長く一致する行を選ぶ。生徒が表に行を足したり、問題に答えたりできる。
 */
const { $, canvas, rng, esc, num } = window.Kit;
const { hideable, redrawer } = window.Plot;
const { toInt, toIp, net, parseCidr, bits, box, arrow } = window.Net;
const HOPS = { 'R1': 'ルータ R1', 'R2': 'ルータ R2', 'R3': 'ルータ R3', 'ISP': 'プロバイダ' };
const EX = {
  home: { rows: [['10.1.0.0/16', 'R1'], ['10.1.2.0/24', 'R2'], ['10.1.2.128/25', 'R3'], ['0.0.0.0/0', 'ISP']], dst: '10.1.2.200' },
  isp: { rows: [['10.0.0.0/8', 'R1'], ['10.20.0.0/16', 'R2'], ['10.20.30.0/24', 'R3'], ['172.16.0.0/12', 'R2'], ['192.168.0.0/16', 'R3'], ['0.0.0.0/0', 'ISP']], dst: '10.20.31.5' },
  nodefault: { rows: [['10.1.0.0/16', 'R1'], ['10.2.0.0/16', 'R2']], dst: '8.8.8.8' },
};
const state = { rows: [], dst: '', ok: 0, ng: 0, guess: null, seed: 3 };
const lesson = { answer: 'show' };
const cv = $('cv');
let R = rng(3);
function load(k) { $('exSel').value = k; state.rows = EX[k].rows.map(([c, h]) => ({ c, h })); state.dst = EX[k].dst; $('dstIn').value = state.dst; state.guess = null; update(); }
// [合うか, プレフィックス長] を行ごとに求めて、一番長い行を選ぶ
function judge() {
  const d = toInt(state.dst); if (d === null) return null;
  const list = state.rows.map((r) => { const c = parseCidr(r.c); return { ...r, p: c.p, ip: c.ip, hit: net(d, c.p) === net(c.ip, c.p) }; });
  let best = null; list.forEach((r, i) => { if (r.hit && (!best || r.p > best.p)) best = { ...r, i }; });
  return { d, list, best };
}
const answered = () => lesson.answer === 'show' || state.guess !== null;
function draw() {
  const { ctx, W, H } = canvas(cv), J = judge(), cx = W * 0.2, cy = H * 0.5, keys = Object.keys(HOPS), bw = Math.min(W * 0.22, 130);
  box(ctx, cx - 50, cy - 26, 100, 52, 'このルータ', { fill: '#fff0b3', stroke: '#b58900' });
  keys.forEach((k, i) => { const y = H * ((i + 0.5) / keys.length), x = W - bw - 8, on = answered() && J && J.best && J.best.h === k; arrow(ctx, cx + 50, cy, x - 2, y, { color: on ? '#e2703a' : '#c3ccd5', width: on ? 3.2 : 1.4 }); box(ctx, x, y - 18, bw, 36, HOPS[k], { fill: on ? '#fbd7c3' : '#f4f5f7', stroke: on ? '#e2703a' : '#9aa5b1' }); });
  if (answered() && J && !J.best) { ctx.fillStyle = '#b4471a'; ctx.font = '700 14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('✕ 捨てる', cx, cy + 46); }
}
const redraw = redrawer(draw);
function update() {
  const J = judge(), show = answered();
  $('tb').innerHTML = `<tr><th>あて先（プレフィックス）</th><th class="num">長さ</th><th>次に渡す先</th><th>あて先に合う？</th><th></th></tr>${state.rows.map((r, i) => { const row = J && J.list[i], best = J && J.best && J.best.i === i && show; return `<tr class="${best ? 'on' : ''}"><td class="mono">${esc(r.c)}</td><td class="num">/${parseCidr(r.c).p}</td><td>${HOPS[r.h]}</td><td class="${show && row ? (row.hit ? 'good' : '') : ''}">${!show ? '？' : !row ? '—' : row.hit ? `合う${best ? ' ★選ばれる' : ''}` : '合わない'}</td><td><button class="btn" data-del="${i}" aria-label="${esc(r.c)}の行を消す">消す</button></td></tr>`; }).join('')}`;
  $('tb').querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => { state.rows.splice(Number(b.dataset.del), 1); state.guess = null; update(); }));
  if (!J) { $('res').innerHTML = 'あて先の IP アドレスの書き方がちがいます。'; $('bitsBox').textContent = '—'; }
  else {
    $('res').innerHTML = !show ? '合う行はどれ？ 右の「自分で答える」で選ぼう。' : J.best ? `<b>${esc(J.best.c)}</b> が一番長く一致（/${J.best.p}）→ <b>${HOPS[J.best.h]}</b> へ渡す` : '<span class="pill warn">合う行がない</span> このパケットは捨てられる。';
    const hl = (s, p) => { let c = 0, out = ''; for (const ch of s) { if (ch === ' ') { out += ' '; continue; } out += c < p ? `<span style="font-weight:700;color:var(--accent)">${ch}</span>` : ch; c++; } return out; };
    const body = `あて先　　${bits(J.d)}<br>${J.list.map((r) => `${esc(r.c).padEnd(16, ' ')}<br>　　　　　${hl(bits(r.ip), r.p)} ${r.hit ? '○' : '×'}`).join('<br>')}`;
    $('bitsBox').innerHTML = show ? `${body}<br><span class="note">太字がくらべるビット。全部同じなら合う。</span>` : `あて先　　${bits(J.d)}<br><span class="note">答えると比べた結果が出る</span>`;
  }
  $('ansBox').innerHTML = Object.entries(HOPS).concat([['DROP', '捨てる']]).map(([k, n]) => `<button class="btn" data-a="${k}">${n}</button>`).join('');
  $('ansBox').querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => { const j = judge(); if (!j) return; const right = j.best ? j.best.h : 'DROP'; if (state.guess === null) { if (b.dataset.a === right) state.ok++; else state.ng++; } state.guess = b.dataset.a; update(); }));
  if (state.guess !== null && J) { const right = J.best ? J.best.h : 'DROP'; $('ansMsg').innerHTML = state.guess === right ? '<span class="pill ok">正解！</span>' : `<span class="pill warn">ちがう</span> 正しくは ${right === 'DROP' ? '捨てる' : HOPS[right]}`; } else $('ansMsg').textContent = 'このあて先のパケットは、どこへ渡す？';
  $('sOk').textContent = state.ok; $('sNg').textContent = state.ng;
  redraw();
}
function quiz() {
  const r = R.pick(state.rows.length ? state.rows : [{ c: '10.0.0.0/8' }]), c = parseCidr(r.c), span = 2 ** (32 - c.p), near = R() < 0.8 ? (net(c.ip, c.p) >>> 0) + R.int(Math.min(span, 2 ** 24)) : R.int(2 ** 31);
  state.dst = toIp(near >>> 0); $('dstIn').value = state.dst; state.guess = null; update();
}
function hopOptions() { $('addH').innerHTML = Object.entries(HOPS).map(([k, n]) => `<option value="${k}">${n}</option>`).join(''); }
$('dstIn').addEventListener('input', (e) => { state.dst = e.target.value; state.guess = null; update(); });
$('exSel').addEventListener('change', (e) => load(e.target.value));
$('quizBtn').addEventListener('click', quiz);
$('addBtn').addEventListener('click', () => { const c = parseCidr($('addP').value); if (!c) { $('addMsg').textContent = '例のように書こう（10.1.2.128/25）'; return; } const text = `${toIp(net(c.ip, c.p))}/${c.p}`; if (state.rows.some((r) => r.c === text)) { $('addMsg').textContent = 'その行はもうある'; return; } state.rows.push({ c: text, h: $('addH').value }); $('addMsg').textContent = ''; $('addP').value = ''; update(); });
new ResizeObserver(redraw).observe(cv);
hopOptions(); load('home');
window.Steps.init('routing-table', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.ex) load(v.ex); if (v.dst) { state.dst = v.dst; $('dstIn').value = v.dst; } state.guess = null; }
  update();
});
