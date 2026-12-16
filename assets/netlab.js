/*
 * 「インターネットをつくろう」（net-of-nets）で共通の計算。画面にはさわらない。
 * 生徒のページ・先生のページ・サーバ（functions/api/net）が同じものを import して使う。
 *
 * つながりの形（topo）
 *   gen     番号を一括でくばるたびに 1 ふえる（前の番号でのやりとりと区別する）
 *   digits  番号のけた数    mode  くばり方 'random' | 'seq' | 'net'
 *   paused  チャットを止めているか
 *   nets    [{ id:'n1', no:1, x, y }]        となり同士のネットワーク
 *   routers [{ id:'r1', no:1, x, y, off }]   ルーター（off は停止中）
 *   links   [['r1','n1'], …]                 ルーターとネットワーク、ルーターとルーターの線
 *   place   { コンピュータのid: ネットワークのid }
 *   nums    { コンピュータのid: '123' }
 *   arp     ARP（番号から機械の住所を聞く）を見せるか
 *   rt      経路表を使うか。false なら、線がつながっていれば必ずとどく
 *   gw      出口（デフォルトゲートウェイ）の番号を使うか 'off' | 'hand'（ひとりずつ自分で決める） | 'auto'（まとめて設定ずみ）
 *   ports   { 'r1-n3': '399' }               ルーターの番号。つながっているネットワークごとに 1 つずつもつ
 *   tables  { ルーターのid: { ネットワークのid: 'r2.r5' } }  そこへ行くまでに通るルーター。'' は直接つながっている
 */

export const TILE = { w: 84, h: 50, gap: 6, pad: 10, title: 24 };
export const TEXT_MAX = 100;

export function emptyTopo() {
  return { gen: 1, digits: 3, mode: 'random', paused: false, nets: [], routers: [], links: [], place: {}, nums: {}, arp: false, rt: false, tables: {}, gw: 'off', ports: {} };
}
export const clone = (t) => JSON.parse(JSON.stringify(t));

// ---------- 形をたしかめる（サーバに保存する前） ----------

export function cleanTopo(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const int = (v, lo, hi, d) => (Number.isInteger(v) && v >= lo && v <= hi ? v : d);
  const pos = (v) => (Number.isFinite(v) ? Math.round(Math.max(-5000, Math.min(5000, v))) : 0);
  const t = emptyTopo();
  t.gen = int(raw.gen, 1, 1e6, 1);
  t.digits = int(raw.digits, 1, 6, 3);
  t.mode = ['random', 'seq', 'net'].includes(raw.mode) ? raw.mode : 'random';
  t.paused = !!raw.paused;
  t.arp = !!raw.arp;
  t.rt = !!raw.rt;
  t.gw = ['hand', 'auto'].includes(raw.gw) ? raw.gw : 'off';
  const nodes = (list, re) => {
    const seen = new Set();
    return (Array.isArray(list) ? list : []).slice(0, 80)
      .filter((n) => n && re.test(n.id) && !seen.has(n.id) && seen.add(n.id))
      .map((n) => ({ id: n.id, no: int(n.no, 1, 999, 1), x: pos(n.x), y: pos(n.y), ...(n.off ? { off: true } : {}) }));
  };
  t.nets = nodes(raw.nets, /^n\d{1,5}$/);
  t.routers = nodes(raw.routers, /^r\d{1,5}$/);
  const known = new Set([...t.nets, ...t.routers].map((n) => n.id));
  const used = new Set();
  for (const l of (Array.isArray(raw.links) ? raw.links : []).slice(0, 400)) {
    if (!Array.isArray(l) || !canLink(l[0], l[1]) || !known.has(l[0]) || !known.has(l[1])) continue;
    const key = [l[0], l[1]].sort().join('-');
    if (!used.has(key)) { used.add(key); t.links.push([l[0], l[1]]); }
  }
  const MID = /^[0-9a-f]{12}$/;
  for (const [k, v] of Object.entries(raw.place || {}).slice(0, 200)) if (MID.test(k) && known.has(v) && v[0] === 'n') t.place[k] = v;
  for (const [k, v] of Object.entries(raw.nums || {}).slice(0, 200)) if (MID.test(k) && /^\d{1,8}$/.test(v)) t.nums[k] = v;
  if (t.gw !== 'off') {
    for (const [k, v] of Object.entries(raw.ports || {}).slice(0, 400)) {
      if (/^r\d{1,5}-n\d{1,5}$/.test(k) && linked(t, ...k.split('-')) && /^\d{1,8}$/.test(v)) t.ports[k] = v;
    }
  }
  if (t.rt) {
    for (const r of t.routers) {
      t.tables[r.id] = {};
      for (const [n, path] of Object.entries((raw.tables || {})[r.id] || {}).slice(0, 80)) {
        if (known.has(n) && n[0] === 'n' && typeof path === 'string' && path.length < 400 && /^(r\d{1,5}(\.r\d{1,5})*)?$/.test(path)) t.tables[r.id][n] = path;
      }
    }
  }
  return t;
}

// 置き場所（x, y）をのぞいた中身。これが変わったときだけ生徒に知らせる
export function signature(t) {
  return JSON.stringify({ ...t, nets: t.nets.map((n) => [n.id, n.no]), routers: t.routers.map((r) => [r.id, r.no, !!r.off]) });
}

// ルーターどうし、ルーターとネットワークはつなげる。ネットワークどうしは直接つなげない
export function canLink(a, b) {
  return typeof a === 'string' && typeof b === 'string' && a !== b && (a[0] === 'r' || b[0] === 'r');
}

// ---------- つながりをたどる ----------

function neighbors(t) {
  const off = new Set(t.routers.filter((r) => r.off).map((r) => r.id));
  const adj = new Map();
  for (const n of [...t.nets, ...t.routers]) if (!off.has(n.id)) adj.set(n.id, []);
  for (const [a, b] of t.links) {
    if (adj.has(a) && adj.has(b)) { adj.get(a).push(b); adj.get(b).push(a); }
  }
  return adj;
}

// from から行ける所を近い順にたどる。戻り値は { 行った所: 1つ手前 }
function walk(t, from) {
  const adj = neighbors(t);
  const prev = new Map();
  if (!adj.has(from)) return prev;
  prev.set(from, null);
  const queue = [from];
  for (let i = 0; i < queue.length; i++) {
    for (const next of adj.get(queue[i])) if (!prev.has(next)) { prev.set(next, queue[i]); queue.push(next); }
  }
  return prev;
}

// ネットワーク a から b までの、ルーターを通る数がいちばん少ない道。なければ null
export function route(t, a, b) {
  const prev = walk(t, a);
  if (!prev.has(b)) return null;
  const path = [];
  for (let at = b; at; at = prev.get(at)) path.unshift(at);
  return path;
}

// つながっているネットワークの「かたまり」。ネットワークの並びの順
export function islands(t) {
  const seen = new Set();
  const out = [];
  for (const n of t.nets) {
    if (seen.has(n.id)) continue;
    const ids = [...walk(t, n.id).keys()];
    ids.forEach((id) => seen.add(id));
    out.push({ nets: ids.filter((id) => id[0] === 'n'), routers: ids.filter((id) => id[0] === 'r') });
  }
  return out;
}

export function label(t, id) {
  const n = (id[0] === 'n' ? t.nets : t.routers).find((v) => v.id === id);
  return (id[0] === 'n' ? 'ネットワーク' : 'ルーター') + (n ? n.no : '?');
}

// ---------- 経路表（BGP を簡単にしたもの） ----------

const linked = (t, a, b) => t.links.some((l) => l.includes(a) && l.includes(b));
const isOff = (t, id) => t.routers.some((r) => r.id === id && r.off);

// となりのルーター。線で直接つながっているか、同じネットワークにつながっているもの。[id, 間のネットワーク|null]
function peers(t, adj, r) {
  const out = new Map();
  for (const a of adj.get(r) || []) if (a[0] === 'r') out.set(a, null);
  for (const n of adj.get(r) || []) if (n[0] === 'n') for (const a of adj.get(n)) if (a !== r && !out.has(a)) out.set(a, n);
  return out;
}

// 自分に直接つながるネットワークは、教わらなくてもわかる。つながりを変えたあとに必ず呼ぶ
export function syncDirect(t) {
  if (!t.rt) { t.tables = {}; return; }
  const old = t.tables;
  t.tables = {};
  for (const r of t.routers) {
    const tab = {};
    for (const n of t.nets) {
      if (linked(t, r.id, n.id)) tab[n.id] = '';
      else if (old[r.id] && old[r.id][n.id]) tab[n.id] = old[r.id][n.id]; // 教わった道は、古くなっていても残る
    }
    t.tables[r.id] = tab;
  }
}

// ---------- 出口の番号（デフォルトゲートウェイ） ----------

// ルーターに、つながっているネットワークごとの番号をつける。頭はそのネットワークの番号で、うしろは大きいほうから使う
// （コンピュータは小さいほうから使うので、ぶつかりにくい）。つながりを変えたあとに必ず呼ぶ
export function syncPorts(t) {
  const old = t.ports || {};
  t.ports = {};
  if (t.gw === 'off') return;
  const used = new Set(Object.values(t.nums));
  const todo = [];
  for (const r of t.routers) {
    for (const n of t.nets) {
      if (!linked(t, r.id, n.id)) continue;
      const k = `${r.id}-${n.id}`;
      if (old[k] && old[k].startsWith(String(n.no)) && !used.has(old[k])) { t.ports[k] = old[k]; used.add(old[k]); } else todo.push([k, n]);
    }
  }
  for (const [k, n] of todo) {
    const head = String(n.no);
    for (let len = Math.max(1, t.digits - head.length); !t.ports[k]; len++) {
      for (let i = 10 ** len - 1; i > 0; i--) {
        const num = head + String(i).padStart(len, '0');
        if (!used.has(num)) { t.ports[k] = num; used.add(num); break; }
      }
    }
  }
}

// つながりを変えたあとの片づけ
export function settle(t) {
  syncDirect(t);
  syncPorts(t);
}

// ネットワークにつながっているルーターの番号 [[ルーターのid, 番号], …]
export function portsOf(t, net) {
  return t.routers.filter((r) => t.ports[`${r.id}-${net}`]).map((r) => [r.id, t.ports[`${r.id}-${net}`]]);
}

// このコンピュータに設定されている出口の番号。m.gw は '番号をくばった回:出口の番号'（くばり直したら決め直し）
export function gatewayOf(t, m) {
  if (t.gw === 'off' || !m || !t.place[m.id]) return null;
  if (t.gw === 'auto' || m.bot) return (portsOf(t, t.place[m.id])[0] || [])[1] || null;
  const [gen, num] = String(m.gw || '').split(':');
  return Number(gen) === t.gen && num ? num : null;
}

// 出口の番号をたよりに、ネットワーク net から dst へ向かう
function viaGateway(t, net, dst, gw) {
  const ports = portsOf(t, net);
  if (!ports.length) return { reason: 'local', path: [net] };
  if (!gw) return { reason: 'nogw', path: [net] };
  const hit = ports.find(([r, num]) => num === gw && !isOff(t, r));
  if (!hit) return { reason: 'gwbad', path: [net] };
  if (t.rt) return forward(t, net, dst, hit[0]);
  const way = dst && route(t, hit[0], dst);
  return way ? { reason: '', path: [net, ...way] } : { reason: 'unreach', path: [net, hit[0]] };
}
const outward = (t, net, dst, gw) => (t.gw === 'off' ? forward(t, net, dst) : viaGateway(t, net, dst, gw));

// すべてのルーターが同時に 1 回ずつ、となりのルーターに自分の表を教える。変わったルーターの id を返す
export function exchange(t) {
  const adj = neighbors(t);
  const next = {};
  const changed = [];
  for (const r of t.routers) {
    const old = t.tables[r.id] || {};
    if (r.off) { next[r.id] = old; continue; }
    const tab = {};
    for (const n of adj.get(r.id)) if (n[0] === 'n') tab[n] = '';
    for (const q of peers(t, adj, r.id).keys()) {
      for (const [n, path] of Object.entries(t.tables[q] || {})) {
        const full = path ? `${q}.${path}` : q;
        if (full.split('.').includes(r.id)) continue; // 自分を通る道は、ぐるぐる回るので使わない
        const len = (v) => (v ? v.split('.').length : 0);
        const now = tab[n];
        if (now === undefined || len(full) < len(now) || (len(full) === len(now) && full === old[n])) tab[n] = full;
      }
    }
    const key = (o) => JSON.stringify(Object.entries(o).sort());
    if (key(tab) !== key(old)) changed.push(r.id);
    next[r.id] = tab;
  }
  t.tables = next;
  return changed;
}

// 動いているルーターの表が、線のつながりのとおりにそろっているか
export function tablesDone(t) {
  return exchange(clone(t)).length === 0;
}

// となり合うルーターの組（教え合うようすを図で動かすため） [[r1, 間のネットワーク?, r2], …]
export function peerPaths(t) {
  const adj = neighbors(t);
  const out = [];
  for (const r of t.routers) {
    if (r.off) continue;
    for (const [q, n] of peers(t, adj, r.id)) out.push(n ? [r.id, n, q] : [r.id, q]);
  }
  return out;
}

// 画面に出す経路表の行 [行き先, つぎに渡す相手, 通るルーター]
export function tableRows(t, r) {
  const tab = t.tables[r] || {};
  return t.nets.filter((n) => tab[n.id] !== undefined).map((n) => {
    const path = tab[n.id] ? tab[n.id].split('.') : [];
    return [label(t, n.id), path.length ? label(t, path[0]) : '直接つながっている', path.map((id) => label(t, id).replace('ルーター', '')).join(' → ')];
  });
}

// 番号の頭から、行き先のネットワークを決める
function netOf(t, members, num) {
  const fit = t.nets.filter((n) => num.startsWith(String(n.no)) && num.length > String(n.no).length);
  const held = fit.find((n) => members.some((m) => t.nums[m.id] === num && t.place[m.id] === n.id));
  return held || fit.sort((a, b) => b.no - a.no)[0] || null;
}

// ネットワーク from から dst まで、ルーターの経路表だけをたよりに進む
function forward(t, from, dst, gate = null) {
  const gates = t.links.filter((l) => l.includes(from)).map((l) => (l[0] === from ? l[1] : l[0])).filter((r) => !isOff(t, r));
  if (!gates.length) return { reason: 'local', path: [from] };
  const steps = (r) => { const p = dst && (t.tables[r] || {})[dst]; return p === undefined || p === null ? 999 : p ? p.split('.').length : 0; };
  let cur = gate || [...gates].sort((a, b) => steps(a) - steps(b))[0]; // 出口がいくつかあるときは、近い道を知っているほう
  const path = [from, cur];
  const seen = new Set();
  for (;;) {
    seen.add(cur);
    const way = dst ? (t.tables[cur] || {})[dst] : undefined;
    if (way === undefined) return { reason: 'noroute', path };
    if (way === '') {
      if (!linked(t, cur, dst)) return { reason: 'broken', path };
      path.push(dst);
      return { reason: '', path };
    }
    const next = way.split('.')[0];
    const mid = t.nets.find((n) => linked(t, cur, n.id) && linked(t, next, n.id));
    if (isOff(t, next) || !(linked(t, cur, next) || mid) || seen.has(next)) return { reason: 'broken', path };
    if (!linked(t, cur, next)) path.push(mid.id);
    path.push(next);
    cur = next;
  }
}

// ---------- 送る ----------

// src のコンピュータから、番号 to へ送ってみる
export function attempt(t, members, src, to) {
  const fail = (reason, path = []) => ({ ok: false, reason, dst: null, path });
  const net = t.place[src];
  if (t.paused) return fail('paused');
  if (!t.nums[src]) return fail('nonum');
  if (t.nums[src] === to) return fail('self');
  if (!net) return fail('nonet');
  if (Object.values(t.ports).includes(to)) return fail('router');
  if (t.rt || t.gw !== 'off') { // 番号の頭を見て、中の相手か外の相手かを決める
    const dst = netOf(t, members, to);
    const way = dst && dst.id === net ? { reason: '', path: [net] } : outward(t, net, dst && dst.id, gatewayOf(t, members.find((m) => m.id === src)));
    if (way.reason) return fail(way.reason, way.path);
    const host = members.find((m) => t.nums[m.id] === to && t.place[m.id] === dst.id);
    return host ? { ok: true, reason: '', dst: host.id, path: way.path } : fail('nohost', way.path);
  }
  const hit = members.filter((m) => t.nums[m.id] === to && t.place[m.id])
    .map((m) => ({ m, path: route(t, net, t.place[m.id]) }))
    .filter((v) => v.path)
    .sort((a, b) => a.path.length - b.path.length)[0];
  if (hit) return { ok: true, reason: '', dst: hit.m.id, path: hit.path };
  return fail(walk(t, net).size > 1 ? 'unreach' : 'local', [net]);
}

// 機械の住所（MAC アドレスを短くしたもの）。番号とちがい、引っこしても変わらない
export function mac(id) {
  const hex = /^[0-9a-f]{12}$/.test(id) ? id.slice(0, 6) : [...id].reduce((h, ch) => (h * 131 + ch.charCodeAt(0) * 40503) % 16777216, id[0] === 'r' ? 9001 : 77).toString(16).padStart(6, '0');
  return hex.toUpperCase().match(/../g).join('-');
}

// 送ってみた結果に、ARP と経路表のようすをつける。arp.key が同じなら、住所をもう覚えている
export function deliver(t, members, src, to) {
  const res = attempt(t, members, src, to);
  const { path } = res;
  res.info = { rt: t.rt };
  const gwNum = t.gw === 'off' || !path.length ? null : gatewayOf(t, members.find((m) => m.id === src));
  const out = path.length > 1 || ['nogw', 'gwbad', 'local'].includes(res.reason);
  if (t.gw !== 'off') res.info.gw = { out, num: out ? gwNum : null };
  if (!t.arp || !path.length || res.reason === 'nogw' || (res.reason === 'unreach' && path.length === 1)) return res;
  const net = path[0];
  const lost = res.reason === 'gwbad'; // 出口の番号を呼んでも、答えるルーターがいない
  const near = path.length === 1 && !lost; // 同じネットワークの中
  const who = near ? res.dst : path[1] || null;
  const addr = who ? mac(who) : null;
  const ask = near ? `${to} 番` : gwNum ? `${gwNum} 番` : label(t, path[1]);
  res.info.arp = { net, ask, mac: addr, who };
  res.arpKey = addr ? `${net}:${ask}:${addr}` : null;
  if (path.length > 1 && path[path.length - 1][0] === 'n') res.info.last = { ask: `${to} 番`, mac: res.dst ? mac(res.dst) : null };
  return res;
}

// at は、とどかなかったときに最後にいた所の名前
export function reasonText(reason, to, at = 'ルーター') {
  return {
    paused: '今はチャットが止まっています。',
    nonum: 'あなたのコンピュータには、まだ番号がありません。',
    self: 'それは自分の番号です。',
    router: `${to} 番はルーターの番号です。ルーターはメッセージの中つぎをする機械なので、チャットの相手にはできません。`,
    nonet: 'あなたのコンピュータは、まだどのネットワークにもつながっていません。',
    local: `あなたのネットワークの中に ${to} 番はいません。外へ出るルーターもありません。`,
    unreach: `ルーターをたどってさがしましたが、つながっている範囲に ${to} 番はいません。`,
    nogw: `${to} 番は外のネットワークの相手ですが、出口の番号がまだ決まっていません。`,
    gwbad: '出口の番号を呼びましたが、答えるルーターがいませんでした。出口の番号をたしかめよう。',
    nohost: `${at} まで行きましたが、${to} 番のコンピュータはいませんでした。`,
    noroute: `${at} の経路表に、${to} 番のネットワークへの行き方がありません。`,
    broken: `${at} の経路表が古く、その先の道が切れていました。`,
  }[reason] || '送れませんでした。';
}

// メッセージがとどくまでのようすを、順に文にする。m は { to, path: [[id, 名前]], reason, info }
export function explain(m) {
  const { arp, last, rt, gw } = m.info || {};
  const name = m.path.map(([, l]) => l);
  const out = [];
  if (!m.path.length || (!arp && !rt && !gw)) return out;
  if (gw && !gw.out) out.push(`${m.to} 番は、番号の頭が自分と同じ。中の相手なので、直接送る。`);
  else if (gw) out.push(`${m.to} 番は、番号の頭が自分とちがう。外の相手なので、出口${gw.num ? `の ${gw.num} 番${m.path.length > 1 ? `（${name[1]}）` : ''}にわたす` : 'が必要'}。`);
  else if (m.path.length > 1) out.push(`${m.to} 番は ${name[0]} の外。出口の ${name[1]} にわたす。`);
  const asked = (a, where) => (a.mac ? `ARP：${where}の全員に「${a.ask}はだれ？」→「私です。機械の住所は ${a.mac}」` : `ARP：${where}の全員に「${a.ask}はだれ？」→ だれも答えない`);
  if (arp) out.push(arp.hit ? `${arp.ask}の住所 ${arp.mac} は、前に聞いて覚えている（ARP 表）。` : asked(arp, name[0]));
  if (rt) {
    for (let i = 1; i < m.path.length; i++) {
      if (m.path[i][0][0] !== 'r') continue;
      if (i + 1 < m.path.length) {
        const via = m.path[i + 1][0][0] === 'n' && i + 2 < m.path.length ? i + 2 : i + 1;
        out.push(`${name[i]} の経路表：${via === m.path.length - 1 && m.path[via][0][0] === 'n' ? `${name[via]} は直接つながっている` : `つぎは ${name[via]} へ`}。`);
      }
    }
  }
  if (last) out.push(asked(last, name[name.length - 1]));
  if (m.reason) out.push(`✕ ${reasonText(m.reason, m.to, name[name.length - 1])}`);
  return out;
}

export function botReply(num, text) {
  return `ロボット ${num} 番です。「${[...text].slice(0, 30).join('')}」がとどきました！`;
}

// ルーターが行き方を知っているネットワークの数 { r1: '3/20' }
export function knowCounts(t, routers = t.routers) {
  return Object.fromEntries(routers.map((r) => [r.id, `${Object.keys(t.tables[r.id] || {}).length}/${t.nets.length}`]));
}

// 生徒ひとりに見せる分だけを取り出す。ほかの人の番号と名前は入れない（となりの人に聞いてもらうため）
export function studentView(t, members, id) {
  const net = t.place[id] || null;
  const reach = net ? new Set(walk(t, net).keys()) : new Set();
  const me = members.find((m) => m.id === id);
  const gw = gatewayOf(t, me);
  const placed = members.filter((m) => reach.has(t.place[m.id]));
  // 線がつながっていても、出口の番号が正しくないときや、ルーターが行き方を知らないときはとどかない
  const ok = new Set([...reach].filter((n) => n[0] === 'n' && ((!t.rt && t.gw === 'off') || n === net || !outward(t, net, n, gw).reason)));
  const sub = emptyTopo();
  sub.nets = t.nets.filter((n) => reach.has(n.id));
  sub.routers = t.routers.filter((r) => reach.has(r.id));
  sub.links = t.links.filter(([a, b]) => reach.has(a) && reach.has(b));
  const anon = placed.map((m, i) => ({ id: m.id === id ? 'me' : `p${i}`, name: '' }));
  placed.forEach((m, i) => { sub.place[anon[i].id] = t.place[m.id]; });
  if (t.nums[id]) sub.nums.me = t.nums[id];
  sub.rt = t.rt;
  sub.arp = t.arp;
  sub.gw = t.gw;
  for (const [k, v] of Object.entries(t.ports)) if (reach.has(k.split('-')[0])) sub.ports[k] = v;
  const gates = sub.links.filter((l) => l.includes(net)).map((l) => (l[0] === net ? l[1] : l[0]));
  return {
    name: me ? me.name : '',
    num: t.nums[id] || null,
    digits: t.digits,
    gen: t.gen,
    paused: t.paused,
    net: net ? label(t, net) : null,
    reach: Math.max(0, placed.filter((m) => ok.has(t.place[m.id])).length - 1),
    known: ok.size,
    total: Math.max(0, members.length - 1),
    nets: sub.nets.length,
    allNets: t.nets.length,
    topo: sub,
    gw: t.gw === 'off' ? null : { mode: t.gw, num: gw, some: !!net && portsOf(t, net).length > 0, ok: !!net && portsOf(t, net).some(([r, v]) => v === gw && !isOff(t, r)) },
    know: t.rt ? knowCounts(t, sub.routers) : null,
    gates: t.rt ? gates.map((r) => ({ name: label(t, r), rows: tableRows(t, r) })) : [], // 自分の出口のルーターの表だけ見せる
    members: anon,
  };
}

// ---------- 先生の操作（topo を書きかえる） ----------

// 席の順（前の列から、左から）。席がわからない人は参加した順でうしろに
export function seatOrder(members) {
  return [...members].sort((a, b) => (a.r || 999) - (b.r || 999) || (a.c || 999) - (b.c || 999) || a.at - b.at);
}

function chunk(list, size) {
  const out = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  if (out.length > 1 && out[out.length - 1].length === 1) out[out.length - 2].push(...out.pop());
  return out;
}

const nextNo = (list) => list.reduce((m, n) => Math.max(m, n.no), 0) + 1;
const nextId = (list, c) => c + (list.reduce((m, n) => Math.max(m, Number(n.id.slice(1))), 0) + 1);

export function addNet(t, x, y) {
  const n = { id: nextId(t.nets, 'n'), no: nextNo(t.nets), x: Math.round(x), y: Math.round(y) };
  t.nets.push(n);
  return n;
}
export function addRouter(t, x, y) {
  const r = { id: nextId(t.routers, 'r'), no: nextNo(t.routers), x: Math.round(x), y: Math.round(y) };
  t.routers.push(r);
  return r;
}
export function removeNode(t, id) {
  t.nets = t.nets.filter((n) => n.id !== id);
  t.routers = t.routers.filter((n) => n.id !== id);
  t.links = t.links.filter((l) => !l.includes(id));
  for (const k of Object.keys(t.place)) if (t.place[k] === id) delete t.place[k];
}
export function toggleLink(t, a, b) {
  if (!canLink(a, b)) return false;
  const i = t.links.findIndex((l) => l.includes(a) && l.includes(b));
  if (i >= 0) t.links.splice(i, 1);
  else t.links.push([a, b]);
  return true;
}

// となり同士 size 人ずつのネットワークに分けなおす（ルーターはなくなる）
export function makeNets(t, members, size) {
  const rows = new Map();
  for (const m of seatOrder(members)) {
    const k = m.r || 'none';
    if (!rows.has(k)) rows.set(k, []);
    rows.get(k).push(m);
  }
  const groups = [];
  for (const list of rows.values()) {
    for (const g of chunk(list, size)) {
      const last = groups[groups.length - 1];
      if (last && (g.length === 1 || last.length === 1)) last.push(...g); // ひとりぼっちを作らない
      else groups.push(g);
    }
  }
  t.nets = []; t.routers = []; t.links = []; t.place = {};
  for (const g of groups) {
    const n = addNet(t, 0, 0);
    for (const m of g) t.place[m.id] = n.id;
  }
  if (t.nets.length > 9) t.nets.forEach((n, i) => { n.no = 11 + i; }); // 2 けたにそろえる（番号の頭に使うため）
  arrange(t);
}

export function boxSize(count) {
  if (!count) return { cols: 1, w: 120, h: 70 };
  const cols = count <= 3 ? count : Math.ceil(Math.sqrt(count * 1.1));
  const rows = Math.ceil(count / cols);
  return {
    cols,
    w: Math.max(120, cols * (TILE.w + TILE.gap) - TILE.gap + TILE.pad * 2),
    h: TILE.title + rows * (TILE.h + TILE.gap) - TILE.gap + TILE.pad * 2 - 6,
  };
}
function counts(t) {
  const c = {};
  for (const id of Object.values(t.place)) c[id] = (c[id] || 0) + 1;
  return c;
}

// ネットワークをまわりに並べて、まん中をルーターのためにあける
export function arrange(t) {
  const N = t.nets.length;
  if (!N) return;
  const c = counts(t);
  const sizes = t.nets.map((n) => boxSize(c[n.id] || 0));
  const W = Math.max(...sizes.map((s) => s.w)) + 24;
  const H = Math.max(...sizes.map((s) => s.h)) + 24;
  if (N <= 2) {
    t.nets.forEach((n, i) => { n.x = N === 1 ? 0 : (i ? 1 : -1) * (W / 2 + 110); n.y = 0; });
    return;
  }
  const room = Math.min(560, 240 + N * 22); // まん中の空き。ルーターの数だけ広くする
  let best = null;
  for (let top = 1; top <= Math.ceil(N / 2); top++) {
    const side = Math.ceil((N - 2 * top) / 2);
    const w = Math.max(top * W, side ? 2 * W + room * 1.5 : 0);
    const h = Math.max((side + 2) * H, 2 * H + room);
    const score = Math.abs(Math.log(w / h / 1.75)) + (w * h) / 6e6;
    if (!best || score < best.score) best = { score, top, side, w, h };
  }
  const { top, side, w, h } = best;
  const spread = (n, len, cell) => Array.from({ length: n }, (_, i) => (n === 1 ? 0 : -(len - cell) / 2 + ((len - cell) * i) / (n - 1)));
  const right = Math.min(side, N - top);
  const bottom = Math.min(top, N - top - right);
  const left = N - top - right - bottom;
  const X = (w - W) / 2, Y = (h - H) / 2;
  const inner = h - 2 * H;
  const spots = [
    ...spread(top, w, W).map((x) => [x, -Y]),
    ...spread(right, inner, H).map((y) => [X, y]),
    ...spread(bottom, w, W).map((x) => [-x, Y]),
    ...spread(left, inner, H).map((y) => [-X, -y]),
  ];
  t.nets.forEach((n, i) => { n.x = Math.round(spots[i][0]); n.y = Math.round(spots[i][1]); });
}

// ルーターを置ける所（ほかのルーターやネットワークと重ならない所）を、近い順にさがす
function freeSpot(t, x, y) {
  const c = counts(t);
  const hit = (px, py) => t.routers.some((r) => Math.hypot(r.x - px, r.y - py) < 112)
    || t.nets.some((n) => { const s = boxSize(c[n.id] || 0); return Math.abs(n.x - px) < s.w / 2 + 92 && py - n.y < s.h / 2 + 62 && n.y - py < s.h / 2 + 84; }); // ルーターの番号と名前を書く分もあける
  for (let d = 0; d < 900; d += 24) {
    for (let a = 0; a < (d ? 12 : 1); a++) {
      const px = x + d * Math.cos((a * Math.PI) / 6), py = y + d * Math.sin((a * Math.PI) / 6);
      if (!hit(px, py)) return [px, py];
    }
  }
  return [x, y];
}

// かたまりを k 個ずつ、新しいルーターでつなぐ（これをくり返すと全部つながる）
export function joinStep(t, k) {
  const list = islands(t);
  if (list.length < 2) return 0;
  const node = (id) => (id[0] === 'n' ? t.nets : t.routers).find((v) => v.id === id);
  let made = 0;
  for (const g of chunk(list, k)) {
    if (g.length < 2) continue;
    // かたまりの代表：いちばん新しいルーター。まだなければネットワークそのもの
    const ends = g.map((is) => (is.routers.length
      ? is.routers.map(node).sort((a, b) => b.no - a.no)[0]
      : node(is.nets[0])));
    const x = ends.reduce((s, e) => s + e.x, 0) / ends.length;
    const y = ends.reduce((s, e) => s + e.y, 0) / ends.length;
    const r = addRouter(t, ...freeSpot(t, x * 0.62, y * 0.62));
    for (const e of ends) t.links.push([r.id, e.id]);
    made++;
  }
  return made;
}

// いま必要なけた数
export function minDigits(t, members, mode) {
  if (mode !== 'net') return members.length > 60 ? 3 : members.length > 9 ? 2 : 1;
  const c = counts(t);
  const ports = (n) => (t.gw === 'off' ? 0 : Math.max(1, t.links.filter((l) => l.includes(n)).length)); // ルーターの番号の分
  const most = Math.max(1, ...t.nets.map((n) => (c[n.id] || 0) + ports(n.id)));
  return (t.nets.length > 9 ? 2 : 1) + String(most).length;
}

// 番号をくばる。keep なら、今の番号はそのままで、まだない人にだけくばる
export function assignNums(t, members, { digits = t.digits, mode = t.mode, keep = false } = {}, rnd = Math.random) {
  const list = seatOrder(members);
  const old = keep ? t.nums : {};
  digits = Math.max(digits, minDigits(t, members, mode));
  t.digits = digits;
  t.mode = mode;
  t.nums = {};
  if (!keep) t.ports = {}; // ルーターの番号も、このあと settle() でつけ直す
  const used = new Set(Object.values(t.ports));
  for (const m of list) if (old[m.id]) { t.nums[m.id] = old[m.id]; used.add(old[m.id]); }
  const lo = digits === 1 ? 1 : 10 ** (digits - 1), hi = 10 ** digits - 1;
  const firstFree = (a, make) => { let i = a; while (used.has(make(i))) i++; return make(i); };

  if (mode === 'net' && t.nets.some((n) => n.no > 9) && t.nets.some((n) => n.no < 10) && !keep) {
    t.nets.forEach((n, i) => { n.no = 11 + i; });
  }
  for (const m of list) {
    if (t.nums[m.id]) continue;
    let num;
    if (mode === 'net') {
      const net = t.nets.find((n) => n.id === t.place[m.id]);
      if (!net) continue; // ネットワークに入るまで番号は決まらない
      const head = String(net.no);
      num = firstFree(1, (i) => head + String(i).padStart(Math.max(1, digits - head.length), '0'));
    } else if (mode === 'seq') {
      num = firstFree(lo, String);
    } else {
      for (let k = 0; k < 400 && (!num || used.has(num)); k++) num = String(lo + Math.floor(rnd() * (hi - lo + 1)));
      if (used.has(num)) num = firstFree(lo, String);
    }
    used.add(num);
    t.nums[m.id] = num;
  }
  if (!keep) t.gen++;
}

// コンピュータを別のネットワークへ移す（net が null なら外す）
export function moveMember(t, members, id, net) {
  if (net) t.place[id] = net;
  else delete t.place[id];
  if (t.mode === 'net' && t.nums[id]) { // 番号の頭がネットワークの番号なので、引っこすと番号も変わる
    delete t.nums[id];
    if (net) assignNums(t, members, { keep: true });
  }
}
