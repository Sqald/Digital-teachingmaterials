# Digital Teaching Materials

授業で使う数学のWebシミュレーション集です。ビルド不要の静的サイト（HTML / CSS / JavaScript のみ）。

## 構成

```
index.html                 トップページ（教材の一覧）
assets/base.css            全ページ共通のスタイル
assets/materials.js        授業モードで選べる教材の一覧
class/                     生徒用：授業コードで参加するページ
teacher/                   先生用：授業パネル
board/                     先生用：板書計画（黒板に文字・手書きを置いてPNGで保存）
functions/api/classes/     授業モードのAPI（Pages Functions + D1）
_redirects                 /c/<授業コード> で直接参加できるようにする
simulations/
  water-tank/              水そうに水を入れると？（水面の高さと時間のグラフ）
```

新しいシミュレーションは `simulations/<名前>/` にフォルダを作り、`index.html` のカードを1つ追加します。
授業モードでも使えるようにするには、`assets/materials.js` にも1行追加します。

## 授業モード

- 先生：`/teacher/` で授業コード（6けた）を発行し、生徒に出す教材と「前に集中」を切り替える
- 生徒：トップの「授業に参加する」からコードを入力、または `/c/<授業コード>` を直接開く
- 生徒の画面は3秒ごとに状態を確認するので、切り替えは数秒で反映される
- 授業コードの有効期限は12時間。先生のブラウザに操作用の鍵を保存するので、先生ページは発行したブラウザで使う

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
