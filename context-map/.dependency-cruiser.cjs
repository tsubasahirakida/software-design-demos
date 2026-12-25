const context = '^with-acl/(expense|payment|organization|notification)/'

module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      // 相手のコンテキストは、公開した入口からしか読まない
      name: 'use-public-entry',
      severity: 'error',
      from: { path: context },
      to: {
        path: context,
        pathNot: '^with-acl/($1/|[^/]+/(index|published)[.]ts$)',
      },
    },
    {
      // 組織と通知は、どのコンテキストも知らない
      name: 'upstream-knows-no-context',
      severity: 'error',
      from: { path: '^with-acl/(organization|notification)/' },
      to: { path: context, pathNot: '^with-acl/$1/' },
    },
    {
      name: 'expense-does-not-know-payment',
      severity: 'error',
      from: { path: '^with-acl/expense/' },
      to: { path: '^with-acl/payment/' },
    },
    {
      name: 'payment-reads-only-published-language',
      severity: 'error',
      from: { path: '^with-acl/payment/' },
      to: {
        path: '^with-acl/expense/',
        pathNot: '^with-acl/expense/published[.]ts$',
      },
    },
    {
      name: 'only-acl-knows-organization',
      severity: 'error',
      from: {
        path: '^with-acl/expense/',
        pathNot: '^with-acl/expense/acl/',
      },
      to: { path: '^with-acl/organization/' },
    },
    {
      name: 'only-acl-knows-bank',
      severity: 'error',
      from: {
        path: context,
        pathNot: '^with-acl/payment/acl/',
      },
      to: { path: '^with-acl/external/' },
    },
    {
      name: 'shared-kernel-knows-no-context',
      severity: 'error',
      from: { path: '^shared/' },
      to: { path: '^with-acl/' },
    },
    {
      name: 'no-unresolved-imports',
      severity: 'error',
      from: {},
      to: { couldNotResolve: true },
    },
  ],
  options: {
    // テストは、組み立てのために内部や偽物を直接読むので対象にしない
    exclude: { path: '[.]test[.]ts$' },
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
  },
}
