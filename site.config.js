/**
 * site.config.js - THE site identity, authored once, read everywhere.
 *
 * This is the one file an adopter edits for identity. Everything else derives
 * from it: the JS surfaces import it directly (no generation, no drift), and
 * `npm run sync` fans the non-JS surfaces out of it (web/ssr.config.js,
 * docs/freestruct.config.yml, docs/_config.yml,
 * web/public/site.webmanifest). The brand census gate refuses an identity
 * literal that lives anywhere else, so "replace every YOUR... value" is
 * mechanical, not a manual hunt across three languages.
 *
 * Named site.config.js, not Packstruct.config.js, on purpose: the config is
 * named for the CONCERN (the site), never the tool. prestruct reads
 * web/ssr.config.js and freestruct discovers docs/freestruct.config.yml - both
 * engine-owned, both DERIVED here. A product-named config would force those
 * engines to depend on this repo; this shape keeps the dependency pointing
 * from shell to engines, never the reverse (the derivation model, PRD 5.1).
 *
 * The docs identity (docs/_config.yml, freestruct.config.yml) and the landing
 * identity (ssr.config.js, webmanifest) come from ONE block below, so
 * the landing and the docs cannot disagree about who they are.
 */
const npmUrl = 'https://www.npmjs.com/package/packstruct'

export default {
  // --- identity -----------------------------------------------------------
  name: 'Packstruct',
  wordmark: { accent: 'pack', rest: 'struct' },
  badge: 'v1.2.0',
  tagline: 'One /packs system, many hosts.',
  description:
    'The shared /packs SPEC - manifest contract, entry profiles, lifecycle, and the lint CLI.',
  url: 'https://packstruct.creadev.org',
  docsOnly: false,
  repo: 'https://github.com/dhaupin/packstruct',
  npm: npmUrl,
  author: 'dhaupin',
  license: 'MIT',
  keywords:
    'packstruct, packs, manifest, spec, lint, struct-family, creadev, prerender, prestruct',

  // AI-crawler policy: prestruct writes dist/robots.txt from this block.
  robots: { aeo: { aiBots: 'allow' } },

  // The maker line + org (footer + the docs layout's provenance row).
  maker: { label: 'Creadev.org', url: 'https://github.com/dhaupin' },
  org: { name: 'Creadev.org', url: 'https://github.com/dhaupin' },

  // --- docs ---------------------------------------------------------------
  // docsUrl is the full public docs URL; docsHost is the Jekyll `url` (the
  // freestruct layer reads host + path separately).
  profile: '',

  mount: {
    path: '/',
    mode: 'root',
  },

  docs: {
    enabled: true,
    title: 'Packstruct docs',
    url: 'https://docs.creadev.org/packstruct',
    host: 'https://docs.creadev.org',
    baseurl: '/packstruct',
  },

  // --- theme --------------------------------------------------------------
  // The two axes as data. themeKey/schemeKey are protocol constants shared by
  // the pre-paint bootstrap, both switches, and the docs layout - they are NOT
  // brand, so they stay stable across rebrands.
  layout: {
    kit: '',
  },

  theme: {
    pack: '',
    themeKey: 'site-theme',
    schemeKey: 'site-paint-scheme',
    defaultMode: 'light',
    defaultScheme: 'petrol',
  },

  // --- build lifecycle (the site's engine runs inside Packstruct) ----------
  build: {
    prebuild: [],
    check: [],
    verify: [],
  },

  // --- performance budget (gzip KB) ----------------------------------------
  performance: {
    jsKb: 200,
    cssKb: 30,
  },

  // --- nav vocabulary -----------------------------------------------------
  // ONE list the header, the burger sidebar, and the footer all render from.
  // 'site' = internal route (NavLink-active); 'out' = external surface (the
  // header GitHub icon replaces this entry's label there; the footer still
  // renders the text link).
  nav: [
    { label: 'Home', to: '/', end: true, group: 'site' },
    { label: 'Kit', to: '/kit', group: 'site' },
    ...(npmUrl ? [{ label: 'npm', href: npmUrl, group: 'out' }] : []),
    { label: 'GitHub', href: 'https://github.com/dhaupin/packstruct', group: 'out' },
  ],
  // Footer-only extras (legal + provenance). Keep legal labels smaller than
  // the nav; provenance links belong in the footer, not the header.
  footerExtras: [
    { label: 'Terms', href: '/terms' },
    { label: 'Privacy', href: '/privacy' },
  ],

  // --- suite launcher -----------------------------------------------------
  // One list feeds both headers; the launcher sits LEFT of the burger.
  // A site with no suite ships an empty list and renders nothing.
  apps: [],

  // --- routes -------------------------------------------------------------
  // One entry per Route in web/src/AppLayout.jsx; drives the sitemap, the
  // prerender list, and the per-page meta. `title`/`description` are the
  // canonical per-route meta; the page component may override via usePageMeta.
  routes: [
    {
      path: '/',
      priority: '1.0',
      changefreq: 'monthly',
      meta: {
        title: 'Packstruct',
        description:
          'The shared /packs SPEC - manifest contract, entry profiles, lifecycle, and the lint CLI.',
      },
    },
    {
      path: '/terms',
      priority: '0.3',
      changefreq: 'yearly',
      meta: {
        title: 'Terms | Packstruct',
        description: 'Terms of use for the Packstruct shell and this site: what you may build with it, and the warranty it does not carry.',
      },
    },
    {
      path: '/privacy',
      priority: '0.3',
      changefreq: 'yearly',
      meta: {
        title: 'Privacy | Packstruct',
        description: 'What this site collects: nothing hidden, no tracking states to find, and no third-party script reading your page.',
      },
    },
    {
      path: '/why',
      priority: '0.7',
      changefreq: 'monthly',
      meta: {
        title: 'Why | Packstruct',
        description:
          'Many hosts, one pack grammar. Why a shared /packs spec exists: so an author who writes one pack knows how packs work everywhere, and a bad manifest is refused instantly and by name.',
      },
    },
    {
      path: '/what',
      priority: '0.7',
      changefreq: 'monthly',
      meta: {
        title: 'What | Packstruct',
        description:
          'One normative spec plus a zero-dependency lint CLI: the pack.json v1 manifest, the scenario and check entry profiles, and a conformance harness that proves a loader honors every case.',
      },
    },
    {
      path: '/about',
      priority: '0.6',
      changefreq: 'monthly',
      meta: {
        title: 'About | Packstruct',
        description:
          'Who builds packstruct, the struct family it anchors, the spec-frozen-at-v1 governance, and the MIT license and provenance terms.',
      },
    },
    {
      path: '/packs',
      priority: '0.6',
      changefreq: 'monthly',
      meta: {
        title: 'Packs | Packstruct',
        description:
          'The live pack catalog: the packstruct-lint-shapes dogfood pack and the nine hosts that load the spec - crashtest and vant (scenario), poststruct, govstruct, eyestruct, monoforge (check), gistory, prestruct.',
      },
    },
    {
      path: '/spec',
      priority: '0.6',
      changefreq: 'monthly',
      meta: {
        title: 'The spec | Packstruct',
        description:
          'The frozen v1 surface: packs/public/<name>/ with pack.json (schemaVersion 1, name matches directory, entry exists, armedByKey optional) plus the declarable scenario/check profiles.',
      },
    },
    {
      path: '/lint',
      priority: '0.6',
      changefreq: 'monthly',
      meta: {
        title: 'Lint CLI | Packstruct',
        description:
          'npx packstruct lint packs/ - zero dependencies, kills the manifest-points-at-missing-entry class (crashtest#16) at author time, in any fleet repo. Try it in the browser right here.',
      },
    },
    {
      path: '/showcase',
      priority: '0.6',
      changefreq: 'monthly',
      meta: {
        title: 'Showcase | Packstruct',
        description:
          'The hosts that speak the packstruct grammar: crashtest, poststruct, govstruct, eyestruct, vant, gistory, monoforge, and prestruct - every pack count a receipt from the host\'s own packs/public/ directory.',
      },
    },
    {
      path: '/start',
      priority: '0.7',
      changefreq: 'monthly',
      meta: {
        title: 'Start here | Packstruct',
        description:
          'New to packstruct? In five minutes: what a pack is, the one command that checks it, and how to write your first pack.json - no prior knowledge needed.',
      },
    },
    {
      path: '/extend',
      priority: '0.6',
      changefreq: 'monthly',
      meta: {
        title: 'Extend | Packstruct',
        description:
          'For builders: write a pack a host will run, point a host at your own packs, add a new host profile, and prove it with --deep lint and the conformance harness.',
      },
    },
    {
      path: '/enterprise',
      priority: '0.6',
      changefreq: 'monthly',
      meta: {
        title: 'Fleet & enterprise | Packstruct',
        description:
          'One grammar across many repos: exact-pin companion receipts, conformance as a CI gate, governance as portable packs, and open-source adoption - all MIT.',
      },
    },
    {
      path: '/status',
      priority: '0.6',
      changefreq: 'monthly',
      meta: {
        title: 'Family status | Packstruct',
        description:
          'The family-status@1 dialect: every struct-family member serves its committed-ledger verdicts at /status.json, generated on every web build, and reads the others with the same schema.',
      },
    },
  ],

  // The static 404 the host serves every miss; the shape + copy match
  // pages/NotFound.jsx so the host-not-found and the hydrate-not-found read
  // as one page, not two.
  notFound: {
    heading: '404',
    body: 'That page does not exist here.',
    primaryCta: { label: 'Back home', href: '/' },
  },
}
