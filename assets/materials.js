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
  const PREDICT_CHOICES = [['on', '使える'], ['start', '予想をかく状態で始める'], ['off', '使えない']];
  const TABLE_CHOICES = [['show', '見せる'], ['hideY', 'y の値を隠す（押すと開く）'], ['hide', '表ごと隠す']];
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
    {
      id: 'proportion',
      title: '比例と反比例',
      path: '/simulations/proportion/',
      tag: '中1 関数',
      options: [
        { key: 'mode', label: '比例・反比例', type: 'select', default: '',
          choices: [['', '生徒が切りかえられる'], ['prop', '比例に固定'], ['inv', '反比例に固定']] },
        { key: 'a', label: '比例定数 a', type: 'number', default: null,
          help: 'このステップに入ったときの a（空らんならそのまま）' },
        { key: 'aLock', label: 'a を変えられないようにする', type: 'bool', default: false },
        { key: 'formula', label: '式と a の値を見せる', type: 'bool', default: true,
          help: '隠すと、表やグラフから式を考えさせられます' },
        { key: 'table', label: '対応表', type: 'select', default: 'show', choices: TABLE_CHOICES },
        { key: 'graph', label: 'グラフ', type: 'select', default: 'show',
          choices: [['show', '見せる'], ['points', '点だけ（線でつながない）'], ['hide', '隠す']] },
        { key: 'predict', label: '予想のかきこみ', type: 'select', default: 'on', choices: PREDICT_CHOICES },
      ],
      samples: [
        {
          title: '比例のグラフをかこう',
          steps: [
            { title: '表をつくろう', message: 'y = 2x の表の、かくれたところの値を求めよう。',
              values: { mode: 'prop', a: 2, aLock: true, table: 'hideY', graph: 'hide', predict: 'off' } },
            { title: 'グラフを予想しよう', message: '表の x と y の組を座標とする点をとると、どんなグラフになるかな？　かいて予想しよう。',
              values: { mode: 'prop', a: 2, aLock: true, table: 'show', graph: 'hide', predict: 'start' } },
            { title: '点をとって確かめよう', message: '「表の点を順にとる」で確かめよう。x の間かくを細かくすると？',
              values: { mode: 'prop', a: 2, aLock: true, table: 'show', graph: 'points' } },
            { title: 'a を変えてみよう', message: 'a の値を変えると、グラフはどう変わるかな？　a が負のときは？',
              values: { mode: 'prop', table: 'show', graph: 'show' } },
          ],
        },
      ],
    },
    {
      id: 'linear',
      title: '一次関数 y = ax + b',
      path: '/simulations/linear/',
      tag: '中2 関数',
      options: [
        { key: 'mode', label: '直線の決め方', type: 'select', default: '',
          choices: [['', '生徒が切りかえられる'], ['slider', 'a・b のスライダーに固定'], ['points', '2点で決めるに固定']] },
        { key: 'a', label: '傾き a', type: 'number', default: null, help: '空らんならそのまま' },
        { key: 'b', label: '切片 b', type: 'number', default: null, help: '空らんならそのまま' },
        { key: 'lock', label: 'a・b を変えられないようにする', type: 'bool', default: false },
        { key: 'formula', label: '式・傾き・切片の値を見せる', type: 'bool', default: true,
          help: '隠すと、グラフや2点から式を求めさせられます' },
        { key: 'triangle', label: '変化の割合の三角形を表示する', type: 'bool', default: true },
        { key: 'showProp', label: '比例 y = ax のグラフを重ねる', type: 'bool', default: false },
        { key: 'table', label: '対応表', type: 'select', default: 'show', choices: TABLE_CHOICES },
        { key: 'predict', label: '予想のかきこみ', type: 'select', default: 'on', choices: PREDICT_CHOICES },
      ],
      samples: [
        {
          title: 'y = ax + b の a と b の意味',
          steps: [
            { title: '比例とくらべよう', message: 'y = 2x + 3 のグラフは、y = 2x のグラフとどんな関係かな？　予想してかこう。',
              values: { mode: 'slider', a: 2, b: 3, lock: true, showProp: true, triangle: false, table: 'hideY', predict: 'start' } },
            { title: 'b を動かそう', message: 'b を変えると、グラフはどう動くかな？',
              values: { mode: 'slider', a: 2, b: 3, showProp: true, triangle: false, table: 'show' } },
            { title: '傾きと変化の割合', message: 'a を変えてみよう。x が 1 増えると、y はいくつ増えるかな？',
              values: { mode: 'slider', triangle: true, table: 'show' } },
            { title: 'グラフから式を求めよう', message: '2点 A・B を通る直線の式を求めよう。',
              values: { mode: 'points', formula: false, triangle: true, table: 'hide', predict: 'off' } },
          ],
        },
      ],
    },
    {
      id: 'quadratic-ax2',
      title: '関数 y = ax²',
      path: '/simulations/quadratic-ax2/',
      tag: '中3 関数',
      options: [
        { key: 'a', label: '比例定数 a', type: 'number', default: null, help: '空らんならそのまま' },
        { key: 'aLock', label: 'a を変えられないようにする', type: 'bool', default: false },
        { key: 'formula', label: '式・座標・変化の割合の値を見せる', type: 'bool', default: true },
        { key: 'graph', label: 'グラフ', type: 'select', default: 'show',
          choices: [['show', '見せる（生徒が消せる）'], ['hide', '隠す']] },
        { key: 'table', label: '対応表', type: 'select', default: 'show', choices: TABLE_CHOICES },
        { key: 'secant', label: '変化の割合（2点を結ぶ直線）を表示する', type: 'bool', default: true },
        { key: 'compareLinear', label: '一次関数 y = 2x と重ねてくらべる', type: 'bool', default: false },
        { key: 'predict', label: '予想のかきこみ', type: 'select', default: 'on', choices: PREDICT_CHOICES },
      ],
      samples: [
        {
          title: 'y = x² のグラフと変化の割合',
          steps: [
            { title: '表からグラフを予想', message: 'y = x² の表をもとに、グラフがどんな形になるか予想してかこう。',
              values: { a: 1, aLock: true, graph: 'hide', table: 'show', secant: false, predict: 'start' } },
            { title: 'グラフを確かめよう', message: 'なめらかな曲線（放物線）になったね。予想とくらべよう。',
              values: { a: 1, aLock: true, graph: 'show', table: 'show', secant: false } },
            { title: 'a を変えよう', message: 'a の値を変えると、グラフの形はどう変わるかな？',
              values: { graph: 'show', table: 'show', secant: false } },
            { title: '変化の割合は一定？', message: 'y = 2x と y = x² の変化の割合をくらべよう。P・Q を動かすと？',
              values: { a: 1, aLock: true, graph: 'show', secant: true, compareLinear: true, table: 'show' } },
          ],
        },
      ],
    },
  ];
})();
