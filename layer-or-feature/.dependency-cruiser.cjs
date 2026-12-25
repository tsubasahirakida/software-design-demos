const features = '^by-feature/(reports|approvals|payments|notifications)/'
const innerLayer = '^by-feature/([^/]+)/domain/'
const composition = '^by-feature/(main[.]ts|[^/]+/index[.]ts)$'

module.exports = {
  forbidden: [
    {
      name: 'no-unresolved-imports',
      severity: 'error',
      from: {},
      to: { couldNotResolve: true },
    },
    {
      name: 'use-public-entry',
      severity: 'error',
      from: { path: features },
      to: {
        path: features,
        pathNot: '^by-feature/($1/|[^/]+/index[.]ts$)',
      },
    },
    {
      name: 'main-uses-public-entries',
      severity: 'error',
      from: { path: '^by-feature/main[.]ts$' },
      to: { path: features, pathNot: '^by-feature/[^/]+/index[.]ts$' },
    },
    {
      name: 'feature-dependency-direction',
      severity: 'error',
      from: { path: features },
      to: {
        path: '^by-feature/(approvals|payments|notifications)/',
        pathNot: '^by-feature/$1/',
      },
    },
    {
      name: 'notifications-do-not-know-reports',
      severity: 'error',
      from: { path: '^by-feature/notifications/' },
      to: { path: '^by-feature/reports/' },
    },
    {
      name: 'domain-does-not-know-outer-layers',
      severity: 'error',
      from: { path: innerLayer },
      to: {
        pathNot: '^by-feature/$1/domain/',
      },
    },
    {
      name: 'application-does-not-know-adapters',
      severity: 'error',
      from: { path: '^by-feature/([^/]+)/application/' },
      to: {
        path: '^by-feature/($1/(infrastructure|presentation)/|http[.]ts$|main[.]ts$)',
      },
    },
    {
      name: 'adapters-do-not-know-composition',
      severity: 'error',
      from: { path: '^by-feature/([^/]+)/(infrastructure|presentation)/' },
      to: {
        path: composition,
        pathNot: '^by-feature/(?!$1/)[^/]+/index[.]ts$',
      },
    },
    {
      name: 'no-file-cycles',
      severity: 'error',
      from: { path: '^by-feature/' },
      to: { circular: true },
    },
  ],
  options: {
    tsConfig: { fileName: 'tsconfig.json' },
    tsPreCompilationDeps: true,
    doNotFollow: { path: 'node_modules' },
  },
}
