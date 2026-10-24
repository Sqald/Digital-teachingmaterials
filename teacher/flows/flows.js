'use strict';

// 授業の流れを作る・直すページ。
// 流れは assets/steps.js の loadFlows / saveFlows でこのブラウザに保存する。
// ステップごとの設定の項目は、assets/materials.js の各教材の options から自動で作る。

const { Steps } = window;
const $ = (id) => document.getElementById(id);

let flows = Steps.loadFlows();
let flow = null;      // 編集中の流れ
let stepIndex = 0;    // 選んでいるステップ
let previewAt = 0;    // プレビューに送る「ステップに入った時刻」
let previewSrc = '';
let saveTimer = 0;

function setStatus(text, bad = false) {
  const el = $('status');
  el.textContent = text;
  el.classList.toggle('bad', bad);
}

function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    if (!Steps.saveFlows(flows)) setStatus('保存できませんでした（容量がいっぱいかもしれません）', true);
  }, 250);
}

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function button(text, cls, onClick, title) {
  const b = el('button', `btn ${cls || ''}`, text);
  b.type = 'button';
  if (title) { b.title = title; b.setAttribute('aria-label', title); }
  b.addEventListener('click', (e) => { e.stopPropagation(); onClick(); });
  return b;
}

// ---------- 一覧 ----------

function renderList() {
  const list = $('flowList');
  list.textContent = '';
  if (!flows.length) {
    list.append(el('p', 'note', 'まだありません。下の「新しく作る」から作れます。'));
    return;
  }
  for (const mat of window.MATERIALS) {
    const mine = flows.filter((f) => f.material === mat.id);
    if (!mine.length) continue;
    list.append(el('div', 'flow-group', mat.title));
    for (const f of mine) {
      const b = el('button', 'flow-item', f.title || '（無題）');
      b.type = 'button';
      b.classList.toggle('active', f === flow);
      b.addEventListener('click', () => openFlow(f));
      list.append(b);
    }
  }
}

function openFlow(f, index = 0) {
  flow = f;
  stepIndex = Math.min(index, Math.max(0, (f ? f.steps.length : 1) - 1));
  previewAt = Date.now();
  if (f) {
    const url = new URL(location.href);
    url.search = `?flow=${f.id}`;
    history.replaceState(null, '', url);
  }
  renderList();
  renderEditor();
  updatePreview(true);
}

function newStep(values = {}) {
  return { title: '', message: '', values: { ...values } };
}

function createFlow(materialId, sample) {
  const mat = Steps.material(materialId);
  const f = {
    id: Steps.uid(),
    material: materialId,
    title: sample ? sample.title : `${mat.title}の流れ`,
    steps: sample ? JSON.parse(JSON.stringify(sample.steps)) : [newStep()],
    updated: Date.now(),
  };
  flows.push(f);
  save();
  openFlow(f);
}

// ---------- 編集 ----------

function touch() {
  flow.updated = Date.now();
  save();
}

function renderEditor() {
  const ed = $('editor');
  ed.textContent = '';
  $('previewPanel').hidden = !flow;
  if (!flow) {
    const p = el('div', 'panel empty');
    p.append(el('p', '', '左の一覧から流れを選ぶか、新しく作ってください。'));
    p.append(el('p', 'note', '流れは「ステップ」の並びです。ステップごとに、生徒の画面の上に出す発問と、グラフを隠す・ここで止める などの設定を決められます。'));
    ed.append(p);
    return;
  }
  const mat = Steps.material(flow.material);

  // 流れの名前など
  const meta = el('div', 'panel flow-meta');
  const title = el('input');
  title.type = 'text';
  title.value = flow.title;
  title.placeholder = '流れの名前';
  title.maxLength = 80;
  title.setAttribute('aria-label', '流れの名前');
  title.addEventListener('input', () => {
    flow.title = title.value;
    touch();
    renderList();
  });
  const matName = el('div', 'mat-name');
  matName.append('教材：', el('b', '', mat ? mat.title : flow.material));
  const row = el('div', 'row');
  const open = el('a', 'btn primary', '前の画面で開く ↗');
  open.href = mat ? `${mat.path}?flow=${flow.id}&step=${stepIndex}` : '#';
  open.target = '_blank';
  open.rel = 'noopener';
  open.title = '下に操作バーが出ます。PageUp/PageDown や ←→ でもステップを進められます';
  open.id = 'openLink';
  row.append(
    open,
    button('複製', '', () => {
      const copy = { ...JSON.parse(JSON.stringify(flow)), id: Steps.uid(), title: `${flow.title}のコピー`, updated: Date.now() };
      flows.push(copy);
      save();
      openFlow(copy);
    }),
    button('削除', 'danger', () => {
      if (!window.confirm(`「${flow.title || '（無題）'}」を削除しますか？`)) return;
      flows = flows.filter((f) => f !== flow);
      save();
      openFlow(null);
    }),
  );
  meta.append(title, matName, row);
  ed.append(meta);

  if (!mat) {
    ed.append(el('p', 'note', 'この教材は見つかりませんでした。'));
    return;
  }

  flow.steps.forEach((s, i) => ed.append(stepCard(mat, s, i)));

  const add = button('＋ ステップを追加', 'primary', () => {
    // 前のステップの設定を引きつぐ（「水を空にする」だけは引きつがない）
    const last = flow.steps[flow.steps.length - 1];
    const values = last ? { ...last.values } : {};
    delete values.reset;
    flow.steps.push(newStep(values));
    touch();
    selectStep(flow.steps.length - 1);
  });
  ed.append(add);
}

function summaryOf(mat, s) {
  const parts = [];
  for (const o of mat.options || []) {
    const v = s.values ? s.values[o.key] : undefined;
    if (v === undefined || v === o.default || ((o.type === 'number' || o.type === 'text') && (v === null || v === ''))) continue;
    if (o.type === 'bool') parts.push(v ? o.label : `${o.label}：しない`);
    else if (o.type === 'select') {
      const c = (o.choices || []).find(([k]) => String(k) === String(v));
      parts.push(`${o.label}：${c ? c[1] : v}`);
    } else parts.push(`${o.label}：${v}${o.unit || ''}`);
  }
  return parts.length ? parts.join('・') : 'ふつうの画面';
}

function stepCard(mat, s, i) {
  const card = el('div', 'step');
  card.classList.toggle('active', i === stepIndex);
  card.addEventListener('click', () => { if (i !== stepIndex) selectStep(i); });

  const head = el('div', 'step-head');
  const num = el('span', 'step-num', String(i + 1));
  const title = el('input');
  title.type = 'text';
  title.value = s.title;
  title.placeholder = `ステップ ${i + 1} の名前（例：予想しよう）`;
  title.maxLength = 60;
  title.setAttribute('aria-label', `ステップ ${i + 1} の名前`);
  title.addEventListener('focus', () => { if (i !== stepIndex) selectStep(i, title); });
  title.addEventListener('input', () => { s.title = title.value; touch(); updatePreview(false); });
  head.append(
    num,
    title,
    button('↑', 'icon', () => moveStep(i, -1), '上へ'),
    button('↓', 'icon', () => moveStep(i, 1), '下へ'),
    button('⧉', 'icon', () => {
      flow.steps.splice(i + 1, 0, JSON.parse(JSON.stringify(s)));
      touch();
      selectStep(i + 1);
    }, '複製'),
    button('✕', 'icon danger', () => {
      if (flow.steps.length <= 1) return;
      flow.steps.splice(i, 1);
      touch();
      selectStep(Math.min(stepIndex, flow.steps.length - 1));
    }, '削除'),
  );
  head.querySelector('[title="上へ"]').disabled = i === 0;
  head.querySelector('[title="下へ"]').disabled = i === flow.steps.length - 1;
  head.querySelector('[title="削除"]').disabled = flow.steps.length <= 1;

  const summary = el('div', 'summary', `${s.message ? `「${s.message}」　` : ''}${summaryOf(mat, s)}`);

  const msg = el('textarea');
  msg.value = s.message;
  msg.placeholder = '画面の上に大きく出す発問・説明（空でもOK）\n例）ここまではゆっくり上がって、その後速くなるね。グラフはどうなる？';
  msg.maxLength = 400;
  msg.setAttribute('aria-label', '発問・説明');
  msg.addEventListener('input', () => { s.message = msg.value; touch(); updatePreview(false); });

  const opts = el('div', 'opts');
  if (!s.values) s.values = {};
  for (const o of mat.options || []) opts.append(optionField(o, s));

  card.append(head, summary, msg, opts);
  return card;
}

function optionField(o, s) {
  const cur = Object.prototype.hasOwnProperty.call(s.values, o.key) ? s.values[o.key] : o.default;
  const wrap = el('label', `opt ${o.type === 'bool' ? 'bool' : ''}`);
  const mark = () => {
    const v = Object.prototype.hasOwnProperty.call(s.values, o.key) ? s.values[o.key] : o.default;
    wrap.classList.toggle('changed', v !== o.default && !(v === null && o.default === null));
  };
  const set = (v) => {
    s.values[o.key] = v;
    mark();
    touch();
    previewAt = Date.now(); // 設定を変えたら、そのステップに入り直したことにする
    updatePreview(false);
  };

  if (o.type === 'bool') {
    const input = el('input');
    input.type = 'checkbox';
    input.checked = !!cur;
    input.addEventListener('change', () => set(input.checked));
    wrap.append(input, el('span', '', o.label));
  } else if (o.type === 'select') {
    wrap.append(el('span', '', o.label));
    const sel = el('select');
    for (const [k, label] of o.choices || []) {
      const opt = el('option', '', label);
      opt.value = String(k);
      sel.append(opt);
    }
    sel.value = String(cur ?? '');
    sel.addEventListener('change', () => set(sel.value));
    wrap.append(sel);
  } else if (o.type === 'text') {
    // 式などの文字（空欄なら「そのまま」）
    wrap.append(el('span', '', o.label));
    const input = el('input');
    input.type = 'text';
    input.value = cur ?? '';
    input.placeholder = o.placeholder || 'そのまま';
    input.addEventListener('change', () => set(input.value.trim()));
    wrap.append(input);
  } else {
    wrap.append(el('span', '', o.label));
    const box = el('span', 'unit');
    const input = el('input');
    input.type = 'number';
    input.step = 'any';
    input.min = '0';
    input.value = cur === null || cur === undefined ? '' : String(cur);
    input.placeholder = 'なし';
    input.addEventListener('change', () => {
      const v = input.value.trim() === '' ? null : Number(input.value);
      set(Number.isFinite(v) ? v : null);
    });
    box.append(input, o.unit || '');
    wrap.append(box);
  }
  if (o.help) wrap.append(el('span', 'help', o.help));
  mark();
  return wrap;
}

function moveStep(i, d) {
  const j = i + d;
  if (j < 0 || j >= flow.steps.length) return;
  [flow.steps[i], flow.steps[j]] = [flow.steps[j], flow.steps[i]];
  touch();
  selectStep(j);
}

function selectStep(i, focusEl) {
  stepIndex = i;
  previewAt = Date.now();
  renderEditor();
  updatePreview(false);
  const cards = document.querySelectorAll('.step');
  const card = cards[i];
  if (card) {
    if (focusEl) card.querySelector('.step-head input').focus();
    card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
}

// ---------- プレビュー ----------

function currentView() {
  if (!flow || !flow.steps[stepIndex]) return null;
  return { ...Steps.viewOf(flow, stepIndex), at: previewAt };
}

function updatePreview(reload) {
  const mat = flow && Steps.material(flow.material);
  const frame = $('preview');
  const link = $('openLink');
  if (link && mat) link.href = `${mat.path}?flow=${flow.id}&step=${stepIndex}`;
  if (!mat) return;
  if (reload || previewSrc !== mat.path) {
    previewSrc = mat.path;
    frame.src = mat.path; // 読み込めたら dtm-ready が届くので、そのときに送る
    return;
  }
  sendPreview();
}

function sendPreview() {
  const frame = $('preview');
  if (frame.contentWindow) frame.contentWindow.postMessage({ type: 'dtm-view', view: currentView() }, location.origin);
}

window.addEventListener('message', (e) => {
  if (e.origin !== location.origin || e.source !== $('preview').contentWindow) return;
  if (e.data && e.data.type === 'dtm-ready') sendPreview();
});

$('preview').addEventListener('load', () => {
  try {
    const link = $('preview').contentDocument.querySelector('.back-link');
    if (link) link.remove();
  } catch { /* 何もしない */ }
});

// 1280px の画面として作って、枠の幅に合わせて縮める
function fitPreview() {
  const box = $('previewFrame');
  const frame = $('preview');
  const s = box.clientWidth / 1280;
  frame.style.transform = `scale(${s})`;
  box.style.height = `${860 * s}px`;
}
new ResizeObserver(fitPreview).observe($('previewFrame'));

// ---------- 作る・読み込む ----------

function fillMaterials() {
  const sel = $('newMaterial');
  for (const m of window.MATERIALS) {
    const o = el('option', '', m.title);
    o.value = m.id;
    sel.append(o);
  }
}

$('newFlow').addEventListener('click', () => createFlow($('newMaterial').value));
$('newSample').addEventListener('click', () => {
  const mat = Steps.material($('newMaterial').value);
  const samples = (mat && mat.samples) || [];
  if (!samples.length) { setStatus('この教材には例がありません'); return; }
  createFlow(mat.id, samples[0]);
  setStatus('例を読み込みました。自由に書きかえてください。');
});

$('exportBtn').addEventListener('click', () => {
  if (!flows.length) { setStatus('書き出す流れがありません'); return; }
  const blob = new Blob([JSON.stringify({ type: 'dtm-flows', version: 1, flows }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = '授業の流れ.json';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
});

$('importFile').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    const list = Array.isArray(data) ? data : data.flows;
    if (!Array.isArray(list)) throw new Error('bad');
    let n = 0;
    for (const f of list) {
      if (!f || !Steps.material(f.material) || !Array.isArray(f.steps)) continue;
      const copy = {
        id: flows.some((x) => x.id === f.id) || !f.id ? Steps.uid() : String(f.id),
        material: f.material,
        title: String(f.title || ''),
        steps: f.steps.map((s) => ({
          title: String((s && s.title) || ''),
          message: String((s && s.message) || ''),
          values: s && typeof s.values === 'object' && s.values ? s.values : {},
        })),
        updated: Date.now(),
      };
      flows.push(copy);
      n++;
    }
    save();
    renderList();
    setStatus(n ? `${n} 個の流れを読み込みました` : '読み込める流れがありませんでした', !n);
  } catch {
    setStatus('ファイルを読み込めませんでした', true);
  }
});

// 別のタブ（授業パネルなど）と行き来しても食い違わないように
window.addEventListener('storage', (e) => {
  if (e.key !== 'dtm-flows') return;
  const id = flow && flow.id;
  flows = Steps.loadFlows();
  flow = flows.find((f) => f.id === id) || null;
  renderList();
  renderEditor();
});

// ---------- 開始 ----------
fillMaterials();
{
  const params = new URLSearchParams(location.search);
  const want = params.get('material');
  if (want && Steps.material(want)) $('newMaterial').value = want;
  const f = flows.find((x) => x.id === params.get('flow'))
    || (want ? flows.find((x) => x.material === want) : null)
    || flows[0]
    || null;
  openFlow(f);
}
