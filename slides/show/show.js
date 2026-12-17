'use strict';

// スライドを見せる画面（発表・発表者の画面・印刷）。スライドの作り方と URL は assets/deck.js を見る。

(async function () {
  const D = window.Deck, $ = (id) => document.getElementById(id), { mk } = D;
  const params = new URLSearchParams(location.search);
  const stage = $('stage'), view = $('view');

  const deck = await D.fromParams(params);
  if (!deck) {
    view.textContent = '';
    const p = mk('p', 'msg', 'このスライドは見つかりませんでした。自分で作ったスライドは、作った端末のブラウザの中だけにあります。');
    const a = mk('a', '', 'スライドの一覧へ'); a.href = '/slides/';
    p.append(mk('br'), a);
    view.append(p);
    $('bar').hidden = true;
    return;
  }
  document.title = `${deck.title} | スライド`;
  const slides = deck.slides;

  if (params.has('print')) { printView(); return; }
  if (params.has('presenter')) { presenterView(params.get('presenter')); return; }

  // ---------- 発表 ----------
  const channel = `s${D.uid()}`, chan = 'BroadcastChannel' in window ? new BroadcastChannel(`dtm-show-${channel}`) : null;
  const tools = new D.ToolLayer(stage, { onKey: key });
  const ink = new Map(); // スライドごとの書きこみ
  let at = -1, shown = 0, reveals = [], big = false, pen = false, shownTool = null;

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 1280 720');
  svg.classList.add('pen');

  function resize() {
    const s = Math.min(view.clientWidth / D.W, view.clientHeight / D.H);
    stage.style.transform = `translate(${(view.clientWidth - D.W * s) / 2}px, ${(view.clientHeight - D.H * s) / 2}px) scale(${s})`;
  }
  new ResizeObserver(resize).observe(view);

  // 「次へ」で順に出すもの：順番のついた物（build）と、[[答え]]
  function findReveals(root, slide) {
    const els = D.elements(slide), node = (o) => root.querySelector(`[data-key="${CSS.escape(o.key)}"]`), out = [];
    const blanks = (n) => [...n.querySelectorAll('.dk-blank')].map((b) => ({ on: () => b.classList.remove('closed'), off: () => b.classList.add('closed'), b }));
    for (const o of els) { const n = node(o); if (n && !o.build) out.push(...blanks(n)); }
    for (const o of els.filter((x) => x.build > 0).sort((a, b) => a.build - b.build)) {
      const n = node(o);
      if (!n) continue;
      const step = { n: o.build, list: [n] }, last = out[out.length - 1];
      if (last && last.n === o.build && last.list) { last.list.push(n); continue; } // 同じ番号はいっしょに出す
      out.push({ ...step, on() { this.list.forEach((x) => x.classList.remove('dk-off')); }, off() { this.list.forEach((x) => x.classList.add('dk-off')); } });
      out.push(...blanks(n));
    }
    return out;
  }
  const paint = () => reveals.forEach((r, i) => (i < shown ? r.on() : r.off()));

  const toolsOf = (s) => (s ? D.elements(s).filter((o) => o.type === 'tool' && o.ref && o.ref.tool) : []);

  function go(i, all = false) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    if (i === at) return;
    const s = slides[i];
    at = i; big = false;
    const old = stage.querySelector(':scope > .dk-slide');
    if (old) old.remove();
    const root = D.render(s, deck, { mode: 'show', closed: true, no: i + 1 });
    stage.prepend(root);
    stage.append(svg);
    stage.classList.toggle('fade', deck.trans === 'fade');
    stage.style.background = getComputedStyle(root).backgroundColor;
    D.fit(root);
    reveals = findReveals(root, s);
    shown = all ? reveals.length : 0;
    paint();
    const next = [...new Set([...toolsOf(slides[i + 1]), ...toolsOf(slides[i + 2])].map((o) => o.ref.tool))].slice(0, 1);
    shownTool = toolsOf(s)[0] || null;
    tools.show(s.id, toolsOf(s), next);
    for (const f of tools.pool.values()) f.box.classList.remove('big');
    $('toolBtn').hidden = !shownTool;
    $('toolBtn').textContent = '教材を大きく';
    drawInk();
    const url = new URL(location.href);
    url.hash = String(i + 1);
    history.replaceState(null, '', url);
    status();
    push();
  }
  function next() { if (shown < reveals.length) { shown++; paint(); status(); } else go(at + 1); }
  function prev() { if (shown > 0) { shown--; paint(); status(); } else go(at - 1, true); }
  function status() {
    $('pageBtn').textContent = `${at + 1} / ${slides.length}`;
    $('prevBtn').disabled = at === 0 && shown === 0;
    $('nextBtn').disabled = at === slides.length - 1 && shown >= reveals.length;
    if (chan) chan.postMessage({ at, shown });
  }

  function toggleBig() {
    if (!shownTool) return;
    const f = tools.pool.get(shownTool.ref.tool);
    if (!f) return;
    big = !big;
    f.box.classList.toggle('big', big);
    tools.place(f, big ? { ...shownTool, x: 0, y: 0, w: D.W, h: D.H, rot: 0 } : shownTool);
    $('toolBtn').textContent = big ? 'もどす' : '教材を大きく';
  }

  // ---------- 書きこみ ----------
  function drawInk() {
    svg.textContent = '';
    for (const d of ink.get(at) || []) { const p = document.createElementNS(svg.namespaceURI, 'path'); p.setAttribute('d', d); svg.append(p); }
    $('clearBtn').hidden = !(ink.get(at) || []).length;
  }
  function setPen(on) { pen = on; svg.classList.toggle('on', on); $('penBtn').setAttribute('aria-pressed', String(on)); }
  svg.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    e.preventDefault();
    svg.setPointerCapture(e.pointerId);
    const pt = (ev) => { const r = svg.getBoundingClientRect(); return `${((ev.clientX - r.left) * D.W / r.width).toFixed(1)} ${((ev.clientY - r.top) * D.H / r.height).toFixed(1)}`; };
    let d = `M${pt(e)}l0 .1`;
    const p = document.createElementNS(svg.namespaceURI, 'path');
    p.setAttribute('d', d);
    svg.append(p);
    const move = (ev) => { d += `L${pt(ev)}`; p.setAttribute('d', d); };
    const up = () => {
      svg.removeEventListener('pointermove', move); svg.removeEventListener('pointerup', up); svg.removeEventListener('pointercancel', up);
      ink.set(at, [...(ink.get(at) || []), d]);
      $('clearBtn').hidden = false;
    };
    svg.addEventListener('pointermove', move); svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
  });

  // ---------- 生徒の画面にも、同じ教材とステップを出す（授業モード） ----------
  const SYNC_KEY = 'dtm-flow-sync', cls = window.Steps.teacherClass();
  let sending = false, waiting = null, sentKey = '';
  if (cls) {
    $('syncWrap').hidden = false;
    $('syncText').textContent = `生徒の画面にも出す（授業 ${cls.code}）`;
    try { $('sync').checked = localStorage.getItem(SYNC_KEY) === '1'; } catch { /* 既定はオフ */ }
    $('sync').addEventListener('change', () => {
      try { localStorage.setItem(SYNC_KEY, $('sync').checked ? '1' : '0'); } catch { /* そのまま */ }
      sentKey = '';
      push();
    });
  }
  function push() {
    if (!cls || !$('sync').checked || !shownTool) return;
    const s = slides[at], ref = shownTool.ref;
    const words = (v) => (typeof v === 'string' ? v.replace(/\*\*|==|\[\[|\]\]|⁠/g, '') : '');
    const key = `${s.id}`;
    if (key === sentKey) return;
    sentKey = key;
    waiting = { material: ref.tool, view: { flow: 'deck', step: ref.step || 0, count: ref.count || 0, title: words(s.data.title), message: words(s.data.body), values: ref.values || {}, at: Date.now() } };
    send();
  }
  // 早くめくったときは、とちゅうを飛ばして最後の 1 つだけ送る
  async function send() {
    if (sending) return;
    sending = true;
    const st = $('syncStatus');
    while (waiting) {
      const body = waiting;
      waiting = null;
      st.textContent = '送信中…'; st.classList.remove('bad');
      try {
        const res = await fetch(`/api/classes/${cls.code}`, { method: 'PUT', cache: 'no-store', headers: { Authorization: `Bearer ${cls.token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        if (!res.ok) throw new Error(res.status === 404 ? '授業は終わっています' : '生徒に送れませんでした');
        st.textContent = '生徒に送りました';
      } catch (err) {
        st.textContent = err.message === '授業は終わっています' ? err.message : '生徒に送れませんでした';
        st.classList.add('bad');
        sentKey = '';
      }
    }
    sending = false;
  }

  // ---------- 操作 ----------
  function black(on = $('black').hidden) { $('black').hidden = !on; }
  function full() {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
  }
  function overview(on = $('over').hidden) {
    const o = $('over');
    o.textContent = '';
    o.hidden = !on;
    if (!on) return;
    slides.forEach((s, i) => {
      const b = mk('button', i === at ? 'now' : '');
      b.type = 'button';
      b.setAttribute('aria-label', `${i + 1} 枚目`);
      b.append(D.mini(s, deck, i + 1, { closed: true }));
      b.addEventListener('click', () => { overview(false); go(i); });
      o.append(b);
    });
    const now = o.querySelector('.now');
    if (now) { now.focus(); now.scrollIntoView({ block: 'center' }); }
  }
  // inTool：教材の中で押されたキー。矢印などは教材が使うので、ページ送りのキーだけ受け取る
  function key(e, inTool = false) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'PageDown' || e.key === 'PageUp') { e.preventDefault(); if (e.key === 'PageDown') next(); else prev(); return; }
    if (inTool || $('help').open) return;
    if (!$('over').hidden) { if (e.key === 'Escape' || e.key === 'o') overview(false); return; }
    const onButton = /^(BUTTON|A|INPUT)$/.test((e.target && e.target.tagName) || '');
    if (onButton && (e.key === ' ' || e.key === 'Enter')) return;
    const act = {
      ArrowRight: next, ArrowDown: next, ' ': next, Enter: next, ArrowLeft: prev, ArrowUp: prev, Backspace: prev,
      Home: () => go(0), End: () => go(slides.length - 1),
      f: full, b: () => black(), '.': () => black(), o: () => overview(), t: toggleBig, p: () => setPen(!pen), '?': () => $('help').showModal(),
      Escape: () => { if (big) toggleBig(); setPen(false); black(false); },
    }[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (act) { e.preventDefault(); act(); }
  }
  document.addEventListener('keydown', key);
  $('prevBtn').addEventListener('click', prev);
  $('nextBtn').addEventListener('click', next);
  $('pageBtn').addEventListener('click', () => overview(true));
  $('toolBtn').addEventListener('click', toggleBig);
  $('penBtn').addEventListener('click', () => setPen(!pen));
  $('clearBtn').addEventListener('click', () => { ink.delete(at); drawInk(); });
  $('fullBtn').addEventListener('click', full);
  $('helpBtn').addEventListener('click', () => $('help').showModal());
  $('black').addEventListener('click', () => black(false));
  $('closeBtn').href = params.get('d') && params.get('from') === 'edit' ? `/slides/edit/?d=${params.get('d')}` : '/slides/';
  stage.addEventListener('click', (e) => {
    if (Date.now() - swiped < 400) return;
    const b = e.target.closest('.dk-blank.closed');
    if (b) { b.classList.remove('closed'); return; }
    if (!shownTool && !pen) next(); // 教材のあるスライドでは、まちがえて進まないようにする
  });
  // 指でめくる
  let touch = null, swiped = 0;
  stage.addEventListener('pointerdown', (e) => { touch = e.pointerType === 'touch' && !pen ? e.clientX : null; });
  stage.addEventListener('pointerup', (e) => {
    if (touch === null || Math.abs(e.clientX - touch) < 60) return;
    if (e.clientX < touch) next(); else prev();
    swiped = Date.now();
  });
  let idle = 0;
  document.addEventListener('pointermove', () => {
    document.documentElement.classList.add('active');
    clearTimeout(idle);
    idle = setTimeout(() => document.documentElement.classList.remove('active'), 2000);
  });

  $('presBtn').addEventListener('click', () => {
    const p = new URLSearchParams(params);
    p.set('presenter', channel);
    window.open(`/slides/show/?${p}`, `dtm-presenter-${channel}`, 'width=1000,height=720');
  });
  if (!chan) $('presBtn').hidden = true;
  else {
    chan.onmessage = (e) => {
      const c = e.data && e.data.cmd;
      if (c === 'hello') status(); else if (c === 'next') next(); else if (c === 'prev') prev(); else if (c === 'black') black();
    };
  }
  window.addEventListener('hashchange', () => go(Number(location.hash.slice(1)) - 1 || 0));
  resize();
  go(Number(location.hash.slice(1)) - 1 || 0);

  // ---------- 発表者の画面 ----------
  function presenterView(id) {
    const ch = new BroadcastChannel(`dtm-show-${id}`);
    document.title = `発表者の画面：${deck.title}`;
    document.body.className = 'presenter';
    document.body.textContent = '';
    const now = mk('div', 'now'), nxt = mk('div', 'nxt'), notes = mk('div', 'notes'), ctl = mk('div', 'ctl');
    const btn = (t, cmd) => { const b = mk('button', '', t); b.type = 'button'; b.addEventListener('click', () => ch.postMessage({ cmd })); return b; };
    const time = mk('span', 'time', '0:00'), clock = mk('span'), page = mk('span');
    const reset = mk('button', '', '時間を 0 にもどす');
    let start = Date.now();
    reset.type = 'button';
    reset.addEventListener('click', () => { start = Date.now(); tick(); });
    const tick = () => {
      const s = Math.floor((Date.now() - start) / 1000);
      time.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      clock.textContent = new Date().toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
    };
    tick(); setInterval(tick, 500);
    ctl.append(btn('◀ 前へ', 'prev'), btn('次へ ▶', 'next'), btn('画面を黒く', 'black'), page, mk('span', 'gap'), clock, time, reset);
    document.body.append(now, nxt, notes, ctl);
    let cur = -1;
    ch.onmessage = (e) => {
      const i = e.data && e.data.at;
      if (!Number.isInteger(i) || !slides[i] || i === cur) return;
      cur = i;
      page.textContent = `${i + 1} / ${slides.length}`;
      now.textContent = nxt.textContent = '';
      now.append(mk('h2', '', 'いまのスライド'), D.mini(slides[i], deck, i + 1));
      nxt.append(mk('h2', '', slides[i + 1] ? '次のスライド' : 'これで終わり'));
      if (slides[i + 1]) nxt.append(D.mini(slides[i + 1], deck, i + 2));
      notes.textContent = slides[i].notes || '（メモはありません）';
      notes.scrollTop = 0;
    };
    document.addEventListener('keydown', (e) => {
      const cmd = { ArrowRight: 'next', PageDown: 'next', ' ': 'next', ArrowLeft: 'prev', PageUp: 'prev', b: 'black' }[e.key];
      if (cmd && e.target.tagName !== 'BUTTON') { e.preventDefault(); ch.postMessage({ cmd }); }
    });
    ch.postMessage({ cmd: 'hello' });
  }

  // ---------- 印刷 ----------
  function printView() {
    document.body.className = 'print';
    document.body.textContent = '';
    const head = mk('div', 'print-head'), box = mk('div'), size = mk('style');
    const go2 = mk('button', '', '印刷する・PDF にする');
    go2.type = 'button';
    go2.addEventListener('click', () => window.print());
    const check = (text, on) => { const l = mk('label'), c = mk('input'); c.type = 'checkbox'; c.checked = on; l.append(c, ` ${text}`); c.addEventListener('change', draw); head.append(l); return c; };
    head.append(go2);
    const ans = check('答えを見せる', false), memo = check('先生用のメモを付ける', false);
    const light = check('白い色で印刷する（インクの節約）', ['board', 'night'].includes(deck.theme)), theme = deck.theme;
    head.append(mk('span', '', '教材の画面は、図と URL で出ます。'));
    document.head.append(size);
    document.body.append(head, box);
    function draw() {
      deck.theme = light.checked ? 'white' : theme;
      box.textContent = '';
      size.textContent = memo.checked ? '@page { size: A4 portrait; margin: 10mm; }' : '@page { size: 1280px 720px; margin: 0; }';
      slides.forEach((s, i) => {
        if (memo.checked) {
          const m = mk('div', 'memo');
          m.append(D.mini(s, deck, i + 1, { closed: !ans.checked }), mk('div', '', s.notes || ''));
          box.append(m);
        } else {
          const sh = mk('div', 'sheet');
          sh.append(D.render(s, deck, { mode: 'print', closed: !ans.checked, no: i + 1 }));
          box.append(sh);
          D.fit(sh);
        }
      });
    }
    draw();
  }
})();
