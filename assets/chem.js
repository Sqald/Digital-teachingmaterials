'use strict';

/*
 * 化学の教材で共通に使うデータと計算（式量の計算機・濃度・元素分析・反応式の係数など）
 *
 *   Chem.parse('CuSO4・5H2O')   // { atoms: { Cu: 1, S: 1, O: 9, H: 10 }, error: null }
 *   Chem.mass('H2O')             // 18（教科書の概数の原子量）
 *   Chem.mass('H2O', 'precise')  // 18.015
 *   Chem.html('CuSO4・5H2O')     // 下つき文字にした HTML
 *
 * 原子量は、化学基礎の教科書・問題でふつう使う概数（H＝1.0、C＝12、O＝16、Cl＝35.5、Cu＝63.5 など）と、
 * IUPAC の値をもとにした詳しい値（4〜5 けた）の2通り。
 */
(function () {
  // [記号, 名前, 概数, 詳しい値]
  const TABLE = [
    ['H', '水素', 1.0, 1.008], ['He', 'ヘリウム', 4.0, 4.003], ['Li', 'リチウム', 6.9, 6.94], ['Be', 'ベリリウム', 9.0, 9.012],
    ['B', 'ホウ素', 10.8, 10.81], ['C', '炭素', 12, 12.01], ['N', '窒素', 14, 14.01], ['O', '酸素', 16, 16.00],
    ['F', 'フッ素', 19, 19.00], ['Ne', 'ネオン', 20, 20.18], ['Na', 'ナトリウム', 23, 22.99], ['Mg', 'マグネシウム', 24, 24.31],
    ['Al', 'アルミニウム', 27, 26.98], ['Si', 'ケイ素', 28, 28.09], ['P', 'リン', 31, 30.97], ['S', '硫黄', 32, 32.07],
    ['Cl', '塩素', 35.5, 35.45], ['Ar', 'アルゴン', 40, 39.95], ['K', 'カリウム', 39, 39.10], ['Ca', 'カルシウム', 40, 40.08],
    ['Cr', 'クロム', 52, 52.00], ['Mn', 'マンガン', 55, 54.94], ['Fe', '鉄', 56, 55.85], ['Co', 'コバルト', 59, 58.93],
    ['Ni', 'ニッケル', 59, 58.69], ['Cu', '銅', 63.5, 63.55], ['Zn', '亜鉛', 65.4, 65.38], ['Br', '臭素', 80, 79.90],
    ['Kr', 'クリプトン', 84, 83.80], ['Sr', 'ストロンチウム', 88, 87.62], ['Ag', '銀', 108, 107.9], ['Sn', 'スズ', 119, 118.7],
    ['I', 'ヨウ素', 127, 126.9], ['Xe', 'キセノン', 131, 131.3], ['Ba', 'バリウム', 137, 137.3], ['Pt', '白金', 195, 195.1],
    ['Au', '金', 197, 197.0], ['Hg', '水銀', 201, 200.6], ['Pb', '鉛', 207, 207.2], ['U', 'ウラン', 238, 238.0],
  ];
  const ELEMENTS = {};
  for (const [sym, name, round, precise] of TABLE) ELEMENTS[sym] = { sym, name, round, precise };
  const NA = 6.02e23; // アボガドロ定数（教科書の概数）
  const VM = 22.4; // 標準状態（0℃、1.013×10⁵ Pa）の気体 1 mol の体積〔L〕

  function normalize(src) {
    return String(src || '')
      .replace(/[₀-₉]/g, (c) => String(c.charCodeAt(0) - 0x2080))
      .normalize('NFKC')
      .replace(/[・·•∙]/g, '.')
      .replace(/\s+/g, '')
      .replace(/\^?\d*[+-]$/, ''); // イオンの電荷（SO4^2- など）は無視
  }

  // 化学式を原子の数に分ける。かっこ（入れ子も）・水和水（・5H2O）に対応
  function parse(src) {
    const s = normalize(src);
    if (!s) return { atoms: {}, error: '化学式を入れてください' };
    let i = 0;
    const num = () => {
      const m = /^\d+/.exec(s.slice(i));
      if (!m) return 1;
      i += m[0].length;
      return Number(m[0]);
    };
    const addTo = (a, b, k) => { for (const [e, n] of Object.entries(b)) a[e] = (a[e] || 0) + n * k; };
    function group(close) {
      const atoms = {};
      while (i < s.length) {
        const c = s[i];
        if (c === '(' || c === '[') {
          i++;
          const inner = group(c === '(' ? ')' : ']');
          addTo(atoms, inner, num());
        } else if (c === ')' || c === ']') {
          if (c !== close) throw new Error('かっこの組み合わせが合いません');
          i++;
          return atoms;
        } else if (c === '.') {
          if (close) throw new Error('かっこの中に「・」があります');
          i++;
          const k = num();
          const rest = group(null);
          addTo(atoms, rest, k);
          return atoms;
        } else if (/[A-Z]/.test(c)) {
          let sym = c;
          i++;
          if (i < s.length && /[a-z]/.test(s[i])) { sym += s[i]; i++; }
          if (!ELEMENTS[sym]) {
            if (sym.length === 2 && ELEMENTS[sym[0]]) throw new Error(`「${sym}」という元素はありません（${sym[0]} と ${sym[1].toUpperCase()} なら大文字で）`);
            throw new Error(`「${sym}」という元素はこの表にありません`);
          }
          atoms[sym] = (atoms[sym] || 0) + num();
        } else if (/[a-z]/.test(c)) {
          throw new Error(`元素記号の1文字目は大文字です（「${c}」）`);
        } else {
          throw new Error(`読めない文字：「${c}」`);
        }
      }
      if (close) throw new Error('かっこが閉じていません');
      return atoms;
    }
    try {
      const atoms = group(null);
      if (!Object.keys(atoms).length) return { atoms, error: '元素がありません' };
      return { atoms, error: null };
    } catch (e) {
      return { atoms: {}, error: e.message };
    }
  }

  function mass(src, mode = 'round') {
    const { atoms, error } = typeof src === 'string' ? parse(src) : { atoms: src, error: null };
    if (error) return NaN;
    let m = 0;
    for (const [e, n] of Object.entries(atoms)) m += ELEMENTS[e][mode] * n;
    return Math.round(m * 1000) / 1000;
  }

  // 下つき文字の HTML（係数・水和水の数はそのまま）
  function html(src) {
    const s = String(src || '').normalize('NFKC').replace(/[・·•∙.]/g, '・').replace(/\s+/g, '');
    return s.replace(/([A-Za-z)\]])(\d+)/g, '$1<sub>$2</sub>');
  }

  window.Chem = { ELEMENTS, TABLE, NA, VM, parse, mass, html, normalize };
})();
