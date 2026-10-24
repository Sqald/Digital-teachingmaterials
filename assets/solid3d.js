'use strict';

/*
 * 立体（空間図形）をかく共通部品。ドラッグで回せる。見えない辺は点線でかく。
 *
 *   const view = new Solid3D.View(canvas, { yaw: 30, pitch: 20, onChange: draw });
 *   const m = Solid3D.mesh(vertices, faces);      // 凸な立体（面の向きは自動で外向きにそろえる）
 *   view.begin(size);                              // size：立体がおさまる半径くらい
 *   view.drawMesh(m, { fill: 'rgba(31,122,209,0.15)', stroke: '#1f2933' });
 *   view.line(p, q, opts); view.poly(points, opts); view.text('A', p, opts); view.point(p, opts);
 *
 * 座標は z が上。曲面（円柱・円錐・球）は細かい多角形で近似し、となりの面とのなす角が小さい辺はかかない
 * （輪郭になる辺はかく）。
 */
(function () {
  const FONT = (window.Plot && window.Plot.FONT) || 'sans-serif';
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const avg = (ps) => { const s = [0, 0, 0]; for (const p of ps) { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; } return s.map((x) => x / ps.length); };

  function mesh(vertices, faces, opts = {}) {
    const c = opts.center || avg(vertices);
    const fs = faces.map((idx) => {
      const ps = idx.map((i) => vertices[i]);
      // 面の法線（ニューウェルの方法）
      let n = [0, 0, 0];
      for (let i = 0; i < ps.length; i++) {
        const a = ps[i], b = ps[(i + 1) % ps.length];
        n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]);
      }
      n = norm(n);
      const fc = avg(ps);
      if (dot(n, sub(fc, c)) < 0) n = n.map((x) => -x);
      return { idx, n, c: fc };
    });
    const edges = new Map();
    fs.forEach((f, fi) => f.idx.forEach((a, k) => {
      const b = f.idx[(k + 1) % f.idx.length];
      const key = a < b ? `${a}-${b}` : `${b}-${a}`;
      if (!edges.has(key)) edges.set(key, { a: Math.min(a, b), b: Math.max(a, b), faces: [] });
      edges.get(key).faces.push(fi);
    }));
    const lim = Math.cos(((opts.featureAngle ?? 25) * Math.PI) / 180);
    for (const e of edges.values()) {
      e.feature = e.faces.length < 2 || dot(fs[e.faces[0]].n, fs[e.faces[1]].n) < lim;
    }
    return { v: vertices, f: fs, e: [...edges.values()] };
  }

  class View {
    constructor(canvas, opts = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.yaw = opts.yaw ?? 30;
      this.pitch = opts.pitch ?? 20;
      this.onChange = opts.onChange || (() => {});
      this.rotatable = opts.rotatable !== false;
      this.size = 5;
      let drag = null;
      canvas.style.touchAction = 'none';
      canvas.addEventListener('pointerdown', (e) => {
        if (!this.rotatable || this.dragHook?.(e)) return;
        drag = { x: e.clientX, y: e.clientY, yaw: this.yaw, pitch: this.pitch };
        canvas.setPointerCapture(e.pointerId);
      });
      canvas.addEventListener('pointermove', (e) => {
        if (!drag) return;
        this.yaw = drag.yaw - (e.clientX - drag.x) * 0.5;
        this.pitch = Math.max(-85, Math.min(85, drag.pitch + (e.clientY - drag.y) * 0.4));
        this.onChange();
      });
      const end = () => { drag = null; };
      canvas.addEventListener('pointerup', end);
      canvas.addEventListener('pointercancel', end);
    }

    begin(size = this.size, offset = [0, 0, 0]) {
      const c = this.canvas, r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.ctx.clearRect(0, 0, r.width, r.height);
      this.w = r.width; this.h = r.height;
      this.size = size;
      this.offset = offset;
      this.scale = (Math.min(this.w, this.h) * 0.46) / size;
      const y = (this.yaw * Math.PI) / 180, p = (this.pitch * Math.PI) / 180;
      // 見る向き（カメラから立体へ向かう向きの逆）
      this.eye = [Math.cos(p) * Math.cos(y), Math.cos(p) * Math.sin(y), Math.sin(p)];
      this.right = [-Math.sin(y), Math.cos(y), 0];
      this.up = cross(this.eye, this.right);
      return this;
    }

    project(P) {
      const q = sub(P, this.offset);
      return { x: this.w / 2 + dot(q, this.right) * this.scale, y: this.h / 2 - dot(q, this.up) * this.scale, d: dot(q, this.eye) };
    }

    facing(n) { return dot(n, this.eye) > 1e-9; }

    drawMesh(m, opts = {}) {
      const { ctx } = this;
      const pv = m.v.map((p) => this.project(p));
      const order = m.f.map((f, i) => ({ i, d: dot(sub(f.c, this.offset), this.eye) })).sort((a, b) => a.d - b.d);
      const fillOf = (f, i) => (typeof opts.fill === 'function' ? opts.fill(f, i) : opts.fill);
      // 面（奥から）
      for (const { i } of order) {
        const f = m.f[i];
        const fill = fillOf(f, i);
        if (!fill) continue;
        ctx.beginPath();
        f.idx.forEach((k, j) => (j ? ctx.lineTo(pv[k].x, pv[k].y) : ctx.moveTo(pv[k].x, pv[k].y)));
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
      }
      // 辺：見える辺は実線、見えない辺は点線
      const front = m.f.map((f) => this.facing(f.n));
      ctx.lineCap = 'round';
      for (const e of m.e) {
        const fr = e.faces.map((fi) => front[fi]);
        const visible = fr.some(Boolean);
        const silhouette = fr.length === 2 && fr[0] !== fr[1];
        if (!e.feature && !silhouette) continue;
        if (!visible && opts.hidden === 'none') continue;
        ctx.beginPath();
        ctx.moveTo(pv[e.a].x, pv[e.a].y);
        ctx.lineTo(pv[e.b].x, pv[e.b].y);
        ctx.setLineDash(visible ? [] : [5, 4]);
        ctx.strokeStyle = visible ? (opts.stroke || '#1f2933') : (opts.hiddenStroke || 'rgba(31,41,51,0.45)');
        ctx.lineWidth = visible ? (opts.width || 2) : 1.4;
        ctx.stroke();
      }
      ctx.setLineDash([]);
      return pv;
    }

    line(a, b, opts = {}) {
      const { ctx } = this, p = this.project(a), q = this.project(b);
      ctx.save();
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y);
      ctx.strokeStyle = opts.color || '#1f2933'; ctx.lineWidth = opts.width || 2;
      if (opts.dash) ctx.setLineDash(opts.dash);
      ctx.stroke(); ctx.restore();
    }

    poly(points, opts = {}) {
      if (points.length < 2) return;
      const { ctx } = this;
      ctx.save();
      ctx.beginPath();
      points.forEach((P, i) => { const p = this.project(P); if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); });
      if (opts.close) ctx.closePath();
      if (opts.fill) { ctx.fillStyle = opts.fill; ctx.fill(); }
      if (opts.color) { ctx.strokeStyle = opts.color; ctx.lineWidth = opts.width || 2; if (opts.dash) ctx.setLineDash(opts.dash); ctx.stroke(); }
      ctx.restore();
    }

    point(P, opts = {}) {
      const { ctx } = this, p = this.project(P);
      ctx.save();
      ctx.beginPath(); ctx.arc(p.x, p.y, opts.r || 5, 0, Math.PI * 2);
      ctx.fillStyle = opts.color || '#1f7ad1'; ctx.fill();
      ctx.restore();
      if (opts.label) this.text(opts.label, P, { dx: opts.dx ?? 10, dy: opts.dy ?? -10, color: opts.labelColor || opts.color, bold: true });
    }

    text(str, P, opts = {}) {
      const { ctx } = this, p = this.project(P);
      ctx.save();
      ctx.font = `${opts.bold ? '700 ' : ''}${opts.size || 14}px ${FONT}`;
      ctx.textAlign = opts.align || 'left';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineJoin = 'round';
      ctx.strokeText(str, p.x + (opts.dx || 0), p.y + (opts.dy || 0));
      ctx.fillStyle = opts.color || '#1f2933';
      ctx.fillText(str, p.x + (opts.dx || 0), p.y + (opts.dy || 0));
      ctx.restore();
    }
  }

  // よく使う立体（z が上。底面は z＝0）
  const shapes = {
    box(a, b, c) {
      const v = [[0, 0, 0], [a, 0, 0], [a, b, 0], [0, b, 0], [0, 0, c], [a, 0, c], [a, b, c], [0, b, c]].map(([x, y, z]) => [x - a / 2, y - b / 2, z]);
      return mesh(v, [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
    },
    // 正 n 角柱（n が大きいと円柱）。r：底面の外接円の半径
    prism(n, r, h) {
      const v = [];
      for (let i = 0; i < n; i++) { const t = (2 * Math.PI * i) / n - Math.PI / 2 + (n === 4 ? Math.PI / 4 : 0); v.push([r * Math.cos(t), r * Math.sin(t), 0]); }
      for (let i = 0; i < n; i++) v.push([v[i][0], v[i][1], h]);
      const f = [[...Array(n).keys()].reverse(), [...Array(n).keys()].map((i) => i + n)];
      for (let i = 0; i < n; i++) f.push([i, (i + 1) % n, ((i + 1) % n) + n, i + n]);
      return mesh(v, f);
    },
    // 正 n 角錐（n が大きいと円錐）
    pyramid(n, r, h) {
      const v = [];
      for (let i = 0; i < n; i++) { const t = (2 * Math.PI * i) / n - Math.PI / 2 + (n === 4 ? Math.PI / 4 : 0); v.push([r * Math.cos(t), r * Math.sin(t), 0]); }
      v.push([0, 0, h]);
      const f = [[...Array(n).keys()].reverse()];
      for (let i = 0; i < n; i++) f.push([i, (i + 1) % n, n]);
      return mesh(v, f);
    },
    sphere(r, n = 24) {
      const v = [], f = [];
      for (let i = 1; i < n; i++) for (let j = 0; j < 2 * n; j++) {
        const t = (Math.PI * i) / n, p = (Math.PI * j) / n;
        v.push([r * Math.sin(t) * Math.cos(p), r * Math.sin(t) * Math.sin(p), r + r * Math.cos(t)]);
      }
      const top = v.length; v.push([0, 0, 2 * r]);
      const bot = v.length; v.push([0, 0, 0]);
      const id = (i, j) => (i - 1) * 2 * n + (j % (2 * n));
      for (let j = 0; j < 2 * n; j++) { f.push([top, id(1, j), id(1, j + 1)]); f.push([bot, id(n - 1, j + 1), id(n - 1, j)]); }
      for (let i = 1; i < n - 1; i++) for (let j = 0; j < 2 * n; j++) f.push([id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)]);
      return mesh(v, f, { center: [0, 0, r] });
    },
  };

  window.Solid3D = { View, mesh, shapes, sub, cross, dot, norm, avg };
})();
