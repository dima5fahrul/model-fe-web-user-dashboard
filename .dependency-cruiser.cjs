/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'ui-not-to-data',
      severity: 'error',
      from: { path: '/ui/' },
      to: { path: '/data/' },
    },
    {
      name: 'domain-is-pure',
      severity: 'error',
      from: { path: '/domain/' },
      to: { path: ['^svelte', 'node_modules/svelte/', '\\.svelte$', '/data/', '/application/', '/ui/'] },
    },
    {
      name: 'data-not-to-application-or-ui',
      severity: 'error',
      from: { path: '/data/' },
      to: { path: ['/application/', '/ui/'] },
    },
    {
      name: 'application-not-to-ui',
      severity: 'error',
      from: { path: '/application/' },
      to: { path: '/ui/' },
    },
    {
      name: 'shared-not-to-features',
      severity: 'error',
      from: { path: '^src/shared/' },
      to: { path: '^src/features/' },
    },
    {
      name: 'features-only-via-index',
      comment: 'A feature may only import another feature through its index.ts.',
      severity: 'error',
      from: { path: '^src/features/([^/]+)/' },
      to: {
        path: '^src/features/([^/]+)/',
        pathNot: ['^src/features/$1/', '^src/features/[^/]+/index\\.ts$'],
      },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.app.json' },
    enhancedResolveOptions: { extensions: ['.ts', '.js', '.svelte'] },
  },
}
