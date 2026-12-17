'use strict';

// 授業スライドの一覧。教材や単元をえらぶ → テンプレートに差しこむ → 見せる・直す・印刷する。

(async function () {
  const D = window.Deck, $ = (id) => document.getElementById(id), { mk } = D;
  const { norm, GRADES, gradesOf, kindsOf } = window.CatalogKit;
  const PAGE = 60;
  const q = new URLSearchParams(location.search);
  const state = { tab: q.get('tab') || (q.get('t') ? 'tools' : 'units'), limit: PAGE, unit: null, tools: [], title: '', tpl: 'standard', theme: '' };
  let mine = [];

  const btn = (text, fn, cls = 'btn') => { const b = mk('button', cls, text); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; };
  const link = (text, href, cls = 'btn') => { const a = mk('a', cls, text); a.href = href; return a; };
  const say = (text, bad = false) => { $('status').textContent = text; $('status').classList.toggle('bad', bad); };
  const option = (v, t) => { const o = mk('option', '', t); o.value = v; return o; };

  $('list').append(mk('p', 'note', '読みこみ中…'));
  await D.ready();
  const items = window.MATERIALS.map((m) => {
    const c = D.catalog.get(m.id) || { section: '', desc: '', tag: m.tag };
    return { m, sec: c.section, kinds: kindsOf(c.tag, c.section), grades: gradesOf(c.tag, c.section), text: norm([m.title, m.tag, c.section, c.desc, m.id].join(' ')) };
  });
  const order = [...D.catalog.keys()];
  items.sort((a, b) => order.indexOf(a.m.id) - order.indexOf(b.m.id));
  const itemOf = new Map(items.map((i) => [i.m.id, i]));
  const units = window.DECK_UNITS.map((u) => {
    const own = u.tools.map((t) => itemOf.get(D.toolFrom(t).id)).filter(Boolean);
    const kinds = new Set([/算数|数学|数[ⅠⅡⅢABC]/.test(u.subject) ? '数学' : /情報/.test(u.subject) ? '情報' : '理科']);
    const grades = gradesOf(u.subject, /情報/.test(u.subject) ? '高校' : '');
    if (!grades.size) grades.add('高校');
    return { u, kinds, grades, own, text: norm([u.title, u.subject, u.question, ...own.map((i) => i.m.title)].join(' ')) };
  });

  $('kind').append(option('', 'すべての教科'), ...['数学', '理科', '情報', '計算ツール'].map((k) => option(k, k === '数学' ? '算数・数学' : k)));
  $('grade').append(option('', 'すべての学年'), ...GRADES.map((g) => option(g, g)));
  $('sec').append(option('', 'すべての分野'), ...[...new Set(items.map((i) => i.sec))].filter(Boolean).map((s) => option(s, s)));

  // ---------- 左の一覧 ----------
  function pics(ids) { const p = mk('div', 'pic'); for (const id of ids.slice(0, 3)) { const s = D.thumbOf(id); if (s) p.append(s); } return p; }
  function card({ ids, title, small, on, click }) {
    const b = btn('', click, 'item');
    const t = mk('div', 'txt');
    t.append(mk('b', '', title), mk('small', '', small));
    b.append(pics(ids), t);
    b.setAttribute('aria-pressed', String(!!on));
    return b;
  }
  function found(list) {
    const words = norm($('q').value).split(' ').filter(Boolean), k = $('kind').value, g = $('grade').value, s = state.tab === 'tools' ? $('sec').value : '';
    return list.filter((i) => (!k || i.kinds.has(k)) && (!g || i.grades.has(g)) && (!s || i.sec === s) && words.every((w) => i.text.includes(w)));
  }
  function draw() {
    const list = $('list');
    list.textContent = '';
    $('more').hidden = true;
    document.querySelectorAll('.tabs button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === state.tab)));
    const search = state.tab === 'units' || state.tab === 'tools';
    $('findRow').hidden = !search;
    $('sec').hidden = state.tab !== 'tools';
    $('mineRow').hidden = state.tab !== 'mine';
    if (state.tab === 'units') {
      const hit = found(units);
      $('count').textContent = `${hit.length} 件`;
      for (const { u, own } of hit) list.append(card({ ids: own.map((i) => i.m.id), title: u.title, small: `${u.subject}・教材 ${own.length} つ`, on: state.unit === u.id, click: () => pickUnit(u) }));
    } else if (state.tab === 'tools') {
      const hit = found(items);
      $('count').textContent = `${hit.length} 件（いくつでもえらべます）`;
      for (const { m } of hit.slice(0, state.limit)) list.append(card({ ids: [m.id], title: m.title, small: m.tag, on: !state.unit && state.tools.some((t) => t.id === m.id), click: () => pickTool(m.id) }));
      $('more').hidden = hit.length <= state.limit;
    } else if (state.tab === 'mine') {
      const decks = mine.filter((d) => d.kind === 'deck');
      if (!decks.length) list.append(mk('p', 'note', 'まだありません。「単元」か「教材ごと」でえらんで「自分用に直す」を押すか、白紙から作ってください。'));
      for (const d of decks) list.append(savedCard(d));
    } else {
      list.append(mk('h2', '', 'はじめからあるもの'));
      for (const t of window.DECK_TEMPLATES) {
        const c = mk('div', 'item'), x = mk('div', 'txt'), a = mk('div', 'acts');
        x.append(mk('b', '', t.name), mk('small', '', t.about));
        a.append(btn('これを使う', () => { state.tpl = t.id; state.theme = ''; state.tab = 'units'; draw(); side(); }), btn('写して直す', async () => {
          const d = D.normalize({ kind: 'template', title: `${t.name}（自分用）`, theme: t.theme, slides: t.slides });
          await save(d);
        }));
        c.append(D.mini(D.cleanSlide(t.slides[Math.min(1, t.slides.length - 1)]), { theme: t.theme, nums: false }), x, a);
        list.append(c);
      }
      list.append(mk('h2', '', '自分のテンプレート'));
      const own = mine.filter((d) => d.kind === 'template');
      if (!own.length) list.append(mk('p', 'note', '「写して直す」か、スライドの編集画面の「テンプレートにする」で作れます。作ったテンプレートは、どの教材にも使い回せます。'));
      for (const d of own) list.append(savedCard(d));
    }
  }
  function savedCard(d) {
    const c = mk('div', 'item'), x = mk('div', 'txt'), a = mk('div', 'acts');
    x.append(mk('b', '', d.title), mk('small', '', `${d.slides.length} 枚・${new Date(d.updatedAt || 0).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`));
    if (d.kind === 'deck') a.append(link('見せる', `/slides/show/?d=${d.id}`, 'btn primary'));
    else a.append(btn('これを使う', () => { state.tpl = `my:${d.id}`; state.theme = ''; state.tab = 'units'; draw(); side(); }, 'btn primary'));
    const del = btn('消す', () => { // 押しまちがえないように、2 回で消す
      if (del.dataset.sure) { D.store.del(d.id).then(reload); return; }
      del.dataset.sure = '1'; del.textContent = '本当に消す';
      setTimeout(() => { delete del.dataset.sure; del.textContent = '消す'; }, 4000);
    }, 'btn danger');
    a.append(link('直す', `/slides/edit/?d=${d.id}`),
      btn('写す', async () => { const n = D.clone(d); n.id = D.uid(); n.title = `${d.title} のコピー`; await D.store.put(n).catch(fail); reload(); }),
      btn('書き出す', () => D.download(d)), del);
    c.append(D.mini(d.slides[0], d), x, a);
    return c;
  }
  const fail = () => say('保存できませんでした。ブラウザの空き容量と、プライベートブラウズでないかを確かめてください。', true);
  async function reload() { mine = await D.store.list().catch(() => []); draw(); side(); }
  async function save(deck) {
    try { await D.store.put(deck); location.href = `/slides/edit/?d=${deck.id}`; } catch { fail(); }
  }

  // ---------- えらぶ ----------
  function pickUnit(u) {
    Object.assign(state, { unit: u.id, tools: u.tools.map(D.toolFrom), title: u.title });
    draw(); side();
  }
  function pickTool(id) {
    if (state.unit) Object.assign(state, { unit: null, tools: [], title: '' });
    const i = state.tools.findIndex((t) => t.id === id);
    if (i >= 0) state.tools.splice(i, 1); else state.tools.push({ id });
    draw(); side();
  }

  // ---------- 右：スライドを作る ----------
  const source = () => (state.unit ? D.unitSrc(D.unitOf(state.unit)) : { tools: state.tools, title: state.title.trim() });
  let turn = 0;
  async function preview(box, count) {
    const my = ++turn;
    const deck = D.build(await D.template(state.tpl), source(), { theme: state.theme });
    if (my !== turn) return;
    count.textContent = `スライド ${deck.slides.length} 枚`;
    box.textContent = '';
    deck.slides.slice(0, 40).forEach((s, i) => box.append(D.mini(s, deck, i + 1, { closed: true })));
  }
  function side() {
    const s = $('side');
    s.textContent = '';
    if (!state.tools.length) {
      s.append(mk('h2', '', 'スライドを作る'), mk('p', 'note', '左から、単元か教材をえらんでください。教材はいくつでも組み合わせられます。'));
      return;
    }
    s.append(mk('h2', '', state.unit ? state.title : state.tools.length > 1 ? `教材 ${state.tools.length} つの組み合わせ` : D.materialOf(state.tools[0].id).title));
    const count = mk('h3', '', ''), thumbs = mk('div', 'thumbs');
    const again = () => { links(); preview(thumbs, count); };

    const ul = mk('ul', 'picked');
    state.tools.forEach((t, i) => {
      const m = D.materialOf(t.id), li = mk('li');
      li.append(mk('span', '', m.title));
      if (!state.unit) {
        const mv = mk('div', 'mv');
        const swap = (a, b) => { [state.tools[a], state.tools[b]] = [state.tools[b], state.tools[a]]; side(); };
        const up = btn('↑', () => swap(i, i - 1), ''), down = btn('↓', () => swap(i, i + 1), ''), x = btn('✕', () => pickTool(t.id), '');
        up.disabled = i === 0; down.disabled = i === state.tools.length - 1;
        up.setAttribute('aria-label', '前へ動かす'); down.setAttribute('aria-label', '後ろへ動かす'); x.setAttribute('aria-label', 'はずす');
        mv.append(up, down, x);
        li.append(mv);
        // 例の流れか、自分で作った「授業の流れ」をえらぶ
        const flows = window.Steps.loadFlows().filter((f) => f.material === t.id && f.steps.length);
        if (m.samples.length + flows.length > 1) {
          const sel = mk('select');
          sel.setAttribute('aria-label', '使う流れ');
          m.samples.forEach((x2, k) => sel.append(option(`s${k}`, `例：${x2.title}`)));
          flows.forEach((f) => sel.append(option(`f${f.id}`, `自分の流れ：${f.title || '（無題）'}`)));
          sel.value = t.flow ? `f${t.flow}` : `s${t.sample || 0}`;
          sel.addEventListener('change', () => { delete t.flow; delete t.sample; if (sel.value[0] === 'f') t.flow = sel.value.slice(1); else t.sample = Number(sel.value.slice(1)); again(); });
          li.append(sel);
        }
      }
      ul.append(li);
    });
    s.append(ul);

    const form = mk('div', 'side-form');
    if (state.unit) form.append(btn('組み合わせを変える', () => { state.unit = null; state.tab = 'tools'; draw(); side(); }));
    else if (state.tools.length > 1) {
      const t = mk('input');
      t.type = 'text'; t.value = state.title; t.placeholder = '授業の題名（なくてもよい）'; t.maxLength = 60;
      t.setAttribute('aria-label', '授業の題名');
      t.addEventListener('change', () => { state.title = t.value; again(); });
      form.append(mk('h3', '', '題名'), t);
    }
    const tpl = mk('select'), theme = mk('select'), about = mk('p', 'note');
    tpl.setAttribute('aria-label', 'テンプレート'); theme.setAttribute('aria-label', '色');
    window.DECK_TEMPLATES.forEach((x) => tpl.append(option(x.id, x.name)));
    mine.filter((d) => d.kind === 'template').forEach((d) => tpl.append(option(`my:${d.id}`, `自分の：${d.title}`)));
    tpl.value = state.tpl;
    if (!tpl.value) { state.tpl = 'standard'; tpl.value = 'standard'; }
    theme.append(option('', '色：おまかせ'), ...Object.entries(D.THEMES).map(([k, v]) => option(k, v.name)));
    theme.value = state.theme;
    const tell = () => { const x = window.DECK_TEMPLATES.find((y) => y.id === state.tpl); about.textContent = x ? x.about : ''; };
    tell();
    tpl.addEventListener('change', () => { state.tpl = tpl.value; tell(); again(); });
    theme.addEventListener('change', () => { state.theme = theme.value; again(); });
    const row = mk('div', 'row');
    row.append(tpl, theme);
    form.append(mk('h3', '', 'テンプレートと色'), row, about);
    s.append(form);

    const acts = mk('div', 'acts-main'), show = link('授業で見せる', '#', 'btn primary'), print = link('印刷・PDF', '#');
    const r = mk('div', 'row'), r2 = mk('div', 'row');
    const copy = btn('生徒用の URL をコピー', async () => {
      const url = `${location.origin}/slides/show/?${D.paramsOf({ ...state, tpl: 'study', theme: '' })}`;
      try { await navigator.clipboard.writeText(url); copy.textContent = 'コピーしました'; } catch { window.open(url); }
      setTimeout(() => { copy.textContent = '生徒用の URL をコピー'; }, 2000);
    });
    copy.title = '生徒が自分の端末で、自分のペースで進めるスライド（テンプレート「生徒が進める」）の URL です';
    // 自分の流れや自分のテンプレートは、この端末にしかない。URL では渡せない
    function links() {
      const p = D.paramsOf({ ...state, title: state.title.trim() });
      show.href = `/slides/show/?${p}`;
      print.href = `/slides/show/?${p}&print=1`;
      copy.hidden = state.tools.some((t) => t.flow);
    }
    r.append(btn('自分用に直す', async () => save(D.build(await D.template(state.tpl), source(), { theme: state.theme }))), print);
    r2.append(copy);
    acts.append(show, r, r2);
    s.append(acts, count, thumbs);
    again();
  }

  // ---------- 操作 ----------
  document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => { state.tab = b.dataset.tab; state.limit = PAGE; say(''); draw(); }));
  for (const id of ['q', 'kind', 'grade', 'sec']) $(id).addEventListener('input', () => { state.limit = PAGE; draw(); });
  $('more').addEventListener('click', () => { state.limit += PAGE; draw(); });
  $('newDeck').addEventListener('click', () => save(D.normalize({ title: '新しいスライド', slides: [{ layout: 'title', data: { title: '新しいスライド' } }, { layout: 'list' }] })));
  $('file').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try { const d = await D.readFile(f); await D.store.put(d); say(`「${d.title}」を読みこみました。`); if (d.kind === 'template') state.tab = 'tpls'; reload(); } catch (err) { say(err.message || '読みこめませんでした', true); }
  });

  if (q.get('t')) state.tools = q.get('t').split(',').map(D.toolFrom).filter((t) => D.materialOf(t.id));
  if (q.get('tpl')) state.tpl = q.get('tpl');
  await reload();
})();
