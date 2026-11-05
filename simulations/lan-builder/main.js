'use strict';

/*
 * LAN を組み立てて通信する（情報Ⅰ (4)）。IP の計算とケーブルのつながりから、ping が届くかを本当に判定する。ルータは 2 つの口を持つ。
 */
const { $, canvas, seg, esc } = window.Kit;
const { redrawer, COLORS, FONT } = window.Plot;
const SC = {
  a: { name: '① ケーブルをつなぐ', goal: 'PC1 から PC2 へ ping を通そう（スイッチを使う）', ok: [['PC1', 'PC2']], dev: [['PC1', 'pc', 0.12, 0.25, '192.168.1.10', 24, ''], ['PC2', 'pc', 0.12, 0.75, '192.168.1.11', 24, ''], ['SW1', 'sw', 0.42, 0.5]], edges: [] },
  b: { name: '② IP アドレスを直す', goal: 'PC1 から PC2 へ届かない。何がまちがい？', ok: [['PC1', 'PC2']], dev: [['PC1', 'pc', 0.12, 0.25, '192.168.1.10', 24, ''], ['PC2', 'pc', 0.12, 0.75, '192.168.2.11', 24, ''], ['SW1', 'sw', 0.42, 0.5]], edges: [['PC1', 'SW1'], ['PC2', 'SW1']] },
  c: { name: '③ 同じアドレス', goal: 'PC1 と PC2 が通信できるように設定を直そう', ok: [['PC1', 'PC2']], dev: [['PC1', 'pc', 0.12, 0.25, '192.168.1.10', 24, ''], ['PC2', 'pc', 0.12, 0.75, '192.168.1.10', 24, ''], ['SW1', 'sw', 0.42, 0.5]], edges: [['PC1', 'SW1'], ['PC2', 'SW1']] },
  d: { name: '④ 別のネットワークへ', goal: 'PC1 からサーバへ ping を通そう（ルータとゲートウェイ）', ok: [['PC1', 'サーバ']], dev: [['PC1', 'pc', 0.1, 0.28, '192.168.1.10', 24, ''], ['PC2', 'pc', 0.1, 0.75, '192.168.1.11', 24, '192.168.1.1'], ['SW1', 'sw', 0.33, 0.5], ['R1', 'router', 0.57, 0.5, '192.168.1.1', 24, '', '10.0.0.1', 24], ['サーバ', 'pc', 0.87, 0.5, '10.0.0.5', 24, '10.0.0.1']], edges: [['PC1', 'SW1'], ['PC2', 'SW1'], ['SW1', 'R1'], ['R1', 'サーバ']] },
  e: { name: '⑤ 自分で全部作る', goal: 'PC1 と PC2 とサーバがおたがいに通信できるようにしよう（別々のネットワーク）', ok: [['PC1', 'PC2'], ['PC1', 'サーバ']], dev: [['PC1', 'pc', 0.1, 0.25, '', 24, ''], ['PC2', 'pc', 0.1, 0.75, '', 24, ''], ['SW1', 'sw', 0.33, 0.5], ['R1', 'router', 0.57, 0.5, '192.168.1.1', 24, '', '10.0.0.1', 24], ['サーバ', 'pc', 0.87, 0.5, '', 24, '']], edges: [] },
};
const state = { sc: 'a', dev: [], edges: [], sel: null, tool: 'select', pending: null, path: [], anim: 0, log: [], drag: null };
const cv = $('cv');
const parseIP = (s) => { const m = String(s).trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/); if (!m) return null; const o = m.slice(1).map(Number); if (o.some((v) => v > 255)) return null; return ((o[0] * 2 ** 24) + (o[1] << 16) + (o[2] << 8) + o[3]) >>> 0; };
const mask = (p) => (p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0);
const sameNet = (a, b, p) => (a & mask(p)) >>> 0 === (b & mask(p)) >>> 0;
function load(k) { state.sc = k; const s = SC[k]; state.dev = s.dev.map(([n, t, x, y, ip, p, gw, ip2, p2]) => ({ n, t, x, y, ip: ip || '', p: p ?? 24, gw: gw || '', ip2: ip2 || '', p2: p2 ?? 24 })); state.edges = s.edges.map((e) => e.slice()); state.sel = null; state.pending = null; state.path = []; state.log = []; $('scSel').value = k; fillPing(); render(); }
const D = (n) => state.dev.find((d) => d.n === n);
const nbr = (n) => state.edges.filter((e) => e.includes(n)).map((e) => (e[0] === n ? e[1] : e[0]));
// L2 でつながる機器をさがす（スイッチは通りぬける）
function l2(from) { const seen = new Set([from]), q = [from]; while (q.length) { const c = q.shift(); if (c !== from && D(c).t !== 'sw') continue; for (const m of nbr(c)) if (!seen.has(m)) { seen.add(m); q.push(m); } } seen.delete(from); return seen; }
const l2path = (a, b) => { const prev = new Map([[a, null]]), q = [a]; while (q.length) { const c = q.shift(); if (c === b) break; if (c !== a && D(c).t !== 'sw') continue; for (const m of nbr(c)) if (!prev.has(m)) { prev.set(m, c); q.push(m); } } if (!prev.has(b)) return null; const p = []; let c = b; while (c !== null) { p.push(c); c = prev.get(c); } return p.reverse(); };
const rPort = (r, side) => { const ns = nbr(r.n); return ns; };
// ルータの口：1 本目のケーブルは口 1、2 本目は口 2
const routerIfaces = (r) => { const ns = nbr(r.n); return [{ ip: r.ip, p: r.p, nb: ns[0] }, { ip: r.ip2, p: r.p2, nb: ns[1] }]; };
function ping(aN, bN) {
  const a = D(aN), b = D(bN), L = [], fail = (m) => ({ ok: false, L: [...L, `<span style="color:#b4471a">× ${m}</span>`] });
  const ia = parseIP(a.ip), ib = parseIP(b.ip);
  if (ia === null) return fail(`${a.n} の IP アドレスが正しくない`); if (ib === null) return fail(`${b.n} の IP アドレスが正しくない`);
  const dup = state.dev.filter((d) => d.t !== 'sw' && d !== a && d.ip === a.ip && d.ip); if (dup.length) return fail(`${a.ip} が ${a.n} と ${dup[0].n} で同じ。アドレスは 1 台に 1 つ`);
  if (sameNet(ia, ib, a.p)) {
    L.push(`${a.n}：宛先 ${b.ip} は同じネットワーク（/${a.p}）→ 直接送る`);
    if (!sameNet(ia, ib, b.p)) return fail(`${b.n} のサブネットマスクから見ると ${a.n} は別のネットワーク。返事が返らない`);
    const p = l2path(aN, bN); if (!p) return fail('ケーブルがつながっていない');
    L.push(`経路：${p.join(' → ')}`); return { ok: true, L, path: p };
  }
  L.push(`${a.n}：宛先 ${b.ip} は別のネットワーク → ゲートウェイへ渡す`);
  if (!a.gw) return fail(`${a.n} にデフォルトゲートウェイが設定されていない`);
  const g = parseIP(a.gw); if (g === null || !sameNet(ia, g, a.p)) return fail(`${a.n} のゲートウェイ ${a.gw} は自分のネットワークにない`);
  const r = state.dev.find((d) => d.t === 'router' && (d.ip === a.gw || d.ip2 === a.gw)); if (!r) return fail(`${a.gw} というルータが見つからない`);
  const p1 = l2path(aN, r.n); if (!p1) return fail('ルータまでケーブルがつながっていない');
  const ifs = routerIfaces(r), out = ifs.find((f) => parseIP(f.ip) !== null && sameNet(parseIP(f.ip), ib, f.p)); if (!out) return fail(`ルータは ${b.ip} のネットワークへの道を知らない`);
  L.push(`${r.n}：${b.ip} は ${out.ip} の口のネットワーク → そちらへ運ぶ`);
  const p2 = l2path(r.n, bN); if (!p2) return fail('ルータから相手までケーブルがつながっていない');
  if (!b.gw) return fail(`${b.n} にゲートウェイがないので、返事を返せない`);
  const g2 = parseIP(b.gw); if (g2 === null || !sameNet(ib, g2, b.p) || (r.ip !== b.gw && r.ip2 !== b.gw)) return fail(`${b.n} のゲートウェイが正しくないので、返事を返せない`);
  const path = [...p1, ...p2.slice(1)]; L.push(`経路：${path.join(' → ')}`); return { ok: true, L, path };
}
function draw() {
  const { ctx, W, H } = canvas(cv), X = (d) => d.x * W, Y = (d) => d.y * H;
  state.edges.forEach(([a, b]) => { const A = D(a), B = D(b); ctx.strokeStyle = '#3a4550'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(X(A), Y(A)); ctx.lineTo(X(B), Y(B)); ctx.stroke(); ctx.lineWidth = 1; });
  if (state.path.length > 1) { ctx.strokeStyle = COLORS.warm; ctx.lineWidth = 5; ctx.beginPath(); state.path.forEach((n, i) => { const d = D(n); if (i) ctx.lineTo(X(d), Y(d)); else ctx.moveTo(X(d), Y(d)); }); ctx.stroke(); ctx.lineWidth = 1; }
  state.dev.forEach((d) => { const x = X(d), y = Y(d), sel = state.sel === d.n || state.pending === d.n; ctx.fillStyle = d.t === 'pc' ? '#e3effb' : d.t === 'sw' ? '#fbd7c3' : '#a8dcc0'; ctx.strokeStyle = sel ? COLORS.warm : COLORS.ink; ctx.lineWidth = sel ? 3 : 1.3; ctx.beginPath(); if (d.t === 'router') ctx.arc(x, y, 38, 0, 7); else ctx.roundRect(x - 34, y - 20, 68, 40, 6); ctx.fill(); ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = COLORS.ink; ctx.font = `700 12px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(d.n, x, y - (d.t === 'sw' ? 0 : 5)); ctx.font = `10px ${FONT}`; if (d.t === 'pc') { ctx.fillText(d.ip || '（未設定）', x, y + 8); if (d.gw) { ctx.fillStyle = COLORS.soft; ctx.fillText(`GW ${d.gw}`, x, y + 30); } } if (d.t === 'router') { ctx.fillText(d.ip, x, y + 7); ctx.fillStyle = COLORS.soft; ctx.fillText(`口 2：${d.ip2}`, x, y + 48); } });
}
const redraw = redrawer(draw);
function fillPing() { const pcs = state.dev.filter((d) => d.t === 'pc').map((d) => d.n), r = (id, v) => { $(id).innerHTML = pcs.map((n) => `<option ${n === v ? 'selected' : ''}>${n}</option>`).join(''); }; const ok = SC[state.sc].ok[0]; r('pFrom', ok[0]); r('pTo', ok[1]); }
function renderForm() {
  const d = state.sel && D(state.sel), box = $('form'); box.innerHTML = '';
  $('devTitle').textContent = d ? `${d.n} の設定` : '機器を押すと設定できます';
  if (!d || d.t === 'sw') { if (d) box.innerHTML = '<div class="note">スイッチは設定なしで使えます（IP アドレスは必要ありません）。</div>'; return; }
  const row = (lab, key) => { const w = document.createElement('label'); w.className = 'row'; w.innerHTML = `<span style="min-width:6.5em" class="note">${lab}</span><input class="text mono" style="flex:1" value="${esc(d[key])}" aria-label="${lab}">`; w.querySelector('input').addEventListener('change', (e) => { d[key] = key === 'p' || key === 'p2' ? Number(e.target.value) || 0 : e.target.value.trim(); state.path = []; render(); }); box.append(w); };
  if (d.t === 'pc') { row('IP アドレス', 'ip'); row('プレフィックス', 'p'); row('ゲートウェイ', 'gw'); } else { row('口 1 の IP', 'ip'); row('口 1 の長さ', 'p'); row('口 2 の IP', 'ip2'); row('口 2 の長さ', 'p2'); }
}
function render() {
  const s = SC[state.sc], done = s.ok.every(([a, b]) => ping(a, b).ok && ping(b, a).ok);
  $('goal').innerHTML = `${esc(s.goal)}${done ? '<br><span class="pill ok">クリア！ 通信できた</span>' : ''}`;
  $('log').innerHTML = state.log.map((l) => `<div>${l}</div>`).join('') || '機器を押して設定を見よう。「ケーブルをつなぐ」で 2 つの機器を順に押すとつながります。';
  renderForm(); redraw();
}
$('scSel').innerHTML = Object.entries(SC).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join('');
$('scSel').addEventListener('change', (e) => load(e.target.value));
$('resetBtn').addEventListener('click', () => load(state.sc));
const setTool = seg('toolSeg', (v) => { state.tool = v; state.pending = null; redraw(); });
$('pingBtn').addEventListener('click', () => { const a = $('pFrom').value, b = $('pTo').value; if (a === b) return; const r = ping(a, b); state.log = r.L; state.path = r.ok ? r.path : []; $('pingRes').innerHTML = r.ok ? '<span class="pill ok">応答あり</span>' : '<span class="pill warn">応答なし</span>'; render(); });
const hitDev = (e) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; return state.dev.find((d) => Math.abs(d.x * r.width - x) < 36 && Math.abs(d.y * r.height - y) < 24) || null; };
cv.addEventListener('pointerdown', (e) => {
  const d = hitDev(e), r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  if (state.tool === 'cut') { let b = -1, bd = 12; state.edges.forEach(([p, q], i) => { const A = D(p), B = D(q), ax = A.x * r.width, ay = A.y * r.height, bx = B.x * r.width, by = B.y * r.height, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2))), dist = Math.hypot(x - (ax + t * (bx - ax)), y - (ay + t * (by - ay))); if (dist < bd) { bd = dist; b = i; } }); if (b >= 0) { state.edges.splice(b, 1); state.path = []; render(); } return; }
  if (!d) { state.sel = null; render(); return; }
  if (state.tool === 'cable') { if (!state.pending) state.pending = d.n; else { const a = state.pending; state.pending = null; if (a !== d.n && !state.edges.some((q) => q.includes(a) && q.includes(d.n))) { if (D(a).t === 'pc' && nbr(a).length >= 1 || d.t === 'pc' && nbr(d.n).length >= 1) state.log = ['パソコンのケーブルの口は 1 つです。']; else if ((D(a).t === 'router' && nbr(a).length >= 2) || (d.t === 'router' && nbr(d.n).length >= 2)) state.log = ['ルータの口は 2 つです。']; else state.edges.push([a, d.n]); } state.path = []; } render(); return; }
  state.sel = d.n; state.drag = d; cv.setPointerCapture?.(e.pointerId); render();
});
cv.addEventListener('pointermove', (e) => { if (!state.drag) return; const r = cv.getBoundingClientRect(); state.drag.x = Math.max(0.06, Math.min(0.94, (e.clientX - r.left) / r.width)); state.drag.y = Math.max(0.08, Math.min(0.92, (e.clientY - r.top) / r.height)); redraw(); });
window.addEventListener('pointerup', () => { state.drag = null; });
new ResizeObserver(redraw).observe(cv);
load('a');
window.Steps.init('lan-builder', (v, { entered }) => {
  if (entered && v.sc) load(v.sc);
});
