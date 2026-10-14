# Digital Teaching Materials

授業で使う数学のWebシミュレーション集です。ビルド不要の静的サイト（HTML / CSS / JavaScript のみ）。

## 構成

```
index.html                 トップページ（教材の一覧）
assets/base.css            全ページ共通のスタイル
simulations/
  water-tank/              水そうに水を入れると？（水面の高さと時間のグラフ）
```

新しいシミュレーションは `simulations/<名前>/` にフォルダを作り、`index.html` のカードを1つ追加します。

## ローカルで確認

```sh
python3 -m http.server 8000
# http://localhost:8000/ を開く
```

## Cloudflare Pages

- Framework preset: None
- Build command: （空欄）
- Build output directory: `/`
