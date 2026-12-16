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
 */

export const TILE = { w: 84, h: 50, gap: 6, pad: 10, title: 24 };
export const TEXT_MAX = 100;

export function emptyTopo() {
  return { gen: 1, digits: 3, mode: 'random', paused: false, nets: [], routers: [], links: [], place: {}, nums: {} };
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

// src のコンピュータから、番号 to へ送ってみる
export function attempt(t, members, src, to) {
  const fail = (reason, path = []) => ({ ok: false, reason, dst: null, path });
  const net = t.place[src];
  if (t.paused) return fail('paused');
  if (!t.nums[src]) return fail('nonum');
  if (t.nums[src] === to) return fail('self');
  if (!net) return fail('nonet');
  const hit = members.filter((m) => t.nums[m.id] === to && t.place[m.id])
    .map((m) => ({ m, path: route(t, net, t.place[m.id]) }))
    .filter((v) => v.path)
    .sort((a, b) => a.path.length - b.path.length)[0];
  if (hit) return { ok: true, reason: '', dst: hit.m.id, path: hit.path };
  return fail(walk(t, net).size > 1 ? 'unreach' : 'local', [net]);
}

export function reasonText(reason, to) {
  return {
    paused: '今はチャットが止まっています。',
    nonum: 'あなたのコンピュータには、まだ番号がありません。',
    self: 'それは自分の番号です。',
    nonet: 'あなたのコンピュータは、まだどのネットワークにもつながっていません。',
    local: `あなたのネットワークの中に ${to} 番はいません。外へ出るルーターもありません。`,
    unreach: `ルーターをたどってさがしましたが、つながっている範囲に ${to} 番はいません。`,
  }[reason] || '送れませんでした。';
}

export function botReply(num, text) {
  return `ロボット ${num} 番です。「${[...text].slice(0, 30).join('')}」がとどきました！`;
}

// 生徒ひとりに見せる分だけを取り出す。ほかの人の番号と名前は入れない（となりの人に聞いてもらうため）
export function studentView(t, members, id) {
  const net = t.place[id] || null;
  const reach = net ? new Set(walk(t, net).keys()) : new Set();
  const me = members.find((m) => m.id === id);
  const placed = members.filter((m) => reach.has(t.place[m.id]));
  const sub = emptyTopo();
  sub.nets = t.nets.filter((n) => reach.has(n.id));
  sub.routers = t.routers.filter((r) => reach.has(r.id));
  sub.links = t.links.filter(([a, b]) => reach.has(a) && reach.has(b));
  const anon = placed.map((m, i) => ({ id: m.id === id ? 'me' : `p${i}`, name: '' }));
  placed.forEach((m, i) => { sub.place[anon[i].id] = t.place[m.id]; });
  if (t.nums[id]) sub.nums.me = t.nums[id];
  return {
    name: me ? me.name : '',
    num: t.nums[id] || null,
    digits: t.digits,
    gen: t.gen,
    paused: t.paused,
    net: net ? label(t, net) : null,
    reach: Math.max(0, placed.length - 1),
    total: Math.max(0, members.length - 1),
    nets: sub.nets.length,
    allNets: t.nets.length,
    topo: sub,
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
  let best = null;
  for (let top = 1; top <= Math.ceil(N / 2); top++) {
    const side = Math.ceil((N - 2 * top) / 2);
    const w = Math.max(top * W, side ? 2 * W + 340 : 0);
    const h = Math.max((side + 2) * H, 2 * H + 280);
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
  const hit = (px, py) => t.routers.some((r) => Math.hypot(r.x - px, r.y - py) < 92)
    || t.nets.some((n) => { const s = boxSize(c[n.id] || 0); return Math.abs(n.x - px) < s.w / 2 + 40 && py - n.y < s.h / 2 + 44 && n.y - py < s.h / 2 + 66; }); // 下には名前を書く分もあける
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
  const most = Math.max(1, ...Object.values(c));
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
  const used = new Set();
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
