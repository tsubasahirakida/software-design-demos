// パッケージの間の規則は turbo boundaries で見る。
// ここに残すのは、パッケージ単位では書けない規則（型だけの import、経費申請の中の層、循環、未解決の import）
const expense = '^packages/expense/src/'

module.exports = {
  forbidden: [
    {
      // 支払いが経費申請から import してよいのは、型だけ
      name: 'payment-imports-only-types-from-expense',
      severity: 'error',
      from: { path: '^packages/payment/src/' },
      to: { path: '^packages/expense/', dependencyTypesNot: ['type-only'] },
    },

    // ここから下は、経費申請パッケージの中の層の規則（第24章と同じ）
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
    doNotFollow: { path: '(node_modules|dist)' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.base.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['types', 'import', 'default'],
    },
  },
}
