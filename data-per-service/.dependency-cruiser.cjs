module.exports = {
  forbidden: [
    {
      // サービスは、ほかのサービスのコードを import しない（型も含む）
      name: 'no-cross-service-import',
      severity: 'error',
      from: { path: '^services/([^/]+)/' },
      to: {
        path: '^services/',
        // $1 はサービス名
        pathNot: '^services/$1/',
      },
    },
    {
      // 共通の土台は、どのサービスも知らない
      name: 'platform-does-not-know-services',
      severity: 'error',
      from: { path: '^platform/' },
      to: { path: '^services/' },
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
