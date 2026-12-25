module.exports = {
  forbidden: [
    {
      name: 'model-only-knows-model',
      severity: 'error',
      from: { path: '^src/domain/model/' },
      to: { pathNot: '^src/domain/model/' },
    },
    {
      name: 'domain-services-only-know-domain',
      severity: 'error',
      from: { path: '^src/domain/services/' },
      to: { pathNot: '^src/domain/' },
    },
    {
      name: 'application-only-knows-core',
      severity: 'error',
      from: { path: '^src/application/' },
      to: { pathNot: '^src/(application|domain)/' },
    },
    {
      name: 'adapters-do-not-know-main',
      severity: 'error',
      from: { path: '^src/(presentation|infrastructure)/' },
      to: { path: '^src/main\\.ts$' },
    },
    {
      name: 'presentation-does-not-know-infrastructure',
      severity: 'error',
      from: { path: '^src/presentation/' },
      to: { path: '^src/infrastructure/' },
    },
    {
      name: 'infrastructure-does-not-know-presentation',
      severity: 'error',
      from: { path: '^src/infrastructure/' },
      to: { path: '^src/presentation/' },
    },
    {
      // 経費申請は、支払いと通知と監査を知らない。つなぐのは組み立ての場所だけ
      name: 'expense-does-not-know-receivers',
      severity: 'error',
      from: { pathNot: '^src/(payment|audit)/|^src/(compose|main)\\.ts$' },
      to: { path: '^src/(payment|audit)/|^src/infrastructure/notifier' },
    },
    {
      // 支払いが経費申請から読んでよいのは、公表された形だけ
      name: 'payment-reads-only-published',
      severity: 'error',
      from: { path: '^src/payment/' },
      to: { path: '^src/', pathNot: '^src/(payment/|published\\.ts$)' },
    },
    {
      name: 'no-circular',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'no-unresolved-imports',
      severity: 'error',
      from: {},
      to: { couldNotResolve: true },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
  },
}
