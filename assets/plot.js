'use strict';

/*
 * 座標平面の共通部品（関数のグラフの教材で使う）
 *
 *   const plane = new Plot.Plane(canvas, { xmin: -6, xmax: 6, ymin: -6, ymax: 6 });
 *   plane.begin();            // 大きさを合わせて消す
 *   plane.grid(); plane.axes();
 *   plane.func((x) => 2 * x, { color: Plot.COLORS.main });
 *   plane.point(1, 2, { label: '(1, 2)' });
 *
 * 座標は数学の向き（上が +y）。equal: true（既定）のときは、x と y の目もりの長さをそろえ、
 * 足りない方向の範囲を広げる。
 */
(function () {
  const FONT = '"Hiragino Maru Gothic ProN", "Hiragino Sans", "BIZ UDPGothic", "Noto Sans JP", "Yu Gothic", "Meiryo", sans-serif';

  const COLORS = {
    main: '#1f7ad1',
    second: '#23885b',
    third: '#8a4fd1',
    warm: '#e2703a',
    red: '#d0402b',
    ink: '#1f2933',
    soft: '#5b6672',
    grid: '#e6e9ed',
    gridMajor: '#d3d9df',
    predict: '#e2703a',
  };

  // 目もりの間かく（1, 2, 5 の10のべき）
  function niceStep(range, target) {
    const raw = range / Math.max(1, target);
    const p = 10 ** Math.floor(Math.log10(raw));
    for (const m of [1, 2, 5, 10]) if (m * p >= raw) return m * p;
    return 10 * p;
  }

  function fmt(v, digits = 2) {
    const r = Math.round(v * 10 ** digits) / 10 ** digits;
    return (Object.is(r, -0) ? 0 : r).toString().replace('-', '−');
  }

  class Plane {
    constructor(canvas, opts = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.view = { xmin: -6, xmax: 6, ymin: -6, ymax: 6, ...opts };
      this.equal = opts.equal !== false;
      this.xLabel = opts.xLabel ?? 'x';
      this.yLabel = opts.yLabel ?? 'y';
      this.pad = { l: 8, r: 8, t: 8, b: 8, ...opts.pad };
      this.w = 0;
      this.h = 0;
    }

    setView(v) {
      Object.assign(this.view, v);
    }

    // 原点（または指定した点）を中心に拡大・縮小する
    zoom(factor, cx = 0, cy = 0) {
      const v = this.view;
      v.xmin = cx + (v.xmin - cx) * factor;
      v.xmax = cx + (v.xmax - cx) * factor;
      v.ymin = cy + (v.ymin - cy) * factor;
      v.ymax = cy + (v.ymax - cy) * factor;
    }

    begin() {
      const c = this.canvas;
      const rect = c.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
      }
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.w = rect.width;
      this.h = rect.height;

      // 実際に表示する範囲（equal のときは短い方を広げる）
      const v = this.view;
      // 表示されていない（幅 0 の）ときも縮尺がマイナスにならないように、最低 1px にする
      const pw = Math.max(1, this.w - this.pad.l - this.pad.r);
      const ph = Math.max(1, this.h - this.pad.t - this.pad.b);
      let { xmin, xmax, ymin, ymax } = v;
      if (this.equal) {
        const sx = pw / (xmax - xmin);
        const sy = ph / (ymax - ymin);
        if (sx > sy) {
          const extra = (pw / sy - (xmax - xmin)) / 2;
          xmin -= extra; xmax += extra;
        } else {
          const extra = (ph / sx - (ymax - ymin)) / 2;
          ymin -= extra; ymax += extra;
        }
      }
      this.r = { xmin, xmax, ymin, ymax };
      this.sx = pw / (xmax - xmin);
      this.sy = ph / (ymax - ymin);
      this.ctx.clearRect(0, 0, this.w, this.h);
      return this;
    }

    X(x) { return this.pad.l + (x - this.r.xmin) * this.sx; }
    Y(y) { return this.pad.t + (this.r.ymax - y) * this.sy; }
    toX(px) { return this.r.xmin + (px - this.pad.l) / this.sx; }
    toY(py) { return this.r.ymax - (py - this.pad.t) / this.sy; }

    // ポインターの位置を座標に
    eventPos(e) {
      const rect = this.canvas.getBoundingClientRect();
      return { x: this.toX(e.clientX - rect.left), y: this.toY(e.clientY - rect.top), px: e.clientX - rect.left, py: e.clientY - rect.top };
    }

    steps() {
      const xs = this.view.xStep || niceStep(this.r.xmax - this.r.xmin, this.w / 50);
      const ys = this.view.yStep || niceStep(this.r.ymax - this.r.ymin, this.h / 50);
      return { xs, ys };
    }

    grid() {
      const { ctx, r } = this;
      const { xs, ys } = this.steps();
      ctx.lineWidth = 1;
      for (let x = Math.ceil(r.xmin / xs) * xs; x <= r.xmax + xs * 1e-6; x += xs) {
        const major = Math.abs(x / (xs * 5) - Math.round(x / (xs * 5))) < 1e-6;
        ctx.strokeStyle = major ? COLORS.gridMajor : COLORS.grid;
        const px = Math.round(this.X(x)) + 0.5;
        ctx.beginPath(); ctx.moveTo(px, this.Y(r.ymax)); ctx.lineTo(px, this.Y(r.ymin)); ctx.stroke();
      }
      for (let y = Math.ceil(r.ymin / ys) * ys; y <= r.ymax + ys * 1e-6; y += ys) {
        const major = Math.abs(y / (ys * 5) - Math.round(y / (ys * 5))) < 1e-6;
        ctx.strokeStyle = major ? COLORS.gridMajor : COLORS.grid;
        const py = Math.round(this.Y(y)) + 0.5;
        ctx.beginPath(); ctx.moveTo(this.X(r.xmin), py); ctx.lineTo(this.X(r.xmax), py); ctx.stroke();
      }
    }

    axes(opts = {}) {
      const { ctx, r } = this;
      const { xs, ys } = this.steps();
      const labelEvery = opts.labelEvery || 1;
      // opts.ox：y 軸をかく x 座標（棒グラフで 0 の棒と重ならないように、左はしにするときなど）
      // opts.xFormat / yFormat：目もりの数字の書き方（π を使う角度、10 のべき など）
      const ox = opts.ox ?? Math.min(Math.max(0, r.xmin), r.xmax);
      // opts.oy：x 軸をかく y 座標（y がすべて負のグラフで下はしにするときなど）
      const oy = Math.min(Math.max(opts.oy ?? 0, r.ymin), r.ymax);
      ctx.strokeStyle = COLORS.ink;
      ctx.fillStyle = COLORS.ink;
      ctx.lineWidth = 1.6;
      // x軸・y軸（矢印つき）
      this.arrow(this.X(r.xmin), this.Y(oy), this.X(r.xmax) - 2, this.Y(oy));
      this.arrow(this.X(ox), this.Y(r.ymin), this.X(ox), this.Y(r.ymax) + 2);

      ctx.font = `13px ${FONT}`;
      ctx.fillStyle = COLORS.soft;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      let k = 0;
      for (let x = Math.ceil(r.xmin / xs) * xs; x <= r.xmax - xs * 0.5; x += xs, k++) {
        if (Math.abs(x) < 1e-9 && Math.abs(ox) < 1e-9) continue; // 原点は「O」をかく
        const px = this.X(x);
        ctx.strokeStyle = COLORS.ink;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(px, this.Y(oy) - 3); ctx.lineTo(px, this.Y(oy) + 3); ctx.stroke();
        if (Math.round(x / xs) % labelEvery === 0) ctx.fillText(opts.xFormat ? opts.xFormat(x) : fmt(x), px, this.Y(oy) + 5);
      }
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let y = Math.ceil(r.ymin / ys) * ys; y <= r.ymax - ys * 0.5; y += ys) {
        if (Math.abs(y) < 1e-9) continue;
        const py = this.Y(y);
        ctx.strokeStyle = COLORS.ink;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(this.X(ox) - 3, py); ctx.lineTo(this.X(ox) + 3, py); ctx.stroke();
        if (Math.round(y / ys) % labelEvery === 0) ctx.fillText(opts.yFormat ? opts.yFormat(y) : fmt(y), this.X(ox) - 6, py);
      }
      ctx.fillStyle = COLORS.ink;
      ctx.font = `italic 600 15px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText(this.xLabel, this.X(r.xmax) - 4, this.Y(oy) - 4);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(this.yLabel, this.X(ox) + 7, this.Y(r.ymax) + 2);
      if (ox === 0 && oy === 0) {
        ctx.font = `italic 14px ${FONT}`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillText('O', this.X(0) - 4, this.Y(0) + 3);
      }
    }

    arrow(x1, y1, x2, y2, size = 8) {
      const { ctx } = this;
      const a = Math.atan2(y2 - y1, x2 - x1);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - size * Math.cos(a - 0.4), y2 - size * Math.sin(a - 0.4));
      ctx.lineTo(x2 - size * Math.cos(a + 0.4), y2 - size * Math.sin(a + 0.4));
      ctx.closePath();
      ctx.fillStyle = ctx.strokeStyle;
      ctx.fill();
    }

    // 関数のグラフ。値がとぶところ（反比例の x=0 など）は線を切る
    func(f, opts = {}) {
      const { ctx, r } = this;
      const from = Math.max(r.xmin, opts.from ?? -Infinity);
      const to = Math.min(r.xmax, opts.to ?? Infinity);
      if (!(to > from)) return;
      ctx.save();
      this.clipPlot();
      ctx.strokeStyle = opts.color || COLORS.main;
      ctx.lineWidth = opts.width || 3;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      if (opts.dash) ctx.setLineDash(opts.dash);
      ctx.beginPath();
      const n = Math.ceil((this.X(to) - this.X(from)) * 2);
      const big = (r.ymax - r.ymin) * 4;
      let pen = false;
      let prev = null;
      for (let i = 0; i <= n; i++) {
        const x = from + ((to - from) * i) / n;
        const y = f(x);
        if (!Number.isFinite(y) || y > r.ymax + big || y < r.ymin - big || (prev !== null && Math.abs(y - prev) > big / 2)) {
          pen = false;
          prev = Number.isFinite(y) ? y : null;
          continue;
        }
        if (pen) ctx.lineTo(this.X(x), this.Y(y));
        else { ctx.moveTo(this.X(x), this.Y(y)); pen = true; }
        prev = y;
      }
      ctx.stroke();
      ctx.restore();
    }

    clipPlot() {
      const { ctx } = this;
      ctx.beginPath();
      ctx.rect(this.pad.l, this.pad.t, this.w - this.pad.l - this.pad.r, this.h - this.pad.t - this.pad.b);
      ctx.clip();
    }

    segment(x1, y1, x2, y2, opts = {}) {
      const { ctx } = this;
      ctx.save();
      ctx.strokeStyle = opts.color || COLORS.ink;
      ctx.lineWidth = opts.width || 2;
      ctx.lineCap = 'round';
      if (opts.dash) ctx.setLineDash(opts.dash);
      ctx.beginPath();
      ctx.moveTo(this.X(x1), this.Y(y1));
      ctx.lineTo(this.X(x2), this.Y(y2));
      ctx.stroke();
      ctx.restore();
    }

    // 画面いっぱいの直線（2点を通る）
    line(x1, y1, x2, y2, opts = {}) {
      const { r } = this;
      if (Math.abs(x2 - x1) < 1e-12) {
        this.segment(x1, r.ymin, x1, r.ymax, opts);
        return;
      }
      const m = (y2 - y1) / (x2 - x1);
      this.func((x) => y1 + m * (x - x1), opts);
    }

    point(x, y, opts = {}) {
      const { ctx } = this;
      const px = this.X(x), py = this.Y(y);
      const rr = opts.r || 6;
      ctx.save();
      if (opts.halo) {
        ctx.fillStyle = opts.halo;
        ctx.beginPath(); ctx.arc(px, py, rr + 7, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = opts.hollow ? '#fff' : (opts.color || COLORS.main);
      ctx.strokeStyle = opts.color || COLORS.main;
      ctx.lineWidth = opts.hollow ? 2.5 : 2;
      ctx.beginPath(); ctx.arc(px, py, rr, 0, Math.PI * 2); ctx.fill();
      if (opts.hollow || opts.ring) {
        ctx.strokeStyle = opts.ring || ctx.strokeStyle;
        ctx.stroke();
      }
      ctx.restore();
      if (opts.label) {
        this.text(opts.label, x, y, {
          color: opts.labelColor || opts.color || COLORS.ink,
          dx: opts.dx ?? 10,
          dy: opts.dy ?? -10,
          align: opts.align || 'left',
          baseline: 'bottom',
          bold: true,
        });
      }
    }

    text(str, x, y, opts = {}) {
      const { ctx } = this;
      ctx.save();
      ctx.font = `${opts.bold ? '700 ' : ''}${opts.size || 14}px ${FONT}`;
      ctx.textAlign = opts.align || 'left';
      ctx.textBaseline = opts.baseline || 'middle';
      const px = this.X(x) + (opts.dx || 0);
      const py = this.Y(y) + (opts.dy || 0);
      if (opts.bg !== false) {
        // 線と重なっても読めるように白でふちどる
        ctx.lineWidth = 4;
        ctx.strokeStyle = opts.bg || 'rgba(255,255,255,0.92)';
        ctx.lineJoin = 'round';
        ctx.strokeText(str, px, py);
      }
      ctx.fillStyle = opts.color || COLORS.ink;
      ctx.fillText(str, px, py);
      ctx.restore();
    }

    // 長方形（座標で指定）。ヒストグラムの柱など
    rect(x1, y1, x2, y2, opts = {}) {
      const { ctx } = this;
      const px = Math.min(this.X(x1), this.X(x2));
      const py = Math.min(this.Y(y1), this.Y(y2));
      const w = Math.abs(this.X(x2) - this.X(x1));
      const h = Math.abs(this.Y(y2) - this.Y(y1));
      ctx.save();
      if (opts.fill) { ctx.fillStyle = opts.fill; ctx.fillRect(px, py, w, h); }
      if (opts.stroke) {
        ctx.strokeStyle = opts.stroke;
        ctx.lineWidth = opts.width || 1.5;
        if (opts.dash) ctx.setLineDash(opts.dash);
        ctx.strokeRect(px, py, w, h);
      }
      ctx.restore();
    }

    // 折れ線・多角形。points は [[x, y], ...]
    poly(points, opts = {}) {
      if (points.length < 2) return;
      const { ctx } = this;
      ctx.save();
      if (opts.clip) this.clipPlot();
      ctx.beginPath();
      points.forEach(([x, y], i) => (i ? ctx.lineTo(this.X(x), this.Y(y)) : ctx.moveTo(this.X(x), this.Y(y))));
      if (opts.close) ctx.closePath();
      if (opts.fill) { ctx.fillStyle = opts.fill; ctx.fill(); }
      if (opts.color || !opts.fill) {
        ctx.strokeStyle = opts.color || COLORS.ink;
        ctx.lineWidth = opts.width || 2;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        if (opts.dash) ctx.setLineDash(opts.dash);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 等高線（マーチング・スクエア）。fn(x, y) の値が levels のそれぞれに等しい線をかく
    //   opts：nx・ny（格子の数）、color（文字列か (level, i) => 色）、width、dash、labels（数をかくなら書式の関数）
    contour(fn, levels, opts = {}) {
      const { ctx } = this, r = this.r, nx = opts.nx || 120, ny = opts.ny || Math.round((nx * this.h) / Math.max(1, this.w)) || 80;
      const X = (i) => r.xmin + ((r.xmax - r.xmin) * i) / nx, Y = (j) => r.ymax - ((r.ymax - r.ymin) * j) / ny;
      const v = new Float64Array((nx + 1) * (ny + 1));
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v[j * (nx + 1) + i] = fn(X(i), Y(j));
      ctx.save(); this.clipPlot && this.clipPlot();
      levels.forEach((L, li) => {
        ctx.beginPath(); ctx.strokeStyle = typeof opts.color === 'function' ? opts.color(L, li) : opts.color || COLORS.main; ctx.lineWidth = opts.width || 1.5; ctx.setLineDash(opts.dash || []);
        let label = null;
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
          const a = v[j * (nx + 1) + i] - L, b = v[j * (nx + 1) + i + 1] - L, c = v[(j + 1) * (nx + 1) + i + 1] - L, d = v[(j + 1) * (nx + 1) + i] - L;
          if (![a, b, c, d].every(Number.isFinite)) continue;
          const pts = [];
          if ((a > 0) !== (b > 0)) pts.push([i + a / (a - b), j]);
          if ((b > 0) !== (c > 0)) pts.push([i + 1, j + b / (b - c)]);
          if ((c > 0) !== (d > 0)) pts.push([i + 1 - c / (c - d), j + 1]);
          if ((d > 0) !== (a > 0)) pts.push([i, j + 1 - d / (d - a)]);
          for (let k = 0; k + 1 < pts.length; k += 2) { ctx.moveTo(this.X(X(pts[k][0])), this.Y(Y(pts[k][1]))); ctx.lineTo(this.X(X(pts[k + 1][0])), this.Y(Y(pts[k + 1][1]))); if (!label && i > nx * 0.1 && i < nx * 0.9 && j > ny * 0.1 && j < ny * 0.9) label = [X(pts[k][0]), Y(pts[k][1])]; }
        }
        ctx.stroke();
        if (opts.labels && label) { ctx.save(); ctx.setLineDash([]); this.text(opts.labels(L), label[0], label[1], { size: 10, color: ctx.strokeStyle }); ctx.restore(); }
      });
      ctx.restore();
    }

    // 円（半径は座標の長さ。px: true ならピクセル）。from・to（ラジアン、x 軸から左回り）をつけると円弧だけ
    circle(x, y, r, opts = {}) {
      const { ctx } = this;
      ctx.save();
      ctx.beginPath();
      const hasArc = opts.from !== undefined && opts.to !== undefined;
      ctx.arc(this.X(x), this.Y(y), Math.max(0, opts.px ? r : r * this.sx), hasArc ? -opts.to : 0, hasArc ? -opts.from : Math.PI * 2);
      if (opts.fill) { ctx.fillStyle = opts.fill; ctx.fill(); }
      if (opts.color) {
        ctx.strokeStyle = opts.color;
        ctx.lineWidth = opts.width || 2;
        if (opts.dash) ctx.setLineDash(opts.dash);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 矢印（座標で指定）。光線・力の向きなど
    vector(x1, y1, x2, y2, opts = {}) {
      const { ctx } = this;
      ctx.save();
      ctx.strokeStyle = opts.color || COLORS.ink;
      ctx.lineWidth = opts.width || 2.5;
      ctx.lineCap = 'round';
      if (opts.dash) ctx.setLineDash(opts.dash);
      const X1 = this.X(x1), Y1 = this.Y(y1), X2 = this.X(x2), Y2 = this.Y(y2);
      ctx.beginPath(); ctx.moveTo(X1, Y1); ctx.lineTo(X2, Y2); ctx.stroke();
      ctx.setLineDash([]);
      // 矢じりは途中（mid: 0〜1）か先端に
      const t = opts.mid ?? 1;
      const hx = X1 + (X2 - X1) * t, hy = Y1 + (Y2 - Y1) * t;
      const a = Math.atan2(Y2 - Y1, X2 - X1);
      const s = opts.head || 11;
      if (Math.hypot(X2 - X1, Y2 - Y1) > s * 0.8) {
        ctx.fillStyle = ctx.strokeStyle;
        ctx.beginPath();
        ctx.moveTo(hx + (t < 1 ? s / 2 : 0) * Math.cos(a), hy + (t < 1 ? s / 2 : 0) * Math.sin(a));
        ctx.lineTo(hx - s * Math.cos(a - 0.38), hy - s * Math.sin(a - 0.38));
        ctx.lineTo(hx - s * Math.cos(a + 0.38), hy - s * Math.sin(a + 0.38));
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 画面上の点 p（ピクセル）が座標 (x, y) から何ピクセル離れているか
    distPx(p, x, y) {
      return Math.hypot(this.X(x) - p.px, this.Y(y) - p.py);
    }
  }

  /*
   * 予想の手がき：グラフの上を指やマウスでなぞって線をかく。
   *   const sketch = new Plot.Sketch(plane);
   *   sketch.enabled = true;   // かける状態にする
   *   sketch.draw();           // 描画のたびに呼ぶ
   */
  class Sketch {
    constructor(plane, opts = {}) {
      this.plane = plane;
      this.strokes = [];
      this.enabled = false;
      this.color = opts.color || COLORS.predict;
      this.onChange = opts.onChange || (() => {});
      let cur = null;
      const c = plane.canvas;
      c.addEventListener('pointerdown', (e) => {
        if (!this.enabled) return;
        e.stopImmediatePropagation();
        c.setPointerCapture(e.pointerId);
        const p = plane.eventPos(e);
        cur = [[p.x, p.y]];
        this.strokes.push(cur);
        this.onChange();
      }, true);
      c.addEventListener('pointermove', (e) => {
        if (!this.enabled || !cur) return;
        e.stopImmediatePropagation();
        const p = plane.eventPos(e);
        cur.push([p.x, p.y]);
        this.onChange();
      }, true);
      const end = () => { cur = null; };
      c.addEventListener('pointerup', end, true);
      c.addEventListener('pointercancel', end, true);
    }

    clear() {
      this.strokes = [];
      this.onChange();
    }

    draw() {
      const { ctx } = this.plane;
      ctx.save();
      this.plane.clipPlot();
      ctx.strokeStyle = this.color;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.setLineDash([9, 7]);
      for (const s of this.strokes) {
        ctx.beginPath();
        s.forEach(([x, y], i) => (i ? ctx.lineTo(this.plane.X(x), this.plane.Y(y)) : ctx.moveTo(this.plane.X(x), this.plane.Y(y))));
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  /*
   * 点のドラッグ。handles は { x, y } を返す関数と、動かしたときの処理を持つ。
   *   Plot.draggable(plane, [
   *     { get: () => P, set: (x, y) => { P.x = x; P.y = y; }, enabled: () => true },
   *   ], onChange);
   */
  function draggable(plane, handles, onChange) {
    const c = plane.canvas;
    let active = null;
    const hit = (p) => {
      let best = null;
      let bestD = 24;
      for (const h of handles) {
        if (h.enabled && !h.enabled()) continue;
        const q = h.get();
        const d = plane.distPx(p, q.x, q.y);
        if (d < bestD) { best = h; bestD = d; }
      }
      return best;
    };
    c.addEventListener('pointerdown', (e) => {
      const p = plane.eventPos(e);
      active = hit(p);
      if (!active) return;
      c.setPointerCapture(e.pointerId);
      active.set(p.x, p.y);
      onChange();
    });
    c.addEventListener('pointermove', (e) => {
      const p = plane.eventPos(e);
      if (active) {
        active.set(p.x, p.y);
        onChange();
      } else {
        c.style.cursor = hit(p) ? 'grab' : '';
      }
    });
    const end = () => { active = null; };
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', end);
    return { isDragging: () => !!active };
  }

  /*
   * 「✏ 予想をかく」「予想を消す」ボタンと Sketch をつなぐ。
   *   const predict = Plot.predictTools(sketch);   // id: predictBtn / clearPredictBtn / predictTools
   *   predict.apply(v.predict, entered);            // 授業の流れ：on | start | off
   */
  function predictTools(sketch, opts = {}) {
    const $ = (id) => document.getElementById(id);
    const btn = $(opts.btn || 'predictBtn');
    const clear = $(opts.clear || 'clearPredictBtn');
    const tools = $(opts.tools || 'predictTools');
    const onChange = opts.onChange || (() => {});
    // 図を隠しているおおい（.stage-cover）があっても、予想をかいている間とかいた予想があるときは、
    // おおいをどけて目もりと予想が見えるようにする
    const stage = sketch.plane.canvas.closest('.stage');
    const sync = () => { if (stage) stage.classList.toggle('predicting', sketch.enabled || sketch.strokes.length > 0); };
    const sketchChange = sketch.onChange;
    sketch.onChange = () => { sketchChange(); sync(); };
    function set(on) {
      sketch.enabled = on;
      sync();
      if (btn) btn.setAttribute('aria-pressed', String(on));
      sketch.plane.canvas.style.cursor = on ? 'crosshair' : '';
      onChange();
    }
    if (btn) btn.addEventListener('click', () => set(!sketch.enabled));
    if (clear) clear.addEventListener('click', () => { sketch.clear(); onChange(); });
    return {
      set,
      apply(mode, entered) {
        if (tools) tools.hidden = mode === 'off';
        if (mode === 'off') set(false);
        else if (entered) set(mode === 'start');
      },
    };
  }

  // 答えの数値を「？」にして、押すと開くようにする（hidden が false ならそのまま表示）
  function hideable(el, html, hidden) {
    el.classList.toggle('reveal', !!hidden);
    el.innerHTML = hidden ? '？' : html;
    el.title = hidden ? '押すと開きます' : '';
    el.onclick = hidden ? () => { el.innerHTML = html; el.classList.remove('reveal'); el.title = ''; el.onclick = null; } : null;
  }

  // 分数や負の数を読みやすく表す（HTML）。0.5 刻みなどは分数で
  function fracHTML(v, maxDen = 4) {
    if (Number.isInteger(v)) return fmt(v);
    for (let d = 2; d <= maxDen; d++) {
      const n = v * d;
      if (Math.abs(n - Math.round(n)) < 1e-9) {
        const sign = v < 0 ? '−' : '';
        return `${sign}<span class="frac"><span>${Math.abs(Math.round(n))}</span><span>${d}</span></span>`;
      }
    }
    return fmt(v);
  }

  // 数値をテキストで（分数は 1/2 の形）
  function fracText(v, maxDen = 4) {
    if (Number.isInteger(v)) return fmt(v);
    for (let d = 2; d <= maxDen; d++) {
      const n = v * d;
      if (Math.abs(n - Math.round(n)) < 1e-9) return `${v < 0 ? '−' : ''}${Math.abs(Math.round(n))}/${d}`;
    }
    return fmt(v);
  }

  // 角（ラジアン）を π を使って書く。π/den の倍数でなければ小数
  function piText(v, den = 12) {
    const k = v / Math.PI;
    if (Math.abs(k) < 1e-9) return '0';
    for (let d = 1; d <= den; d++) {
      const n = Math.round(k * d);
      if (Math.abs(k * d - n) < 1e-6) {
        const g = ((a, b) => { while (b) [a, b] = [b, a % b]; return a; })(Math.abs(n), d);
        const nn = n / g, dd = d / g;
        const top = `${nn < 0 ? '−' : ''}${Math.abs(nn) === 1 ? '' : Math.abs(nn)}π`;
        return dd === 1 ? top : `${top}/${dd}`;
      }
    }
    return fmt(v);
  }

  function snap(v, step) {
    return Math.round(v / step) * step;
  }

  // 画面の大きさが変わったときなどに、次のフレームで1回だけ描き直す
  function redrawer(draw) {
    let queued = false;
    const request = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; draw(); });
    };
    window.addEventListener('resize', request);
    return request;
  }


  /*
   * スライダーを「無段階＋大事な値でピタッと止まる＋数値を入力できる」ようにする（全教材で自動）
   *   - HTML や main.js が決めた step は「止まる目もり」として使い、実際の step はその 1/10 にする
   *   - ドラッグ中だけ、目もり（多すぎるときは 1・2・5 の区切り。data-major で指定もできる）と data-snap="30,45,60" の値の近くでピタッと止まる
   *     （Alt キーを押しながらドラッグすると止まらない。矢印キーは細かく 1/10 ずつ動く）
   *   - 右の数値（.val）を押すと、数値を直接入力できる（計算に使える）
   *   - 個数・回数など整数だけの量は data-int（step が 1 より大きいときは 1 ずつ動く）、
   *     決まった値だけを選ぶものは data-discrete（今までどおり）をつける
   */
  const rangeDesc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  function decimals(x) {
    const s = String(x);
    if (/e-/i.test(s)) return Number(s.split(/e-/i)[1]);
    return (s.split('.')[1] || '').length;
  }
  function enhanceRange(el) {
    if (el.dataset.enhanced) return;
    el.dataset.enhanced = '1';
    const discrete = 'discrete' in el.dataset, isInt = 'int' in el.dataset;
    let base = el.getAttribute('step');
    const fineOf = (b) => {
      const n = Number(b);
      if (!Number.isFinite(n) || n <= 0) return b;
      if (discrete) return b;
      if (isInt) return n > 1 ? '1' : b;
      return String(Number((n / 10).toFixed(decimals(n) + 1)));
    };
    const applyStep = () => { if (base !== null && base !== 'any') el.setAttribute('step', fineOf(base)); };
    applyStep();
    Object.defineProperty(el, 'step', {
      configurable: true,
      get: () => base ?? '',
      set: (v) => { base = String(v); applyStep(); refreshTicks(); },
    });

    // 止まる値
    const majorOf = () => {
      if (el.dataset.major) return Number(el.dataset.major);
      const min = Number(el.min || 0), max = Number(el.max || 100), b = Number(base) || 1, range = max - min;
      if (!(range > 0) || range / b <= 24) return b;
      return Math.max(b, Math.round(niceStep(range, 15) / b) * b);
    };
    const snaps = () => {
      const min = Number(el.min || 0), max = Number(el.max || 100), range = max - min;
      if (!(range > 0)) return [];
      const major = majorOf();
      const out = [];
      const start = Math.ceil((min - 1e-9) / major) * major;
      for (let v = start; v <= max + 1e-9 && out.length < 200; v += major) out.push(Number(v.toFixed(10)));
      out.push(min, max);
      for (const t of (el.dataset.snap || '').split(',')) {
        const v = Number(t);
        if (t.trim() !== '' && Number.isFinite(v) && v >= min && v <= max) out.push(v);
      }
      return out;
    };
    // 目もりの印（datalist）
    let list = null;
    function refreshTicks() {
      if (discrete) return;
      if (!list) {
        list = document.createElement('datalist');
        list.id = `${el.id || 'r' + Math.random().toString(36).slice(2)}-ticks`;
        el.after(list);
        el.setAttribute('list', list.id);
      }
      const vals = [...new Set(snaps())].sort((a, b) => a - b);
      list.innerHTML = vals.length <= 40 ? vals.map((v) => `<option value="${v}"></option>`).join('') : '';
    }
    refreshTicks();
    for (const a of ['min', 'max']) {
      const d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, a);
      Object.defineProperty(el, a, { configurable: true, get: () => d.get.call(el), set: (v) => { d.set.call(el, v); refreshTicks(); } });
    }

    // ドラッグ中だけピタッと止める
    let dragging = false, free = false;
    el.addEventListener('pointerdown', (e) => { dragging = true; free = e.altKey; });
    window.addEventListener('pointerup', () => { dragging = false; });
    window.addEventListener('pointercancel', () => { dragging = false; });
    el.addEventListener('input', () => {
      if (!dragging || free || discrete) return;
      const v = Number(rangeDesc.get.call(el));
      const min = Number(el.min || 0), max = Number(el.max || 100);
      const w = el.getBoundingClientRect().width || 200;
      // 6px 以内、かつ目もりの間かくの 15% 以内なら止める（間の値も選べるように）
      const pts = snaps();
      const tol = Math.min(((max - min) * 6) / w, majorOf() * 0.15);
      let best = null, bestD = tol;
      for (const s of pts) { const d = Math.abs(s - v); if (d <= bestD) { best = s; bestD = d; } }
      if (best !== null && best !== v) rangeDesc.set.call(el, String(best));
    });

    // 数値を直接入力する
    const val = el.closest('.slider')?.querySelector('.val');
    if (val) {
      val.classList.add('val-edit');
      val.title = '押すと数値を入力できます';
      val.addEventListener('click', () => {
        const host = el.closest('.slider');
        if (el.disabled || host.querySelector('.val-input')) return;
        const box = document.createElement('input');
        box.type = 'number';
        box.className = 'val-input';
        box.value = rangeDesc.get.call(el);
        box.step = 'any';
        box.min = el.min; box.max = el.max;
        box.setAttribute('aria-label', `${el.getAttribute('aria-label') || ''}の値`);
        // main.js が .val を書きかえても消えないように、.val の上に重ねる
        host.append(box);
        box.focus();
        box.select();
        let done = false;
        const finish = (ok) => {
          if (done) return;
          done = true;
          const x = Number(box.value);
          box.remove();
          if (ok && box.value.trim() !== '' && Number.isFinite(x)) {
            const min = Number(el.min || 0), max = Number(el.max || 100);
            const c = Math.min(max, Math.max(min, x));
            rangeDesc.set.call(el, String(c));
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
            if (c !== x) { val.classList.add('val-clamped'); val.title = `入力できるのは ${min} 〜 ${max} です`; setTimeout(() => { val.classList.remove('val-clamped'); val.title = '押すと数値を入力できます'; }, 1600); }
          }
        };
        box.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); finish(true); }
          if (e.key === 'Escape') { e.preventDefault(); finish(false); }
        });
        box.addEventListener('blur', () => finish(true));
      });
    }
  }
  function enhanceAll(root = document) {
    root.querySelectorAll('input[type="range"]').forEach(enhanceRange);
  }
  enhanceAll();
  // あとから作られたスライダーにも
  new MutationObserver((ms) => {
    for (const m of ms) for (const n of m.addedNodes) {
      if (n.nodeType !== 1) continue;
      if (n.matches?.('input[type="range"]')) enhanceRange(n);
      else if (n.querySelector) enhanceAll(n);
    }
  }).observe(document.documentElement, { childList: true, subtree: true });

  window.Plot = { Plane, Sketch, draggable, predictTools, hideable, COLORS, FONT, niceStep, fmt, fracHTML, fracText, piText, snap, redrawer, enhanceRange };
})();
