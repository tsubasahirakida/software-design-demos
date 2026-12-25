module.exports = {
  forbidden: [
    {
      // サービスは、ほかのサービスのコードを import しない（型も含む）
      name: 'no-cross-service-import',
      severity: 'error',
      from: { path: '^(by-context|by-noun)/services/([^/]+)/' },
      to: {
        path: '^(by-context|by-noun)/services/',
        // $1 は分け方のフォルダ、$2 はサービス名
        pathNot: '^$1/services/$2/',
      },
    },
    {
      // 共通の土台は、どのサービスも知らない
      name: 'platform-does-not-know-services',
      severity: 'error',
      from: { path: '^platform/' },
      to: { path: '^(by-context|by-noun)/' },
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
