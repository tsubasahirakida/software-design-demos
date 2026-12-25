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
