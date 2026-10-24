'use strict';

/*
 * 分類（検索表）の教材で共通に使う部品。はい／いいえで答えていくと、なかまの名前にたどりつく。
 *
 *   const key = Classify.create({
 *     svg: document.getElementById('tree'),        // 検索表の図をかく <svg>
 *     tree: { id: 'seed', q: '種子をつくる？', yes: {...}, no: { group: 'コケ植物' } },
 *     onChange: () => {},
 *   });
 *   key.draw({ path: ['seed:yes', ...], hideGroups: false, mark: { group: 'ok' } });
 *   Classify.walk(tree, answers)   // 答え { seed: true, ... } からたどった道と、着いたなかま
 *   Classify.app({...})            // 検索表の教材のページ全体（下を見る）
 *
 * 図は根（いちばん上の質問）を左、なかまの名前を右に並べる。
 */
(function () {
  const FONT = (window.Plot && window.Plot.FONT) || 'sans-serif';

  // 答えから道をたどる。道は 'id:yes' / 'id:no' の並び
  function walk(tree, answers) {
    const path = [];
    let n = tree;
    while (n && !n.group) {
      const a = answers[n.id];
      if (a === undefined) return { path, node: n, group: null };
      path.push(`${n.id}:${a ? 'yes' : 'no'}`);
      n = a ? n.yes : n.no;
    }
    return { path, node: n, group: n ? n.group : null };
  }

  function leaves(n) { return n.group ? 1 : leaves(n.yes) + leaves(n.no); }
  function depth(n) { return n.group ? 0 : 1 + Math.max(depth(n.yes), depth(n.no)); }

  function create({ svg, tree }) {
    const NS = 'http://www.w3.org/2000/svg';
    const el = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); if (text !== undefined) e.textContent = text; return e; };
    function draw(opts = {}) {
      const path = new Set(opts.path || []);
      const L = leaves(tree), D = depth(tree);
      const W = 780, rowH = 44, H = L * rowH + 20, colW = (W - 160) / D;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.innerHTML = '';
      let li = 0;
      function place(n, d) {
        if (n.group) { n._x = W - 152; n._y = 10 + (li++ + 0.5) * rowH; return n._y; }
        const y1 = place(n.yes, d + 1), y2 = place(n.no, d + 1);
        n._x = 10 + d * colW; n._y = (y1 + y2) / 2;
        return n._y;
      }
      place(tree, 0);
      function paint(n) {
        if (n.group) {
          const on = opts.reached === n.group, hide = opts.hideGroups && !on;
          const fill = on ? (opts.correct === false ? '#fdeee6' : '#e3f4ea') : '#fff';
          const stroke = on ? (opts.correct === false ? '#b4471a' : '#23885b') : '#c3cad2';
          svg.append(el('rect', { x: n._x, y: n._y - 16, width: 150, height: 32, rx: 8, fill, stroke, 'stroke-width': on ? 2.5 : 1.2 }));
          svg.append(el('text', { x: n._x + 75, y: n._y + 5, 'text-anchor': 'middle', 'font-size': 16, 'font-weight': 700, 'font-family': FONT, fill: '#1f2933' }, hide ? '？' : n.group));
          return;
        }
        for (const [k, c] of [['yes', n.yes], ['no', n.no]]) {
          const on = path.has(`${n.id}:${k}`);
          const x1 = n._x + colW * 0.82, y1 = n._y, x2 = c._x, y2 = c._y;
          svg.append(el('path', { d: `M${x1} ${y1} C${x1 + 30} ${y1}, ${x2 - 30} ${y2}, ${x2} ${y2}`, fill: 'none', stroke: on ? '#e2703a' : '#c3cad2', 'stroke-width': on ? 4 : 1.6 }));
          svg.append(el('text', { x: (x1 + x2) / 2, y: (y1 + y2) / 2 + (k === 'yes' ? -6 : 14), 'text-anchor': 'middle', 'font-size': 13, 'font-family': FONT, fill: on ? '#b4471a' : '#5b6672', 'font-weight': on ? 700 : 400 }, k === 'yes' ? 'はい' : 'いいえ'));
          paint(c);
        }
        const cur = opts.current === n.id;
        svg.append(el('rect', { x: n._x, y: n._y - 22, width: colW * 0.82, height: 44, rx: 8, fill: cur ? '#fff3c4' : '#f4f6f8', stroke: cur ? '#e2b04a' : '#c3cad2', 'stroke-width': cur ? 2.5 : 1 }));
        const words = n.q.length > 10 ? [n.q.slice(0, Math.ceil(n.q.length / 2)), n.q.slice(Math.ceil(n.q.length / 2))] : [n.q];
        words.forEach((w, i) => svg.append(el('text', { x: n._x + colW * 0.41, y: n._y + 5 + (i - (words.length - 1) / 2) * 16, 'text-anchor': 'middle', 'font-size': 14, 'font-family': FONT, fill: '#1f2933' }, w)));
      }
      paint(tree);
    }
    return { draw };
  }

  // 質問の一覧（id → 質問文）
  function questions(tree, out = {}) { if (!tree.group) { out[tree.id] = tree.q; questions(tree.yes, out); questions(tree.no, out); } return out; }

  /*
   * 検索表の教材のページ全体（植物・動物の分類で使う）
   *   Classify.app({ tree, items: [{ name, icon, ans: { id: true/false }, feat: [['子葉', '2枚'], ...] }], featNames, id })
   * ページには #tree(svg) #items #q #feat #res #sorted を用意する。戻り値の apply(v, entered) を Steps.init から呼ぶ。
   */
  function app({ tree, items, id }) {
    const $ = (k) => document.getElementById(k);
    const key = create({ svg: $('tree'), tree });
    const qs = questions(tree);
    const state = { item: 0, mine: {}, auto: false, done: {} };
    const lesson = { answer: 'show', lock: false, feat: true };
    const truth = (it) => walk(tree, it.ans).group;
    function update() {
      const it = items[state.item], hidden = lesson.answer !== 'show';
      const w = walk(tree, state.mine);
      const reached = w.group, correct = reached ? reached === truth(it) : null;
      key.draw({ path: w.path, current: w.node && !w.node.group ? w.node.id : null, reached, correct, hideGroups: hidden && !reached });
      $('items').innerHTML = items.map((x, i) => `<button class="btn" type="button" data-i="${i}" aria-pressed="${i === state.item}">${x.icon || ''} ${x.name}${state.done[i] !== undefined ? (state.done[i] ? ' ✓' : ' ✗') : ''}</button>`).join('');
      $('items').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { if (lesson.lock) return; state.item = Number(b.dataset.i); state.mine = {}; update(); }));
      $('feat').innerHTML = `<b style="font-size:1.15rem;color:inherit">${it.icon || ''} ${it.name}</b>` + (lesson.feat ? `<table class="feat">${it.feat.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('')}</table>` : '<p class="note">（特徴は自分で調べよう）</p>');
      if (!reached) {
        $('q').innerHTML = `<div class="label">質問</div><div class="qtext">${qs[w.node.id]}</div><div class="row"><button class="btn primary" type="button" data-a="1">はい</button><button class="btn" type="button" data-a="0">いいえ</button>${w.path.length ? '<button class="btn" type="button" id="backBtn">↩ 1つもどる</button>' : ''}</div>`;
        $('q').querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => { state.mine[w.node.id] = b.dataset.a === '1'; update(); }));
        if ($('backBtn')) $('backBtn').addEventListener('click', () => { const last = w.path[w.path.length - 1].split(':')[0]; delete state.mine[last]; update(); });
        $('res').innerHTML = '';
      } else {
        state.done[state.item] = correct;
        $('q').innerHTML = `<div class="row"><button class="btn" type="button" id="againBtn">↺ やり直す</button><button class="btn primary" type="button" id="nextBtn">次の生物 ▶</button></div>`;
        $('againBtn').addEventListener('click', () => { state.mine = {}; update(); });
        $('nextBtn').addEventListener('click', () => { if (!lesson.lock) state.item = (state.item + 1) % items.length; state.mine = {}; update(); });
        $('res').innerHTML = `<b style="color:${correct ? '#23885b' : '#b4471a'};font-size:1.1rem">${correct ? '正解！' : 'ちがうよ'}　${it.name} は「${correct || !hidden ? truth(it) : '？'}」${correct ? '' : `（あなたの答え：${reached}）`}</b>`;
      }
      // 分けた結果
      const groups = {};
      items.forEach((x, i) => { if (state.done[i] !== undefined || !hidden) (groups[truth(x)] = groups[truth(x)] || []).push(x.name); });
      $('sorted').innerHTML = Object.keys(groups).length ? Object.entries(groups).map(([g, ns]) => `<div><b>${g}</b>：${ns.join('、')}</div>`).join('') : '<span class="note">分類した生物がここに並びます</span>';
    }
    update();
    return {
      apply(v, entered) {
        if (entered) {
          if (v.item) { const i = items.findIndex((x) => x.name === v.item); if (i >= 0) state.item = i; }
          if (v.reset) state.done = {};
          state.mine = {};
        }
        lesson.lock = !!v.lock;
        lesson.answer = v.answer;
        lesson.feat = v.feat !== 'hide';
        update();
      },
    };
  }

  window.Classify = { create, walk, questions, app };
})();
