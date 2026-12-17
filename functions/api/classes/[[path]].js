/*
 * 授業モードの API（Cloudflare Pages Functions + D1）
 *
 *   POST   /api/classes          授業をはじめる → { code, token }
 *   GET    /api/classes/:code    授業の状態     → { code, material, focus, view, updatedAt }
 *                                ?since=<updatedAt> を付けると、変わるまで最長 20 秒待ってから返す
 *   PUT    /api/classes/:code    状態を変える（先生のみ） body: { material?, focus?, view? }
 *
 * view は「授業の流れ」の今のステップ（assets/steps.js の viewOf の形）。
 * 中身はそのまま生徒の教材ページに渡す。教材を変えたときは、view を送らなければ空にする。
 *   DELETE /api/classes/:code    授業を終わる（先生のみ）
 *
 * 先生の操作には、授業をはじめたときに返す token を
 * Authorization: Bearer <token> で付ける。
 * D1 のバインディング名は DB。テーブルは最初のアクセスで自動作成する。
 */

export const CLASS_TTL_MS = 12 * 60 * 60 * 1000; // 授業コードの有効期限
export const CODE_RE = /^\d{6}$/;
const MATERIAL_RE = /^[a-z0-9-]{1,64}$/;
const WAIT_MS = 20000; // ?since を付けたときに待つ時間
const TICK_MS = 2000;
const VIEW_MAX = 8000; // view を JSON にしたときの最大の長さ

let schemaReady = null;

export function ensureSchema(db) {
  if (!schemaReady) {
    schemaReady = db
      .prepare(
        `CREATE TABLE IF NOT EXISTS classes (
          code TEXT PRIMARY KEY,
          token_hash TEXT NOT NULL,
          material TEXT,
          focus INTEGER NOT NULL DEFAULT 0,
          updated_at INTEGER NOT NULL,
          created_at INTEGER NOT NULL
        )`
      )
      .run()
      // あとから足した列（すでにあればエラーになるので無視する）
      .then(() => db.prepare('ALTER TABLE classes ADD COLUMN view TEXT').run().catch(() => {}))
      .catch((err) => {
        schemaReady = null;
        throw err;
      });
  }
  return schemaReady;
}

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function randomHex(bytes) {
  const arr = crypto.getRandomValues(new Uint8Array(bytes));
  return [...arr].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function randomCode() {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 900000;
  return String(100000 + n);
}

function parseView(text) {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export function publicState(row) {
  return {
    code: row.code,
    material: row.material ?? null,
    focus: !!row.focus,
    view: parseView(row.view),
    updatedAt: row.updated_at,
  };
}

export async function findClass(db, code) {
  const row = await db
    .prepare('SELECT * FROM classes WHERE code = ?')
    .bind(code)
    .first();
  if (!row || Date.now() - row.created_at > CLASS_TTL_MS) return null;
  return row;
}

export async function isTeacher(request, row) {
  const auth = request.headers.get('Authorization') || '';
  const m = auth.match(/^Bearer ([0-9a-f]{64})$/);
  return !!m && (await sha256(m[1])) === row.token_hash;
}

// 「インターネットをつくろう」（functions/api/net）の名前・やりとりも、授業といっしょに消す
async function purgeNet(db, where, value) {
  for (const t of ['net_messages', 'net_members', 'net_rooms']) {
    await db.prepare(`DELETE FROM ${t} WHERE ${where}`).bind(value).run().catch(() => {}); // まだ表がないとき
  }
}

async function createClass(db) {
  const now = Date.now();
  await db.prepare('DELETE FROM classes WHERE created_at < ?').bind(now - CLASS_TTL_MS).run();
  await purgeNet(db, 'code NOT IN (SELECT code FROM classes) AND 1 = ?', 1);
  const token = randomHex(32);
  const tokenHash = await sha256(token);
  for (let tries = 0; tries < 10; tries++) {
    const code = randomCode();
    const res = await db
      .prepare(
        'INSERT OR IGNORE INTO classes (code, token_hash, material, focus, updated_at, created_at) VALUES (?, ?, NULL, 0, ?, ?)'
      )
      .bind(code, tokenHash, now, now)
      .run();
    if (res.meta.changes === 1) {
      return json({ code, token, material: null, focus: false, view: null, updatedAt: now }, 201);
    }
  }
  return json({ error: '授業コードを作れませんでした。もう一度ためしてください。' }, 503);
}

async function updateClass(db, request, row) {
  if (!(await isTeacher(request, row))) return json({ error: 'forbidden' }, 403);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'bad request' }, 400);
  }
  let material = row.material;
  let focus = row.focus;
  let view = row.view ?? null;
  if ('material' in body) {
    if (body.material !== null && !(typeof body.material === 'string' && MATERIAL_RE.test(body.material))) {
      return json({ error: 'bad material' }, 400);
    }
    if (body.material !== material) view = null;
    material = body.material;
  }
  if ('view' in body) {
    if (body.view === null) {
      view = null;
    } else {
      if (typeof body.view !== 'object' || Array.isArray(body.view)) return json({ error: 'bad view' }, 400);
      view = JSON.stringify(body.view);
      if (view.length > VIEW_MAX) return json({ error: 'view too large' }, 400);
    }
  }
  if ('focus' in body) {
    if (typeof body.focus !== 'boolean') return json({ error: 'bad focus' }, 400);
    focus = body.focus ? 1 : 0;
  }
  const now = Date.now();
  await db
    .prepare('UPDATE classes SET material = ?, focus = ?, view = ?, updated_at = ? WHERE code = ?')
    .bind(material, focus, view, now, row.code)
    .run();
  return json(publicState({ ...row, material, focus, view, updated_at: now }));
}

async function deleteClass(db, request, row) {
  if (!(await isTeacher(request, row))) return json({ error: 'forbidden' }, 403);
  await db.prepare('DELETE FROM classes WHERE code = ?').bind(row.code).run();
  await purgeNet(db, 'code = ?', row.code);
  return json({ ok: true });
}

// 40 人が 3 秒おきに聞きに来ると、50 分で 4 万回（無料枠は 1 日 10 万回）になる。
// 変わるまで待ってから返して、回数を 6 分の 1 ほどにへらす
async function waitForChange(db, request, row, since) {
  const end = Date.now() + WAIT_MS;
  let now = row;
  while (now && now.updated_at === since && Date.now() < end && !request.signal?.aborted) {
    await new Promise((r) => setTimeout(r, TICK_MS));
    now = await findClass(db, row.code);
  }
  return now;
}

export async function onRequest({ request, env, params }) {
  if (!env.DB) return json({ error: 'D1 binding "DB" is not configured' }, 500);
  await ensureSchema(env.DB);

  const raw = params.path;
  const parts = Array.isArray(raw) ? raw : raw ? [raw] : [];
  const method = request.method;

  if (parts.length === 0) {
    if (method === 'POST') return createClass(env.DB);
    return json({ error: 'method not allowed' }, 405);
  }

  const code = parts[0];
  if (parts.length !== 1 || !CODE_RE.test(code)) return json({ error: 'not found' }, 404);

  let row = await findClass(env.DB, code);
  const since = Number(new URL(request.url).searchParams.get('since'));
  if (row && method === 'GET' && since) row = await waitForChange(env.DB, request, row, since);
  if (!row) return json({ error: 'not found' }, 404);

  if (method === 'GET') return json(publicState(row));
  if (method === 'PUT') return updateClass(env.DB, request, row);
  if (method === 'DELETE') return deleteClass(env.DB, request, row);
  return json({ error: 'method not allowed' }, 405);
}
