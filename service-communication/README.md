# service-communication

第40章「サービスどうしの通信と障害」のデモです。

```bash
npm ci
npm run demo        # 8つの実験を順に実行し、最後にプロセスが残っていないことを出す
npm test            # リトライとブレーカーの単体テストと、5プロセスを起動するテスト
npm run depcruise   # サービスの間に import がないこと
```

## 切り替えの環境変数

| 環境変数                                | 既定   | 意味                         |
| --------------------------------------- | ------ | ---------------------------- |
| `ORG_TIMEOUT_MS` / `PAYMENT_TIMEOUT_MS` | 1000   | 打ち切りの時間。0 は指定なし |
| `ORG_RETRIES` / `PAYMENT_RETRIES`       | 2      | リトライの回数の上限         |
| `ORG_BREAKER`                           | 有効   | 0 でブレーカーを外す         |
| `DELIVERY`                              | 仲介役 | `http` で支払いを直接呼ぶ    |
| `IDEMPOTENT`                            | 有効   | 0 で支払いの重複の確認を外す |
| `BROKER_INTERVAL_MS`                    | 100    | 仲介役が配送を試す間隔       |

`PAYMENT_` の2つは、`DELIVERY=http` のときだけ使います。
