'use strict';

/*
 * 植物の分類（中1 理2-(1) 生物の観察と分類の仕方）
 * 種子をつくるか・子房があるか・子葉の数・花弁のつき方・根茎葉の区別で、植物をなかまに分ける検索表。
 * 植物を選び、特徴を見ながら はい／いいえ で答えていくと、検索表の上で道がのびて、なかまにたどりつく。
 */

const TREE = {
  id: 'seed', q: '種子をつくる？',
  yes: { id: 'ovary', q: '胚珠が子房の中にある？',
    yes: { id: 'cot', q: '子葉が2枚？',
      yes: { id: 'petal', q: '花弁がくっついている？', yes: { group: '合弁花類' }, no: { group: '離弁花類' } },
      no: { group: '単子葉類' } },
    no: { group: '裸子植物' } },
  no: { id: 'root', q: '根・茎・葉の区別がある？', yes: { group: 'シダ植物' }, no: { group: 'コケ植物' } },
};
const dicot = (petal) => ({ seed: true, ovary: true, cot: true, petal });
const feat = (s, o, c, v, r, p) => [['ふえ方', s], ['胚珠', o], ['子葉', c], ['葉脈', v], ['根', r], ['花弁', p]];
const ITEMS = [
  { name: 'アブラナ', icon: '🌼', ans: dicot(false), feat: feat('種子', '子房の中', '2枚', '網状脈', '主根と側根', '4枚で離れている') },
  { name: 'サクラ', icon: '🌸', ans: dicot(false), feat: feat('種子', '子房の中', '2枚', '網状脈', '主根と側根', '5枚で離れている') },
  { name: 'エンドウ', icon: '🫛', ans: dicot(false), feat: feat('種子', '子房の中', '2枚', '網状脈', '主根と側根', '離れている') },
  { name: 'ツツジ', icon: '🌺', ans: dicot(true), feat: feat('種子', '子房の中', '2枚', '網状脈', '主根と側根', 'もとがくっついている') },
  { name: 'タンポポ', icon: '🌻', ans: dicot(true), feat: feat('種子', '子房の中', '2枚', '網状脈', '主根と側根', 'くっついている') },
  { name: 'アサガオ', icon: '🪻', ans: dicot(true), feat: feat('種子', '子房の中', '2枚', '網状脈', '主根と側根', 'ろうと形にくっついている') },
  { name: 'イネ', icon: '🌾', ans: { seed: true, ovary: true, cot: false }, feat: feat('種子', '子房の中', '1枚', '平行脈', 'ひげ根', 'ない') },
  { name: 'トウモロコシ', icon: '🌽', ans: { seed: true, ovary: true, cot: false }, feat: feat('種子', '子房の中', '1枚', '平行脈', 'ひげ根', 'ない') },
  { name: 'ユリ', icon: '🌷', ans: { seed: true, ovary: true, cot: false }, feat: feat('種子', '子房の中', '1枚', '平行脈', 'ひげ根', '6枚に見える') },
  { name: 'マツ', icon: '🌲', ans: { seed: true, ovary: false }, feat: feat('種子', 'むき出し（子房がない）', '数枚', '—', '主根と側根', 'ない（雌花・雄花）') },
  { name: 'イチョウ', icon: '🍂', ans: { seed: true, ovary: false }, feat: feat('種子', 'むき出し（子房がない）', '2枚', '—', '主根と側根', 'ない') },
  { name: 'イヌワラビ', icon: '🌿', ans: { seed: false, root: true }, feat: feat('胞子', '—', '—', '—', '根・茎・葉の区別がある', 'ない（花をさかせない）') },
  { name: 'スギナ', icon: '🎋', ans: { seed: false, root: true }, feat: feat('胞子（つくし）', '—', '—', '—', '根・茎・葉の区別がある', 'ない') },
  { name: 'スギゴケ', icon: '🟢', ans: { seed: false, root: false }, feat: feat('胞子', '—', '—', '—', '区別がない（仮根で体を固定）', 'ない') },
  { name: 'ゼニゴケ', icon: '🍀', ans: { seed: false, root: false }, feat: feat('胞子', '—', '—', '—', '区別がない（仮根）', 'ない') },
];
const app = window.Classify.app({ tree: TREE, items: ITEMS, id: 'plant-classify' });
window.Steps.init('plant-classify', (v, info) => app.apply(v, info.entered));
