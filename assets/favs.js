'use strict';

/*
 * お気に入り（★）。トップページ・各教材ページ・先生パネルで共通。
 *
 * 保存場所：この端末のブラウザの中だけ（localStorage と Cookie の両方に同じものを書く）。サーバには何も送らない・保存しない。
 *   - localStorage（dtm-favs）がおもな保存場所。容量が大きく、通信のたびにサーバへ送られることもない。
 *   - Cookie（dtm_favs）は予備。localStorage が使えないブラウザや、localStorage だけ消えたときに読む。
 *     Cookie は 1 つ 4KB までなので、入りきらないときは書かない（localStorage だけになる）。
 * 引き継ぎ：お気に入りの一覧を「引き継ぎコード」（fav1.…）という 1 行の文字列にする。
 *   ほかの端末で貼りつけると取りこめる。リンク（…/#fav=コード）でも渡せる。# のあとはサーバに送られない。
 *
 * 使い方：window.Favs.has(id) / toggle(id) / list() / on(fn) / encode() / decode(text) / merge(ids) / replace(ids)
 *        window.Favs.panel(箱の要素, { link: 引き継ぎリンクの行き先 }) で「引き継ぎ」の画面をつくる
 *        window.Favs.starButton(id) で ★ ボタンをつくる
 */
(function () {
  if (window.Favs) return;
  const LS_KEY = 'dtm-favs';
  const COOKIE = 'dtm_favs';
  const OLD_TEACHER_KEY = 'dtm-teacher-favs'; // 先生パネルだけにあったころのお気に入り
  const ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
  const CODE_RE = /fav1\.([zp])\.([A-Za-z0-9_-]+)\.([0-9a-z]{2})/;
  const listeners = new Set();

  const clean = (ids) => { const out = []; const seen = new Set(); for (const v of ids || []) { const id = String(v).trim().toLowerCase(); if (ID_RE.test(id) && !seen.has(id)) { seen.add(id); out.push(id); } } return out; };

  function readCookie() {
    const m = document.cookie.match(/(?:^|;\s*)dtm_favs=([^;]*)/);
    if (!m) return null;
    try { const v = decodeURIComponent(m[1]); return v ? v.split('.') : []; } catch { return null; }
  }
  function writeCookie(ids) {
    const v = encodeURIComponent(ids.join('.'));
    const secure = location.protocol === 'https:' ? '; Secure' : '';
    // 400 日はブラウザが認める一番長い期間。開くたびに書き直すので、使っていれば消えない
    if (ids.length && v.length < 3800) document.cookie = `${COOKIE}=${v}; Path=/; Max-Age=34560000; SameSite=Lax${secure}`;
    else document.cookie = `${COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
  }
  function readLS() { try { const s = localStorage.getItem(LS_KEY); return s === null ? null : JSON.parse(s); } catch { return null; } }

  function load() {
    let ids = readLS();
    if (!Array.isArray(ids)) ids = readCookie() || [];
    ids = clean(ids);
    // 先生パネルの古いお気に入りを 1 回だけ取りこむ
    try {
      const old = JSON.parse(localStorage.getItem(OLD_TEACHER_KEY));
      if (Array.isArray(old)) { ids = clean([...ids, ...old]); localStorage.removeItem(OLD_TEACHER_KEY); }
    } catch { /* そのまま */ }
    return ids;
  }
  let favs = load();
  function save() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(favs)); } catch { /* Cookie だけで続ける */ }
    try { writeCookie(favs); } catch { /* そのまま */ }
    listeners.forEach((fn) => { try { fn(favs.slice()); } catch { /* ほかの部品は動かす */ } });
  }
  save(); // Cookie の期限をのばす・古いお気に入りの取りこみを書きこむ

  // ほかのタブで変えたときも合わせる
  window.addEventListener('storage', (e) => {
    if (e.key !== LS_KEY) return;
    favs = clean(readLS() || []);
    listeners.forEach((fn) => fn(favs.slice()));
  });

  // ---------- 引き継ぎコード ----------
  const b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64 = (s) => { const t = s.replace(/-/g, '+').replace(/_/g, '/'); const bin = atob(t + '==='.slice((t.length + 3) % 4)); return Uint8Array.from(bin, (c) => c.charCodeAt(0)); };
  const sum = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1296; return h.toString(36).padStart(2, '0'); };
  async function pipe(bytes, Stream) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new Stream('deflate-raw'))).arrayBuffer()); }

  // お気に入り → 「fav1.z.…」（z は縮めたもの、p は縮めていないもの）。最後の 2 文字は打ちまちがいを見つけるため
  async function encode(ids = favs) {
    const raw = new TextEncoder().encode(clean(ids).join(','));
    let kind = 'p', body = raw;
    if (typeof CompressionStream === 'function') { try { const z = await pipe(raw, CompressionStream); if (z.length < raw.length) { kind = 'z'; body = z; } } catch { /* 縮めずに出す */ } }
    const data = b64(body);
    return `fav1.${kind}.${data}.${sum(kind + data)}`;
  }
  // 文字列（コードそのもの、またはコードの入ったリンク）→ お気に入りの配列。読めなければエラー
  async function decode(text) {
    const m = String(text || '').replace(/\s+/g, '').match(CODE_RE);
    if (!m) throw new Error('引き継ぎコードが見つかりません。「fav1.」で始まる文字列を全部貼りつけてください。');
    const [, kind, data, cs] = m;
    if (sum(kind + data) !== cs) throw new Error('コードが途中で切れているか、まちがっています。もう一度コピーしてください。');
    let bytes;
    try { bytes = unb64(data); } catch { throw new Error('コードが読めません。'); }
    if (kind === 'z') {
      if (typeof DecompressionStream !== 'function') throw new Error('このブラウザではこのコードを読めません。新しいブラウザで開いてください。');
      try { bytes = await pipe(bytes, DecompressionStream); } catch { throw new Error('コードが読めません。'); }
    }
    const s = new TextDecoder().decode(bytes);
    return s ? clean(s.split(',')) : [];
  }

  const api = {
    list: () => favs.slice(),
    has: (id) => favs.includes(id),
    count: () => favs.length,
    toggle(id) { if (!ID_RE.test(id)) return false; if (favs.includes(id)) favs = favs.filter((v) => v !== id); else favs = [id, ...favs]; save(); return favs.includes(id); },
    merge(ids) { const before = favs.length; favs = clean([...favs, ...ids]); save(); return favs.length - before; },
    replace(ids) { favs = clean(ids); save(); },
    clear() { favs = []; save(); },
    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    encode,
    decode,
    // リンクの # にコードがついていれば返す（読んだら # を消す）
    takeFromHash() {
      const m = location.hash.match(/[#&]fav=([^&]+)/);
      if (!m) return null;
      try { history.replaceState(null, '', location.pathname + location.search); } catch { /* そのまま */ }
      try { return decodeURIComponent(m[1]); } catch { return m[1]; }
    },
  };

  // ---------- ★ ボタン ----------
  function starButton(id, opts = {}) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = opts.className || 'fav-star';
    const paint = () => {
      const on = api.has(id);
      b.textContent = opts.label ? (on ? '★ お気に入り' : '☆ お気に入り') : on ? '★' : '☆';
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
      b.title = on ? 'お気に入りからはずす' : 'お気に入りにする（この端末に保存）';
      b.setAttribute('aria-label', `${opts.name || id}を${b.title}`);
    };
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); api.toggle(id); });
    api.on(paint);
    paint();
    return b;
  }
  api.starButton = starButton;

  // ---------- 見た目（どのページでも使えるように、ここで足す） ----------
  const css = `
.fav-star{border:0;background:transparent;cursor:pointer;font-size:1.35rem;line-height:1;color:#b8c0c8;padding:4px 6px;border-radius:8px}
.fav-star:hover{background:rgba(0,0,0,.05);color:#c99a1c}.fav-star.on{color:#e0a800}
.fav-head-btn{margin-left:auto;border:1px solid var(--line,#dde2e7);background:var(--panel,#fff);border-radius:999px;padding:6px 12px;font-size:.9rem;cursor:pointer;white-space:nowrap;color:var(--ink-soft,#5b6672)}
.fav-head-btn.on{color:#9a6b00;border-color:#e0c060;background:#fff8dc;font-weight:700}
.fav-panel{border:1px solid var(--line,#dde2e7);border-radius:12px;background:var(--panel,#fff);padding:12px 14px;font-size:.9rem;line-height:1.6}
.fav-panel h3{margin:0 0 4px;font-size:1rem}.fav-panel p{margin:4px 0;color:var(--ink-soft,#5b6672);font-size:.85rem}
.fav-panel .fav-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0}
.fav-panel input[type=text]{flex:1 1 220px;min-width:0;font:inherit;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:.85rem;padding:6px 8px;border:1px solid var(--line,#dde2e7);border-radius:8px}
.fav-panel button{font:inherit;font-size:.85rem;padding:5px 12px;border:1px solid var(--line,#dde2e7);border-radius:999px;background:var(--panel,#fff);cursor:pointer}
.fav-panel button.primary{background:var(--accent,#1f6fd1);border-color:var(--accent,#1f6fd1);color:#fff;font-weight:700}
.fav-panel button.danger{color:#b4471a}
.fav-panel .fav-status{min-height:1.4em;font-weight:700}.fav-panel .fav-status.ok{color:#23885b}.fav-panel .fav-status.ng{color:#b4471a}
.fav-panel .fav-label{font-size:.8rem;color:var(--ink-soft,#5b6672);font-weight:700;margin-top:8px}
.fav-panel .fav-qr{margin-top:6px}.fav-panel .fav-qr img,.fav-panel .fav-qr canvas{width:120px;height:120px}
.fav-incoming{background:#fff8dc;border:1px solid #e0c060;border-radius:10px;padding:8px 10px;margin-bottom:8px}`;
  const st = document.createElement('style');
  st.textContent = css;
  (document.head || document.documentElement).append(st);

  // ---------- 引き継ぎの画面 ----------
  async function copy(text, input) {
    try { await navigator.clipboard.writeText(text); return true; } catch {
      if (input) { input.focus(); input.select(); try { return document.execCommand('copy'); } catch { return false; } }
      return false;
    }
  }
  function el(tag, attrs = {}, text) { const e = document.createElement(tag); Object.entries(attrs).forEach(([k, v]) => { if (k === 'class') e.className = v; else e.setAttribute(k, v); }); if (text !== undefined) e.textContent = text; return e; }

  function panel(box, opts = {}) {
    const linkBase = opts.link || `${location.origin}/`;
    box.classList.add('fav-panel');
    box.textContent = '';
    const incoming = el('div', { class: 'fav-incoming', hidden: '' });
    const head = el('h3', {}, '★ お気に入りの引き継ぎ');
    const note = el('p', {}, 'お気に入りは、この端末のブラウザの中だけに保存しています（サーバには送りません）。ほかの端末やブラウザで使うときは、下の「引き継ぎコード」かリンクを使ってください。');
    const countP = el('p');
    const codeIn = el('input', { type: 'text', readonly: '', 'aria-label': '引き継ぎコード' });
    const codeBtn = el('button', { type: 'button' }, 'コードをコピー');
    const linkIn = el('input', { type: 'text', readonly: '', 'aria-label': '引き継ぎリンク' });
    const linkBtn = el('button', { type: 'button' }, 'リンクをコピー');
    const qr = el('div', { class: 'fav-qr' });
    const pasteIn = el('input', { type: 'text', placeholder: 'ここに引き継ぎコード（またはリンク）を貼りつけ', 'aria-label': '取りこむ引き継ぎコード' });
    const addBtn = el('button', { type: 'button', class: 'primary' }, '今のお気に入りに足す');
    const repBtn = el('button', { type: 'button' }, '置きかえる');
    const clrBtn = el('button', { type: 'button', class: 'danger' }, 'お気に入りを全部消す');
    const status = el('div', { class: 'fav-status', role: 'status' });
    const row = (...kids) => { const r = el('div', { class: 'fav-row' }); r.append(...kids); return r; };
    box.append(incoming, head, note, countP,
      el('div', { class: 'fav-label' }, 'この端末のお気に入りを渡す'), row(codeIn, codeBtn), row(linkIn, linkBtn), qr,
      el('div', { class: 'fav-label' }, 'ほかの端末のお気に入りを取りこむ'), row(pasteIn, addBtn, repBtn), status, row(clrBtn));

    const say = (msg, ok) => { status.textContent = msg; status.className = `fav-status ${ok ? 'ok' : 'ng'}`; };
    let ver = 0;
    async function refresh() {
      const my = ++ver, n = api.count();
      const code = await encode();
      if (my !== ver) return;
      countP.textContent = n ? `いま ${n} 件をお気に入りにしています。${opts.countNote || ''}` : 'まだお気に入りはありません。教材の ☆ をおすと追加できます。';
      codeIn.value = n ? code : '';
      linkIn.value = n ? `${linkBase}#fav=${code}` : '';
      codeBtn.disabled = linkBtn.disabled = clrBtn.disabled = !n;
      qr.textContent = '';
      if (n && window.QRCode && opts.qr !== false) { try { new window.QRCode(qr, { text: linkIn.value, width: 120, height: 120, correctLevel: window.QRCode.CorrectLevel.L }); } catch { /* QR は出せなくてもよい */ } }
    }
    codeBtn.addEventListener('click', async () => say((await copy(codeIn.value, codeIn)) ? 'コードをコピーしました。ほかの端末で貼りつけてください。' : 'コピーできませんでした。コードを選んでコピーしてください。', true));
    linkBtn.addEventListener('click', async () => say((await copy(linkIn.value, linkIn)) ? 'リンクをコピーしました。ほかの端末で開くと取りこめます。' : 'コピーできませんでした。リンクを選んでコピーしてください。', true));
    async function take(mode, text) {
      try {
        const ids = await decode(text);
        if (mode === 'add') { const n = api.merge(ids); say(`${ids.length} 件を読みこみ、${n} 件を新しく追加しました。`, true); }
        else { api.replace(ids); say(`お気に入りを ${ids.length} 件に置きかえました。`, true); }
        pasteIn.value = '';
        return true;
      } catch (e) { say(e.message, false); return false; }
    }
    addBtn.addEventListener('click', () => take('add', pasteIn.value));
    repBtn.addEventListener('click', () => take('replace', pasteIn.value));
    // 消すときは、もう一度おしてもらう（まちがって消さないように）
    let armed = 0;
    clrBtn.addEventListener('click', () => {
      if (Date.now() - armed < 4000) { api.clear(); armed = 0; clrBtn.textContent = 'お気に入りを全部消す'; say('お気に入りを全部消しました。', true); return; }
      armed = Date.now(); clrBtn.textContent = '本当に消す？（もう一度おす）';
      setTimeout(() => { if (armed && Date.now() - armed >= 4000) { armed = 0; clrBtn.textContent = 'お気に入りを全部消す'; } }, 4100);
    });

    // リンク（#fav=…）から来たとき：勝手に置きかえず、どうするか選んでもらう
    const fromHash = opts.hash === false ? null : api.takeFromHash();
    if (fromHash) {
      decode(fromHash).then((ids) => {
        incoming.hidden = false;
        incoming.textContent = '';
        incoming.append(el('div', {}, `リンクからお気に入り ${ids.length} 件を受け取りました。この端末のお気に入りにどう取りこむ？`));
        const a = el('button', { type: 'button', class: 'primary' }, '今のお気に入りに足す'), r = el('button', { type: 'button' }, '置きかえる'), x = el('button', { type: 'button' }, '取りこまない');
        const done = () => { incoming.hidden = true; };
        a.addEventListener('click', async () => { await take('add', fromHash); done(); });
        r.addEventListener('click', async () => { await take('replace', fromHash); done(); });
        x.addEventListener('click', done);
        incoming.append(row(a, r, x));
        if (opts.onIncoming) opts.onIncoming();
      }).catch((e) => { incoming.hidden = false; incoming.textContent = `リンクのお気に入りを読めませんでした：${e.message}`; if (opts.onIncoming) opts.onIncoming(); });
    }
    api.on(refresh);
    refresh();
  }
  api.panel = panel;

  window.Favs = api;
})();
