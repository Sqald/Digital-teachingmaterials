'use strict';

/*
 * 波が「面」として広がるようすを計算してかく共通部品（屈折・全反射・気温と音・ホイヘンスなど）。
 * 2次元の波の方程式 ∂²u/∂t² ＝ v² ∇²u を、方眼（セル）ごとに少しずつ時間を進めて解く（差分法）。
 * 場所ごとに波の速さ v を変えられるので、速さのちがう所に入ると波面が曲がるようすがそのまま出てくる。
 *
 *   const w = Wave2D.create({ nx: 360, ny: 240, sponge: 22, walls: { bottom: true } });
 *   w.setSpeed((i, j) => 0.5);             // 1回の計算で波が進むセルの数（0.7 以下）
 *   const src = w.lineSource({ x, y, angle, length, sigma });   // 平面波を出す線（angle は進む向き）
 *   w.step((t) => src.add(Math.sin(2 * Math.PI * t / T)));     // 時間を1つ進める
 *   w.render(ctx, x, y, width, height, { tint, gain: 1.2 });    // 波の面をかく（山は明るく、谷は暗く）
 *
 * 座標はセル（i：右向き、j：下向き）。まわりのふち（sponge セル）では波を少しずつ弱めて、はね返らないようにする。
 * walls で指定した辺は、はね返す壁（地面など）になる。
 */
(function () {
  function create({ nx, ny, sponge = 22, walls = {} }) {
    const N = nx * ny;
    let u = new Float32Array(N), up = new Float32Array(N), un = new Float32Array(N);
    const c2 = new Float32Array(N), sig = new Float32Array(N), solid = new Uint8Array(N);
    let energy = null, t = 0;

    // ふちで波を弱める強さ（ふちに近いほど強い）
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      let d = Infinity;
      if (!walls.left) d = Math.min(d, i);
      if (!walls.right) d = Math.min(d, nx - 1 - i);
      if (!walls.top) d = Math.min(d, j);
      if (!walls.bottom) d = Math.min(d, ny - 1 - j);
      sig[j * nx + i] = d < sponge ? 0.16 * ((sponge - d) / sponge) ** 2 : 0;
    }

    function setSpeed(fn) {
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const c = Math.min(0.7, fn(i, j)); c2[j * nx + i] = c * c; }
    }
    function setSolid(fn) { for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) solid[j * nx + i] = fn(i, j) ? 1 : 0; }
    function reset() { u.fill(0); up.fill(0); un.fill(0); if (energy) energy.fill(0); t = 0; }

    function step(drive) {
      for (let j = 1; j < ny - 1; j++) {
        let k = j * nx + 1;
        for (let i = 1; i < nx - 1; i++, k++) {
          if (solid[k]) { un[k] = 0; continue; }
          const lap = u[k - 1] + u[k + 1] + u[k - nx] + u[k + nx] - 4 * u[k];
          const s = sig[k];
          un[k] = (2 * u[k] - (1 - s) * up[k] + c2[k] * lap) / (1 + s);
        }
      }
      // はね返す壁は、となりのセルと同じ値（ふちで波が折り返す）。それ以外のふちは 0
      for (let i = 0; i < nx; i++) {
        un[i] = walls.top ? un[nx + i] : 0;
        un[(ny - 1) * nx + i] = walls.bottom ? un[(ny - 2) * nx + i] : 0;
      }
      for (let j = 0; j < ny; j++) {
        un[j * nx] = walls.left ? un[j * nx + 1] : 0;
        un[j * nx + nx - 1] = walls.right ? un[j * nx + nx - 2] : 0;
      }
      const tmp = up; up = u; u = un; un = tmp;
      t++;
      if (drive) drive(t);
      if (energy) for (let k = 0; k < N; k++) energy[k] += (u[k] * u[k] - energy[k]) * 0.01;
    }

    // 平面波（の帯）を出す線。進む向き angle（ラジアン、i が右・j が下）に垂直な線の上に、ガウス型の重みで並べる
    function lineSource({ x, y, angle, length, sigma }) {
      const px = -Math.sin(angle), py = Math.cos(angle);
      const cells = [];
      const seen = new Map();
      for (let s = -length / 2; s <= length / 2; s += 0.5) {
        const i = Math.round(x + px * s), j = Math.round(y + py * s);
        if (i < 1 || j < 1 || i >= nx - 1 || j >= ny - 1) continue;
        const k = j * nx + i;
        if (seen.has(k)) continue;
        seen.set(k, true);
        cells.push([k, Math.exp(-((s / sigma) ** 2)) * 0.5]);
      }
      return { add(a) { for (const [k, w] of cells) u[k] += a * w; }, cells };
    }
    // 点の波源（小さな円の中に足す）
    function pointSource({ x, y, r = 1.5 }) {
      const cells = [];
      for (let j = Math.floor(y - r); j <= Math.ceil(y + r); j++) for (let i = Math.floor(x - r); i <= Math.ceil(x + r); i++) {
        if (i < 1 || j < 1 || i >= nx - 1 || j >= ny - 1) continue;
        const d = Math.hypot(i - x, j - y);
        if (d <= r) cells.push([j * nx + i, 1 - d / (r + 1)]);
      }
      return { add(a) { for (const [k, w] of cells) u[k] += a * w; }, cells };
    }

    const off = document.createElement('canvas');
    off.width = nx; off.height = ny;
    const octx = off.getContext('2d');
    const img = octx.createImageData(nx, ny);

    /*
     * 波の面をかく。tint は各セルのもとの色（[r, g, b] の Uint8Array、長さ N×3）。
     * mode: 'wave'（山・谷）／'energy'（ゆれの大きさの平均＝聞こえる大きさ・明るさ。energyGain で何倍にするか、energyDb で dB の幅）
     */
    function render(ctx, x, y, w, h, opts = {}) {
      const tint = opts.tint, gain = opts.gain || 1, shade = opts.shade ?? 1, d = img.data;
      const useE = opts.mode === 'energy' && energy;
      const eg = opts.energyGain || 4;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const k = j * nx + i, q = k * 4, b = k * 3;
        let r = tint ? tint[b] : 120, g = tint ? tint[b + 1] : 170, bl = tint ? tint[b + 2] : 230;
        if (solid[k]) { d[q] = 70; d[q + 1] = 76; d[q + 2] = 84; d[q + 3] = 255; continue; }
        if (useE) {
          // energyDb を指定すると、いちばん大きい所から何 dB 下かで色をつける（遠くの弱い音も見える）
          const amp = Math.sqrt(energy[k]) * eg;
          const e = opts.energyDb ? Math.max(0, Math.min(1, 1 + (20 * Math.log10(amp + 1e-9)) / opts.energyDb)) : Math.min(1, amp);
          // 弱い：もとの色 → 強い：黄色〜赤
          // 弱い：暗い紺 → 赤 → 黄 → 強い：白っぽい黄
          r = 20 + 235 * Math.min(1, e * 1.6); g = 24 + 216 * Math.max(0, e * 1.4 - 0.4); bl = 60 * (1 - e) + 150 * Math.max(0, e - 0.75) * 4;
        } else {
          const v = Math.max(-1, Math.min(1, u[k] * gain));
          // 面の傾きで光の当たり方を変えて、水面のように見せる
          const sl = i > 0 && i < nx - 1 && j > 0 && j < ny - 1 ? (u[k - 1] - u[k + 1] + u[k - nx] - u[k + nx]) * gain * 6 * shade : 0;
          const m = 1 + 0.5 * v;
          r = r * m + 70 * v + 40 * sl; g = g * m + 70 * v + 40 * sl; bl = bl * m + 50 * v + 40 * sl;
        }
        d[q] = r; d[q + 1] = g; d[q + 2] = bl; d[q + 3] = 255;
      }
      octx.putImageData(img, 0, 0);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(off, x, y, w, h);
      ctx.restore();
    }

    return {
      nx, ny,
      get u() { return u; },
      get t() { return t; },
      get energy() { return energy; },
      trackEnergy(on) { energy = on ? (energy || new Float32Array(N)) : null; },
      setSpeed, setSolid, reset, step, lineSource, pointSource, render,
    };
  }

  // 色のついた媒質の地図をつくる（fn(i, j) → [r, g, b]）
  function tintMap(nx, ny, fn) {
    const a = new Uint8Array(nx * ny * 3);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const c = fn(i, j), b = (j * nx + i) * 3; a[b] = c[0]; a[b + 1] = c[1]; a[b + 2] = c[2]; }
    return a;
  }

  window.Wave2D = { create, tintMap };
})();
