'use strict';

/*
 * TTL と traceroute（基本情報 ネットワーク）。TTL を減らしながら経路を進むパケットを計算し、応答時間は基準の時間にゆらぎを足して表す。経路とアドレスは架空。
 */
const { $, canvas, range, rng, esc, num, loop } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const NODES = {
  jp: [['家のルータ', '192.168.1.1', 2], ['プロバイダ', '203.0.113.1', 6], ['都内 IX', '203.0.113.9', 9], ['大阪の中継', '198.51.100.1', 16], ['サイト', '198.51.100.80', 17]],
  us: [['家のルータ', '192.168.1.1', 2], ['プロバイダ', '203.0.113.1', 6], ['国際線の入口', '203.0.113.33', 10], ['ロサンゼルス', '198.51.100.3', 112], ['シカゴ', '198.51.100.7', 150], ['サイト', '198.51.100.90', 158]],
  star: [['家のルータ', '192.168.1.1', 2], ['プロバイダ', '203.0.113.1', 6], ['（答えない）', '*', 9, true], ['中継', '198.51.100.1', 13], ['サイト', '198.51.100.80', 15]],
  loop: [['家のルータ', '192.168.1.1', 2], ['プロバイダ', '203.0.113.1', 6], ['ルータ X', '198.51.100.11', 10], ['ルータ Y', '198.51.100.12', 12]],
};
const NAME = { jp: 'www.example.jp', us: 'www.example.com', star: 'www.example.net', loop: 'www.example.org' };
const state = { ex: 'jp', ttl: 1, lines: [], d: 9000, last: null, anim: null };
const lesson = { answer: 'show' };
const cv = $('cv');
let R = rng(5);
// TTL で進めて、どこで止まるかを計算する
function probe(ttl) {
  const P = NODES[state.ex], loopy = state.ex === 'loop'; let t = ttl, i = -1;
  for (let hop = 0; hop < ttl; hop++) { i = loopy && i >= P.length - 1 ? P.length - 2 : loopy && i === P.length - 2 && hop > P.length - 2 ? P.length - 1 : i + 1; t--; if (!loopy && i === P.length - 1) return { at: i, arrived: true, ttlLeft: t, node: P[i] }; if (t === 0) return { at: i, arrived: false, ttlLeft: 0, node: P[i] }; }
  return { at: i, arrived: false, ttlLeft: 0, node: P[i] };
}
const rtt = (node) => (node[2] * (1 + R() * 0.12) + R() * 0.8);
function send(ttl) { const r = probe(ttl); state.last = { ttl, ...r }; const hidden = r.node[3], ms = hidden ? null : rtt(r.node); state.lines.push(hidden ? `${String(ttl).padStart(2)}  * * *（答えがない）` : `${String(ttl).padStart(2)}  ${r.node[1].padEnd(15)} ${ms.toFixed(1).padStart(6)} ms  ${r.node[0]}${r.arrived ? '  ★到着' : ''}`); return r; }
function trace() { state.lines = [`traceroute ${NAME[state.ex]}`]; const max = state.ex === 'loop' ? 16 : 30; for (let t = 1; t <= max; t++) { state.ttl = t; const r = send(t); if (r.arrived) break; } update(); }
function draw() {
  const { ctx, W, H } = canvas(cv), P = NODES[state.ex], n = P.length + 1, X = (i) => 34 + ((W - 90) * (i + 1)) / (n - 1), y = H * 0.55, L = state.last;
  ctx.strokeStyle = '#7c8894'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(34, y); ctx.lineTo(X(P.length - 1), y); ctx.stroke(); ctx.lineWidth = 1;
  if (state.ex === 'loop') { ctx.strokeStyle = COLORS.red; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(X(P.length - 1), y - 13); ctx.bezierCurveTo(X(P.length - 1), y - 44, X(P.length - 2), y - 44, X(P.length - 2), y - 13); ctx.stroke(); ctx.setLineDash([]); }
  const dot = (x, label, sub, c) => { ctx.fillStyle = c; ctx.strokeStyle = '#1f7ad1'; ctx.beginPath(); ctx.arc(x, y, 12, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = COLORS.ink; ctx.font = '700 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(label, x, y + 16, (W - 90) / (n - 1) + 4); ctx.font = '10px sans-serif'; ctx.fillStyle = '#5b6672'; ctx.fillText(sub, x, y + 31, (W - 90) / (n - 1) + 4); };
  dot(34, '自分', '', '#fff0b3');
  P.forEach((p, i) => dot(X(i), p[0], p[3] ? '' : p[1], L && L.at === i ? (L.arrived ? '#d5efe2' : '#fbd7c3') : '#e3effb'));
  if (L) { const lim = Math.min(L.ttl, state.ex === 'loop' ? P.length : P.length); ctx.font = '700 12px sans-serif'; ctx.fillStyle = COLORS.warm; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; let v = L.ttl; ctx.fillText(`TTL ${v}`, 34, y - 15); for (let i = 0; i < lim; i++) { v--; if (i > L.at && state.ex !== 'loop') break; if (i < P.length) ctx.fillText(`${Math.max(0, v)}`, X(i), y - 15); } }
}
const redraw = redrawer(draw);
function update() {
  const L = state.last, P = NODES[state.ex], hide = lesson.answer !== 'show';
  $('tR').value = state.ttl; $('tV').textContent = state.ttl;
  $('term').textContent = state.lines.join('\n') || '$ （「traceroute を実行」を押すと結果が出る）';
  $('msg').innerHTML = !L ? `TTL ${state.ttl} で送ると、どこで止まる？ 予想して送ろう。` : hide ? `TTL ${L.ttl} で送った。どこで止まった？` : L.arrived ? `<span class="pill ok">到着</span> 目的地まで ${L.at + 1} 台。TTL は ${L.ttlLeft} 残っている。` : L.node[3] ? `TTL ${L.ttl}：${L.at + 1} 台目で捨てられたが、このルータは答えない設定（＊と表示される）。` : `TTL ${L.ttl}：${L.node[0]}（${L.at + 1} 回目の中継）で 0 になり捨てられ、「時間切れ」が返った。`;
  $('pk').innerHTML = `あて先：${NAME[state.ex]}<br>TTL：${state.ttl}<br>通るルータごとに TTL − 1<br>${state.ex === 'loop' ? '<span class="pill warn">X と Y の間を往復する</span>' : `目的地まで ${P.length} 台`}`;
  const km = state.d, fiber = 200000, one = (km / fiber) * 1000;
  $('dR').value = km; $('dV').textContent = km.toLocaleString();
  $('calc').innerHTML = `光ファイバの中の光は約 20 万 km/s<br>片道 ＝ ${km.toLocaleString()} ÷ 200,000 ＝ ${(km / fiber).toFixed(4)} 秒 ＝ ${one.toFixed(1)} ms<br>往復 ＝ <b>${(one * 2).toFixed(1)} ms</b>（実際は機器の処理と回り道の分だけ長い）`;
  redraw();
}
range('tR', (v) => { state.ttl = Math.round(v); update(); });
range('dR', (v) => { state.d = v; update(); });
$('exSel').addEventListener('change', (e) => { state.ex = e.target.value; state.lines = []; state.last = null; state.ttl = 1; update(); });
$('oneBtn').addEventListener('click', () => { send(state.ttl); update(); });
$('traceBtn').addEventListener('click', trace);
$('clearBtn').addEventListener('click', () => { state.lines = []; state.last = null; update(); });
new ResizeObserver(redraw).observe(cv);
update();
window.Steps.init('traceroute-ttl', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.ex) { state.ex = v.ex; $('exSel').value = v.ex; } state.lines = []; state.last = null; if (num(v.ttl) !== null) state.ttl = Math.max(1, Math.round(num(v.ttl))); if (num(v.d) !== null) state.d = num(v.d); }
  update();
});
