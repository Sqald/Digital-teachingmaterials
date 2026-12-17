// 授業スライドのテンプレート（しくみは assets/deck.js）。
//
// {{…}} に教材のデータが入る。each: 'tool' は教材ごと、each: 'step' はステップごとにくり返す。
// when は、その差しこみが空ならスライドを出さない（'!' を付けると逆）。
// 差しこみ口の名前は deck.js の contexts() と KEYS にある。
window.DECK_TEMPLATES = (() => {
  const S = (layout, data, more) => ({ layout, data, ...more });
  const COVER = S('title', { sub: '{{教科}}', title: '{{題名}}', body: '', pic: '{{図}}' }, {
    notes: 'ねらい（先生用）\n{{ねらい}}',
  });
  const QUESTION = S('question', { title: '{{問いの見出し}}', body: '{{問い}}', foot: 'まず自分で考えて、それからとなりの人と話そう。' }, {
    when: '問い', notes: 'すぐに答えを言わず、予想を 2〜3 人に聞いてから先へ進む。',
  });
  const FLOW = S('list', { title: '今日の流れ', body: '{{流れ}}' });
  const SECTION = S('section', { sub: '{{教材の番号}}', title: '{{教材名}}', body: '{{説明}}', pic: '{{図}}' }, {
    each: 'tool', when: '複数', notes: 'ねらい：{{ねらい}}\n工夫：\n{{工夫}}',
  });
  const STEP_NOTES = 'ステップ {{番号}}／{{ステップの数}}\nつまずきやすいところ：{{つまずき}}\n気をつけること：{{注意}}';
  const STEP = S('tool', { title: '{{ステップ名}}', body: '{{発問}}', tool: '{{教材}}' }, { each: 'step', notes: STEP_NOTES });
  const SUMMARY = S('list', { title: 'まとめ', body: '{{まとめ}}' }, {
    when: 'まとめ', notes: '色のついた所は、次へ進むと 1 つずつ開く。先に生徒に聞いてから開く。',
  });
  const OWN_SUMMARY = S('write', { title: 'わかったこと', body: '「{{題名}}」でわかったことを、自分のことばで書こう。' }, {
    when: '!まとめ', notes: 'ねらい（まとめのことばの手がかり）\n{{ねらい}}',
  });
  const REFLECT = S('list', { title: 'ふりかえり', body: '予想とくらべて、どうだった？\nいちばん「なるほど」と思ったことは？\nまだ気になること、もっと調べたいことは？' });

  return [
    { id: 'standard', name: 'じっくり 1 時間', about: '問い → 教材を動かす → まとめ → ふりかえり。発問と教材が同じ画面に出る。', theme: 'paper',
      slides: [COVER, QUESTION, FLOW, SECTION, STEP, SUMMARY, OWN_SUMMARY, REFLECT] },
    { id: 'predict', name: '予想してから確かめる', about: 'ステップごとに、発問だけの 1 枚で考えさせてから、教材の 1 枚で確かめる。', theme: 'paper',
      slides: [COVER, QUESTION, SECTION,
        S('question', { title: '{{ステップ名}}', body: '{{発問}}', foot: '予想をノートに書こう。理由も。' }, { each: 'step', notes: STEP_NOTES }),
        S('tool', { title: '確かめよう', body: '{{発問}}', tool: '{{教材}}' }, { each: 'step', notes: '予想とちがった人に、どこがちがったかを聞く。' }),
        SUMMARY, OWN_SUMMARY, REFLECT] },
    { id: 'short', name: '短い導入（10 分）', about: '表紙と、教材を動かすスライドだけ。授業のはじめや、すきま時間に。', theme: 'white',
      slides: [COVER, STEP] },
    { id: 'side', name: '発問を横に出す', about: '左に大きな発問、右に教材。たてに長い教材や、発問が長いときに。', theme: 'white',
      slides: [COVER, QUESTION, SECTION,
        S('toolside', { title: '{{ステップ名}}', body: '{{発問}}', tool: '{{教材}}' }, { each: 'step', notes: STEP_NOTES }),
        SUMMARY, OWN_SUMMARY] },
    { id: 'worksheet', name: 'ワークシート（印刷用）', about: 'ステップごとに、発問と書きこむ線を出す。印刷して配る。', theme: 'white',
      slides: [
        S('write', { title: '{{題名}}', body: '{{問い}}\n自分の予想を書こう。' }),
        S('write', { title: '{{ステップ名}}', body: '{{発問}}' }, { each: 'step' }),
        S('write', { title: 'わかったこと', body: '「{{題名}}」でわかったことを、自分のことばで書こう。' })] },
    { id: 'study', name: '生徒が進める（端末用）', about: '生徒が自分の端末で、自分のペースで進む。教材を大きく出す。', theme: 'leaf',
      slides: [COVER, SECTION,
        S('tool', { title: '{{番号}}. {{ステップ名}}', body: '{{発問}}', tool: '{{教材}}' }, { each: 'step' }),
        SUMMARY,
        S('big', { body: 'おつかれさま！\nわかったことをノートに書こう' })] },
  ];
})();
