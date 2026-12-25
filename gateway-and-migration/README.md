# gateway-and-migration

第43章「API Gateway・BFF と、モノリスからの移行」のデモです。

```bash
npm ci
npm run demo        # 3つの段階を順に動かし、最後にプロセスが残っていないことを出す
npm test            # 段階ごとの出力が同じことと、戻したときの振る舞い
npm run depcruise   # モジュールの境界と、切り出したサービスが import しないこと
```

| フォルダ    | 中身                                             |
| ----------- | ------------------------------------------------ |
| `monolith/` | 第37章のモジュール（出力のために少し足している） |
| `stage0/`   | モノリスのまま、前に Gateway を置く              |
| `stage1/`   | 支払いを別のサービスに出す。モジュールは残す     |
| `stage2/`   | モノリスから支払いモジュールを外す               |
| `services/` | Gateway、切り出した支払い、仲介役                |

Gateway の支払いの行き先は、環境変数 `PAYMENT_UPSTREAM`（`monolith` か `payment`）で決まります。
