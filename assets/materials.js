// 授業モード（先生ページ・生徒ページ）で選べる教材の一覧。
// 新しい教材を作ったら、ここにも1行追加する。
//
// options：「授業の流れ」でステップごとに変えられる設定（assets/steps.js が読む）。
//   { key, label, type: 'select' | 'bool' | 'number', default, choices: [[値, 表示], ...], unit, help }
//   教材のページでは Steps.init('<id>', (values, info) => { ... }) で受け取って反映する。
// samples：流れの作り方の例（先生用「授業の流れ」ページで読み込める）。
(function () {
  // 容器の形（assets/water-engine.js の SHAPES と同じ id）
  const SHAPE_CHOICES = [
    ['box', '直方体'],
    ['stairs', '階段型'],
    ['wall', '衝立が1枚'],
    ['walls2', '衝立が2枚'],
    ['valley', 'まん中がくぼんだ形'],
    ['bottle', '上がせまい形'],
    ['lshape', 'L字型'],
    ['lshape-flip', 'L字型（上下逆）'],
  ];
  const GRAPH_CHOICES = [
    ['show', '見せる'],
    ['blank', '線を隠す（目もりだけ）'],
    ['hide', 'グラフごと隠す'],
  ];
  const SPEED_CHOICES = [
    ['', '自由に変えられる'],
    ['0.5', '×½ に固定'],
    ['1', '×1 に固定'],
    ['2', '×2 に固定'],
    ['4', '×4 に固定'],
  ];

  window.MATERIALS = [
    {
      id: 'water-tank',
      title: '水そうに水を入れると？',
      path: '/simulations/water-tank/',
      tag: '関数・グラフ',
      options: [
        { key: 'shape', label: '容器の形', type: 'select', default: '',
          choices: [['', 'そのまま'], ...SHAPE_CHOICES],
          help: 'このステップに入ったときに、この形に切りかえます' },
        { key: 'shapeLock', label: '形を選べないようにする', type: 'bool', default: false },
        { key: 'reset', label: 'ステップのはじめに水を空にする', type: 'bool', default: false },
        { key: 'stopHeight', label: '水面がこの高さになったら止める', type: 'number', default: null, unit: 'cm',
          help: '空らんなら止めません。止めたあとは、次のステップまで注げません' },
        { key: 'speed', label: '速さ', type: 'select', default: '', choices: SPEED_CHOICES },
        { key: 'graph', label: 'グラフ', type: 'select', default: 'show', choices: GRAPH_CHOICES },
        { key: 'readouts', label: '数値（時間・水の量・高さ）を見せる', type: 'bool', default: true },
        { key: 'predict', label: '予想のかきこみ', type: 'select', default: 'on',
          choices: [['on', '使える'], ['start', '予想をかく状態で始める'], ['off', '使えない']] },
      ],
      samples: [
        {
          title: 'L字型：水面の上がり方からグラフを考える',
          steps: [
            { title: '水を入れてみよう', message: '水面の上がり方をよく見てみよう。',
              values: { shape: 'lshape', shapeLock: true, reset: true, stopHeight: 4, graph: 'hide', readouts: false, predict: 'off' } },
            { title: 'グラフを予想しよう', message: 'ここまではゆっくり水面が上がって、その後は速くなるね。じゃあグラフはどうなる？　かいて予想しよう！',
              values: { shape: 'lshape', shapeLock: true, stopHeight: 4, graph: 'blank', readouts: false, predict: 'start' } },
            { title: '確かめよう', message: '続きを注いで、予想とくらべてみよう。',
              values: { shape: 'lshape', shapeLock: true, graph: 'show', readouts: true, predict: 'on' } },
            { title: 'ほかの形でも', message: 'ほかの形でも、グラフを予想してから確かめてみよう。',
              values: { reset: true, graph: 'show', readouts: true, predict: 'on' } },
          ],
        },
      ],
    },
    {
      id: 'water-volume',
      title: '水の量と水面の高さ',
      path: '/simulations/water-volume/',
      tag: '関数・グラフ',
      options: [
        { key: 'shapeA', label: '容器Aの形', type: 'select', default: '', choices: [['', 'そのまま'], ...SHAPE_CHOICES] },
        { key: 'shapeB', label: '容器Bの形', type: 'select', default: '', choices: [['', 'そのまま'], ...SHAPE_CHOICES] },
        { key: 'shapeLock', label: '形を選べないようにする', type: 'bool', default: false },
        { key: 'rateLock', label: '毎秒の量を変えられないようにする', type: 'bool', default: false },
        { key: 'reset', label: 'ステップのはじめに水を空にする', type: 'bool', default: false },
        { key: 'speed', label: '速さ', type: 'select', default: '', choices: SPEED_CHOICES },
        { key: 'volGraph', label: '「水の量」のグラフ', type: 'select', default: 'show', choices: GRAPH_CHOICES },
        { key: 'heightGraph', label: '「水面の高さ」のグラフ', type: 'select', default: 'show', choices: GRAPH_CHOICES },
        { key: 'readouts', label: '数値（水の量・高さ）を見せる', type: 'bool', default: true },
      ],
      samples: [
        {
          title: '量のグラフと高さのグラフをくらべる',
          steps: [
            { title: '高さのグラフ', message: 'AとBに同時に水を入れるよ。水面の高さはどうなるかな？',
              values: { shapeA: 'box', shapeB: 'bottle', shapeLock: true, reset: true, volGraph: 'hide', heightGraph: 'show' } },
            { title: '量のグラフを予想', message: 'では、入った水の量のグラフはどうなると思う？',
              values: { shapeA: 'box', shapeB: 'bottle', shapeLock: true, reset: true, volGraph: 'blank', heightGraph: 'show' } },
            { title: '確かめよう', message: '水の量のグラフを見てみよう。形がちがうのに、どうして同じになるのかな？',
              values: { shapeA: 'box', shapeB: 'bottle', shapeLock: true, volGraph: 'show', heightGraph: 'show' } },
          ],
        },
      ],
    },
  ];
})();
