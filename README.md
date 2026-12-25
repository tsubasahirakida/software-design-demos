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
| [kiss-and-yagni](./kiss-and-yagni) | 第6章 KISS と YAGNI |
| [dry](./dry) | 第7章 DRY |
| [separation-of-concerns](./separation-of-concerns) | 第8章 関心の分離とデメテルの法則 |
| [single-responsibility](./single-responsibility) | 第9章 単一責任の原則 |
| [open-closed](./open-closed) | 第10章 開放閉鎖の原則 |
| [liskov-and-interface-segregation](./liskov-and-interface-segregation) | 第11章 リスコフの置換原則とインターフェース分離の原則 |
| [dependency-inversion](./dependency-inversion) | 第12章 依存性逆転の原則 |
| [creational-patterns](./creational-patterns) | 第14章 生成のパターン |
| [structural-patterns](./structural-patterns) | 第15章 構造のパターン |
| [behavioral-patterns](./behavioral-patterns) | 第16章 振る舞いのパターン |
| [patterns-in-typescript-and-go](./patterns-in-typescript-and-go) | 第17章 TypeScript と Go でのパターン（`ts/` と `go/`） |
| [three-layer](./three-layer) | 第19章 3層アーキテクチャ |
| [domain-logic-patterns](./domain-logic-patterns) | 第20章 ドメインロジックの置き方 |
| [active-record-and-data-mapper](./active-record-and-data-mapper) | 第21章 Active Record と Data Mapper |
| [onion-layers](./onion-layers) | 第23章 オニオンアーキテクチャの層を1つずつ見る |
| [onion-refactoring](./onion-refactoring) | 第24章 3層からオニオンに作り変える |
| [onion-testing-and-cost](./onion-testing-and-cost) | 第25章 オニオンのテストと、払う手間 |
| [layer-or-feature](./layer-or-feature) | 第26章 層で分けるか機能で分けるか |
| [ubiquitous-language-and-context](./ubiquitous-language-and-context) | 第28章 ユビキタス言語と境界づけられたコンテキスト |
| [context-map](./context-map) | 第29章 コンテキストマップ |
| [entity-and-value-object](./entity-and-value-object) | 第30章 エンティティと値オブジェクト |
| [aggregate](./aggregate) | 第31章 集約 |
| [repository](./repository) | 第32章 リポジトリ |
| [domain-and-application-service](./domain-and-application-service) | 第33章 ドメインサービスとアプリケーションサービス |
| [domain-event](./domain-event) | 第34章 ドメインイベント |
| [cqrs-and-event-sourcing](./cqrs-and-event-sourcing) | 第35章 CQRS とイベントソーシング |
| [modular-monolith](./modular-monolith) | 第37章 モジュラーモノリス |
| [service-boundaries](./service-boundaries) | 第39章 サービスをどこで分けるか |
| [service-communication](./service-communication) | 第40章 サービスどうしの通信と障害 |
| [data-per-service](./data-per-service) | 第41章 サービスごとのデータと結果整合性 |
| [saga-and-outbox](./saga-and-outbox) | 第42章 Saga と Outbox |
| [gateway-and-migration](./gateway-and-migration) | 第43章 API Gateway・BFF と、モノリスからの移行 |
| [monorepo-hands-on](./monorepo-hands-on) | 第46章 モノレポを組む（npm ではなく pnpm。`npx pnpm@12.30.1 install` のあと `npx pnpm@12.30.1 demo`） |
| [deciding-architecture](./deciding-architecture) | 第48章 アーキテクチャをどう決めるか |
| [figures](./figures) | 第22章・第23章の図の元ファイル（SVG） |
