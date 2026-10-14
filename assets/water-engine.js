'use strict';

/*
 * 水そうの水の計算（複数の容器を同時に扱えるようにしたもの）
 *
 * 容器は「奥行きが一定」の立体とみなし、断面（横 W cm × 高さ H cm）を
 * 幅 1/N cm の柱に分けて扱う。
 *   g[i] : 底（床・段差・衝立）の高さ
 *   c[i] : 天井の高さ（上がせまい形などで H より低い）
 *   s[i] : 水面の高さ（水がなければ g[i]）
 * 注いだ水は低い方へ流れ、つながった水たまりを平らに満たしていく。
 */
(function () {
  const N = 10;          // 1cm あたりの柱の数
  const WALL_T = 0.3;    // 衝立の厚さ (cm)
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
      for (let i = 0; i < n; i++) {
        const xc = (i + 0.5) / N;
        for (const [x0, x1, h] of shape.floors || []) {
          if (xc > x0 && xc < x1) g[i] = Math.max(g[i], h);
        }
        for (const [x, h] of shape.walls || []) {
          if (Math.abs(xc - x) < WALL_T / 2) g[i] = Math.max(g[i], h);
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

    rollDown(pos) {
      for (;;) {
        const cur = this.s[pos];
        const l = this.eff(pos - 1);
        const r = this.eff(pos + 1);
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
      const { g, c, s } = this;
      const flows = { falls: [], sheets: [] };
      let pos = this.pourIndex();
      let guard = 0;
      let left = V;
      while (left > 1e-12 && guard++ < 10000) {
        if (this.eff(pos) === Infinity) break;
        pos = this.rollDown(pos);
        const L = s[pos];

        let a = pos, b = pos;
        while (Math.abs(this.eff(a - 1) - L) < EPS) a--;
        while (Math.abs(this.eff(b + 1) - L) < EPS) b++;
        const la = this.eff(a - 1);
        const rb = this.eff(b + 1);

        if (la < L - EPS || rb < L - EPS) {
          const toLeft = la < L - EPS && la <= rb;
          const e = toLeft ? a - 1 : b + 1;
          const edgeX = toLeft ? a / N : (b + 1) / N;
          flows.falls.push({ x: edgeX, top: L, bottom: s[e], dir: toLeft ? -1 : 1 });
          if (s[pos] - g[pos] < EPS) flows.sheets.push({ x0: (pos + 0.5) / N, x1: edgeX, y: L });
          pos = e;
          continue;
        }

        let lim = Math.min(la, rb);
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

  window.WaterEngine = { N, EPS, SHAPES, WaterTank };
})();
