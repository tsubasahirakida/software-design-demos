# data-per-service

第41章「サービスごとのデータと結果整合性」のデモです。

```bash
npm ci
npm run demo        # 6つの実験を順に実行し、最後にプロセスが残っていないことを出す
npm test            # 共有 DB の壊れ方と、写しの振る舞いのテスト
npm run depcruise   # サービスの間に import がないこと
```

`shared-db/` は、1つの DB を共有する形を取り出した小さな版です。`platform/`、`services/`、`scripts/` が、サービスごとに DB を持つ形です。

## 切り替えの環境変数

| 環境変数             | 既定     | 意味                                 |
| -------------------- | -------- | ------------------------------------ |
| `ORG_DATA`           | 写し     | `ask` で、組織にそのつど聞く         |
| `NAMES`              | まとめて | `one-by-one` で、1人ずつ聞く         |
| `ORG_TIMEOUT_MS`     | 1000     | 組織への打ち切りの時間。0 は指定なし |
| `ORG_RETRIES`        | 2        | 組織へのリトライの回数の上限         |
| `ORG_BREAKER`        | 有効     | 0 でブレーカーを外す                 |
| `BROKER_INTERVAL_MS` | 100      | 仲介役が配送を試す間隔               |

`NAMES` と `ORG_` の3つは、`ORG_DATA=ask` のときに使います。`DELIVERY` と `IDEMPOTENT` は第40章と同じです。
