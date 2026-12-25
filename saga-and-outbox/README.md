# saga-and-outbox

第42章「Saga と Outbox」のデモです。

```bash
npm ci
npm run demo        # 5つの実験を順に実行し、最後にプロセスが残っていないことを出す
npm test            # Outbox と、2つの進め方の Saga のテスト
npm run depcruise   # サービスの間に import がないこと
```

## 切り替えの環境変数

| 環境変数             | 既定         | 意味                                             |
| -------------------- | ------------ | ------------------------------------------------ |
| `OUTBOX`             | 有効         | 0 で、保存したあとに直接送る（二重書き込み）     |
| `CRASH_BEFORE_SEND`  | なし         | 指定したトピックを送る直前に、プロセスを落とす   |
| `CRASH_AFTER_SEND`   | なし         | 指定したトピックを送った直後に、プロセスを落とす |
| `IDEMPOTENT`         | 有効         | 0 で支払いの重複の確認を外す                     |
| `BANK_REJECTS`       | なし         | 指定した社員 ID への振込を、偽の銀行が断る       |
| `SAGA`               | choreography | `orchestration` で、調整役が指示する形にする     |
| `OUTBOX_INTERVAL_MS` | 100          | リレーが Outbox を読む間隔                       |
| `BROKER_INTERVAL_MS` | 100          | 仲介役が配送を試す間隔                           |
