# Digital Teaching Materials

授業で使う数学・理科のWebシミュレーション集です。ビルド不要の静的サイト（HTML / CSS / JavaScript のみ）。

## 構成

```
index.html                 トップページ（教材の一覧）
assets/base.css            全ページ共通のスタイル
assets/materials.js        授業モードで選べる教材の一覧と、ステップごとに変えられる設定（options）
assets/steps.js            授業の流れ（ステップ）のしくみ（全教材で共通）
assets/plot.js             座標平面・関数のグラフ・点のドラッグ・予想の手がき・「押すと開く」答え・スライダーの無段階化（ほぼ全教材で共通）
assets/sim.css             新しい教材の共通レイアウト（スライダー・式・対応表・隠すおおいなど）
assets/stats.js            データの活用・確率で共通の計算（平均・中央値・四分位数・度数分布）と例のデータ
assets/optics.js           光の教材で共通の計算と描画（反射・屈折・プリズムの光線・角度の弧・鏡）
assets/expr.js             式を読みとって計算する（関数グラフ電卓など。eval は使わない）
assets/chem.js             化学で共通の原子量の表・化学式の読みとり・式量
assets/solid3d.js          立体をかく（ドラッグで回す・見えない辺は点線）
assets/classify.js         検索表で分類する（はい／いいえの図とページ全体）
assets/geom.js             図形の教材で共通の計算と描画（交点・外心などの点・角のしるし・頂点の名前・等しい辺のしるし）
assets/wave2d.js           波が面として広がるようすを計算してかく（波の方程式・場所ごとの速さ・屈折・全反射・音の伝わり方）
assets/color.js            光の波長の色と、スペクトルから見える色を計算する
assets/circuit.js          回路図をかく（導線・抵抗・電池・計器・電流の点の流れ・電流の矢印）
assets/dncl.js             共通テスト用プログラム表記のインタプリタ（1 行ずつ実行・変数と関数の呼び出しが読める。教材ごとに命令を足せる）
assets/infokit.js          情報の教材で共通の部品（種つき乱数・グラフ・再生ループ・大きな数の読み方）
assets/info.css            情報の教材で共通の見た目（プログラムの表示・データの表・結果の数字）
assets/netkit.js           ネットワークの教材で共通の計算（IPv4 アドレスとサブネット・図の箱と矢印）
assets/netlab.js           「インターネットをつくろう」の計算（道さがし・ネットワーク作り・番号くばり。画面とサーバの両方が import する）
assets/netlab-view.js      「インターネットをつくろう」のつながりの図（SVG。生徒用と先生用で共通）
assets/cryptokit.js        暗号の教材で共通の計算（AES-128 の暗号化と復号、SHA-256）
assets/deck.js             授業スライドのしくみ（テンプレートへの差しこみ・1 枚の描画・スライドの中で教材を動かす・IndexedDB への保存）
assets/deck.css            授業スライド 1 枚の見た目
assets/deck-templates.js   授業スライドのテンプレート（{{題名}} などの差しこみ口をもつスライドの並び）
assets/deck-units.js       単元のスライド（いくつかの教材の組み合わせ・今日の問い・まとめ）
slides/                    授業スライドの一覧（教材をえらんで作る）。slides/show/ は発表・発表者の画面・印刷、slides/edit/ は編集
assets/notes.js            先生向け：教材ごとの「ねらい」と「工夫」（教材ページの下の折りたたみと teacher/notes/ に出る）
assets/catalog.js          トップページの検索と絞り込み（教科・学年・分野。カードの札と見出しから自動で読みとる。条件は URL に残る）。読みとりの関数は先生パネルの教材の検索でも使う
assets/favs.js             お気に入り（★）。トップページ・教材ページ・先生パネルで共通。保存は端末のブラウザの中だけ（localStorage と Cookie）でサーバには送らない。引き継ぎコード（fav1.…）・引き継ぎリンク（#fav=…）でほかの端末へ移せる
docs/ROADMAP.md            教材づくりの計画（フェーズ1：約110個、フェーズ2：約400個、フェーズ3：高校の情報 90 個、フェーズ4：情報の発展 90 個、フェーズ5：通信・身近な情報技術・遊んで学ぶ 90 個、フェーズ6：理科・数学の身近な科学 30 個、フェーズ7：情報（発展）300 個）と進捗ログ
class/                     生徒用：授業コードで参加するページ
teacher/                   先生用：授業パネル（生徒に出す教材をさがす・教科／学年／分野でしぼる・★お気に入り・最近出した教材）
teacher/network/           先生用：「インターネットをつくろう」の操作ページ（クラス全員のコンピュータの図・番号・ネットワーク・ルーター）
teacher/flows/             先生用：授業の流れを作る・直す
teacher/notes/             先生用：教材のねらいと工夫の一覧（さがせる。まだ書いていないものもわかる）
board/                     先生用：板書計画（黒板に文字・手書きを置いてPNGで保存）
functions/api/classes/     授業モードのAPI（Pages Functions + D1）
functions/api/net/         「インターネットをつくろう」のAPI（参加・つながり・番号あてのチャット。授業コードと先生の鍵は授業モードのものを使う）
functions/docs/            docs/ を Web で見せない（/docs/ 以下は 404）
_redirects                 /c/<授業コード> で直接参加できるようにする
simulations/
  water-tank/              水そうに水を入れると？（水面の高さと時間のグラフ）
  water-volume/            水の量と水面の高さ
  proportion/              比例と反比例
  linear/                  一次関数 y = ax + b
  quadratic-ax2/           関数 y = ax²
  probability-trials/      確率の実験（大数の法則）
  histogram/               ヒストグラムと代表値
  boxplot/                 箱ひげ図と四分位数
  light-reflection/        光の反射と鏡にうつる像
  light-refraction/        光の屈折と全反射・プリズム
  convex-lens/             凸レンズの像
  spring-force/            力とばねののび（フックの法則）
  incline-motion/          斜面を下る運動（記録タイマー）
  mechanical-energy/       力学的エネルギーの保存
  circuit-ohm/             回路と電流・電圧（オームの法則）
  current-magnetic/        電流が磁界から受ける力（モーター）
  induction-jhs/           電磁誘導（磁石とコイル）
  state-change/            状態変化と粒子のモデル
  solubility/              溶解度曲線と再結晶
  mass-conservation/       化学変化と質量（金属の酸化・質量保存）
  transformations/         図形の移動（平行・回転・対称）
  construction/            基本の作図（コンパスと定規）
  polygon-angles/          多角形の内角の和・外角の和
  number-line/             正の数・負の数の加法と減法（数直線）
  matchstick-pattern/      文字式と規則性（マッチ棒・碁石）
  balance-equation/        天びんと一次方程式
  simultaneous-lines/      連立方程式と2つの直線の交点
  moving-point/            動点と面積の変化
  diagram-speed/           速さとダイヤグラム
  parallel-angles/         平行線と角（同位角・錯角）
  congruence/              三角形の合同条件
  equal-area/              等積変形
  area-expansion/          展開と因数分解（面積図）
  square-root/             平方根の大きさ
  quadratic-equation/      二次方程式（平方完成・解の公式・グラフ）
  similarity/              相似な図形の面積比・体積比
  inscribed-angle/         円周角の定理
  pythagoras/              三平方の定理
  two-dice/                2つのさいころの確率
  sampling/                標本調査
  solids-nets/             立体の展開図・投影図・回転体
  sound-wave/              音の大小と高低（モノコードとオシロスコープ）
  pressure-buoyancy/       圧力・水圧・浮力
  density/                 密度と浮き沈み
  molecule-model/          原子・分子のモデルと化学反応式
  neutralization-ions/     中和とイオン
  daniell-cell/            ダニエル電池
  force-composition/       力の合成と分解
  work-principle/          仕事の原理（滑車・てこ・斜面）
  energy-conversion/       電力と発熱・エネルギーの変換
  quadratic-function/      二次関数のグラフ（平行移動・平方完成）
  quadratic-maxmin/        二次関数の最大・最小
  quadratic-inequality/    二次方程式・二次不等式とグラフ
  trig-ratio/              三角比と単位円
  sine-cosine-law/         正弦定理・余弦定理
  correlation/             散布図と相関係数
  hypothesis-test/         仮説検定の考え方
  repeated-trials/         反復試行の確率
  triangle-centers/        三角形の外心・内心・重心・垂心
  circle-line/             円と直線の位置関係（数Ⅱ）
  linear-programming/      不等式の表す領域と最大・最小（数Ⅱ）
  trig-graph/              三角関数のグラフ（数Ⅱ）
  trig-synthesis/          三角関数の合成・加法定理（数Ⅱ）
  exp-log/                 指数関数・対数関数のグラフ（数Ⅱ）
  derivative-tangent/      微分係数と接線・導関数（数Ⅱ）
  cubic-function/          3次関数の増減とグラフ（数Ⅱ）
  definite-integral/       定積分と面積・区分求積（数Ⅱ・数Ⅲ）
  solid-of-revolution/     回転体の体積（数Ⅲ）
  sequences/               数列と漸化式（数B）
  binomial-normal/         二項分布から正規分布へ（数B）
  confidence-interval/     母平均の推定・信頼区間（数B）
  vectors/                 ベクトルの演算と内分点（数C）
  conic-sections/          2次曲線（数C）
  complex-plane/           複素数平面（数C）
  parametric-curves/       媒介変数表示・サイクロイドなど（数C）
  limits/                  数列・関数の極限（数Ⅲ）
  euclid-algorithm/        ユークリッドの互除法（数A）
  vt-graph/                等加速度直線運動と v-t グラフ（物理基礎）
  projectile/              落体・放物運動（物理基礎・物理）
  relative-velocity/       速度の合成と相対速度（物理基礎）
  newton-second-law/       運動方程式（物理基礎）
  friction-incline/        摩擦力と斜面（物理基礎）
  heat-capacity/           熱量と比熱・熱平衡（物理基礎）
  wave-basics/             波の表し方・横波と縦波（物理基礎）
  standing-wave/           波の重ね合わせ・反射と定在波（物理基礎）
  strings-pipes/           弦・気柱の振動とうなり（物理基礎）
  electron-shells/         原子の構造と電子配置・周期律（化学基礎）
  chemical-bonds/          化学結合と分子の形・極性（化学基礎）
  mole/                    物質量と粒子の数（化学基礎）
  momentum-collision/      運動量の保存と衝突（物理）
  circular-motion/         等速円運動と向心力（物理）
  simple-harmonic/         単振動・ばね振り子と単振り子（物理）
  gravitation-kepler/      万有引力とケプラーの法則（物理）
  gas-molecules/           気体分子の運動と圧力・温度（物理）
  heat-engine/             気体の状態変化と熱機関・p-V 図（物理基礎・物理）
  reaction-stoichiometry/  化学反応の量的関係・過不足（化学基礎）
  titration/               中和滴定と滴定曲線（化学基礎）
  redox-cell/              酸化還元・イオン化傾向と電池（化学基礎・化学）
  doppler/                 ドップラー効果（物理）
  interference/            波の干渉・水面波とヤングの実験（物理）
  electric-field/          電場と電位・電気力線と等電位線（物理）
  capacitor-rc/            コンデンサーの充電・放電（物理）
  induction-lenz/          電磁誘導とレンツの法則・交流（物理）
  photoelectric/           光電効果（物理）
  gas-laws/                気体の法則・ボイル・シャルル（化学）
  vapor-pressure/          蒸気圧と状態図（化学）
  crystal-lattice/         結晶格子・単位格子と充填率（化学）
  reaction-rate/           反応速度・濃度・温度・触媒（化学）
  equilibrium/             化学平衡とルシャトリエの原理（化学）
  electrolysis/            電気分解とファラデーの法則（化学）
  half-life/               放射性崩壊と半減期（物理）
  isomers/                 有機化合物の構造と異性体（化学）
  graph-plotter/            関数グラフ電卓（計算ツール）
  triangle-solver/          三角形の計算機（計算ツール）
  unit-converter/           単位の換算と有効数字（計算ツール）
  stats-calculator/         データの統計計算機（計算ツール）
  molar-mass-calc/          式量・物質量の計算機（計算ツール）
  equation-solver/          方程式・連立方程式の計算機（計算ツール）
  circuit-calculator/       回路の計算機（計算ツール）
  physics-constants/        物理の公式電卓（計算ツール）
  number-calculator/        整数の計算機（計算ツール）
  vector-calculator/        ベクトル・行列の計算機（計算ツール）
  prime-factorization/      素因数分解と約数（中1）
  sieve-primes/             エラトステネスのふるいと素数（中1）
  expression-value/         式の値（中1）
  equation-word/            一次方程式の利用（中1）
  sector-arc/               おうぎ形の弧の長さと面積（中1）
  solid-volume/             柱・錐・球の体積と表面積（中1）
  cone-net/                 円錐の展開図（中1）
  cube-cross-section/       立方体の切断面（中1）
  shortest-path/            展開図で考える最短の道のり（中1・中3）
  polyhedra/                正多面体とオイラーの多面体定理（中1）
  space-lines/              空間の直線と平面の位置関係（中1）
  cumulative-frequency/     相対度数と累積度数（中1）
  linear-apps/              一次関数の利用（中2）
  linear-equation-graph/    二元一次方程式のグラフ（中2）
  isosceles-proof/          二等辺三角形の性質と証明（中2）
  parallelogram/            平行四辺形の性質と条件（中2）
  quadrilaterals/           特別な四角形の関係（中2）
  probability-tree/         樹形図で求める確率（中2）
  midpoint-theorem/         中点連結定理（中3）
  parallel-ratio/           平行線と線分の比（中3）
  angle-bisector/           角の二等分線と線分の比（中3）
  circle-tangent/           円の外の点からひいた接線（中3）
  concyclic/                4点が同じ円周上にある条件（中3）
  pythagoras-apps/          三平方の定理の利用（中3）
  parabola-line/            放物線と直線（中3）
  step-functions/           いろいろな関数・料金のグラフ（中3）
  rational-irrational/      有理数と無理数（中3）
  number-patterns/          文字式で説明する（中2）
  reflection-path/          対称移動と最短経路（中1）
  similar-conditions/       三角形の相似条件（中3）
  expanding-formulas/       乗法公式と面積図（中3）
  quadratic-word/           二次方程式の利用（中3）
  speed-graph-reading/      速さ・時間・道のりのグラフ（中1〜中2）
  representative-values/    代表値と散らばり（中1）
  box-compare/              箱ひげ図で集団をくらべる（中2）
  gas-density/              気体の密度と風船（中1）
  heat-transfer-jhs/        熱の伝わり方（中3）
  force-balance/            2力のつり合い（中1）
  sound-speed/              音の速さ（中1）
  gas-properties/           気体の発生と性質・集め方（中1）
  distillation/             蒸留（中1）
  static-electricity/       静電気と陰極線（中2）
  decomposition/            分解（中2）
  reduction/                酸化銅の還元（中2）
  reaction-heat/            発熱反応と吸熱反応（中2）
  ions-electrolytes/        電解質と電離（中3）
  acid-alkali-ph/           酸・アルカリと pH（中3）
  inertia/                  慣性の法則と作用・反作用（中3）
  energy-resources/         発電の方法とエネルギーの効率（中3）
  battery-chemistry/        身のまわりの電池（中3）
  metal-ions/               金属のイオンへのなりやすさ（中3）
  stomata/                  葉のつくりと気孔（中2）
  eye-ear/                  目と耳のつくり（中2）
  microscope/               顕微鏡の倍率と見え方（中1）
  plant-classify/           植物の分類（中1）
  animal-classify/          動物の分類（中1）
  photosynthesis/           光合成と呼吸（中2）
  transpiration/            蒸散（中2）
  digestion/                消化と吸収（中2）
  blood-circulation/        血液の循環と心臓（中2）
  breathing-lungs/          肺のしくみ（中2）
  reaction-time/            刺激と反応（中2）
  cell-division/            細胞分裂と成長（中3）
  mendel/                   メンデルの遺伝の法則（中3）
  food-web/                 食物連鎖と生物の数のつり合い（中3）
  decomposers/              分解者と物質の循環（中3）
  volcano/                  火山の形とマグマのねばりけ（中1）
  igneous-rocks/            火成岩のつくり（中1）
  earthquake-waves/         地震の伝わり方（中1）
  seismic-scale/            震度とマグニチュード（中1）
  strata/                   地層の重なりと柱状図（中1）
  fossils/                  示相化石と示準化石・地質年代（中1）
  plate-tectonics/          プレートの動きと地震・火山（中1）
  humidity/                 湿度と露点（中2）
  wave-refraction/          波面で見る屈折（なぜそうなる？）
  total-reflection/         全反射と光ファイバー（なぜそうなる？）
  sound-refraction/         気温と音の伝わり方（なぜそうなる？）
  modulation/               電波の変調 AM・FM・デジタル（なぜそうなる？）
  bandwidth/                高い周波数ほど多くの情報を送れるわけ（なぜそうなる？）
  antenna-radiation/        電波が出るしくみ・アンテナ（なぜそうなる？）
  rainbow/                  虹ができるしくみ（なぜそうなる？）
  sky-color/                空が青く夕焼けが赤いわけ（なぜそうなる？）
  mirage/                   逃げ水と蜃気楼（なぜそうなる？）
  cloud-formation/          雲のでき方・フェーン現象（中2）
  pressure-wind/            気圧と風・高気圧と低気圧（中2）
  fronts/                   前線と天気の変化（中2）
  sea-land-breeze/          海陸風と季節風（中2）
  sun-diurnal/              太陽の1日の動き・透明半球（中3）
  star-motion/              星の日周運動と年周運動（中3）
  seasons/                  季節の変化と地軸の傾き（中3）
  moon-phases/              月の満ち欠けと日食・月食（中3）
  venus-phases/             金星の見え方（中3）
  solar-system/             太陽系の惑星（中3）
  sunspots/                 太陽の自転と黒点（中3）
  regression-line/          散布図と回帰直線（数Ⅰ）
  pascal-paths/             最短経路の数え方（数A）
  random-walk/              ランダムウォーク（数A）
  sets-venn/                集合とベン図（数Ⅰ）
  logic-conditions/         命題と必要条件・十分条件（数Ⅰ）
  absolute-value/           絶対値と方程式・不等式（数Ⅰ）
  linear-inequality/        一次不等式と連立不等式（数Ⅰ）
  root-location/            二次方程式の解の配置（数Ⅰ）
  triangle-area-trig/       三角形の面積と三角比（数Ⅰ）
  surveying/                三角比の利用・測量（数Ⅰ）
  variance-sd/              分散と標準偏差（数Ⅰ）
  data-transform/           変量の変換と偏差値（数Ⅰ）
  outliers/                 外れ値と四分位範囲（数Ⅰ）
  permutations/             順列と円順列・じゅず順列（数A）
  combinations/             組合せとパスカルの三角形（数A）
  conditional-probability/  条件付き確率・検査の例（数A）
  expected-value/           期待値（数A）
  monty-hall/               モンティ・ホール問題（数A）
  birthday-problem/         誕生日が同じ人がいる確率（数A）
  ceva-menelaus/            チェバの定理・メネラウスの定理（数A）
  power-of-point/           方べきの定理（数A）
  tangent-chord/            接弦定理（数A）
  two-circles/              2つの円の位置関係と共通接線（数A）
  base-n/                   n 進法（数A）
  modular/                  整数の割り算と余り・合同式（数A）
  diophantine/              不定方程式 ax＋by＝c（数A）
  circle-tangent-line/      円の接線の方程式（数Ⅱ）
  log-equations/            指数・対数の方程式と不等式（数Ⅱ）
  tangent-count/            3次関数の接線の本数（数Ⅱ）
  fibonacci/                フィボナッチ数列と黄金比（数B）
  three-term-recurrence/    隣接3項間の漸化式（数B）
  binomial-theorem/         二項定理と係数（数Ⅱ）
  polynomial-division/      整式の割り算と剰余の定理（数Ⅱ）
  complex-roots/            複素数と二次方程式の解（数Ⅱ）
  factor-theorem/           因数定理と高次方程式（数Ⅱ）
  am-gm/                    相加平均と相乗平均の関係（数Ⅱ）
  line-equations/           直線の方程式と2直線の関係（数Ⅱ）
  circle-equation/          円の方程式（数Ⅱ）
  locus/                    軌跡・アポロニウスの円（数Ⅱ）
  radian/                   弧度法（数Ⅱ）
  general-angle/            一般角と三角関数の値（数Ⅱ）
  double-angle/             2倍角・半角の公式（数Ⅱ）
  trig-equations/           三角方程式・不等式（数Ⅱ）
  exponent-laws/            指数の拡張と指数法則（数Ⅱ）
  common-log/               常用対数と桁数（数Ⅱ）
  optimization/             微分の応用・箱の容積の最大（数Ⅱ）
  area-between/             2つの曲線で囲まれた面積（数Ⅱ）
  integral-function/        定積分で表された関数（数Ⅱ）
  arithmetic-series/        等差数列とその和（数B）
  geometric-series/         等比数列と複利（数B）
  sigma-sums/               Σ と和の公式（数B）
  induction/                数学的帰納法（数B）
  cobweb/                   漸化式とくもの巣図（数B）
  random-variable/          確率変数の期待値と分散（数B）
  normal-distribution/      正規分布と標準化（数B）
  clt/                      標本平均の分布・中心極限定理（数B）
  proportion-estimate/      母比率の推定（数B）
  ellipse-string/           楕円・双曲線・放物線の定義（数C）
  michelson-morley/         マイケルソン・モーリーの実験（なぜそうなる？）
  time-dilation/            動く乗り物の中の時間・光時計（なぜそうなる？）
  muon-relativity/          ミューオンが地上に届くわけ（なぜそうなる？）
  roots-of-unity/           1 の n 乗根と正多角形（数C）
  abs-integral/             絶対値を含む関数の定積分（数Ⅲ）
  vector-dot/               ベクトルの内積（数C）
  vector-equation/          ベクトル方程式（数C）
  space-vectors/            空間ベクトルと座標（数C）
  plane-sphere/             空間の平面と球の方程式（数C）
  polar-coordinates/        極座標と極方程式（数C）
  complex-rotation/         複素数の積と回転（数C）
  matrix-transform/         行列と一次変換（数C 発展）
  function-inverse/         逆関数と合成関数（数Ⅲ）
  rational-function/        分数関数のグラフ（数Ⅲ）
  irrational-function/      無理関数のグラフ（数Ⅲ）
  infinite-series/          無限級数（数Ⅲ）
  napier-e/                 自然対数の底 e（数Ⅲ）
  derivative-rules/         積・合成関数の微分（数Ⅲ）
  trig-derivative/          三角関数・指数関数の導関数（数Ⅲ）
  concavity/                第2次導関数と曲線の凹凸（数Ⅲ）
  newton-method/            ニュートン法（数Ⅲ）
  velocity-plane/           平面上の点の速度・加速度（数Ⅲ）
  linear-approx/            1次の近似式（数Ⅲ）
  arc-length/               曲線の長さ（数Ⅲ）
  volume-slices/            断面積から立体の体積（数Ⅲ）
  differential-eq/          微分方程式（増え方のモデル）（数Ⅲ 発展）
  taylor/                   関数の近似（多項式で近づける）（数Ⅲ 発展）
  numerical-integration/    数値積分（台形公式・シンプソンの公式）（数Ⅲ 発展）
  wave-graphs/              波の y-x グラフと y-t グラフ（物理基礎）
  spring-combination/       ばねの直列・並列（物理基礎）
  rocket/                   ロケットの推進と運動量（物理）
  self-induction/           自己誘導と相互誘導（物理）
  decay-chain/              放射線の種類と崩壊系列（物理）
  radiation-dose/           放射線の単位と被ばく（物理基礎）
  vertical-throw/           鉛直投げ上げと自由落下（物理基礎）
  air-resistance/           空気抵抗と終端速度（物理基礎）
  action-reaction/          作用・反作用と力のつり合い（物理基礎）
  pressure-air/             大気圧と水圧・浮力の計算（物理基礎）
  work-energy/              仕事と運動エネルギーの関係（物理基礎）
  spring-energy/            弾性力による位置エネルギー（物理基礎）
  power-efficiency/         仕事率と効率（物理基礎）
  heat-conduction/          熱の伝わり方と熱平衡（物理基礎）
  specific-heat-lab/        比熱の測定（熱量計）（物理基礎）
  fixed-free-end/           自由端反射と固定端反射（物理基礎）
  resonance-tube/           気柱の共鳴と開口端補正（物理基礎）
  kirchhoff/                キルヒホッフの法則（物理）
  internal-resistance/      電池の内部抵抗と起電力（物理）
  wheatstone/               ホイートストンブリッジ（物理）
  torque/                   力のモーメントと剛体のつり合い（物理）
  center-of-mass/           重心と倒れる条件（物理）
  impulse/                  力積と運動量の変化（物理）
  restitution/              はね返り係数（物理）
  collision-2d/             平面内の衝突（物理）
  inertial-force/           慣性力（電車・エレベーター）（物理）
  conical-pendulum/         円すい振り子（物理）
  vertical-circle/          鉛直面内の円運動（物理）
  satellite/                人工衛星と宇宙速度（物理）
  huygens/                  ホイヘンスの原理（反射・屈折・回折）（物理）
  grating/                  回折格子とスペクトル（物理）
  thin-film/                薄膜の干渉（物理）
  newton-rings/             くさび形空気層・ニュートンリング（物理）
  lens-formula/             レンズの式（凸レンズ・凹レンズ）（物理）
  spherical-mirror/         球面鏡（凹面鏡・凸面鏡）（物理）
  coulomb/                  クーロンの法則（物理）
  potential/                電位と等電位線（物理）
  capacitor-parallel/       コンデンサーの電気容量と接続（物理）
  magnetic-field/           電流がつくる磁場（物理）
  lorentz/                  ローレンツ力と荷電粒子の運動（物理）
  mass-spectrometer/        質量分析器とサイクロトロン（物理）
  ac-generator/             交流の発生と実効値（物理）
  rlc-circuit/              交流回路（コイル・コンデンサー・共振）（物理）
  transformer/              変圧器と送電（物理）
  em-wave/                  電磁波の種類と性質（物理）
  thomson-millikan/         電子の比電荷と電気素量（物理）
  bohr-model/               ボーアの原子模型と水素のスペクトル（物理）
  de-broglie/               物質波と電子の干渉（物理）
  nuclear-energy/           核反応と結合エネルギー（物理）
  rutherford/               ラザフォードの散乱実験（物理）
  semiconductor/            半導体とダイオード（物理）
  gas-reaction-volume/      気体反応の法則とアボガドロの法則（化学基礎）
  combustion-calc/          燃焼の量的関係（化学基礎）
  electrorefining/          銅の電解精錬と溶融塩電解（化学）
  reaction-order/           反応速度式と反応の次数（化学）
  fractional-distillation/  石油の分留（化学）
  soap/                     セッケンと合成洗剤（ミセル）（化学）
  hydrate/                  水和水と結晶（硫酸銅五水和物）（化学基礎）
  separation/               物質の分離（ろ過・蒸留・クロマトグラフィー）（化学基礎）
  isotopes/                 同位体と原子量（化学基礎）
  ionization-energy/        イオン化エネルギーと電子親和力（化学基礎）
  concentration/            溶液の濃度（質量パーセント・モル濃度）（化学基礎）
  dilution/                 溶液のうすめ方（化学基礎）
  ph-scale/                 pH と水素イオン濃度（化学基礎）
  salt-hydrolysis/          塩の水溶液の性質（化学基礎）
  oxidation-number/         酸化数と酸化還元（化学基礎）
  redox-titration/          酸化還元滴定（過マンガン酸カリウム）（化学基礎）
  ionization-series/        金属のイオン化傾向（化学基礎）
  partial-pressure/         分圧の法則と混合気体（化学）
  real-gas/                 理想気体と実在気体（化学）
  colligative/              沸点上昇・凝固点降下（化学）
  osmosis/                  浸透圧（化学）
  colloid/                  コロイド溶液（化学）
  hess-law/                 ヘスの法則とエンタルピー（化学）
  bond-energy/              結合エネルギーと反応エンタルピー（化学）
  activation-energy/        活性化エネルギーと触媒（化学）
  equilibrium-constant/     平衡定数の計算（化学）
  weak-acid/                電離平衡と電離度（化学）
  buffer/                   緩衝液（化学）
  solubility-product/       溶解度積と沈殿（化学）
  flame-test/               炎色反応と金属イオンの確認（化学）
  ion-separation/           金属イオンの系統分離（化学）
  haber/                    アンモニアの工業的製法（ハーバー法）（化学）
  functional-groups/        官能基と有機化合物の性質（化学）
  elemental-analysis/       元素分析と組成式（化学）
  aromatic/                 芳香族化合物の反応（化学）
  polymers/                 高分子の合成（付加重合・縮合重合）（化学）
  amino-acids/              アミノ酸とタンパク質（等電点・電気泳動）（化学）
  saccharides/              糖類の構造と反応（化学）
  chromatography/           クロマトグラフィー（化学基礎）
  heating-curve/            加熱曲線と状態変化のエネルギー（化学基礎）
  metallic-crystal/         金属結合と合金（化学基礎）
  chemical-equation-balance/ 化学反応式の係数合わせ（化学基礎）
  blood-type/               血液型の遺伝（生物）
  sex-linked/               伴性遺伝（赤緑色覚）（生物）
  gene-regulation/          遺伝子の発現調節（ラクトースオペロン）（生物）
  auxin/                    植物ホルモン（オーキシンと屈性）（生物）
  eye-vision/               目のしくみと盲斑（生物）
  cell-structure/           細胞のつくり（原核・真核）（生物基礎）
  enzyme/                   酵素の反応と温度・pH（生物基礎）
  dna-replication/          DNA の構造と複製（生物基礎）
  transcription/            転写と翻訳（遺伝暗号）（生物基礎）
  cell-cycle/               細胞周期と DNA 量（生物基礎）
  blood-sugar/              血糖値の調節（生物基礎）
  immunity/                 免疫のしくみ（一次応答・二次応答）（生物基礎）
  hormone-feedback/         ホルモンとフィードバック調節（生物基礎）
  body-fluid/               体液の濃度の調節（腎臓）（生物基礎）
  biome/                    バイオームと気候（生物基礎）
  succession/               植生の遷移（生物基礎）
  ecological-pyramid/       生態系のエネルギーの流れ（生物基礎）
  predator-prey/            捕食者と被食者の数の変動（生物）
  population-growth/        個体群の成長（ロジスティック曲線）（生物）
  mark-recapture/           標識再捕法と区画法（生物）
  hardy-weinberg/           遺伝子頻度（ハーディ・ワインベルグ）（生物）
  natural-selection/        自然選択と適応（生物）
  genetic-drift/            遺伝的浮動とびん首効果（生物）
  linkage/                  連鎖と組換え（生物）
  action-potential/         神経の興奮（活動電位）（生物）
  photosynthesis-rate/      光合成速度と光の強さ（生物）
  cellular-respiration/     呼吸と ATP（生物）
  carbon-cycle/             炭素の循環と地球温暖化（生物基礎）
  pcr/                      PCR 法と DNA の増幅（生物）
  electrophoresis/          DNA の電気泳動（生物）
  osmosis-cell/             浸透と細胞（原形質分離）（生物）
  muscle/                   筋肉の収縮（生物）
  phylogeny/                系統樹と分子進化（生物）
  tsunami/                  津波の速さ（地学基礎）
  solar-spectrum/           太陽のスペクトルと元素（地学）
  liquefaction/             液状化と地盤（地学基礎）
  earth-size/               エラトステネスの地球の大きさ（地学基礎）
  earth-interior/           地球の内部構造と地震波（地学基礎）
  isostasy/                 アイソスタシー（地学基礎）
  epicenter/                震源の決定（大森公式）（地学基礎）
  geologic-time/            地質時代と生物の変遷（地学基礎）
  rock-cycle/               岩石の循環（地学基礎）
  atmosphere-layers/        大気の層構造（地学基礎）
  radiation-balance/        地球のエネルギー収支と温室効果（地学基礎）
  coriolis/                 転向力（コリオリの力）（地学基礎）
  general-circulation/      大気の大循環（地学基礎）
  ocean-circulation/        海流と深層循環（地学基礎）
  el-nino/                  エルニーニョ現象（地学基礎）
  tides/                    潮の満ち干（地学）
  foehn/                    フェーン現象（地学基礎）
  typhoon/                  台風の構造と風（地学基礎）
  hr-diagram/               HR 図と恒星の分類（地学）
  stellar-evolution/        恒星の一生（地学）
  parallax/                 年周視差と恒星までの距離（地学）
  magnitude/                恒星の等級と明るさ（地学）
  hubble/                   ハッブルの法則と宇宙の膨張（地学）
  retrograde/               惑星の視運動（順行・逆行）（地学）
  synodic-period/           会合周期（地学）
  greenhouse-gases/         温室効果ガスと気候変動（地学基礎）
  ten-frame/                10 のまとまりとくり上がり（小1）
  clock-time/               時計と時刻・時間（小2〜小3）
  multiplication-array/     かけ算とアレイ図（小2〜小3）
  long-division/            わり算の筆算（小3〜小4）
  place-value/              大きな数と位取り（小4）
  rounding/                 がい数と四捨五入（小4）
  angle-protractor/         角の大きさと分度器（小4）
  decimal-structure/        小数のしくみ（小3〜小4）
  fraction-bar/             分数の大きさ（テープ図）（小3〜小4）
  fraction-add/             分数のたし算・ひき算（通分）（小5）
  fraction-multiply/        分数のかけ算・わり算（面積図）（小6）
  decimal-multiply/         小数のかけ算・わり算（数直線図）（小5）
  lcm-gcd/                  公倍数と公約数（小5）
  area-rectangle/           長方形・正方形の面積（小4）
  area-quadrilateral/       平行四辺形・三角形・台形・ひし形の面積（小5）
  circle-area/              円の面積（小6）
  circumference/            円周と円周率（小5）
  volume-cuboid/            直方体・立方体の体積（小5）
  symmetry/                 線対称と点対称（小6）
  scale-drawing/            拡大図と縮図・縮尺（小6）
  per-unit/                 単位量あたりの大きさ（こみぐあい）（小5）
  speed-elementary/         速さ（道のり・時間）（小5）
  percent/                  割合と百分率（小5）
  ratio/                    比と比の値（小6）
  band-pie-graph/           帯グラフと円グラフ（小5）
  line-graph-elem/          折れ線グラフ（小4）
  average-elem/             平均（ならす）（小5）
  arrangements/             並べ方と組み合わせ方（小6）
  dot-plot/                 ドットプロットと代表値（小6）
  proportion-elem/          比例と反比例（表とグラフ）（小6）
  tessellation/             図形のしきつめ（小2〜小5）
  units-measure/            長さ・かさ・重さの単位（小2〜小3）
  multi-digit-mult/         かけ算の筆算と面積図（小3〜小4）
  binary/                   2 進数と情報量（情報Ⅰ）
  twos-complement/          負の数の表し方（2 の補数）とあふれ（情報Ⅰ）
  char-code/                文字コードと文字化け（情報Ⅰ）
  image-digital/            画像のデジタル化（画素と階調）（情報Ⅰ）
  compression/              データの圧縮（ランレングス）（情報Ⅰ）
  huffman/                  ハフマン符号（情報Ⅰ）
  logic-gates/              論理回路（AND・OR・NOT）（情報Ⅰ）
  cpu-sim/                  コンピュータが命令を実行するしくみ（情報Ⅰ）
  float-error/              小数の 2 進数と誤差（情報Ⅰ）
  sorting/                  整列のアルゴリズム（情報Ⅰ）
  searching/                探索のアルゴリズム（線形・二分）（情報Ⅰ）
  program-trace/            プログラムのトレース（情報Ⅰ）
  dijkstra/                 最短経路（ダイクストラ法）（情報Ⅰ）
  monte-carlo/              モンテカルロ法で円周率（情報Ⅰ）
  queue/                    待ち行列のシミュレーション（情報Ⅰ）
  packet-routing/           パケット交換とルーティング（情報Ⅰ）
  protocol-layers/          プロトコルの階層とカプセル化（情報Ⅰ）
  error-detection/          誤り検出・訂正（パリティ）（情報Ⅰ）
  caesar-cipher/            暗号（シーザー暗号と頻度分析）（情報Ⅰ）
  public-key/               公開鍵暗号のしくみ（小さな RSA）（情報Ⅰ）
  hash-function/            ハッシュ関数と改ざん検出（情報Ⅰ）
  shadow-sun/               太陽とかげの動き（小3）
  magnet/                   じしゃくの性質（小3）
  bulb-circuit/             豆電球に明かりをつける（小3）
  light-sunlight/           光の性質（日光を集める）（小3）
  sound-vibration/          音のふるえ（小3）
  wind-rubber/              風とゴムの力のはたらき（小3）
  batteries/                乾電池のつなぎ方（小4）
  compressed-air/           閉じこめた空気と水（小4）
  thermal-expansion/        温度と物の体積（小4）
  heat-transfer/            物のあたたまり方（小4）
  water-states-elem/        水のすがたと温度（小4）
  moon-stars-elem/          月と星の動き（小4）
  pendulum/                 ふりこの1往復する時間（小5）
  electromagnet/            電磁石の強さ（小5）
  flowing-water/            流れる水のはたらき（小5）
  weather-elem/             天気の変化と雲（小5）
  germination/              発芽と成長の条件（小5）
  combustion/               物の燃え方と空気（小6）
  aqueous-elem/             水溶液の性質（小6）
  lever/                    てこのはたらきとつり合い（小6）
  human-body-elem/          人の体のつくりとはたらき（小6）
  ecosystem-elem/           生物と環境（食べる・食べられる）（小6）
  land-formation/           土地のつくりと変化（小6）
  electricity-use/          電気の利用（発電と蓄電）（小6）
  plant-water/              植物の体と水の通り道（小6）
  sound-digital/            音のデジタル化（標本化・量子化）（情報Ⅰ）
  spreadsheet-model/        表計算でモデル化（人口・預金）（情報Ⅰ）
  password-strength/        パスワードの強さと総当たり（情報Ⅰ）
  misinformation-spread/    デマの広がり方（SNS の拡散）（情報Ⅰ）
  filter-bubble/            おすすめ表示とフィルターバブル（情報Ⅰ）
  next-word-ai/             生成 AI のしくみ（次の言葉を確率で選ぶ）（情報Ⅰ）
  color-model/              色の表し方（RGB と 16 進カラーコード）（情報Ⅰ）
  color-universal/          色覚の多様性とカラーユニバーサルデザイン（情報Ⅰ）
  vector-raster/            ベクタ画像とラスタ画像（情報Ⅰ）
  video-digital/            動画のデジタル化とデータ量（情報Ⅰ）
  lossy-compression/        非可逆圧縮（画質とデータ量）（情報Ⅰ）
  dictionary-compression/   辞書式圧縮（くり返しを短く）（情報Ⅰ）
  qr-code/                  QR コードと誤り訂正（情報Ⅰ）
  graph-choice/             目的に合ったグラフと誤解をまねくグラフ（情報Ⅰ）
  info-structure/           情報の構造化（5 つの整理のしかた）（情報Ⅰ）
  layout-design/            レイアウトの 4 原則（近接・整列・反復・対比）（情報Ⅰ）
  fitts-law/                ボタンの大きさと押しやすさ（ユーザインタフェース）（情報Ⅰ）
  full-adder/               足し算をする回路（全加算器）（情報Ⅰ）
  dncl-runner/              共通テスト用プログラム表記を動かす（情報Ⅰ）
  flowchart-run/            フローチャートを動かす（順次・分岐・反復）（情報Ⅰ）
  sensor-control/           センサと制御（しきい値とフィードバック）（情報Ⅰ）
  line-tracer/              ライントレースロボットのプログラム（情報Ⅰ）
  random-numbers/           乱数のつくり方とかたより（情報Ⅰ）
  algorithm-cost/           計算量の比較（データが多くなると）（情報Ⅰ）
  euler-sim/                プログラムで動きをシミュレーション（刻み幅と誤差）（情報Ⅰ）
  epidemic-sir/             感染症の広がり（SIR モデル）（情報Ⅰ）
  inventory-sim/            在庫管理のシミュレーション（情報Ⅰ）
  gacha-sim/                くじ（ガチャ）を何回引けば当たる？（情報Ⅰ）
  traffic-ca/               渋滞のシミュレーション（セルオートマトン）（情報Ⅰ）
  life-game/                ライフゲーム（簡単なルールから生まれる模様）（情報Ⅰ）
  ip-address/               IP アドレスとサブネット（情報Ⅰ）
  dns-lookup/               DNS で名前からアドレスをさがす（情報Ⅰ）
  email-flow/               電子メールが届くしくみ（情報Ⅰ）
  http-web/                 Web ページが表示されるまで（情報Ⅰ）
  transfer-time/            通信速度と転送時間（情報Ⅰ）
  authentication/           認証のしくみ（多要素認証と生体認証）（情報Ⅰ）
  certificate-https/        HTTPS と電子証明書（情報Ⅰ）
  relational-db/            関係データベース（選択・射影・結合）（情報Ⅰ）
  db-normalization/         データベースの正規化（情報Ⅰ）
  scale-level/              データの種類と尺度水準（情報Ⅰ）
  data-cleaning/            データクリーニング（欠損値・外れ値・表記ゆれ）（情報Ⅰ）
  cross-tab/                クロス集計と質的データ（情報Ⅰ）
  spurious-correlation/     相関と因果（見かけの相関）（情報Ⅰ）
  text-mining/              テキストマイニング（言葉を数える）（情報Ⅰ）
  moving-average/           時系列データと移動平均（情報Ⅰ）
  sakura-forecast/          桜の開花日を予測する（オープンデータ）（情報Ⅰ）
  moores-law/               ムーアの法則と指数的な成長（情報Ⅱ）
  ab-test/                  A/B テストでコンテンツを改善する（情報Ⅱ）
  sql-playground/           SQL でデータを取り出す（情報Ⅱ）
  tidy-data/                データの整形（ワイド形式とロング形式）（情報Ⅱ）
  multiple-regression/      重回帰分析（説明する変数をふやす）（情報Ⅱ）
  overfitting/              過学習と交差検証（情報Ⅱ）
  pca/                      主成分分析（次元を減らす）（情報Ⅱ）
  knn/                      k-近傍法で分類する（情報Ⅱ）
  decision-tree/            分類木（決定木）（情報Ⅱ）
  kmeans/                   k-平均法でクラスタリング（情報Ⅱ）
  confusion-matrix/         分類の評価（混同行列・適合率・再現率）（情報Ⅱ）
  neural-network/           ニューラルネットワークのしくみ（情報Ⅱ）
  gradient-descent/         学習のしくみ（誤差を小さくする：勾配降下法）（情報Ⅱ）
  image-convolution/        画像認識の第一歩（畳み込みフィルタ）（情報Ⅱ）
  q-learning/               強化学習（迷路をおぼえるロボット）（情報Ⅱ）
  system-availability/      システムの稼働率（直列と並列）（情報Ⅱ）
  state-machine/            状態遷移図（自動販売機・信号機）（情報Ⅱ）
  boundary-test/            テストケースと境界値（情報Ⅱ）
  server-load/              アクセス集中とサーバの負荷（情報Ⅱ）
  gantt-critical/           プロジェクト管理（ガントチャート）（情報Ⅱ）
  stack-queue/              データ構造（スタックとキュー）（情報Ⅱ）
  recursion-hanoi/          再帰（ハノイの塔）（情報Ⅱ）
  file-bytes/               ファイルの中身を見る（情報Ⅰ）
  image-logic/              画像の重ね合わせ（論理演算）（情報Ⅰ）
  audio-quality/            音質を聞きくらべる（情報Ⅰ）
  html-playground/          HTML と CSS を書いて表示する（情報Ⅰ）
  color-reduction/          減色とディザリング（情報Ⅰ）
  form-ux/                  入力フォームの使いやすさ（情報Ⅰ）
  turtle-program/           タートルでプログラミング（情報Ⅰ）
  array-image/              2 次元配列と画像（情報Ⅰ）
  debug-challenge/          デバッグに挑戦（情報Ⅰ）
  function-scope/           関数（引数・戻り値・変数の有効範囲）（情報Ⅰ）
  maze-search/              迷路を解く（幅優先・深さ優先）（情報Ⅰ）
  tsp-explosion/            巡回セールスマンと組み合わせ爆発（情報Ⅰ）
  lan-builder/              LAN を組み立てて通信する（情報Ⅰ）
  tcp-retransmit/           データが欠けても届くわけ（TCP）（情報Ⅰ）
  web-api-json/             Web API と JSON（情報Ⅰ）
  phishing-url/             あやしい URL を見分ける（情報Ⅰ）
  k-anonymity/              名前を消しても個人がわかる（匿名化）（情報Ⅰ）
  copyright-check/          著作権とクリエイティブ・コモンズ（情報Ⅰ）
  check-digit/              チェックディジット（バーコード）（情報Ⅰ）
  spreadsheet-functions/    表計算の関数を使ってみる（情報Ⅰ）
  transaction-race/         同時に更新するとデータが消える（情報Ⅱ）
  digit-recognizer/         手書き数字を認識する（情報Ⅱ）
  ai-bias/                  学習データのかたよりと AI（情報Ⅱ）
  pagerank/                 検索の順位のきまり方（リンクの分析）（情報Ⅱ）
  subnet-design/            サブネットを設計する（情報 発展）
  nat-port/                 家のルータと NAT（情報 発展）
  arp-table/                ARP で相手の MAC アドレスを聞く（情報 発展）
  routing-table/            ルーティングテーブルを引く（情報 発展）
  distance-vector/          ルータが経路を教え合う（情報 発展）
  traceroute-ttl/           TTL と traceroute（情報 発展）
  tcp-handshake/            TCP の接続と切断（情報 発展）
  sliding-window/           スライディングウィンドウ（情報 発展）
  tcp-congestion/           TCP の輻輳制御（情報 発展）
  csma-collision/           CSMA/CD と衝突（情報 発展）
  dhcp-flow/                DHCP でアドレスをもらう（情報 発展）
  cdn-cache/                CDN とキャッシュ（情報 発展）
  http-request/             HTTP リクエストを組み立てる（情報 発展）
  cookie-session/           Cookie とセッション（情報 発展）
  ipv6-address/             IPv6 アドレスと省略表記（情報 発展）
  wifi-channel/             無線 LAN のチャネルと干渉（情報 発展）
  vpn-tunnel/               VPN とトンネル（情報 発展）
  base64-url/               Base64 と URL エンコード（情報 発展）
  sql-injection/            SQL インジェクションと防ぎ方（情報 発展）
  xss-sanitize/             XSS とエスケープ（情報 発展）
  block-cipher-mode/        共通鍵暗号と暗号モード（情報 発展）
  diffie-hellman/           鍵を送らずに共有する（DH 鍵交換）（情報 発展）
  digital-signature/        デジタル署名（情報 発展）
  salted-hash/              パスワードの保存とソルト（情報 発展）
  firewall-rules/           ファイアウォールのルールを書く（情報 発展）
  risk-assessment/          情報セキュリティのリスク評価（情報 発展）
  backup-strategy/          バックアップの方法（情報 発展）
  blockchain/               ブロックチェーンをほる（情報 発展）
  rsa-factor/               素因数分解の難しさと RSA（情報 発展）
  log-analysis/             アクセスログから攻撃を見つける（情報 発展）
  morse-code/               モールス信号を打つ（情報 発展）
  emoji-grapheme/           絵文字は何文字？（情報 発展）
  minimax-tictactoe/        負けない三目並べ（ミニマックス法）（情報 発展）
  dtmf-tones/               電話のピポパ（DTMF）（情報 発展）
  mojibake/                 文字化けを起こしてみる（情報 発展）
  nim-xor/                  石取りゲームの必勝法（2 進数と XOR）（情報 発展）
  gps-trilateration/        GPS で場所がわかるしくみ（情報 発展）
  photo-exif/               写真にかくれた情報（Exif）（情報 発展）
  boids/                    鳥の群れをつくる 3 つのきまり（情報 発展）
  ir-remote/                リモコンの赤外線信号（情報 発展）
  barcode-ean/              バーコードを描いて読む（情報 発展）
  binary-cards/             数当てカードマジック（情報 発展）
  satellite-latency/        衛星と海底ケーブルの遅れ（情報 発展）
  kana-kanji/               かな漢字変換のしくみ（情報 発展）
  steganography/            画像に秘密の文章をかくす（情報 発展）
  qam-constellation/        Wi-Fi が速いわけ（QAM）（情報 発展）
  synthesizer/              シンセサイザーで音をつくる（情報 発展）
  game-tunneling/           ゲームのすり抜けバグ（情報 発展）
  wifi-heatmap/             家の Wi-Fi の電波マップ（情報 発展）
  recommend-cf/             おすすめはどう決まる（協調フィルタリング）（情報 発展）
  stable-matching/          マッチングのしくみ（受け入れ保留）（情報 発展）
  adaptive-bitrate/         動画の画質が変わるしくみ（情報 発展）
  totp-code/                ワンタイムパスワードを計算する（情報 発展）
  procedural-terrain/       ゲームの地形を自動でつくる（情報 発展）
  cdma-codes/               同時に話しても聞き分けられる（CDMA）（情報 発展）
  touch-panel/              タッチパネルのしくみ（情報 発展）
  secret-sharing/           秘密を分けて守る（秘密分散）（情報 発展）
  eew-alert/                緊急地震速報が間に合うしくみ（情報 発展）
  keyboard-layout/          キーボードの配列をくらべる（情報 発展）
  seam-carving/             画像を賢く縮める（シームカービング）（情報 発展）
  line-coding/              0 と 1 を電気でどう送る（情報 発展）
  unix-time/                コンピュータの時計（UNIX 時間）（情報 発展）
  l-system/                 植物を文字の書きかえで描く（L-system）（情報 発展）
  fsk-modem/                音でデータを送る（モデム）（情報 発展）
  image-upscale/            写真を拡大するとぼやける理由（情報 発展）
  elo-rating/               強さのレーティング（イロレーティング）（情報 発展）
  interleave-burst/         傷があっても再生できる（インターリーブ）（情報 発展）
  music-fingerprint/        流れている曲を当てるしくみ（情報 発展）
  lights-out/               ライツアウトを解く（情報 発展）
  shannon-capacity/         通信の速さの限界（シャノン）（情報 発展）
  spell-correct/            打ちまちがいを直す（編集距離）（情報 発展）
  zero-knowledge/           答えを見せずに知っていると証明する（情報 発展）
  freq-hopping/             周波数ホッピング（Bluetooth）（情報 発展）
  search-index/             検索エンジンのしくみ（転置索引）（情報 発展）
  genetic-algorithm/        進化で答えを探す（遺伝的アルゴリズム）（情報 発展）
  beamforming/              電波をねらって飛ばす（ビームフォーミング）（情報 発展）
  bayer-sensor/             カメラのセンサーと色（情報 発展）
  bezier-font/              文字の形をつくる曲線（ベジェ曲線）（情報 発展）
  cell-handover/            スマホの基地局の切りかえ（情報 発展）
  noise-cancel/             ノイズキャンセリング（情報 発展）
  3d-render/                3DCG のしくみ（情報 発展）
  sneakernet/               データはトラックで運ぶほうが速い？（情報 発展）
  market-basket/            いっしょに買われる物を探す（アソシエーション分析）（情報 発展）
  graph-coloring/           時間割を色ぬりで作る（グラフ彩色）（情報 発展）
  ntp-sync/                 時計を合わせる（NTP）（情報 発展）
  ad-auction/               ネット広告のオークション（情報 発展）
  chroma-key/               グリーンバックの合成（情報 発展）
  mesh-flooding/            基地局なしで届ける（メッシュ）（情報 発展）
  web-tracking/             ネット広告の追跡（サードパーティ Cookie）（情報 発展）
  small-world/              6 人たどれば世界中（スモールワールド）（情報 発展）
  jitter-buffer/            ビデオ通話がとぎれる理由（情報 発展）
  pedometer/                歩数計のしくみ（情報 発展）
  maze-generator/           迷路を自動でつくる（情報 発展）
  page-load-waterfall/      ページの表示が遅い理由（情報 発展）
  rain-probability/         降水確率 30% の意味（情報 発展）
  rotor-cipher/             回転する暗号機（情報 発展）
  data-usage/               動画 1 時間で何ギガ？（情報 発展）
  vowel-formant/            声の「あいうえお」をつくる（情報 発展）
  sudoku-backtrack/         数独を解くプログラム（バックトラック）（情報 発展）
  open-wifi-sniff/          暗号化なしの Wi-Fi で見えるもの（情報 発展）
  image-similar/            似た画像を探す（知覚ハッシュ）（情報 発展）
  vigenere-break/           ヴィジュネル暗号を解読する（情報 発展）
  tone-curve/               写真アプリの色調整（情報 発展）
  sound-direction/          音の来る方向を知る（情報 発展）
  rhythm-timing/            音ゲーの判定とタイミング（情報 発展）
  display-ppi/              画面の細かさ（ppi）と見る距離（情報 発展）
  robot-vacuum/             ロボット掃除機の動き方（情報 発展）
  pid-drone/                ドローンを安定させる（PID 制御）（情報 発展）
  elevator/                 エレベーターの賢い動かし方（情報 発展）
  shuffle-bias/             シャッフルのかたより（情報 発展）
  flood-fill/               お絵かきの塗りつぶし（情報 発展）
  a11y-reader/              画面読み上げで見るウェブ（情報 発展）
  home-automation/          スマートホームのルールを作る（情報 発展）
  bloom-filter/             「たぶんある」を速く調べる（ブルームフィルタ）（情報 発展）
  chatbot-rules/            自分でチャットボットを作る（情報 発展）
  mandelbrot/               マンデルブロ集合をさがす（情報 発展）
  benford-law/              数字の先頭は 1 が多い（ベンフォードの法則）（情報 発展）
  voting-methods/           選び方で勝者が変わる（投票の方法）（情報 発展）
  overflow-bug/             ゲームの桁あふれバグ（情報 発展）
  easing-animation/         アニメーションの動き（イージング）（情報 発展）
  karnaugh-map/             カルノー図で論理式を簡単に（情報 発展）
  bit-mask/                 ビット演算とマスク（情報 発展）
  ieee754/                  浮動小数点数の形式（IEEE 754）（情報 発展）
  rpn-stack/                逆ポーランド記法とスタック（情報 発展）
  regex-automaton/          正規表現とオートマトン（情報 発展）
  entropy/                  情報量とエントロピー（情報 発展）
  hamming-code/             ハミング符号（まちがいを直す符号）（情報 発展）
  crc-check/                CRC の計算（誤りを見つける割り算）（情報 発展）
  utf8-bytes/               UTF-8 のしくみ（情報 発展）
  sampling-aliasing/        標本化定理とエイリアシング（情報 発展）
  turing-machine/           チューリングマシン（情報 発展）
  spam-filter/              スパムフィルタ（ベイズの定理）（情報 発展）
  hash-table/               ハッシュ表と衝突（情報 発展）
  binary-search-tree/       二分探索木（情報 発展）
  heap-tree/                ヒープとヒープソート（情報 発展）
  linked-list/              連結リストと配列（情報 発展）
  tree-traversal/           木のなぞり方（情報 発展）
  quicksort-pivot/          クイックソートと基準値（情報 発展）
  dynamic-programming/      動的計画法（ナップサック問題）（情報 発展）
  string-search/            文字列の探索（力まかせ法と BM 法）（情報 発展）
  greedy-change/            貪欲法とおつり（情報 発展）
  fe-pseudocode/            試験の擬似言語を動かす（情報 発展）
  parse-tree/               構文解析と BNF（情報 発展）
  garbage-collection/       メモリの後始末（ガベージコレクション）（情報 発展）
  cache-memory/             キャッシュメモリ（情報 発展）
  cpu-pipeline/             パイプライン処理（情報 発展）
  cpu-performance/          CPU の性能計算（CPI・MIPS）（情報 発展）
  page-replacement/         仮想記憶とページ置き換え（情報 発展）
  process-scheduling/       プロセスのスケジューリング（情報 発展）
  memory-allocation/        メモリの割り当てと断片化（情報 発展）
  dining-philosophers/      食事する哲学者とデッドロック（情報 発展）
  raid-parity/              RAID とパリティ（情報 発展）
  disk-access/              ハードディスクのアクセス時間（情報 発展）
  mtbf-bathtub/             故障の起こり方（MTBF・MTTR）（情報 発展）
  load-balancer/            ロードバランサの振り分け（情報 発展）
  mapreduce/                MapReduce で分けて集める（情報 発展）
  db-index/                 データベースのインデックス（B+ 木）（情報 発展）
  db-recovery/              ログからの障害回復（情報 発展）
  er-to-table/              E-R 図から表をつくる（情報 発展）
  outer-join/               内部結合と外部結合（情報 発展）
  two-phase-commit/         2 相コミット（情報 発展）
  git-graph/                バージョン管理（Git）のしくみ（情報 発展）
  coverage-test/            命令網羅と分岐網羅（情報 発展）
  function-point/           ファンクションポイント法（情報 発展）
  reliability-growth/       バグの累積と信頼度成長曲線（情報 発展）
  earned-value/             アーンドバリュー（EVM）で進み具合を見る（情報 発展）
  project-crashing/         工期短縮（クラッシング）（情報 発展）
  sla-downtime/             SLA と止まってよい時間（情報 発展）
  break-even/               損益分岐点（情報 発展）
  eoq-order/                経済的発注量と発注点（情報 発展）
  pareto-abc/               パレート図と ABC 分析（情報 発展）
  financial-statements/     損益計算書と貸借対照表（情報 発展）
  depreciation/             減価償却（定額法と定率法）（情報 発展）
  decision-criteria/        将来が読めないときの決め方（情報 発展）
  control-chart/            管理図で異常を見つける（情報 発展）
  product-mix/              生産計画と線形計画法（情報 発展）
  mm1-theory/               待ち行列の理論（M/M/1）（情報 発展）
  dev-process/              ウォーターフォールとアジャイル（情報 発展）
  cloud-models/             クラウドの種類と費用（情報 発展）
  ppm-swot/                 SWOT 分析と PPM（情報 発展）
  coffee-cooling/           コーヒーの冷め方（理科 発展）
  car-braking/              車が止まるまでの距離（理科 発展）
  beats-tuning/             うなりで音をそろえる（理科 発展）
  caffeine-halflife/        体の中の薬の量（理科 発展）
  antibiotic-resistance/    抗生物質と耐性菌（理科 発展）
  circadian-light/          体内時計と光（理科 発展）
  day-length/               緯度と季節で変わる昼の長さ（理科 発展）
  exoplanet-transit/        系外惑星を見つける（理科 発展）
  snowflake-growth/         雪の結晶の形（理科 発展）
  compound-loan/            複利とローン・リボ払い（数学 発展）
  map-projection/           地図の図法とゆがみ（数学 発展）
  phyllotaxis/              ひまわりの種の並び（数学 発展）
  hand-warmer/              使い捨てカイロが温かいわけ（理科 発展）
  soda-fizz/                炭酸が抜けるわけ（理科 発展）
  baking-co2/               ホットケーキがふくらむわけ（理科 発展）
  guitar-fret/              ギターのフレットと音階（理科 発展）
  solar-panel/              ソーラーパネルの角度と発電量（理科 発展）
  bicycle-gear/             自転車のギア（理科 発展）
  bmr-energy/               基礎代謝と運動のエネルギー（理科 発展）
  hearing-range/            聞こえる音の高さの範囲（理科 発展）
  wbgt-heat/                暑さ指数と熱中症（理科 発展）
  ice-albedo/               氷がとけると温暖化が進む（理科 発展）
  river-meander/            川の蛇行と三日月湖（理科 発展）
  crater-impact/            クレーターの大きさ（理科 発展）
  calendar-weekday/         何曜日？を計算する（数学 発展）
  paper-fold/               紙を折ると月まで届く？（数学 発展）
  shot-angle/               バスケのシュートの角度（数学 発展）
  cabbage-indicator/        紫キャベツの色と pH（理科 発展）
  food-calorimeter/         食べ物のカロリーをはかる（理科 発展）
  glow-stick/               ケミカルライトと温度（理科 発展）
  perceptron/               パーセプトロンで線を引く（情報 発展）
  merge-sort/               マージソート（分割統治）（情報 発展）
  type-coercion/            型と型変換（情報 発展）
  dft-spectrum/             音を周波数に分ける（フーリエ変換）（情報 発展）
  rainbow-table/            事前計算の攻撃（レインボーテーブル）（情報 発展）
  ping-measure/             通信の速さを自分で測る（情報 発展）
  simpson-paradox/          シンプソンのパラドックス（情報 発展）
  microcontroller-led/      マイコンで LED を光らせる（情報 発展）
  contrast-checker/         文字と背景のコントラスト比（情報 発展）
  blockchain-trust/         ブロックチェーンが信頼できるわけ（情報 発展）
  pubkey-clock/             時計の上で見る 鍵交換と公開鍵暗号（mod の時計の上の矢印で DH・RSA・一方向性）
  net-of-nets/              インターネットをつくろう（クラス全員のコンピュータをルーターでつなぐ。ひとりでも体験できる）
  key-count/                鍵は何本いる？（共通鍵 n(n−1)÷2 本と公開鍵 2n 本を図とグラフで）
  security-trio/            通信を守る 3 点セット（暗号化・MAC・署名を 4 つの攻撃で本当に試す）
```

新しいシミュレーションは `simulations/<名前>/` にフォルダを作り、`index.html` のカードを1つ追加します。
授業モードでも使えるようにするには、`assets/materials.js` にも1行追加します。

## 授業モード

- 先生：`/teacher/` で授業コード（6けた）を発行し、生徒に出す教材と「前に集中」を切り替える
- 生徒：トップの「授業に参加する」からコードを入力、または `/c/<授業コード>` を直接開く
- 生徒の画面は3秒ごとに状態を確認するので、切り替えは数秒で反映される
- 授業コードの有効期限は12時間。先生のブラウザに操作用の鍵を保存するので、先生ページは発行したブラウザで使う

## インターネットをつくろう（クラス全員でつなぐ）

- 先生：授業パネルで教材「インターネットをつくろう」を出し、「先生用の操作ページを開く」（`/teacher/network/`）。ここから直接授業をはじめることもできる
- 生徒：いつもの授業コードで参加し、ニックネームと席（前から・左から）を入れる
- 進め方：番号をくばる → となり同士でネットワークを作る → 「1 段つなぐ」をくり返す。ルーターや線を手で置く・切る・故障させることもできる
- 出口の番号（デフォルトゲートウェイ）：先生用ページの「4. 出口の番号」を「生徒が自分で入れる」にすると、ルーターにも番号がつき、生徒は外の相手に送る前に、自分の出口の番号を決める
- 発展：「5. くわしいしくみ」で、ARP（機械の住所を聞く）とルーターの経路表（となりと教え合って広がる。BGP を簡単にしたもの）を使える
- 授業前に 1 人でためすときは「ロボットを足す」を使う。参加は全部で 80 台まで
- 変化があるまで最長 20 秒待ってから返す方式（ロングポーリング）で、数秒おきに聞きに行くよりリクエストがずっと少ない
- 名前とメッセージは D1 に入り、授業パネルで「授業を終わる」と消える（終わらなかった分は、12 時間たったあと、次にだれかが授業をはじめたときに消える）

## スライダー（無段階・ピタッと止まる・数値入力）

`assets/plot.js` を読みこんだページでは、すべての `input[type="range"]` が自動で次のようになります（`Plot.enhanceRange`）。

- HTML や main.js が決めた `step` は「止まる目もり」になり、実際にはその 1/10 の細かさで動く（無段階）
- ドラッグしている間だけ、目もり（多すぎるときは 1・2・5 の区切り）と `data-snap="30,45,60"` の値の近くでピタッと止まる
- `.slider` の右の数値（`.val`）を押すと、数値を直接入力できる（範囲の外の値は端にそろえる）
- 個数・回数など整数だけの量は `data-int`、決まった値だけを選ぶもの（表から選ぶ値など）は `data-discrete` をつける

## 授業スライド

`/slides/` で教材（1 つでも、いくつでも）か単元をえらぶと、スライドができる。**テンプレート ＋ データ ＝ スライド** で、849 教材すべてと単元 81 個に対応する。

- データは、もうあるものを使う：トップページのカード（説明・図・分野）、`assets/materials.js` の例の流れ（ステップ名・発問・設定）、`assets/notes.js`（ねらい・つまずき → 先生用のメモ）。**新しい教材を足すと、スライドも自動でできる**
- スライドの中で教材がそのまま動く。教材の設定は、授業の流れと同じ `dtm-view` で渡す。授業中なら「生徒の画面にも出す」で、同じ教材とステップを生徒に送れる
- 「自分用に直す」で編集画面へ。文字・図形・画像・表・教材を置ける。`**太字**` `==マーカー==` `[[次へで開く答え]]`。保存はブラウザの中（IndexedDB）だけで、D1 は使わない
- 直したスライドは「テンプレートにする」「教材を差しかえる」で、見た目と書き足した文を残したまま、ほかの教材に使い回せる
- URL：`/slides/show/?t=<教材の id>,<教材の id>`、`?unit=<単元の id>`。`&tpl=<テンプレート>` `&theme=<色>` `&print=1`
- テンプレートを足すとき：`assets/deck-templates.js` に 1 つ書く。`each: 'tool'`（教材ごと）・`'step'`（ステップごと）でくり返し、`when` で出すかどうかを決める
- 単元を足すとき：`assets/deck-units.js` に 1 行書く。まとめの `[[…]]` は、次へ進むと開く答え

## データベース（D1）の読み取りをふやさないために

D1 の無料枠は「読んだ行の数」で 1 日 500 万行。2026-12-16 に約 400 万行まで読んでいた。つながりの画面（`/teacher/network/`）を開いておくだけで、1.5 秒ごとに全員分と全メッセージを数え直していたため。次の決まりで直した。

- くり返し確かめる文では、`COUNT(*)` や、インデックスのない `MAX()` を使わない。変わった回数（`net_rooms.mv` など）を 1 行だけ読む
- 裏に置いたタブでは聞きに行かない（`visibilitychange` で再開）
- 数秒おきに聞くかわりに、変わるまで待ってから返す（`/api/classes/:code?since=`、`/api/net/:code/me`）
- 共有しなくてよいもの（スライド・流れ・お気に入り）は、ブラウザの中に保存する

## 授業の流れ（ステップ）

先生が「ステップ」の並びを作り、ステップごとに教材の見せ方を変えられます。
例）① グラフを隠して水を入れ、4cm で止める → ② 「ここまではゆっくり、その後速くなるね。グラフはどうなる？」と出して予想をかかせる → ③ グラフを見せて確かめる

- `/teacher/flows/` で作る。ステップごとに「画面の上に出す発問」と、教材ごとの設定（グラフを隠す・この高さで止める・形を固定 など）を決める。右側でプレビューできる
- 前の画面で使う：「前の画面で開く」で教材が開き、下のバーでステップを進める（PageUp/PageDown・←→ でも進む）。授業中なら「生徒の画面にも反映」にチェックすると生徒も同じステップになる
- 授業モード：授業パネルで教材を選ぶと、その教材の流れのステップが並ぶ。押すと生徒の画面がそのステップになる（水の量などはそのまま残る）
- 流れは先生のブラウザに保存される。別のパソコンへは「ファイルに書き出す／読み込む」で運ぶ

### 新しい教材をステップに対応させる

1. `assets/materials.js` の教材に `options`（変えられる設定の一覧）を書く。編集ページの入力欄はここから自動で作られる
2. 教材のページで `materials.js` と `steps.js` を読み込み、最後に次を呼ぶ

```js
window.Steps.init('<教材のid>', (values, { entered }) => {
  // values: options の既定値で埋めた、今のステップの設定
  // entered: ステップに入った（先生が選び直した）ときだけ true。水を空にする・形を変える などはこのときだけ行う
});
```

発問のバナー、先生用の操作バー、授業モードとのやりとりは `steps.js` が受け持つので、教材側は設定を反映するだけでよい。`samples` に例の流れを書いておくと、編集ページの「例から作る」で読み込める。

## 板書計画

- `/board/` で、実際の黒板と同じ比率（3600×1200mm など）の画面に文字や手書きの線を置いて板書を計画する
- 文字は色（チョークの6色）・高さ（cm）・太字・下線・囲みを変えられる。「めあて」「まとめ」などはボタンで追加できる
- 「＋ / －」ボタンや Ctrl（⌘）＋ホイールで拡大縮小できる
- 「PNGで保存」で 1mm = 1px の画像（3600×1200px など）を保存する
- 計画はブラウザ（localStorage）に保存されるので、サーバーの設定はいらない

## ローカルで確認

```sh
npx wrangler pages dev . --d1 DB
# http://localhost:8788/ を開く（授業モードも動く）
```

教材だけなら `python3 -m http.server 8000` でも確認できます（授業モードは動きません）。

## Cloudflare Pages

- Framework preset: None
- Build command: （空欄）
- Build output directory: `/`
- D1 データベースを1つ作り、Pages プロジェクトの「設定 → バインディング」で **変数名 `DB`** として追加する（Production と Preview の両方）。追加後に再デプロイする
  - テーブルは最初のアクセスで自動で作られるので、SQL を実行する必要はありません
