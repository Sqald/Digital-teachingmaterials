'use strict';

/*
 * 授業スライドのしくみ（slides/ の一覧・編集・発表の 3 つのページで共通）。
 *
 *   テンプレート ＋ 差しこむデータ ＝ スライド
 *
 * テンプレート（assets/deck-templates.js）は {{題名}} や {{発問}} のような差しこみ口をもつスライドの並び。
 * データは教材ごとにもうある情報（トップページのカード・assets/materials.js の例の流れ・assets/notes.js のねらい）を使う。
 * だから新しい教材を足せば、スライドも自動でできる。スライドのために書き足すものはない。
 *
 * スライド 1 枚の形（1280×720 の座標）
 *   { id, layout, data: { 枠の名前: 中身 }, over: { 枠の名前: { x, y, w, h, size, … } }, els: [自由に置いた物], bg, notes }
 *   ・layout の枠（LAYOUTS の slots）に data を流しこみ、over で位置や大きさを上書きする
 *   ・els は { id, type: 'text'|'shape'|'image'|'table'|'tool'|'thumb'|'lines', x, y, w, h, z, build, … }
 *   ・テンプレートのスライドには each（'tool'＝教材ごと・'step'＝ステップごとにくり返す）と
 *     when（その差しこみが空なら出さない。'!' を付けると逆）が付く
 *   ・テンプレートから作ったスライドには gen（もとの差しこみ口）が残るので、あとで別の教材に差しかえられる
 *
 * 文字の中の書き方： **太字**　==マーカー==　[[押すと開く答え]]　{{差しこみ}}
 * 保存はこの端末のブラウザの中（IndexedDB）だけ。サーバのデータベースは使わない。
 */
(function () {
  const W = 1280, H = 720;

  const THEMES = {
    paper: { name: 'ノート', bg: '#fbfaf6', ink: '#1f2933', soft: '#5b6672', accent: '#1f6fc0', warm: '#c8501e', line: '#d9d4c8', panel: '#e9f1fa', softBg: '#e9f1fa', mark: '#ffe98a' },
    white: { name: '白', bg: '#ffffff', ink: '#111827', soft: '#5b6672', accent: '#1d4ed8', warm: '#c2410c', line: '#d5d9e0', panel: '#eef2f8', softBg: '#eef2f8', mark: '#fff09a' },
    board: { name: '黒板', bg: '#1f4d3d', ink: '#f7f7ee', soft: '#c3d6cc', accent: '#ffe07a', warm: '#ffb59a', line: '#5f8777', panel: '#2b6150', softBg: '#2b6150', mark: '#7a6a1c' },
    night: { name: '夜', bg: '#141b2b', ink: '#f1f4fa', soft: '#aab6ca', accent: '#7cc4ff', warm: '#ffb07a', line: '#3d4a63', panel: '#212c43', softBg: '#212c43', mark: '#6b5a12' },
    leaf: { name: '若葉', bg: '#f4f9f1', ink: '#1d3024', soft: '#546b5b', accent: '#23784a', warm: '#b4531a', line: '#cbdcc9', panel: '#e0f0de', softBg: '#e0f0de', mark: '#fbe98a' },
    sakura: { name: 'さくら', bg: '#fff8f8', ink: '#33242a', soft: '#75606a', accent: '#b23a68', warm: '#a8521a', line: '#ecd3da', panel: '#fbe7ed', softBg: '#fbe7ed', mark: '#ffeb99' },
  };
  const COLORS = [['ink', '文字の色'], ['soft', 'うすい文字'], ['accent', '強調の色'], ['warm', 'もう 1 つの強調'], ['line', '線'], ['panel', 'うすい面'], ['bg', '背景']];

  const T = (o) => ({ type: 'text', size: 30, color: 'ink', align: 'left', valign: 'top', ...o });
  const HEAD = T({ x: 64, y: 40, w: 1152, h: 76, size: 42, bold: true, valign: 'middle', label: '見出し' });

  const LAYOUTS = {
    title: { name: '表紙', slots: {
      sub: T({ x: 72, y: 150, w: 640, h: 48, size: 26, color: 'accent', bold: true, valign: 'bottom', label: '教科など' }),
      title: T({ x: 72, y: 206, w: 640, h: 230, size: 62, bold: true, label: '題名' }),
      body: T({ x: 72, y: 450, w: 640, h: 140, size: 26, color: 'soft', label: '説明' }),
      pic: { type: 'thumb', x: 760, y: 190, w: 448, h: 252, label: '図' },
    } },
    section: { name: '中とびら', slots: {
      sub: T({ x: 72, y: 130, w: 660, h: 46, size: 26, color: 'accent', bold: true, label: '番号' }),
      title: T({ x: 72, y: 180, w: 660, h: 150, size: 50, bold: true, label: '題名' }),
      body: T({ x: 72, y: 346, w: 660, h: 260, size: 28, label: '説明' }),
      pic: { type: 'thumb', x: 772, y: 200, w: 436, h: 246, label: '図' },
    } },
    question: { name: '問い', slots: {
      title: T({ x: 72, y: 72, w: 1136, h: 56, size: 30, bold: true, color: 'accent', label: '見出し' }),
      body: T({ x: 72, y: 148, w: 1136, h: 390, size: 48, bold: true, valign: 'middle', label: '問い' }),
      foot: T({ x: 72, y: 560, w: 1136, h: 100, size: 28, color: 'soft', label: '活動の指示' }),
    } },
    list: { name: '見出しと文', slots: { title: HEAD, body: T({ x: 72, y: 146, w: 1136, h: 510, size: 34, bullet: true, label: '本文' }) } },
    listpic: { name: '文と図', slots: { title: HEAD, body: T({ x: 72, y: 146, w: 620, h: 510, size: 32, bullet: true, label: '本文' }), pic: { type: 'image', x: 730, y: 150, w: 486, h: 490, label: '画像' } } },
    two: { name: '2 つをくらべる', slots: {
      title: HEAD,
      ah: T({ x: 72, y: 142, w: 550, h: 54, size: 32, bold: true, color: 'accent', label: '左の見出し' }),
      a: T({ x: 72, y: 206, w: 550, h: 450, size: 30, bullet: true, label: '左' }),
      bh: T({ x: 658, y: 142, w: 550, h: 54, size: 32, bold: true, color: 'warm', label: '右の見出し' }),
      b: T({ x: 658, y: 206, w: 550, h: 450, size: 30, bullet: true, label: '右' }),
    } },
    tool: { name: '教材を動かす', slots: {
      title: T({ x: 32, y: 12, w: 270, h: 86, size: 26, bold: true, color: 'accent', valign: 'middle', label: 'ステップの名前' }),
      body: T({ x: 314, y: 12, w: 934, h: 86, size: 30, bold: true, valign: 'middle', label: '発問' }),
      tool: { type: 'tool', x: 24, y: 106, w: 1232, h: 586, label: '教材' },
    } },
    toolside: { name: '発問と教材', slots: {
      title: T({ x: 36, y: 40, w: 330, h: 84, size: 28, bold: true, color: 'accent', valign: 'middle', label: 'ステップの名前' }),
      body: T({ x: 36, y: 136, w: 330, h: 500, size: 30, bold: true, label: '発問' }),
      tool: { type: 'tool', x: 384, y: 24, w: 872, h: 668, label: '教材' },
    } },
    toolfull: { name: '教材を全面に', slots: { tool: { type: 'tool', x: 0, y: 0, w: 1280, h: 720, label: '教材' } } },
    write: { name: '書きこむ', slots: {
      title: HEAD,
      body: T({ x: 72, y: 128, w: 1136, h: 140, size: 30, valign: 'middle', label: '発問・指示' }),
      lines: { type: 'lines', x: 72, y: 276, w: 1136, h: 384, color: 'line', label: '書きこむ線' },
    } },
    table: { name: '表', slots: { title: HEAD, table: { type: 'table', x: 72, y: 150, w: 1136, h: 490, size: 28, label: '表（1 行に 1 段、| で区切る）' } } },
    big: { name: '大きな一言', slots: { body: T({ x: 72, y: 120, w: 1136, h: 480, size: 76, bold: true, align: 'center', valign: 'middle', label: '文' }) } },
    blank: { name: '白紙', slots: {} },
  };

  // ---------- 小さな道具 ----------
  const uid = () => Math.random().toString(36).slice(2, 10);
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  // 深い写し。文字列はそのまま共有するので、画像（長い文字列）が入っていても軽い
  function clone(v) {
    if (Array.isArray(v)) return v.map(clone);
    if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) o[k] = clone(v[k]); return o; }
    return v;
  }
  const materialOf = (id) => (window.MATERIALS || []).find((m) => m.id === id) || null;

  // ---------- 教材のデータ（トップページのカードから：説明・図・分野） ----------
  let catalogP = null;
  const catalog = new Map();
  function loadCatalog() {
    if (!catalogP) {
      catalogP = fetch('/').then((r) => r.text()).then((html) => {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        let section = '';
        for (const e of doc.querySelectorAll('main.section h2, main.section a.card')) {
          if (e.tagName === 'H2') { section = e.textContent.trim(); continue; }
          const id = (e.getAttribute('href') || '').replace(/^simulations\/|\/$/g, '');
          catalog.set(id, { section, desc: (e.querySelector('p') || {}).textContent || '', tag: (e.querySelector('.card-tag') || {}).textContent || '', svg: e.querySelector('.card-thumb svg') });
        }
      }).catch(() => { catalogP = null; });
    }
    return catalogP;
  }
  let notesP = null;
  function loadNotes() {
    if (window.DESIGN_NOTES) return null;
    if (!notesP) notesP = new Promise((ok) => { const s = mk('script'); s.src = '/assets/notes.js'; s.onload = s.onerror = ok; document.head.append(s); });
    return notesP;
  }
  // 差しこむデータがそろうまで待つ
  const ready = () => Promise.all([loadCatalog(), loadNotes()]);

  // ---------- テンプレートにデータを差しこむ ----------
  // 教材の文に ** や [[ があっても、太字や答えの印と読まないように、見えない文字をはさむ
  const plain = (s) => String(s ?? '').replace(/\*(?=\*)|=(?==)|\[(?=\[)|\](?=\])|\{(?=\{)|\}(?=\})/g, '$&⁠');
  const lines = (a) => (a || []).map(plain).join('\n');

  function stepsOf(id, pick) {
    const m = materialOf(id);
    if (!m) return [];
    if (pick && pick.flow && window.Steps) {
      const f = window.Steps.loadFlows().find((x) => x.id === pick.flow && x.material === id);
      if (f) return f.steps;
    }
    const s = (m.samples || [])[(pick && pick.sample) || 0] || (m.samples || [])[0];
    return s ? s.steps : [];
  }

  // src = { tools: [{ id, sample?, flow? }], title?, subject?, question?, summary?: [文] }
  function contexts(src) {
    const notes = window.DESIGN_NOTES || {};
    const list = src.tools.map((t) => (typeof t === 'string' ? { id: t } : t)).filter((t) => materialOf(t.id));
    const tools = list.map((t, i) => {
      const m = materialOf(t.id), c = catalog.get(t.id) || {}, n = notes[t.id] || {};
      const steps = stepsOf(t.id, t);
      return {
        教材名: plain(m.title), 教材の番号: String(i + 1), 教科: plain(m.tag), 分野: plain(c.section), 説明: plain(c.desc),
        ねらい: plain(n.aim), 工夫: lines(n.points), つまずき: lines(n.pitfalls), 注意: lines(n.caveats),
        ステップ一覧: steps.map((s, k) => plain(s.title || `ステップ ${k + 1}`)).join('\n'),
        図: { tool: m.id, values: {} }, 教材: { tool: m.id, values: {} },
        steps: steps.map((s, k) => ({
          ステップ名: plain(s.title), 発問: plain(s.message || s.title), 番号: String(k + 1), ステップの数: String(steps.length),
          教材: { tool: m.id, values: clone(s.values || {}), step: k, count: steps.length },
        })),
      };
    });
    const one = tools.length === 1 ? tools[0] : null;
    const first = tools[0] || {};
    const base = {
      ...(one || { 図: first['図'], 教材: first['教材'] }),
      題名: src.title ? plain(src.title) : one ? one['教材名'] : tools.map((t) => t['教材名']).join('・'),
      教科: src.subject ? plain(src.subject) : [...new Set(tools.map((t) => t['教科']))].join('／'),
      問い: src.question ? plain(src.question) : one ? one['説明'] : '',
      問いの見出し: src.question ? '今日の問い' : '今日しらべること', // 教材 1 つのときは、説明の文が入るので
      まとめ: (src.summary || []).join('\n'), // 単元のまとめは [[答え]] を使って書く
      流れ: one ? one['ステップ一覧'] : tools.map((t) => t['教材名']).join('\n'),
      ねらい: tools.map((t) => t['ねらい']).filter(Boolean).join('\n'),
      複数: tools.length > 1 ? '1' : '',
    };
    delete base.steps;
    return { base, tools };
  }
  // 編集の画面で見せる、差しこみ口の一覧
  const KEYS = {
    全体: ['題名', '教科', '問い', '問いの見出し', '流れ', 'まとめ', 'ねらい'],
    教材ごと: ['教材名', '教材の番号', '分野', '説明', '工夫', 'つまずき', '注意', 'ステップ一覧'],
    ステップごと: ['ステップ名', '発問', '番号', 'ステップの数'],
  };

  const WHOLE = /^\{\{([^{}]+)\}\}$/;
  const hasKey = (v) => typeof v === 'string' && /\{\{[^{}]+\}\}/.test(v);
  // 差しこむ中身が空で、ほかに文字もない行は消す
  function fill(v, ctx) {
    if (typeof v !== 'string') return clone(v);
    const m = v.match(WHOLE);
    if (m && ctx[m[1]] && typeof ctx[m[1]] === 'object') return clone(ctx[m[1]]);
    return v.split('\n').map((line) => {
      if (!hasKey(line)) return line;
      let any = false;
      const out = line.replace(/\{\{([^{}]+)\}\}/g, (_, k) => { const x = typeof ctx[k] === 'string' ? ctx[k] : ''; if (x) any = true; return x; });
      return any ? out : null;
    }).filter((l) => l !== null).join('\n');
  }

  function instance(t, ctx, k) {
    const s = { id: uid(), layout: t.layout, data: {}, over: clone(t.over || {}), els: clone(t.els || []), notes: fill(t.notes || '', ctx) };
    if (t.bg) s.bg = t.bg;
    const raw = {}, val = {};
    const keep = (key, a, b) => { if (hasKey(a)) { raw[key] = a; val[key] = clone(b); } };
    for (const key of Object.keys(t.data || {})) { s.data[key] = fill(t.data[key], ctx); keep(key, t.data[key], s.data[key]); }
    for (const e of s.els) {
      for (const p of ['text', 'ref']) if (hasKey(e[p])) { const a = e[p]; e[p] = fill(a, ctx); keep(`el:${e.id}:${p}`, a, e[p]); }
    }
    keep('notes', t.notes || '', s.notes);
    s.gen = { k, each: t.each || '', when: t.when || '', raw, val };
    return s;
  }

  // テンプレート（slides の並び）とデータから、スライドを作る
  function build(tpl, src, opt = {}) {
    const { base, tools } = contexts(src);
    const out = [];
    const use = (t, ctx) => !t.when || (t.when[0] === '!' ? !ctx[t.when.slice(1)] : !!ctx[t.when]);
    const list = tpl.slides;
    for (let i = 0; i < list.length;) {
      if (!list[i].each) { if (use(list[i], base)) out.push(instance(list[i], base, i)); i++; continue; }
      let end = i;
      while (end < list.length && list[end].each) end++;
      for (const tool of tools) {
        const { steps, ...flat } = tool, ctx = { ...base, ...flat };
        for (let a = i; a < end;) {
          if (list[a].each === 'tool') { if (use(list[a], ctx)) out.push(instance(list[a], ctx, a)); a++; continue; }
          let b = a;
          while (b < end && list[b].each === 'step') b++;
          for (const st of steps) for (let q = a; q < b; q++) { const c = { ...ctx, ...st }; if (use(list[q], c)) out.push(instance(list[q], c, q)); }
          a = b;
        }
      }
      i = end;
    }
    // 今回は出さなかったスライド（when）も持っておく。別の教材に差しかえたときに使う
    const made = new Set(out.map((s) => s.gen.k));
    const rest = list.map((t, k) => ({ k, slide: clone(t) })).filter((r) => !made.has(r.k));
    return normalize({ kind: 'deck', title: src.title || base['題名'], theme: opt.theme || tpl.theme || 'paper', slides: out, rest, src: clone(src), tpl: { id: tpl.id, name: tpl.name } });
  }

  // スライドをテンプレートにもどす。直した見た目と、書きかえた文は残り、差しこんだ文だけ {{…}} にもどる
  function toTemplate(deck, name) {
    const seen = new Set(), slides = [];
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const rest = clone(deck.rest || []);
    for (const s of deck.slides) {
      const t = clone(s), g = t.gen;
      while (g && rest.length && rest[0].k < g.k) slides.push(rest.shift().slide);
      delete t.gen;
      t.id = uid();
      if (g) {
        if (seen.has(g.k)) continue;
        seen.add(g.k);
        if (g.each) t.each = g.each;
        if (g.when) t.when = g.when;
        for (const key of Object.keys(g.raw)) {
          if (key === 'notes') { if (same(t.notes, g.val.notes)) t.notes = g.raw.notes; } else if (key.startsWith('el:')) {
            const [, id, p] = key.split(':'), e = t.els.find((x) => x.id === id);
            if (e && same(e[p], g.val[key])) e[p] = g.raw[key];
          } else if (same(t.data[key], g.val[key])) t.data[key] = g.raw[key];
        }
      }
      slides.push(t);
    }
    slides.push(...rest.map((r) => r.slide));
    return normalize({ kind: 'template', id: uid(), title: name || `${deck.title}（テンプレート）`, theme: deck.theme, nums: deck.nums, trans: deck.trans, slides });
  }

  // ---------- 読みこんだデータをととのえる（ほかの人のファイルでも安全に開けるように） ----------
  const num = (v, d, a = -4000, b = 4000) => (v !== null && v !== '' && Number.isFinite(Number(v)) ? Math.max(a, Math.min(b, Number(v))) : d);
  const str = (v, max = 20000) => (typeof v === 'string' ? v.slice(0, max) : '');
  const color = (v) => (typeof v === 'string' && (COLORS.some(([c]) => c === v) || v === 'none' || /^#[0-9a-f]{6}$/i.test(v)) ? v : undefined);
  const ID = /^[a-z0-9-]{1,40}$/;
  const IMG = /^data:image\/(png|jpeg|gif|webp|svg\+xml)[;,]/;
  const img = (v) => (typeof v === 'string' && IMG.test(v) ? v : '');
  const TYPES = ['text', 'shape', 'image', 'table', 'tool', 'thumb', 'lines'];
  const SHAPES = { rect: '四角', round: '角丸', ellipse: '丸', triangle: '三角', line: '線', arrow: '矢印', bubble: 'ふきだし' };
  const toolVal = (v) => {
    if (typeof v === 'string') return WHOLE.test(v) ? v : null;
    if (!v || typeof v !== 'object' || !/^[a-z0-9-]{1,64}$/.test(v.tool || '')) return null;
    const o = { tool: v.tool, values: {} };
    if (v.values && typeof v.values === 'object') for (const [k, x] of Object.entries(v.values)) if (x === null || ['string', 'number', 'boolean'].includes(typeof x)) o.values[k] = x;
    if (Number.isInteger(v.step)) { o.step = v.step; o.count = num(v.count, 1); }
    return o;
  };
  function cleanBox(e) {
    const o = {};
    for (const k of ['x', 'y', 'w', 'h', 'rot', 'z', 'radius', 'sw', 'build']) if (k in e) { const v = num(e[k], undefined); if (v !== undefined) o[k] = v; }
    if ('size' in e) o.size = num(e.size, 30, 6, 400);
    if (e.zoom) o.zoom = num(e.zoom, 1, 0.3, 3);
    for (const k of ['color', 'fill', 'stroke']) { const v = color(e[k]); if (v) o[k] = v; }
    for (const k of ['bold', 'italic', 'under', 'bullet', 'hide']) if (k in e) o[k] = !!e[k];
    if (['left', 'center', 'right'].includes(e.align)) o.align = e.align;
    if (['top', 'middle', 'bottom'].includes(e.valign)) o.valign = e.valign;
    return o;
  }
  function cleanEl(e) {
    if (!e || !TYPES.includes(e.type)) return null;
    const o = { x: 100, y: 100, w: 300, h: 120, ...cleanBox(e), id: ID.test(e.id || '') ? e.id : uid(), type: e.type };
    if (e.type === 'text' || e.type === 'table') o.text = str(e.text);
    if (e.type === 'shape') o.shape = SHAPES[e.shape] ? e.shape : 'rect';
    if (e.type === 'image') { o.src = img(e.src); o.alt = str(e.alt, 200); }
    if (e.type === 'tool' || e.type === 'thumb') o.ref = toolVal(e.ref);
    return o;
  }
  function cleanSlide(s) {
    s = s && typeof s === 'object' ? s : {};
    const layout = Object.hasOwn(LAYOUTS, s.layout || '') ? s.layout : 'blank', slots = LAYOUTS[layout].slots;
    const o = { id: ID.test(s.id || '') ? s.id : uid(), layout, data: {}, over: {}, els: (Array.isArray(s.els) ? s.els : []).map(cleanEl).filter(Boolean), notes: str(s.notes) };
    for (const k of Object.keys(slots)) {
      const v = (s.data || {})[k], type = slots[k].type;
      if (v !== undefined) o.data[k] = type === 'tool' || type === 'thumb' ? toolVal(v) : type === 'image' ? img(v) : str(v);
      if (s.over && s.over[k]) o.over[k] = cleanBox(s.over[k]);
    }
    const bg = color(s.bg); if (bg) o.bg = bg;
    if (['tool', 'step'].includes(s.each)) o.each = s.each;
    if (typeof s.when === 'string' && s.when) o.when = s.when.slice(0, 20);
    if (s.gen && typeof s.gen === 'object' && s.gen.raw && s.gen.val) o.gen = clone(s.gen);
    return o;
  }
  function normalize(d) {
    if (!d || !Array.isArray(d.slides)) return null;
    const o = { v: 1, kind: d.kind === 'template' ? 'template' : 'deck', id: ID.test(d.id || '') ? d.id : uid(), title: str(d.title, 200) || '名前のないスライド', theme: Object.hasOwn(THEMES, d.theme || '') ? d.theme : 'paper', trans: d.trans === 'none' ? 'none' : 'fade', nums: d.nums !== false, slides: d.slides.slice(0, 500).map(cleanSlide) };
    const ids = new Set();
    for (const s of o.slides) { while (ids.has(s.id)) s.id = uid(); ids.add(s.id); }
    if (!o.slides.length) o.slides.push(cleanSlide({ layout: 'title' }));
    if (d.src && Array.isArray(d.src.tools)) o.src = clone(d.src);
    if (Array.isArray(d.rest) && d.rest.length) o.rest = d.rest.slice(0, 100).filter((r) => r && Number.isInteger(r.k)).map((r) => ({ k: r.k, slide: cleanSlide(r.slide) }));
    if (d.tpl && d.tpl.id) o.tpl = { id: str(d.tpl.id, 60), name: str(d.tpl.name, 100) };
    if (d.updatedAt) o.updatedAt = num(d.updatedAt, 0, 0, 1e15);
    return o;
  }

  // ---------- 1 枚をかく ----------
  const css = (c) => (!c || c === 'none' ? 'transparent' : c[0] === '#' ? c : `var(--dk-${c})`);
  function applyTheme(el, id) {
    const t = THEMES[id] || THEMES.paper;
    for (const [k, v] of Object.entries(t)) if (k !== 'name') el.style.setProperty(`--dk-${k === 'softBg' ? 'soft-bg' : k}`, v);
  }

  // 枠と自由に置いた物を、下から順の 1 つの並びにする。key は 'slot:title' や 'el:ab12'
  function elements(slide) {
    const out = [];
    const slots = (LAYOUTS[slide.layout] || LAYOUTS.blank).slots;
    Object.keys(slots).forEach((k, i) => {
      const o = { z: i, ...slots[k], ...(slide.over[k] || {}), key: `slot:${k}`, slot: k };
      const v = slide.data[k];
      if (o.type === 'text' || o.type === 'table') o.text = v || '';
      else if (o.type === 'image') o.src = v || '';
      else if (o.type !== 'lines') o.ref = v || null;
      o.empty = o.type !== 'lines' && !v;
      out.push(o);
    });
    slide.els.forEach((e, i) => out.push({ z: 100 + i, ...e, key: `el:${e.id}` }));
    return out.filter((o) => !o.hide).sort((a, b) => a.z - b.z);
  }

  const INLINE = /\*\*([^\n]+?)\*\*|==([^\n]+?)==|\[\[([^\n]+?)\]\]|\{\{([^{}\n]+)\}\}/g;
  function inline(box, text, opt) {
    let at = 0;
    for (const m of text.matchAll(INLINE)) {
      box.append(text.slice(at, m.index));
      at = m.index + m[0].length;
      if (m[1] !== undefined) { const b = mk('strong'); inline(b, m[1], opt); box.append(b); } else if (m[2] !== undefined) { const b = mk('mark'); inline(b, m[2], opt); box.append(b); } else if (m[3] !== undefined) box.append(mk('span', `dk-blank${opt.closed ? ' closed' : ''}`, m[3]));
      else box.append(mk('span', 'dk-key', `{{${m[4]}}}`));
    }
    box.append(text.slice(at));
  }
  function textStyle(el, o) {
    const s = el.style;
    s.fontSize = `${o.size || 30}px`;
    s.color = css(o.color || 'ink');
    s.fontWeight = o.bold ? '700' : '400';
    s.fontStyle = o.italic ? 'italic' : '';
    s.textDecoration = o.under ? 'underline' : '';
    s.textAlign = o.align || 'left';
  }

  const NS = 'http://www.w3.org/2000/svg';
  function shapeSvg(o) {
    const svg = document.createElementNS(NS, 'svg');
    const w = Math.max(1, o.w), h = Math.max(1, o.h), sw = o.sw ?? 4, p = sw / 2;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const add = (tag, at) => {
      const e = document.createElementNS(NS, tag);
      for (const [k, v] of Object.entries(at)) e.setAttribute(k, v);
      Object.assign(e.style, { fill: css(o.fill), stroke: css(o.stroke), strokeWidth: sw, strokeLinejoin: 'round' });
      svg.append(e);
      return e;
    };
    if (o.shape === 'ellipse') add('ellipse', { cx: w / 2, cy: h / 2, rx: Math.max(0, w / 2 - p), ry: Math.max(0, h / 2 - p) });
    else if (o.shape === 'triangle') add('path', { d: `M${w / 2} ${p}L${w - p} ${h - p}L${p} ${h - p}Z` });
    else if (o.shape === 'line') add('path', { d: `M${p} ${h / 2}L${w - p} ${h / 2}` });
    else if (o.shape === 'arrow') { // 左から右への矢印。向きは回転で変える
      const a = Math.max(14, sw * 4);
      add('path', { d: `M${p} ${h / 2}L${w - a * 0.8} ${h / 2}` });
      const hd = add('path', { d: `M${w} ${h / 2}L${w - a} ${h / 2 - a * 0.6}L${w - a} ${h / 2 + a * 0.6}Z` });
      hd.style.fill = css(o.stroke); hd.style.strokeWidth = 0;
    } else if (o.shape === 'bubble') {
      const b = h * 0.8, r = Math.min(24, w / 4, b / 3);
      add('path', { d: `M${r} ${p}H${w - r}Q${w - p} ${p} ${w - p} ${r}V${b - r}Q${w - p} ${b} ${w - r} ${b}H${w * 0.36}L${w * 0.18} ${h - p}L${w * 0.2} ${b}H${r}Q${p} ${b} ${p} ${b - r}V${r}Q${p} ${p} ${r} ${p}Z` });
    } else add('rect', { x: p, y: p, width: Math.max(0, w - sw), height: Math.max(0, h - sw), rx: o.shape === 'round' ? Math.min(28, h / 3) : 0 });
    return svg;
  }
  const thumbOf = (id) => { const c = catalog.get(id); return c && c.svg ? document.importNode(c.svg, true) : null; };

  function place(el, o) {
    const s = el.style;
    s.left = `${o.x}px`; s.top = `${o.y}px`; s.width = `${o.w}px`; s.height = `${o.h}px`;
    s.transform = o.rot ? `rotate(${o.rot}deg)` : '';
    s.zIndex = o.z + 1;
  }
  const CLASS = { text: 'dk-text', shape: 'dk-shape', image: 'dk-image', table: 'dk-table', tool: 'dk-tool', thumb: 'dk-thumb', lines: 'dk-lines' };
  function drawEl(o, opt) {
    const el = mk('div', `dk-el ${CLASS[o.type]}`);
    el.dataset.key = o.key;
    place(el, o);
    if (o.type === 'text') {
      if (o.valign === 'middle') el.classList.add('mid');
      if (o.valign === 'bottom') el.classList.add('end');
      if (o.bullet) el.classList.add('list');
      textStyle(el, o);
      if (o.fill && o.fill !== 'none') Object.assign(el.style, { background: css(o.fill), padding: '10px 18px', borderRadius: `${o.radius ?? 12}px` });
      for (const line of (o.text || '').split('\n')) { const p = mk('p', line.trim() ? '' : 'blank'); inline(p, line, opt); el.append(p); }
    } else if (o.type === 'shape') el.append(shapeSvg(o));
    else if (o.type === 'image') {
      if (o.src) { const i = mk('img'); i.src = o.src; i.alt = o.alt || ''; i.draggable = false; el.append(i); }
    } else if (o.type === 'table') {
      textStyle(el, o);
      const t = mk('table');
      (o.text || '').split('\n').forEach((line, r) => {
        const tr = mk('tr');
        for (const c of line.split('|')) { const td = mk(r ? 'td' : 'th'); inline(td, c.trim(), opt); tr.append(td); }
        t.append(tr);
      });
      el.append(t);
    } else if (o.type === 'thumb') {
      const v = o.ref && thumbOf(o.ref.tool);
      if (v) el.append(v);
      else { el.style.fontSize = '28px'; el.style.padding = '20px'; el.append(mk('span', 'dk-key', typeof o.ref === 'string' ? o.ref : '図')); }
    } else if (o.type === 'lines') {
      el.style.background = `repeating-linear-gradient(transparent 0 62px, ${css(o.color || 'line')} 62px 64px)`;
    } else if (o.type === 'tool') {
      const ph = mk('div', 'ph'), m = o.ref && materialOf(o.ref.tool), v = m && thumbOf(m.id);
      if (v) ph.append(v);
      ph.append(mk('div', '', m ? m.title : typeof o.ref === 'string' ? o.ref : '教材をえらんでください'));
      if (m) ph.append(mk('small', '', `${location.host}${m.path}`));
      el.append(ph);
    }
    return el;
  }

  // opt: { mode: 'edit'|'show'|'thumb', closed: 答えをとじておく, no: ページ番号 }
  function render(slide, deck, opt = {}) {
    const root = mk('div', 'dk-slide');
    applyTheme(root, deck.theme);
    if (slide.bg) root.style.background = css(slide.bg);
    for (const o of elements(slide)) {
      if (o.empty && opt.mode !== 'edit') continue;
      const el = drawEl(o, opt);
      if (o.empty) {
        el.classList.add('dk-empty');
        if (o.type !== 'tool') { el.textContent = o.label || ''; if (o.type !== 'text') el.style.fontSize = '24px'; }
      }
      root.append(el);
    }
    if (deck.nums && opt.no && slide.layout !== 'title') root.append(mk('div', 'dk-num', String(opt.no)));
    return root;
  }
  // 枠からはみ出す文字を小さくする（画面に置いたあとで呼ぶ）。12px でもおさまらないものの数を返す
  function fit(root) {
    let over = 0;
    for (const el of root.querySelectorAll('.dk-text, .dk-table')) {
      const inner = el.classList.contains('dk-table') ? el.firstElementChild : null;
      const tooBig = () => (inner ? inner.offsetHeight > el.clientHeight + 1 : el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1);
      let size = parseFloat(el.style.fontSize);
      while (size > 12 && tooBig()) { size = Math.max(12, size * 0.94); el.style.fontSize = `${size}px`; }
      if (tooBig()) over++;
    }
    return over;
  }
  // 縮小した見本。幅が変わっても合うように追いかける
  const scale = (box) => { const s = box.firstElementChild; if (s && box.clientWidth) s.style.transform = `scale(${box.clientWidth / W})`; };
  const ro = new ResizeObserver((list) => { for (const e of list) { if (e.target.isConnected) { if (!e.target.dataset.fit && e.target.clientWidth) { e.target.dataset.fit = '1'; fit(e.target); } scale(e.target); } else ro.unobserve(e.target); } });
  function mini(slide, deck, no, opt = {}) {
    const box = mk('div', 'dk-mini');
    box.append(render(slide, deck, { mode: 'thumb', no, ...opt }));
    ro.observe(box);
    return box;
  }

  // ---------- スライドの中で教材を動かす ----------
  // 教材は iframe で開き、授業モードと同じ知らせ（dtm-view）でステップの設定を渡す。
  // 同じ教材が続く間は iframe をそのまま使うので、スライドを進めても読み直しにならない。
  class ToolLayer {
    constructor(stage, { live = true, onKey } = {}) {
      Object.assign(this, { stage, live, onKey, pool: new Map() });
      window.addEventListener('message', (e) => {
        if (e.origin !== location.origin || !e.data || e.data.type !== 'dtm-ready') return;
        for (const f of this.pool.values()) if (e.source === f.frame.contentWindow) { f.ready = true; this.send(f); }
      });
    }
    // items: elements() の tool。next は次に使う教材の id（先に読みこんでおく）。出している教材の id を返す
    show(slideId, items, next = []) {
      const used = new Set();
      for (const o of items) {
        const m = o.ref && materialOf(o.ref.tool);
        if (!m || used.has(m.id)) continue; // 同じ教材は 1 枚に 1 つだけ動かす
        used.add(m.id);
        const f = this.get(m);
        f.box.style.visibility = ''; f.used = Date.now();
        this.place(f, o);
        const key = `${slideId}:${o.key}:${JSON.stringify(o.ref)}`;
        if (f.key !== key) {
          f.key = key;
          f.view = { flow: 'deck', step: o.ref.step || 0, count: o.ref.count || 0, title: '', message: '', values: o.ref.values || {}, at: Date.now() + Math.random() };
          this.send(f);
        }
      }
      for (const id of next) { const m = !this.pool.has(id) && materialOf(id); if (m) this.get(m).used = Date.now(); }
      for (const [id, f] of this.pool) if (!used.has(id)) f.box.style.visibility = 'hidden';
      const spare = [...this.pool].filter(([id]) => !used.has(id) && !next.includes(id)).sort((a, b) => b[1].used - a[1].used);
      for (const [id, f] of spare.slice(1)) { f.box.remove(); this.pool.delete(id); }
      return used;
    }
    get(m) {
      const had = this.pool.get(m.id);
      if (had) return had;
      const box = mk('div', 'dk-frame'), frame = mk('iframe');
      frame.title = m.title;
      if (!this.live) box.style.pointerEvents = 'none';
      const f = { box, frame, ready: false, key: '', view: null, used: 0 };
      frame.addEventListener('load', () => {
        try {
          const d = frame.contentDocument, st = d.createElement('style');
          st.textContent = '.site-header{display:none!important}';
          d.head.append(st);
          if (this.onKey) d.addEventListener('keydown', (e) => this.onKey(e, true));
        } catch { /* 開けなければそのまま */ }
      });
      frame.src = m.path;
      box.append(frame);
      box.style.visibility = 'hidden';
      this.place(f, { x: 24, y: 106, w: 1232, h: 586, z: 0 });
      this.stage.append(box);
      this.pool.set(m.id, f);
      return f;
    }
    place(f, o) {
      place(f.box, o);
      f.o = o;
      const z = o.zoom || f.auto || 0.85;
      Object.assign(f.frame.style, { width: `${o.w / z}px`, height: `${o.h / z}px`, transform: `scale(${z})` });
    }
    send(f) {
      if (!f.ready || !f.view || !f.frame.contentWindow) return;
      f.frame.contentWindow.postMessage({ type: 'dtm-view', view: f.view }, location.origin);
      if (!f.auto) this.fitZoom(f);
    }
    // 倍率が決めてなければ、教材がたてにおさまる倍率をさがす（はじめの 1 回だけ。途中で大きさが変わると見にくいため）
    async fitZoom(f) {
      f.auto = 0.85;
      const wait = () => new Promise((ok) => setTimeout(ok, 120));
      await wait(); await wait();
      let best = 0.8;
      for (const z of [1, 0.9, 0.8, 0.7]) {
        if (!f.box.isConnected) return;
        f.auto = z;
        this.place(f, f.o);
        await wait();
        const e = f.frame.contentDocument && f.frame.contentDocument.scrollingElement;
        if (!e) return;
        // これより小さいと字が読みにくい。0.7 でも少しだけはみ出すなら 0.7、大きくはみ出すならスクロールで使う
        if (e.scrollHeight <= e.clientHeight + 24 || (z === 0.7 && e.scrollHeight <= e.clientHeight * 1.2)) { best = z; break; }
      }
      f.auto = best;
      this.place(f, f.o);
    }
  }

  // ---------- 保存（IndexedDB） ----------
  let dbP = null;
  function db() {
    if (!dbP) {
      dbP = new Promise((ok, ng) => {
        const r = indexedDB.open('dtm-slides', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('decks', { keyPath: 'id' });
        r.onsuccess = () => ok(r.result);
        r.onerror = () => { dbP = null; ng(r.error); };
      });
    }
    return dbP;
  }
  async function tx(mode, fn) {
    const d = await db();
    return new Promise((ok, ng) => {
      const t = d.transaction('decks', mode), q = fn(t.objectStore('decks'));
      t.oncomplete = () => ok(q.result);
      t.onerror = t.onabort = () => ng(t.error || new Error('保存できませんでした'));
    });
  }
  const store = {
    list: async () => (await tx('readonly', (s) => s.getAll())).map(normalize).filter(Boolean).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)),
    get: async (id) => normalize(await tx('readonly', (s) => s.get(id))),
    put: (deck) => { deck.updatedAt = Date.now(); return tx('readwrite', (s) => s.put(deck)); },
    del: (id) => tx('readwrite', (s) => s.delete(id)),
  };

  function download(deck) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(deck)], { type: 'application/json' }));
    a.download = `${deck.title.replace(/[\\/:*?"<>|]/g, '_')}.slides.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  async function readFile(file) {
    let d = null;
    try { d = normalize(JSON.parse(await file.text())); } catch { /* 下でことわる */ }
    if (!d) throw new Error('スライドのファイルではないようです');
    d.id = uid();
    return d;
  }

  // ---------- URL とスライド ----------
  //   ?d=<保存した id>　　?unit=<単元の id>　　?t=<教材の id,教材の id>&title=
  //   unit と t には &tpl=<テンプレートの id>（自分のものは my:<id>）&theme= を付けられる。
  //   教材の id のうしろに ~2 を付けると 2 番目の例の流れ、~f:<id> を付けると自分の「授業の流れ」を使う
  const toolKey = (t) => t.id + (t.flow ? `~f:${t.flow}` : t.sample ? `~${t.sample + 1}` : '');
  function toolFrom(s) {
    const [id, x] = s.split('~');
    if (!x) return { id };
    return x.startsWith('f:') ? { id, flow: x.slice(2) } : { id, sample: Math.max(0, Number(x) - 1 || 0) };
  }
  async function template(id) {
    if (id && id.startsWith('my:')) {
      const t = await store.get(id.slice(3)).catch(() => null);
      if (t) return { id, name: t.title, theme: t.theme, slides: t.slides };
    }
    const all = window.DECK_TEMPLATES || [];
    return all.find((t) => t.id === id) || all[0];
  }
  const unitOf = (id) => (window.DECK_UNITS || []).find((u) => u.id === id) || null;
  const unitSrc = (u) => ({ tools: u.tools.map(toolFrom), title: u.title, subject: u.subject, question: u.question, summary: u.summary });
  async function fromParams(p) {
    await ready();
    if (p.get('d')) return store.get(p.get('d')).catch(() => null);
    const unit = p.get('unit') && unitOf(p.get('unit'));
    const src = unit ? unitSrc(unit) : { tools: (p.get('t') || '').split(',').filter(Boolean).map(toolFrom), title: p.get('title') || '' };
    if (!src.tools.some((t) => materialOf(t.id))) return null;
    return build(await template(p.get('tpl')), src, { theme: p.get('theme') });
  }
  function paramsOf({ unit, tools, title, tpl, theme }) {
    const p = new URLSearchParams();
    if (unit) p.set('unit', unit);
    else { p.set('t', tools.map(toolKey).join(',')); if (title) p.set('title', title); }
    if (tpl) p.set('tpl', tpl);
    if (theme) p.set('theme', theme);
    return p.toString().replace(/%2C/g, ',').replace(/%7E/g, '~');
  }

  window.Deck = {
    W, H, THEMES, COLORS, LAYOUTS, SHAPES, KEYS, uid, mk, clone, css, materialOf, thumbOf, ready, loadCatalog, catalog,
    stepsOf, build, toTemplate, normalize, cleanSlide, cleanEl, elements, render, fit, mini, place, ToolLayer, store, download, readFile,
    template, toolKey, toolFrom, unitOf, unitSrc, fromParams, paramsOf,
  };
})();
