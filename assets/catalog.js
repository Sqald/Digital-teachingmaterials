'use strict';

/*
 * トップページの「さがす・しぼりこむ」
 * カード（a.card）と見出し（h2）から、教科・学年・分野を自動で読みとる。カードを足すだけで対象になる。
 *   教科：見出しと札から（数学／理科／情報／計算ツール）
 *   学年：札の「中1」「中2・中3」「中1〜高校」「数Ⅰ」「物理」などから。読めないときは見出し（高校…）から
 *         計算ツールはどの学年にも入るが、学年でしぼるときは「計算ツール」を選んだときだけ出す（一覧の先頭がツールでうまらないように）
 * 条件は URL（?q=…&k=…&g=…&s=…）に入れるので、しぼりこんだ状態をそのまま共有できる。
 */
// 先生の授業パネル（teacher/teacher.js）でも同じ分け方を使えるように、読みとりの関数を window.CatalogKit に出す
(function () {
  // 検索用に文字をそろえる：全角半角（NFKC）・大文字小文字・カタカナ→ひらがな・空白
  const norm = (s) => s.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/\s+/g, ' ').trim();

  const GRADES = ['小1', '小2', '小3', '小4', '小5', '小6', '中1', '中2', '中3', '高校'];
  const HIGH = /数Ⅰ|数Ⅱ|数Ⅲ|数A|数B|数C|数学|物理|化学|生物|地学|情報|高校/;
  function gradesOf(tag, section) {
    const t = tag.normalize('NFKC');
    if (/計算ツール/.test(tag)) return new Set(GRADES);
    const found = [];
    const re = /(小|中)([1-6])/g; let m;
    while ((m = re.exec(t))) found.push(m[1] + m[2]);
    const hasHigh = HIGH.test(tag.replace(/数学：|理科：/g, ''));
    const out = new Set(found);
    // 「中1〜中3」「中1〜高校」「中3〜物理」などの範囲
    if (/[〜~]/.test(t) && found.length) {
      const a = GRADES.indexOf(found[0]);
      const b = found.length > 1 ? GRADES.indexOf(found[found.length - 1]) : hasHigh ? GRADES.length - 1 : a;
      for (let i = a; i <= b; i++) out.add(GRADES[i]);
    }
    if (hasHigh) out.add('高校');
    if (!out.size && /高校/.test(section)) out.add('高校');
    return out;
  }
  function kindsOf(tag, section) {
    const k = new Set();
    if (/計算ツール/.test(section + tag)) k.add('計算ツール');
    if (/数学|算数|数Ⅰ|数Ⅱ|数Ⅲ|数A|数B|数C/.test(section)) k.add('数学');
    if (/理科|物理|化学|生物|地学|なぜそうなる/.test(section)) k.add('理科');
    if (/情報/.test(tag + section)) k.add('情報');
    if (!k.size) k.add(/数/.test(tag) ? '数学' : '理科');
    return k;
  }

  window.CatalogKit = { norm, GRADES, gradesOf, kindsOf };
})();

(function () {
  const $ = (id) => document.getElementById(id);
  const main = document.querySelector('main.section');
  const bar = $('finder');
  if (!main || !bar) return;

  const { norm, GRADES, gradesOf, kindsOf } = window.CatalogKit;

  // カードを集める
  const groups = [];
  let cur = null;
  for (const el of Array.from(main.children)) {
    if (el.tagName === 'H2') { cur = { h2: el, name: el.textContent.trim(), box: null, cards: [] }; groups.push(cur); }
    else if (el.classList.contains('cards') && cur) {
      cur.box = el;
      for (const c of el.querySelectorAll('a.card')) {
        const tag = (c.querySelector('.card-tag') || {}).textContent || '';
        const title = (c.querySelector('h3') || {}).textContent || '';
        const id = (c.getAttribute('href') || '').replace(/^simulations\/|\/$/g, '');
        cur.cards.push({ el: c, id, title, grades: gradesOf(tag, cur.name), kinds: kindsOf(tag, cur.name), text: norm([title, tag, cur.name, (c.querySelector('p') || {}).textContent || '', id].join(' ')) });
      }
    }
  }
  const all = groups.flatMap((g) => g.cards);
  const soon = main.querySelector('.card.soon');

  // しぼりこみのボタンをつくる（実際にある教科・学年だけ）
  const KINDS = ['数学', '理科', '情報', '計算ツール'].filter((k) => all.some((c) => c.kinds.has(k)));
  const gradeList = GRADES.filter((g) => all.some((c) => c.grades.has(g) && !c.kinds.has('計算ツール')));
  function chips(box, list, key) {
    box.innerHTML = [['', 'すべて'], ...list.map((v) => [v, v])].map(([v, l]) => `<button type="button" class="chip" data-${key}="${v}" aria-pressed="false">${l}</button>`).join('');
  }
  chips($('kindChips'), KINDS, 'k');
  chips($('gradeChips'), gradeList, 'g');
  $('secSel').innerHTML = '<option value="">すべての分野</option>' + groups.filter((g) => g.cards.length).map((g) => `<option value="${g.name}">${g.name}（${g.cards.length}）</option>`).join('');

  const state = { q: '', k: '', g: '', s: '', fav: '' };
  try { const p = new URLSearchParams(location.search); for (const key of Object.keys(state)) state[key] = p.get(key) || ''; } catch (e) { /* そのまま */ }
  if (state.k && !KINDS.includes(state.k)) state.k = '';
  if (state.g && !gradeList.includes(state.g)) state.g = '';
  if (state.s && !groups.some((g) => g.name === state.s)) state.s = '';
  if (state.fav !== '1') state.fav = '';

  // お気に入り（assets/favs.js）。保存はこの端末のブラウザの中だけ
  const Favs = window.Favs;
  if (Favs) {
    for (const c of all) c.el.append(Favs.starButton(c.id, { name: c.title }));
    $('favOnly').hidden = false;
    $('favPanelBtn').hidden = false;
    const openPanel = (open) => { $('favPanel').hidden = !open; $('favPanelBtn').setAttribute('aria-expanded', String(open)); };
    Favs.panel($('favPanel'), { link: `${location.origin}${location.pathname}`, onIncoming: () => openPanel(true) });
    $('favPanelBtn').addEventListener('click', () => openPanel($('favPanel').hidden));
    $('favOnly').addEventListener('click', () => { state.fav = state.fav ? '' : '1'; apply(); });
    Favs.on(() => apply());
  }

  function apply() {
    const words = norm(state.q).split(' ').filter(Boolean);
    const favOn = !!(state.fav && window.Favs);
    const filtering = words.length || state.k || state.g || state.s || favOn;
    let n = 0;
    for (const g of groups) {
      let shown = 0;
      for (const c of g.cards) {
        const ok = (!state.s || g.name === state.s) && (!state.k || c.kinds.has(state.k)) && (!state.g || (c.grades.has(state.g) && (!c.kinds.has('計算ツール') || state.k === '計算ツール'))) && (!favOn || window.Favs.has(c.id)) && words.every((w) => c.text.includes(w));
        c.el.hidden = !ok;
        if (ok) shown++;
      }
      n += shown;
      const empty = g.cards.length ? shown === 0 : !!filtering;
      g.h2.hidden = empty; if (g.box) g.box.hidden = empty;
    }
    if (soon) soon.hidden = !!filtering;
    $('finderCount').textContent = filtering ? `${n} 件見つかりました（全 ${all.length} 件）` : `全 ${all.length} 件`;
    $('finderEmpty').hidden = !(filtering && n === 0);
    $('finderEmpty').textContent = favOn && !words.length && !state.k && !state.g && !state.s && n === 0 ? 'お気に入りはまだありません。カードの右上の ☆ をおすと追加できます。' : '見つかりませんでした。ことばを変えるか、条件をクリアしてください。';
    if (window.Favs) { $('favOnly').setAttribute('aria-pressed', String(favOn)); $('favOnly').textContent = `★ お気に入りだけ（${window.Favs.count()}）`; }
    $('finderClear').hidden = !filtering;
    document.querySelectorAll('#kindChips .chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === state.k)));
    document.querySelectorAll('#gradeChips .chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.g === state.g)));
    $('secSel').value = state.s;
    if ($('finderQ').value !== state.q) $('finderQ').value = state.q;
    try {
      const p = new URLSearchParams();
      for (const [key, v] of Object.entries(state)) if (v) p.set(key, v);
      const qs = p.toString();
      history.replaceState(null, '', (qs ? `?${qs}` : location.pathname) + location.hash);
    } catch (e) { /* そのまま */ }
  }

  $('finderQ').addEventListener('input', (e) => { state.q = e.target.value; apply(); });
  $('kindChips').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) { state.k = b.dataset.k; apply(); } });
  $('gradeChips').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) { state.g = b.dataset.g; apply(); } });
  $('secSel').addEventListener('change', (e) => { state.s = e.target.value; apply(); });
  $('finderClear').addEventListener('click', () => { state.q = state.k = state.g = state.s = state.fav = ''; apply(); $('finderQ').focus(); });
  // 「/」キーで検索らんへ、Esc で検索のことばを消す
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); $('finderQ').focus(); }
    else if (e.key === 'Escape' && document.activeElement === $('finderQ') && state.q) { state.q = ''; apply(); }
  });
  bar.hidden = false;
  apply();
})();
