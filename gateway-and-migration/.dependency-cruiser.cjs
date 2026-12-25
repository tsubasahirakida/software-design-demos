const modules = '^monolith/modules/'

module.exports = {
  forbidden: [
    {
      // ほかのモジュールは、公開 API（index.ts）からだけ import する
      name: 'module-only-through-public-api',
      severity: 'error',
      from: { path: '^monolith/modules/([^/]+)/' },
      to: {
        path: modules,
        pathNot: '^monolith/modules/($1/|[^/]+/index\\.ts$)',
      },
    },
    {
      // モジュールの外（組み立ての場所）も、公開 API からだけ
      name: 'outside-only-through-public-api',
      severity: 'error',
      from: { pathNot: modules },
      to: { path: modules, pathNot: '^monolith/modules/[^/]+/index\\.ts$' },
    },
    {
      // 段階2では、支払いモジュールを使わない
      name: 'stage2-has-no-payment-module',
      severity: 'error',
      from: { path: '^stage2/' },
      to: { path: '^monolith/modules/payment/' },
    },
    {
      // 切り出したサービスと Gateway は、モノリスのコードを import しない
      name: 'services-do-not-import-monolith',
      severity: 'error',
      from: { path: '^services/' },
      to: { path: '^(monolith|stage[0-9])/' },
    },
    {
      name: 'no-cross-service-import',
      severity: 'error',
      from: { path: '^services/([^/]+)/' },
      to: { path: '^services/', pathNot: '^services/$1/' },
    },
    {
      name: 'platform-does-not-know-apps',
      severity: 'error',
      from: { path: '^platform/' },
      to: { path: '^(services|monolith|stage[0-9])/' },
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
