/*
 * 「インターネットをつくろう」のつながりの図（SVG）。生徒のページと先生のページで共通。
 *
 *   const map = new NetMap(svg, { onTap, onDrop });
 *   map.render({ topo, members, showNum, selected, showTray });
 *   map.fly(path, { from, to, ok });   // メッセージが通るようすを動かす
 *
 * onTap(hit) と onDrop(hit, point, over) の hit は { kind: 'pc'|'net'|'router'|'link'|'bg', id, x, y }。
 * onDrop を渡したときだけ、つかんで動かせる。
 */
import { TILE, boxSize, islands, knowCounts, seatOrder } from './netlab.js';

const NS = 'http://www.w3.org/2000/svg';
// かたまりの色 [うすい色, こい色]。色だけにたよらないよう、線と文字でもわかるようにしている
const COLORS = [
  ['#e3effb', '#1f7ad1'], ['#fdeee6', '#c9561f'], ['#e2f4ea', '#23885b'], ['#f1e8fa', '#7a4bb0'], ['#fdf3d3', '#9a7200'],
  ['#fbe6ee', '#b93a6b'], ['#dff3f5', '#16808c'], ['#eceff2', '#52606d'], ['#eef3d8', '#66801a'], ['#f6e7dd', '#8a5a3a'],
];

function el(tag, attrs = {}, text) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
}

export class NetMap {
  constructor(svg, { onTap = null, onDrop = null } = {}) {
    this.svg = svg;
    this.back = el('g');
    this.front = el('g', { 'pointer-events': 'none' });
    svg.append(this.back, this.front);
    svg.classList.add('netmap');
    this.onTap = onTap;
    this.onDrop = onDrop;
    this.pos = new Map(); // id → { x, y, w, h }
    if (onTap || onDrop) this.listen();
  }

  render(data) {
    if (this.drag && this.drag.moved) { this.pending = data; return; } // つかんでいる間は書きかえない
    this.data = data;
    const { topo, members, showNum = true, selected = null, showTray = true } = data;
    const know = data.know || (topo.rt ? knowCounts(topo) : null);
    const g = el('g');
    this.pos = new Map();

    const color = new Map();
    islands(topo).forEach((is) => {
      const first = Math.min(...is.nets.map((id) => topo.nets.findIndex((n) => n.id === id)));
      for (const id of [...is.nets, ...is.routers]) color.set(id, COLORS[first % COLORS.length]);
    });

    const order = seatOrder(members);
    const inNet = new Map(topo.nets.map((n) => [n.id, []]));
    const loose = [];
    for (const m of order) (inNet.get(topo.place[m.id]) || loose).push(m);

    for (const n of topo.nets) { const s = boxSize(inNet.get(n.id).length); this.pos.set(n.id, { x: n.x, y: n.y, ...s }); }
    for (const r of topo.routers) this.pos.set(r.id, { x: r.x, y: r.y, w: 76, h: 60 });

    const off = new Set(topo.routers.filter((r) => r.off).map((r) => r.id));
    for (const [a, b] of topo.links) {
      const p = this.pos.get(a), q = this.pos.get(b);
      if (!p || !q) continue;
      const dead = off.has(a) || off.has(b);
      const l = el('g', { 'data-kind': 'link', 'data-id': `${a}|${b}` });
      l.append(
        el('line', { x1: p.x, y1: p.y, x2: q.x, y2: q.y, stroke: 'transparent', 'stroke-width': 22 }),
        el('line', { x1: p.x, y1: p.y, x2: q.x, y2: q.y, stroke: dead ? '#b0b8c0' : (color.get(a) || COLORS[7])[1], 'stroke-width': a[0] === 'r' && b[0] === 'r' ? 7 : 5, 'stroke-dasharray': dead ? '6 8' : null, 'stroke-linecap': 'round' }),
      );
      g.append(l);
    }

    const tile = (m, cx, cy, col) => {
      const num = topo.nums[m.id];
      const t = el('g', { 'data-kind': 'pc', 'data-id': m.id, opacity: m.online === false ? 0.4 : 1 });
      const isMe = m.id === 'me' || m.me;
      t.append(el('rect', { x: cx - TILE.w / 2, y: cy - TILE.h / 2, width: TILE.w, height: TILE.h, rx: 7, fill: isMe ? '#fff3bf' : '#fff', stroke: selected === m.id ? '#e2703a' : isMe ? '#b98900' : col[1], 'stroke-width': selected === m.id || isMe ? 4 : 1.8 }));
      const named = m.name || isMe;
      const big = num ? (showNum || isMe ? num : '？') : named ? '番号なし' : '💻';
      t.append(el('text', { x: cx, y: cy + (named ? 0 : 8), 'text-anchor': 'middle', 'font-size': num ? (num.length > 5 ? 18 : 23) : named ? 14 : 24, 'font-weight': 700, fill: num ? '#1f2933' : '#7b8794' }, big));
      if (named) {
        const name = isMe ? 'あなた' : (m.bot ? '🤖' : '') + m.name;
        const wide = [...name].reduce((s, ch) => s + (ch.charCodeAt(0) < 256 ? 0.6 : 1), 0);
        t.append(el('text', { x: cx, y: cy + 18, 'text-anchor': 'middle', 'font-size': Math.min(14, (TILE.w - 8) / wide), fill: '#3e4c59' }, name));
      }
      if (m.gwOk) { // 出口の番号が正しく入っている
        t.append(el('circle', { cx: cx + TILE.w / 2 - 4, cy: cy - TILE.h / 2 + 4, r: 9, fill: '#23885b', stroke: '#fff', 'stroke-width': 2 }), el('path', { d: `M${cx + TILE.w / 2 - 8} ${cy - TILE.h / 2 + 4}l3 3l5 -6`, stroke: '#fff', 'stroke-width': 2, fill: 'none' }));
      }
      this.pos.set(m.id, { x: cx, y: cy, w: TILE.w, h: TILE.h });
      return t;
    };

    for (const n of topo.nets) {
      const p = this.pos.get(n.id);
      const col = color.get(n.id) || COLORS[7];
      const list = inNet.get(n.id);
      const b = el('g', { 'data-kind': 'net', 'data-id': n.id });
      b.append(
        el('rect', { x: p.x - p.w / 2, y: p.y - p.h / 2, width: p.w, height: p.h, rx: 14, fill: col[0], stroke: selected === n.id ? '#e2703a' : col[1], 'stroke-width': selected === n.id ? 6 : 3 }),
        el('text', { x: p.x, y: p.y - p.h / 2 + 20, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: col[1] }, `ネットワーク${n.no}`),
      );
      g.append(b);
      const rows = Math.ceil(list.length / p.cols);
      list.forEach((m, i) => {
        const row = Math.floor(i / p.cols);
        const inRow = row === rows - 1 ? list.length - row * p.cols : p.cols;
        const cx = p.x + ((i % p.cols) - (inRow - 1) / 2) * (TILE.w + TILE.gap);
        const cy = p.y - p.h / 2 + TILE.title + 5 + TILE.h / 2 + row * (TILE.h + TILE.gap);
        g.append(tile(m, cx, cy, col));
      });
    }

    // ルーターの番号。つながっているネットワークごとに 1 つなので、線のネットワーク側に書く
    for (const [k, num] of Object.entries(topo.ports || {})) {
      const [p, b] = k.split('-').map((id) => this.pos.get(id));
      if (!p || !b) continue;
      const dx = p.x - b.x, dy = p.y - b.y, len = Math.hypot(dx, dy) || 1;
      const edge = Math.min(dx ? b.w / 2 / Math.abs(dx) : 9, dy ? b.h / 2 / Math.abs(dy) : 9) * len; // 箱のふちまでの長さ
      const d = Math.min(edge + (Math.abs(dx) / b.w > Math.abs(dy) / b.h ? 36 : 22), Math.max(edge, len - 52));
      const x = b.x + (dx / len) * d, y = b.y + (dy / len) * d, w = num.length * 11 + 18;
      const c = off.has(k.split('-')[0]) ? '#7b8794' : '#1f2933';
      const tag = el('g', { 'data-port': k, 'pointer-events': 'none' });
      tag.append(
        el('rect', { x: x - w / 2, y: y - 13, width: w, height: 26, rx: 6, fill: c, stroke: '#fff', 'stroke-width': 2 }),
        el('text', { x, y: y + 6, 'text-anchor': 'middle', 'font-size': 17, 'font-weight': 700, fill: '#fff' }, num),
      );
      g.append(tag);
    }

    for (const r of topo.routers) {
      const col = r.off ? ['#e4e7eb', '#7b8794'] : color.get(r.id) || COLORS[7];
      const k = el('g', { 'data-kind': 'router', 'data-id': r.id });
      k.append(
        el('circle', { cx: r.x, cy: r.y, r: 34, fill: col[1], stroke: selected === r.id ? '#e2703a' : '#fff', 'stroke-width': selected === r.id ? 7 : 4 }),
        el('path', { d: `M${r.x - 17} ${r.y - 9}h34m-8-6l8 6l-8 6M${r.x + 17} ${r.y + 5}h-34m8-6l-8 6l8 6`, stroke: '#fff', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
        el('text', { x: r.x, y: r.y + 52, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: '#1f2933', stroke: '#fff', 'stroke-width': 4, 'paint-order': 'stroke' }, r.off ? `ルーター${r.no}（停止中）` : `ルーター${r.no}`),
      );
      if (know) { // 経路表で行き方を知っているネットワークの数
        const [a, b] = know[r.id].split('/');
        k.append(
          el('rect', { x: r.x + 8, y: r.y - 46, width: 56, height: 24, rx: 12, fill: a === b ? '#23885b' : '#fff', stroke: a === b ? '#fff' : col[1], 'stroke-width': 2 }),
          el('text', { x: r.x + 36, y: r.y - 28, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, fill: a === b ? '#fff' : '#1f2933' }, know[r.id]),
        );
      }
      g.append(k);
    }

    // まだどのネットワークにも入っていないコンピュータ
    const box = this.bounds();
    if (showTray && loose.length) {
      const top = box ? box.y2 + 70 : 0;
      const seats = !box && loose.some((m) => m.r && m.c);
      const taken = new Set();
      const rest = [];
      let y = top;
      if (seats) {
        const cols = Math.max(...loose.map((m) => m.c || 1));
        for (const m of loose) {
          const key = `${m.r}-${m.c}`;
          if (!m.r || !m.c || taken.has(key)) { rest.push(m); continue; }
          taken.add(key);
          const cy = m.r * (TILE.h + 22);
          g.append(tile(m, (m.c - (cols + 1) / 2) * (TILE.w + 22), cy, COLORS[7]));
          y = Math.max(y, cy + TILE.h + 40);
        }
        g.append(el('text', { x: 0, y: 24, 'text-anchor': 'middle', 'font-size': 15, fill: '#5b6672' }, '▲ 前（黒板）'));
      } else {
        g.append(el('text', { x: 0, y: top - 36, 'text-anchor': 'middle', 'font-size': 16, 'font-weight': 700, fill: '#5b6672' }, 'まだどこにもつながっていないコンピュータ'));
        rest.push(...loose);
      }
      const cols = box ? Math.max(4, Math.min(16, Math.floor((box.x2 - box.x1) / (TILE.w + 14)))) : Math.ceil(Math.sqrt(rest.length * 1.4));
      rest.forEach((m, i) => {
        const row = Math.floor(i / cols);
        const inRow = Math.min(cols, rest.length - row * cols);
        g.append(tile(m, ((i % cols) - (inRow - 1) / 2) * (TILE.w + 14), y + row * (TILE.h + 14), COLORS[7]));
      });
    }

    this.back.replaceWith(g);
    this.back = g;
    this.fit();
  }

  bounds() {
    let b = null;
    for (const p of this.pos.values()) {
      const q = { x1: p.x - p.w / 2, y1: p.y - p.h / 2, x2: p.x + p.w / 2, y2: p.y + p.h / 2 };
      b = b ? { x1: Math.min(b.x1, q.x1), y1: Math.min(b.y1, q.y1), x2: Math.max(b.x2, q.x2), y2: Math.max(b.y2, q.y2) } : q;
    }
    return b;
  }

  fit() {
    const b = this.bounds() || { x1: -200, y1: -120, x2: 200, y2: 120 };
    const [mw, mh] = [520, 300]; // 台数が少ないとき、大きくなりすぎないように
    const cx = (b.x1 + b.x2) / 2, cy = (b.y1 + b.y2) / 2;
    const w = Math.max(mw, b.x2 - b.x1 + 50), h = Math.max(mh, b.y2 - b.y1 + 60);
    this.svg.setAttribute('viewBox', `${cx - w / 2} ${cy - h / 2} ${w} ${h}`);
  }

  // メッセージが path（ネットワークとルーターの id）を通って動く
  fly(path, { from = null, to = null, ok = true, icon = '✉️', endIcon = ok ? '✅' : '❌' } = {}) {
    const pts = [from, ...path, ok ? to : null].map((id) => id && this.pos.get(id)).filter(Boolean).map(({ x, y }) => ({ x, y }));
    if (!pts.length) return;
    const mark = el('g');
    mark.append(el('circle', { r: 17, fill: '#fff', stroke: ok ? '#e2703a' : '#b42318', 'stroke-width': 3 }), el('text', { 'text-anchor': 'middle', y: 7, 'font-size': 19 }, icon));
    this.front.append(mark);
    const at = (p) => mark.setAttribute('transform', `translate(${p.x} ${p.y})`);
    const seg = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : Math.max(220, Math.min(520, 2600 / pts.length));
    const total = seg * (pts.length - 1);
    const t0 = performance.now();
    const end = () => {
      at(pts[pts.length - 1]);
      mark.lastChild.textContent = endIcon;
      setTimeout(() => mark.remove(), ok ? 900 : 1800);
    };
    const tick = (now) => {
      const t = Math.max(0, now - t0); // 最初の 1 回は now が t0 より前のことがある
      if (t >= total) { end(); return; }
      const i = Math.floor(t / seg), f = (t - i * seg) / seg;
      at({ x: pts[i].x + (pts[i + 1].x - pts[i].x) * f, y: pts[i].y + (pts[i + 1].y - pts[i].y) * f });
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // メッセージを動かす。はじめて話す相手なら、先に ARP の呼びかけを見せる
  send(m, from, to) {
    const path = m.path.map(([id]) => id);
    const go = () => this.fly(path, { from, to, ok: !m.reason });
    const arp = m.info && m.info.arp;
    if (!arp || arp.hit || !this.pos.has(arp.net)) { go(); return; }
    const { topo, members } = this.data;
    const here = members.filter((v) => topo.place[v.id] === arp.net && v.id !== from).map((v) => v.id);
    const gates = topo.links.filter((l) => l.includes(arp.net)).map((l) => (l[0] === arp.net ? l[1] : l[0]));
    for (const id of [...here, ...gates]) this.fly([], { from, to: id, icon: '❓', endIcon: id === arp.who ? '🙋' : '❓' });
    const b = this.pos.get(arp.net);
    const say = el('g');
    const text = `「${arp.ask}はだれ？」`;
    say.append(
      el('rect', { x: b.x - text.length * 8.5 - 8, y: b.y - b.h / 2 - 34, width: text.length * 17 + 16, height: 30, rx: 10, fill: '#fff8e6', stroke: '#b98900', 'stroke-width': 2 }),
      el('text', { x: b.x, y: b.y - b.h / 2 - 13, 'text-anchor': 'middle', 'font-size': 16, 'font-weight': 700, fill: '#1f2933' }, text),
    );
    this.front.append(say);
    setTimeout(() => { say.lastChild.textContent = arp.mac ? `「私。${arp.mac}」` : '（返事がない）'; }, 1100);
    setTimeout(() => { say.remove(); go(); }, 2500);
  }

  // ---------- 押す・つかむ ----------

  point(e) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(this.svg.getScreenCTM().inverse());
    return { x: p.x, y: p.y };
  }

  netAt(p) {
    for (const n of this.data.topo.nets) {
      const b = this.pos.get(n.id);
      if (b && Math.abs(b.x - p.x) < b.w / 2 && Math.abs(b.y - p.y) < b.h / 2) return n.id;
    }
    return null;
  }

  listen() {
    const { svg } = this;
    svg.addEventListener('pointerdown', (e) => {
      if (!this.data || e.button) return;
      const t = e.target.closest('[data-kind]');
      const p = this.point(e);
      this.drag = { kind: t ? t.dataset.kind : 'bg', id: t ? t.dataset.id : null, el: t, start: p, cx: e.clientX, cy: e.clientY, moved: false };
      svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener('pointermove', (e) => {
      const d = this.drag;
      if (!d || !this.onDrop || d.kind === 'bg' || d.kind === 'link') return;
      if (!d.moved && Math.hypot(e.clientX - d.cx, e.clientY - d.cy) < 6) return;
      d.moved = true;
      const p = this.point(e);
      const dx = p.x - d.start.x, dy = p.y - d.start.y;
      const move = (node) => node && node.setAttribute('transform', `translate(${dx} ${dy})`);
      move(d.el);
      if (d.kind === 'net') for (const [m, n] of Object.entries(this.data.topo.place)) if (n === d.id) move(this.back.querySelector(`[data-kind="pc"][data-id="${m}"]`));
      if (d.kind !== 'pc') {
        this.back.querySelectorAll('[data-port]').forEach((v) => { if (v.dataset.port.split('-').includes(d.id)) v.remove(); }); // はなしたときに書き直す
        const at = this.pos.get(d.id);
        this.back.querySelectorAll('[data-kind="link"]').forEach((l) => {
          const ends = l.dataset.id.split('|');
          const i = ends.indexOf(d.id) + 1;
          if (i) l.querySelectorAll('line').forEach((ln) => { ln.setAttribute(`x${i}`, at.x + dx); ln.setAttribute(`y${i}`, at.y + dy); });
        });
      } else d.el.parentNode.append(d.el); // いちばん手前に
    });
    const finish = (e, cancel) => {
      const d = this.drag;
      this.drag = null;
      if (!d) return;
      const p = this.point(e);
      if (cancel) this.render(this.pending || this.data);
      else if (d.moved) {
        const at = this.pos.get(d.id);
        const to = { x: at.x + p.x - d.start.x, y: at.y + p.y - d.start.y };
        if (this.pending) this.data = this.pending;
        const over = d.kind === 'pc' ? this.netAt(p) : null;
        this.onDrop({ kind: d.kind, id: d.id }, to, over);
      } else if (this.onTap) this.onTap({ kind: d.kind, id: d.id, x: p.x, y: p.y });
      this.pending = null;
    };
    svg.addEventListener('pointerup', (e) => finish(e, false));
    svg.addEventListener('pointercancel', (e) => finish(e, true));
  }
}
