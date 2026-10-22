'use strict';

/*
 * データの活用・確率の教材で共通に使う計算とデータ
 *
 *   Stats.mean(values) / Stats.median(values) / Stats.quartiles(values)
 *   Stats.classes(values, width, start)   // 度数分布表の階級ごとの度数
 *   Stats.dataset('handball1')            // 例のデータ（毎回同じ値になる）
 *
 * 四分位数は中学校の教科書のやり方：データを小さい順に並べて前半・後半に分け
 * （個数が奇数のときは中央値を除く）、それぞれの中央値を第1・第3四分位数とする。
 */
(function () {
  // 種（seed）を決めると毎回同じ並びになる乱数
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // 正規分布にしたがう乱数（ボックス＝ミュラー法）
  function normal(rand, mean, sd) {
    const u = 1 - rand();
    const v = rand();
    return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  const sorted = (values) => [...values].sort((a, b) => a - b);
  const sum = (values) => values.reduce((s, v) => s + v, 0);
  const mean = (values) => (values.length ? sum(values) / values.length : NaN);

  function medianOfSorted(s) {
    const n = s.length;
    if (!n) return NaN;
    return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
  }
  const median = (values) => medianOfSorted(sorted(values));

  function quartiles(values) {
    const s = sorted(values);
    const n = s.length;
    const half = Math.floor(n / 2);
    const lower = s.slice(0, half);
    const upper = s.slice(n - half);
    return {
      min: s[0],
      q1: medianOfSorted(lower),
      q2: medianOfSorted(s),
      q3: medianOfSorted(upper),
      max: s[n - 1],
      lower,
      upper,
      sorted: s,
    };
  }

  // 階級ごとの度数。[start, start+width), [start+width, ...) …（以上〜未満）
  function classes(values, width, start) {
    const s = sorted(values);
    const lo = start ?? Math.floor(s[0] / width) * width;
    const out = [];
    for (let from = lo; from <= s[s.length - 1] + 1e-9; from += width) {
      const to = from + width;
      const count = s.filter((v) => v >= from - 1e-9 && v < to - 1e-9).length;
      out.push({ from: round(from), to: round(to), mid: round(from + width / 2), count });
    }
    let cum = 0;
    for (const c of out) {
      cum += c.count;
      c.cum = cum;
      c.rel = c.count / s.length;
    }
    return out;
  }

  // 最頻値（度数分布表から：度数がいちばん多い階級の階級値。同じ度数が並ぶときは全部）
  function modeOfClasses(cls) {
    const max = Math.max(...cls.map((c) => c.count));
    return cls.filter((c) => c.count === max).map((c) => c.mid);
  }

  // 度数分布表から求める平均値（階級値×度数の合計 ÷ 度数の合計）
  function meanOfClasses(cls) {
    const n = sum(cls.map((c) => c.count));
    return sum(cls.map((c) => c.mid * c.count)) / n;
  }

  function round(v, d = 6) {
    return Math.round(v * 10 ** d) / 10 ** d;
  }

  // 例のデータ。gen は乱数から値の配列を作る
  const DATASETS = {
    handball1: {
      title: 'ハンドボール投げ（1年1組）', short: '1組', unit: 'm', digits: 0, n: 32,
      widths: [2, 3, 4, 5, 6], width: 5, seed: 11,
      gen: (r) => normal(r, 18, 5.2),
      clamp: [6, 34],
    },
    handball2: {
      title: 'ハンドボール投げ（1年2組）', short: '2組', unit: 'm', digits: 0, n: 31,
      widths: [2, 3, 4, 5, 6], width: 5, seed: 23,
      gen: (r) => normal(r, 20, 3.6),
      clamp: [8, 32],
    },
    run50: {
      title: '50m走の記録', short: '50m走', unit: '秒', digits: 1, n: 35,
      widths: [0.2, 0.3, 0.5, 1], width: 0.5, seed: 5,
      gen: (r) => normal(r, 8.4, 0.65),
      clamp: [6.8, 10.6],
    },
    commute: {
      title: '通学にかかる時間', short: '通学時間', unit: '分', digits: 0, n: 33,
      widths: [3, 5, 10], width: 5, seed: 7,
      gen: (r) => 4 + Math.exp(normal(r, 2.4, 0.55)),
      clamp: [3, 48],
    },
    test: {
      title: '数学の小テスト（20点満点）', short: '小テスト', unit: '点', digits: 0, n: 34,
      widths: [2, 4, 5], width: 2, seed: 31,
      // 2つの山がある分布（よくできた人とつまずいた人）
      gen: (r) => (r() < 0.45 ? normal(r, 7, 2) : normal(r, 16, 2)),
      clamp: [1, 20],
    },
  };

  const cache = {};
  function dataset(id) {
    if (cache[id]) return cache[id];
    const d = DATASETS[id];
    if (!d) return null;
    const r = rng(d.seed);
    const f = 10 ** d.digits;
    const values = [];
    for (let i = 0; i < d.n; i++) {
      let v = Math.round(d.gen(r) * f) / f;
      v = Math.min(d.clamp[1], Math.max(d.clamp[0], v));
      values.push(v);
    }
    cache[id] = { id, ...d, values };
    return cache[id];
  }

  // 表示用：小数のけた数をそろえる
  function fmt(v, digits = 1) {
    if (!Number.isFinite(v)) return '−';
    const r = round(v, digits);
    return (Object.is(r, -0) ? 0 : r).toString().replace('-', '−');
  }

  window.Stats = {
    rng, normal, sorted, sum, mean, median, medianOfSorted, quartiles,
    classes, modeOfClasses, meanOfClasses, dataset, DATASETS, fmt, round,
  };
})();
