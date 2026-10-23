'use strict';

/*
 * 授業の流れ（ステップ）のしくみ。どの教材でも共通で使う。
 *
 * 「流れ」= 先生が作るステップの並び。ステップごとに
 *   ・title / message（画面の上に大きく出す発問や説明）
 *   ・values（教材ごとの設定。assets/materials.js の options で決める）
 * を持つ。流れは先生のブラウザ（localStorage）に保存する。
 *
 * 教材のページでは、最後に
 *   Steps.init('<教材id>', (values, info) => { ... });
 * を呼ぶ。values は options の既定値で埋めた設定、info.entered は
 * 「このステップに今入った」（＝先生がステップを選び直した）ときに true。
 *
 * 設定の届き方
 *   ・<教材>?flow=<流れid>&step=<番号>  … 先生が前の画面で使う（下に操作バーが出る）
 *   ・授業モードの生徒ページ（iframe）  … 親ページから postMessage で届く
 */
(function () {
  const FLOW_KEY = 'dtm-flows';
  const CLASS_KEY = 'dtm-teacher-class';
  const SYNC_KEY = 'dtm-flow-sync';

  function material(id) {
    return (window.MATERIALS || []).find((m) => m.id === id) || null;
  }

  // options の既定値で埋める（知らないキーは捨てる）
  function fill(mat, values) {
    const out = {};
    for (const o of (mat && mat.options) || []) {
      const v = values && Object.prototype.hasOwnProperty.call(values, o.key) ? values[o.key] : o.default;
      out[o.key] = v === undefined ? o.default : v;
    }
    return out;
  }

  function uid() {
    return Math.random().toString(36).slice(2, 10);
  }

  function loadFlows() {
    try {
      const v = JSON.parse(localStorage.getItem(FLOW_KEY));
      if (Array.isArray(v)) return v.filter((f) => f && f.id && f.material && Array.isArray(f.steps));
    } catch { /* 読めなければ空 */ }
    return [];
  }

  function saveFlows(list) {
    try {
      localStorage.setItem(FLOW_KEY, JSON.stringify(list));
      return true;
    } catch {
      return false;
    }
  }

  function teacherClass() {
    try {
      const v = JSON.parse(localStorage.getItem(CLASS_KEY));
      if (v && /^\d{6}$/.test(v.code) && /^[0-9a-f]{64}$/.test(v.token)) return v;
    } catch { /* なし */ }
    return null;
  }

  // 流れのステップから、生徒の画面に送る形を作る
  function viewOf(flow, index) {
    const s = flow.steps[index];
    if (!s) return null;
    return {
      flow: flow.id,
      step: index,
      count: flow.steps.length,
      title: s.title || '',
      message: s.message || '',
      values: s.values || {},
      at: Date.now(),
    };
  }

  // ---------- 教材のページ側 ----------

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function init(materialId, apply) {
    const mat = material(materialId);
    let lastAt = null;

    const banner = el('div', 'step-banner');
    banner.hidden = true;
    const bTitle = el('div', 'step-banner-title');
    const bMsg = el('div', 'step-banner-msg');
    banner.append(bTitle, bMsg);
    const header = document.querySelector('.site-header');
    if (header) header.after(banner);
    else document.body.prepend(banner);

    function set(view) {
      const at = view ? view.at || 0 : 0;
      const entered = at !== lastAt;
      lastAt = at;
      const msg = view ? view.message : '';
      const title = view ? view.title : '';
      banner.hidden = !msg && !title;
      bTitle.textContent = view && title
        ? (view.count ? `ステップ ${view.step + 1}／${view.count}　${title}` : title)
        : '';
      bTitle.hidden = !title;
      bMsg.textContent = msg || '';
      bMsg.hidden = !msg;
      apply(fill(mat, view && view.values), { entered, view });
    }

    set(null);

    // 授業モード：生徒ページ（親）から設定が届く
    if (window.parent !== window) {
      window.addEventListener('message', (e) => {
        if (e.origin !== location.origin || !e.data || e.data.type !== 'dtm-view') return;
        set(e.data.view || null);
      });
      window.parent.postMessage({ type: 'dtm-ready', material: materialId }, location.origin);
    }

    // 先生が前の画面で使うとき
    const params = new URLSearchParams(location.search);
    const flowId = params.get('flow');
    if (flowId) {
      const flow = loadFlows().find((f) => f.id === flowId && f.material === materialId);
      if (flow && flow.steps.length) presenter(flow, Number(params.get('step')) || 0, set, materialId);
    }

    return { set };
  }

  function presenter(flow, start, set, materialId) {
    let index = Math.max(0, Math.min(flow.steps.length - 1, start));

    const bar = el('div', 'step-bar');
    const prev = el('button', 'step-bar-btn', '◀ 前へ');
    const next = el('button', 'step-bar-btn primary', '次へ ▶');
    prev.type = next.type = 'button';
    const sel = el('select', 'step-bar-select');
    sel.setAttribute('aria-label', 'ステップ');
    flow.steps.forEach((s, i) => {
      const o = el('option', '', `${i + 1}. ${s.title || '（無題）'}`);
      o.value = String(i);
      sel.append(o);
    });
    const name = el('span', 'step-bar-name', flow.title || '授業の流れ');

    const cls = teacherClass();
    const syncWrap = el('label', 'step-bar-sync');
    const sync = el('input');
    sync.type = 'checkbox';
    const status = el('span', 'step-bar-status');
    if (cls) {
      try { sync.checked = localStorage.getItem(SYNC_KEY) === '1'; } catch { /* 既定はオフ */ }
      syncWrap.append(sync, ` 生徒の画面にも反映（授業 ${cls.code}）`);
      sync.addEventListener('change', () => {
        try { localStorage.setItem(SYNC_KEY, sync.checked ? '1' : '0'); } catch { /* そのまま */ }
        if (sync.checked) go(index);
      });
    } else {
      syncWrap.hidden = true;
    }

    const close = el('a', 'step-bar-close', '✕');
    close.href = location.pathname;
    close.title = '流れを使わずに開く';

    bar.append(name, prev, sel, next, syncWrap, status, close);
    document.body.append(bar);
    document.body.classList.add('has-step-bar');
    // 画面がせまくてバーが2行になっても、ページの下の方のボタンがバーに隠れないようにする
    const pad = () => { document.body.style.paddingBottom = `${bar.offsetHeight + 12}px`; };
    if (window.ResizeObserver) new ResizeObserver(pad).observe(bar);
    pad();

    async function push(view) {
      if (!cls || !sync.checked) return;
      status.textContent = '送信中…';
      status.classList.remove('bad');
      try {
        const res = await fetch(`/api/classes/${cls.code}`, {
          method: 'PUT',
          cache: 'no-store',
          headers: { Authorization: `Bearer ${cls.token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ material: materialId, view }),
        });
        if (res.status === 404) throw new Error('gone');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        status.textContent = '生徒に送りました';
      } catch (err) {
        status.textContent = err.message === 'gone' ? '授業は終わっています' : '送れませんでした';
        status.classList.add('bad');
      }
    }

    function go(i) {
      index = Math.max(0, Math.min(flow.steps.length - 1, i));
      sel.value = String(index);
      prev.disabled = index === 0;
      next.disabled = index === flow.steps.length - 1;
      const view = viewOf(flow, index);
      set(view);
      push(view);
      const url = new URL(location.href);
      url.searchParams.set('step', String(index));
      history.replaceState(null, '', url);
    }

    prev.addEventListener('click', () => go(index - 1));
    next.addEventListener('click', () => go(index + 1));
    sel.addEventListener('change', () => go(Number(sel.value)));

    // プレゼン用のリモコン（PageUp / PageDown）や矢印キーでも進める
    document.addEventListener('keydown', (e) => {
      const t = e.target;
      if (e.defaultPrevented || t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement) return;
      if (e.key === 'PageDown' || e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); }
      else if (e.key === 'PageUp' || e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); }
    });

    go(index);
  }

  window.Steps = { init, material, fill, uid, loadFlows, saveFlows, teacherClass, viewOf };
})();
