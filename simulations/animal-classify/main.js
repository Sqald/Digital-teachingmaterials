'use strict';

/*
 * 動物の分類（中1 理2-(1) 生物の観察と分類の仕方）
 * 背骨があるか・呼吸のしかた・子のうまれ方・体の表面で、セキツイ動物を魚類・両生類・は虫類・鳥類・哺乳類に分ける。
 * 背骨がない動物は、外骨格と節のある節足動物（昆虫類・甲殻類など）、外とう膜のある軟体動物などに分ける。
 */

const TREE = {
  id: 'bone', q: '背骨がある？',
  yes: { id: 'gill', q: '一生えらで呼吸する？',
    yes: { group: '魚類' },
    no: { id: 'larva', q: '子はえら、親は肺と皮ふで呼吸する？',
      yes: { group: '両生類' },
      no: { id: 'vivi', q: '子は親と似たすがたでうまれる（胎生）？',
        yes: { group: '哺乳類' },
        no: { id: 'feather', q: '体の表面が羽毛でおおわれている？', yes: { group: '鳥類' }, no: { group: 'は虫類' } } } } },
  no: { id: 'exo', q: '体が外骨格でおおわれ、節がある？',
    yes: { id: 'legs', q: 'あしが6本で、体が頭・胸・腹に分かれる？', yes: { group: '昆虫類' }, no: { group: '甲殻類など（節足動物）' } },
    no: { id: 'mantle', q: '内臓が外とう膜でおおわれている？', yes: { group: '軟体動物' }, no: { group: 'その他の無セキツイ動物' } } },
};
const V = (g) => ({ fish: { bone: true, gill: true }, amph: { bone: true, gill: false, larva: true }, mam: { bone: true, gill: false, larva: false, vivi: true }, bird: { bone: true, gill: false, larva: false, vivi: false, feather: true }, rep: { bone: true, gill: false, larva: false, vivi: false, feather: false } }[g]);
const F = (b, br, birth, skin, t) => [['背骨', b], ['呼吸', br], ['うまれ方', birth], ['体の表面', skin], ['体温', t]];
const ITEMS = [
  { name: 'フナ', icon: '🐟', ans: V('fish'), feat: F('ある', 'えら', '卵（水中・殻なし）', 'うろこ', '変温') },
  { name: 'サメ', icon: '🦈', ans: V('fish'), feat: F('ある', 'えら', '卵または子（種類による）', 'うろこ（さめはだ）', '変温') },
  { name: 'カエル', icon: '🐸', ans: V('amph'), feat: F('ある', '子はえら、親は肺と皮ふ', '卵（水中・殻なし）', 'しめった皮ふ', '変温') },
  { name: 'イモリ', icon: '🦎', ans: V('amph'), feat: F('ある', '子はえら、親は肺と皮ふ', '卵（水中・殻なし）', 'しめった皮ふ', '変温') },
  { name: 'トカゲ', icon: '🦎', ans: V('rep'), feat: F('ある', '肺', '卵（陸上・殻あり）', 'うろこ', '変温') },
  { name: 'カメ', icon: '🐢', ans: V('rep'), feat: F('ある', '肺', '卵（陸上・殻あり）', 'うろこ・こうら', '変温') },
  { name: 'ヘビ', icon: '🐍', ans: V('rep'), feat: F('ある', '肺', '卵（陸上・殻あり）', 'うろこ', '変温') },
  { name: 'ハト', icon: '🕊️', ans: V('bird'), feat: F('ある', '肺', '卵（陸上・かたい殻）', '羽毛', '恒温') },
  { name: 'ペンギン', icon: '🐧', ans: V('bird'), feat: F('ある', '肺', '卵（かたい殻）', '羽毛', '恒温') },
  { name: 'イヌ', icon: '🐕', ans: V('mam'), feat: F('ある', '肺', '胎生（乳で育てる）', '毛', '恒温') },
  { name: 'クジラ', icon: '🐋', ans: V('mam'), feat: F('ある', '肺（海にすむが肺呼吸）', '胎生（乳で育てる）', 'ほとんど毛がない', '恒温') },
  { name: 'コウモリ', icon: '🦇', ans: V('mam'), feat: F('ある', '肺', '胎生（乳で育てる）', '毛', '恒温') },
  { name: 'カブトムシ', icon: '🪲', ans: { bone: false, exo: true, legs: true }, feat: [['背骨', 'ない'], ['体', '外骨格・節がある'], ['あし', '6本'], ['体の区分', '頭・胸・腹'], ['呼吸', '気門']] },
  { name: 'チョウ', icon: '🦋', ans: { bone: false, exo: true, legs: true }, feat: [['背骨', 'ない'], ['体', '外骨格・節がある'], ['あし', '6本'], ['体の区分', '頭・胸・腹'], ['呼吸', '気門']] },
  { name: 'エビ', icon: '🦐', ans: { bone: false, exo: true, legs: false }, feat: [['背骨', 'ない'], ['体', '外骨格・節がある'], ['あし', '10本'], ['体の区分', '頭胸部・腹部'], ['呼吸', 'えら']] },
  { name: 'クモ', icon: '🕷️', ans: { bone: false, exo: true, legs: false }, feat: [['背骨', 'ない'], ['体', '外骨格・節がある'], ['あし', '8本'], ['体の区分', '頭胸部・腹部'], ['呼吸', '書肺など']] },
  { name: 'イカ', icon: '🦑', ans: { bone: false, exo: false, mantle: true }, feat: [['背骨', 'ない'], ['体', '節がない'], ['外とう膜', 'ある'], ['あし', 'うで10本'], ['呼吸', 'えら']] },
  { name: 'アサリ', icon: '🐚', ans: { bone: false, exo: false, mantle: true }, feat: [['背骨', 'ない'], ['体', '節がない（貝殻）'], ['外とう膜', 'ある'], ['あし', 'おの形'], ['呼吸', 'えら']] },
  { name: 'ミミズ', icon: '🪱', ans: { bone: false, exo: false, mantle: false }, feat: [['背骨', 'ない'], ['体', '外骨格がない'], ['外とう膜', 'ない'], ['あし', 'ない'], ['呼吸', '皮ふ']] },
];
const app = window.Classify.app({ tree: TREE, items: ITEMS, id: 'animal-classify' });
window.Steps.init('animal-classify', (v, info) => app.apply(v, info.entered));
