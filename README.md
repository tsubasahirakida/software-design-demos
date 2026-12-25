# software-design-demos

本「ソフトウェア設計を「粒度の地図」から学ぶ」のデモコードです。経費の申請と承認の小さなアプリを、章ごとに作り変えます。

## 動かし方

フォルダ名は章の slug です。章ごとに独立したプロジェクトなので、フォルダに入って実行します。Node.js 26 で確認しています。

```bash
cd map
npm install
npm run demo
```

| コマンド | 内容 |
| --- | --- |
| `npm run demo` | その章で見せる出力を1回で出す |
| `npm test` | テスト |
| `npm run typecheck` | 型検査 |
| `npm run lint` | ESLint |
| `npm run format:check` | Prettier の書式の確認 |

## 章とフォルダ

| フォルダ | 章 |
| --- | --- |
| [map](./map) | 第1章 用語を粒度で並べる |
| [cohesion-and-coupling](./cohesion-and-coupling) | 第2章 よい設計を何で測るか |
| [object-oriented](./object-oriented) | 第4章 オブジェクト指向 |
| [functional](./functional) | 第5章 関数型 |
