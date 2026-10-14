'use strict';

/*
 * 水そうの水の計算（複数の容器を同時に扱えるようにしたもの）
 *
 * 容器は「奥行きが一定」の立体とみなし、断面（横 W cm × 高さ H cm）を
 * 幅 1/N cm の柱に分けて扱う。
 *   g[i]    : 底（床・段差）の高さ
 *   c[i]    : 天井の高さ（上がせまい形などで H より低い）
 *   s[i]    : 水面の高さ（水がなければ g[i]）
 *   edge[k] : 柱 k-1 と柱 k の境目にある衝立の高さ（なければ 0）
 * 衝立は教科書の問題と同じく「厚さ 0」として扱い、水の量（体積）には影響させない。
 * 注いだ水は低い方へ流れ、つながった水たまりを平らに満たしていく。
 */
(function () {
  const N = 10;          // 1cm あたりの柱の数
  const EPS = 1e-9;

  // floors: [x0, x1, 高さ] / walls: [x, 高さ] / ceils: [x0, x1, 高さ]
  const SHAPES = [
    { id: 'box', name: '直方体', W: 10, H: 10, pour: 5 },
    { id: 'stairs', name: '階段型', W: 12, H: 10, pour: 2,
      floors: [[4, 8, 3], [8, 12, 6]] },
    { id: 'wall', name: '衝立が1枚', W: 12, H: 10, pour: 3,
      walls: [[6, 5]] },
    { id: 'walls2', name: '衝立が2枚', W: 12, H: 10, pour: 2,
      walls: [[4, 4], [8, 7]] },
    { id: 'valley', name: 'まん中がくぼんだ形', W: 12, H: 10, pour: 2,
      floors: [[0, 4, 4], [8, 12, 4]] },
    { id: 'bottle', name: '上がせまい形', W: 12, H: 10, pour: 6,
      ceils: [[0, 3, 5], [9, 12, 5]] },
    { id: 'lshape', name: 'L字型', W: 12, H: 10, pour: 2,
      ceils: [[4, 12, 4]] },
    { id: 'lshape-flip', name: 'L字型（上下逆）', W: 12, H: 10, pour: 2,
      floors: [[4, 12, 6]] },
  ];

  class WaterTank {
    constructor(shape) {
      const n = Math.round(shape.W * N);
      const g = new Float64Array(n);
      const c = new Float64Array(n).fill(shape.H);
      const edge = new Float64Array(n + 1);
      for (const [x, h] of shape.walls || []) {
        const k = Math.round(x * N);
        if (k > 0 && k < n) edge[k] = Math.max(edge[k], h);
      }
      for (let i = 0; i < n; i++) {
        const xc = (i + 0.5) / N;
        for (const [x0, x1, h] of shape.floors || []) {
          if (xc > x0 && xc < x1) g[i] = Math.max(g[i], h);
        }
        for (const [x0, x1, h] of shape.ceils || []) {
          if (xc > x0 && xc < x1) c[i] = Math.min(c[i], h);
        }
      }
      let capacity = 0;
      for (let i = 0; i < n; i++) capacity += (c[i] - g[i]) / N;

      this.shape = shape;
      this.W = shape.W;
      this.H = shape.H;
      this.n = n;
      this.g = g;
      this.c = c;
      this.edge = edge;
      this.walls = (shape.walls || []).map(([x, h]) => ({ x, h }));
      this.capacity = capacity; // 断面積 (cm²)
      this.pourX = shape.pour;
      this.reset();
    }

    reset() {
      this.s = Float64Array.from(this.g);
      this.area = 0; // 入った水の断面積 (cm²)
      this.full = false;
      this.flows = { falls: [], sheets: [] };
    }

    // 柱 i の実質の高さ。満杯の柱や容器の外は壁として扱う。
    eff(i) {
      if (i < 0 || i >= this.n) return Infinity;
      return this.s[i] >= this.c[i] - EPS ? Infinity : this.s[i];
    }

    // となりの柱へ移るときに越える高さ（衝立があればその高さも越える）
    cross(i, dir) {
      const k = dir < 0 ? i : i + 1;
      return Math.max(this.eff(i + dir), this.edge[k] || 0);
    }

    rollDown(pos) {
      for (;;) {
        const cur = this.s[pos];
        const l = this.cross(pos, -1);
        const r = this.cross(pos, 1);
        if (l < cur - EPS && l <= r) pos--;
        else if (r < cur - EPS) pos++;
        else return pos;
      }
    }

    pourIndex() {
      return Math.min(this.n - 1, Math.max(0, Math.floor(this.pourX * N)));
    }

    // 注ぎ口から断面積 V の水を落とす。入りきらなかった分を返す。
    pour(V) {
      const { g, c, s, edge } = this;
      const flows = { falls: [], sheets: [] };
      let pos = this.pourIndex();
      let guard = 0;
      let left = V;
      while (left > 1e-12 && guard++ < 10000) {
        if (this.eff(pos) === Infinity) break;
        pos = this.rollDown(pos);
        const L = s[pos];

        // 同じ高さでつながっている範囲（衝立が水面より高ければ、そこで区切られる）
        let a = pos, b = pos;
        while (edge[a] <= L + EPS && Math.abs(this.eff(a - 1) - L) < EPS) a--;
        while (edge[b + 1] <= L + EPS && Math.abs(this.eff(b + 1) - L) < EPS) b++;
        const nl = this.eff(a - 1);
        const nr = this.eff(b + 1);
        const spillL = edge[a] <= L + EPS && nl < L - EPS;
        const spillR = edge[b + 1] <= L + EPS && nr < L - EPS;

        if (spillL || spillR) {
          // ふち（または衝立の上）から低い方へこぼれる
          const toLeft = spillL && (!spillR || nl <= nr);
          const e = toLeft ? a - 1 : b + 1;
          const edgeX = toLeft ? a / N : (b + 1) / N;
          flows.falls.push({ x: edgeX, top: L, bottom: s[e], dir: toLeft ? -1 : 1 });
          if (s[pos] - g[pos] < EPS) flows.sheets.push({ x0: (pos + 0.5) / N, x1: edgeX, y: L });
          pos = e;
          continue;
        }

        let lim = Math.min(Math.max(nl, edge[a]), Math.max(nr, edge[b + 1]));
        for (let j = a; j <= b; j++) lim = Math.min(lim, c[j]);
        const width = b - a + 1;
        const need = (lim - L) * width / N;
        if (left >= need) {
          for (let j = a; j <= b; j++) s[j] = lim;
          left -= need;
        } else {
          const nl = L + left * N / width;
          for (let j = a; j <= b; j++) s[j] = nl;
          left = 0;
        }
      }
      this.flows = flows;
      this.area += V - left;
      if (left > 1e-9 || this.area >= this.capacity - 1e-6) this.full = true;
      return left;
    }

    // いちばん高い水面の高さ
    topSurface() {
      let h = 0;
      for (let i = 0; i < this.n; i++) {
        if (this.s[i] - this.g[i] > 1e-6 && this.s[i] > h) h = this.s[i];
      }
      return h;
    }

    // 注ぐ場所として選べる位置（0.5cm きざみ）。天井の下なら null。
    snapPourX(worldX) {
      const x = Math.min(this.W - 0.25, Math.max(0.25, Math.round(worldX * 2) / 2));
      const i = Math.min(this.n - 1, Math.floor(x * N));
      return this.c[i] >= this.H ? x : null;
    }
  }

  // 衝立を描く（計算上は厚さ 0 だが、見えるように細い板として描く）
  const WALL_VIEW = 0.22; // 見た目の厚さ (cm)
  function drawWalls(ctx, tank, X, Y, scale, opts = {}) {
    const minPx = opts.minPx ?? 4;
    for (const { x, h } of tank.walls) {
      const wpx = Math.max(minPx, WALL_VIEW * scale);
      ctx.fillStyle = opts.fill || '#c9d1d9';
      ctx.fillRect(X(x) - wpx / 2, Y(h), wpx, Y(0) - Y(h));
      if (opts.stroke !== false) {
        ctx.strokeStyle = '#3d4852';
        ctx.lineWidth = opts.lineWidth || 1.5;
        ctx.strokeRect(X(x) - wpx / 2, Y(h), wpx, Y(0) - Y(h));
      }
    }
  }

  window.WaterEngine = { N, EPS, SHAPES, WaterTank, WALL_VIEW, drawWalls };
})();
