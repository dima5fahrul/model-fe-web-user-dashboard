/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'ui-not-to-data',
      severity: 'error',
      from: { path: '/ui/' },
      to: { path: '^src/.*/data/' },
    },
    {
      name: 'domain-is-pure',
      severity: 'error',
      from: { path: '/domain/' },
      to: { path: ['node_modules/svelte/', '\\.svelte$', '^src/.*/data/', '^src/.*/application/', '^src/.*/ui/'] },
    },
    {
      name: 'data-not-to-application-or-ui',
      severity: 'error',
      from: { path: '/data/' },
      to: { path: ['^src/.*/application/', '^src/.*/ui/'] },
    },
    {
      name: 'application-not-to-ui',
      severity: 'error',
      from: { path: '/application/' },
      to: { path: '^src/.*/ui/' },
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
    {
      name: 'pages-only-from-routes',
      comment:
        'A page module is imported only by src/app/routes.ts (so no index.ts exports it). A page also ' +
        'imported eagerly gets inlined by the build and its lazy sv-router route renders nothing.',
      severity: 'error',
      from: { pathNot: ['^src/app/routes\\.ts$', '\\.test\\.ts$'] },
      to: { path: '^src/features/[^/]+/ui/.*[^/]Page\\.svelte$' },
    },
    {
      name: 'pages-only-lazy-from-routes',
      comment: 'src/app/routes.ts imports pages only as () => import(...), the form sv-router treats as lazy.',
      severity: 'error',
      from: { path: '^src/app/routes\\.ts$' },
      to: { path: '^src/features/[^/]+/ui/.*[^/]Page\\.svelte$', dynamic: false },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.app.json' },
    enhancedResolveOptions: { extensions: ['.ts', '.js', '.svelte'] },
  },
}
