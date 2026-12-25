const modules = '^src/modules/'
const expense = '^src/modules/expense/'

module.exports = {
  forbidden: [
    // ここから4つが、モジュールの境界の規則
    {
      // ほかのモジュールは、公開 API（index.ts）からだけ import する
      name: 'module-only-through-public-api',
      severity: 'error',
      from: { path: '^src/modules/([^/]+)/' },
      to: {
        path: modules,
        pathNot: '^src/modules/($1/|[^/]+/index\\.ts$)',
      },
    },
    {
      // モジュールの外（組み立ての場所）も、公開 API からだけ
      name: 'outside-only-through-public-api',
      severity: 'error',
      from: { path: '^src/', pathNot: modules },
      to: { path: modules, pathNot: '^src/modules/[^/]+/index\\.ts$' },
    },
    {
      // 依存の向き。経費申請は、支払いと通知を知らない
      name: 'expense-does-not-know-receivers',
      severity: 'error',
      from: { path: expense },
      to: { path: '^src/modules/(payment|notification)/' },
    },
    {
      // 支払いが経費申請から import してよいのは、型だけ
      name: 'payment-imports-only-types-from-expense',
      severity: 'error',
      from: { path: '^src/modules/payment/' },
      to: { path: expense, dependencyTypesNot: ['type-only'] },
    },
    {
      // 組織と通知は、ほかのどのモジュールも知らない
      name: 'generic-modules-know-no-one',
      severity: 'error',
      from: { path: '^src/modules/(organization|notification)/' },
      to: { path: modules, pathNot: '^src/modules/$1/' },
    },

    // ここから下は、経費申請モジュールの中の層の規則（第24章と同じ）
    {
      name: 'model-only-knows-model',
      severity: 'error',
      from: { path: `${expense}domain/model/` },
      to: { pathNot: `${expense}domain/model/` },
    },
    {
      name: 'domain-services-only-know-domain',
      severity: 'error',
      from: { path: `${expense}domain/services/` },
      to: { pathNot: `${expense}domain/` },
    },
    {
      name: 'application-only-knows-core',
      severity: 'error',
      from: { path: `${expense}application/` },
      to: { pathNot: `${expense}(application|domain)/` },
    },
    {
      name: 'presentation-does-not-know-infrastructure',
      severity: 'error',
      from: { path: `${expense}presentation/` },
      to: { path: `${expense}infrastructure/` },
    },
    {
      name: 'infrastructure-does-not-know-presentation',
      severity: 'error',
      from: { path: `${expense}infrastructure/` },
      to: { path: `${expense}presentation/` },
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
