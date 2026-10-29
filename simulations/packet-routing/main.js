'use strict';

const { hideable, COLORS, FONT, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const cv = $('plane'), ctx = cv.getContext('2d');
const setup = () => { const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, r.width, r.height); return [r.width, r.height]; };
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const slider = (id, key, state, upd, f = Number) => $(id).addEventListener('input', (e) => { state[key] = f(Number(e.target.value)); upd(); });
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const lcm = (a, b) => (a / gcd(a, b)) * b;
const fr = (n, d) => { if (d < 0) { n = -n; d = -d; } return d === 1 ? String(n) : `${n}/${d}`; };
const red = (n, d) => { const g = gcd(n, d); return [n / g, d / g]; };

/*
 * パケット交換とルーティング（情報Ⅰ (4)）
 * 8 台のルータの網。メッセージを p 文字ずつのパケットに分け、0.35 秒ずつずらして送り出す。
 * ルータに着くたびに、切れていない線だけを使い、線ごとにゆらぐ待ち時間をふくめた最短の道で次のルータを決める。
 * 道がないときは失われ、3 秒後に送り主が再送する。
 */

const N = [['送信', 0.05, 0.5], ['R1', 0.22, 0.2], ['R2', 0.22, 0.8], ['R3', 0.45, 0.12], ['R4', 0.45, 0.5], ['R5', 0.45, 0.88], ['R6', 0.7, 0.25], ['R7', 0.7, 0.75], ['受信', 0.93, 0.5]];
const E = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 4], [2, 5], [3, 6], [4, 6], [4, 7], [5, 7], [6, 8], [7, 8], [3, 4], [4, 5], [6, 7]];
const state = { msg: 'あしたは8じにえきでまってる', p: 3, cut: new Set(), pk: [], time: 0, running: false, slow: false, got: [], load: E.map(() => 1) };
const lesson = { answer: 'show', lock: false };
const chunks = () => { const c = [...state.msg], out = []; for (let i = 0; i < c.length; i += state.p) out.push(c.slice(i, i + state.p).join('')); return out; };
function nextHop(u) { const n = N.length, d = Array(n).fill(Infinity), first = Array(n).fill(-1); d[u] = 0; const done = Array(n).fill(false); for (let t = 0; t < n; t++) { let x = -1; for (let i = 0; i < n; i++) if (!done[i] && (x < 0 || d[i] < d[x])) x = i; if (x < 0 || d[x] === Infinity) break; done[x] = true; E.forEach(([a, b], k) => { if (state.cut.has(k)) return; const y = a === x ? b : b === x ? a : -1; if (y < 0) return; const w = state.load[k] * (0.7 + Math.random() * 0.6); if (d[x] + w < d[y]) { d[y] = d[x] + w; first[y] = x === u ? y : first[x]; } }); } return first[8]; }
const edgeOf = (a, b) => E.findIndex((e) => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a));
function send() { const C = chunks(); state.pk = C.map((s, i) => ({ id: i + 1, s, at: 0, to: -1, t: 0, dur: 1, start: i * 0.35, state: 'wait', route: [0], tries: 1 })); state.got = []; state.time = 0; state.running = true; }
function tick(dt) {
  state.time += dt; state.load = state.load.map((l) => Math.max(1, l * 0.995));
  for (const p of state.pk) {
    if (p.state === 'wait' && state.time >= p.start) { p.state = 'go'; p.at = 0; p.to = -1; }
    if (p.state === 'lost' && state.time >= p.retry) { p.state = 'go'; p.at = 0; p.to = -1; p.route = [0]; p.tries++; }
    if (p.state !== 'go') continue;
    if (p.to < 0) { const h = nextHop(p.at); if (h < 0) { p.state = 'lost'; p.retry = state.time + 3; continue; } p.to = h; p.t = 0; const k = edgeOf(p.at, h); state.load[k] += 0.6; p.dur = 0.8 + Math.random() * 0.8; }
    const k = edgeOf(p.at, p.to); if (state.cut.has(k)) { p.state = 'lost'; p.retry = state.time + 3; continue; }
    p.t += dt / p.dur; if (p.t >= 1) { p.at = p.to; p.route.push(p.at); p.to = -1; if (p.at === 8) { p.state = 'done'; state.got.push(p); } }
  }
  if (state.pk.every((p) => p.state === 'done')) state.running = false;
}
let geo = null;
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), P = N.map(([, x, y]) => [30 + x * (W - 60), 20 + y * (H * 0.7 - 30)]);
  geo = { P };
  E.forEach(([a, b], k) => { const cut = state.cut.has(k); ctx.strokeStyle = cut ? '#d0402b' : '#9aa5b1'; ctx.lineWidth = cut ? 2 : 4; if (cut) ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(...P[a]); ctx.lineTo(...P[b]); ctx.stroke(); ctx.setLineDash([]); if (cut) { const m = [(P[a][0] + P[b][0]) / 2, (P[a][1] + P[b][1]) / 2]; ctx.fillStyle = COLORS.red; ctx.font = `700 16px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('✕', m[0], m[1] + 6); } });
  N.forEach(([n], i) => { const [x, y] = P[i], end = i === 0 || i === 8; ctx.fillStyle = end ? '#e8eef8' : '#fff'; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); if (end) ctx.roundRect(x - 26, y - 18, 52, 36, 6); else ctx.arc(x, y, 16, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#1f2933'; ctx.font = `700 12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(n, x, y + 4); });
  const hue = (i) => `hsl(${(i * 47) % 360} 70% 45%)`;
  for (const p of state.pk) { if (p.state !== 'go' || p.to < 0) continue; const a = P[p.at], b = P[p.to], x = a[0] + (b[0] - a[0]) * Math.min(1, p.t), y = a[1] + (b[1] - a[1]) * Math.min(1, p.t); ctx.fillStyle = hue(p.id); ctx.fillRect(x - 13, y - 10, 26, 20); ctx.fillStyle = '#fff'; ctx.font = `700 11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(`#${p.id}`, x, y + 4); }
  // 受信のようす
  const y0 = H * 0.72 + 10; ctx.fillStyle = '#1f2933'; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText('着いた順：', 10, y0 + 14); state.got.forEach((p, i) => { const x = 90 + i * 64; if (x > W - 60) return; ctx.fillStyle = hue(p.id); ctx.fillRect(x, y0, 60, 22); ctx.fillStyle = '#fff'; ctx.font = `11px ${FONT}`; ctx.fillText(`#${p.id} ${p.s}`, x + 4, y0 + 15); });
  const C = chunks(), all = state.pk.length && state.got.length === state.pk.length; ctx.fillStyle = '#1f2933'; ctx.font = `700 13px ${FONT}`; ctx.fillText('ならべなおす：', 10, y0 + 46); ctx.font = `700 16px ${FONT}`; ctx.fillText(all || !hidden ? C.map((s, i) => (state.got.some((p) => p.id === i + 1) ? s : '□'.repeat([...s].length))).join('') : '？', 120, y0 + 47);
  const lost = state.pk.filter((p) => p.state === 'lost').length; if (lost) { ctx.fillStyle = COLORS.red; ctx.font = `700 13px ${FONT}`; ctx.fillText(`とどかなかったパケット ${lost} こ → もう一度送る`, 10, H - 8); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', C = chunks(), ord = state.got.map((p) => p.id), inOrder = ord.every((v, i) => i === 0 || ord[i - 1] < v);
  $('pR').value = state.p; $('pV').textContent = state.p; if (document.activeElement !== $('msgIn')) $('msgIn').value = state.msg; $('msgIn').disabled = $('pR').disabled = lesson.lock || state.running; $('sendBtn').textContent = state.running ? '❚❚ 一時停止' : '▶ 送る'; $('slowChk').checked = state.slow;
  $('calc').innerHTML = `パケットの数：${C.length} こ（${state.p} 文字ずつ）<br>着いた順：${ord.length ? ord.map((i) => `#${i}`).join(' ') : '―'}<br>順番どおり？：<b></b>`;
  hideable($('calc').querySelector('b'), !state.pk.length ? '（送ってみよう）' : state.got.length < state.pk.length ? '（まだとちゅう）' : inOrder ? 'たまたま順番どおり' : 'ばらばら → 番号でならべなおした', hidden && state.got.length < state.pk.length);
  redraw();
}
let last = 0; function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.running) { tick(dt * (state.slow ? 0.4 : 1)); update(); } requestAnimationFrame(loop); }
cv.addEventListener('click', (e) => { if (!geo || lesson.lock) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = -1, bd = 12; E.forEach(([a, b], k) => { const [x1, y1] = geo.P[a], [x2, y2] = geo.P[b], L = Math.hypot(x2 - x1, y2 - y1), t = Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / (L * L))), d = Math.hypot(x - x1 - t * (x2 - x1), y - y1 - t * (y2 - y1)); if (d < bd && t > 0.15 && t < 0.85) { bd = d; best = k; } }); if (best < 0) return; if (state.cut.has(best)) state.cut.delete(best); else state.cut.add(best); update(); });
$('sendBtn').addEventListener('click', () => { if (state.running) state.running = false; else if (!state.pk.length || state.pk.every((p) => p.state === 'done')) send(); else state.running = true; update(); });
$('resetBtn').addEventListener('click', () => { state.running = false; state.pk = []; state.got = []; state.cut.clear(); update(); });
$('slowChk').addEventListener('change', (e) => { state.slow = e.target.checked; update(); });
$('msgIn').addEventListener('input', (e) => { state.msg = [...e.target.value].slice(0, 40).join('') || 'あ'; state.pk = []; state.got = []; update(); });
slider('pR', 'p', state, () => { state.pk = []; state.got = []; update(); }, Math.round);
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('packet-routing', (v, { entered }) => {
  if (entered) { if (v.msg) state.msg = [...String(v.msg)].slice(0, 40).join(''); if (num(v.size) !== null) state.p = Math.max(1, Math.min(8, Math.round(num(v.size)))); state.cut.clear(); if (v.cut) String(v.cut).split(/[,、\s]+/).map(Number).filter((k) => k >= 0 && k < E.length).forEach((k) => state.cut.add(k)); state.running = false; state.pk = []; state.got = []; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
