'use strict';

/*
 * ブロックチェーンが信頼できるわけ。台帳を 1 部ずつ持つノードのネットワークを 0.05 秒きざみでシミュレーションする。
 *   ブロックは全体で平均 T ＝ 10 秒に 1 個できる。ノード i が dt 秒の間にブロックを作る確率は 1 − exp(−dt·hᵢ/T)（hᵢ は計算力の割合）。
 *   本当にナンスを探すかわりに、できる時刻を乱数で決める（本当の採掘は「ブロックチェーンをほる」）。ブロックのハッシュは本物の SHA-256。
 *   作ったブロックはとなりのノードへ「伝わる時間 ×(0.6〜1.4)」で届く。受け取ったノードはハッシュを計算しなおして確かめ、
 *   今の鎖より長ければ乗りかえて、となりへ回す（いちばん長い鎖のきまり）。
 *   二重支払い：ノード 1（悪い人）が店（ノード ⌊N/2⌋＋1）にはらう取引を出し、同時に「同じお金を自分へ」のブロックからかくれて鎖をのばす。
 *   店は支払いのブロックの上に z 個（支払いのブロックをふくむ）つながったら商品を送る。そのあと悪い人の鎖がみんなの鎖より長くなったら公開する。
 *   成功する確率は Nakamoto（2008）の式：λ ＝ z·q/p、P ＝ 1 − Σ_{k=0}^{z} (λᵏe^{−λ}/k!)·(1 − (q/p)^{z−k})（追いつけば成功と数える）。
 */
const { $, canvas, range, rng, num, esc, chart } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const { sha256, hex } = window.Crypt;
const T = 10, DT = 0.05, RED = '#d0402b', ORANGE = '#e2703a';
const NAMES = ['A', 'B', 'C', 'D', 'E', 'F'];
const state = { n: 8, delay: 1, q: 0, z: 1, speed: 10, t: 0, blocks: [], nodes: [], msgs: [], atk: null, rejects: 0, tally: { tries: 0, win: 0 }, mc: null, log: [], r: rng(1) };
const lesson = { answer: 'show' };
const cv = $('cv'), gv = $('gv');
const hashOf = (b) => hex(sha256(`${b.parent < 0 ? '0'.repeat(64) : state.blocks[b.parent].hash}|${b.h}|${b.txs}|${b.nonce}`));
const merchant = () => Math.floor(state.n / 2);
const say = (s) => { state.log.unshift(`<div>${state.t.toFixed(0).padStart(4, ' ')} 秒：${s}</div>`); state.log.length = Math.min(state.log.length, 30); $('log').innerHTML = state.log.join(''); };
function power(i) { const q = state.q; if (q <= 0) return 1 / state.n; return i === 0 ? q : (1 - q) / (state.n - 1); }
function addBlock(parent, miner, txs, secret) {
  const b = { id: state.blocks.length, parent, h: parent < 0 ? 0 : state.blocks[parent].h + 1, miner, txs, nonce: state.r.int(4294967296), secret, t: state.t };
  b.hash = hashOf(b); state.blocks.push(b); return b;
}
function links(n) { const e = []; for (let i = 0; i < n; i++) { e.push([i, (i + 1) % n]); if (n > 5 && i % 3 === 0) e.push([i, (i + Math.floor(n / 2)) % n]); } return e; }
function reset() {
  state.t = 0; state.blocks = []; state.msgs = []; state.atk = null; state.rejects = 0; state.log = []; state.r = rng(1);
  const g = addBlock(-1, -1, 'はじまりのブロック', false), E = links(state.n);
  state.nodes = Array.from({ length: state.n }, (_, i) => ({ tip: g.id, known: new Set([g.id]), nbr: E.filter((e) => e.includes(i)).map((e) => (e[0] === i ? e[1] : e[0])), bad: null }));
  for (let k = 0; k < 800; k++) tick(); // 40 秒先まで進めて、鎖を少し作っておく
  $('log').innerHTML = '';
  say(`${state.n} 台のノードが同じ台帳を 1 部ずつ持っている。▶ で動かそう。`);
}
const sendTo = (from, to, bid, forged) => state.msgs.push({ from, to, bid, forged, sent: state.t, at: state.t + state.delay * (0.6 + 0.8 * state.r()) });
const broadcast = (from, bid, forged, except = -1) => state.nodes[from].nbr.forEach((j) => { if (j !== except) sendTo(from, j, bid, forged); });
function onMain(tip, bid) { const target = state.blocks[bid]; let b = state.blocks[tip]; while (b && b.h > target.h) b = state.blocks[b.parent]; return !!b && b.id === bid; }
function receive(m) {
  const node = state.nodes[m.to];
  if (m.forged) { // 書きかえた台帳：ハッシュを計算しなおすと合わない
    const real = hashOf(m.forged), ok = real === m.forged.hash;
    if (!ok) { state.rejects++; state.lastCheck = { to: m.to, real, claim: m.forged.hash, txs: m.forged.txs, h: m.forged.h }; if (state.rejects <= 3 || state.rejects % 5 === 0) say(`ノード ${m.to + 1} が書きかえを見ぬいてはねた（計算しなおしたハッシュ ${real.slice(0, 8)}… ≠ 書いてあるハッシュ ${m.forged.hash.slice(0, 8)}…）`); }
    return;
  }
  if (node.known.has(m.bid)) return;
  const b = state.blocks[m.bid]; if (hashOf(b) !== b.hash) return;
  for (let x = b; x && !node.known.has(x.id); x = state.blocks[x.parent]) node.known.add(x.id);
  if (b.h > state.blocks[node.tip].h) node.tip = b.id; // いちばん長い鎖に乗りかえる（同じ長さなら先に来た方のまま）
  broadcast(m.to, m.bid, null, m.from);
}
function mine(i) {
  const node = state.nodes[i], A = state.atk, attacking = A && i === 0 && !A.done;
  if (attacking) { const b = addBlock(A.tip, 0, A.tip === A.fork ? 'X → X 100 円（同じお金を自分へ）' : 'X のかくれたブロック', true); A.tip = b.id; node.known.add(b.id); return; }
  let txs = `${state.r.pick(NAMES)} → ${state.r.pick(NAMES)} ${1 + state.r.int(30)} 円`;
  if (A && A.pending && i !== 0) txs = 'X → 店 100 円';
  const b = addBlock(node.tip, i, txs, false); node.known.add(b.id); node.tip = b.id; broadcast(i, b.id, null);
  if (txs.startsWith('X → 店')) { A.pending = false; A.pay = b.id; say(`ノード ${i + 1} が「X → 店 100 円」をブロック #${b.h} に入れた`); }
}
function attackStep() {
  const A = state.atk; if (!A || A.done) return;
  const M = state.nodes[merchant()], pay = A.pay;
  if (pay !== null) {
    const on = onMain(M.tip, pay), conf = on ? state.blocks[M.tip].h - state.blocks[pay].h + 1 : 0; A.conf = conf;
    if (!on && !A.shipped && state.blocks[M.tip].h > state.blocks[pay].h + 2) { A.pay = null; A.pending = true; } // 支払いのブロックが枝に取り残されたら、入れなおす
    if (!A.shipped && conf >= state.z) { A.shipped = true; say(`店は確認 ${conf} 個を見て、商品を送った`); }
    if (A.shipped && A.published && !on) { A.done = 'win'; state.tally.tries++; state.tally.win++; say('<b style="color:#b4471a">店の台帳から支払いが消えた！ 商品は送ったのに、お金が入らない（二重支払いの成功）</b>'); return; }
  }
  const pub = state.blocks[state.nodes[0].tip].h, sec = state.blocks[A.tip].h;
  if (A.shipped && !A.published && sec > pub) { A.published = true; A.pubAt = state.t; let x = state.blocks[A.tip]; for (; x.secret; x = state.blocks[x.parent]) x.secret = false; state.nodes[0].tip = A.tip; broadcast(0, A.tip, null); say(`悪い人がかくれた鎖（#${sec} まで）を公開した。みんなの鎖（#${pub}）より長い`); }
  if (!A.published && state.q < 0.5 && pub - sec >= 8) { A.done = 'lose'; state.tally.tries++; say('悪い人は 8 個おくれて、追いつくのをあきらめた（作ったブロックはむだになった）'); }
  if (A.published && state.t - A.pubAt > 300 && !A.done) { A.done = 'lose'; state.tally.tries++; }
}
function tick() {
  state.t += DT;
  for (let k = state.msgs.length - 1; k >= 0; k--) if (state.msgs[k].at <= state.t) { const m = state.msgs.splice(k, 1)[0]; receive(m); }
  for (let i = 0; i < state.n; i++) if (state.r() < 1 - Math.exp((-DT * power(i)) / T)) mine(i);
  state.nodes.forEach((nd, i) => { if (nd.bad && state.t > nd.bad.until) { nd.bad = null; say(`ノード ${i + 1} はまわりから正しい台帳をもらいなおした`); } });
  attackStep();
}
function tamper() {
  const i = 1, nd = state.nodes[i], top = state.blocks[nd.tip]; let b = top; while (b.h > Math.max(1, top.h - 3)) b = state.blocks[b.parent];
  const forged = { ...b, txs: `${b.txs.split(' ')[0]} → ノード${i + 1}の人 1000 円` };
  nd.bad = { until: state.t + 40, bid: b.id, txs: forged.txs }; broadcast(i, b.id, forged);
  say(`ノード ${i + 1} が自分の台帳のブロック #${b.h} を「${esc(forged.txs)}」に書きかえて、まわりに送った`);
}
function startAttack() {
  if (state.atk && !state.atk.done) return;
  if (state.q <= 0) { setQ(0.3); }
  const tip = state.nodes[0].tip; state.atk = { fork: tip, tip, pending: true, pay: null, shipped: false, published: false, conf: 0, done: null, start: state.t };
  say(`悪い人（ノード 1）が店に 100 円はらう取引を出した。同時に、ブロック #${state.blocks[tip].h} の上で、かくれて自分の鎖を作りはじめた`);
}
// ---------- 確率 ----------
function nakamoto(q, z) { const p = 1 - q; if (q >= p) return 1; const lam = (z * q) / p; let s = 1; for (let k = 0, pk = Math.exp(-lam); k <= z; k++) { s -= pk * (1 - (q / p) ** (z - k)); pk *= lam / (k + 1); } return Math.max(0, s); }
function trial(q, z, r) { let h = 0, k = 0; while (h < z) { if (r() < q) k++; else h++; } let d = z - k; for (let s = 0; d > 0 && d < 60 && s < 4000; s++) d += r() < q ? -1 : 1; return d <= 0; }
function runMC() { const r = rng(7), N = 2000; state.mc = { q: state.q, pts: Array.from({ length: 11 }, (_, z) => { let w = 0; for (let i = 0; i < N; i++) if (trial(state.q, z, r)) w++; return [z, w / N, w]; }) }; renderSide(); }
// ---------- かく ----------
function mainTip() { const c = new Map(); state.nodes.forEach((nd, i) => { if (!(state.atk && i === 0 && state.q > 0 && !state.atk.published && !state.atk.done)) c.set(nd.tip, (c.get(nd.tip) || 0) + 1); }); let best = null; c.forEach((v, k) => { const h = state.blocks[k].h; if (!best || h > state.blocks[best[0]].h || (h === state.blocks[best[0]].h && v > best[1])) best = [k, v]; }); return best[0]; } // いちばん長い鎖（同じ長さなら持っているノードが多い方）
function draw() {
  const { ctx, W, H } = canvas(cv); if (W < 40) return;
  const tall = H > W, nb = tall ? { x: 0, y: 0, w: W, h: H * 0.46 } : { x: 0, y: 0, w: W * 0.4, h: H }, tb = tall ? { x: 0, y: H * 0.46, w: W, h: H * 0.54 } : { x: W * 0.4, y: 0, w: W * 0.6, h: H };
  const mt = mainTip(), main = new Set(); for (let b = state.blocks[mt]; b; b = state.blocks[b.parent]) main.add(b.id);
  // ネットワーク
  const cx = nb.x + nb.w / 2, cy = nb.y + 20 + (nb.h - 20) / 2, R = Math.max(10, Math.min(nb.w, nb.h - 20) / 2 - 34), nr = Math.max(7, Math.min(16, (Math.PI * R) / state.n - 3));
  const pos = state.nodes.map((_, i) => [cx + R * Math.sin((2 * Math.PI * i) / state.n), cy - R * Math.cos((2 * Math.PI * i) / state.n)]);
  ctx.strokeStyle = '#d5dae0'; ctx.lineWidth = 1; links(state.n).forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(...pos[a]); ctx.lineTo(...pos[b]); ctx.stroke(); });
  state.msgs.forEach((m) => { const f = Math.min(1, (state.t - m.sent) / Math.max(1e-6, m.at - m.sent)), [x0, y0] = pos[m.from], [x1, y1] = pos[m.to]; ctx.fillStyle = m.forged ? RED : state.blocks[m.bid].miner === 0 && state.atk && state.atk.published ? RED : COLORS.main; ctx.beginPath(); ctx.arc(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, 3, 0, 7); ctx.fill(); });
  state.nodes.forEach((nd, i) => {
    const [x, y] = pos[i], h = state.blocks[nd.tip].h, onm = main.has(nd.tip), evil = i === 0 && state.q > 0;
    ctx.fillStyle = onm ? '#e3eefa' : '#fbe9df'; ctx.strokeStyle = evil ? RED : onm ? COLORS.main : ORANGE; ctx.lineWidth = evil ? 3 : 1.6; ctx.beginPath(); ctx.arc(x, y, nr, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1f2933'; ctx.font = `700 ${Math.round(nr * 0.85)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(i === merchant() ? '店' : String(i + 1), x, y + 1);
    ctx.font = '10px sans-serif'; ctx.fillStyle = '#5b6672'; const out = y > cy ? nr + 9 : -nr - 8; ctx.fillText(`#${h}${evil ? `・${Math.round(state.q * 100)}%` : ''}`, x, y + out);
    if (nd.bad) { ctx.strokeStyle = RED; ctx.lineWidth = 2.5; const s = nr * 0.75; ctx.beginPath(); ctx.moveTo(x - s, y - s); ctx.lineTo(x + s, y + s); ctx.moveTo(x + s, y - s); ctx.lineTo(x - s, y + s); ctx.stroke(); }
    if (evil && state.atk && !state.atk.done && !state.atk.published) { ctx.fillStyle = RED; ctx.font = '700 10px sans-serif'; ctx.fillText(`かくれた #${state.blocks[state.atk.tip].h}`, x, y + out + (out > 0 ? 12 : -12)); }
  });
  ctx.fillStyle = '#1f2933'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; if (!tall) ctx.fillText('ノードと、伝わっているブロック', nb.x + 6, nb.y + 4); // スマホでは場所がないので出さない
  // ブロックの木
  ctx.strokeStyle = '#e6e9ed'; ctx.beginPath(); if (tall) { ctx.moveTo(0, tb.y); ctx.lineTo(W, tb.y); } else { ctx.moveTo(tb.x, 0); ctx.lineTo(tb.x, H); } ctx.stroke();
  const cols = Math.max(5, Math.min(14, Math.floor(tb.w / 54))), top = Math.max(...state.blocks.map((b) => b.h)), h0 = Math.max(0, top - cols + 1), cw = (tb.w - 12) / cols;
  const lanes = 4, lh = (tb.h - 30) / lanes, LY = (l) => tb.y + 24 + lh * l + lh / 2, bx = (h) => tb.x + 6 + (h - h0) * cw + cw / 2;
  const lane = new Map(), branchLane = new Map(); let nextL = 0;
  state.blocks.forEach((b) => { if (main.has(b.id)) { lane.set(b.id, 0); return; } if (b.secret || (b.miner === 0 && state.atk && b.t >= state.atk.start && !main.has(b.id) && b.txs.startsWith('X'))) { lane.set(b.id, 3); return; } let r = b; while (r.parent >= 0 && !main.has(r.parent) && lane.get(r.parent) !== 3) r = state.blocks[r.parent]; if (!branchLane.has(r.id)) branchLane.set(r.id, 1 + (nextL++ % 2)); lane.set(b.id, branchLane.get(r.id)); });
  ctx.fillStyle = '#1f2933'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText('ブロックの木（右ほど新しい）', tb.x + 8, tb.y + 4);
  ctx.font = '10px sans-serif'; ctx.fillStyle = '#9aa5b1'; ctx.textBaseline = 'middle'; [['みんなの鎖', 0], ['取り残された枝', 1], ['', 2], ['かくれた鎖', 3]].forEach(([s, l]) => { if (s) ctx.fillText(s, tb.x + 8, LY(l) - lh / 2 + 6); });
  const bw = Math.min(cw * 0.78, 60), bh = Math.min(lh * 0.62, 34), vis = state.blocks.filter((b) => b.h >= h0);
  ctx.lineWidth = 1.4; vis.forEach((b) => { if (b.parent < 0) return; const p = state.blocks[b.parent]; const x0 = p.h >= h0 ? bx(p.h) + bw / 2 : tb.x + 4, y0 = LY(lane.get(p.id) ?? 0); ctx.strokeStyle = '#9aa5b1'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(bx(b.h) - bw / 2, LY(lane.get(b.id))); ctx.stroke(); });
  vis.forEach((b) => {
    const l = lane.get(b.id), x = bx(b.h) - bw / 2, y = LY(l) - bh / 2, pay = b.txs.startsWith('X → 店'), ds = b.txs.startsWith('X → X');
    ctx.fillStyle = l === 0 ? '#e3eefa' : l === 3 ? '#fde4df' : '#fbe9df'; ctx.strokeStyle = l === 0 ? COLORS.main : l === 3 ? RED : ORANGE; ctx.lineWidth = pay || ds ? 2.6 : 1.2;
    ctx.beginPath(); ctx.rect(x, y, bw, bh); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1f2933'; ctx.textAlign = 'center'; ctx.font = '700 10px sans-serif'; ctx.textBaseline = 'top'; ctx.fillText(`#${b.h}`, x + bw / 2, y + 2);
    if (bh > 24) { ctx.font = '9px ui-monospace, monospace'; ctx.fillStyle = '#5b6672'; ctx.fillText(b.hash.slice(0, Math.max(3, Math.floor(bw / 7))), x + bw / 2, y + 14); }
    if (pay || ds) { ctx.font = '700 10px sans-serif'; ctx.fillStyle = pay ? '#1f5c99' : RED; ctx.textBaseline = 'bottom'; ctx.fillText(pay ? '店へ 100' : '自分へ 100', x + bw / 2, y - 1); }
    const bad = state.nodes.find((nd) => nd.bad && nd.bad.bid === b.id); if (bad) { ctx.fillStyle = RED; ctx.font = '700 10px sans-serif'; ctx.textBaseline = 'top'; ctx.fillText('書きかえ', x + bw / 2, y + bh + 1); }
  });
}
function drawG() {
  const { ctx, W, H } = canvas(gv); if (W < 40) return;
  const hide = lesson.answer !== 'show', q = state.q;
  const ints = Array.from({ length: 11 }, (_, z) => [z, nakamoto(q, z)]);
  const c = chart(ctx, { x: 0, y: 0, w: W, h: H }, { x: [0, 10], xTicks: 1, y: [1e-4, 1], log: true, xLabel: '確認の数 z', yLabel: '成功する確率', padL: 46, yFmt: (v) => `${+(v * 100).toPrecision(1)}%`, series: hide || q <= 0 ? [] : [{ data: ints.filter(([, v]) => v > 0), color: COLORS.main, dots: 3 }] });
  if (state.mc && Math.abs(state.mc.q - q) < 1e-9) state.mc.pts.forEach(([z, v]) => { if (v <= 0) return; ctx.fillStyle = ORANGE; ctx.fillRect(c.X(z) - 3.5, c.Y(v) - 3.5, 7, 7); });
  ctx.strokeStyle = '#1f2933'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(c.X(state.z), c.y0); ctx.lineTo(c.X(state.z), c.y1); ctx.stroke(); ctx.setLineDash([]);
  if (!hide && q <= 0) { ctx.fillStyle = '#5b6672'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('悪い人の計算力を 0% より大きくしよう', (c.x0 + c.x1) / 2, (c.y0 + c.y1) / 2); }
  if (hide) { ctx.fillStyle = '#5b6672'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('確認を多く待つと、どう変わる？', (c.x0 + c.x1) / 2, (c.y0 + c.y1) / 2); }
}
const redraw = redrawer(draw), redrawG = redrawer(drawG);
const pct = (v) => (v >= 0.0001 ? `${(v * 100).toFixed(2)}%` : v > 0 ? `${v.toExponential(2)}` : '0%');
function renderStats() {
  const mt = mainTip(), agree = state.nodes.filter((nd) => nd.tip === mt).length, main = new Set(); for (let b = state.blocks[mt]; b; b = state.blocks[b.parent]) main.add(b.id);
  const orphan = state.blocks.filter((b) => !main.has(b.id) && !b.secret && b.h < state.blocks[mt].h - 1).length, A = state.atk;
  const st = !A ? '—' : A.done === 'win' ? '成功（支払いが消えた）' : A.done === 'lose' ? '失敗（あきらめた）' : A.published ? '公開した' : A.shipped ? `商品を送った・かくれた鎖 #${state.blocks[A.tip].h}` : A.pay !== null ? `確認 ${A.conf} / ${state.z} 個` : '支払いを出した';
  $('stats').innerHTML = [['時刻', `${state.t.toFixed(0)} 秒`], ['みんなの鎖の長さ', `#${state.blocks[mt].h}`], ['いちばん長い鎖を持つノード', `${agree} / ${state.n} 台`], ['取り残されたブロック', `${orphan} 個（${(orphan / Math.max(1, state.blocks.length - 1) * 100).toFixed(0)}%）`], ['はねた書きかえ', `${state.rejects} 回`], ['二重支払い', st], ['これまでの攻撃', `${state.tally.win} 回成功 / ${state.tally.tries} 回`]].map(([k, v]) => `<div class="stat"><span class="k">${k}</span><span class="v">${esc(v)}</span></div>`).join('');
}
function renderSide() {
  const hide = lesson.answer !== 'show', q = state.q, p = 1 - q, z = state.z, lam = (z * q) / p, P = nakamoto(q, z);
  $('nR').value = state.n; $('nV').textContent = `${state.n} 台`; $('dR').value = state.delay; $('dV').textContent = `${state.delay.toFixed(1)} 秒`; $('qR').value = q; $('qV').textContent = `${Math.round(q * 100)}%`; $('zR').value = z; $('zV').textContent = `${z} 個`; $('sR').value = state.speed; $('sV').textContent = `×${state.speed}`;
  let html;
  if (hide) html = `悪い人の計算力 ${Math.round(q * 100)}%、確認 ${z} 個のとき、二重支払いはどれくらい成功する？`;
  else if (q <= 0) html = '悪い人の計算力が 0% なので、かくれた鎖は作れない。';
  else if (q >= p) html = `q ＝ ${q.toFixed(2)} ≧ p ＝ ${p.toFixed(2)}：悪い人の方が速くブロックを作れるので、いつかは<b>必ず追いこす</b>（成功 100%）。これが 51% 攻撃。`;
  else {
    const terms = []; let pk = Math.exp(-lam); for (let k = 0; k <= z; k++) { terms.push([k, pk, 1 - (q / p) ** (z - k)]); pk *= lam / (k + 1); }
    html = `q ＝ ${q.toFixed(2)}（悪い人）、p ＝ 1 − q ＝ ${p.toFixed(2)}（みんな）<br>店が待つ間に悪い人が作れる数の平均 λ ＝ z × q ÷ p ＝ ${z} × ${q.toFixed(2)} ÷ ${p.toFixed(2)} ＝ ${lam.toFixed(3)}<br>`
      + `k 個作れていたとき、残り z − k 個の差から追いつく確率は (q/p)<sup>z−k</sup> ＝ (${(q / p).toFixed(3)})<sup>z−k</sup><br>`
      + `P ＝ 1 − Σ (λ<sup>k</sup>e<sup>−λ</sup>/k!)(1 − (q/p)<sup>z−k</sup>) ＝ 1 − (${terms.slice(0, 4).map(([, a, b]) => `${a.toFixed(3)}×${b.toFixed(3)}`).join(' ＋ ')}${terms.length > 4 ? ' ＋ …' : ''})<br>＝ <b>${pct(P)}</b>`;
    if (state.mc && Math.abs(state.mc.q - q) < 1e-9) { const m = state.mc.pts[z]; html += `<br>2000 回試した結果：${m[2]} 回成功（${pct(m[1])}）。論文の式は悪い人が作る数をポアソン分布で近似しているので、少し小さめに出る`; }
    html += `<br>確認を 1 個ふやすと、およそ ${(nakamoto(q, z + 1) / Math.max(P, 1e-300)).toFixed(2)} 倍になる。`;
  }
  $('calc').innerHTML = html; redrawG();
}
// ---------- 動かす ----------
let acc = 0;
const L = window.Kit.loop((ms) => { acc += (ms / 1000) * state.speed; let k = 0; while (acc >= DT && k < 2000) { tick(); acc -= DT; k++; } renderStats(); redraw(); });
const setRun = (on) => { if (on) L.start(); else L.stop(); $('runBtn').textContent = on ? '❚❚ 止める' : '▶ 動かす'; };
$('runBtn').addEventListener('click', () => setRun(!L.running));
$('resetBtn').addEventListener('click', () => { reset(); renderStats(); redraw(); });
$('tamperBtn').addEventListener('click', () => { tamper(); setRun(true); renderStats(); redraw(); });
$('atkBtn').addEventListener('click', () => { startAttack(); setRun(true); renderStats(); redraw(); });
$('mcBtn').addEventListener('click', runMC);
range('nR', (v) => { state.n = Math.round(v); reset(); renderSide(); renderStats(); redraw(); });
range('dR', (v) => { state.delay = v; renderSide(); });
const setQ = (v) => { state.q = v; renderSide(); renderStats(); redraw(); };
range('qR', setQ);
range('zR', (v) => { state.z = Math.round(v); renderSide(); });
range('sR', (v) => { state.speed = Math.round(v); renderSide(); });
window.addEventListener('keydown', (e) => { if (e.code === 'Space' && e.target === document.body) { e.preventDefault(); setRun(!L.running); } });
new ResizeObserver(() => { redraw(); redrawG(); }).observe(cv);
reset(); renderSide(); renderStats(); redraw();
window.Steps.init('blockchain-trust', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (num(v.n) !== null) state.n = Math.max(4, Math.min(16, Math.round(num(v.n))));
    if (num(v.delay) !== null) state.delay = Math.max(0, Math.min(15, num(v.delay)));
    if (num(v.q) !== null) state.q = Math.max(0, Math.min(0.7, num(v.q)));
    if (num(v.z) !== null) state.z = Math.max(0, Math.min(10, Math.round(num(v.z))));
    if (num(v.speed) !== null) state.speed = Math.max(1, Math.min(40, Math.round(num(v.speed))));
    state.mc = null; reset();
    if (v.tamper) tamper();
    if (v.attack) startAttack();
    setRun(!!v.run || !!v.tamper || !!v.attack);
  }
  renderSide(); renderStats(); redraw();
});
