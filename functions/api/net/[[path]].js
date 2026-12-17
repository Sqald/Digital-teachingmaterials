/*
 * 「インターネットをつくろう」（net-of-nets）の API（Cloudflare Pages Functions + D1）
 * 授業モードの授業コードと先生の鍵をそのまま使う（functions/api/classes）。
 *
 *   POST   /api/net/:code/join        生徒が参加 body: { name, r, c } → { id, token }
 *   GET    /api/net/:code/me          生徒の画面の中身（変わるまで最長 20 秒待ってから返す）
 *   POST   /api/net/:code/gateway     自分の出口の番号を決める body: { num }（空なら消す）
 *   POST   /api/net/:code/send        番号あてに送る body: { to, text }
 *   GET    /api/net/:code/all         先生の画面の中身（同じく待ってから返す）
 *   PUT    /api/net/:code/topo        つながりを変える（先生）
 *   POST   /api/net/:code/bots        練習用のロボットを足す（先生） body: { n }
 *   DELETE /api/net/:code/members/:id コンピュータをはずす（先生）
 *
 * とどくかどうかは、送るたびにサーバがつながり（topo）をたどって決める。
 * 待ってから返すのは、40 人が数秒おきに聞きに来るとリクエストの数が多くなりすぎるため。
 *
 * D1 は「読んだ行の数」に 1 日の上限がある。待っている間は 1.5 秒ごとに確かめるので、
 * 確かめる文（waitFor の中）では、人数やメッセージの数だけ行を読む COUNT・MAX を使わないこと。
 * メンバーが変わったかどうかは、net_rooms の mv（変わるたびに 1 ふえる数）だけを見る。
 * 名前とやりとりは、授業を終わるとき（または 12 時間後）に消える。
 */
import {
  CODE_RE, ensureSchema, findClass, isTeacher, json, publicState, randomHex, sha256,
} from '../classes/[[path]].js';
import { TEXT_MAX, deliver, botReply, cleanTopo, emptyTopo, label, reasonText, signature, studentView } from '../../../assets/netlab.js';

const WAIT_MS = 20000;
const TICK_MS = 1500;
const MEMBERS_MAX = 80;
const ONLINE_MS = 50000;
const SEEN_EVERY_MS = 15000;

let ready = null;
function ensureNet(db) {
  if (!ready) {
    ready = db.batch([
      `CREATE TABLE IF NOT EXISTS net_rooms (code TEXT PRIMARY KEY, topo TEXT NOT NULL, rev INTEGER NOT NULL)`,
      `CREATE TABLE IF NOT EXISTS net_members (
        id TEXT PRIMARY KEY, code TEXT NOT NULL, token_hash TEXT, name TEXT NOT NULL,
        r INTEGER, c INTEGER, bot INTEGER NOT NULL DEFAULT 0, seen INTEGER NOT NULL, at INTEGER NOT NULL)`,
      `CREATE INDEX IF NOT EXISTS net_members_auth ON net_members (code, token_hash)`,
      'DROP INDEX IF EXISTS net_members_code', // net_members_auth でまかなえる
      `CREATE TABLE IF NOT EXISTS net_messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL, gen INTEGER NOT NULL,
        src TEXT NOT NULL, dst TEXT, src_num TEXT, dst_num TEXT NOT NULL,
        text TEXT NOT NULL, path TEXT NOT NULL, reason TEXT NOT NULL, at INTEGER NOT NULL)`,
      `CREATE INDEX IF NOT EXISTS net_messages_dst ON net_messages (code, dst)`,
      `CREATE INDEX IF NOT EXISTS net_messages_src ON net_messages (code, src)`,
      `CREATE INDEX IF NOT EXISTS net_messages_code ON net_messages (code)`,
    ].map((q) => db.prepare(q)))
      // あとから足した列（すでにあればエラーになるので無視する）。info は ARP と経路表のようす、arp_key は覚えた住所
      .then(async () => {
        for (const col of ['info', 'arp_key']) await db.prepare(`ALTER TABLE net_messages ADD COLUMN ${col} TEXT`).run().catch(() => {});
        // gw は '番号をくばった回:出口の番号'、gw_at は決めた時刻
        for (const col of ['gw TEXT', 'gw_at INTEGER']) await db.prepare(`ALTER TABLE net_members ADD COLUMN ${col}`).run().catch(() => {});
        // mv はメンバーが変わった回数
        await db.prepare('ALTER TABLE net_rooms ADD COLUMN mv INTEGER').run().catch(() => {});
      }).catch((err) => { ready = null; throw err; });
  }
  return ready;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const bearer = (request) => ((request.headers.get('Authorization') || '').match(/^Bearer ([0-9a-f]{64})$/) || [])[1];

async function loadRoom(db, code) {
  const row = await db.prepare('SELECT topo, rev, mv FROM net_rooms WHERE code = ?').bind(code).first();
  return row ? { topo: { ...emptyTopo(), ...JSON.parse(row.topo) }, rev: row.rev, mv: row.mv || 0 } : { topo: emptyTopo(), rev: 0, mv: 0 };
}
async function loadMembers(db, code) {
  const { results } = await db.prepare('SELECT id, name, r, c, bot, seen, at, gw, gw_at FROM net_members WHERE code = ? ORDER BY at, id').bind(code).all();
  return results;
}

// メンバーが変わったしるし。メンバーを書きかえる文といっしょに batch で実行する
const bumpMembers = (db, code) => db.prepare(
  `INSERT INTO net_rooms (code, topo, rev, mv) VALUES (?, '{}', 0, 1) ON CONFLICT (code) DO UPDATE SET mv = COALESCE(mv, 0) + 1`
).bind(code);

// 同じ顔ぶれなら読み直さない（生徒 40 人が同時に取りに来ると、40 人 × 40 行になるため）。
// 最後に来た時刻（seen）は古いことがあるので、先生の画面には使わない
const kept = new Map();
async function keptMembers(db, cls, mv) {
  const key = `${cls.code}:${cls.created_at}`;
  const had = kept.get(key);
  if (had && had.mv === mv) return had.members;
  const members = await loadMembers(db, cls.code);
  if (kept.size > 20) kept.clear();
  kept.set(key, { mv, members });
  return members;
}

function publicMessage(m) {
  return {
    id: m.id, gen: m.gen, src: m.src, dst: m.dst, from: m.src_num, to: m.dst_num,
    text: m.text, path: JSON.parse(m.path), reason: m.reason, at: m.at, info: m.info ? JSON.parse(m.info) : {},
  };
}

// 生徒に返す形。相手のコンピュータの id は出さず、自分が送ったものかどうかだけ知らせる
function forStudent({ src, dst, info, ...m }, me) {
  const out = { ...info };
  if (out.arp) { out.arp = { ...out.arp }; if (!/^r/.test(out.arp.who || '')) delete out.arp.who; }
  return { ...m, info: out, mine: src === me };
}

async function readBody(request) {
  try {
    const b = await request.json();
    return b && typeof b === 'object' ? b : null;
  } catch {
    return null;
  }
}

const cleanText = (v, max) => [...String(v ?? '').replace(/[\u0000-\u001f\u007f‪-‮⁦-⁩]/g, ' ').trim()].slice(0, max).join('');

async function insertMember(db, code, { name, r = null, c = null, bot = 0, tokenHash = null, at = Date.now() }) {
  const id = randomHex(6);
  // 人数の上限は、数えるのと入れるのを 1 つの文でおこなう（同時に参加してもこえない）
  const [res] = await db.batch([db.prepare(
    `INSERT INTO net_members (id, code, token_hash, name, r, c, bot, seen, at)
     SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?8 WHERE (SELECT COUNT(*) FROM net_members WHERE code = ?2) < ?9`
  ).bind(id, code, tokenHash, name, r, c, bot, at, MEMBERS_MAX), bumpMembers(db, code)]);
  return res.meta.changes ? id : null;
}

async function join(db, request, code) {
  const b = await readBody(request);
  const name = cleanText(b && b.name, 10);
  if (!name) return json({ error: '名前を入れてください。' }, 400);
  const seat = (v) => (Number.isInteger(v) && v >= 1 && v <= 12 ? v : null);
  const token = randomHex(32);
  const r = seat(b.r), c = seat(b.c);
  const id = await insertMember(db, code, { name, r: r && c ? r : null, c: r && c ? c : null, tokenHash: await sha256(token) });
  if (!id) return json({ error: 'これ以上は参加できません。' }, 409);
  return json({ id, token }, 201);
}

async function findMember(db, request, code) {
  const token = bearer(request);
  if (!token) return null;
  return db.prepare('SELECT * FROM net_members WHERE code = ? AND token_hash = ?').bind(code, await sha256(token)).first();
}

const num = (url, key) => { const v = Number(url.searchParams.get(key)); return Number.isFinite(v) ? v : -1; };

// changed() が true になるか、時間がくるまで待つ
async function waitFor(changed, request) {
  const end = Date.now() + WAIT_MS;
  while (Date.now() < end && !request.signal?.aborted) {
    const s = await changed();
    if (s) return;
    await sleep(TICK_MS);
  }
}

async function me(db, request, code, member) {
  const url = new URL(request.url);
  const rev = num(url, 'rev'), last = Math.max(0, num(url, 'last')), cu = num(url, 'cls');
  const now = Date.now();
  if (now - member.seen > SEEN_EVERY_MS) await db.prepare('UPDATE net_members SET seen = ? WHERE id = ?').bind(now, member.id).run();
  await waitFor(async () => {
    const s = await db.prepare(
      `SELECT (SELECT updated_at FROM classes WHERE code = ?1) AS cu,
              (SELECT rev FROM net_rooms WHERE code = ?1) AS rev,
              (SELECT MAX(id) FROM net_messages WHERE code = ?1 AND dst = ?2) AS mx`
    ).bind(code, member.id).first();
    return s.cu !== cu || (s.rev || 0) !== rev || (s.mx || 0) > last;
  }, request);

  const cls = await findClass(db, code);
  if (!cls) return json({ error: 'not found' }, 404);
  const [room, msgs] = await Promise.all([
    loadRoom(db, code),
    db.prepare(
      `SELECT * FROM (SELECT * FROM net_messages WHERE code = ?1 AND dst = ?2 AND id > ?3
       UNION SELECT * FROM net_messages WHERE code = ?1 AND src = ?2 AND id > ?3) ORDER BY id DESC LIMIT 200`
    ).bind(code, member.id, last).all(),
  ]);
  const members = await keptMembers(db, cls, room.mv);
  if (!members.some((m) => m.id === member.id)) return json({ error: 'removed' }, 410);
  const list = msgs.results.reverse().map(publicMessage);
  return json({
    rev: room.rev,
    last: list.length ? list[list.length - 1].id : last,
    cls: publicState(cls),
    state: studentView(room.topo, members, member.id),
    msgs: list.map((m) => forStudent(m, member.id)),
  });
}

async function gateway(db, request, code, member) {
  const b = await readBody(request);
  const num = String((b && b.num) ?? '');
  if (!/^\d{0,8}$/.test(num)) return json({ error: '出口の番号は数字で入れてください。' }, 400);
  const { topo, rev } = await loadRoom(db, code);
  await db.batch([
    db.prepare('UPDATE net_members SET gw = ?, gw_at = ? WHERE id = ?').bind(num ? `${topo.gen}:${num}` : null, Date.now(), member.id),
    bumpMembers(db, code),
  ]);
  return json({ rev, state: studentView(topo, await loadMembers(db, code), member.id) });
}

async function send(db, request, cls, member) {
  const { code } = cls;
  const b = await readBody(request);
  const to = String((b && b.to) ?? '');
  const text = cleanText(b && b.text, TEXT_MAX);
  if (!/^\d{1,8}$/.test(to) || !text) return json({ error: '相手の番号とメッセージを入れてください。' }, 400);
  const now = Date.now();
  const many = await db.prepare('SELECT COUNT(*) AS n FROM (SELECT at FROM net_messages WHERE code = ? AND src = ? ORDER BY id DESC LIMIT 12) WHERE at > ?')
    .bind(code, member.id, now - 10000).first();
  if (many.n >= 12) return json({ error: '少し待ってから送ってください。' }, 429);

  const { topo, mv } = await loadRoom(db, code);
  const members = await keptMembers(db, cls, mv);
  const res = deliver(topo, members, member.id, to);
  if (!res.ok && ['paused', 'nonum', 'self', 'nonet', 'router'].includes(res.reason)) {
    return json({ error: reasonText(res.reason, to) }, 409);
  }
  const put = async (r, src, dest, body) => {
    if (r.info.arp) { // 前に同じ相手の住所を聞いていれば、もう聞かない
      r.info.arp.hit = !!r.arpKey && !!(await db.prepare('SELECT 1 AS x FROM net_messages WHERE code = ? AND src = ? AND gen = ? AND arp_key = ? LIMIT 1')
        .bind(code, src, topo.gen, r.arpKey).first());
    }
    return db.prepare(
      `INSERT INTO net_messages (code, gen, src, dst, src_num, dst_num, text, path, reason, at, info, arp_key)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING *`
    ).bind(code, topo.gen, src, r.dst, topo.nums[src], dest, body, JSON.stringify(r.path.map((id) => [id, label(topo, id)])), r.reason, now,
      JSON.stringify(r.info), r.arpKey || null).first();
  };

  const row = await put(res, member.id, to, text);
  const dst = res.ok && members.find((m) => m.id === res.dst);
  if (dst && dst.bot) { // 返事も同じように道をたどる。帰り道を知らないルーターがあれば、返事はとどかない
    const mine = topo.nums[member.id];
    await put(deliver(topo, members, dst.id, mine), dst.id, mine, botReply(to, text));
  }
  return json({ msg: forStudent(publicMessage(row), member.id) });
}

async function all(db, request, code) {
  const url = new URL(request.url);
  const rev = num(url, 'rev'), last = num(url, 'last'), cu = num(url, 'cls'), mem = num(url, 'mem');
  await waitFor(async () => {
    const s = await db.prepare(
      `SELECT (SELECT updated_at FROM classes WHERE code = ?1) AS cu,
              (SELECT rev FROM net_rooms WHERE code = ?1) AS rev,
              (SELECT mv FROM net_rooms WHERE code = ?1) AS mv,
              (SELECT MAX(id) FROM net_messages WHERE code = ?1) AS mx`
    ).bind(code).first();
    return s.cu !== cu || (s.rev || 0) !== rev || (s.mx || 0) > last || (s.mv || 0) !== mem;
  }, request);
  const cls = await findClass(db, code);
  if (!cls) return json({ error: 'not found' }, 404);
  const room = await loadRoom(db, code); // mv を先に読む（あとから変わった分は、次の確認で気づく）
  const [members, msgs] = await Promise.all([
    loadMembers(db, code),
    db.prepare('SELECT * FROM net_messages WHERE code = ? AND id > ? ORDER BY id DESC LIMIT 200').bind(code, Math.max(0, last)).all(),
  ]);
  const list = msgs.results.reverse().map(publicMessage);
  const now = Date.now();
  return json({
    rev: room.rev,
    topo: room.topo,
    cls: publicState(cls),
    mem: room.mv,
    last: list.length ? list[list.length - 1].id : Math.max(0, last),
    members: members.map(({ seen, bot, gw_at, ...m }) => ({ ...m, bot: !!bot, online: !!bot || now - seen < ONLINE_MS })),
    msgs: list,
  });
}

async function putTopo(db, request, code) {
  const topo = cleanTopo(await readBody(request));
  if (!topo) return json({ error: 'bad topo' }, 400);
  const old = await loadRoom(db, code);
  const step = old.rev === 0 || signature(old.topo) !== signature(topo) ? 1 : 0;
  const row = await db.prepare(
    `INSERT INTO net_rooms (code, topo, rev) VALUES (?1, ?2, 1)
     ON CONFLICT (code) DO UPDATE SET topo = ?2, rev = rev + ?3 RETURNING rev`
  ).bind(code, JSON.stringify(topo), step).first();
  return json({ rev: row.rev });
}

async function addBots(db, request, code) {
  const b = await readBody(request);
  const n = Math.max(1, Math.min(40, Math.floor(Number(b && b.n)) || 1));
  const now = Date.now();
  const had = (await loadMembers(db, code)).filter((m) => m.bot).length;
  let made = 0;
  for (; made < n; made++) {
    if (!(await insertMember(db, code, { name: `ロボ${had + made + 1}`, bot: 1, at: now + made }))) break;
  }
  return json({ made });
}

export async function onRequest({ request, env, params }) {
  if (!env.DB) return json({ error: 'D1 binding "DB" is not configured' }, 500);
  const db = env.DB;
  const [code, what, id, ...rest] = Array.isArray(params.path) ? params.path : [];
  if (!CODE_RE.test(code || '') || !what || rest.length) return json({ error: 'not found' }, 404);
  await ensureSchema(db);
  await ensureNet(db);
  const cls = await findClass(db, code);
  if (!cls) return json({ error: 'not found' }, 404);
  const op = `${request.method} ${what}`;

  if (op === 'POST join') return join(db, request, code);
  if (op === 'GET me' || op === 'POST send' || op === 'POST gateway') {
    const member = await findMember(db, request, code);
    if (!member) return json({ error: 'removed' }, 410);
    if (op === 'POST gateway') return gateway(db, request, code, member);
    return op === 'GET me' ? me(db, request, code, member) : send(db, request, cls, member);
  }

  if (!(await isTeacher(request, cls))) return json({ error: 'forbidden' }, 403);
  if (op === 'GET all') return all(db, request, code);
  if (op === 'PUT topo') return putTopo(db, request, code);
  if (op === 'POST bots') return addBots(db, request, code);
  if (op === 'DELETE members' && /^[0-9a-f]{12}$/.test(id || '')) {
    await db.batch([db.prepare('DELETE FROM net_members WHERE code = ? AND id = ?').bind(code, id), bumpMembers(db, code)]);
    return json({ ok: true });
  }
  return json({ error: 'not found' }, 404);
}
