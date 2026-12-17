'use strict';

// スライドの編集画面。スライドの形と描き方は assets/deck.js。
// 変えるときは必ず change() を通す（元にもどす・保存・描き直しをまとめて行うため）。

(async function () {
  const D = window.Deck, $ = (id) => document.getElementById(id), { mk, clone } = D;
  const { W, H } = D;
  const stage = $('stage'), area = $('area');
  const CLIP = 'dtm-slides:';

  await D.ready();
  let deck = await D.store.get(new URLSearchParams(location.search).get('d') || '').catch(() => null);
  if (!deck) {
    document.querySelector('main').textContent = '';
    const p = mk('p', 'note', 'このスライドは見つかりませんでした。自分で作ったスライドは、作った端末のブラウザの中だけにあります。');
    p.style.padding = '40px';
    document.querySelector('main').append(p);
    $('insert').hidden = true;
    return;
  }
  const isTpl = deck.kind === 'template';
  let cur = 0, sel = new Set(), scale = 1, editing = null;
  const undo = [], redo = [];
  const tools = new D.ToolLayer(stage, { live: false });
  const slide = () => deck.slides[cur];
  const els = () => D.elements(slide());
  const byKey = (k) => els().find((o) => o.key === k);
  const chosen = () => els().filter((o) => sel.has(o.key));

  // ---------- 変える・保存する ----------
  let saveTimer = 0, dirty = false, tag = '', tagAt = 0;
  // name が同じ変更が続く間（スライダーなど）は、元にもどすときの 1 回分にまとめる
  function change(fn, { name = '', list = false } = {}) {
    const now = Date.now();
    if (!name || name !== tag || now - tagAt > 900) { undo.push({ deck: clone(deck), cur }); if (undo.length > 100) undo.shift(); }
    tag = name; tagAt = now;
    redo.length = 0;
    fn();
    cur = Math.max(0, Math.min(deck.slides.length - 1, cur));
    draw(list);
    later();
  }
  function later() {
    dirty = true;
    $('saved').textContent = '';
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 600);
  }
  async function save() {
    clearTimeout(saveTimer);
    if (!dirty) return true;
    dirty = false;
    try {
      await D.store.put(deck);
      $('saved').textContent = '保存しました'; $('saved').classList.remove('bad');
      return true;
    } catch {
      dirty = true;
      $('saved').textContent = '保存できません。「書き出す」でファイルに残してください'; $('saved').classList.add('bad');
      return false;
    }
  }
  function travel(from, to) {
    if (!from.length) return;
    to.push({ deck: clone(deck), cur });
    const s = from.pop();
    deck = s.deck; cur = Math.min(s.cur, deck.slides.length - 1); sel.clear(); tag = '';
    draw(true); later();
  }

  // 枠（slot:…）と自由に置いた物（el:…）を、同じように書きかえる
  function set(key, patch) {
    const s = slide(), [kind, id] = key.split(':');
    if (kind === 'slot') {
      const { text, ref, src, ...box } = patch;
      for (const v of [text, ref, src]) if (v !== undefined) s.data[id] = v;
      if (Object.keys(box).length) s.over[id] = { ...(s.over[id] || {}), ...box };
    } else Object.assign(s.els.find((e) => e.id === id) || {}, patch);
  }
  function remove(keys) {
    const s = slide();
    for (const k of keys) {
      const [kind, id] = k.split(':');
      if (kind === 'el') s.els = s.els.filter((e) => e.id !== id);
      else { delete s.data[id]; s.over[id] = { ...(s.over[id] || {}), hide: true }; }
    }
    sel.clear();
  }
  function addEl(e) {
    const top = Math.max(99, ...els().map((o) => o.z)) + 1;
    const o = D.cleanEl({ z: top, ...e, id: D.uid() });
    slide().els.push(o);
    sel = new Set([`el:${o.id}`]);
    return o;
  }

  // ---------- まん中のスライド ----------
  function resize() {
    scale = Math.min((area.clientWidth - 48) / W, (area.clientHeight - 48) / H);
    stage.style.transform = `translate(${(area.clientWidth - W * scale) / 2}px, ${(area.clientHeight - H * scale) / 2}px) scale(${scale})`;
    stage.style.setProperty('--inv', String(Math.min(2.4, 0.75 / scale)));
  }
  new ResizeObserver(resize).observe(area);

  function draw(list = false) {
    const keys = new Set(els().map((o) => o.key));
    for (const k of [...sel]) if (!keys.has(k)) sel.delete(k);
    const old = stage.querySelector(':scope > .dk-slide');
    const root = D.render(slide(), deck, { mode: 'edit', no: cur + 1 });
    if (old) old.replaceWith(root); else stage.prepend(root);
    D.fit(root);
    tools.show(slide().id, els().filter((o) => o.type === 'tool' && o.ref && o.ref.tool));
    if (list) drawList(); else drawThumb();
    drawSel();
    props();
    if (document.activeElement !== $('title')) $('title').value = deck.title;
    if (document.activeElement !== $('notes')) $('notes').value = slide().notes;
    $('undo').disabled = !undo.length; $('redo').disabled = !redo.length;
  }

  const HANDLES = [['nw', -1, -1], ['n', 0, -1], ['ne', 1, -1], ['e', 1, 0], ['se', 1, 1], ['s', 0, 1], ['sw', -1, 1], ['w', -1, 0]];
  function drawSel(list = chosen()) {
    stage.querySelectorAll(':scope > .sel').forEach((e) => e.remove());
    if (editing) return;
    for (const o of list) {
      const b = mk('div', 'sel');
      Object.assign(b.style, { left: `${o.x}px`, top: `${o.y}px`, width: `${o.w}px`, height: `${o.h}px`, transform: o.rot ? `rotate(${o.rot}deg)` : '' });
      if (list.length === 1) {
        for (const [n, sx, sy] of HANDLES) {
          const h = mk('i');
          h.style.left = `${(sx + 1) * 50}%`; h.style.top = `${(sy + 1) * 50}%`; h.style.cursor = `${n}-resize`;
          h.addEventListener('pointerdown', (e) => startResize(e, o, sx, sy));
          b.append(h);
        }
        const r = mk('i', 'rot');
        r.title = '回す';
        r.addEventListener('pointerdown', (e) => startRotate(e, o));
        b.append(r);
      }
      stage.append(b);
    }
  }
  const point = (e) => { const r = stage.getBoundingClientRect(); return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale }; };
  // 動かしている間は見た目だけ変え、はなしたときに 1 回分の変更として残す
  function live(o) {
    const n = stage.querySelector(`.dk-slide [data-key="${CSS.escape(o.key)}"]`);
    if (n) D.place(n, o);
    if (n && o.type === 'shape') { const f = D.render({ ...slide(), els: [{ ...o, id: 'x' }], layout: 'blank', data: {}, over: {} }, deck, { mode: 'edit' }).querySelector('.dk-shape'); if (f) n.replaceChildren(...f.childNodes); }
    if (o.type === 'tool' && o.ref && tools.pool.has(o.ref.tool)) tools.place(tools.pool.get(o.ref.tool), o);
  }
  function track(e, move, done) {
    e.preventDefault(); e.stopPropagation();
    const a = point(e);
    let moved = false;
    const mv = (ev) => {
      const b = point(ev), dx = b.x - a.x, dy = b.y - a.y;
      if (!moved && Math.hypot(dx, dy) * scale < 3) return;
      moved = true;
      move(dx, dy, ev, b);
    };
    const up = (ev) => {
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      stage.querySelectorAll('.guide').forEach((g) => g.remove());
      done(moved, ev);
    };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  }
  const R = Math.round;

  // ほかの物やスライドの端・まん中に、近づいたらそろえる
  function snapper(skip) {
    const xs = [0, 72, W / 2, W - 72, W], ys = [0, H / 2, H];
    for (const o of els()) if (!skip.has(o.key) && !o.rot) { xs.push(o.x, o.x + o.w / 2, o.x + o.w); ys.push(o.y, o.y + o.h / 2, o.y + o.h); }
    const near = (list, vals) => {
      let best = null;
      for (const v of vals) for (const l of list) { const d = l - v; if (Math.abs(d) < 7 && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, l }; }
      return best;
    };
    return (vx, vy) => {
      stage.querySelectorAll('.guide').forEach((g) => g.remove());
      const x = near(xs, vx), y = near(ys, vy);
      const line = (css) => { const g = mk('div', 'guide'); Object.assign(g.style, css); stage.append(g); };
      if (x) line({ left: `${x.l - 1}px`, top: 0, width: '2px', height: `${H}px` });
      if (y) line({ top: `${y.l - 1}px`, left: 0, height: '2px', width: `${W}px` });
      return [x ? x.d : 0, y ? y.d : 0];
    };
  }
  function startMove(e) {
    const from = chosen(), snap = snapper(sel);
    const x0 = Math.min(...from.map((o) => o.x)), x1 = Math.max(...from.map((o) => o.x + o.w)), y0 = Math.min(...from.map((o) => o.y)), y1 = Math.max(...from.map((o) => o.y + o.h));
    let now = from;
    track(e, (dx, dy, ev) => {
      if (ev.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
      if (!ev.altKey) { const [sx, sy] = snap([x0 + dx, (x0 + x1) / 2 + dx, x1 + dx], [y0 + dy, (y0 + y1) / 2 + dy, y1 + dy]); dx += sx; dy += sy; }
      now = from.map((o) => ({ ...o, x: R(o.x + dx), y: R(o.y + dy) }));
      now.forEach(live);
      drawSel(now);
    }, (moved) => { if (moved) change(() => now.forEach((o) => set(o.key, { x: o.x, y: o.y }))); });
  }
  function startResize(e, o, sx, sy) {
    const a = (o.rot || 0) * Math.PI / 180, snap = o.rot ? null : snapper(sel), ratio = o.w / o.h;
    let now = o;
    track(e, (dx, dy, ev) => {
      if (snap && !ev.altKey) { const [px, py] = snap(sx ? [(sx > 0 ? o.x + o.w : o.x) + dx] : [], sy ? [(sy > 0 ? o.y + o.h : o.y) + dy] : []); dx += px; dy += py; }
      const lx = dx * Math.cos(a) + dy * Math.sin(a), ly = -dx * Math.sin(a) + dy * Math.cos(a);
      let w = Math.max(16, o.w + lx * sx), h = Math.max(8, o.h + ly * sy);
      if (sx && sy && (ev.shiftKey || o.type === 'image')) { if (w / h > ratio) h = w / ratio; else w = h * ratio; } // 画像は形を保つ
      // 反対がわの角を動かさない
      const cx = (w - o.w) / 2 * sx, cy = (h - o.h) / 2 * sy;
      const mx = o.x + o.w / 2 + cx * Math.cos(a) - cy * Math.sin(a), my = o.y + o.h / 2 + cx * Math.sin(a) + cy * Math.cos(a);
      now = { ...o, x: R(mx - w / 2), y: R(my - h / 2), w: R(w), h: R(h) };
      live(now); drawSel([now]);
    }, (moved) => { if (moved) change(() => set(o.key, { x: now.x, y: now.y, w: now.w, h: now.h })); });
  }
  function startRotate(e, o) {
    const cx = o.x + o.w / 2, cy = o.y + o.h / 2;
    let now = o;
    track(e, (dx, dy, ev, p) => {
      let r = Math.atan2(p.y - cy, p.x - cx) * 180 / Math.PI + 90;
      r = ((r + 540) % 360) - 180;
      const near = R(r / 15) * 15;
      if (ev.shiftKey || Math.abs(near - r) < 3) r = near;
      now = { ...o, rot: R(r) };
      live(now); drawSel([now]);
    }, (moved) => { if (moved) change(() => set(o.key, { rot: now.rot })); });
  }
  function startLasso(e) {
    const a = point(e), box = mk('div', 'lasso'), before = new Set(e.shiftKey ? sel : []);
    sel = new Set(before);
    stage.append(box);
    track(e, (dx, dy) => {
      const x = Math.min(a.x, a.x + dx), y = Math.min(a.y, a.y + dy), w = Math.abs(dx), h = Math.abs(dy);
      Object.assign(box.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
      sel = new Set([...before, ...els().filter((o) => o.x < x + w && o.x + o.w > x && o.y < y + h && o.y + o.h > y).map((o) => o.key)]);
      drawSel();
    }, () => { box.remove(); drawSel(); props(); });
  }
  stage.addEventListener('pointerdown', (e) => {
    if (e.button || e.target.closest('textarea')) return;
    if (editing) editing.end();
    area.focus({ preventScroll: true });
    const n = e.target.closest('.dk-el');
    if (!n) { startLasso(e); return; }
    // end() で描き直されることがあるので、key だけを使う
    const k = n.dataset.key;
    if (e.shiftKey) { if (sel.has(k)) sel.delete(k); else sel.add(k); drawSel(); props(); if (!sel.has(k)) return; } else if (!sel.has(k)) { sel = new Set([k]); drawSel(); props(); }
    startMove(e);
  });
  area.addEventListener('pointerdown', (e) => { if (e.target === area) { if (editing) editing.end(); sel.clear(); drawSel(); props(); } });
  stage.addEventListener('dblclick', () => openEl());

  function openEl() {
    const o = chosen()[0];
    if (!o || sel.size !== 1) return;
    if (o.type === 'text' || o.type === 'table') editText(o);
    else if (o.type === 'image') { $('image').dataset.key = o.key; $('image').click(); } else if (o.type === 'tool' || o.type === 'thumb') chooseTool(o);
  }
  function editText(o) {
    const t = mk('textarea');
    t.value = o.text;
    t.setAttribute('aria-label', '文字');
    const n = stage.querySelector(`.dk-slide [data-key="${CSS.escape(o.key)}"]`);
    Object.assign(t.style, { left: `${o.x}px`, top: `${o.y}px`, width: `${o.w}px`, height: `${Math.max(o.h, 90)}px`, fontSize: n ? n.style.fontSize : `${o.size}px`, fontWeight: o.bold ? 700 : 400, textAlign: o.align || 'left' });
    stage.append(t);
    let over = false;
    const end = (keep = true) => {
      if (over) return;
      over = true; editing = null;
      const v = t.value;
      t.remove();
      if (keep && v !== o.text) change(() => set(o.key, { text: v })); else drawSel();
      area.focus({ preventScroll: true });
    };
    editing = { end };
    drawSel();
    t.addEventListener('blur', () => end());
    t.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); end(); } });
    t.focus(); t.select();
  }

  // ---------- 左：スライドの並び ----------
  function thumbLi(s, i) {
    const li = mk('li', i === cur ? 'now' : '');
    li.tabIndex = 0;
    li.draggable = true;
    li.append(mk('span', '', String(i + 1)), D.mini(s, deck, i + 1));
    li.setAttribute('aria-label', `${i + 1} 枚目`);
    if (s.each) li.append(mk('span', 'each', s.each === 'step' ? 'ステップごと' : '教材ごと'));
    li.addEventListener('click', () => open(i));
    li.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey) return;
      if (e.key === 'Enter') { e.preventDefault(); open(i); } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); cur = i; delSlide(); focusThumb(); } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); e.stopPropagation();
        const to = i + (e.key === 'ArrowDown' ? 1 : -1);
        if (!deck.slides[to]) return;
        if (e.altKey) moveSlide(i, e.key === 'ArrowDown' ? to + 1 : to); else open(to);
        focusThumb();
      }
    });
    li.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/x-slide', String(i)); e.dataTransfer.effectAllowed = 'move'; });
    li.addEventListener('dragover', (e) => { if (e.dataTransfer.types.includes('text/x-slide')) { e.preventDefault(); li.classList.add('drop'); } });
    li.addEventListener('dragleave', () => li.classList.remove('drop'));
    li.addEventListener('drop', (e) => { e.preventDefault(); e.stopPropagation(); li.classList.remove('drop'); moveSlide(Number(e.dataTransfer.getData('text/x-slide')), i); });
    return li;
  }
  const focusThumb = () => { const li = $('slides').children[cur]; if (li) li.focus(); };
  function drawList() {
    const y = $('slides').scrollTop;
    $('slides').replaceChildren(...deck.slides.map(thumbLi));
    $('slides').scrollTop = y;
    const now = $('slides').children[cur];
    if (now) now.scrollIntoView({ block: 'nearest' });
  }
  function drawThumb() {
    const li = $('slides').children[cur];
    if (li) li.querySelector('.dk-mini').replaceWith(D.mini(slide(), deck, cur + 1));
  }
  $('slides').addEventListener('dragover', (e) => { if (e.dataTransfer.types.includes('text/x-slide')) e.preventDefault(); });
  $('slides').addEventListener('drop', (e) => moveSlide(Number(e.dataTransfer.getData('text/x-slide')), deck.slides.length));
  function open(i) {
    if (editing) editing.end();
    if (i === cur || !deck.slides[i]) return;
    const li = $('slides').children;
    if (li[cur]) li[cur].classList.remove('now');
    cur = i; sel.clear();
    if (li[cur]) { li[cur].classList.add('now'); li[cur].scrollIntoView({ block: 'nearest' }); }
    $('notes').value = slide().notes;
    draw();
  }
  function moveSlide(from, to) {
    if (from === to || from + 1 === to || !deck.slides[from]) return;
    change(() => { const [s] = deck.slides.splice(from, 1); cur = to > from ? to - 1 : to; deck.slides.splice(cur, 0, s); }, { list: true });
  }
  function delSlide() {
    change(() => { deck.slides.splice(cur, 1); if (!deck.slides.length) deck.slides.push(D.cleanSlide({ layout: 'blank' })); sel.clear(); }, { list: true });
  }
  function dupSlide() {
    change(() => { const s = clone(slide()); s.id = D.uid(); delete s.gen; deck.slides.splice(++cur, 0, s); sel.clear(); }, { list: true });
  }
  function addSlide(layout) {
    change(() => { deck.slides.splice(++cur, 0, D.cleanSlide({ layout })); sel.clear(); }, { list: true });
  }
  const SAMPLE = { title: '題名', sub: '教科', body: '本文', foot: '指示', ah: '左の見出し', a: '左', bh: '右の見出し', b: '右', table: '項目 | 値\nあ | 1\nい | 2' };
  $('add').addEventListener('click', () => {
    const box = $('layouts').querySelector('.lay');
    box.textContent = '';
    $('layouts').showModal();
    for (const [k, l] of Object.entries(D.LAYOUTS)) {
      const b = mk('button');
      b.type = 'button';
      const data = {};
      for (const [n, s] of Object.entries(l.slots)) if (s.type === 'text' || s.type === 'table') data[n] = SAMPLE[n] || ''; else if (s.type === 'tool') data[n] = '{{教材}}'; else if (s.type === 'thumb') data[n] = '{{図}}';
      b.append(D.mini(D.cleanSlide({ layout: k, data }), { theme: deck.theme, nums: false }), mk('span', '', l.name));
      b.addEventListener('click', () => { $('layouts').close(); addSlide(k); });
      box.append(b);
    }
  });

  // レイアウトを変える。新しいレイアウトにない枠の中身は、なくさずに自由に置いた物として残す
  function setLayout(layout) {
    change(() => {
      const s = slide(), slots = D.LAYOUTS[layout].slots, old = els().filter((o) => o.slot && !o.empty && o.type !== 'lines');
      const data = {};
      for (const o of old) {
        const twin = Object.keys(slots).find((k) => k === o.slot && slots[k].type === o.type) || { body: 'a', a: 'body' }[o.slot];
        if (slots[twin] && slots[twin].type === o.type && !data[twin]) data[twin] = s.data[o.slot];
        else if (o.type !== 'tool' && o.type !== 'thumb') { const { key, slot, empty, label, ...e } = o; addEl({ ...e, z: 100 }); }
      }
      s.layout = layout; s.data = data; s.over = {};
      sel.clear();
    });
  }

  // ---------- 入れる ----------
  $('shape').append(new Option('図形', ''), ...Object.entries(D.SHAPES).map(([k, n]) => new Option(n, k)));
  $('shape').addEventListener('change', () => {
    const shape = $('shape').value;
    $('shape').value = '';
    if (!shape) return;
    const thin = shape === 'line' || shape === 'arrow';
    change(() => addEl({ type: 'shape', shape, x: 490, y: thin ? 340 : 260, w: 300, h: thin ? 40 : 200, fill: thin ? 'none' : 'panel', stroke: 'accent', sw: thin ? 6 : 4 }));
    area.focus();
  });
  document.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => {
    const type = b.dataset.add;
    if (type === 'text') { change(() => addEl({ type, x: 440, y: 310, w: 400, h: 100, size: 32, text: '' })); editText(chosen()[0]); } else if (type === 'table') change(() => addEl({ type, x: 290, y: 210, w: 700, h: 300, size: 26, text: '項目 | 値\nあ | 1\nい | 2' }));
    else if (type === 'tool') pick({ title: '入れる教材をえらぶ' }, ([id]) => { change(() => addEl({ type, x: 140, y: 120, w: 1000, h: 560, ref: { tool: id, values: {} } })); });
    else pick({ title: '図を入れる教材をえらぶ' }, ([id]) => change(() => addEl({ type, x: 440, y: 230, w: 400, h: 225, ref: { tool: id, values: {} } })));
  }));
  if (isTpl) {
    const k = $('key');
    k.hidden = false;
    k.append(new Option('差しこみを入れる', ''));
    for (const [g, list] of Object.entries(D.KEYS)) { const og = mk('optgroup'); og.label = `${g}`; for (const x of list) og.append(new Option(`{{${x}}}`, `{{${x}}}`)); k.append(og); }
    k.addEventListener('change', () => {
      const v = k.value, o = chosen()[0];
      k.value = '';
      if (!v) return;
      if (o && o.type === 'text') change(() => set(o.key, { text: o.text ? `${o.text}\n${v}` : v }));
      else change(() => addEl({ type: 'text', x: 340, y: 310, w: 600, h: 100, size: 32, text: v }));
    });
  }

  // 大きい写真は、スライドに十分な大きさまで小さくしてから入れる
  function readImage(file) {
    return new Promise((ok, ng) => {
      const r = new FileReader();
      r.onerror = ng;
      r.onload = () => {
        const im = new Image();
        im.onerror = ng;
        im.onload = () => {
          const w = im.naturalWidth || 800, h = im.naturalHeight || 600, k = Math.min(1, 1600 / Math.max(w, h));
          if (file.size < 400000 && /^image\/(png|jpeg|gif|webp|svg\+xml)$/.test(file.type)) { ok({ src: r.result, w, h }); return; }
          const c = mk('canvas');
          c.width = R(w * k); c.height = R(h * k);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          ok({ src: c.toDataURL(file.type === 'image/png' ? 'image/webp' : 'image/jpeg', 0.88), w, h });
        };
        im.src = r.result;
      };
      r.readAsDataURL(file);
    });
  }
  async function addImage(file, key) {
    try {
      const { src, w, h } = await readImage(file);
      const o = key ? byKey(key) : els().find((x) => x.type === 'image' && x.empty); // 空いている画像の枠があれば、そこに入れる
      change(() => {
        if (o) { set(o.key, { src }); sel = new Set([o.key]); return; }
        const k = Math.min(1, 800 / w, 500 / h);
        addEl({ type: 'image', src, alt: file.name || '', w: R(w * k), h: R(h * k), x: R((W - w * k) / 2), y: R((H - h * k) / 2) });
      });
    } catch { $('saved').textContent = 'この画像は開けませんでした'; $('saved').classList.add('bad'); }
  }
  $('image').addEventListener('change', (e) => { const f = e.target.files[0], k = e.target.dataset.key; delete e.target.dataset.key; e.target.value = ''; if (f) addImage(f, k); });
  area.addEventListener('dragover', (e) => { if (e.dataTransfer.types.includes('Files')) e.preventDefault(); });
  area.addEventListener('drop', (e) => { const f = [...e.dataTransfer.files].find((x) => x.type.startsWith('image/')); if (f) { e.preventDefault(); addImage(f); } });

  // ---------- 教材をえらぶ窓 ----------
  const norm = (s) => s.normalize('NFKC').toLowerCase();
  let pickDone = null, picked = [], pickMany = false;
  function pick({ title, many = false }, done) {
    pickDone = done; pickMany = many; picked = [];
    $('pickTitle').textContent = title;
    $('pickOk').hidden = !many; $('pickOk').disabled = true;
    $('pickQ').value = ''; $('pickNow').textContent = '';
    drawPick();
    $('picker').showModal();
    $('pickQ').focus();
  }
  function drawPick() {
    const words = norm($('pickQ').value).split(/\s+/).filter(Boolean), out = [];
    for (const m of window.MATERIALS) {
      const c = D.catalog.get(m.id) || {}, text = norm([m.title, m.tag, c.section, c.desc, m.id].join(' '));
      if (!words.every((w) => text.includes(w))) continue;
      const b = mk('button'), t = mk('span', '', m.title), v = D.thumbOf(m.id);
      b.type = 'button';
      t.append(mk('small', '', m.tag));
      if (v) b.append(v);
      b.append(t);
      b.setAttribute('aria-pressed', String(picked.includes(m.id)));
      b.addEventListener('click', () => {
        if (!pickMany) { $('picker').close(); pickDone([m.id]); return; }
        picked = picked.includes(m.id) ? picked.filter((x) => x !== m.id) : [...picked, m.id];
        b.setAttribute('aria-pressed', String(picked.includes(m.id)));
        $('pickNow').textContent = picked.map((x) => D.materialOf(x).title).join(' → ');
        $('pickOk').disabled = !picked.length;
      });
      out.push(b);
      if (out.length >= 80) break;
    }
    $('pickList').replaceChildren(...(out.length ? out : [mk('p', 'note', '見つかりませんでした。')]));
  }
  $('pickQ').addEventListener('input', drawPick);
  $('pickNo').addEventListener('click', () => $('picker').close());
  $('pickOk').addEventListener('click', () => { $('picker').close(); pickDone(picked); });
  const chooseTool = (o) => pick({ title: '教材をえらぶ' }, ([id]) => change(() => set(o.key, { ref: { tool: id, values: {} } })));

  // ---------- 右：設定 ----------
  const field = (label, input) => { const f = mk('label', 'f'); f.append(mk('span', '', label), input); return f; };
  const button = (text, fn, on) => { const b = mk('button', `b${on ? ' on' : ''}`, text); b.type = 'button'; if (on !== undefined) b.setAttribute('aria-pressed', String(!!on)); b.addEventListener('click', fn); return b; };
  function select(list, value, fn) { const s = mk('select'); for (const [v, t] of list) s.append(new Option(t, v)); s.value = value ?? ''; s.addEventListener('change', () => fn(s.value)); return s; }
  function number(value, fn, { min, max, step = 1 } = {}) {
    const i = mk('input');
    i.type = 'number'; i.value = value ?? ''; i.step = step;
    if (min !== undefined) i.min = min;
    if (max !== undefined) i.max = max;
    i.addEventListener('change', () => { const v = i.value === '' ? null : Number(i.value); fn(v === null ? v : Math.max(min ?? v, Math.min(max ?? v, v))); });
    return i;
  }
  function swatches(value, fn, none = true) {
    const box = mk('div', 'sw');
    for (const [c, n] of [...(none ? [['none', 'なし']] : []), ...D.COLORS]) {
      const b = mk('button', `${c === 'none' ? 'none' : ''}${value === c || (c === 'none' && !value) ? ' on' : ''}`);
      b.type = 'button'; b.title = n; b.setAttribute('aria-label', n);
      if (c !== 'none') b.style.background = D.THEMES[deck.theme][c];
      b.addEventListener('click', () => fn(c));
      box.append(b);
    }
    const i = mk('input');
    i.type = 'color'; i.title = '好きな色'; i.value = /^#/.test(value || '') ? value : D.THEMES[deck.theme][value] || '#888888';
    i.setAttribute('aria-label', '好きな色');
    i.addEventListener('change', () => fn(i.value));
    box.append(i);
    return box;
  }
  const each = (patch, name) => change(() => chosen().forEach((o) => set(o.key, typeof patch === 'function' ? patch(o) : patch)), { name });

  // 数を入れてすぐボタンを押したとき、押している間に描き直すとボタンがきかないので、はなすまで待つ
  let pressing = false, waitProps = false;
  $('props').addEventListener('pointerdown', () => { pressing = true; });
  window.addEventListener('pointerup', () => setTimeout(() => { pressing = false; if (waitProps) { waitProps = false; props(); } }, 0));
  function props() {
    if (pressing) { waitProps = true; return; }
    const box = $('props');
    const y = box.scrollTop;
    box.textContent = '';
    const list = chosen();
    if (!list.length) slideProps(box); else elProps(box, list);
    box.scrollTop = y;
  }

  function slideProps(box) {
    const s = slide();
    box.append(mk('h2', '', `${cur + 1} 枚目のスライド`));
    box.append(field('レイアウト', select(Object.entries(D.LAYOUTS).map(([k, l]) => [k, l.name]), s.layout, setLayout)));
    box.append(field('背景', swatches(s.bg, (c) => change(() => { if (c === 'none') delete s.bg; else slide().bg = c; }))));
    if (isTpl) {
      box.append(field('くり返し', select([['', '1 回だけ'], ['tool', '教材ごとに'], ['step', 'ステップごとに']], s.each, (v) => change(() => { if (v) slide().each = v; else delete slide().each; }, { list: true }))));
      box.append(field('出すとき', select([['', 'いつも'], ['複数', '教材が 2 つ以上のとき'], ['!複数', '教材が 1 つのとき'], ['まとめ', '単元のまとめがあるとき'], ['!まとめ', '単元のまとめがないとき'], ['問い', '問いがあるとき'], ['つまずき', 'つまずきがあるとき']], s.when, (v) => change(() => { if (v) slide().when = v; else delete slide().when; }))));
    }
    const r = mk('div', 'rowb');
    r.append(button('写す', dupSlide), button('消す', delSlide), button('枠を元にもどす', () => change(() => { slide().over = {}; })));
    box.append(r);

    box.append(mk('h2', '', '全体'));
    box.append(field('色', select(Object.entries(D.THEMES).map(([k, t]) => [k, t.name]), deck.theme, (v) => change(() => { deck.theme = v; }, { list: true }))));
    box.append(field('切りかえ', select([['fade', 'ふわっと'], ['none', 'すぐに']], deck.trans, (v) => change(() => { deck.trans = v; }))));
    const n = mk('input');
    n.type = 'checkbox'; n.checked = deck.nums;
    n.addEventListener('change', () => change(() => { deck.nums = n.checked; }, { list: true }));
    box.append(field('ページ番号', n));

    box.append(mk('h2', '', '使い回す'));
    const r2 = mk('div', 'rowb');
    if (isTpl) {
      box.append(mk('p', 'note', 'これはテンプレートです。{{…}} の所に、教材のデータが入ります。'));
      r2.append(button('教材を入れてスライドを作る', () => pick({ title: 'どの教材で作りますか（いくつでも）', many: true }, (ids) => make(deck, ids))));
    } else {
      const has = deck.slides.some((x) => x.gen && x.gen.each) || deck.src;
      box.append(mk('p', 'note', has ? '直した見た目や書き足した文はそのままで、教材の中身だけを入れかえた、新しいスライドを作れます。' : 'このスライドの見た目を、ほかの授業でも使えるようにします。'));
      if (has) r2.append(button('教材を差しかえる', () => pick({ title: 'どの教材に差しかえますか（いくつでも）', many: true }, (ids) => make(D.toTemplate(deck), ids))));
      r2.append(button('テンプレートにする', async () => { const t = D.toTemplate(deck); if (await save()) { await D.store.put(t); location.href = `/slides/edit/?d=${t.id}`; } }));
    }
    box.append(r2);
  }
  async function make(tpl, ids) {
    if (!(await save())) return;
    const d = D.build({ id: `my:${tpl.id}`, name: tpl.title, theme: tpl.theme, slides: tpl.slides }, { tools: ids.map((id) => ({ id })) });
    d.trans = tpl.trans; d.nums = tpl.nums;
    await D.store.put(d);
    location.href = `/slides/edit/?d=${d.id}`;
  }

  function reorder(dir) {
    change(() => {
      const all = els(), mine = all.filter((o) => sel.has(o.key)), rest = all.filter((o) => !sel.has(o.key));
      (dir > 0 ? [...rest, ...mine] : [...mine, ...rest]).forEach((o, i) => set(o.key, { z: i }));
    });
  }
  function align(how) {
    const l = chosen(), one = l.length === 1;
    const x0 = one ? 0 : Math.min(...l.map((o) => o.x)), x1 = one ? W : Math.max(...l.map((o) => o.x + o.w)), y0 = one ? 0 : Math.min(...l.map((o) => o.y)), y1 = one ? H : Math.max(...l.map((o) => o.y + o.h));
    change(() => {
      if (how === 'dx' || how === 'dy') { // 間かくをそろえる
        const p = how === 'dx' ? 'x' : 'y', q = how === 'dx' ? 'w' : 'h', s = [...l].sort((a, b) => a[p] - b[p]);
        const space = ((how === 'dx' ? x1 - x0 : y1 - y0) - s.reduce((a, o) => a + o[q], 0)) / (s.length - 1);
        let at = how === 'dx' ? x0 : y0;
        for (const o of s) { set(o.key, { [p]: R(at) }); at += o[q] + space; }
        return;
      }
      for (const o of l) set(o.key, { l: { x: x0 }, c: { x: R((x0 + x1 - o.w) / 2) }, r: { x: x1 - o.w }, t: { y: y0 }, m: { y: R((y0 + y1 - o.h) / 2) }, b: { y: y1 - o.h } }[how]);
    });
  }

  const KIND = { text: '文字', shape: '図形', image: '画像', table: '表', tool: '教材', thumb: '教材の図', lines: '書きこむ線' };
  function elProps(box, list) {
    const o = list[0], all = (t) => list.every((x) => t.includes(x.type));
    box.append(mk('h2', '', list.length > 1 ? `${list.length} 個をえらんでいます` : KIND[o.type]));
    if (all(['text', 'table'])) {
      const r = mk('div', 'rowb');
      r.append(button('太字', () => each({ bold: !o.bold }), !!o.bold), button('ななめ', () => each({ italic: !o.italic }), !!o.italic), button('下線', () => each({ under: !o.under }), !!o.under));
      if (all(['text'])) r.append(button('・つき', () => each({ bullet: !o.bullet }), !!o.bullet));
      const r2 = mk('div', 'rowb');
      for (const [v, t] of [['left', '左'], ['center', '中央'], ['right', '右']]) r2.append(button(t, () => each({ align: v }), (o.align || 'left') === v));
      if (all(['text'])) for (const [v, t] of [['top', '上'], ['middle', '中'], ['bottom', '下']]) r2.append(button(t, () => each({ valign: v }), (o.valign || 'top') === v));
      box.append(r, field('大きさ', number(o.size || 30, (v) => each({ size: v || 30 }), { min: 8, max: 300 })), r2, field('文字の色', swatches(o.color || 'ink', (c) => each({ color: c }), false)));
      if (all(['text'])) box.append(field('うしろの色', swatches(o.fill, (c) => each({ fill: c }))));
      if (list.length === 1) { const b = mk('div', 'rowb'); b.append(button('文字を直す', () => editText(o))); box.append(b); if (o.type === 'table') box.append(mk('p', 'note', '1 行が表の 1 段です。| で列を区切ります。1 段目は見出しになります。')); }
    }
    if (all(['shape'])) {
      box.append(field('形', select(Object.entries(D.SHAPES), o.shape, (v) => each({ shape: v }))), field('中の色', swatches(o.fill, (c) => each({ fill: c }))), field('線の色', swatches(o.stroke, (c) => each({ stroke: c }))), field('線の太さ', number(o.sw ?? 4, (v) => each({ sw: v ?? 4 }), { min: 0, max: 60 })));
    }
    if (list.length === 1 && o.type === 'image') {
      const r = mk('div', 'rowb');
      r.append(button(o.src ? '画像をかえる' : '画像を入れる', openEl));
      box.append(r);
      if (!o.slot) { const i = mk('input'); i.type = 'text'; i.value = o.alt || ''; i.maxLength = 200; i.addEventListener('change', () => each({ alt: i.value })); box.append(field('画像の説明', i)); }
    }
    if (list.length === 1 && (o.type === 'tool' || o.type === 'thumb')) toolProps(box, o);

    box.append(mk('h2', '', '動きと重なり'));
    box.append(field('出す順番', number(o.build || 0, (v) => each({ build: v || 0 }), { min: 0, max: 50 })));
    box.append(mk('p', 'note', '0 ははじめから出る。1 からは「次へ」を押すたびに順に出る（教材は、動く画面ははじめから出ます）。'));
    const r = mk('div', 'rowb');
    r.append(button('いちばん前へ', () => reorder(1)), button('いちばん後ろへ', () => reorder(-1)), button('写す', dupEls), button('消す', () => change(() => remove([...sel]))));
    box.append(r);

    box.append(mk('h2', '', '場所'));
    const a = mk('div', 'rowb');
    for (const [k, t] of [['l', '左'], ['c', '左右中央'], ['r', '右'], ['t', '上'], ['m', '上下中央'], ['b', '下']]) a.append(button(t, () => align(k)));
    if (list.length > 2) a.append(button('横の間をそろえる', () => align('dx')), button('縦の間をそろえる', () => align('dy')));
    box.append(a);
    if (list.length === 1) for (const [k, t, min] of [['x', '左から', -4000], ['y', '上から', -4000], ['w', '幅', 8], ['h', '高さ', 8], ['rot', '回転（度）', -360]]) box.append(field(t, number(o[k] || 0, (v) => each({ [k]: v || 0 }), { min })));
  }
  function dupEls() {
    change(() => {
      const made = chosen().map((o) => { const { key, slot, empty, label, ...e } = clone(o); return addEl({ ...e, x: o.x + 24, y: o.y + 24, z: undefined }); });
      sel = new Set(made.map((e) => `el:${e.id}`));
    });
  }

  function toolProps(box, o) {
    const ref = o.ref && o.ref.tool ? o.ref : null, m = ref && D.materialOf(ref.tool);
    const r = mk('div', 'rowb');
    r.append(button(m ? '教材をかえる' : '教材をえらぶ', () => chooseTool(o)));
    box.append(mk('p', 'note', m ? m.title : typeof o.ref === 'string' ? `${o.ref}：教材が入ります` : 'まだえらんでいません'), r);
    if (o.type !== 'tool') return;
    box.append(field('拡大', number(o.zoom ? R(o.zoom * 100) : null, (v) => each({ zoom: v ? v / 100 : undefined }), { min: 30, max: 300, step: 5 })), mk('p', 'note', '空らんなら、教材がおさまる大きさに自動で合わせます（単位は %）。'));
    if (!m) return;
    // ステップをえらぶと、教材の設定と、空いている題名・発問がまとめて入る
    const groups = [...m.samples.map((s) => ['例', s]), ...window.Steps.loadFlows().filter((f) => f.material === m.id).map((f) => ['自分の流れ', f])];
    const steps = [];
    groups.forEach(([g, f]) => f.steps.forEach((s, i) => steps.push({ name: `${g}：${i + 1}. ${s.title || '（無題）'}`, s, i, n: f.steps.length })));
    const now = steps.findIndex((x) => JSON.stringify(x.s.values || {}) === JSON.stringify(ref.values) && x.i === ref.step);
    box.append(field('ステップ', select([['', now < 0 && Object.keys(ref.values).length ? '自分で決めた設定' : '設定なし'], ...steps.map((x, i) => [String(i), x.name])], now < 0 ? '' : String(now), (v) => {
      const x = steps[Number(v)];
      change(() => {
        if (v === '') { set(o.key, { ref: { tool: m.id, values: {} } }); return; }
        set(o.key, { ref: { tool: m.id, values: clone(x.s.values || {}), step: x.i, count: x.n } });
        const s = slide();
        if (o.slot && 'title' in D.LAYOUTS[s.layout].slots) {
          const words = steps.flatMap((y) => [y.s.title, y.s.message]);
          if (!s.data.title || words.includes(s.data.title)) s.data.title = x.s.title || '';
          if (!s.data.body || words.includes(s.data.body)) s.data.body = x.s.message || '';
        }
      });
    })));
    const det = mk('details', 'opts');
    det.append(mk('summary', '', '教材の設定をこまかく決める'));
    det.open = toolProps.open === true;
    det.addEventListener('toggle', () => { toolProps.open = det.open; });
    const put = (k, v) => change(() => { const values = { ...ref.values }; if (v === undefined) delete values[k]; else values[k] = v; set(o.key, { ref: { ...ref, values } }); });
    for (const op of m.options) {
      const v = op.key in ref.values ? ref.values[op.key] : op.default;
      let input;
      if (op.type === 'select') {
        const list = op.choices.map(([a, b]) => [String(a), b]);
        input = select(list, String(v ?? ''), (x) => { const c = op.choices.find(([a]) => String(a) === x); put(op.key, c ? c[0] : x); });
      } else if (op.type === 'bool') { input = mk('input'); input.type = 'checkbox'; input.checked = !!v; input.addEventListener('change', () => put(op.key, input.checked)); } else if (op.type === 'number') input = number(v, (x) => put(op.key, x), { step: 'any' });
      else { input = mk('input'); input.type = 'text'; input.value = v ?? ''; input.addEventListener('change', () => put(op.key, input.value)); }
      const f = field(op.unit ? `${op.label}（${op.unit}）` : op.label, input);
      if (op.help) f.title = op.help;
      det.append(f);
    }
    box.append(det);
  }

  // ---------- キー・写す・はる ----------
  const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || document.querySelector('dialog[open]');
  document.addEventListener('keydown', (e) => {
    const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (mod && k === 's') { e.preventDefault(); save(); return; }
    if (typing(e)) return;
    if (mod && k === 'z') { e.preventDefault(); if (e.shiftKey) travel(redo, undo); else travel(undo, redo); } else if (mod && k === 'y') { e.preventDefault(); travel(redo, undo); } else if (mod && k === 'a') { e.preventDefault(); sel = new Set(els().map((o) => o.key)); drawSel(); props(); } else if (mod && k === 'd') { e.preventDefault(); if (sel.size) dupEls(); else dupSlide(); } else if (mod && k === 'b' && sel.size) { e.preventDefault(); each({ bold: !chosen()[0].bold }); } else if (mod) return;
    else if (e.key === 'Escape') { sel.clear(); drawSel(); props(); } else if (e.key === 'PageDown') { e.preventDefault(); open(cur + 1); } else if (e.key === 'PageUp') { e.preventDefault(); open(cur - 1); } else if (!sel.size || e.target.tagName === 'BUTTON') return;
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); change(() => remove([...sel])); } else if (e.key === 'Enter' || e.key === 'F2') { e.preventDefault(); openEl(); } else if (/^Arrow/.test(e.key)) {
      e.preventDefault();
      const n = e.shiftKey ? 20 : 2, dx = { ArrowLeft: -n, ArrowRight: n }[e.key] || 0, dy = { ArrowUp: -n, ArrowDown: n }[e.key] || 0;
      each((o) => ({ x: o.x + dx, y: o.y + dy }), 'nudge');
    }
  });
  function copy(e, cut) {
    if (typing(e)) return;
    const list = chosen().map((o) => { const { key, slot, empty, label, ...x } = clone(o); return x; });
    e.clipboardData.setData('text/plain', CLIP + JSON.stringify(list.length ? { els: list } : { slide: slide() }));
    e.preventDefault();
    if (cut) { if (list.length) change(() => remove([...sel])); else delSlide(); }
  }
  document.addEventListener('copy', (e) => copy(e, false));
  document.addEventListener('cut', (e) => copy(e, true));
  document.addEventListener('paste', (e) => {
    if (typing(e)) return;
    const f = [...e.clipboardData.files].find((x) => x.type.startsWith('image/'));
    if (f) { e.preventDefault(); addImage(f); return; }
    const t = e.clipboardData.getData('text/plain');
    if (!t) return;
    e.preventDefault();
    if (t.startsWith(CLIP)) {
      let d = null;
      try { d = JSON.parse(t.slice(CLIP.length)); } catch { return; }
      if (d.slide) change(() => { const s = D.cleanSlide(d.slide); s.id = D.uid(); delete s.gen; deck.slides.splice(++cur, 0, s); sel.clear(); }, { list: true });
      else if (Array.isArray(d.els)) change(() => { const made = d.els.map((x) => D.cleanEl(x)).filter(Boolean).map((x) => addEl({ ...x, x: x.x + 24, y: x.y + 24, z: undefined })); sel = new Set(made.map((x) => `el:${x.id}`)); });
    } else change(() => addEl({ type: 'text', x: 240, y: 200, w: 800, h: 300, size: 30, text: t.slice(0, 5000) }));
  });

  // ---------- 上の行 ----------
  $('title').addEventListener('input', () => { const v = $('title').value; change(() => { deck.title = v; }, { name: 'title' }); document.title = `${v} | スライドを直す`; });
  $('notes').addEventListener('input', () => { const v = $('notes').value, i = cur; change(() => { deck.slides[i].notes = v; }, { name: `notes${i}` }); });
  $('undo').addEventListener('click', () => travel(undo, redo));
  $('redo').addEventListener('click', () => travel(redo, undo));
  $('export').addEventListener('click', () => D.download(deck));
  const leave = (href) => async (e) => { e.preventDefault(); if (editing) editing.end(); if (await save()) location.href = href(); };
  if (isTpl) { $('show').hidden = true; $('print').hidden = true; }
  $('show').addEventListener('click', leave(() => `/slides/show/?d=${deck.id}&from=edit#${cur + 1}`));
  $('print').addEventListener('click', leave(() => `/slides/show/?d=${deck.id}&print=1`));
  document.querySelector('.top a').addEventListener('click', leave(() => `/slides/?tab=${isTpl ? 'tpls' : 'mine'}`));
  window.addEventListener('beforeunload', (e) => { if (dirty) { save(); e.preventDefault(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

  document.title = `${deck.title} | スライドを直す`;
  resize();
  draw(true);
})();
